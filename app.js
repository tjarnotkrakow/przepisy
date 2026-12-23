import { renderRecipe, fmtTime } from './recipe.js';
import { renderPlanner } from './planner.js';
import { renderShopping, parseMenu, readPeople, defaultPortions } from './shopping.js';
import { renderBasket, emptyBasketHTML, readBasket, addDishes, removeDish, restoreBasket, onBasketChange } from './basket.js';
import { t, getLang, setLang, applyStatic, countRecipes, courseLine, countCountries, unitLabel, CONTINENTS } from './i18n.js';

/* ---------- tiny helpers ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ESC_MAP[c]);

const reduceMotion = () =>
  window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const HEART = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
  <path d="M12 20.5S3.5 14.9 3.5 9.4A4.4 4.4 0 0 1 12 7.2a4.4 4.4 0 0 1 8.5 2.2c0 5.5-8.5 11.1-8.5 11.1z"
    fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>`;

const BASKET = `<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
  <path d="M3.5 10h17l-1.7 9.2a1 1 0 0 1-1 .8H6.2a1 1 0 0 1-1-.8zM8 10l3-6M16 10l-3-6"/><path class="basket-mark" d="M9 14.9l2.2 2.2 4-4.2"/></svg>`;

/* ---------- state ---------- */
let recipes = [];
let bySlug = new Map();
let saved = [];
let lastRouteKey = '';
let lastQuery = '';
let shown = 24;
let pendingScroll = null;   // a selector render() scrolls to instead of the top (menu → straight to the grid)

/* ---------- media helper ---------- */
export function mediaHTML(r, extraClass = '') {
  if (r.image) {
    return `<img src="${esc(r.image)}" alt="${esc(r.title)}" loading="lazy">`;
  }
  const cls = ['ph', `ph-${r.category.toLowerCase()}`, extraClass].filter(Boolean).join(' ');
  const dietSpan = r.diet === 'vegetarian'
    ? `<span class="ph-diet">${esc(t('diet.vegetarian'))}</span>`
    : '';
  return `<div class="${cls}" role="img" aria-label="${esc(r.title)}">
  <span class="ph-country">${esc(t('country.' + r.country))}</span>
  <span class="ph-title">${esc(r.title)}</span>
  ${dietSpan}
</div>`;
}

/* ---------- saved ---------- */
function loadSaved() {
  try {
    const raw = JSON.parse(localStorage.getItem('mm.saved') || '[]');
    saved = Array.isArray(raw) ? raw.filter((s) => typeof s === 'string') : [];
  } catch {
    saved = [];
  }
}
function persistSaved() {
  try {
    localStorage.setItem('mm.saved', JSON.stringify(saved));
  } catch { /* ignore */ }
}
export function isSaved(slug) {
  return saved.indexOf(slug) !== -1;
}
function updateSavedCount() {
  const el = $('#savedCount');
  if (el) el.textContent = String(saved.length);
}
function syncSaveButtons(slug) {
  const on = isSaved(slug);
  const r = bySlug.get(slug);
  $$(`.save[data-slug]`).forEach((btn) => {
    if (btn.dataset.slug !== slug) return;
    btn.setAttribute('aria-pressed', String(on));
    if (r) btn.setAttribute('aria-label', t(on ? 'save.remove' : 'save.add', { title: r.title }));
  });
}
export function toggleSave(slug) {
  const i = saved.indexOf(slug);
  let now;
  if (i === -1) {
    saved.push(slug);
    now = true;
  } else {
    saved.splice(i, 1);
    now = false;
  }
  persistSaved();
  updateSavedCount();
  syncSaveButtons(slug);
  toast(t(now ? 'toast.saved' : 'toast.removed'));
  return now;
}

/* ---------- basket ---------- */
let basket = new Map();   // slug -> portions, a copy of what basket.js keeps, for the buttons and the badge

function loadBasketState() {
  basket = new Map(readBasket().dishes.filter((d) => bySlug.has(d.slug)).map((d) => [d.slug, d.portions]));
}
/** Badge in the header and every basket button on the page. */
function syncBasket() {
  loadBasketState();
  const link = $('.basket-link');
  if (link) {
    link.setAttribute('aria-label', t('nav.basketAria', { n: basket.size }));
    link.title = t('nav.basket');
    $('#basketCount').textContent = String(basket.size);
    $('#basketCount').hidden = !basket.size;
  }
  $$('.basket-btn[data-slug]').forEach(paintBasketButton);
}
/** A round button on a card, or a wide one with text (recipe page) that also knows the chosen number of portions. */
function basketButtonState(slug, portions) {
  if (!basket.has(slug)) return 'add';
  return portions == null || basket.get(slug) === portions ? 'in' : 'update';
}
function paintBasketButton(btn) {
  const { slug } = btn.dataset;
  const portions = btn.dataset.portions ? Number(btn.dataset.portions) : null;
  const state = basketButtonState(slug, portions);
  btn.dataset.state = state;
  btn.setAttribute('aria-pressed', String(state === 'in'));
  if (btn.classList.contains('btn')) btn.textContent = t(`basket.${state}`, { n: portions });
  else btn.setAttribute('aria-label', t(state === 'in' ? 'basket.removeAria' : 'basket.addAria', { title: (bySlug.get(slug) || {}).title || '' }));
}
const seeBasket = () => ({ label: t('toast.seeBasket'), run: () => { location.hash = '#/basket'; } });
const undo = (before) => ({ label: t('toast.undo'), run: () => { restoreBasket(before); refreshBasketPage(); } });

