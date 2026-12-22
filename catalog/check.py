#!/usr/bin/env python3
"""Check recipe sources:  python3 catalog/check.py slug [slug ...]   |   --all [--errors]
ERROR = breaks the site, the diet or the EN/PL parity. WARN = suspicious text or an ingredient that no step mentions."""
import json, re, sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import lib

TAGS = json.loads((lib.CAT / "tags.json").read_text())
_items = lib.CAT / "shopping" / "items.json"
UNITS = {"g", "ml", "tbsp", "tsp", "pinch", ""}
MEAT = re.compile(r"\b(beef|pork|lamb|mutton|veal|chicken|duck|goose|turkey|rabbit|venison|goat(?!['’]?s? (?:cheese|milk|curd|yogh?urt|butter))|bacon|ham|pancetta|prosciutto|guanciale|"
                  r"chorizo|sausages?|kielbasa|salami|lard|suet|gelatine?|anchov\w*|fish|salmon|tuna|cod|haddock|herring|sardines?|mackerel|trout|"
                  r"prawns?|shrimps?|crab|lobster|crayfish|mussels?|clams?|squid|octopus|scallops?|oysters?|bonito|katsuobushi|meat|bone marrow|oxtail|tripe|liver|"
                  r"fish sauce|shrimp paste|worcestershire)\b", re.I)
MEAT_OK = re.compile(r"vegetable|vegetarian|vegan|plant|mushroom|soya?|seaweed|kombu|flaxseed|coconut|meatless|meat-free|instead of|without|replace|traditional|"
                     r"oyster mushroom|goat['’]?s|duck eggs?|fishless|agar|tomato(es)?\b.{0,12}(beef|steak)|beef(steak)? tomato|goose ?berr|turkey (?:red|figs?)", re.I)
NOTVEGAN = re.compile(r"\b(butter|milk|cream|cheese|eggs?|yolks?|honey|yogh?urt|ghee|parmesan|feta|curd|buttermilk|paneer|halloumi|mozzarella|ricotta|mascarpone)\b", re.I)
VEGAN_OK = re.compile(r"coconut|almond|soya?|oat|rice milk|vegan|plant|cocoa butter|peanut butter|nut butter|butter beans?|cream of tartar|butternut|instead|or ", re.I)
FOREIGN = re.compile(r"[^\x00-\x7F\u00A0-\u024F\u02BB-\u02BF\u1E00-\u1EFF\u2010-\u2027\u2030-\u206F\u00B0\u2150-\u215F\u2212\u00D7]")
EN_BAD = re.compile(r"\bunlock|\belevat(e|es|ed|ing)\b|testament to|symphony|hug in a|\bjewel\b|beating heart|heart and soul|non-negotiable|game[- ]changer|culinary journey|tapestry|"
                    r"\bbeloved\b|quintessen|love letter|dance of|masterclass|food of the gods|magic(al)? happens", re.I)
PL_BAN = re.compile(r"bawar(?!sk|i)|kisł[aeiy]|\btarcz[aąęy]\b|powinieneś|powinnaś|pocieszaj|pocieszeni|klejnot|\bper(?:ła|łą|łę|ły|le)\b(?! kasz)|kwintesencj|objawieni|uścisk|akt oddania|niepodważaln|"
                    r"definiując|skoncentrow(uje|ują)|bogactw|kręgosłup|symfoni|celebracj|trzeszcz|w ustach|bogat(y|a|e|ego|ej|ą) (sos|bulion|wywar|smak|krem|zup|gulasz|rosół|danie|masa|pasta|w miso)|"
                    r"resztkow|pięknie (współgra|przełam|podkreśl|komponuje|uzupełni|zgryw)|doskonale (komponuje|współgra)|rozpływając\w+ się w|\bdressing|\btopping|\brelish|\bkęs|doznani|zasłużył\w* na miejsce", re.I)
PL_BAN_CASE = re.compile(r"(?<=[a-ząćęłńóśźż,] )(Ci|Cię|Twój|Twoja|Twoje|Twoich|Tobie)\b")
WINE = r"(win\w*|cydr\w*|sherry|szampan\w*|cav\w+|prosecco|riesling\w*|wermut\w*|marsal\w*|martini|sake|porto|mader\w*|biał\w+ win\w*|czerwon\w+ win\w*|różow\w+ win\w*|ciast\w+|wersj\w+|wypiek\w*|crémant|chablis|muscadet|musując\w+)"
WYTR = re.compile(rf"\bwytrawn\w+(?!\W+(?:\w+\W+){{0,2}}{WINE})", re.I)
STOP = set("""fresh ground large small medium fine flaky dried unsalted salted plain white black whole ripe cold warm water with from good quality extra virgin light dark brown
yellow green raw boneless skinless skin finely freshly runny strong free range neutral thick thin leaves leaf seeds powder pods stick sticks cloves clove smoked sweet pure instant baby long
short grain sour young mixed toasted roasted cooked double single tinned canned pickled frozen soft hard full half juice zest paste sauce oil flour""".split())
nums = lambda s: sorted(re.findall(r"\d+", s))


