"""Compute approximate nutrition per serving for every recipe in data/recipes.json.
Ingredient -> USDA food (or custom per-100 g values) and unit weights come from nutrition/map-*.json (built by Sonnet
agents with search.py, validated by check-map.py). Output: nutrition/per-serving.json {slug: {kcal, protein, carbs, sugar, fat, fibre}}.
Usage: python3 catalog/nutrition/calc.py [--report]"""
import json, re, sys, pathlib
here = pathlib.Path(__file__).parent
KEYS = ["kcal", "protein", "carbs", "sugar", "fat", "fibre"]
usda = {f["id"]: f for f in json.load(open(here / "usda.json"))}
amap = {}
for f in sorted(here.glob("map-*.json")): amap.update(json.load(open(f)))
recipes = json.load(open(here.parent.parent / "data" / "recipes.json"))
FAT = re.compile(r"\b(oil|lard|ghee|dripping|shortening|butter)\b", re.I)
NOTE_G = re.compile(r"(\d+(?:\.\d+)?)\s*g\b")
FRY = re.compile(r"fry|frying", re.I)

def grams(it, m):
    q, u = it["qty"], it["unit"]
    if q is None: return 0.0
    if u == "g": return q
    if u == "ml": return q * m.get("ml_g", 1.0)
    if u == "tbsp": return q * m.get("tbsp_g", 12)
    if u == "tsp": return q * m.get("tbsp_g", 12) / 3
    if u == "pinch": return q * 0.4
    # a count of things: trust the recipe's own weight in the note ("about 80 g"; total unless it says "each")
    hit = NOTE_G.search(it["note"] or "")
    if hit and not re.search(r"\d\s*(cm|mm)", it["note"][:hit.start()][-6:]):
        n = float(hit.group(1))
        return n * q if re.search(r"\beach\b", it["note"]) else n
    return q * m.get("piece_g", 0)

out, missing, detail = {}, set(), {}
for r in recipes:
    tot = dict.fromkeys(KEYS, 0.0); rows = []
    for g in r["ingredients"]:
        for it in g["items"]:
            k = it["name"].lower().strip(); m = amap.get(k)
            if not m: missing.add(k); continue
            w = grams(it, m) * m.get("eaten", 1)
            # deep or shallow frying in a lot of fat: only part is absorbed by the food
            if FAT.search(k) and FRY.search(k + " " + it["note"] + " " + g["group"]) and w >= 150: w *= 0.12
            per = usda[m["fdc"]] if m.get("fdc") else m["custom"]
            for x in KEYS: tot[x] += w * per[x] / 100
            rows.append((round(w * per["kcal"] / 100), round(w), k))
    s = r["serves"] or 1
    out[r["slug"]] = {x: round(tot[x] / s) if x == "kcal" else round(tot[x] / s, 1) for x in KEYS}
    detail[r["slug"]] = sorted(rows, reverse=True)[:6]
json.dump(out, open(here / "per-serving.json", "w"), indent=1)
print(f"{len(out)} recipes -> per-serving.json; unmapped names: {len(missing)}", sorted(missing)[:10])
if "--report" in sys.argv:
    old = {r["slug"]: r.get("kcal") for r in recipes}
    ks = sorted(out, key=lambda s: out[s]["kcal"])
    print("lowest:", [(s, out[s]["kcal"]) for s in ks[:8]])
    print("highest:", [(s, out[s]["kcal"]) for s in ks[-8:]])
    far = [(s, old[s], out[s]["kcal"]) for s in ks if old[s] and not (0.5 <= out[s]["kcal"] / old[s] <= 2)]
    print(f"{len(far)} differ from the old guess by more than 2x:", far[:15])
    for s in sys.argv[2:]:
        print(s, out.get(s), detail.get(s))
