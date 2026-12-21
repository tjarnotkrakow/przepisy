# MAISON MIRA v2 – 300 recipes: soups, diet and country filters (addendum to SPEC.md)

Everything in SPEC.md still holds unless this file changes it.

## Data changes (data/recipes.json and data/recipes.pl.json)

- About 300 recipes. New keys on every recipe:
  - `category`: `"Soup" | "Starter" | "Main" | "Dessert"` (Soup is new).
  - `country`: English country name, e.g. `"Poland"`, `"Japan"`, `"United States"` (always English in both files –
    it is a filter key). Display it with `t('country.' + r.country)`; i18n has a label for each country.
  - `diet`: `"vegetarian" | "classic"`.
  - `image`: `"img/<slug>.jpg"` or `null`. **Most recipes have no photo (`null`).** Never build the image path from
    the slug any more – always use `r.image`.
- The order in the file is the "Featured" order.

## Placeholder instead of a photo

One shared helper in app.js, exported for recipe.js: `mediaHTML(r, extraClass = '')` returns either
`<img src="${r.image}" alt="${r.title}" loading="lazy">` or, when `r.image` is null:

```html
<div class="ph ph-soup" role="img" aria-label="Żurek">        <!-- ph-soup | ph-starter | ph-main | ph-dessert -->
  <span class="ph-country">Poland</span>                       <!-- t('country.'+r.country) -->
  <span class="ph-title">Żurek</span>
  <span class="ph-diet">Vegetarian</span>                      <!-- only for vegetarian recipes, t('diet.vegetarian') -->
</div>
```

Use it in: the cards, the search results thumbnails, the featured section and the recipe hero (recipe.js).
Style (style.css): `.ph` fills the media box (same aspect ratio as the photo, 3:4 in cards, 4:5 in the recipe hero,
square 56px in search results – there only the first letter of the title, `.ph-title` hidden via `.q-thumb .ph`),
flex column, centred, padding 12%, text-align centre, 4px radius. Background: a soft two-tone gradient per category
on the paper palette – soup `#e9d8c4 → #d9b48f` (warm broth), starter `#dfe3cf → #b9c295` (olive), main
`#ecd2c4 → #c98a6b` (terracotta), dessert `#f1e2c9 → #e2bd7a` (saffron) – plus a subtle inner hairline frame
(`box-shadow: inset 0 0 0 10px rgba(255,255,255,.18), inset 0 0 0 11px rgba(29,26,22,.10)`). `.ph-country`:
small caps label style (11px, .18em, uppercase, `--ink-2`). `.ph-title`: display serif, italic, clamp(1.4rem, 2.2vw,
2rem), line-height 1.05, `--ink`, margin .5em 0. `.ph-diet`: small caps in `--olive`. On card hover the `.ph` zooms
like the image (scale 1.04 over .8s).

## Navigation

`nav.main-nav` (both copies in index.html): All recipes / **Soups** / Starters / Mains / Desserts / Saved.
New link `a[data-cat="Soup"][data-i18n="nav.soups"]`, placed before Starters.

## Home view

- Hero lede and intro strip computed from the data: strip cells "300 recipes", "70 soups · 70 starters · 90 mains ·
  70 desserts" (use `courseLine(counts)` with an object `{Soup, Starter, Main, Dessert}`), and a third cell
  "30 countries" (`t('strip.countries')` label "From", value `countCountries(n)`).
- Featured stays the Beef Wellington.
- `#recipes` filters bar, in this order:
  1. Category chips: All / Soups / Starters / Mains / Desserts (`button.chip[data-cat]`).
  2. Diet chips, a second chip group `.chips.chips-diet`: Any diet / Vegetarian / Classic
     (`button.chip[data-diet=""|"vegetarian"|"classic"]`, vegetarian chip has a small leaf "🌿" before the text).
  3. `select#fCountry`: first option "All countries" (value ""), then every country present in the data, sorted by
     its translated label with `localeCompare(lang)`, each option text "Label (n)" where n = how many recipes match
     the other active filters (category, diet, difficulty, time) in that country. Countries with n = 0 stay in the list
     but are `disabled`.
  4. The existing `select#fDiff`, `select#fTime`, `select#fSort`, and `span#count`.
  On screens < 900px the bar wraps into two rows; chip groups scroll horizontally.
- Query state in the hash: `#/?cat=Soup&diet=vegetarian&country=Poland&diff=Easy&time=45&sort=az` – parseQuery /
  queryToHash / applyFilters handle `diet` and `country` too. Changing any filter re-paints only the grid, the count
  and the country option counts (no scroll jump).
- Grid paging: show the first 24 results, then a centred `button#more.btn.btn-ghost` "Show more (n left)" that
  appends the next 24. Any filter change resets to 24. When everything is shown the button is removed.
- Below the grid, a `.countries` section ("Cook around the world", serif h2): a wrap of pill links, one per country,
  `<a class="country-pill" href="#/?country=Poland">Poland <small>14</small></a>` (label + count in muted small
  text, no flags). Clicking one sets the country filter (other filters cleared), re-paints the grid and scrolls
  smoothly to `#recipes`.

## Recipe view (recipe.js)

- Breadcrumb "Recipes / Soups / Żurek"; label above the title "Soup · Poland" (`cat.` + `country.` labels), plus a
  "Vegetarian" pill (olive outline) for vegetarian recipes.
- Hero media uses `mediaHTML(r, 'recipe-ph')`.
- "You might also cook": 3 recipes from the same category, preferring the same country, then the same diet.

## Search

Search also matches the translated country label, the English country name and the diet label. Result thumbnails
use `mediaHTML`. Show at most 12 results.

## i18n keys to add (tr/ui-en.json and tr/ui-pl.json)

`nav.soups` "Soups"/"Zupy", `cat.Soup` "Soup"/"Zupa", `cats.Soup` "Soups"/"Zupy", `filter.anyDiet` "Any diet"/"Każda
dieta", `diet.vegetarian` "Vegetarian"/"Wegetariańskie", `diet.classic` "Classic"/"Klasyczne", `country.aria`
"Country"/"Kraj", `country.all` "All countries"/"Wszystkie kraje", `more.btn` "Show more ({n} left)"/"Pokaż więcej
(jeszcze {n})", `strip.countries` "From"/"Z", `countries.title` "Cook around the world"/"Kuchnie świata", and
`country.<Name>` for all 30 countries + "Australia".
