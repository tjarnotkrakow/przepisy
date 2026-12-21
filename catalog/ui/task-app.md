Think very briefly. Update `app.js` of the MAISON MIRA recipe site to implement SPEC-300.md (attached, together with the
current app.js). Return the COMPLETE new app.js in one fenced code block – every existing feature must keep working
(router, saved, search overlay, cook pick, language switch, reveal, toast, etc.).

Exact requirements (from SPEC-300.md, in short):
1. Export a helper `mediaHTML(r, extraClass = '')`: `<img src="${esc(r.image)}" alt="${esc(r.title)}" loading="lazy">`
   when `r.image`, otherwise the `.ph` placeholder markup from the spec (class `ph ph-${r.category.toLowerCase()}`
   plus extraClass, role="img", aria-label = title, `.ph-country` = t('country.' + r.country), `.ph-title` = title,
   `.ph-diet` = t('diet.vegetarian') only when r.diet === 'vegetarian'). Use it in cardHTML (inside .card-media,
   replacing the img), the search result thumbnail (wrap it in `<span class="q-thumb">…</span>`) and the featured
   section figure. Never build `img/${slug}.jpg` any more.
2. Card kicker: `t('country.' + r.country) · t('diff.' + r.difficulty)`; when vegetarian add a third part `🌿`.
3. i18n import: `import { t, getLang, setLang, applyStatic, countRecipes, courseLine, countCountries } from './i18n.js';`
   `courseLine` now takes ONE object: `courseLine({ Soup, Starter, Main, Dessert })` (counts).
4. Intro strip: three stats – collection count, courseLine(counts), and `t('strip.countries')` with
   `countCountries(numberOfDistinctCountries)` (replace the "average cook" stat).
5. parseQuery/queryToHash/applyFilters: add `diet` ('' | 'vegetarian' | 'classic') and `country` (English name).
6. Filters bar: category chips All/Soups/Starters/Mains/Desserts (`cats.Soup` etc.), then a second chip group
   `<div class="chips chips-diet">` with `button.chip[data-diet]` for '' (t('filter.anyDiet')), 'vegetarian'
   ('🌿 ' + t('diet.vegetarian')), 'classic' (t('diet.classic')); then `select#fCountry` (aria-label
   t('country.aria')): first option '' = t('country.all'), then every country in the data sorted by its translated
   label (`localeCompare(label, getLang())`), option text `${label} (${n})` where n = number of recipes matching all
   OTHER active filters (cat, diet, diff, time) in that country; n = 0 → `disabled` (unless it is the selected one).
   Then the existing fDiff, fTime, fSort, #count.
7. Grid paging: keep a module variable `shown = 24`. paintGrid renders only the first `shown` results and, if more
   remain, appends after the grid `<div class="more-wrap"><button id="more" class="btn btn-ghost" type="button">
   ${t('more.btn', {n: remaining})}</button></div>` (put a `<div id="moreSlot"></div>` right after `#grid` in the
   home markup and render the button into it). Clicking #more: shown += 24, repaint grid only, no scroll. Any filter
   change resets shown = 24. paintGrid also refreshes the country option labels/disabled state, the active state of
   both chip groups and the select values.
8. Chip/select handlers: clicking `.chip[data-cat]` sets cat, `.chip[data-diet]` sets diet, `#fCountry` change sets
   country; update the hash with queryToHash (existing pattern – look at how cat/diff are handled now and extend it).
9. Right BEFORE the quote section add
   `<section class="countries reveal"><h2>${t('countries.title')}</h2><div class="country-pills">` with one
   `<a class="country-pill" href="${queryToHash({cat:'',diet:'',diff:'',time:'',sort:'featured',country: C})}" data-country="${C}">${label} <small>${n}</small></a>`
   per country (all recipes, sorted by label). Clicking a pill: preventDefault, set the hash to that link, then
   smooth-scroll to #recipes.
10. markActiveNav keeps working with `data-cat="Soup"`. "Tonight's pick" still picks a random Main.
11. Search index: add `t('country.' + r.country)`, r.country and `t('diet.' + r.diet)` to the searchable words; show at
    most 12 results.
12. Nav links `a[data-cat]` in the header: clicking one goes to `#/?cat=<cat>` (or `#/` for all) – keep the existing
    behaviour, just make sure Soup works.

Keep the code style of the file (small helpers, esc() for every interpolated value, no libraries). ES module.
