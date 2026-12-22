"""Build data/recipes.json: the 16 original recipes (catalog/recipes-16.en.json, plus country and diet) followed by
every generated recipe in catalog/recipes/*.json. Order = the "Featured" order: the 16 originals first, then the rest
in a fixed shuffle so the grid mixes courses and countries. image = img/<slug>.jpg when that file exists, else null."""
import json, pathlib, random
here = pathlib.Path(__file__).parent
site = here.parent
ORIG = {  # slug: (country, diet)
    "burrata-charred-peaches": ("Italy", "vegetarian"), "tuna-tartare-yuzu": ("Japan", "classic"),
    "burnt-aubergine-tahini": ("Israel", "vegetarian"), "seared-scallops-cauliflower": ("France", "classic"),
    "beef-wellington": ("United Kingdom", "classic"), "miso-black-cod": ("Japan", "classic"),
    "hot-honey-salmon": ("United States", "classic"), "short-ribs-polenta": ("United States", "classic"),
    "gochujang-yogurt-chicken": ("South Korea", "classic"), "wild-mushroom-risotto": ("Italy", "vegetarian"),
    "dark-chocolate-fondant": ("France", "vegetarian"), "vanilla-creme-brulee": ("France", "vegetarian"),
    "buttermilk-panna-cotta": ("Italy", "classic"), "passion-fruit-pavlova": ("Australia", "vegetarian"),
    "classic-tiramisu": ("Italy", "vegetarian"), "lemon-tart-meringue": ("France", "vegetarian"),
}
NUT = here / "nutrition" / "per-serving.json"
NUTS = json.loads(NUT.read_text()) if NUT.exists() else {}
def nut(r):
    """Computed nutrition per serving (nutrition/calc.py) replaces the old kcal guess."""
    r["nutrition"] = NUTS.get(r["slug"])
    if r["nutrition"]: r["kcal"] = r["nutrition"]["kcal"]
KEYS = ["slug", "title", "subtitle", "category", "country", "cuisine", "diet", "tags", "difficulty", "time", "serves",
        "kcal", "nutrition", "image", "intro", "ingredients", "steps", "chef_tip", "make_ahead", "pairing", "inspired_by"]

def img(slug):
    return f"img/{slug}.jpg" if (site / "img" / f"{slug}.jpg").exists() else None

def build():
    out = []
    for r in json.loads((here / "recipes-16.en.json").read_text()):
        r["country"], r["diet"] = ORIG[r["slug"]]
        r["image"] = img(r["slug"]); nut(r)
        out.append({k: r[k] for k in KEYS})
    cat = json.loads((here / "catalog.json").read_text())
    new = []
    for d in cat:
        f = here / "recipes" / f"{d['slug']}.json"
        if f.exists():
            r = json.loads(f.read_text()); r["image"] = img(r["slug"]); nut(r)
            new.append({k: r[k] for k in KEYS})
    random.Random(300).shuffle(new)
    return out + new

if __name__ == "__main__":
    data = build()
    (site / "data/recipes.json").write_text(json.dumps(data, ensure_ascii=False, indent=1))
    import collections
    print(len(data), dict(collections.Counter(r["category"] for r in data)), dict(collections.Counter(r["diet"] for r in data)),
          f"{len({r['country'] for r in data})} countries", f"{(site / 'data/recipes.json').stat().st_size // 1024} KB")
