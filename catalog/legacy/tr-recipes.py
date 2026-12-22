#!/usr/bin/env python3
"""Translate the generated recipes into Polish with the local model, straight to Ollama.

  python3 tr-recipes.py [--batch 2] [--model qwen4:35b-a3b] [--only slug,slug]

Only the texts go to the model (no quantities, units or times). Every answer is checked: same structure, Latin
script only, no "...", and every number of the English text present in the Polish one (temperatures, minutes).
Good ones go to pl/<slug>.json (the shape tr/merge-pl.py reads); bad ones are retried alone, 3 tries in all.
"""
import argparse, json, pathlib, re, time, urllib.request

HERE = pathlib.Path(__file__).parent
OUT = HERE / "pl"
LOG = HERE / "tr.log"
GLOSSARY = (HERE.parent / "tr/GLOSSARY.md").read_text()
FOREIGN = re.compile(r"[^\x00-\x7F\u00A0-\u024F\u2010-\u2027\u2030-\u206F\u00B0\u2150-\u215F\u2212\u00D7]")
BAN = re.compile(r"bawar|kisł|ziemiast|różé|powinieneś", re.I)   # invented or unwanted words seen in qwen's Polish
TEXT_KEYS = ["title", "subtitle", "cuisine", "intro", "chef_tip", "make_ahead", "pairing", "inspired_by"]


def slim(r):
    return {"slug": r["slug"], **{k: r[k] for k in TEXT_KEYS}, "tags": r["tags"],
            "ingredients": [{"group": g["group"], "items": [{"name": i["name"], "note": i["note"]} for i in g["items"]]} for g in r["ingredients"]],
            "steps": [{"title": s["title"], "text": s["text"]} for s in r["steps"]]}


def nums(s):
    return sorted(re.findall(r"\d+", s))


def check(en, pl):
    p = []
    if not isinstance(pl, dict): return ["not an object"]
    for k in TEXT_KEYS + ["tags", "ingredients", "steps"]:
        if k not in pl: p.append(f"missing {k}")
    if p: return p
    if not isinstance(pl["tags"], list) or len(pl["tags"]) != len(en["tags"]): p.append("tags length")
    if [len(g.get("items", [])) for g in pl["ingredients"]] != [len(g["items"]) for g in en["ingredients"]]: p.append("ingredient structure")
    if len(pl["steps"]) != len(en["steps"]): p.append("steps length")
    else:
        for a, b in zip(en["steps"], pl["steps"]):
            if nums(a["text"]) != nums(b.get("text", "")):
                p.append(f"numbers differ in step '{a['title']}': {nums(a['text'])} vs {nums(b.get('text', ''))}")
            if len(b.get("text", "")) < 0.6 * len(a["text"]): p.append(f"step '{a['title']}' too short")
    for k in TEXT_KEYS:
        if not isinstance(pl[k], str) or not pl[k].strip(): p.append(f"empty {k}")
    if isinstance(pl.get("intro"), str) and len(pl["intro"]) < 0.6 * len(en["intro"]): p.append("intro too short")
    def walk(o):
        if isinstance(o, str): yield o
        elif isinstance(o, dict):
            for v in o.values(): yield from walk(v)
        elif isinstance(o, list):
            for v in o: yield from walk(v)
    for s in walk(pl):
        if FOREIGN.search(s): p.append(f"foreign script {FOREIGN.findall(s)[:5]}")
        if "..." in s or "…" in s: p.append("ellipsis")
        if BAN.search(s): p.append(f"banned word {BAN.search(s).group(0)}")
    return sorted(set(p))


def ask(model, recipes, max_tokens):
    task = ("Think very briefly. Translate the recipe JSON below into Polish, following the brief. Answer with ONE JSON "
            "array in a fenced code block: the same objects, same keys, same order and the same number of items in every "
            "array; keep \"slug\" unchanged; translate every other string value in full. Keep every number exactly as it is "
            "(°C, minutes, centimetres).\n\n" + GLOSSARY +
            "\n\nThe recipes:\n```json\n" + json.dumps([slim(r) for r in recipes], ensure_ascii=False, indent=1) + "\n```")
    body = {"model": model, "stream": False, "think": False,
            "messages": [{"role": "system", "content": "You are an expert culinary translator from English into Polish. Answer with ONE fenced JSON code block and nothing else."},
                         {"role": "user", "content": task}],
            "options": {"num_ctx": 32768, "num_predict": max_tokens, "temperature": 0.2}}
    req = urllib.request.Request("http://127.0.0.1:11434/api/chat", data=json.dumps(body).encode(), headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=1800) as resp:
        res = json.load(resp)
    text = res["message"]["content"]
    m = re.findall(r"```(?:json)?\s*\n(.*?)```", text, re.S)
    data = json.loads(max(m, key=len) if m else text)
    if isinstance(data, dict): data = data.get("recipes", [data])
    return data, res.get("eval_count")


def log(msg):
    line = time.strftime("%H:%M:%S ") + msg
    print(line, flush=True)
    with LOG.open("a") as f: f.write(line + "\n")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--batch", type=int, default=2)
    ap.add_argument("--model", default="qwen4:35b-a3b")
    ap.add_argument("--only", default="")
    a = ap.parse_args()
    OUT.mkdir(exist_ok=True)
    src = sorted((HERE / "recipes").glob("*.json"))
    recipes = [json.loads(f.read_text()) for f in src if not f.name.endswith(".rejected.json")]
    if a.only: recipes = [r for r in recipes if r["slug"] in a.only.split(",")]
    todo = [r for r in recipes if not (OUT / f"{r['slug']}.json").exists()]
    tries = {r["slug"]: 0 for r in todo}
    log(f"start: {len(todo)} to translate")
    queue = [todo[i:i + a.batch] for i in range(0, len(todo), a.batch)]
    while queue:
        group = queue.pop(0)
        for r in group: tries[r["slug"]] += 1
        t = time.time()
        try:
            data, ntok = ask(a.model, group, 7000 * len(group))
        except Exception as e:
            data, ntok = [], 0
            log(f"call failed for {[r['slug'] for r in group]}: {e}")
        by = {x.get("slug"): x for x in data if isinstance(x, dict)}
        for i, r in enumerate(group):
            pl = by.get(r["slug"]) or (data[i] if len(data) == len(group) and isinstance(data[i], dict) else None)
            probs = check(r, pl) if pl is not None else ["no translation in the answer"]
            if not probs:
                pl["slug"] = r["slug"]
                (OUT / f"{r['slug']}.json").write_text(json.dumps(pl, ensure_ascii=False, indent=1))
                log(f"ok   {r['slug']}")
            elif tries[r["slug"]] < 3:
                log(f"redo {r['slug']}: {'; '.join(probs)[:300]}")
                queue.append([r])
            else:
                log(f"FAIL {r['slug']}: {'; '.join(probs)[:300]}")
                (OUT / f"{r['slug']}.rejected.json").write_text(json.dumps({"problems": probs, "pl": pl}, ensure_ascii=False, indent=1))
        log(f"batch {len(group)} in {time.time() - t:.0f} s, {ntok} tok")
    log("done")


if __name__ == "__main__":
    main()
