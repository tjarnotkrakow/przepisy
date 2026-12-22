"""Apply Claude's proofreading to pl/*.json. fix-pl.tsv: one rule per line, "wrong<TAB>right" (whole-word, case kept
for a capitalised first letter) or "re:<regex><TAB>replacement". Prints how many replacements each rule made."""
import json, pathlib, re
here = pathlib.Path(__file__).parent
rules = []
for line in (here / "fix-pl.tsv").read_text().splitlines():
    if not line.strip() or line.startswith("#"): continue
    a, b = line.split("\t", 1)
    if a.startswith("re:"): rules.append((re.compile(a[3:]), b, a))
    else: rules.append((re.compile(r"(?<![\wÀ-ž])" + re.escape(a) + r"(?![\wÀ-ž])", re.I), b, a))
hits = {r[2]: 0 for r in rules}
def fix(s):
    for rx, rep, key in rules:
        def sub(m):
            hits[key] += 1
            if key.startswith("re:"): return m.expand(rep)
            return rep[:1].upper() + rep[1:] if m.group(0)[:1].isupper() else rep
        s = rx.sub(sub, s)
    return s
def walk(o):
    if isinstance(o, str): return fix(o)
    if isinstance(o, list): return [walk(v) for v in o]
    if isinstance(o, dict): return {k: (v if k == "slug" else walk(v)) for k, v in o.items()}
    return o
for f in sorted((here / "pl").glob("*.json")):
    if f.name.endswith(".rejected.json"): continue
    d = json.loads(f.read_text()); n = walk(d)
    if n != d: f.write_text(json.dumps(n, ensure_ascii=False, indent=1))
print("\n".join(f"{v:4d}  {k}" for k, v in hits.items()))