function pressBasketButton(btn) {
  const { slug } = btn.dataset;
  const r = bySlug.get(slug);
  if (!r) return;
  const portions = btn.dataset.portions ? Number(btn.dataset.portions) : null;
  loadBasketState();
  const state = basketButtonState(slug, portions);
  if (state === 'in') {
    toast(t('toast.basketRemoved', { title: r.title }), undo(removeDish(slug)));
    return;
  }
  const n = portions ?? r.serves;
  addDishes([{ slug, portions: n }]);
  toast(state === 'add' ? t('toast.basketAdded', { title: r.title }) : t('toast.basketUpdated', { n, title: r.title }), seeBasket());
}
/** Several dishes at once: a planned menu, or the shopping list of one. */
function menuToBasket(list, opts) {
  if (!list.length) { toast(t('shop.empty')); return; }
  addDishes(list, opts);
  toast(t('toast.basketMenu'), seeBasket());
}

function loadBasketPage() {
  loadBasketState();
  return basket.size ? Promise.all([loadProducts(), ...Array.from(basket.keys(), loadRecipe)]) : Promise.resolve([]);
}
function drawBasketPage(app, [products, ...full]) {
  if (!full.length) { app.innerHTML = emptyBasketHTML({ t, esc }); return; }
  renderBasket(app, new Map(full.map((r) => [r.slug, r])), {
    t, esc, lang: getLang(), unitLabel, toast, products,
    onRemoved: (msg, before) => toast(msg, undo(before)),
    onEmpty: () => {
      app.innerHTML = emptyBasketHTML({ t, esc });
      window.scrollTo({ top: 0, behavior: 'auto' });
      $('.empty .btn', app).focus({ preventScroll: true });
    },
  });
}
/** The basket was changed from outside the page (undo, another tab): draw it again where the reader is. */
async function refreshBasketPage() {
  const token = routeToken;
  if (currentHash() !== '#/basket') return;
  try {
    const data = await loadBasketPage();
    if (token !== routeToken) return;
    drawBasketPage($('#app'), data);
    afterRender();
  } catch { toast(t('load.text')); }
}

/* ---------- toast ---------- */
let toastTimer = null;
/** action: { label, run } adds a button (undo, see the basket) and leaves more time to press it. */
export function toast(msg, action = null) {
  const el = $('#toast');
  if (!el) return;
  const hide = () => {
    if (action && el.matches(':hover, :focus-within')) { toastTimer = setTimeout(hide, 1500); return; }
    el.classList.remove('show');
    const old = $('button', el);
    if (old) old.tabIndex = -1;
  };
  el.textContent = msg;
  el.classList.toggle('has-action', !!action);
  if (action) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = action.label;
    b.addEventListener('click', () => { el.classList.remove('show'); b.remove(); action.run(); });
    el.append(b);
  }
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hide, action ? 7000 : msg.length > 50 ? 6000 : 2600);
}

/* ---------- card ---------- */
export function cardHTML(r) {
  const on = isSaved(r.slug);
  const kicker = `${esc(t('country.' + r.country))} · ${esc(t('diff.' + r.difficulty))}${r.diet === 'vegetarian' ? ' 🌿' : ''}`;
  return `<article class="card reveal" data-slug="${esc(r.slug)}">
  <a class="card-link" href="#/r/${encodeURIComponent(r.slug)}">
    <div class="card-media">
      ${mediaHTML(r)}
      <span class="card-cat">${esc(t(`cat.${r.category}`))}</span>
    </div>
    <div class="card-body">
      <p class="card-kicker">${kicker}</p>
      <h3 class="card-title">${esc(r.title)}</h3>
      <p class="card-sub">${esc(r.subtitle)}</p>
      <ul class="card-meta">
        <li>⏱ ${esc(fmtTime(r.time.total))}</li>
        <li>${esc(t('card.serves', { n: r.serves }))}</li>
        <li>${esc(t('card.kcal', { n: r.kcal }))}</li>
      </ul>
    </div>
  </a>
  <button class="save" type="button" data-slug="${esc(r.slug)}" aria-pressed="${on}" aria-label="${esc(t(on ? 'save.remove' : 'save.add', { title: r.title }))}">${HEART}</button>
  <button class="basket-btn card-basket" type="button" data-slug="${esc(r.slug)}" aria-pressed="${basket.has(r.slug)}" aria-label="${esc(t(basket.has(r.slug) ? 'basket.removeAria' : 'basket.addAria', { title: r.title }))}">${BASKET}</button>
</article>`;
}

/* ---------- filtering ---------- */
function parseQuery(q) {
  const out = { cat: '', diet: '', country: '', diff: '', time: '', sort: 'featured' };
  new URLSearchParams(q || '').forEach((v, k) => {
    if (k in out) out[k] = v;
  });
  if (!out.sort) out.sort = 'featured';
  return out;
}
function queryToHash(q) {
  const p = new URLSearchParams();
  if (q.cat) p.set('cat', q.cat);
  if (q.diet) p.set('diet', q.diet);
  if (q.country) p.set('country', q.country);
  if (q.diff) p.set('diff', q.diff);
  if (q.time && q.time !== 'any') p.set('time', q.time);
  if (q.sort && q.sort !== 'featured') p.set('sort', q.sort);
  const s = p.toString();
  return s ? `#/?${s}` : '#/';
}
function applyFilters(list, q) {
  let out = list.slice();
  if (q.cat) out = out.filter((r) => r.category === q.cat);
  if (q.diet) out = out.filter((r) => r.diet === q.diet);
  if (q.country) {   // one country, or a whole region ("Asia")
    const region = regionOf(q.country);
    out = out.filter((r) => (region ? region.includes(r.country) : r.country === q.country));
  }
  if (q.diff) out = out.filter((r) => r.difficulty === q.diff);
  if (q.time && q.time !== 'any') out = out.filter((r) => Number(r.time.total) <= Number(q.time));
  if (q.sort === 'quick') out.sort((a, b) => a.time.total - b.time.total);
  else if (q.sort === 'az') out.sort((a, b) => a.title.localeCompare(b.title, document.documentElement.lang));
  else if (q.sort === 'light') out.sort((a, b) => a.kcal - b.kcal);
  return out;
}

