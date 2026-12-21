"""Build usda.json (compact per-100 g table) from the USDA FoodData Central SR Legacy CSV download (public domain).
Usage: python3 build-usda.py <dir with food.csv, food_nutrient.csv, food_portion.csv>"""
import csv, json, sys, pathlib
src = pathlib.Path(sys.argv[1]); here = pathlib.Path(__file__).parent
NUT = {"1008": "kcal", "1003": "protein", "1005": "carbs", "2000": "sugar", "1004": "fat", "1079": "fibre"}
foods = {r["fdc_id"]: {"id": int(r["fdc_id"]), "name": r["description"]} for r in csv.DictReader(open(src / "food.csv"))}
for r in csv.DictReader(open(src / "food_nutrient.csv")):
    k = NUT.get(r["nutrient_id"]); f = foods.get(r["fdc_id"])
    if k and f: f[k] = round(float(r["amount"]), 2)
for r in csv.DictReader(open(src / "food_portion.csv")):
    f = foods.get(r["fdc_id"])
    if f and r["gram_weight"]:
        desc = " ".join(x for x in (r["amount"], r["modifier"], r["portion_description"]) if x and x != "9999").strip()
        f.setdefault("portions", []).append([desc, round(float(r["gram_weight"]), 1)])
out = [f for f in foods.values() if "kcal" in f]
for f in out:
    for k in NUT.values(): f.setdefault(k, 0)
json.dump(out, open(here / "usda.json", "w"), ensure_ascii=False, separators=(",", ":"))
print(len(out), "foods ->", here / "usda.json")
