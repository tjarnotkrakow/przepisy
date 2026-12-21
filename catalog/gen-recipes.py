#!/usr/bin/env python3
"""Write the full recipes of catalog.json with the local model, a few dishes per call, straight to Ollama.

  python3 gen-recipes.py [--batch 3] [--model qwen4:35b-a3b] [--only slug,slug]

Every recipe is checked by validate(); a good one is written to recipes/<slug>.json, a bad one is logged to
gen.log and retried alone (up to 3 tries in all). Dishes that already have recipes/<slug>.json are skipped, so the
script can be stopped and started again at any time.
"""
import argparse, json, pathlib, re, sys, time, urllib.request

HERE = pathlib.Path(__file__).parent
OUT = HERE / "recipes"
LOG = HERE / "gen.log"
KEYS = ["slug", "title", "subtitle", "category", "country", "cuisine", "diet", "tags", "difficulty", "time", "serves",
        "kcal", "intro", "ingredients", "steps", "chef_tip", "make_ahead", "pairing", "inspired_by"]
UNITS = {"g", "ml", "tbsp", "tsp", "pinch", ""}
# words that must not appear in a vegetarian ingredient name
MEAT = re.compile(r"\b(beef|pork|lamb|mutton|veal|chicken|duck|goose|turkey|bacon|ham|pancetta|prosciutto|guanciale|"
                  r"chorizo|sausage|kielbasa|salami|lard|suet|gelatine|gelatin|anchov\w*|fish|salmon|tuna|cod|haddock|"
                  r"herring|sardine\w*|mackerel|trout|prawn\w*|shrimp\w*|crab|lobster|mussel\w*|clam\w*|squid|octopus|"
                  r"scallop\w*|oyster|bonito|dashi|katsuobushi|meat|mince|bone\w*|oxtail|tripe|liver|stock cube|"
                  r"chicken stock|beef stock|fish sauce|shrimp paste|worcestershire)\b", re.I)
FOREIGN = re.compile(r"[^\x00-\x7F\u00A0-\u024F\u1E00-\u1EFF\u2010-\u2027\u2030-\u206F\u00B0\u2150-\u215F\u2212\u00D7]")


def strings(o):
    if isinstance(o, str):
        yield o
    elif isinstance(o, dict):
        for v in o.values(): yield from strings(v)
    elif isinstance(o, list):
        for v in o: yield from strings(v)


def validate(r, dish):
    """Return (recipe with small fixes, list of problems)."""
    p = []
    if not isinstance(r, dict): return r, ["not an object"]
    for k in ("slug", "title", "category", "country", "cuisine", "diet"):
        r[k] = dish[k]  # always the catalog's values
    missing = [k for k in KEYS if k not in r]
    if missing: return r, [f"missing keys {missing}"]
    r = {k: r[k] for k in KEYS}
    t = r["time"]
    try:
        t = {k: int(t.get(k) or 0) for k in ("prep", "cook", "rest")}
        t["total"] = t["prep"] + t["cook"] + t["rest"]; r["time"] = t
        if not 5 <= t["total"] <= 4000: p.append(f"total time {t['total']}")
    except Exception: p.append("bad time")
    if r["difficulty"] not in ("Easy", "Medium", "Advanced"): p.append(f"difficulty {r['difficulty']}")
    if not isinstance(r["serves"], int) or not 1 <= r["serves"] <= 24: p.append(f"serves {r['serves']}")
    if not isinstance(r["kcal"], (int, float)) or not 40 <= r["kcal"] <= 1800: p.append(f"kcal {r['kcal']}")
    tags = [str(x).lower().strip() for x in r["tags"] if isinstance(x, str)]
    tags = [x for x in tags if x not in ("vegetarian", dish["country"].lower(), dish["cuisine"].lower())]
    r["tags"] = tags[:4]
    if len(r["tags"]) < 2: p.append("fewer than 2 tags")
    if not isinstance(r["ingredients"], list) or not 1 <= len(r["ingredients"]) <= 5: p.append("ingredient groups")
    else:
        n = 0
        for g in r["ingredients"]:
            if not isinstance(g, dict) or not isinstance(g.get("items"), list) or "group" not in g:
                p.append("bad group"); continue
            for i in g["items"]:
                n += 1
                if not isinstance(i, dict) or set(i) != {"qty", "unit", "name", "note"}: p.append(f"bad item {i}"); continue
                u = str(i["unit"] or "").strip().lower().rstrip(".")
                if u in ("kg", "l", "litre", "litres", "liter") and isinstance(i["qty"], (int, float)):
                    i["qty"], u = round(i["qty"] * 1000), "g" if u == "kg" else "ml"
                elif u in ("tablespoon", "tablespoons", "tbs"): u = "tbsp"
                elif u in ("teaspoon", "teaspoons"): u = "tsp"
                elif u in ("pinches",): u = "pinch"
                elif u in ("clove", "cloves") and "garlic" in i["name"].lower():
                    u = ""; i["name"] = "garlic cloves" if (i["qty"] or 1) > 1 else "garlic clove"
                elif re.fullmatch(r"(small |large )?(handful|bunch|sprig|stick|slice|sheet|leaf|piece|knob|thumb|cm piece|cm)s?", u):
                    plural = isinstance(i["qty"], (int, float)) and i["qty"] > 1 and not u.endswith("s")
                    i["name"] = f"{u}{'es' if plural and u.endswith(('ch', 'sh')) else 's' if plural else ''} of {i['name']}"
                    u = ""
                i["unit"] = u
                if i["unit"] not in UNITS: p.append(f"unit '{i['unit']}' ({i['name']})")
                if i["qty"] is not None and not isinstance(i["qty"], (int, float)): p.append(f"qty {i['qty']!r} ({i['name']})")
                if dish["diet"] == "vegetarian" and MEAT.search(i["name"] + " " + i["note"]):
                    hit = MEAT.search(i["name"] + " " + i["note"]).group(0)
                    if not re.search(r"vegetable|vegetarian|vegan|plant|mushroom|soy|seaweed|kombu|flaxseed", i["name"] + " " + i["note"], re.I):
                        p.append(f"not vegetarian: {i['name']} ({hit})")
        if n < 3: p.append("fewer than 3 ingredients")
    if not isinstance(r["steps"], list) or not 4 <= len(r["steps"]) <= 10: p.append(f"{len(r['steps'])} steps")
    else:
        for s in r["steps"]:
            if not isinstance(s, dict) or set(s) != {"title", "text", "timer"}: p.append("bad step"); continue
            if s["timer"] is not None:
                try: s["timer"] = int(s["timer"]) or None
                except Exception: p.append(f"timer {s['timer']!r}")
            if len(s["text"]) < 60: p.append(f"short step '{s['title']}'")
            if dish["diet"] == "vegetarian" and re.search(r"\b(chicken|beef|fish|pork|bacon|meat) stock\b", s["text"], re.I):
                p.append("not vegetarian: stock in a step")
    for s in strings(r):
        if FOREIGN.search(s): p.append(f"foreign script {FOREIGN.findall(s)[:5]}")
        if s.rstrip().endswith(("...", "…")): p.append("ends with ...")
        if "&amp;" in s or "&#" in s: p.append("html entity")
    for k in ("subtitle", "intro", "chef_tip", "make_ahead", "pairing", "inspired_by"):
        if not isinstance(r[k], str) or len(r[k]) < 8: p.append(f"empty {k}")
    if len(r["intro"]) < 120: p.append("intro too short")
    return r, sorted(set(p))