/* ---------- country helpers ---------- */
const regionOf = (id) => (Object.hasOwn(CONTINENTS, id) ? CONTINENTS[id] : null);
const placeLabel = (id) => t(id ? `${regionOf(id) ? 'continent' : 'country'}.${id}` : 'country.all');

function allCountries() {
  const set = new Set();
  recipes.forEach((r) => { if (r.country) set.add(r.country); });
  return Array.from(set);
}

/** Recipes per country under the other filters; the chosen country itself must not count, or all the others would show 0. */
function countryCounts(q) {
  const filtered = applyFilters(recipes, { ...q, country: '' });
  const counts = {};
  filtered.forEach((r) => {
    if (r.country) counts[r.country] = (counts[r.country] || 0) + 1;
  });
  return counts;
}

function sortedCountryLabels() {
  const countries = allCountries();
  return countries
    .map((c) => ({ country: c, label: t('country.' + c) }))
    .sort((a, b) => a.label.localeCompare(b.label, getLang()));
}

/** [{ id, label, countries: [{country, label}] }] – only continents and countries that have recipes. */
function byContinent() {
  const present = sortedCountryLabels();
  return Object.entries(CONTINENTS)
    .map(([id, list]) => ({ id, label: t('continent.' + id), countries: present.filter((c) => list.includes(c.country)) }))
    .filter((c) => c.countries.length);
}

/* ---------- featured: a random dish (with a photo when there are any), kept until "Pick another" ---------- */
let featuredSlug = '';
function pickFeatured() {
  const withPhoto = recipes.filter((r) => r.image && r.slug !== featuredSlug);
  const pool = withPhoto.length ? withPhoto : recipes.filter((r) => r.slug !== featuredSlug);
  const r = pool[Math.floor(Math.random() * pool.length)] || recipes[0];
  featuredSlug = r.slug;
  return r;
}
function featuredHTML(feature) {
  return `<section class="featured dark" id="featured">
  <figure>${mediaHTML(feature)}</figure>
  <div>
    <p class="label">${esc(t('featured.label'))} · ${esc(t('country.' + feature.country))}</p>
    <h2>${esc(feature.title)}</h2>
    <p class="sub">${esc(feature.subtitle)}</p>
    <ul class="card-meta">
      <li>⏱ ${esc(fmtTime(feature.time.total))}</li>
      <li>${esc(t('card.serves', { n: feature.serves }))}</li>
      <li>${esc(t('card.kcal', { n: feature.kcal }))}</li>
    </ul>
    <div class="featured-actions">
      <a class="btn btn-primary" href="#/r/${encodeURIComponent(feature.slug)}">${esc(t('featured.cta'))}</a>
      <button class="featured-reroll" type="button" id="reroll">↻ ${esc(t('featured.another'))}</button>
    </div>
  </div>
</section>`;
}

