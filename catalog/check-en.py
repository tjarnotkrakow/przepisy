"""python3 catalog/check-en.py slug [slug ...] – runs gen-recipes.validate() on catalog/recipes/<slug>.json
(schema, units, vegetarian truth, step count, foreign script) and reports problems; prints OK when all pass."""
import importlib.util, json, pathlib, sys
here = pathlib.Path(__file__).parent
spec = importlib.util.spec_from_file_location("gen", here / "gen-recipes.py"); gen = importlib.util.module_from_spec(spec); spec.loader.exec_module(gen)
cat = {d["slug"]: d for d in json.loads((here / "catalog.json").read_text())}
bad = 0
for slug in sys.argv[1:]:
    f = here / "recipes" / f"{slug}.json"
    if not f.exists(): print(f"{slug}: no file (skip)"); continue
    r = json.loads(f.read_text()); image = r.pop("image", None)
    _, probs = gen.validate(dict(r), cat[slug])
    if probs: bad += 1; print(f"{slug}: " + "; ".join(probs))
print("OK" if not bad else f"{bad} recipes with problems")
