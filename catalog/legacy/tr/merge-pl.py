"""Build data/recipes.pl.json: the English recipes with the Polish texts from tr/pl-*.json laid over them.
Numbers, units, times and images always come from the English file; a recipe without a translation stays English."""
import json, pathlib, re, sys
here = pathlib.Path(__file__).parent
en = json.loads((here.parent / "data/recipes.json").read_text())
pl = {}
for f in sorted(here.glob("pl-*.json")):
    for r in json.loads(f.read_text())["recipes"]:
        pl[r["slug"]] = r
for f in sorted((here.parent / "catalog/pl").glob("*.json")):   # the 284 recipes added in v2, one file each
    if not f.name.endswith(".rejected.json"):
        r = json.loads(f.read_text()); pl[r["slug"]] = r
bad = re.compile(r"[^\x00-\x7F\u00A0-\u024F\u1E00-\u1EFF\u2010-\u2027\u2030-\u206F\u00B0\u00BD\u2150-\u215F\u2190-\u21FF\u2212\u2264\u2265\u2665\u00D7]")
problems, out = [], []
def chk(slug, where, s):
    if bad.search(s): problems.append(f"{slug} {where}: foreign script {bad.findall(s)}")
    if "..." in s or "…" in s: problems.append(f"{slug} {where}: ellipsis")
for r in en:
    t = pl.get(r["slug"]); r = json.loads(json.dumps(r))
    if t:
        for k in ("title", "subtitle", "cuisine", "intro", "chef_tip", "make_ahead", "pairing", "inspired_by"):
            r[k] = t[k]; chk(r["slug"], k, t[k])
        if len(t["tags"]) == len(r["tags"]): r["tags"] = t["tags"]
        else: problems.append(f"{r['slug']}: tags length")
        if [len(g["items"]) for g in t["ingredients"]] != [len(g["items"]) for g in r["ingredients"]]:
            problems.append(f"{r['slug']}: ingredient structure differs")
        else:
            for g, tg in zip(r["ingredients"], t["ingredients"]):
                g["group"] = tg["group"]; chk(r["slug"], "group", tg["group"])
                for i, ti in zip(g["items"], tg["items"]):
                    i["name"], i["note"] = ti["name"], ti["note"]; chk(r["slug"], "ing", ti["name"] + " " + ti["note"])
        if len(t["steps"]) != len(r["steps"]): problems.append(f"{r['slug']}: steps length")
        else:
            for s, ts in zip(r["steps"], t["steps"]):
                s["title"], s["text"] = ts["title"], ts["text"]; chk(r["slug"], "step " + ts["title"], ts["title"] + " " + ts["text"])
    out.append(r)
# Claude's own Polish (catalog/pl-claude/*.json: {slug: {title, subtitle, intro, chef_tip, make_ahead, pairing,
# inspired_by, tags}}) wins over qwen's translation for these visible texts.
claude = {}
for f in sorted((here.parent / "catalog/pl-claude").glob("*.json")):
    claude.update(json.loads(f.read_text()))
for r in out:
    c = claude.get(r["slug"])
    if not c: continue
    for k, v in c.items():
        if k == "slug": continue
        if k == "tags" and len(v) != len(r["tags"]): problems.append(f"{r['slug']}: claude tags length"); continue
        if k == "ingredients":
            if [len(g["items"]) for g in v] != [len(g["items"]) for g in r["ingredients"]]:
                problems.append(f"{r['slug']}: claude ingredient structure"); continue
            for g, cg in zip(r["ingredients"], v):
                g["group"] = cg["group"]; chk(r["slug"], "group", cg["group"])
                for i, ci in zip(g["items"], cg["items"]):
                    i["name"], i["note"] = ci["name"], ci["note"]; chk(r["slug"], "ing", ci["name"] + " " + ci["note"])
            continue
        if k == "steps":
            if len(v) != len(r["steps"]): problems.append(f"{r['slug']}: claude steps length"); continue
            for st, cs in zip(r["steps"], v):
                st["title"], st["text"] = cs["title"], cs["text"]; chk(r["slug"], "step", cs["title"] + " " + cs["text"])
            continue
        r[k] = v; chk(r["slug"], "claude " + k, v if isinstance(v, str) else " ".join(v))
print(f"claude texts: {sum(1 for r in out if r['slug'] in claude)}/{len(out)}")
(here.parent / "data/recipes.pl.json").write_text(json.dumps(out, ensure_ascii=False, indent=1))
print(f"recipes.pl.json: {len(pl)}/{len(en)} translated")
print("\n".join(problems) or "no problems")
