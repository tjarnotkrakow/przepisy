"""Apply Claude's Polish proofreading to tr/pl-N.json. Each fix must match, or the script stops."""
import json, pathlib, sys
here = pathlib.Path(__file__).parent

def apply(n, fixes):
    p = here / f"pl-{n}.json"; d = json.loads(p.read_text())
    by = {r["slug"]: r for r in d["recipes"]}
    for slug, ops in fixes.items():
        r = by[slug]
        for key, val in ops.items():
            if key == "sub":                      # [(old, new), ...] anywhere in the recipe
                s = json.dumps(r, ensure_ascii=False)
                for a, b in val:
                    assert a in s, f"{n}/{slug}: not found {a!r}"
                    s = s.replace(a, b)
                r.clear(); r.update(json.loads(s))
            else:                                 # "steps.6.text" = new value
                obj, parts = r, key.split(".")
                for k in parts[:-1]: obj = obj[int(k)] if k.isdigit() else obj[k]
                last = parts[-1]
                if last.isdigit(): obj[int(last)] = val
                else:
                    assert last in obj, f"{n}/{slug}: no key {key}"; obj[last] = val
    p.write_text(json.dumps(d, ensure_ascii=False, indent=1))
    print(f"pl-{n}: fixed")
