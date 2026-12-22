#!/usr/bin/env python3
"""Collect ingredient names that still lack nutrition (nutrition/map-*.json) or a shopping product (items.json / shopping/names-*.json)
and split them into work files:  python3 catalog/shopping/todo.py FIRST_NUMBER PER_FILE   -> nutrition/names-<n>.json
Each entry: {name, uses, units, examples, need: ["nutrition", "product"]}"""
import collections, json, pathlib, re, sys
here = pathlib.Path(__file__).parent; cat = here.parent
sys.path[:0] = [str(cat), str(cat / "nutrition")]
import lib, calc
items = json.loads((here / "items.json").read_text())
for f in here.glob("new-items-*.json"): items.update(json.loads(f.read_text()))
prod = {v["en"].lower() for v in items.values()}
for f in here.glob("names-*.json"): prod |= {k.lower().strip() for k in json.loads(f.read_text())}
seen = {}
for s, r in lib.load_all().items():
    for g in r["ingredients"]:
        for q, u, n, note, npl, _ in g["items"]:
            e = seen.setdefault(n.lower().strip(), {"name": n.lower().strip(), "uses": 0, "units": set(), "examples": []})
            e["uses"] += 1
            if q is not None: e["units"].add(u or "piece")
            if len(e["examples"]) < 3: e["examples"].append(f"{q if q is not None else ''} {u} {n} ({note}) = {npl} [{s}]".strip())
todo = []
for k in sorted(seen):
    need = (["nutrition"] if k not in calc.MAP else []) + (["product"] if k not in prod else [])
    if need: todo.append({**seen[k], "units": sorted(seen[k]["units"]), "need": need})
print(len(seen), "names in recipes;", len(todo), "to do:", collections.Counter(",".join(t["need"]) for t in todo))
if len(sys.argv) > 2:
    n, per = int(sys.argv[1]), int(sys.argv[2])
    for i in range(0, len(todo), per):
        (cat / "nutrition" / f"names-{n + i // per}.json").write_text(json.dumps(todo[i:i + per], ensure_ascii=False, indent=1)); last = n + i // per
    print("files", n, "to", last)
