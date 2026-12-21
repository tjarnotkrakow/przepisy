# Handoff: Maison Mira v2 (300 recipes) – state on 21.12.2026, 13:10

Lokalna notatka dla Tomasza i dla następnej sesji Claude.

## Done
- `catalog/catalog.txt` → `catalog.json`: 284 new dishes (Claude curated; qwen's draft was unusable). With the 16
  originals: 72 soups, 69 starters, 90 mains, 69 desserts, 30 countries + Australia.
- UI by qwen per `SPEC-300.md`, reviewed and installed (app.js, recipe.js, style.css appended; originals in
  `catalog/ui/orig/`). Tested in headless Chrome: filters, paging, countries, PL plurals, no console errors.
- i18n (Claude): Soups, diet, 31 country names, `courseLine({..})`, `countCountries(n)`.

## Running (catalog/pipeline.sh, background)
gen-recipes.py (EN, ~until 14:30) → build-data.py → tr-recipes.py (PL, ~2 h) → tr/merge-pl.py → `catalog/REPORT.txt`.

## Next session (start fresh, read only this file + REPORT.txt)
1. Read `catalog/REPORT.txt`. Re-run FAILs: `python3 catalog/gen-recipes.py --only a,b` / `tr-recipes.py --only …`,
   then `build-data.py` and `tr/merge-pl.py`.
2. Spot-check ~15 random EN recipes (facts, quantities, vegetarian truth) and ~10 PL ones; patch with a
   `tr/fix-v2.py`-style script, not by hand-editing JSON.
3. One headless Chrome pass on the full data (`tools/cdp.mjs`), then update `docs/local-llm-eval.md` and CLAUDE.md
   (layout section: catalog/).
4. Open question for Tomasz: photos for the 284 new dishes (GPT Image, token from clipboard) or keep placeholders.

## Update 21.12.2026 ~16:50 – Polish texts written by Claude (Tomasz: "ma wyglądać porządnie")
- Task: for every batch `catalog/pl-src/batch-NN.json` (12 × 25 recipes, EN texts) write natural, magazine-quality
  Polish (styl "Kukbuk") of title, subtitle, intro, chef_tip, make_ahead, pairing, inspired_by, tags (same count) into
  `catalog/pl-claude/batch-NN.json` as `{slug: {...}}`. Follow `tr/GLOSSARY.md` (dish names Poles use stay foreign;
  Polish dishes keep their Polish names: Żurek, Bigos, Pierogi ruskie…). No calques ("tarcza z naleśnika"!).
  `python3 tr/merge-pl.py` applies them over qwen's translation and checks them.
- Then steps/ingredients (qwen's): `python3 catalog/spell-pl.py` → `catalog/spell-report.txt` (unknown words per the
  macOS Polish dictionary) → rules in `catalog/fix-pl.tsv` → `python3 catalog/fix-pl.py` → merge-pl. Plus read ~15
  random recipes' steps and add rules for recurring errors.
- Pictures: `BAUER_API_TOKEN="$(pbpaste)" node tools/gen-food-300.js` (Sunburst, Flare fallback, quality low; checks the
  token, stops after 8 failures in a row), then `python3 catalog/build-data.py && python3 tr/merge-pl.py`.
