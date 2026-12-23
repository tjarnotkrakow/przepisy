// shopping.js – the shopping list of a chosen menu: #/shop?d=<slug>.<portions>,<slug>.<portions>
// Every ingredient line of a recipe carries buy = [product id, amount in the product's unit] (catalog/build.py), so the
// same product is added up across recipes in either language. Products: data/shop.json, id -> [EN, PL, aisle, unit].

const AISLES = ['produce', 'meat', 'fish', 'dairy', 'bakery', 'dry', 'jars', 'world', 'spices', 'baking', 'nuts', 'frozen', 'drinks', 'staples'];
const PEOPLE_KEY = 'mm.people';
const TICKS_KEY = 'mm.shop';
export const MAX_PORTIONS = 24;

/** A cake is baked whole: big desserts start with the full recipe, everything else with one portion per person. */
export function defaultPortions(dish, people) {
  return dish.category === 'Dessert' && dish.serves >= 8 && dish.serves > people ? dish.serves : people;
}

export function readPeople() {
  let n = 4;
  try { n = Number(localStorage.getItem(PEOPLE_KEY)) || 4; } catch { /* storage blocked */ }
  return Math.min(MAX_PORTIONS, Math.max(1, Math.round(n)));
}

/** "zurek.4,sernik.12" → [{slug, portions}]; portions may be missing (null). Duplicates are dropped. */
export function parseMenu(value) {
  const seen = new Set();
  return String(value || '').split(',').map((part) => {
    const [slug, n] = part.split('.');
    const portions = /^\d{1,2}$/.test(n || '') ? Math.min(MAX_PORTIONS, Number(n)) : null;
    return { slug, portions };
  }).filter(({ slug }) => slug && !seen.has(slug) && seen.add(slug));
}

export const menuHash = (menu) => `#/shop?d=${menu.map((m) => (m.portions == null ? m.slug : `${m.slug}.${m.portions}`)).join(',')}`;

/**
 * Add up the products of all dishes.
 * @param {Array} menu – [{ recipe: full recipe, portions, without: ids of products to leave out (optional) }]
 * @param {Object} products – data/shop.json
 * @returns {Array} [{ id, aisle, unit, amount (null = only "to taste"), dishes: [titles] }]
 */
export function addUp(menu, products) {
  const sum = new Map();
  for (const { recipe, portions, without = [] } of menu) {
    if (!portions) continue;
    const factor = portions / (recipe.serves || 1);
    for (const g of recipe.ingredients) {
      for (const it of g.items) {
        if (!it.buy || !products[it.buy[0]] || without.includes(it.buy[0])) continue;
        const [id, amount] = it.buy;
        const [, , aisle, unit] = products[id];
        const row = sum.get(id) || { id, aisle, unit, amount: null, dishes: [] };
        if (amount != null) row.amount = (row.amount || 0) + amount * factor;
        if (!row.dishes.includes(recipe.title)) row.dishes.push(recipe.title);
        sum.set(id, row);
      }
    }
  }
  return Array.from(sum.values());
}

const upTo = (v, step) => Math.ceil((v - step * 0.05) / step) * step;   // round up, but forgive a tiny excess

/** Amount as you would write it on a list: rounded up to something you can actually buy. */
export function amountText(row, { t, unitLabel, lang }) {
  const v = row.amount;
  if (v == null || row.unit === 'none') return '';
  const dec = (x) => String(Math.round(x * 100) / 100).replace('.', lang === 'pl' ? ',' : '.');
  if (row.unit === 'g' || row.unit === 'ml') {
    const n = v < 10 ? Math.max(1, Math.ceil(v)) : v < 100 ? upTo(v, 5) : upTo(v, 10);
    return n >= 1000 ? `${dec(upTo(n / 1000, 0.05))} ${row.unit === 'g' ? 'kg' : 'l'}` : `${n} ${row.unit}`;
  }
  if (row.unit === 'pc') {
    const n = Math.max(1, Math.ceil(v - 0.1));
    return t(n === 1 ? 'shop.pc' : 'shop.pcs', { n });
  }
  // teaspoons and tablespoons, in halves
  if (v < 0.3) return `1 ${unitLabel('pinch', 1)}`;
  const unit = v >= 2.9 ? 'tbsp' : 'tsp';
  const halves = Math.max(1, Math.ceil((unit === 'tbsp' ? v / 3 : v) * 2 - 0.2));
  const whole = Math.floor(halves / 2);
  const num = `${whole || ''}${halves % 2 ? '½' : ''}`;
  return `${num} ${unitLabel(unit, halves % 2 ? 0.5 : whole)}`;
}

