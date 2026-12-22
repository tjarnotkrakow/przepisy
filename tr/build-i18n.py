"""Write i18n.js from i18n.template.js, ui-en.json, ui-pl.json and countries.json:   python3 tr/build-i18n.py"""
import json, pathlib
here = pathlib.Path(__file__).parent
en = json.loads((here / "ui-en.json").read_text()); pl = json.loads((here / "ui-pl.json").read_text())
diff = sorted(set(en) ^ set(pl)); assert not diff, f"only in one language: {diff}"
countries = json.loads((here / "countries.json").read_text())
for group in countries.values():
    for c, name in group.items(): en[f"country.{c}"], pl[f"country.{c}"] = c, name
d = json.dumps({"en": en, "pl": pl}, ensure_ascii=False, indent=1)
k = json.dumps({g: list(v) for g, v in countries.items()}, ensure_ascii=False)
(here.parent / "i18n.js").write_text((here / "i18n.template.js").read_text().replace("__DICT__", d).replace("__CONTINENTS__", k))
print("i18n.js written,", len(en), "keys")
