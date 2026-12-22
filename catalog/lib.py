"""Shared code for the bilingual recipe sources: catalog/src/<slug>.json (one file per recipe, EN and PL side by side).

Format (see WRITING-GUIDE.md):
  slug, category, country, diet, difficulty, time {prep, cook, rest}, serves, kcal_est,
  en / pl: {title, subtitle, cuisine, tags[], intro, chef_tip, make_ahead, pairing, inspired_by}
  ingredients: [{en: group, pl: group, items: [[qty, unit, name_en, note_en, name_pl, note_pl], ...]}]
  steps: [{timer, en: [title, text], pl: [title, text]}]
"""
import json, pathlib, re

CAT = pathlib.Path(__file__).parent
SITE = CAT.parent
SRC = CAT / "src"
TEXT = ["title", "subtitle", "cuisine", "tags", "intro", "chef_tip", "make_ahead", "pairing", "inspired_by"]
TOP = ["slug", "category", "country", "diet", "difficulty", "time", "serves", "kcal_est", "en", "pl", "ingredients", "steps"]


def load(slug):
    return json.loads((SRC / f"{slug}.json").read_text())


def load_all():
    return {f.stem: json.loads(f.read_text()) for f in sorted(SRC.glob("*.json"))}


def fmt(r):
    """Canonical, diff-friendly layout: one ingredient per line, one step text per line."""
    d = lambda o: json.dumps(o, ensure_ascii=False)
    out = ["{"]
    for k in TOP[:8]:
        out.append(f' "{k}": {d(r[k])},')
    for lang in ("en", "pl"):
        out.append(f' "{lang}": {{')
        out.append(",\n".join(f'  "{k}": {d(r[lang][k])}' for k in TEXT))
        out.append(" },")
    groups = []
    for g in r["ingredients"]:
        groups.append(f'  {{"en": {d(g["en"])}, "pl": {d(g["pl"])}, "items": [\n' + ",\n".join("   " + d(i) for i in g["items"]) + "\n  ]}")
    out.append(' "ingredients": [\n' + ",\n".join(groups) + "\n ],")
    steps = [f'  {{"timer": {d(s["timer"])},\n   "en": {d(s["en"])},\n   "pl": {d(s["pl"])}}}' for s in r["steps"]]
    out.append(' "steps": [\n' + ",\n".join(steps) + "\n ]")
    return "\n".join(out) + "\n}\n"


def view(r, lang):
    """The recipe in one language, in the shape the site uses (without image, nutrition and shopping data)."""
    x = r[lang]; t = r["time"]
    n = 2 if lang == "en" else 4
    return {
        "slug": r["slug"], "title": x["title"], "subtitle": x["subtitle"], "category": r["category"], "country": r["country"],
        "cuisine": x["cuisine"], "diet": r["diet"], "tags": x["tags"], "difficulty": r["difficulty"],
        "time": {"prep": t["prep"], "cook": t["cook"], "rest": t["rest"], "total": t["prep"] + t["cook"] + t["rest"]},
        "serves": r["serves"], "intro": x["intro"],
        "ingredients": [{"group": g[lang], "items": [{"qty": i[0], "unit": i[1], "name": i[n], "note": i[n + 1]} for i in g["items"]]}
                        for g in r["ingredients"]],
        "steps": [{"title": s[lang][0], "text": s[lang][1], "timer": s["timer"]} for s in r["steps"]],
        "chef_tip": x["chef_tip"], "make_ahead": x["make_ahead"], "pairing": x["pairing"], "inspired_by": x["inspired_by"],
    }
