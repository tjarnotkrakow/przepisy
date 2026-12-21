Think very briefly. Update `recipe.js` of the MAISON MIRA recipe site (attached, with SPEC-300.md). Return the COMPLETE
new recipe.js in one fenced code block; everything else in it must keep working unchanged (scaling, timers, cook mode,
print, checks, shopping list…).

Changes:
1. Import `mediaHTML` from './app.js' next to cardHTML: `import { cardHTML, mediaHTML } from './app.js';`
2. Recipe hero media: replace `<img src="${esc(r.image)}" alt="${esc(r.title)}">` with
   `${r.image ? `<img src="${esc(r.image)}" alt="${esc(r.title)}">` : mediaHTML(r, 'recipe-ph')}` (keep the wrapper).
3. The label above the title: `${tr('cat.' + r.category)} · ${tr('country.' + r.country)}` (escaped) instead of the
   cuisine; right after the label, when `r.diet === 'vegetarian'`, add
   `<span class="veg-pill">🌿 ${esc(tr('diet.vegetarian'))}</span>`.
4. "You might also cook" (`more`): 3 recipes from the same category (not the current one), sorted so that the same
   country comes first, then the same diet, then the original order (stable). Replace the current one-line filter.
