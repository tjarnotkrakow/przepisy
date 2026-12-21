import { renderRecipe, fmtTime } from './recipe.js';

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

/* ---------- state ---------- */
let recipes = [];
let bySlug = new Map();
let saved = [];
let lastRouteKey = '';
let lastQuery = '';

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
    if (r) btn.setAttribute('aria-label', `${on ? 'Remove' : 'Save'} ${r.title}`);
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
  toast(now ? 'Saved to your recipes' : 'Removed from saved');
  return now;
}

/* ---------- toast ---------- */
let toastTimer = null;
export function toast(msg) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

/* ---------- card ---------- */
export function cardHTML(r) {
  const on = isSaved(r.slug);
  return `<article class="card reveal" data-slug="${esc(r.slug)}">
  <a class="card-link" href="#/r/${encodeURIComponent(r.slug)}">
    <div class="card-media">
      <img src="img/${esc(r.slug)}.jpg" alt="${esc(r.title)}" loading="lazy">
      <span class="card-cat">${esc(r.category)}</span>
    </div>
    <div class="card-body">
      <p class="card-kicker">${esc(r.cuisine)} · ${esc(r.difficulty)}</p>
      <h3 class="card-title">${esc(r.title)}</h3>
      <p class="card-sub">${esc(r.subtitle)}</p>
      <ul class="card-meta">
        <li>⏱ ${esc(fmtTime(r.time.total))}</li>
        <li>Serves ${esc(r.serves)}</li>
        <li>${esc(r.kcal)} kcal</li>
      </ul>
    </div>
  </a>
  <button class="save" type="button" data-slug="${esc(r.slug)}" aria-pressed="${on}" aria-label="${on ? 'Remove' : 'Save'} ${esc(r.title)}">${HEART}</button>
</article>`;
}

/* ---------- filtering ---------- */
function parseQuery(q) {
  const out = { cat: '', diff: '', time: '', sort: 'featured' };
  new URLSearchParams(q || '').forEach((v, k) => {
    if (k in out) out[k] = v;
  });
  if (!out.sort) out.sort = 'featured';
  return out;
}
function queryToHash(q) {
  const p = new URLSearchParams();
  if (q.cat) p.set('cat', q.cat);
  if (q.diff) p.set('diff', q.diff);
  if (q.time && q.time !== 'any') p.set('time', q.time);
  if (q.sort && q.sort !== 'featured') p.set('sort', q.sort);
  const s = p.toString();
  return s ? `#/?${s}` : '#/';
}
function applyFilters(list, q) {
  let out = list.slice();
  if (q.cat) out = out.filter((r) => r.category === q.cat);
  if (q.diff) out = out.filter((r) => r.difficulty === q.diff);
  if (q.time && q.time !== 'any') out = out.filter((r) => Number(r.time.total) <= Number(q.time));
  if (q.sort === 'quick') out.sort((a, b) => a.time.total - b.time.total);
  else if (q.sort === 'az') out.sort((a, b) => a.title.localeCompare(b.title));
  else if (q.sort === 'light') out.sort((a, b) => a.kcal - b.kcal);
  return out;
}

