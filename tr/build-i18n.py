import json, pathlib
here = pathlib.Path(__file__).parent
en = json.loads((here / "ui-en.json").read_text()); pl = json.loads((here / "ui-pl.json").read_text())
missing = sorted(set(en) - set(pl)); assert not missing, f"missing in pl: {missing}"
d = json.dumps({"en": en, "pl": pl}, ensure_ascii=False, indent=1)
(here.parent / "i18n.js").write_text((here / "i18n.template.js").read_text().replace("__DICT__", d))
print("i18n.js written,", len(en), "keys")