def ask(model, dishes, max_tokens):
    task = (HERE / "RECIPE-TASK.md").read_text()
    task += "\n".join(f"{d['slug']} | {d['title']} | {d['category']} | {d['country']} | {d['cuisine']} | {d['diet']} | {d['notes']}" for d in dishes)
    body = {"model": model, "stream": False, "think": False,
            "messages": [{"role": "system", "content": "You are a professional recipe developer. Follow the task exactly. Answer with ONE fenced JSON code block and nothing else."},
                         {"role": "user", "content": task}],
            "options": {"num_ctx": 32768, "num_predict": max_tokens, "temperature": 0.4}}
    req = urllib.request.Request("http://127.0.0.1:11434/api/chat", data=json.dumps(body).encode(), headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=1800) as resp:
        res = json.load(resp)
    text = res["message"]["content"]
    m = re.findall(r"```(?:json)?\s*\n(.*?)```", text, re.S)
    raw = max(m, key=len) if m else text
    data = json.loads(raw)
    if isinstance(data, dict): data = data.get("recipes", [data])
    return data, res.get("eval_count")


def log(msg):
    line = time.strftime("%H:%M:%S ") + msg
    print(line, flush=True)
    with LOG.open("a") as f: f.write(line + "\n")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--batch", type=int, default=3)
    ap.add_argument("--model", default="qwen4:35b-a3b")
    ap.add_argument("--only", default="")
    a = ap.parse_args()
    OUT.mkdir(exist_ok=True)
    cat = json.loads((HERE / "catalog.json").read_text())
    if a.only: cat = [d for d in cat if d["slug"] in a.only.split(",")]
    todo = [d for d in cat if not (OUT / f"{d['slug']}.json").exists()]
    tries = {d["slug"]: 0 for d in todo}
    log(f"start: {len(todo)} to write, {len(cat) - len(todo)} done")
    queue = [todo[i:i + a.batch] for i in range(0, len(todo), a.batch)]
    while queue:
        group = queue.pop(0)
        for d in group: tries[d["slug"]] += 1
        t = time.time()
        try:
            data, ntok = ask(a.model, group, 6000 * len(group))
        except Exception as e:
            data, ntok = [], 0
            log(f"call failed for {[d['slug'] for d in group]}: {e}")
        by = {x.get("slug"): x for x in data if isinstance(x, dict)}
        for i, d in enumerate(group):
            r = by.get(d["slug"]) or (data[i] if len(data) == len(group) and isinstance(data[i], dict) else None)
            if r is None:
                probs = ["no recipe in the answer"]
            else:
                r, probs = validate(r, d)
            if not probs:
                (OUT / f"{d['slug']}.json").write_text(json.dumps(r, ensure_ascii=False, indent=1))
                log(f"ok   {d['slug']}")
            elif tries[d["slug"]] < 3:
                log(f"redo {d['slug']}: {'; '.join(probs)[:300]}")
                queue.append([d])
            else:
                log(f"FAIL {d['slug']}: {'; '.join(probs)[:300]}")
                (OUT / f"{d['slug']}.rejected.json").write_text(json.dumps({"problems": probs, "recipe": r}, ensure_ascii=False, indent=1))
        log(f"batch {len(group)} in {time.time() - t:.0f} s, {ntok} tok; {sum(1 for _ in OUT.glob('*.json')) - sum(1 for _ in OUT.glob('*.rejected.json'))} written")
    log("done")


if __name__ == "__main__":
    main()