/* ---------- home view ---------- */
function homeHTML(q) {
  const counts = { Starter: 0, Main: 0, Dessert: 0 };
  recipes.forEach((r) => { if (counts[r.category] != null) counts[r.category] += 1; });
  const avg = recipes.length
    ? Math.round(recipes.reduce((s, r) => s + Number(r.time.total || 0), 0) / recipes.length)
    : 0;
  const feature = bySlug.get('beef-wellington') || recipes.find((r) => r.category === 'Main') || recipes[0];

  const chips = [['', 'All'], ['Starter', 'Starters'], ['Main', 'Mains'], ['Dessert', 'Desserts']]
    .map(([v, label]) => `<button class="chip${q.cat === v ? ' active' : ''}" type="button" data-cat="${esc(v)}" aria-pressed="${q.cat === v}">${esc(label)}</button>`)
    .join('');

  const list = applyFilters(recipes, q);

  return `<section class="hero">
  <img class="hero-img" src="img/hero.jpg" alt="A table laid for a long dinner">
  <div class="hero-copy">
    <p class="label">WINTER MENU · 2026</p>
    <h1 class="display">Recipes worth the <em>fuss</em>.</h1>
    <p class="lede">Sixteen dishes for long evenings and good company — tested, timed and written so you can cook them with confidence.</p>
    <div class="hero-actions">
      <a class="btn btn-primary" href="#recipes">Browse recipes</a>
      <button class="btn btn-ghost" type="button" id="pick">Tonight's pick</button>
    </div>
  </div>
</section>

<section class="intro-strip">
  <div class="stat"><span class="stat-label">In the collection</span><strong class="stat-num">${recipes.length} recipes</strong></div>
  <div class="stat"><span class="stat-label">By course</span><strong class="stat-num">${counts.Starter} starters · ${counts.Main} mains · ${counts.Dessert} desserts</strong></div>
  <div class="stat"><span class="stat-label">Average cook</span><strong class="stat-num">${esc(fmtTime(avg))}</strong></div>
</section>

<section class="featured dark">
  <figure><img src="img/${esc(feature.slug)}.jpg" alt="${esc(feature.title)}" loading="lazy"></figure>
  <div>
    <p class="label">THE SHOWSTOPPER</p>
    <h2>${esc(feature.title)}</h2>
    <p class="sub">${esc(feature.subtitle)}</p>
    <ul class="card-meta">
      <li>⏱ ${esc(fmtTime(feature.time.total))}</li>
      <li>Serves ${esc(feature.serves)}</li>
      <li>${esc(feature.kcal)} kcal</li>
    </ul>
    <a class="btn btn-primary" href="#/r/${encodeURIComponent(feature.slug)}">Cook this</a>
  </div>
</section>

<section id="recipes">
  <h2>The collection</h2>
  <div class="filters">
    <div class="chips">${chips}</div>
    <select id="fDiff" aria-label="Difficulty">
      <option value="">Any</option>
      <option value="Easy"${q.diff === 'Easy' ? ' selected' : ''}>Easy</option>
      <option value="Medium"${q.diff === 'Medium' ? ' selected' : ''}>Medium</option>
      <option value="Advanced"${q.diff === 'Advanced' ? ' selected' : ''}>Advanced</option>
    </select>
    <select id="fTime" aria-label="Total time">
      <option value="any"${!q.time || q.time === 'any' ? ' selected' : ''}>Any</option>
      <option value="45"${q.time === '45' ? ' selected' : ''}>≤ 45 min</option>
      <option value="90"${q.time === '90' ? ' selected' : ''}>≤ 90 min</option>
      <option value="180"${q.time === '180' ? ' selected' : ''}>≤ 3 h</option>
    </select>
    <select id="fSort" aria-label="Sort">
      <option value="featured"${q.sort === 'featured' ? ' selected' : ''}>Featured</option>
      <option value="quick"${q.sort === 'quick' ? ' selected' : ''}>Quickest</option>
      <option value="az"${q.sort === 'az' ? ' selected' : ''}>A–Z</option>
      <option value="light"${q.sort === 'light' ? ' selected' : ''}>Lightest</option>
    </select>
    <span id="count" aria-live="polite"></span>
  </div>
  <div class="grid" id="grid"></div>
</section>

<section class="quote">
  <blockquote>Cooking is just patience that you can eat.</blockquote>
  <cite>Maison Mira</cite>
</section>`;
}

function gridHTML(q) {
  const list = applyFilters(recipes, q);
  if (!list.length) {
    return `<div class="empty">
      <p>Nothing matches — try fewer filters.</p>
      <button class="btn btn-ghost" type="button" id="resetFilters">Reset filters</button>
    </div>`;
  }
  return list.map(cardHTML).join('');
}

function paintGrid(q) {
  const grid = $('#grid');
  const count = $('#count');
  if (!grid) return;
  const list = applyFilters(recipes, q);
  grid.innerHTML = gridHTML(q);
  if (count) count.textContent = `${list.length} ${list.length === 1 ? 'recipe' : 'recipes'}`;
  $$('.chip').forEach((c) => {
    const on = (c.dataset.cat || '') === q.cat;
    c.classList.toggle('active', on);
    c.setAttribute('aria-pressed', String(on));
  });
  afterRender();
}

/* ---------- saved view ---------- */
function savedHTML() {
  const list = saved.map((s) => bySlug.get(s)).filter(Boolean);
  if (!list.length) {
    return `<section class="page">
      <h1>Your recipes</h1>
      <div class="empty">
        <p>Nothing saved yet — tap the heart on anything you fancy.</p>
        <a class="btn btn-primary" href="#/">Back to the collection</a>
      </div>
    </section>`;
  }
  return `<section class="page">
    <h1>Your recipes</h1>
    <div class="grid">${list.map(cardHTML).join('')}</div>
  </section>`;
}

function notFoundHTML() {
  return `<section class="page">
    <h1>This page went off the boil.</h1>
    <p>We couldn't find that recipe. <a href="#/">Back to the collection</a>.</p>
  </section>`;
}

/* ---------- router ---------- */
function currentHash() {
  return location.hash || '#/';
}

