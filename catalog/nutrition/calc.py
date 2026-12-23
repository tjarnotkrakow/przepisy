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
# Corrections per recipe where the usual rules are wrong: {"slug": {"ingredient|qty unit": value, "alcohol kept": 0.2}}. The value is
#   - grams really eaten in the whole recipe (frying oil, marinades and brines poured away, syrup left in the pan, fat skimmed off), or
#   - {"as": food, "g": grams} (or a list of these) when the food differs from the map entry too: "food" is a USDA id or a name
#     from the maps, e.g. {"as": 173619, "g": 560} for chicken legs whose skin is thrown away.
# "alcohol kept" is the share of the alcohol that is left after cooking (USDA retention factors: 15 min 40%, 30 min 35%, 1 h 25%,
# 1.5 h 20%, 2 h 10%, 2.5 h 5%); without it all of it counts. build.py reports keys that match nothing.
EATEN = json.loads((here / "eaten.json").read_text()) if (here / "eaten.json").exists() else {}


def food(m): return USDA[m["fdc"]] if m.get("fdc") else m["custom"]


def parts(value, m):
    """[(food values, grams)] of one eaten.json value."""
    if isinstance(value, (int, float)): return [(food(m), value)]
    return [(USDA[v["as"]] if isinstance(v["as"], int) else food(MAP[v["as"]]), v["g"]) for v in (value if isinstance(value, list) else [value])]


def unused_keys(r):
    """Keys of eaten.json that match no line of the recipe (a typo, or the line was changed)."""
    keys = {line_key(q, u, name) for g in r["ingredients"] for q, u, name, *_ in g["items"]} | {"alcohol kept"}
    return sorted(set(EATEN.get(r["slug"], {})) - keys)


def line_key(q, u, name): return f"{name.lower().strip()}|{'' if q is None else format(q, 'g')} {u}".strip()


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
            fix = EATEN.get(r["slug"], {}); own = fix.get(line_key(q, u, name))
            if own is not None: eaten = parts(own, m)
            else:
                w = grams(q, u, note, m) * m.get("eaten", 1)
                # deep or shallow frying in a lot of fat: only part is absorbed by the food
                if FAT.search(k) and FRY.search(f"{k} {note} {g['en']}") and w >= 150: w *= 0.12
                eaten = [(food(m), w)]
            kcal = 0
            for per, w in eaten:
                for x in KEYS: tot[x] += w * per[x] / 100
                boiled_off = max(0, per["kcal"] - 4 * per["protein"] - 4 * per["carbs"] - 9 * per["fat"]) * (1 - fix.get("alcohol kept", 1)) if m.get("alcohol") else 0
                tot["kcal"] -= w * boiled_off / 100
                kcal += w * (per["kcal"] - boiled_off) / 100
            rows.append((round(kcal), round(sum(w for _, w in eaten)), k))
    s = r["serves"] or 1
    out = {x: round(tot[x] / s) if x == "kcal" else round(tot[x] / s, 1) for x in KEYS}
    return (out, missing, sorted(rows, reverse=True)) if detail else (out, missing)


if __name__ == "__main__":
    sys.path.insert(0, str(here.parent)); import lib
    for s in sys.argv[1:]:
        r = lib.load(s); n, miss, rows = nutrition(r, True)
        print(f"{s} (serves {r['serves']}): {n}" + (f"  unmapped: {sorted(miss)}" if miss else ""))
        for k, w, name in rows[:10]: print(f"   {k:5} kcal {w:5} g  {name}")
