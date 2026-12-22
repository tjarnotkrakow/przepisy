"""catalog.txt -> catalog.json (adds the cuisine adjective) and prints the balance."""
import json, pathlib, re, collections
here = pathlib.Path(__file__).parent
adj = dict(re.findall(r"([A-Z][\w ]+?) \((\w+)\)", (here / "countries.txt").read_text()))
out = []
for line in (here / "catalog.txt").read_text().splitlines():
    if not line.strip() or line.startswith("#"): continue
    slug, title, cat, country, diet, notes = [x.strip() for x in line.split("|")]
    assert re.fullmatch(r"[a-z0-9-]{2,40}", slug), slug
    assert cat in ("Soup", "Starter", "Main", "Dessert") and diet in ("vegetarian", "classic") and country in adj, line
    out.append(dict(slug=slug, title=title, category=cat, country=country, cuisine=adj[country], diet=diet, notes=notes))
slugs = [d["slug"] for d in out]
dup = [s for s, n in collections.Counter(slugs).items() if n > 1]
assert not dup, dup
(here / "catalog.json").write_text(json.dumps(out, ensure_ascii=False, indent=1))
print(len(out), collections.Counter(d["category"] for d in out))
print(collections.Counter((d["category"], d["diet"]) for d in out))
print(sorted(collections.Counter(d["country"] for d in out).items(), key=lambda x: -x[1]))
