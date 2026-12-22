"""Claude's fixes of factual slips in qwen's English recipes (catalog/recipes/*.json). Re-run safe."""
import json, pathlib
here = pathlib.Path(__file__).parent / "recipes"
def edit(slug, fn):
    p = here / f"{slug}.json"; r = json.loads(p.read_text()); fn(r); p.write_text(json.dumps(r, ensure_ascii=False, indent=1))
def sub(r, key, a, b):
    assert a in r[key] or b in r[key], (r["slug"], key, a); r[key] = r[key].replace(a, b)
def ing(r, match, **kw):
    for g in r["ingredients"]:
        for i in g["items"]:
            if i["name"] == match and (i["unit"] == "tbsp" or "fix" in kw): i.update({k: v for k, v in kw.items() if k != "fix"})
def step(r, a, b):
    for s in r["steps"]: s["text"] = s["text"].replace(a, b)
edit("sachertorte", lambda r: sub(r, "intro", "created in 1832 by twelve-year-old Franz Sacher for a state dinner at the Vienna court",
     "created in 1832 by sixteen-year-old apprentice Franz Sacher for Prince Metternich's table in Vienna"))
def chiles(r):
    ing(r, "fine sea salt", qty=1, unit="pinch", note="")
    step(r, "whisk the yolks with 1 tbsp salt until pale", "whisk the yolks with a pinch of salt until pale")
edit("chiles-rellenos", chiles)
edit("gulab-jamun", lambda r: r.update(pairing="A cup of saffron-scented masala chai or a cold, lightly sweet lassi on the side balances the syrup beautifully."))
edit("glamorgan-sausages", lambda r: ing(r, "Lemon Peel or Caerphilly cheese", fix=1, name="Caerphilly cheese"))
edit("manti", lambda r: r.update(pairing="A glass of strong Turkish black tea (demli çay) in a tulip glass is the classic accompaniment; a crisp dry cider also works well."))
edit("chakapuli", lambda r: r.update(chef_tip="If fresh green plums are unavailable, add an extra tablespoon of sour tkemali and a squeeze of lime for the same sharp, fruity acidity that defines the dish."))
print("en fixes applied")