/* ---------- home view ---------- */
function homeHTML(q) {
  const counts = { Soup: 0, Starter: 0, Main: 0, Dessert: 0 };
  recipes.forEach((r) => { if (counts[r.category] != null) counts[r.category] += 1; });
  const feature = bySlug.get(featuredSlug) || pickFeatured();

  const catChips = [['', t('filter.all')], ['Soup', t('cats.Soup')], ['Starter', t('cats.Starter')], ['Main', t('cats.Main')], ['Dessert', t('cats.Dessert')]]
    .map(([v, label]) => `<button class="chip${q.cat === v ? ' active' : ''}" type="button" data-cat="${esc(v)}" aria-pressed="${q.cat === v}">${esc(label)}</button>`)
    .join('');

  const dietChips = [['', t('filter.anyDiet')], ['vegetarian', '🌿 ' + t('diet.vegetarian')], ['classic', t('diet.classic')]]
    .map(([v, label]) => `<button class="chip${q.diet === v ? ' active' : ''}" type="button" data-diet="${esc(v)}" aria-pressed="${q.diet === v}">${esc(label)}</button>`)
    .join('');

  return `<section class="hero">
  <img class="hero-img" src="img/hero.jpg" alt="${esc(t('hero.alt'))}">
  <div class="hero-copy">
    <p class="label">${esc(t('hero.label'))}</p>
    <h1 class="display">${t('hero.titleHtml')}</h1>
    <p class="lede">${esc(t('hero.lede', { recipes: countRecipes(recipes.length), countries: countCountries(allCountries().length) }))}</p>
    <div class="hero-actions">
      <a class="btn btn-primary" href="#recipes">${esc(t('hero.browse'))}</a>
      <button class="btn btn-ghost" type="button" id="pick">${esc(t('hero.pick'))}</button>
    </div>
  </div>
</section>

<section class="intro-strip">
  <div class="stat"><span class="stat-label">${esc(t('strip.collection'))}</span><strong class="stat-num">${esc(countRecipes(recipes.length))}</strong></div>
  <div class="stat"><span class="stat-label">${esc(t('strip.course'))}</span><strong class="stat-num">${esc(courseLine(counts))}</strong></div>
  <div class="stat"><span class="stat-label">${esc(t('strip.countries'))}</span><strong class="stat-num">${esc(countCountries(allCountries().length))}</strong></div>
</section>

${featuredHTML(feature)}

<section id="recipes">
  <h2>${esc(t('coll.title'))}</h2>
  <div class="filters">
    <div class="chips">${catChips}</div>
    <div class="chips chips-diet">${dietChips}</div>
    <div class="country-pick">
      <button type="button" id="fCountry" aria-expanded="false" aria-controls="countryPanel"></button>
      <div class="country-panel" id="countryPanel" role="group" aria-label="${esc(t('country.aria'))}" hidden></div>
    </div>
    <select id="fDiff" aria-label="${esc(t('diff.aria'))}">
      <option value="">${esc(t('diff.any'))}</option>
      <option value="Easy"${q.diff === 'Easy' ? ' selected' : ''}>${esc(t('diff.Easy'))}</option>
      <option value="Medium"${q.diff === 'Medium' ? ' selected' : ''}>${esc(t('diff.Medium'))}</option>
      <option value="Advanced"${q.diff === 'Advanced' ? ' selected' : ''}>${esc(t('diff.Advanced'))}</option>
    </select>
    <select id="fTime" aria-label="${esc(t('time.aria'))}">
      <option value="any"${!q.time || q.time === 'any' ? ' selected' : ''}>${esc(t('time.any'))}</option>
      <option value="45"${q.time === '45' ? ' selected' : ''}>${esc(t('time.45'))}</option>
      <option value="90"${q.time === '90' ? ' selected' : ''}>${esc(t('time.90'))}</option>
      <option value="180"${q.time === '180' ? ' selected' : ''}>${esc(t('time.180'))}</option>
    </select>
    <select id="fSort" aria-label="${esc(t('sort.aria'))}">
      <option value="featured"${q.sort === 'featured' ? ' selected' : ''}>${esc(t('sort.featured'))}</option>
      <option value="quick"${q.sort === 'quick' ? ' selected' : ''}>${esc(t('sort.quick'))}</option>
      <option value="az"${q.sort === 'az' ? ' selected' : ''}>${esc(t('sort.az'))}</option>
      <option value="light"${q.sort === 'light' ? ' selected' : ''}>${esc(t('sort.light'))}</option>
    </select>
    <span id="count" aria-live="polite"></span>
  </div>
  <div class="grid" id="grid"></div>
  <div id="moreSlot"></div>
</section>

<section class="countries reveal"><h2>${esc(t('countries.title'))}</h2>${buildCountryPills()}</section>

<section class="quote">
  <blockquote>${esc(t('quote.text'))}</blockquote>
  <cite>Maison Mira</cite>
</section>`;
}

/** The country picker: all countries, then one fold-out per region. Every row can be pressed, also one without a match. */
function countryPanelHTML(q) {
  const counts = countryCounts(q);
  const regions = byContinent().map((c) => ({ ...c, n: c.countries.reduce((sum, { country }) => sum + (counts[country] || 0), 0) }));
  const row = (value, label, n) => `<button type="button" data-country-pick="${esc(value)}" aria-pressed="${q.country === value}"><span>${esc(label)}</span>${n ? `<small>${n}</small>` : ''}</button>`;
  return row('', t('country.all'), regions.reduce((sum, c) => sum + c.n, 0)) + regions.map((c) => {
    const open = q.country === c.id || c.countries.some((x) => x.country === q.country);
    return `<details name="region"${open ? ' open' : ''}>
      <summary><span>${esc(c.label)}</span>${c.n ? `<small>${c.n}</small>` : ''}</summary>
      ${row(c.id, t('country.region'), c.n)}
      ${c.countries.map(({ country, label }) => row(country, label, counts[country])).join('')}
    </details>`;
  }).join('');
}
function openCountryPanel(open) {
  const btn = $('#fCountry');
  const panel = $('#countryPanel');
  if (!btn || !panel || panel.hidden === !open) return;
  panel.hidden = !open;
  btn.setAttribute('aria-expanded', String(open));
  if (!open) return;
  panel.style.maxHeight = panel.style.left = '';
  const box = panel.getBoundingClientRect();
  panel.style.left = `${Math.min(0, document.documentElement.clientWidth - 16 - box.right)}px`;   // never past the right edge
  let room = window.innerHeight - box.top - 16;
  if (room < 260) {   // the button is low on the screen: bring the list into view
    window.scrollBy({ top: 260 - room, behavior: 'instant' });
    room = window.innerHeight - panel.getBoundingClientRect().top - 16;
  }
  panel.style.maxHeight = `${Math.max(260, room)}px`;   // the list scrolls inside
  const chosen = $('[aria-pressed="true"]', panel);
  if (chosen) panel.scrollTop = Math.max(0, chosen.offsetTop - 80);
}
/** Load the collection for another country. Other filters stay as long as something matches; otherwise they are cleared. */
function pickCountry(country) {
  const q = { ...parseQuery(currentHash().split('?')[1]), country };
  const drop = country && !applyFilters(recipes, q).length;
  if (drop) Object.assign(q, { cat: '', diet: '', diff: '', time: '' });
  openCountryPanel(false);
  showCollection(q);
  toCollectionTop();
  if (drop) toast(t('country.cleared', { x: placeLabel(country) }));
}
function toCollectionTop() {
  const target = $('#recipes');
  if (target) target.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' });
}

