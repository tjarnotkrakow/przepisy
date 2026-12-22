"""Validate nutrition maps: python3 catalog/nutrition/check-map.py catalog/nutrition/map-N.json ...  (each map is checked against its names-N.json)."""
import json, re, sys, pathlib
here = pathlib.Path(__file__).parent
usda = {f["id"]: f for f in json.load(open(here / "usda.json"))}
KEYS = ["kcal", "protein", "carbs", "sugar", "fat", "fibre"]
bad = 0
for mp in sys.argv[1:]:
    mp = pathlib.Path(mp); n = re.search(r"map-(\d+)", mp.name).group(1)
    names = {e["name"]: e for e in json.load(open(here / f"names-{n}.json"))}
    prod = {k: e for k, e in names.items() if "product" in e.get("need", [])}   # names-10 and up also ask for a shopping product
    names = {k: e for k, e in names.items() if "nutrition" in e.get("need", ["nutrition"])}
    m = json.load(open(mp)); errs = []
    for k in names:
        if k not in m: errs.append(f"{k}: missing")
    for k, v in m.items():
        e = names.get(k)
        if not e: errs.append(f"{k}: not in names-{n}.json"); continue
        fdc, cu = v.get("fdc"), v.get("custom")
        if fdc is not None:
            if fdc not in usda: errs.append(f"{k}: fdc {fdc} not in usda.json")
        elif not isinstance(cu, dict) or any(not isinstance(cu.get(x), (int, float)) for x in KEYS):
            errs.append(f"{k}: needs fdc or custom with {KEYS}")
        else:
            if not (0 <= cu["kcal"] <= 900) or cu["sugar"] > cu["carbs"] + 0.01 or cu["fibre"] > cu["carbs"] + 0.01 or cu["protein"] + cu["carbs"] + cu["fat"] > 101:
                errs.append(f"{k}: custom values implausible {cu}")
            calc = 4 * cu["protein"] + 4 * cu["carbs"] + 9 * cu["fat"]
            if not v.get("alcohol") and abs(calc - cu["kcal"]) > 0.3 * max(calc, cu["kcal"]) + 25:
                errs.append(f"{k}: custom kcal {cu['kcal']} vs 4p+4c+9f={calc:.0f}")
        for u, key, lo, hi in (("piece", "piece_g", 0.1, 5000), ("tbsp", "tbsp_g", 1, 40), ("tsp", "tbsp_g", 1, 40), ("ml", "ml_g", 0.2, 2.0)):
            if u in e["units"]:
                x = v.get(key)
                if not isinstance(x, (int, float)) or not (lo <= x <= hi): errs.append(f"{k}: {key}={x} (unit {u} used; range {lo}-{hi})")
        ea = v.get("eaten", 1)
        if not isinstance(ea, (int, float)) or not 0 <= ea <= 1: errs.append(f"{k}: eaten={ea}")
    if prod:
        items = json.load(open(here.parent / "shopping" / "items.json")); extra = here.parent / "shopping" / f"new-items-{n}.json"
        if extra.exists(): items.update(json.load(open(extra)))
        f = here.parent / "shopping" / f"names-{n}.json"; pm = json.load(open(f)) if f.exists() else {}
        for k in prod:
            v = pm.get(k)
            if not v: errs.append(f"{k}: no product in shopping/names-{n}.json"); continue
            it = items.get(v.get("item"))
            if not it: errs.append(f"{k}: unknown product {v.get('item')!r}"); continue
            x = v.get("g_per_pc")
            if x is not None and (it["unit"] != "pc" or not 0.1 <= x <= 5000): errs.append(f"{k}: g_per_pc {x} for a product counted in {it['unit']!r}")
            if it["unit"] == "pc" and "piece" not in prod[k]["units"] and x is None and not it.get("g_per_pc"): errs.append(f"{k}: needs g_per_pc")
        for k in pm:
            if k not in prod: errs.append(f"{k}: product not asked for")
    for x in errs: print(f"{mp.name} {x}")
    bad += len(errs); print(f"{mp.name}: {len(m)}/{len(names)} names, {len(errs)} problems")
print("OK" if not bad else f"{bad} problems")
