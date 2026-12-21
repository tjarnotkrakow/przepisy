"""List the words in pl/*.json that the macOS Polish dictionary does not know → spell-report.txt
(word, count, one example with its slug). Words that also appear in the English recipe (names like "gochujang",
"tahini") and words in spell-ok.txt are skipped."""
import json, pathlib, re, subprocess, collections
here = pathlib.Path(__file__).parent
WORD = re.compile(r"[A-Za-zÀ-žĄąĆćĘęŁłŃńÓóŚśŹźŻż]+")
ok = set((here / "spell-ok.txt").read_text().split()) if (here / "spell-ok.txt").exists() else set()
count, example, en_words = collections.Counter(), {}, set()
def strings(o):
    if isinstance(o, str): yield o
    elif isinstance(o, dict):
        for v in o.values(): yield from strings(v)
    elif isinstance(o, list):
        for v in o: yield from strings(v)
for f in sorted((here / "pl").glob("*.json")):
    if f.name.endswith(".rejected.json"): continue
    slug = f.stem
    en = here / "recipes" / f.name
    if en.exists():
        for s in strings(json.loads(en.read_text())): en_words.update(w.lower() for w in WORD.findall(s))
    for s in strings(json.loads(f.read_text())):
        for w in WORD.findall(s):
            count[w] += 1
            example.setdefault(w, (slug, s))
cands = sorted(w for w in count if len(w) > 2 and w.lower() not in en_words and w.lower() not in ok)
(here / "words.txt").write_text("\n".join(cands))
bad = subprocess.run(["osascript", "-l", "JavaScript", str(here / "spell.js"), str(here / "words.txt")], capture_output=True, text=True).stdout.split()
lines = []
for w in sorted(bad, key=lambda w: -count[w]):
    slug, s = example[w]
    i = s.find(w); ctx = s[max(0, i - 50): i + len(w) + 40].replace("\n", " ")
    lines.append(f"{w}\t{count[w]}\t{slug}\t…{ctx}…")
(here / "spell-report.txt").write_text("\n".join(lines) + "\n")
print(f"{len(count)} distinct words, {len(cands)} checked, {len(bad)} unknown → spell-report.txt")