function buildCountryPills() {
  const counts = {};
  recipes.forEach((r) => {
    if (r.country) counts[r.country] = (counts[r.country] || 0) + 1;
  });
  const pill = ({ country, label }) => {
    const href = queryToHash({ cat: '', diet: '', diff: '', time: '', sort: 'featured', country });
    return `<a class="country-pill" href="${esc(href)}" data-country="${esc(country)}">${esc(label)} <small>${counts[country] || 0}</small></a>`;
  };
  // one fold-out per continent; the first one starts open
  return byContinent().map((c, i) => `<details class="continent"${i === 0 ? ' open' : ''}>
    <summary><span>${esc(c.label)}</span> <small>${esc(countCountries(c.countries.length))}</small></summary>
    <div class="country-pills">${c.countries.map(pill).join('')}</div>
  </details>`).join('');
}

function gridHTML(q) {
  const list = applyFilters(recipes, q);
  if (!list.length) {
    return `<div class="empty">
      <p>${esc(t('empty.filters'))}</p>
      <button class="btn btn-ghost" type="button" id="resetFilters">${esc(t('empty.reset'))}</button>
    </div>`;
  }
  return list.slice(0, shown).map(cardHTML).join('');
}

function paintGrid(q) {
  const grid = $('#grid');
  const count = $('#count');
  if (!grid) return;
  const list = applyFilters(recipes, q);
  grid.innerHTML = gridHTML(q);
  if (count) count.textContent = countRecipes(list.length);

  /* more button */
  const moreSlot = $('#moreSlot');
  if (moreSlot) {
    const remaining = list.length - shown;
    if (remaining > 0) {
      moreSlot.innerHTML = `<div class="more-wrap"><button id="more" class="btn btn-ghost" type="button">${esc(t('more.btn', { n: remaining }))}</button></div>`;
    } else {
      moreSlot.innerHTML = '';
    }
  }

  /* refresh the country picker */
  const fCountry = $('#fCountry');
  if (fCountry) {
    fCountry.textContent = placeLabel(q.country);
    fCountry.setAttribute('aria-label', `${t('country.aria')}: ${placeLabel(q.country)}`);
    fCountry.classList.toggle('active', !!q.country);
    $('#countryPanel').innerHTML = countryPanelHTML(q);
  }

  /* refresh cat chips */
  $$('.chip[data-cat]').forEach((c) => {
    const on = (c.dataset.cat || '') === q.cat;
    c.classList.toggle('active', on);
    c.setAttribute('aria-pressed', String(on));
  });

  /* refresh diet chips */
  $$('.chip[data-diet]').forEach((c) => {
    const on = (c.dataset.diet || '') === q.diet;
    c.classList.toggle('active', on);
    c.setAttribute('aria-pressed', String(on));
  });

  /* refresh select values */
  const fDiff = $('#fDiff');
  if (fDiff) fDiff.value = q.diff || '';
  const fTime = $('#fTime');
  if (fTime) fTime.value = q.time || 'any';
  const fSort = $('#fSort');
  if (fSort) fSort.value = q.sort || 'featured';

  afterRender();
}

/* ---------- saved view ---------- */
function savedHTML() {
  const list = saved.map((s) => bySlug.get(s)).filter(Boolean);
  if (!list.length) {
    return `<section class="page">
      <h1>${esc(t('saved.title'))}</h1>
      <div class="empty">
        <p>${esc(t('saved.empty'))}</p>
        <a class="btn btn-primary" href="#/">${esc(t('saved.back'))}</a>
      </div>
    </section>`;
  }
  return `<section class="page">
    <h1>${esc(t('saved.title'))}</h1>
    <div class="grid">${list.map(cardHTML).join('')}</div>
  </section>`;
}

function notFoundHTML() {
  return `<section class="page">
    <h1>${esc(t('nf.title'))}</h1>
    <p>${esc(t('nf.text'))} <a href="#/">${esc(t('nf.back'))}</a>.</p>
  </section>`;
}

/* ---------- router ---------- */
function currentHash() {
  return location.hash || '#/';
}

let routeToken = 0;   // a slow answer must not paint over the page the reader has moved on to

/** Paint a page that needs data first. draw(data) runs only when the reader is still on the same route. */
function renderAsync(app, load, draw) {
  const token = routeToken;
  app.innerHTML = '<section class="page page-loading" aria-busy="true"></section>';
  return load().then((data) => {
    if (token !== routeToken) return;
    app.innerHTML = '';
    draw(data);
    afterRender();
  }).catch(() => {
    if (token !== routeToken) return;
    app.innerHTML = `<section class="page"><h1>${esc(t('load.title'))}</h1><p>${esc(t('load.text'))}</p></section>`;
  });
}