/* ---------- pieces shared with the basket (basket.js) ---------- */
/** Rows of addUp() grouped the way a shop is laid out: [{ id: aisle, rows }], names in alphabetical order. */
export function byAisle(rows, name, lang) {
  return AISLES.map((id) => ({
    id, rows: rows.filter((r) => r.aisle === id).sort((a, b) => name(a.id).localeCompare(name(b.id), lang)),
  })).filter((a) => a.rows.length);
}

/** min / max switch the buttons off at the ends; leave them out where the page only changes the number in place. */
export function stepperHTML({ t, esc }, value, label, { cls = '', min = -Infinity, max = Infinity } = {}) {
  return `<div class="stepper ${cls}" role="group" aria-label="${esc(label)}">
      <button type="button" data-step="-1" aria-label="${esc(t('servings.fewer'))}"${value <= min ? ' disabled' : ''}>−</button>
      <span class="stepper-n">${value}</span>
      <button type="button" data-step="1" aria-label="${esc(t('servings.more'))}"${value >= max ? ' disabled' : ''}>+</button>
    </div>`;
}

export const listActionsHTML = ({ t, esc }, extra = '') => `<div class="shop-actions">${extra}
          <button class="btn btn-ghost" type="button" id="shopCopy">${esc(t('shop.copy'))}</button>
          ${navigator.share ? `<button class="btn btn-ghost" type="button" id="shopShare">${esc(t('shop.share'))}</button>` : ''}
          <button class="btn btn-ghost" type="button" id="shopPrint">${esc(t('btn.print'))}</button>
        </div>`;

/** Copy, share and print. rows(): the aisles with the products still to buy; dishes(): [{ recipe, portions }]; url() is optional. */
export function wireListActions(app, { t, toast, title, rows, dishes, name, fmt, url }) {
  const asText = () => [
    `${title}: ${dishes().map((m) => `${m.recipe.title} (${m.portions})`).join(', ')}`,
    ...rows().filter((a) => a.rows.length).map((a) => `\n${t(`aisle.${a.id}`).toUpperCase()}\n${a.rows.map((r) => {
      const q = fmt(r);
      return `• ${name(r.id)}${q ? ` – ${q}` : ''}`;
    }).join('\n')}`),
  ].join('\n');
  app.querySelector('#shopCopy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(asText()); toast(t('list.copied')); } catch { toast(t('list.fail')); }
  });
  const share = app.querySelector('#shopShare');
  if (share) share.addEventListener('click', () => { navigator.share({ title, text: asText(), ...(url ? { url: url() } : {}) }).catch(() => {}); });
  app.querySelector('#shopPrint').addEventListener('click', () => window.print());
}

/* ---------- ticked products, kept per menu ---------- */
const menuKey = (menu) => menu.map((m) => m.slug).sort().join(',');
function readTicks(key) {
  try { return new Set((JSON.parse(localStorage.getItem(TICKS_KEY)) || {})[key] || []); } catch { return new Set(); }
}
function writeTicks(key, ticks) {
  try {
    const all = JSON.parse(localStorage.getItem(TICKS_KEY)) || {};
    delete all[key];
    if (ticks.size) all[key] = Array.from(ticks);
    const keys = Object.keys(all);
    keys.slice(0, Math.max(0, keys.length - 12)).forEach((k) => delete all[k]);   // remember the last 12 lists
    localStorage.setItem(TICKS_KEY, JSON.stringify(all));
  } catch { /* storage blocked */ }
}

/**
 * Render the page. menu: [{ recipe, portions }] with every portion number set.
 * helpers: { t, esc, lang, unitLabel, toast, products, toBasket([{ slug, portions }]) }
 */
