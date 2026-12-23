// basket.js – the shopping basket: #/basket
// Dishes are put in from a card, a recipe, a planned menu or a shopping list; the page adds up their products by aisle.
// Kept in localStorage: { dishes: [{ slug, portions, without: [product ids taken off the list for this dish] }],
//                         bought: { product id: { n: amount needed when it was ticked, dishes: [slugs that needed it] } } }
// "without" belongs to a dish: taking butter off the list drops it for the dishes in the basket now; a dish added later brings its own.

import { addUp, amountText, byAisle, stepperHTML, wireListActions, listActionsHTML, MAX_PORTIONS } from './shopping.js';

const KEY = 'mm.basket';
const empty = () => ({ dishes: [], bought: {} });
const clampPortions = (n) => Math.min(MAX_PORTIONS, Math.max(1, Math.round(Number(n)) || 1));

/** Whatever is in the storage, turned into a valid basket. */
function clean(raw) {
  const out = empty();
  if (!raw || typeof raw !== 'object') return out;
  const seen = new Set();
  for (const d of Array.isArray(raw.dishes) ? raw.dishes : []) {
    if (!d || typeof d.slug !== 'string' || seen.has(d.slug)) continue;
    seen.add(d.slug);
    out.dishes.push({ slug: d.slug, portions: clampPortions(d.portions), without: (Array.isArray(d.without) ? d.without : []).filter((x) => typeof x === 'string') });
  }
  if (out.dishes.length && raw.bought && typeof raw.bought === 'object') {
    for (const [id, tick] of Object.entries(raw.bought)) {
      // a tick lives as long as one of its dishes; the first published version kept just the amount
      const { n, dishes } = typeof tick === 'number' ? { n: tick, dishes: Array.from(seen) } : tick || {};
      const left = Array.isArray(dishes) ? dishes.filter((s) => seen.has(s)) : [];
      if (Number.isFinite(n) && left.length) out.bought[id] = { n, dishes: left };
    }
  }
  return out;
}

/* ---------- state: always read from the storage, so that two open tabs do not overwrite each other ---------- */
let memory = empty();
let blocked = false;   // storage not available (private window, blocked cookies): the basket lives as long as the page
let listener = () => {};

/** fn() runs after every change of the basket, also one made in another tab. */
export function onBasketChange(fn) {
  listener = fn;
  window.addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) fn({ otherTab: true }); });
}

export function readBasket() {
  if (!blocked) {
    try { memory = clean(JSON.parse(localStorage.getItem(KEY))); } catch (e) { if (!(e instanceof SyntaxError)) blocked = true; else memory = empty(); }
  }
  return structuredClone(memory);
}

function write(next) {
  memory = clean(next);
  try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch { blocked = true; }
  listener({});
}

/** Change the basket with fn(basket); returns { before, after } for restoreBasket(). */
function change(fn) {
  const before = readBasket();
  const next = structuredClone(before);
  fn(next);
  write(next);
  return { before, after: readBasket() };
}

/** Undo one removal in the basket as it is now: what was added, ticked or changed since then stays. */
export const restoreBasket = ({ before, after }) => change((b) => {
  before.dishes.forEach((d, i) => {
    const then = after.dishes.find((x) => x.slug === d.slug);
    const now = b.dishes.find((x) => x.slug === d.slug);
    if (!then && !now) b.dishes.splice(i, 0, d);
    else if (then && now) now.without = now.without.filter((id) => d.without.includes(id) || !then.without.includes(id));
  });
  for (const [id, tick] of Object.entries(before.bought)) if (!(id in after.bought) && !(id in b.bought)) b.bought[id] = tick;
});
export const inBasket = (slug) => readBasket().dishes.find((d) => d.slug === slug) || null;

/** Put dishes in: [{ slug, portions }]. One that is already there gets the new number of portions unless keep is set. */
export const addDishes = (list, { keep = false } = {}) => change((b) => {
  for (const { slug, portions } of list) {
    const there = b.dishes.find((d) => d.slug === slug);
    if (!there) b.dishes.push({ slug, portions, without: [] });
    else if (!keep) there.portions = portions;
  }
});
export const removeDish = (slug) => change((b) => { b.dishes = b.dishes.filter((d) => d.slug !== slug); });
export const emptyBasket = () => change((b) => { Object.assign(b, empty()); });
const setPortions = (slug, n) => change((b) => { const d = b.dishes.find((x) => x.slug === slug); if (d) d.portions = clampPortions(n); });

/* ---------- page ---------- */
const uses = (recipe, id) => recipe.ingredients.some((g) => g.items.some((it) => it.buy && it.buy[0] === id));

export function emptyBasketHTML({ t, esc }) {
  return `<section class="page basket">
    <h1>${esc(t('basket.title'))}</h1>
    <div class="empty">
      <p>${esc(t('basket.empty'))}</p>
      <a class="btn btn-primary" href="#/">${esc(t('basket.browse'))}</a>
    </div>
  </section>`;
}