function render() {
  const app = $('#app');
  if (!app) return Promise.resolve();
  routeToken += 1;
  let ready = Promise.resolve();
  const hash = currentHash();
  const [pathPart, queryPart] = hash.replace(/^#/, '').split('?');
  const path = pathPart || '/';
  const q = parseQuery(queryPart);
  const queryChanged = queryPart === lastQuery && path === lastRouteKey.split('?')[0];

  let html = '';
  let title = t('title.home');
  let key = path;

  if (path === '/' || path === '') {
    html = homeHTML(q);
    lastQuery = queryPart || '';
  } else if (path.startsWith('/r/')) {
    const slug = decodeURIComponent(path.slice(3));
    const recipe = bySlug.get(slug);
    if (recipe) {
      html = '';
      title = `${recipe.title} — Maison Mira`;
    } else {
      html = notFoundHTML();
      title = t('title.notfound');
    }
    key = path;
  } else if (path === '/plan') {
    html = '';
    title = t('title.plan');
    key = path;
  } else if (path === '/shop') {
    title = t('title.shop');
    key = path;
  } else if (path === '/basket') {
    title = t('title.basket');
    key = path;
  } else if (path === '/saved') {
    html = savedHTML();
    title = t('title.saved');
    key = path;
  } else {
    html = notFoundHTML();
    title = t('title.notfound');
    key = path;
  }

  document.title = title;
  document.body.classList.toggle('home', path === '/' || path === '');

  const recipe = path.startsWith('/r/') ? bySlug.get(decodeURIComponent(path.slice(3))) : null;

  if (recipe) {
    ready = renderAsync(app, () => loadRecipe(recipe.slug),
      (full) => renderRecipe(app, full, recipes, { isSaved, toggleSave, toast, portions: basket.get(full.slug), syncBasket }));
  } else if (path === '/plan') {
    renderPlanner(app, recipes, { t, esc, bySlug, toBasket: (dishes) => {
      const people = readPeople();
      menuToBasket(dishes.map((d) => ({ slug: d.slug, portions: defaultPortions(d, people) })), { keep: true });
    } });
  } else if (path === '/shop') {
    const people = readPeople();
    const wanted = parseMenu(new URLSearchParams(queryPart || '').get('d')).filter((m) => bySlug.has(m.slug));
    if (!wanted.length) app.innerHTML = `<section class="page"><h1>${esc(t('shop.title'))}</h1><p>${esc(t('shop.none'))}</p><p><a class="btn btn-primary" href="#/plan">${esc(t('nav.plan'))}</a></p></section>`;
    else {
      ready = renderAsync(app, () => Promise.all([loadProducts(), ...wanted.map((m) => loadRecipe(m.slug))]), ([products, ...full]) => {
        const menu = full.map((r, i) => ({ recipe: r, portions: wanted[i].portions ?? defaultPortions(r, people) }));
        renderShopping(app, menu, { t, esc, lang: getLang(), unitLabel, toast, products, toBasket: menuToBasket });
      });
    }
  } else if (path === '/basket') {
    ready = renderAsync(app, loadBasketPage, (data) => drawBasketPage(app, data));
  } else {
    app.innerHTML = html;
    if (path === '/' || path === '') paintGrid(q);
  }

  app.classList.remove('enter');
  void app.offsetWidth;
  app.classList.add('enter');

  const scrollTarget = pendingScroll && pendingScroll !== 'top' && $(pendingScroll);
  const toTop = pendingScroll === 'top';
  pendingScroll = null;
  if (scrollTarget) scrollTarget.scrollIntoView({ behavior: 'auto', block: 'start' });
  else if (toTop) window.scrollTo({ top: 0, behavior: 'auto' });
  else if (!queryChanged) window.scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' });

  markActiveNav(path, q);
  afterRender();
  lastRouteKey = `${path}?${queryPart || ''}`;
  return ready;
}

function markActiveNav(path, q) {
  $$('.main-nav a[data-cat]').forEach((a) => {
    const cat = a.dataset.cat;
    const active = path === '/' && (cat === 'all' ? !q.cat : q.cat === cat);
    if (active) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  const planLink = $('.main-nav a[href="#/plan"]');
  if (planLink) {
    if (path === '/plan' || path === '/shop') planLink.setAttribute('aria-current', 'page');
    else planLink.removeAttribute('aria-current');
  }
  const basketLink = $('.basket-link');
  if (basketLink) {
    if (path === '/basket') basketLink.setAttribute('aria-current', 'page');
    else basketLink.removeAttribute('aria-current');
  }
  const savedLink = $('.main-nav a[href="#/saved"]');
  if (savedLink) {
    if (path === '/saved') savedLink.setAttribute('aria-current', 'page');
    else savedLink.removeAttribute('aria-current');
  }
}

/* ---------- reveal + images ---------- */
let io = null;
function afterRender() {
  if ('IntersectionObserver' in window) {
    if (!io) {
      io = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            io.unobserve(e.target);
          }
        });
      }, { threshold: 0.12 });
    }
    $$('.reveal:not(.in)').forEach((el) => io.observe(el));
  } else {
    $$('.reveal').forEach((el) => el.classList.add('in'));
  }
  $$('img').forEach((img) => {
    if (img.complete && img.naturalWidth) img.classList.add('loaded');
    else img.addEventListener('load', () => img.classList.add('loaded'), { once: true });
  });
}

/* ---------- search ---------- */
let qIndex = [];
let qActive = -1;

/** Lower case without diacritics, so that "zurek", "pho" or "creme brulee" find Żurek, Phở and Crème brûlée. */
const PLAIN = { ł: 'l', đ: 'd', ø: 'o', ı: 'i', æ: 'ae', œ: 'oe', ß: 'ss', ð: 'd', þ: 'th', ə: 'e' };
const fold = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’ʻ]/g, '').replace(/[łđøıæœßðþə]/g, (c) => PLAIN[c]);

function buildIndex() {
  qIndex = recipes.map((r) => ({
    r,
    title: fold(r.title),
    words: fold([r.title, r.subtitle, r.cuisine, r.category, t(`cat.${r.category}`), t(`diff.${r.difficulty}`), t('country.' + r.country), r.country,
      t('diet.' + r.diet), (r.tags || []).join(' '), r.words].join(' ')),
  }));
}

/** Every word must match; hits in the title come first. */
function searchMatches(term) {
  const words = fold(term).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const rank = (x) => (x.title.startsWith(words[0]) ? 0 : words.every((w) => x.title.includes(w)) ? 1 : words.some((w) => x.title.includes(w)) ? 2 : 3);
  return qIndex
    .filter((x) => words.every((word) => x.words.includes(word)))
    .map((x, i) => ({ r: x.r, i, k: rank(x) }))
    .sort((a, b) => a.k - b.k || a.i - b.i)
    .slice(0, 12)
    .map((x) => x.r);
}

