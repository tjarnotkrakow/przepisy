# MAISON MIRA — "Recipes worth the fuss" — site spec (contract for every file)

A premium, editorial recipe site (think Kinfolk × NYT Cooking × a Michelin restaurant's website). English, British
spelling. Static files, no libraries, no build step, no external requests (no web fonts, no CDNs):

- `index.html` – the shell markup, links `style.css`, loads `app.js` as `<script type="module">`.
- `style.css` – all styling, including print styles.
- `app.js` – ES module: data loading, routing, list, filters, saved, recipe view, scaling, timers, cook mode.
- `data/recipes.json` – array of recipe objects (schema in RECIPES-BRIEF.md). Load with `fetch('data/recipes.json')`.
- `img/hero.jpg` (21:9) and `img/<slug>.jpg` (3:4) for every recipe.

## Design tokens (:root)

- Colours: `--paper:#f5efe4` (warm cream), `--paper-2:#ece3d3`, `--ink:#1d1a16`, `--ink-2:#4a443b`, `--muted:#8a8073`,
  `--line:rgba(29,26,22,.12)`, `--terracotta:#b4532a` (primary accent), `--olive:#5b6838`, `--saffron:#d99a2b`.
  Dark sections (`.dark`): background `#1a1714`, text `#f5efe4`.
- Type: display serif `"Iowan Old Style","Palatino Linotype","Book Antiqua",Palatino,Georgia,serif` (weights 400/600,
  italics used as an accent – e.g. "worth the *fuss*"); UI/body sans `-apple-system,BlinkMacSystemFont,"Segoe UI",
  Roboto,Helvetica,Arial,sans-serif`; small caps labels: sans 11px, letter-spacing .18em, uppercase.
- Sizes: display clamp(2.8rem, 7vw, 6.5rem) line-height .95; h2 clamp(2rem,4vw,3.4rem); body 17px/1.65.
- Layout: max width 1320px, side padding clamp(20px, 5vw, 64px); 12-col feel; generous vertical rhythm (120px sections).
- Details: hairline 1px `--line` rules, 4px radius on images (almost square, editorial), subtle paper grain
  (`body::before` fixed SVG feTurbulence data-URI, opacity .035, pointer-events none), images fade in when loaded
  (`img.loaded`), `::selection` terracotta.

## Structure of index.html (ids/classes are the contract)

```
header.site-header            sticky, paper bg with blur when scrolled (.scrolled)
  a.brand[href="#/"]          "MAISON MIRA" (serif, letter-spaced) + small italic "est. 2026"
  nav.main-nav                a[data-cat="all|Starter|Main|Dessert"] "All recipes / Starters / Mains / Desserts" + a[href="#/saved"] "Saved" with span#savedCount
  button.search-toggle        opens the search overlay
main#app                      the router renders views here
div#searchOverlay.search-overlay   full-screen paper overlay: big serif input#q, live results list ul#qResults (thumb + title + meta), Esc closes
div#toast.toast               small dark pill for messages ("Saved to your recipes")
footer.site-footer            dark: brand, one-line ethos "Cooked slowly, written carefully.", newsletter form (input + button, fake success toast), © 2026 Maison Mira – a fictional kitchen for demo purposes
```

## Views (rendered by app.js into #app; hash routes)

1. `#/` – **Home**
   - `.hero`: full-bleed `img/hero.jpg` (height 88vh, object-fit cover, slow Ken Burns zoom 1 → 1.06 over 20s),
     a left gradient for legibility; overlay text bottom-left: label "WINTER MENU · 2026", display headline
     "Recipes worth the <em>fuss</em>.", lede (max 40ch) "Sixteen dishes for long evenings and good company — tested,
     timed and written so you can cook them with confidence.", two buttons: `.btn.btn-primary` "Browse recipes"
     (scrolls to #recipes) and `.btn.btn-ghost` "Tonight's pick" (opens a random Main).
   - `.intro-strip`: 3 columns with small caps label + serif number: "16 recipes", "4 starters · 6 mains · 6 desserts",
     "Avg. 1h 40m" (computed from data).
   - `.featured` (`.dark` section): the Beef Wellington as a large split feature – image left (60%), right: label
     "THE SHOWSTOPPER", title, subtitle, meta row, "Cook this" button.
   - `#recipes`: heading "The collection" + `.filters` bar (sticky under the header): category chips
     (`button.chip[data-cat]`, active state terracotta), difficulty `select#fDiff` (Any/Easy/Medium/Advanced), time
     `select#fTime` (Any/≤ 45 min/≤ 90 min/≤ 3 h), sort `select#fSort` (Featured/Quickest/A–Z/Lightest), a result count
     `span#count` ("12 recipes"). Filter state lives in the URL query of the hash (`#/?cat=Main&diff=Easy`) so it
     survives reload.
   - `.grid`: responsive grid (4 cols ≥ 1200, 3 ≥ 900, 2 ≥ 600, 1 below), cards `article.card` in a staggered
     masonry feel (every 3rd card in the row offset 40px down on desktop). Card: `.card-media` (img 3:4, hover zoom
     1.04 over .8s, small category label top-left on a paper pill, heart `button.save` top-right toggles saved,
     filled terracotta when saved), `.card-body`: small caps cuisine · difficulty, serif title (2 lines max),
     subtitle (muted, 2 lines clamp), meta icons: clock total time (format "1h 40m"), serves, kcal. Whole card
     clickable → `#/r/<slug>`. Empty state: serif italic "Nothing matches — try fewer filters." + reset button.
   - `.quote` section: big serif italic pull quote "Cooking is just patience that you can eat." — Maison Mira.
2. `#/r/<slug>` – **Recipe**
   - Breadcrumb small caps "Recipes / Mains / Beef Wellington".
   - `.recipe-hero`: 2 columns on desktop: left image (sticky, 4:5, max height 86vh), right: category label, display
     title, italic subtitle, intro paragraph, `.meta-grid` 4 cells (Prep / Cook / Total / Difficulty) + serves & kcal,
     tags as small outlined pills, actions: `button.save` (Save / Saved), `button#printBtn` "Print",
     `button#cookBtn.btn-primary` "Start cook mode".
   - `.recipe-body`: 2 columns (ingredients 1fr | method 1.6fr), ingredients column sticky:
     - Servings stepper: `button#minus`, `span#servings`, `button#plus` (1–24). Quantities rescale live;
       format nicely: fractions for tbsp/tsp/"" units (0.25 → ¼, 0.5 → ½, 0.75 → ¾, 1.5 → 1½, ⅓, ⅔), grams/ml rounded
       sensibly (< 10 → 1 decimal, < 100 → whole, ≥ 100 → nearest 5), null qty shows just the name.
     - Ingredient groups (small caps group title) with checkable rows (`label.ing` with a custom round checkbox; checked
       = line-through + muted). Persist checks per recipe in sessionStorage.
     - "Copy shopping list" button → clipboard (plain text list) + toast.
   - Method: ordered steps `li.step` with a big serif step number, bold title, text; steps with `timer` show a
     `button.timer` "⏱ 12 min" – clicking starts a countdown in the button (mm:ss, pause on 2nd click); at 0 a
     gentle WebAudio chime (3 sine notes) + toast "Timer done: <step title>". Clicking a step's number marks it done
     (`.done`, faded).
   - Side notes after the method: three `aside.note` cards: "Chef's tip" (terracotta rule), "Make ahead" (olive rule),
     "Pairing" (saffron rule). Then small italic "Inspired by …".
   - `.more`: "You might also cook" – 3 cards from the same category (exclude current).
3. `#/saved` – **Saved**: heading "Your recipes", grid of saved cards (localStorage key `mm.saved`, array of slugs),
   empty state with a button back to the collection.
4. **Cook mode** (overlay `div#cook.cook`, opened from the recipe): full-screen dark, one step at a time, huge serif
   text (clamp 1.6rem–3rem), step "3 / 8" counter, progress bar, prev/next buttons and ←/→ keys, the step's timer
   button, ingredients drawer toggle, Esc/close button. Request a screen wake lock (`navigator.wakeLock`) when
   available; release on close.
5. Unknown route → "This page went off the boil." + link home.

## Behaviour

- Router: `hashchange` + initial load; scroll to top on view change (except filter changes); update `document.title`
  ("Beef Wellington — Maison Mira").
- Page transitions: #app fades/rises in (opacity 0 → 1, translateY 12px → 0, .5s).
- Reveal on scroll for `.reveal` (IntersectionObserver adds `.in`).
- Header gets `.scrolled` after 40px.
- Search overlay: `/` or the search button opens it, filters by title, subtitle, cuisine, tags and ingredient names,
  arrow keys move the highlighted result, Enter opens it.
- Accessibility: semantic headings, `aria-pressed` on save buttons, `aria-live` on #count and the toast, focus
  rings (2px terracotta, offset 3px), all images have alt (title), reduced motion: no Ken Burns, no transitions.
- Print (`@media print`): only the recipe title, meta, ingredients and method, black on white, no header/footer/
  buttons/images except a small one.
- Responsive down to 360px: recipe columns stack, filters scroll horizontally, nav collapses to a menu button
  (`button.menu-toggle` toggling `.nav-open` on the header).
