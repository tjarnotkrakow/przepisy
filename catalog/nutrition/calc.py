"""Approximate nutrition per serving, computed from the ingredient lines.
Ingredient name -> USDA food (or custom per-100 g values) and unit weights come from nutrition/map-*.json (validated by
check-map.py). Used by catalog/build.py; run directly for details:  python3 catalog/nutrition/calc.py slug [slug ...]"""
import json, pathlib, re, sys
here = pathlib.Path(__file__).parent
KEYS = ["kcal", "protein", "carbs", "sugar", "fat", "fibre"]
USDA = {f["id"]: f for f in json.load(open(here / "usda.json"))}
MAP = {}
for f in sorted(here.glob("map-*.json")): MAP.update({k.lower().strip(): v for k, v in json.load(open(f)).items()})
FAT = re.compile(r"\b(oil|lard|ghee|dripping|shortening|butter)\b", re.I)
NOTE_G = re.compile(r"(\d+(?:\.\d+)?)\s*g\b")
FRY = re.compile(r"fry|frying", re.I)
# (recipe, ingredient) -> share really eaten, where it differs from the usual use of that ingredient
EATEN = {("tonkotsu-ramen", "pork back fat"): 0.3, ("krolik-w-smietanie", "buttermilk"): 0.05}   # simmered for broth; soak poured away


def note_grams(q, note):
    """The recipe's own weight for counted things: "about 1200 g in total" / "about 150 g each". None when there is none."""
    hit = NOTE_G.search(note or "")
    if not hit: return None
    n = float(hit.group(1))
    return n * q if re.search(r"\beach\b|\bper piece\b|\bapiece\b", note) else n


def grams(q, u, note, m):
    """Weight in grams of one ingredient line (0 for "to taste")."""
    if q is None: return 0.0
    if u == "g": return q
    if u == "ml": return q * m.get("ml_g", 1.0)
    if u == "tbsp": return q * m.get("tbsp_g", 12)
    if u == "tsp": return q * m.get("tbsp_g", 12) / 3
    if u == "pinch": return q * 0.4
    w = note_grams(q, note)
    return w if w is not None else q * m.get("piece_g", 0)


def nutrition(r, detail=False):
    """(per serving, unmapped names[, rows]) for a source record from catalog/src."""
    tot, missing, rows = dict.fromkeys(KEYS, 0.0), set(), []
    for g in r["ingredients"]:
        for q, u, name, note, *_ in g["items"]:
            k = name.lower().strip(); m = MAP.get(k)
            if not m: missing.add(k); continue
            w = grams(q, u, note, m) * EATEN.get((r["slug"], k), m.get("eaten", 1))
            # deep or shallow frying in a lot of fat: only part is absorbed by the food
            if FAT.search(k) and FRY.search(f"{k} {note} {g['en']}") and w >= 150: w *= 0.12
            per = USDA[m["fdc"]] if m.get("fdc") else m["custom"]
            for x in KEYS: tot[x] += w * per[x] / 100
            rows.append((round(w * per["kcal"] / 100), round(w), k))
    s = r["serves"] or 1
    out = {x: round(tot[x] / s) if x == "kcal" else round(tot[x] / s, 1) for x in KEYS}
    return (out, missing, sorted(rows, reverse=True)) if detail else (out, missing)


if __name__ == "__main__":
    sys.path.insert(0, str(here.parent)); import lib
    for s in sys.argv[1:]:
        r = lib.load(s); n, miss, rows = nutrition(r, True)
        print(f"{s} (serves {r['serves']}): {n}" + (f"  unmapped: {sorted(miss)}" if miss else ""))
        for k, w, name in rows[:10]: print(f"   {k:5} kcal {w:5} g  {name}")