function renderResults(list) {
  const ul = $('#qResults');
  if (!ul) return;
  qActive = -1;
  if (!list.length) {
    ul.innerHTML = `<li class="q-empty">${esc(t('search.empty'))}</li>`;
    return;
  }
  ul.innerHTML = list
    .map(
      (r, i) => `<li${i === 0 ? ' class="active"' : ''}><a href="#/r/${encodeURIComponent(r.slug)}" data-i="${i}">
        <span class="q-thumb">${mediaHTML(r)}</span>
        <strong>${esc(r.title)}</strong>
        <span>${esc(t(`cat.${r.category}`))} · ${esc(fmtTime(r.time.total))}</span>
      </a></li>`
    )
    .join('');
  qActive = list.length ? 0 : -1;
}

function openSearch() {
  const ov = $('#searchOverlay');
  if (!ov) return;
  ov.hidden = false;
  document.body.classList.add('search-open');
  const input = $('#q');
  if (input) {
    input.value = '';
    renderResults([]);
    input.focus();
  }
}
function closeSearch() {
  const ov = $('#searchOverlay');
  if (!ov || ov.hidden) return;
  ov.hidden = true;
  document.body.classList.remove('search-open');
}
function moveActive(delta) {
  const items = $$('#qResults li a');
  if (!items.length) return;
  qActive = (qActive + delta + items.length) % items.length;
  items.forEach((a, i) => a.parentElement.classList.toggle('active', i === qActive));
  items[qActive].scrollIntoView({ block: 'nearest' });
}

/* ---------- events ---------- */
/** Show the collection under filters q, from its first page, with the address to match. */
function showCollection(q) {
  const next = queryToHash(q);
  history.replaceState(null, '', next);
  lastQuery = next.includes('?') ? next.split('?')[1] : '';
  shown = 24;
  paintGrid(q);
}
function setFilter(key, value) {
  const bar = $('.filters');
  const past = $('#grid').getBoundingClientRect().top < bar.getBoundingClientRect().bottom - 60;
  showCollection({ ...parseQuery(currentHash().split('?')[1]), [key]: value });
  if (past) toCollectionTop();   // reading further down: the new list starts at its first dish
}

document.addEventListener('click', (e) => {
  const save = e.target.closest('.save[data-slug]');
  if (save) {
    e.preventDefault();
    e.stopPropagation();
    toggleSave(save.dataset.slug);
    return;
  }

  const toBasket = e.target.closest('.basket-btn[data-slug]');
  if (toBasket) {
    pressBasketButton(toBasket);
    return;
  }

  const pick = e.target.closest('#pick');
  if (pick) {
    const mains = recipes.filter((r) => r.category === 'Main');
    const pool = mains.length ? mains : recipes;
    if (pool.length) location.hash = `#/r/${encodeURIComponent(pool[Math.floor(Math.random() * pool.length)].slug)}`;
    return;
  }

  const reset = e.target.closest('#resetFilters');
  if (reset) {
    e.preventDefault();
    showCollection(parseQuery(''));
    markActiveNav('/', parseQuery(''));
    toCollectionTop();
    return;
  }

  if (e.target.closest('#fCountry')) {
    openCountryPanel($('#countryPanel').hidden);
    return;
  }
  const place = e.target.closest('[data-country-pick]');
  if (place) {
    pickCountry(place.dataset.countryPick);
    $('#fCountry').focus({ preventScroll: true });
    return;
  }
  if (!e.target.closest('#countryPanel')) openCountryPanel(false);

  const chip = e.target.closest('.chip[data-cat]');
  if (chip) {
    setFilter('cat', chip.dataset.cat || '');
    return;
  }

  const dietChip = e.target.closest('.chip[data-diet]');
  if (dietChip) {
    setFilter('diet', dietChip.dataset.diet || '');
    return;
  }

  const more = e.target.closest('#more');
  if (more) {
    const hash = currentHash();
    const [, queryPart] = hash.replace(/^#/, '').split('?');
    const q = parseQuery(queryPart);
    shown += 24;
    paintGrid(q);
    return;
  }

  const pill = e.target.closest('.country-pill[data-country]');
  if (pill) {
    e.preventDefault();
    showCollection({ ...parseQuery(''), country: pill.dataset.country });   // the pill promises all dishes of the country
    toCollectionTop();
    return;
  }

  const browse = e.target.closest('a[href="#recipes"]');
  if (browse) {
    e.preventDefault();
    const target = $('#recipes');
    if (target) target.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' });
    return;
  }

  const brand = e.target.closest('a.brand');
  if (brand) {   // the logo always goes home and back to the very top, also when home is already open
    e.preventDefault();
    closeNav();
    if (currentHash() !== '#/') { pendingScroll = 'top'; location.hash = '#/'; }
    else window.scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' });
    return;
  }

  if (e.target.closest('#reroll')) {
    const box = $('#featured');
    if (box) { box.outerHTML = featuredHTML(pickFeatured()); afterRender(); }
    return;
  }

  const navCat = e.target.closest('a[data-cat]');
  if (navCat) {
    e.preventDefault();
    const cat = navCat.dataset.cat;
    const next = cat && cat !== 'all' ? `#/?cat=${encodeURIComponent(cat)}` : '#/';
    lastQuery = '';
    shown = 24;
    pendingScroll = '#recipes';
    if (location.hash === next) render();
    else location.hash = next;
    closeNav();
    return;
  }

  const result = e.target.closest('#qResults a');
  if (result) {
    closeSearch();
    return;
  }

  if (e.target.closest('.search-toggle')) {
    openSearch();
    return;
  }
  if (e.target.closest('.search-close')) {
    closeSearch();
    return;
  }
  if (e.target.closest('#searchOverlay') && !e.target.closest('#q') && !e.target.closest('#qResults')) {
    closeSearch();
    return;
  }

  const menu = e.target.closest('.menu-toggle');
  if (menu) {
    const header = $('.site-header');
    const open = header.classList.toggle('nav-open');
    menu.setAttribute('aria-expanded', String(open));
  }
});

document.addEventListener('change', (e) => {
  if (e.target.id === 'fDiff') setFilter('diff', e.target.value);
  else if (e.target.id === 'fTime') setFilter('time', e.target.value === 'any' ? '' : e.target.value);
  else if (e.target.id === 'fSort') setFilter('sort', e.target.value);
});

document.addEventListener('keydown', (e) => {
  const tag = (e.target.tagName || '').toLowerCase();
  const typing = tag === 'input' || tag === 'textarea' || e.target.isContentEditable;

  if (e.key === 'Escape') {
    if (!$('#searchOverlay').hidden) {
      closeSearch();
      return;
    }
    if ($('#countryPanel') && !$('#countryPanel').hidden) {
      openCountryPanel(false);
      $('#fCountry').focus();
      return;
    }
  }
  if (e.key === '/' && !typing) {
    e.preventDefault();
    openSearch();
    return;
  }
  if (!$('#searchOverlay').hidden) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      moveActive(1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      moveActive(-1);
    } else if (e.key === 'Enter') {
      const items = $$('#qResults li a');
      if (items.length) {
        e.preventDefault();
        const link = items[Math.max(0, qActive)];
        closeSearch();
        location.hash = link.getAttribute('href');
      }
    }
  }
});

