Think very briefly. Write the CSS to APPEND to style.css of the MAISON MIRA recipe site for the new parts in
SPEC-300.md (attached with the current style.css – reuse its custom properties, fonts and breakpoints). Return ONLY
the new rules (not the old file) in one fenced css code block.

Needed:
1. `.ph` placeholder exactly as the spec says (gradients per `.ph-soup/.ph-starter/.ph-main/.ph-dessert`, inner
   frame shadow, flex column centred, padding 12%, `.ph-country`, `.ph-title`, `.ph-diet`). In cards `.card-media .ph`
   fills the 3:4 box (`aspect-ratio: 3/4; width:100%`) and zooms on `.card:hover` like the img (scale 1.04, .8s).
   In the recipe hero `.recipe-ph` is 4:5, max-height 86vh, `.ph-title` there clamp(2rem, 4vw, 3.4rem). In the featured
   section `.featured figure .ph` fills the figure height (min-height 420px). In search results `.q-thumb` is a 56px
   square (overflow hidden, radius 4px, flex none); `.q-thumb img, .q-thumb .ph` 56×56 object-fit cover; `.q-thumb .ph`
   padding 4px, no frame shadow, `.ph-country` and `.ph-diet` hidden, `.ph-title` 9px, line-height 1.1, 3-line clamp.
2. `.chips-diet` – same chips, small gap from the category chips; on < 900px both chip groups scroll horizontally
   (`overflow-x:auto; flex-wrap:nowrap; scrollbar-width:none`). `.filters` wraps (`flex-wrap: wrap; row-gap: 12px`).
3. `#fCountry` styled like the other selects (copy their look); `option:disabled` muted.
4. `.more-wrap` centred, margin 56px 0 0; `#more` min-width 260px.
5. `.countries` section: max width/side padding like other sections, padding 96px 0 40px, h2 like the other h2s;
   `.country-pills` flex wrap, gap 10px; `.country-pill` hairline border var(--line), radius 999px, padding 9px 16px,
   sans 14px, ink colour, no underline, transition background .25s; hover/focus: background var(--ink), colour
   var(--paper); `small` inside: muted, 12px, margin-left 6px (on hover colour paper with opacity .7).
6. `.veg-pill`: inline-flex, olive outline (1px var(--olive)), colour var(--olive), radius 999px, padding 3px 10px,
   small caps label style (11px, letter-spacing .18em, uppercase), margin-left 10px, vertical-align middle.
7. Print: hide `.countries`, `.more-wrap`, `.ph` in print.