export function renderShopping(app, menu, { t, esc, lang, unitLabel, toast, products, toBasket }) {
  const key = menuKey(menu.map((m) => ({ slug: m.recipe.slug })));
  const ticks = readTicks(key);
  const name = (id) => products[id][lang === 'pl' ? 1 : 0];
  let people = readPeople();

  const stepper = (cls, value, label) => stepperHTML({ t, esc }, value, label, { cls });

  app.innerHTML = `<section class="page shop">
  <a class="shop-back" href="#/plan">← ${esc(t('shop.back'))}</a>
  <h1>${esc(t('shop.title'))}</h1>
  <p class="planner-lede">${esc(t('shop.lede'))}</p>
  <div class="shop-layout">
    <aside class="shop-menu">
      <div class="shop-people"><span>${esc(t('shop.people'))}</span>${stepper('shop-people-n', people, t('shop.people'))}</div>
      <ul class="shop-dishes">${menu.map(({ recipe: r, portions }) => `
        <li class="shop-dish" data-slug="${esc(r.slug)}">
          <a href="#/r/${encodeURIComponent(r.slug)}">${r.image ? `<img src="${esc(r.image)}" alt="" loading="lazy">` : '<span class="menu-ph"></span>'}
            <span class="menu-dish-text"><small>${esc(t(`cat.${r.category}`))}</small><b>${esc(r.title)}</b></span></a>
          <div class="shop-dish-n">${stepper('', portions, `${r.title}: ${t('servings.label')}`)}<small class="shop-dish-note"></small></div>
        </li>`).join('')}
      </ul>
      <p class="planner-hint">${esc(t('shop.hint'))}</p>
    </aside>
    <div class="shop-list">
      <div class="shop-bar">
        <p class="shop-left" aria-live="polite"></p>
        ${listActionsHTML({ t, esc }, `<button class="btn btn-primary" type="button" id="shopBasket">${esc(t('basket.add'))}</button>`)}
      </div>
      <div class="shop-aisles"></div>
      <p class="planner-hint">${esc(t('shop.note'))}</p>
    </div>
  </div>
</section>`;

  const listEl = app.querySelector('.shop-aisles');
  const fmt = (row) => amountText(row, { t, unitLabel, lang });
  let aisles = [];

  function paintLeft() {
    const rows = aisles.filter((a) => a.id !== 'staples').flatMap((a) => a.rows);
    const left = rows.filter((r) => !ticks.has(r.id)).length;
    app.querySelector('.shop-left').textContent = !rows.length ? '' : left ? t('shop.left', { n: left, all: rows.length }) : t('shop.allDone');
  }

  function paint() {
    aisles = byAisle(addUp(menu, products), name, lang);
    const active = menu.filter((m) => m.portions).length;
    listEl.innerHTML = aisles.map((a) => `<section class="shop-aisle${a.id === 'staples' ? ' shop-staples' : ''}">
        <h2>${esc(t(`aisle.${a.id}`))}</h2>
        <ul>${a.rows.map((r) => `<li><label class="shop-row${ticks.has(r.id) ? ' checked' : ''}">
          <input type="checkbox" data-id="${esc(r.id)}"${ticks.has(r.id) ? ' checked' : ''}>
          <span class="shop-name">${esc(name(r.id))}${active > 1 ? `<small>${esc(r.dishes.join(', '))}</small>` : ''}</span>
          <span class="shop-qty">${esc(fmt(r))}</span>
        </label></li>`).join('')}</ul>
      </section>`).join('') || `<p class="planner-empty">${esc(t('shop.empty'))}</p>`;
    app.querySelectorAll('.shop-dish').forEach((li) => {
      const m = menu.find((x) => x.recipe.slug === li.dataset.slug);
      li.classList.toggle('off', !m.portions);
      li.querySelector('.stepper-n').textContent = m.portions;
      li.querySelector('.shop-dish-note').textContent = !m.portions ? t('shop.skipped')
        : m.portions === m.recipe.serves ? t('shop.whole') : t('shop.of', { n: m.recipe.serves });
    });
    app.querySelector('.shop-people-n .stepper-n').textContent = people;
    paintLeft();
    history.replaceState(null, '', menuHash(menu.map((m) => ({ slug: m.recipe.slug, portions: m.portions }))));
  }

  app.querySelector('.shop-menu').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-step]');
    if (!btn) return;
    const step = Number(btn.dataset.step);
    const dish = btn.closest('.shop-dish');
    if (dish) {
      const m = menu.find((x) => x.recipe.slug === dish.dataset.slug);
      m.portions = Math.min(MAX_PORTIONS, Math.max(0, m.portions + step));   // 0 = leave this dish out
    } else {
      people = Math.min(MAX_PORTIONS, Math.max(1, people + step));
      try { localStorage.setItem(PEOPLE_KEY, String(people)); } catch { /* storage blocked */ }
      menu.forEach((m) => { if (m.portions) m.portions = defaultPortions(m.recipe, people); });
    }
    paint();
  });
  listEl.addEventListener('change', (e) => {
    const id = e.target.dataset.id;
    if (!id) return;
    if (e.target.checked) ticks.add(id); else ticks.delete(id);
    e.target.closest('.shop-row').classList.toggle('checked', e.target.checked);
    writeTicks(key, ticks);
    paintLeft();
  });
  app.querySelector('#shopBasket').addEventListener('click', () => toBasket(menu.filter((m) => m.portions).map((m) => ({ slug: m.recipe.slug, portions: m.portions }))));
  wireListActions(app, {
    t, toast, title: t('shop.title'),
    rows: () => aisles.map((a) => ({ ...a, rows: a.rows.filter((r) => !ticks.has(r.id)) })),
    dishes: () => menu.filter((m) => m.portions), name, fmt, url: () => location.href,
  });
  paint();
}