document.addEventListener('toggle', (e) => {   // opening a region closes the other one: keep the pressed heading in view
  const panel = $('#countryPanel');
  if (!e.target.open || !panel || panel.hidden || !panel.contains(e.target)) return;
  if (e.target.offsetTop < panel.scrollTop) panel.scrollTop = e.target.offsetTop - 8;
}, true);

document.addEventListener('focusin', (e) => {   // tabbing out of the country picker closes it
  if (!e.target.closest('.country-pick')) openCountryPanel(false);
});

document.addEventListener('input', (e) => {
  if (e.target.id === 'q') renderResults(searchMatches(e.target.value));
});

function closeNav() {
  const header = $('.site-header');
  if (header) header.classList.remove('nav-open');
  const btn = $('.menu-toggle');
  if (btn) btn.setAttribute('aria-expanded', 'false');
}

window.addEventListener('scroll', () => {
  const header = $('.site-header');
  if (header) header.classList.toggle('scrolled', window.scrollY > 40);
}, { passive: true });

window.addEventListener('hashchange', () => {
  const pill = $('#toast.has-action');
  if (pill) { pill.classList.remove('show'); const b = $('button', pill); if (b) b.remove(); }   // its button belongs to the page left behind
  closeNav();
  closeSearch();
  shown = 24;
  render();
});

document.addEventListener('submit', (e) => {
  const form = e.target.closest('.newsletter');
  if (!form) return;
  e.preventDefault();
  const input = $('#nlEmail');
  const value = (input.value || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    toast(t('nl.invalid'));
    input.focus();
    return;
  }
  toast(t('nl.thanks'));
  form.reset();
});

/* ---------- language ---------- */
const dataCache = {};
async function getJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}
/** The full recipe (ingredients, steps …) in the current language; the index only has what cards and the planner need. */
const fullCache = new Map();
function loadRecipe(slug) {
  const url = `data/${getLang()}/r/${encodeURIComponent(slug)}.json`;
  if (!fullCache.has(url)) {
    const p = getJSON(url);
    fullCache.set(url, p);
    p.catch(() => fullCache.delete(url));   // try again next time
  }
  return fullCache.get(url);
}
let products = null;
function loadProducts() {
  if (!products) { products = getJSON('data/shop.json'); products.catch(() => { products = null; }); }
  return products;
}
async function loadRecipes(lang) {
  if (!dataCache[lang]) {
    dataCache[lang] = await getJSON(`data/${lang}/index.json`);
  }
  recipes = dataCache[lang];
  bySlug = new Map(recipes.map((r) => [r.slug, r]));
  buildIndex();
}

document.addEventListener('click', async (e) => {
  const btn = e.target.closest('.lang-switch button[data-lang]');
  if (!btn || btn.dataset.lang === getLang()) return;
  const y = window.scrollY;
  setLang(btn.dataset.lang);
  applyStatic();
  try {
    await loadRecipes(getLang());
  } catch {
    toast(t('load.text'));
    return;
  }
  syncBasket();
  closeNav();
  const q = $('#q');
  if (q && q.value) renderResults(searchMatches(q.value));
  lastRouteKey = '';
  await render();
  window.scrollTo({ top: y, behavior: 'auto' });
});

/* ---------- boot ---------- */
async function boot() {
  setLang(getLang());
  applyStatic();
  loadSaved();
  updateSavedCount();
  try {
    await loadRecipes(getLang());
  } catch (err) {
    recipes = [];
    const app = $('#app');
    if (app) app.innerHTML = `<section class="page"><h1>${esc(t('load.title'))}</h1><p>${esc(t('load.text'))}</p></section>`;
    return;
  }
  syncBasket();
  onBasketChange(({ otherTab }) => {
    syncBasket();
    if (otherTab) refreshBasketPage();
  });
  render();
}

boot();
