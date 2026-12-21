"""python3 catalog/check-pl.py catalog/pl-claude/batch-03-a.json [...]
Checks Polish recipe files against the current English recipes: every slug known, same keys, same tag/ingredient/step counts, every
number of each English step present in the Polish step, Latin script only, no '...', no known invented words."""
import json, pathlib, re, sys
here = pathlib.Path(__file__).parent
# compare against the CURRENT English recipes (catalog/recipes/*.json + the 16 originals), not the pl-src snapshot
src = {r["slug"]: r for r in json.loads((here / "recipes-16.en.json").read_text())}
for f in (here / "recipes").glob("*.json"):
    if not f.name.endswith(".rejected.json"):
        r = json.loads(f.read_text()); src[r["slug"]] = r
KEYS = {"title", "subtitle", "cuisine", "intro", "chef_tip", "make_ahead", "pairing", "inspired_by", "tags", "ingredients", "steps"}
FOREIGN = re.compile(r"[^\x00-\x7F\u00A0-\u024F\u1E00-\u1EFF\u2010-\u2027\u2030-\u206F\u00B0\u2150-\u215F\u2212\u00D7]")
BAN = re.compile(r"bawar(?!sk)|kisł|ziemiast|tarcz|powinieneś|powinnaś", re.I)
nums = lambda s: sorted(re.findall(r"\d+", s))
bad = 0
for path in sys.argv[1:]:
    data = json.loads(pathlib.Path(path).read_text())
    for slug, p in data.items():
        e = src.get(slug); probs = []
        if not e: print(f"{path}: unknown slug {slug}"); bad += 1; continue
        if set(p) != KEYS: probs.append(f"keys {sorted(set(p) ^ KEYS)}")
        else:
            if len(p["tags"]) != len(e["tags"]): probs.append("tags count")
            if [len(g["items"]) for g in p["ingredients"]] != [len(g["items"]) for g in e["ingredients"]]: probs.append("ingredient structure")
            if any(set(i) != {"name", "note"} for g in p["ingredients"] for i in g["items"]): probs.append("ingredient keys")
            if len(p["steps"]) != len(e["steps"]): probs.append("steps count")
            else:
                for a, b in zip(e["steps"], p["steps"]):
                    if nums(a["text"]) != nums(b["text"]): probs.append(f"numbers in step '{a['title']}': {nums(a['text'])} vs {nums(b['text'])}")
            def walk(o):
                if isinstance(o, str): yield o
                elif isinstance(o, dict):
                    for v in o.values(): yield from walk(v)
                elif isinstance(o, list):
                    for v in o: yield from walk(v)
            for s in walk(p):
                if FOREIGN.search(s): probs.append(f"foreign chars {FOREIGN.findall(s)[:3]}")
                if "..." in s or "…" in s: probs.append("ellipsis")
                if BAN.search(s): probs.append(f"banned word '{BAN.search(s).group(0)}'")
        if probs: bad += 1; print(f"{path} {slug}: " + "; ".join(sorted(set(probs))))
    print(f"{path}: {len(data)} recipes checked")
print("OK" if not bad else f"{bad} recipes with problems")
