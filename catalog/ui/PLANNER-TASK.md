# Task: write `planner.js` – the "Plan a menu" page of the Maison Mira recipe site

Write ONE file: a browser ES module `planner.js` (no dependencies, no build step). Vanilla JS, 2-space indent,
English comments. Answer with the complete file in one fenced ```js block and nothing else.

## Context

- Every recipe object has: `slug`, `title`, `category` ("Starter" | "Soup" | "Main" | "Dessert"), `country`
  (e.g. "Poland"), `diet` ("vegetarian" | "classic"), `image` (path like "img/zurek.jpg", may be null),
  `time.total` (minutes), and `nutrition` = `{kcal, protein, carbs, sugar, fat, fibre}` **per serving**
  (kcal integer, others grams with one decimal). A recipe without `nutrition` is ignored.
- A menu = one serving of one dish from each chosen course. Its totals are the sums of the dishes' `nutrition`.
- Course order in a menu is always: Starter, Soup, Main, Dessert.

## Exports (exact signatures)

```js
export function findMenus(recipes, opts, { count = 6, tries = 40000, rng = Math.random } = {})
export function renderPlanner(app, recipes, { t, esc })
```

### `findMenus(recipes, opts, …)` – pure, no DOM

`opts = { courses: string[], maxKcal, minProtein, maxCarbs, maxSugar, vegetarian }`; the four numbers are numbers
or `null` (null = no limit); `vegetarian` is boolean (true = only `diet === "vegetarian"`).

1. If `courses` is empty return `[]`.
2. Build one pool per chosen course (in the fixed course order): recipes of that category with `nutrition`,
   filtered by `vegetarian`; drop dishes that alone already break `maxKcal`, `maxCarbs` or `maxSugar`.
   If any pool is empty return `[]`.
3. Random search: up to `tries` times pick one random dish from each pool (`Math.floor(rng() * pool.length)`),
   sum the totals, keep the menu only if every set limit holds (`kcal <= maxKcal`, `protein >= minProtein`,
   `carbs <= maxCarbs`, `sugar <= maxSugar`).
4. Variety: skip a menu already found (same slugs) and skip a menu containing a dish that already appears in
   2 accepted menus. Stop when `count` menus are accepted.
5. Return `[{ dishes: [recipe, …], totals: {kcal, protein, carbs, sugar, fat, fibre} }]`, totals rounded
   (kcal to an integer, the rest to one decimal). Sort: by `protein` descending when `minProtein` is set,
   otherwise by `kcal` ascending.

### `renderPlanner(app, recipes, { t, esc })` – the page

`t(key, vars)` returns the UI text for a key (vars replace `{n}` style placeholders); `esc(s)` HTML-escapes.
Write `app.innerHTML` once with this structure (ids and classes are a contract – keep them exactly):

```html
<section class="page planner">
  <h1>{t('plan.title')}</h1>
  <p class="planner-lede">{t('plan.lede')}</p>
  <form id="planForm" class="planner-form" novalidate>
    <fieldset class="planner-courses">
      <legend>{t('plan.courses')}</legend>
      <!-- one per course in the fixed order; Soup and Main checked by default -->
      <label class="chip-check"><input type="checkbox" name="course" value="Starter"> <span>{t('cat.Starter')}</span></label>
      … Soup, Main, Dessert …
    </fieldset>
    <fieldset class="planner-limits">
      <legend>{t('plan.limits')}</legend>
      <label class="limit"><span>{t('plan.maxKcal')}</span><input type="number" id="maxKcal" min="0" step="50" inputmode="numeric" placeholder="{t('plan.noLimit')}"><small>kcal</small></label>
      <label class="limit"><span>{t('plan.minProtein')}</span><input type="number" id="minProtein" min="0" step="5" …><small>g</small></label>
      <label class="limit"><span>{t('plan.maxCarbs')}</span><input type="number" id="maxCarbs" min="0" step="5" …><small>g</small></label>
      <label class="limit"><span>{t('plan.maxSugar')}</span><input type="number" id="maxSugar" min="0" step="5" …><small>g</small></label>
    </fieldset>
    <label class="planner-veg"><input type="checkbox" id="planVeg"> <span>{t('plan.vegOnly')}</span></label>
    <p class="planner-hint">{t('plan.hint')}</p>
    <button class="btn btn-primary" type="submit" id="planGo">{t('plan.go')}</button>
  </form>
  <div id="planResults" class="planner-results" aria-live="polite"></div>
</section>
```

On submit (preventDefault) and on `#planMore` click: read the form (empty input → `null`, otherwise `Number`),
call `findMenus`, and fill `#planResults`:

- No course checked → `<p class="planner-empty">{t('plan.pickCourse')}</p>`.
- No menus → `<p class="planner-empty">{t('plan.none')}</p>`.
- Otherwise:
  ```html
  <p class="planner-count">{t('plan.found', {n: menus.length})}</p>
  <ol class="menu-list">
    <li class="menu-option">
      <div class="menu-totals">
        <strong>{kcal} kcal</strong>
        <span>{t('nutri.protein')} {protein} g</span><span>{t('nutri.carbs')} {carbs} g</span>
        <span>{t('nutri.sugar')} {sugar} g</span><span>{t('nutri.fat')} {fat} g</span>
      </div>
      <ul class="menu-dishes">
        <li class="menu-dish">
          <a href="#/r/{slug}">
            <img src="{image}" alt="" loading="lazy">   <!-- or <span class="menu-ph"></span> when image is null -->
            <span class="menu-dish-text">
              <small>{t('cat.' + category)} · {t('country.' + country)}{diet === 'vegetarian' ? ' 🌿' : ''}</small>
              <b>{title}</b>
              <em>{kcal} kcal · {t('nutri.protein')} {protein} g</em>
            </span>
          </a>
        </li>
      </ul>
    </li>
  </ol>
  <button class="btn btn-ghost" type="button" id="planMore">{t('plan.more')}</button>
  ```
  Numbers in the results: grams rounded to integers (`Math.round`), kcal as is.

Also: remember the last form state in `sessionStorage` key `mm.plan` (JSON of opts) and restore it when the page is
rendered again, then run the search immediately if a state was restored. Attach event listeners only inside `app`.
Escape every recipe text with `esc`.