def strings(o):
    if isinstance(o, str): yield o
    elif isinstance(o, dict):
        for v in o.values(): yield from strings(v)
    elif isinstance(o, list):
        for v in o: yield from strings(v)


def check(r, dish=None):
    """(errors, warnings) for one bilingual source."""
    E, W = [], []
    if set(r) != set(lib.TOP): return [f"top-level keys: missing {sorted(set(lib.TOP) - set(r))}, extra {sorted(set(r) - set(lib.TOP))}"], []
    if dish:
        for k in ("slug", "category", "country", "diet"):
            if r[k] != dish[k]: E.append(f"{k} is {r[k]!r}, the catalog says {dish[k]!r}")
    if r["category"] not in ("Soup", "Starter", "Main", "Dessert"): E.append("category")
    if r["diet"] not in ("classic", "vegetarian"): E.append("diet")
    if r["difficulty"] not in ("Easy", "Medium", "Advanced"): E.append("difficulty")
    t = r["time"]
    if set(t) != {"prep", "cook", "rest"} or any(type(v) is not int or v < 0 for v in t.values()): E.append("time must be {prep, cook, rest} in whole minutes")
    elif not 5 <= sum(t.values()) <= 21600: E.append(f"total time {sum(t.values())}")
    if type(r["serves"]) is not int or not 1 <= r["serves"] <= 24: E.append("serves")
    if not isinstance(r["kcal_est"], (int, float)) or not 30 <= r["kcal_est"] <= 1900: E.append("kcal_est")
    for lang in ("en", "pl"):
        x = r[lang]
        if set(x) != set(lib.TEXT): E.append(f"{lang} keys: {sorted(set(x) ^ set(lib.TEXT))}"); return E, W
        for k in lib.TEXT:
            if k != "tags" and (not isinstance(x[k], str) or len(x[k].strip()) < 3): E.append(f"{lang}.{k} is empty")
        if len(x["subtitle"]) > (95 if lang == "en" else 115): W.append(f"{lang}.subtitle has {len(x['subtitle'])} characters")
        if not 110 <= len(x["intro"]) <= 560: W.append(f"{lang}.intro has {len(x['intro'])} characters")
    en, pl = r["en"], r["pl"]
    if not isinstance(en["tags"], list) or not 2 <= len(en["tags"]) <= 4: E.append("2-4 tags")
    else:
        unknown = [g for g in en["tags"] if g not in TAGS]
        if unknown: E.append(f"tags not in tags.json: {unknown}")
        elif pl["tags"] != [TAGS[g] for g in en["tags"]]: E.append(f"pl.tags must be {[TAGS[g] for g in en['tags']]}")
    if not isinstance(r["ingredients"], list) or not 1 <= len(r["ingredients"]) <= 5: E.append("1-4 ingredient groups"); return E, W
    names, seen = [], set()
    for g in r["ingredients"]:
        if set(g) != {"en", "pl", "items"} or not g["items"]: E.append("ingredient group must be {en, pl, items}"); return E, W
        for i in g["items"]:
            if not isinstance(i, list) or len(i) != 6: E.append(f"item must have 6 fields: {i}"); return E, W
            q, u, ne, noe, np, nop = i
            if u not in UNITS: E.append(f"unit {u!r} ({ne})")
            if q is not None and (isinstance(q, bool) or not isinstance(q, (int, float)) or q <= 0): E.append(f"qty {q!r} ({ne})")
            if q is None and u: E.append(f"qty null with unit {u!r} ({ne})")
            if any(not isinstance(s, str) for s in (ne, noe, np, nop)) or not ne.strip() or not np.strip(): E.append(f"empty name in {i}"); continue
            if bool(noe) != bool(nop): W.append(f"note only in one language: {ne} ({noe!r} / {nop!r})")
            if u in ("g", "ml") and q and q > 6000: W.append(f"{q} {u} {ne}")
            if u == "tbsp" and q and q > 16: W.append(f"{q} tbsp {ne}: use g or ml")
            names.append((ne, noe))
            full = f"{ne} {noe}"
            if r["diet"] == "vegetarian" and MEAT.search(ne) and not MEAT_OK.search(full): E.append(f"not vegetarian: {ne}")
            if "vegan" in en["tags"] and NOTVEGAN.search(ne) and not VEGAN_OK.search(full): E.append(f"tagged vegan but has {ne}")
    if not 3 <= len(names): E.append("fewer than 3 ingredients")
    if not isinstance(r["steps"], list) or not 4 <= len(r["steps"]) <= 10: E.append("5-9 steps"); return E, W
    alltext = ""
    for n, s in enumerate(r["steps"], 1):
        if set(s) != {"timer", "en", "pl"} or len(s["en"]) != 2 or len(s["pl"]) != 2: E.append(f"step {n} must be {{timer, en: [title, text], pl: [title, text]}}"); return E, W
        if s["timer"] is not None and (type(s["timer"]) is not int or s["timer"] <= 0): E.append(f"step {n}: timer {s['timer']!r}")
        a, b = nums(s["en"][1]), nums(s["pl"][1])
        if a != b: E.append(f"step {n}: numbers differ, EN {a} vs PL {b}")
        for lang in ("en", "pl"):
            if len(s[lang][1]) < 50: W.append(f"step {n} {lang} is very short")
            if len(s[lang][1]) > 720: W.append(f"step {n} {lang} has {len(s[lang][1])} characters")
        if r["diet"] == "vegetarian" and re.search(r"\b(chicken|beef|fish|pork|meat) (stock|broth)\b", s["en"][1], re.I) and not MEAT_OK.search(s["en"][1]): E.append(f"step {n}: not vegetarian stock")
        alltext += " " + " ".join(s["en"])
    low = alltext.lower()
    for ne, noe in names:
        words = [w for w in re.findall(r"[^\W\d_]{3,}", ne.lower()) if w not in STOP] or [w for w in re.findall(r"[^\W\d_]{3,}", ne.lower())]
        if words and not any(w[:4 if len(w) < 6 else 5] in low for w in words): W.append(f"no step mentions: {ne}")
    for s in strings(r):
        if FOREIGN.search(s): E.append(f"foreign characters {FOREIGN.findall(s)[:4]} in {s[:50]!r}")
        if "..." in s or "…" in s: E.append(f"ellipsis in {s[:50]!r}")
        if "&amp;" in s or "&#" in s: E.append("html entity")
        if s != s.strip() or "  " in s: W.append(f"stray spaces in {s[:50]!r}")
    ens = [en[k] for k in ("subtitle", "intro", "chef_tip", "make_ahead", "pairing")] + [x for s in r["steps"] for x in s["en"]]
    for s in ens:
        m = EN_BAD.search(s)
        if m: W.append(f"EN cliché {m.group(0)!r}: {s[max(0, m.start() - 25):m.end() + 25]!r}")
    pls = {k: pl[k] for k in ("title", "subtitle", "intro", "chef_tip", "make_ahead", "pairing", "inspired_by")}
    for n, s in enumerate(r["steps"], 1): pls[f"step {n}"] = " | ".join(s["pl"])
    for g in r["ingredients"]:
        for i in g["items"]: pls[f"item {i[4]}"] = i[4] + " | " + i[5]
    for k, s in pls.items():
        for rx in (PL_BAN, PL_BAN_CASE):
            m = rx.search(s)
            if m: W.append(f"PL {k}: {m.group(0)!r} in {s[max(0, m.start() - 25):m.end() + 25]!r}")
        m = WYTR.search(s)
        if m and k != "pairing": W.append(f"PL {k}: 'wytrawny' about food in {s[max(0, m.start() - 25):m.end() + 25]!r}")
    return E, W


def main():
    a = sys.argv[1:]
    cat = {d["slug"]: d for d in json.loads((lib.CAT / "catalog.json").read_text())}
    slugs = [x for x in a if not x.startswith("--")] or ([f.stem for f in sorted(lib.SRC.glob("*.json"))] if "--all" in a else [])
    ne = nw = 0
    for s in slugs:
        f = lib.SRC / f"{s}.json"
        if not f.exists(): print(f"{s}: ERROR no file {f}"); ne += 1; continue
        try: r = json.loads(f.read_text())
        except Exception as e: print(f"{s}: ERROR invalid JSON: {e}"); ne += 1; continue
        E, W = check(r, cat.get(s))
        if s not in cat: W.append("slug not in catalog.json")
        for x in dict.fromkeys(E): print(f"{s}: ERROR {x}")
        if "--errors" not in a:
            for x in dict.fromkeys(W): print(f"{s}: WARN {x}")
        ne += bool(E); nw += bool(W)
    print(f"{len(slugs)} checked, {ne} with errors, {nw} with warnings" + (" - OK" if not ne and not nw else ""))


if __name__ == "__main__":
    main()
