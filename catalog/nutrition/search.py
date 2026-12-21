"""Search the USDA table: python3 catalog/nutrition/search.py "spring onion" ["more words"...]  -> top 15 matches with per-100 g values and portions."""
import json, re, sys, pathlib
foods = json.load(open(pathlib.Path(__file__).parent / "usda.json"))
def toks(s): return [t.rstrip("s") for t in re.findall(r"[a-z]+", s.lower())]
for q in sys.argv[1:]:
    qt = set(toks(q)); scored = []
    for f in foods:
        ft = toks(f["name"]); fs = set(ft)
        hit = len(qt & fs)
        if not hit: continue
        score = hit * 10 - len(ft) * 0.3 + (5 if ft and ft[0] in qt else 0) + (3 if "raw" in fs else 0)
        scored.append((score, f))
    print(f"## {q}")
    for _, f in sorted(scored, key=lambda x: -x[0])[:15]:
        por = "; ".join(f"{d}={g}g" for d, g in f.get("portions", [])[:3])
        print(f'{f["id"]} | {f["name"]} | kcal {f["kcal"]} p {f["protein"]} c {f["carbs"]} s {f["sugar"]} f {f["fat"]} fib {f["fibre"]} | {por}')
