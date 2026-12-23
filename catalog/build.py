#!/usr/bin/env python3
"""Build everything the site loads from the sources in catalog/src:   python3 catalog/build.py
  data/<lang>/index.json      one light record per recipe (cards, filters, search, planner), in "Featured" order
  data/<lang>/r/<slug>.json   the full recipe, loaded when it is opened (or when a shopping list needs it)
  data/shop.json              the products of the shopping list: id -> [EN, PL, aisle, unit]
Every ingredient line carries buy = [product id, amount in the product's own unit] so that the shopping list can add up
the same product across recipes in either language. Also prints what is missing or looks wrong."""
import collections, json, pathlib, random, shutil, sys
here = pathlib.Path(__file__).parent
sys.path[:0] = [str(here), str(here / "nutrition")]
import lib, calc, check

DATA = lib.SITE / "data"
SHOP = here / "shopping"
ITEMS = json.loads((SHOP / "items.json").read_text()) if (SHOP / "items.json").exists() else {}
for f in sorted(SHOP.glob("new-items-*.json")): ITEMS.update(json.loads(f.read_text()))   # products added after the first list
NAMES = {}   # ingredient name (EN, lower case) -> {"item": id, "g_per_pc": grams of this ingredient from one bought piece}
for f in sorted(SHOP.glob("names-*.json")): NAMES.update({k.lower().strip(): v for k, v in json.loads(f.read_text()).items()})
for i, v in ITEMS.items(): NAMES.setdefault(v["en"].lower().strip(), {"item": i})
ORIGINALS = ["burrata-charred-peaches", "tuna-tartare-yuzu", "burnt-aubergine-tahini", "seared-scallops-cauliflower", "beef-wellington",
             "miso-black-cod", "hot-honey-salmon", "short-ribs-polenta", "gochujang-yogurt-chicken", "wild-mushroom-risotto", "dark-chocolate-fondant",
             "vanilla-creme-brulee", "buttermilk-panna-cotta", "passion-fruit-pavlova", "classic-tiramisu", "lemon-tart-meringue"]


def buy(q, u, name, note):
    """[product id, amount] in the product's shopping unit; amount None = no amount ("to taste"); None = nothing to buy or unknown."""
    n = NAMES.get(name.lower().strip())
    it = ITEMS.get(n["item"]) if n else None
    if not it or it["aisle"] == "none": return None
    if q is None or it["unit"] == "none": return [n["item"], None]
    m = calc.MAP.get(name.lower().strip(), {})
    if it["unit"] == "pc":
        per = n.get("g_per_pc") or it.get("g_per_pc")
        if u == "" and (not n.get("g_per_pc") or n.get("part") in ("yolk", "white")): return [n["item"], round(q, 2)]
        w = calc.grams(q, u, note, m)
        return [n["item"], round(w / per, 3) if per and w else None]
    if it["unit"] == "spoon":   # teaspoons
        if u in ("tsp", "tbsp", "pinch"): return [n["item"], round(q * {"tsp": 1, "tbsp": 3, "pinch": 0.125}[u], 3)]
        w = calc.grams(q, u, note, m); per = it.get("g_per_tbsp") or 7
        return [n["item"], round(w / per * 3, 2) if w else None]
    if it["unit"] == "ml":
        if u in ("ml", "tbsp", "tsp"): return [n["item"], round(q * {"ml": 1, "tbsp": 15, "tsp": 5}[u], 1)]
        w = calc.grams(q, u, note, m)
        return [n["item"], round(w / (it.get("g_per_ml") or 1), 1) if w else None]
    w = calc.grams(q, u, note, m) / n.get("yield", 1)   # yield: cooked rice weighs 2.6 times the rice you buy
    return [n["item"], round(w, 1) if w else None]


def share_parts(rows):
    """Yolks and whites, or juice and zest, come from the same egg or lemon: within one recipe only the larger need counts.
    rows: [(buy, part)]; the smaller parts keep the product but lose the amount."""
    need = collections.defaultdict(lambda: collections.defaultdict(float))
    for b, part in rows:
        if b and part and b[1]: need[b[0]][part] += b[1]
    for b, part in rows:
        if b and part and b[1] and len(need[b[0]]) > 1 and part != max(need[b[0]], key=need[b[0]].get): b[1] = None