/**
 * Render the page of a basket that is not empty.
 * recipes: Map slug -> full recipe in the current language (the dishes of the basket).
 * helpers: { t, esc, lang, unitLabel, toast, products,
 *   onRemoved(message, change) – offer to undo; onEmpty() – the last dish is gone, show the empty page }
 */
export function renderBasket(app, recipes, { t, esc, lang, unitLabel, toast, products, onRemoved, onEmpty }) {
  const name = (id) => products[id][lang === 'pl' ? 1 : 0];
  const fmt = (row) => amountText(row, { t, unitLabel, lang });

  app.innerHTML = `<section class="page shop basket">
  <h1>${esc(t('basket.title'))}</h1>
  <p class="planner-lede">${esc(t('basket.lede'))}</p>
  <div class="shop-layout">
    <aside class="shop-menu">
      <h2 class="basket-h">${esc(t('basket.dishes'))} <span class="basket-n"></span></h2>
      <ul class="shop-dishes"></ul>
      <p class="planner-hint">${esc(t('basket.hint'))}</p>
      <button class="btn btn-ghost" type="button" id="basketClear">${esc(t('basket.clear'))}</button>
    </aside>
    <div class="shop-list">
      <div class="shop-bar">
        <p class="shop-left" aria-live="polite"></p>
        ${listActionsHTML({ t, esc })}
      </div>
      <div class="shop-aisles"></div>
      <details class="basket-off" hidden><summary></summary><ul></ul></details>
      <p class="planner-hint">${esc(t('shop.note'))}</p>
    </div>
  </div>
</section>`;

  const $ = (sel) => app.querySelector(sel);
  const listEl = $('.shop-aisles');
  const dishesEl = $('.shop-dishes');
  const offEl = $('.basket-off');
  let aisles = [];
  let menu = [];       // [{ recipe, portions, without }]
  let bought = {};

  /** More is needed now than was ticked: not bought any more, unless the list would still say the same amount ("1 pc"). */
  const isBought = (row) => {
    if (!(row.id in bought)) return false;
    const { n } = bought[row.id];
    return (row.amount || 0) <= n + 1e-6 || (n > 0 && fmt(row) === fmt({ ...row, amount: n }));
  };
  const usersOf = (id) => menu.filter((m) => !m.without.includes(id) && uses(m.recipe, id)).map((m) => m.recipe.slug);

  function paint() {
    const b = readBasket();
    menu = b.dishes.filter((d) => recipes.has(d.slug)).map((d) => ({ recipe: recipes.get(d.slug), portions: d.portions, without: d.without }));
    bought = b.bought;
    if (!menu.length) { onEmpty(); return; }
    aisles = byAisle(addUp(menu, products), name, lang);
    // a tick covers every dish that needs the product now, and goes away with the last of them
    const ticks = Object.keys(bought).map((id) => [id, usersOf(id)]);
    if (ticks.some(([id, slugs]) => slugs.join() !== bought[id].dishes.join())) {
      change((x) => { for (const [id, slugs] of ticks) if (x.bought[id]) x.bought[id].dishes = slugs; });
      bought = readBasket().bought;
    }

    $('.basket-n').textContent = menu.length;
    dishesEl.innerHTML = menu.map(({ recipe: r, portions, without }) => {
      const ids = new Set(r.ingredients.flatMap((g) => g.items).filter((it) => it.buy && products[it.buy[0]]).map((it) => it.buy[0]));
      const off = without.filter((id) => ids.has(id)).length;
      const note = off && off === ids.size ? t('basket.noProducts') : portions === r.serves ? t('shop.whole') : t('shop.of', { n: r.serves });
      return `<li class="shop-dish" data-slug="${esc(r.slug)}">
          <a href="#/r/${encodeURIComponent(r.slug)}">${r.image ? `<img src="${esc(r.image)}" alt="">` : '<span class="menu-ph"></span>'}
            <span class="menu-dish-text"><small>${esc(t(`cat.${r.category}`))}</small><b>${esc(r.title)}</b></span></a>
          <button class="basket-x" type="button" data-dish="${esc(r.slug)}" aria-label="${esc(t('basket.removeAria', { title: r.title }))}" title="${esc(t('basket.remove'))}">×</button>
          <div class="shop-dish-n">${stepperHTML({ t, esc }, portions, `${r.title}: ${t('servings.label')}`, { min: 1, max: MAX_PORTIONS })}<small class="shop-dish-note">${esc(note)}</small></div>
        </li>`;
    }).join('');

    listEl.innerHTML = aisles.map((a) => `<section class="shop-aisle${a.id === 'staples' ? ' shop-staples' : ''}">
        <h2>${esc(t(`aisle.${a.id}`))}</h2>
        <ul>${a.rows.map((r) => {
          const on = isBought(r);
          const have = !on && r.id in bought && bought[r.id].n > 0 ? fmt({ ...r, amount: bought[r.id].n }) : '';
          return `<li class="basket-item"><label class="shop-row${on ? ' checked' : ''}">
          <input type="checkbox" data-id="${esc(r.id)}"${on ? ' checked' : ''}>
          <span class="shop-name">${esc(name(r.id))}<small>${esc(r.dishes.join(', '))}</small>${have ? `<small class="basket-have">${esc(t('basket.have', { x: have }))}</small>` : ''}</span>
          <span class="shop-qty">${esc(fmt(r))}</span>
        </label><button class="basket-x" type="button" data-product="${esc(r.id)}" aria-label="${esc(t('basket.removeProductAria', { x: name(r.id) }))}" title="${esc(t('basket.remove'))}">×</button></li>`;
        }).join('')}</ul>
      </section>`).join('') || `<p class="planner-empty">${esc(t('basket.noList'))}</p>`;

    const off = Array.from(new Set(menu.flatMap((m) => m.without.filter((id) => products[id] && uses(m.recipe, id)))))
      .sort((x, y) => name(x).localeCompare(name(y), lang));
    offEl.hidden = !off.length;
    offEl.querySelector('summary').textContent = t('basket.off', { n: off.length });
    offEl.querySelector('ul').innerHTML = off.map((id) => `<li><span>${esc(name(id))}</span>
        <button type="button" data-restore="${esc(id)}" aria-label="${esc(t('basket.restoreAria', { x: name(id) }))}">${esc(t('basket.restore'))}</button></li>`).join('');
    paintLeft();
  }

  function paintLeft() {
    const rows = aisles.filter((a) => a.id !== 'staples').flatMap((a) => a.rows);
    const left = rows.filter((r) => !isBought(r)).length;
    $('.shop-left').textContent = !rows.length ? '' : left ? t('shop.left', { n: left, all: rows.length }) : t('shop.allDone');
  }

  /** After a row is gone, keyboard focus goes to the button that took its place. */
  function removeAt(btn, selector, act) {
    const at = Array.from(app.querySelectorAll(selector)).indexOf(btn);
    act();
    const rest = app.querySelectorAll(selector);
    const next = rest[Math.min(at, rest.length - 1)] || $('#basketClear');
    if (next) next.focus({ preventScroll: true });
  }

  dishesEl.addEventListener('click', (e) => {
    const step = e.target.closest('button[data-step]');
    const x = e.target.closest('button[data-dish]');
    if (step) {
      const slug = step.closest('.shop-dish').dataset.slug;
      setPortions(slug, menu.find((m) => m.recipe.slug === slug).portions + Number(step.dataset.step));
      paint();
      const same = dishesEl.querySelector(`.shop-dish[data-slug="${CSS.escape(slug)}"] button[data-step="${step.dataset.step}"]`);
      const target = same && same.disabled ? same.parentElement.querySelector('button:not(:disabled)') : same;
      if (target) target.focus({ preventScroll: true });
    } else if (x) {
      removeAt(x, 'button[data-dish]', () => {
        const title = recipes.get(x.dataset.dish).title;
        const before = removeDish(x.dataset.dish);
        paint();
        onRemoved(t('toast.basketRemoved', { title }), before);
      });
    }
  });

  listEl.addEventListener('change', (e) => {
    const { id } = e.target.dataset;
    if (!id) return;
    const row = aisles.flatMap((a) => a.rows).find((r) => r.id === id);
    change((b) => { if (e.target.checked) b.bought[id] = { n: row.amount || 0, dishes: usersOf(id) }; else delete b.bought[id]; });
    bought = readBasket().bought;
    e.target.closest('.shop-row').classList.toggle('checked', e.target.checked);
    const have = e.target.closest('.shop-row').querySelector('.basket-have');
    if (have) have.remove();
    paintLeft();
  });

  listEl.addEventListener('click', (e) => {
    const x = e.target.closest('button[data-product]');
    if (!x) return;
    removeAt(x, 'button[data-product]', () => {
      const id = x.dataset.product;
      const before = change((b) => {
        for (const d of b.dishes) if (recipes.has(d.slug) && uses(recipes.get(d.slug), id) && !d.without.includes(id)) d.without.push(id);
        delete b.bought[id];
      });
      paint();
      onRemoved(t('toast.productRemoved', { x: name(id) }), before);
    });
  });

  offEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-restore]');
    if (!btn) return;
    removeAt(btn, 'button[data-restore]', () => {
      change((b) => { for (const d of b.dishes) d.without = d.without.filter((id) => id !== btn.dataset.restore); });
      paint();
    });
  });

  $('#basketClear').addEventListener('click', () => {
    const before = emptyBasket();
    onEmpty();
    onRemoved(t('toast.basketEmptied'), before);
  });

  wireListActions(app, {
    t, toast, title: t('basket.title'),
    rows: () => aisles.map((a) => ({ ...a, rows: a.rows.filter((r) => !isBought(r)) })),
    dishes: () => menu, name, fmt,
  });
  paint();
}