function render() {
  const app = $('#app');
  if (!app) return;
  const hash = currentHash();
  const [pathPart, queryPart] = hash.replace(/^#/, '').split('?');
  const path = pathPart || '/';
  const q = parseQuery(queryPart);
  const queryChanged = queryPart === lastQuery && path === lastRouteKey.split('?')[0];

  let html = '';
  let title = 'Maison Mira — Recipes worth the fuss';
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
      title = 'Not found — Maison Mira';
    }
    key = path;
  } else if (path === '/saved') {
    html = savedHTML();
    title = 'Your recipes — Maison Mira';
    key = path;
  } else {
    html = notFoundHTML();
    title = 'Not found — Maison Mira';
    key = path;
  }

  document.title = title;
  document.body.classList.toggle('home', path === '/' || path === '');   // light header over the hero photo

  const recipe = path.startsWith('/r/') ? bySlug.get(decodeURIComponent(path.slice(3))) : null;

  if (recipe) {
    app.innerHTML = '';
    renderRecipe(app, recipe, recipes, { isSaved, toggleSave, toast });
  } else {
    app.innerHTML = html;
    if (path === '/' || path === '') paintGrid(q);   // the collection grid is filled separately (filters re-paint only it)
  }

  app.classList.remove('enter');
  void app.offsetWidth;
  app.classList.add('enter');

  if (!queryChanged) window.scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' });

  markActiveNav(path, q);
  afterRender();
  lastRouteKey = `${path}?${queryPart || ''}`;
}

function markActiveNav(path, q) {
  $$('.main-nav a[data-cat]').forEach((a) => {
    const cat = a.dataset.cat;
    const active = path === '/' && (cat === 'all' ? !q.cat : q.cat === cat);
    if (active) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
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

function buildIndex() {
  qIndex = recipes.map((r) => {
    const words = [r.title, r.subtitle, r.cuisine, r.category, r.difficulty]
      .concat(r.tags || [])
      .concat((r.ingredients || []).flatMap((g) => (g.items || g.ings || []).map((i) => i.name || i)))
      .join(' ')
      .toLowerCase();
    return { r, words };
  });
}

function searchMatches(term) {
  const words = term.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return qIndex
    .filter(({ words: w }) => words.every((word) => w.includes(word)))
    .slice(0, 8)
    .map(({ r }) => r);
}

function renderResults(list) {
  const ul = $('#qResults');
  if (!ul) return;
  qActive = -1;
  if (!list.length) {
    ul.innerHTML = '<li class="q-empty">No recipes match that.</li>';
    return;
  }
  ul.innerHTML = list
    .map(
      (r, i) => `<li${i === 0 ? ' class="active"' : ''}><a href="#/r/${encodeURIComponent(r.slug)}" data-i="${i}">
        <img src="img/${esc(r.slug)}.jpg" alt="" loading="lazy">
        <strong>${esc(r.title)}</strong>
        <span>${esc(r.category)} · ${esc(fmtTime(r.time.total))}</span>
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
function setFilter(key, value) {
  const hash = currentHash();
  const [, queryPart] = hash.replace(/^#/, '').split('?');
  const q = parseQuery(queryPart);
  q[key] = value;
  const next = queryToHash(q);
  history.replaceState(null, '', next);
  lastQuery = next.includes('?') ? next.split('?')[1] : '';
  paintGrid(q);
}

document.addEventListener('click', (e) => {
  const save = e.target.closest('.save[data-slug]');
  if (save) {
    e.preventDefault();
    e.stopPropagation();
    toggleSave(save.dataset.slug);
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
    history.replaceState(null, '', '#/');
    lastQuery = '';
    render();
    return;
  }

  const chip = e.target.closest('.chip[data-cat]');
  if (chip) {
    setFilter('cat', chip.dataset.cat || '');
    return;
  }

  const browse = e.target.closest('a[href="#recipes"]');
  if (browse) {
    e.preventDefault();
    const target = $('#recipes');
    if (target) target.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' });
    return;
  }

  const navCat = e.target.closest('a[data-cat]');
  if (navCat) {
    e.preventDefault();
    const cat = navCat.dataset.cat;
    const next = cat && cat !== 'all' ? `#/?cat=${encodeURIComponent(cat)}` : '#/';
    lastQuery = '';
    if (location.hash === next) {
      render();
    } else {
      location.hash = next;
    }
    closeNav();
    requestAnimationFrame(() => {
      const target = $('#recipes');
      if (target) target.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' });
    });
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
  closeNav();
  closeSearch();
  render();
});

document.addEventListener('submit', (e) => {
  const form = e.target.closest('.newsletter');
  if (!form) return;
  e.preventDefault();
  const input = $('#nlEmail');
  const value = (input.value || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    toast('Please enter a valid email address.');
    input.focus();
    return;
  }
  toast('Thank you — see you next month.');
  form.reset();
});

/* ---------- boot ---------- */
async function boot() {
  loadSaved();
  updateSavedCount();
  try {
    const res = await fetch('data/recipes.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    recipes = await res.json();
  } catch (err) {
    recipes = [];
    const app = $('#app');
    if (app) app.innerHTML = `<section class="page"><h1>The kitchen is closed.</h1><p>Recipes could not be loaded.</p></section>`;
    return;
  }
  bySlug = new Map(recipes.map((r) => [r.slug, r]));
  buildIndex();
  render();
}

boot();