def main():
    cat = {d["slug"]: d for d in json.loads((here / "catalog.json").read_text())}
    src = {s: r for s, r in lib.load_all().items() if s in cat}
    errors = {s: e for s, r in src.items() if (e := check.check(r, cat[s])[0])}
    for s, e in list(errors.items())[:10]: print(f"ERROR {s}: {'; '.join(e)[:200]}")
    if len(errors) > 10: print(f"... and {len(errors) - 10} more recipes with errors (catalog/check.py --all --errors)")
    have = lambda s: (lib.SITE / "img" / f"{s}.jpg").exists()
    rest = sorted(s for s in src if s not in ORIGINALS)
    random.Random(1000).shuffle(rest)
    order = [s for s in ORIGINALS if s in src] + sorted(rest, key=lambda s: not have(s))   # dishes that have a photo first
    index, nomap, noitem, used, odd = {"en": [], "pl": []}, collections.Counter(), collections.Counter(), set(), []
    for lang in ("en", "pl"):
        shutil.rmtree(DATA / lang, ignore_errors=True); (DATA / lang / "r").mkdir(parents=True)
    for s in order:
        r = src[s]; nut, missing = calc.nutrition(r); nomap.update(missing)
        if not missing and (not 0.45 <= nut["kcal"] / r["kcal_est"] <= 2.2 or not 40 <= nut["kcal"] <= 1500): odd.append(f"{s} {nut['kcal']} (estimate {r['kcal_est']})")
        shop = []
        for g in r["ingredients"]:
            row = []
            for q, u, name, note, *_ in g["items"]:
                b = buy(q, u, name, note); row.append(b)
                if b: used.add(b[0])
                elif name.lower().strip() not in NAMES: noitem[name.lower().strip()] += 1
            shop.append(row)
        share_parts([(b, NAMES.get(i[2].lower().strip(), {}).get("part")) for g, row in zip(r["ingredients"], shop) for i, b in zip(g["items"], row)])
        for lang in ("en", "pl"):
            v = lib.view(r, lang); v["kcal"] = nut["kcal"]; v["nutrition"] = nut; v["image"] = f"img/{s}.jpg" if have(s) else None
            for g, row in zip(v["ingredients"], shop):
                for i, b in zip(g["items"], row):
                    if b: i["buy"] = b
            (DATA / lang / "r" / f"{s}.json").write_text(json.dumps(v, ensure_ascii=False, separators=(",", ":")))
            words = list(dict.fromkeys(i["name"].lower() for g in v["ingredients"] for i in g["items"]))
            index[lang].append({k: v[k] for k in ("slug", "title", "subtitle", "category", "country", "cuisine", "diet", "tags", "difficulty", "serves", "kcal", "nutrition", "image")}
                               | {"time": {"total": v["time"]["total"]}, "words": " ".join(words)})
    for lang in ("en", "pl"): (DATA / lang / "index.json").write_text(json.dumps(index[lang], ensure_ascii=False, separators=(",", ":")))
    (DATA / "shop.json").write_text(json.dumps({i: [ITEMS[i]["en"], ITEMS[i]["pl"], ITEMS[i]["aisle"], ITEMS[i]["unit"]] for i in sorted(used)}, ensure_ascii=False, separators=(",", ":")))
    c = collections.Counter(r["category"] for r in index["en"]); d = collections.Counter(r["diet"] for r in index["en"])
    print(f"{len(order)} recipes, {dict(c)}, {dict(d)}, {len({r['country'] for r in index['en']})} countries, "
          f"index {(DATA / 'pl/index.json').stat().st_size // 1024} KB, {len(used)} products")
    print(f"without photo: {sum(not have(s) for s in order)}; in the catalog but not written: {len(set(cat) - set(src))}")
    print(f"names without nutrition: {len(nomap)} {sorted(nomap)[:8]}")
    print(f"names without a shopping product: {len(noitem)} {sorted(noitem)[:8]}")
    stale = [f"{s}: {', '.join(k)}" for s, r in src.items() if (k := calc.unused_keys(r))] + sorted(set(calc.EATEN) - set(src))
    print(f"nutrition/eaten.json entries that match nothing: {len(stale)} {stale[:8]}")
    print(f"kcal far from the estimate: {len(odd)} {odd[:12]}")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
