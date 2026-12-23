import { cardHTML, mediaHTML } from './app.js';
import { t as tr, unitLabel, fmtTime as fmtTimeI18n, getLang } from './i18n.js';

/* ---------- helpers ---------- */

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

export function fmtTime(min) {
  return fmtTimeI18n(min);   // language-aware ("1h 40m" / "1 godz. 40 min")
}

const FRACTIONS = [[0, ''], [1 / 3, '⅓'], [1 / 2, '½'], [2 / 3, '⅔'], [3 / 4, '¾'], [1, '']];

function fmtFractional(v) {
  const whole = Math.floor(v);
  const f = v - whole;
  let best = FRACTIONS[0];
  for (const c of FRACTIONS) if (Math.abs(f - c[0]) < Math.abs(f - best[0])) best = c;
  let w = whole;
  let s = best[1];
  if (best[0] === 1) { w = whole + 1; s = ''; }
  return `${w ? w : ''}${s}`;
}

function fmtMetric(v) {
  if (v < 10) {
    const s = (Math.round(v * 10) / 10).toFixed(1);
    const out = s.endsWith('.0') ? s.slice(0, -2) : s;
    return getLang() === 'pl' ? out.replace('.', ',') : out;   // Polish decimal comma
  }
  if (v < 100) return String(Math.round(v));
  return String(Math.round(v / 5) * 5);
}

function qtyText(qty, unit, factor) {
  if (qty === null || qty === undefined) return '';
  let v = Number(qty) * factor;
  if (unit === 'pinch') v = Math.max(1, Math.round(v));   // a pinch is a pinch – never "⅓ pinch"
  const n = (unit === 'g' || unit === 'ml') ? fmtMetric(v) : fmtFractional(v);
  // Polish unit words agree with the number (1 łyżka, 2 łyżki, 5 łyżek, ½ łyżki)
  return unit ? `${n} ${unitLabel(unit, /^\d+$/.test(n) ? Number(n) : 0.5)}` : n;
}

const clock = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

function chime() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    [660, 880, 990].forEach((freq, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const t = ctx.currentTime + i * 0.25;
      o.type = 'sine';
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.26);
    });
    setTimeout(() => { try { ctx.close(); } catch (e) { /* noop */ } }, 1500);
  } catch (e) { /* noop */ }
}

function wireTimer(btn, minutes, title, toast) {
  const label = `⏱ ${minutes} min`;
  const total = Math.round(minutes * 60);
  let left = total;
  let state = 'idle';
  let iv = null;

  const paint = () => {
    btn.textContent = state === 'idle' ? label : clock(left);
  };
  const stop = () => { if (iv) { clearInterval(iv); iv = null; } };
  const tick = () => {
    stop();
    iv = setInterval(() => {
      left -= 1;
      if (left <= 0) {
        left = 0;
        paint();
        stop();
        state = 'done';
        chime();
        toast(tr('timer.done', { x: title }));
        btn.classList.add('ring');
        setTimeout(() => {
          btn.classList.remove('ring');
          state = 'idle';
          left = total;
          paint();
        }, 3000);
        return;
      }
      paint();
    }, 1000);
  };

  btn.setAttribute('aria-live', 'polite');
  btn.addEventListener('click', () => {
    if (state === 'idle') { state = 'run'; paint(); tick(); }
    else if (state === 'run') { state = 'pause'; stop(); }
    else if (state === 'pause') { state = 'run'; tick(); }
  });
  paint();
}

/* ---------- view ---------- */

/** portions: how many the basket holds of this dish (undefined when it is not there); syncBasket() repaints the basket buttons. */
export function renderRecipe(app, r, all, { isSaved, toggleSave, toast, portions, syncBasket }) {
  const t = r.time || {};
  const groups = r.ingredients || [];
  const steps = r.steps || [];

  /* flat ingredient list for checks / shopping list */
  const flat = [];
  groups.forEach((g) => (g.items || []).forEach((it) => flat.push({ ...it, group: g.group })));

  const CHECK_KEY = `mm.checks.${r.slug}`;
  let checks = [];
  try { checks = JSON.parse(sessionStorage.getItem(CHECK_KEY) || '[]') || []; } catch (e) { checks = []; }
  const saveChecks = () => { try { sessionStorage.setItem(CHECK_KEY, JSON.stringify(checks)); } catch (e) { /* noop */ } };

  let servings = portions || Number(r.serves) || 1;   // a dish from the basket opens with the amounts that were bought for it
  const factor = () => servings / (Number(r.serves) || 1);

  const more = (() => {
    const candidates = (all || []).filter((x) => x.category === r.category && x.slug !== r.slug);
    return candidates
      .map((x, i) => ({ x, i, countryMatch: x.country === r.country ? 0 : 1, dietMatch: x.diet === r.diet ? 0 : 1 }))
      .sort((a, b) => a.countryMatch - b.countryMatch || a.dietMatch - b.dietMatch || a.i - b.i)
      .slice(0, 3)
      .map((c) => c.x);
  })();

  /* ---------- markup ---------- */

  const metaCells = [
    [tr('meta.prep'), fmtTime(t.prep)],
    [tr('meta.cook'), fmtTime(t.cook)],
    [tr('meta.total'), fmtTime(t.total)],
    [tr('meta.difficulty'), tr(`diff.${r.difficulty}`)],
    [tr('meta.serves'), `${r.serves}`],
    [tr('meta.kcal'), tr('meta.perServing', { n: r.kcal })]
  ].map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');

  const nut = r.nutrition;
  const gram = (x) => (x > 0 && x < 1 ? '<1' : String(Math.round(x))) + ' g';
  const nutritionHTML = nut ? `
        <section class="nutrition" aria-labelledby="nutriTitle">
          <h3 id="nutriTitle">${esc(tr('nutri.title'))}</h3>
          <dl>
            <div class="nutri-kcal"><dt>${esc(tr('nutri.kcal'))}</dt><dd>${Math.round(nut.kcal)} kcal</dd></div>
            <div><dt>${esc(tr('nutri.protein'))}</dt><dd>${gram(nut.protein)}</dd></div>
            <div><dt>${esc(tr('nutri.carbs'))}</dt><dd>${gram(nut.carbs)}</dd></div>
            <div class="nutri-sub"><dt>${esc(tr('nutri.sugar'))}</dt><dd>${gram(nut.sugar)}</dd></div>
            <div><dt>${esc(tr('nutri.fat'))}</dt><dd>${gram(nut.fat)}</dd></div>
            <div><dt>${esc(tr('nutri.fibre'))}</dt><dd>${gram(nut.fibre)}</dd></div>
          </dl>
          <p class="nutri-note">${esc(tr('nutri.note'))}</p>
        </section>` : '';

  const tags = (r.tags || []).map((tag) => `<li>${esc(tag)}</li>`).join('');

  const ingGroups = groups.map((g) => `
    <h3 class="group-title">${esc(g.group)}</h3>
    <ul>${(g.items || []).map((it) => {
      const idx = flat.findIndex((f) => f.name === it.name && f.group === g.group);
      const on = checks.includes(idx);
      return `<li><label class="ing${on ? ' checked' : ''}">
        <input type="checkbox" data-idx="${idx}"${on ? ' checked' : ''}>
        <span class="qty" data-idx="${idx}" data-qty="${it.qty}" data-unit="${esc(it.unit || '')}">${esc(qtyText(it.qty, it.unit, factor()))}</span>
        <span class="name">${esc(it.name)}</span>
        ${it.note ? `<span class="note">${esc(it.note)}</span>` : ''}
      </label></li>`;
    }).join('')}</ul>`).join('');

  const stepsHTML = steps.map((s, i) => `
    <li class="step" data-i="${i}">
      <button class="step-num" type="button" aria-label="${esc(tr('step.doneAria', { n: i + 1 }))}">${i + 1}</button>
      <div>
        <h3>${esc(s.title)}</h3>
        <p>${esc(s.text)}</p>
        ${s.timer ? `<button class="timer btn btn-ghost" type="button" data-min="${s.timer}" data-title="${esc(s.title)}">⏱ ${s.timer} min</button>` : ''}
      </div>
    </li>`).join('');

  const saved = !!isSaved(r.slug);

  const heroMedia = r.image
    ? `<img src="${esc(r.image)}" alt="${esc(r.title)}">`
    : mediaHTML(r, 'recipe-ph');

  const dietPill = r.diet === 'vegetarian'
    ? `<span class="veg-pill">🌿 ${esc(tr('diet.vegetarian'))}</span>`
    : '';

  const basketBtn = (cls) => `<button class="basket-btn btn ${cls}" type="button" data-slug="${esc(r.slug)}" data-portions="${servings}"></button>`;

  app.innerHTML = `
  <section class="recipe">
    <nav class="crumbs" aria-label="${esc(tr('crumbs.aria'))}">
      <a href="#/">${esc(tr('crumbs.recipes'))}</a> / <a href="#/?cat=${encodeURIComponent(r.category)}">${esc(tr(`cats.${r.category}`))}</a> / <span>${esc(r.title)}</span>
    </nav>

    <div class="recipe-hero">
      <figure class="recipe-media">
        ${heroMedia}
      </figure>
      <div class="recipe-head">
        <p class="label">${esc(tr('cat.' + r.category))} · ${esc(tr('country.' + r.country))}${dietPill}</p>
        <h1 class="recipe-title">${esc(r.title)}</h1>
        <p class="recipe-sub">${esc(r.subtitle)}</p>
        <p class="recipe-intro">${esc(r.intro)}</p>
        <dl class="meta-grid">${metaCells}</dl>
        <ul class="tags">${tags}</ul>
        <div class="actions">
          ${basketBtn('btn-primary')}
          <button class="save" type="button" aria-pressed="${saved}">${esc(saved ? tr('btn.saved') : tr('btn.save'))}</button>
          <button id="printBtn" class="btn btn-ghost" type="button">${esc(tr('btn.print'))}</button>
          <button id="cookBtn" class="btn btn-ghost" type="button">${esc(tr('btn.cook'))}</button>
        </div>
      </div>
    </div>

    <div class="recipe-body">
      <aside class="ingredients">
        <div class="servings">
          <button id="minus" type="button" aria-label="${esc(tr('servings.fewer'))}">−</button>
          <span id="servings">${servings}</span>
          <button id="plus" type="button" aria-label="${esc(tr('servings.more'))}">+</button>
          <small>${esc(tr('servings.label'))}</small>
        </div>
        ${ingGroups}
        <div class="ing-actions">
          ${basketBtn('btn-primary')}
          <button id="copyList" class="btn btn-ghost" type="button">${esc(tr('list.copy'))}</button>
        </div>
        ${nutritionHTML}
      </aside>

      <section class="method">
        <h2>${esc(tr('method.title'))}</h2>
        <ol class="steps">${stepsHTML}</ol>
      </section>
    </div>

    <div class="notes">
      <aside class="note tip"><h4>${esc(tr('note.tip'))}</h4><p>${esc(r.chef_tip)}</p></aside>
      <aside class="note ahead"><h4>${esc(tr('note.ahead'))}</h4><p>${esc(r.make_ahead)}</p></aside>
      <aside class="note pair"><h4>${esc(tr('note.pair'))}</h4><p>${esc(r.pairing)}</p></aside>
      <p class="inspired">${esc(tr('note.inspired', { x: r.inspired_by }))}</p>
    </div>

    <section class="more">
      <h2>${esc(tr('more.title'))}</h2>
      <div class="grid">${more.map((x) => cardHTML(x)).join('')}</div>
    </section>
  </section>`;

  document.title = `${r.title} — Maison Mira`;

  syncBasket();

  /* ---------- images ---------- */
  app.querySelectorAll('img').forEach((img) => {
    if (img.closest('.recipe-media')) img.removeAttribute('loading');
    else img.setAttribute('loading', 'lazy');
    const done = () => img.classList.add('loaded');
    if (img.complete && img.naturalWidth) done();
    else img.addEventListener('load', done, { once: true });
  });

  /* ---------- scaling ---------- */
  const servingsEl = app.querySelector('#servings');
  const repaintQty = () => {
    app.querySelectorAll('.qty[data-qty]').forEach((el) => {
      const q = el.dataset.qty === '' || el.dataset.qty === 'null' ? null : Number(el.dataset.qty);
      el.textContent = qtyText(q, el.dataset.unit, factor());
    });
  };
  const setServings = (n) => {
    servings = Math.min(24, Math.max(1, n));
    servingsEl.textContent = servings;
    repaintQty();
    app.querySelectorAll('.basket-btn[data-portions]').forEach((b) => { b.dataset.portions = servings; });
    syncBasket();
    if (drawerList) drawerList.innerHTML = shoppingLines().split('\n').map((l) => `<li>${esc(l.replace(/^• /, ''))}</li>`).join('');
  };
  app.querySelector('#minus').addEventListener('click', () => setServings(servings - 1));
  app.querySelector('#plus').addEventListener('click', () => setServings(servings + 1));

  /* ---------- checks ---------- */
  app.querySelectorAll('.ing input[type=checkbox]').forEach((cb) => {
    cb.addEventListener('change', () => {
      const i = Number(cb.dataset.idx);
      cb.closest('.ing').classList.toggle('checked', cb.checked);
      if (cb.checked) { if (!checks.includes(i)) checks.push(i); }
      else checks = checks.filter((x) => x !== i);
      saveChecks();
    });
  });

  /* ---------- shopping list ---------- */
  const shoppingLines = () => flat.map((it) => {
    const q = qtyText(it.qty, it.unit, factor());
    return `• ${q ? q + ' ' : ''}${it.name}`;
  }).join('\n');

  app.querySelector('#copyList').addEventListener('click', async () => {
    const text = shoppingLines();
    try {
      await navigator.clipboard.writeText(text);
      toast(tr('list.copied'));
    } catch (e) {
      toast(tr('list.fail'));
    }
  });

  /* ---------- steps + timers ---------- */
  app.querySelectorAll('.step .step-num').forEach((btn) => {
    btn.addEventListener('click', () => btn.closest('.step').classList.toggle('done'));
  });
  app.querySelectorAll('button.timer').forEach((btn) => {
    wireTimer(btn, Number(btn.dataset.min), btn.dataset.title, toast);
  });

  /* ---------- actions ---------- */
  const saveBtn = app.querySelector('.save');
  saveBtn.addEventListener('click', () => {
    const now = !!toggleSave(r.slug);
    saveBtn.textContent = now ? tr('btn.saved') : tr('btn.save');
    saveBtn.setAttribute('aria-pressed', String(now));
  });
  app.querySelector('#printBtn').addEventListener('click', () => window.print());
  app.querySelector('#cookBtn').addEventListener('click', () => openCook());

  /* ---------- cook mode ---------- */
  let drawerList = null;
  let wakeLock = null;
  let cookEl = null;
  let cur = 0;
  let onKey = null;

  function openCook() {
    cur = 0;
    cookEl = document.getElementById('cook');
    if (!cookEl) {
      cookEl = document.createElement('div');
      cookEl.id = 'cook';
      cookEl.className = 'cook';
      document.body.appendChild(cookEl);
    }
    {
      // rebuilt on every open: fresh nodes, so listeners never pile up
      cookEl.innerHTML = `
        <header class="cook-head">
          <span class="cook-brand"></span>
          <button class="cook-close" type="button" aria-label="${esc(tr('cook.closeAria'))}">×</button>
        </header>
        <div class="cook-progress"><i></i></div>
        <p class="cook-count"></p>
        <h2 class="cook-title"></h2>
        <p class="cook-text"></p>
        <div class="cook-timer"></div>
        <nav class="cook-nav">
          <button class="prev btn btn-ghost" type="button">${esc(tr('cook.prev'))}</button>
          <button class="cook-ing btn btn-ghost" type="button" aria-expanded="false">${esc(tr('cook.ing'))}</button>
          <button class="next btn btn-primary" type="button">${esc(tr('cook.next'))}</button>
        </nav>
        <aside class="cook-drawer" hidden><ul></ul></aside>`;
    }
    cookEl.querySelector('.cook-brand').textContent = r.title;
    drawerList = cookEl.querySelector('.cook-drawer ul');
    drawerList.innerHTML = shoppingLines().split('\n').map((l) => `<li>${esc(l.replace(/^• /, ''))}</li>`).join('');

    cookEl.hidden = false;
    cookEl.removeAttribute('hidden');
    cookEl.classList.remove('hidden');
    document.body.classList.add('cooking');

    if (navigator.wakeLock && navigator.wakeLock.request) {
      navigator.wakeLock.request('screen').then((w) => { wakeLock = w; }).catch(() => {});
    }

    onKey = (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); }
      else if (e.key === 'Escape') { e.preventDefault(); close(); }
    };
    document.addEventListener('keydown', onKey);

    cookEl.querySelector('.cook-close').addEventListener('click', close);
    cookEl.querySelector('.prev').addEventListener('click', () => go(cur - 1));
    cookEl.querySelector('.next').addEventListener('click', () => {
      if (cur >= steps.length - 1) { close(); toast(tr('cook.done')); }
      else go(cur + 1);
    });
    const ingBtn = cookEl.querySelector('.cook-ing');
    const drawer = cookEl.querySelector('.cook-drawer');
    ingBtn.addEventListener('click', () => {
      const open = drawer.hasAttribute('hidden');
      if (open) drawer.removeAttribute('hidden'); else drawer.setAttribute('hidden', '');
      ingBtn.setAttribute('aria-expanded', String(open));
    });

    go(0);
  }

  function go(i) {
    if (!steps.length) return;
    cur = Math.min(steps.length - 1, Math.max(0, i));
    const s = steps[cur];
    const pct = ((cur + 1) / steps.length) * 100;
    cookEl.querySelector('.cook-progress i').style.width = `${pct}%`;
    cookEl.querySelector('.cook-count').textContent = tr('cook.step', { i: cur + 1, n: steps.length });
    cookEl.querySelector('.cook-title').textContent = s.title || '';
    cookEl.querySelector('.cook-text').textContent = s.text || '';
    const holder = cookEl.querySelector('.cook-timer');
    holder.innerHTML = '';
    if (s.timer) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'timer btn btn-ghost';
      b.textContent = `⏱ ${s.timer} min`;
      holder.appendChild(b);
      wireTimer(b, Number(s.timer), s.title, toast);
    }
    cookEl.querySelector('.prev').disabled = cur === 0;
    cookEl.querySelector('.next').textContent = cur === steps.length - 1 ? tr('cook.finish') : tr('cook.next');
  }

  function close() {
    document.removeEventListener('keydown', onKey);
    onKey = null;
    document.body.classList.remove('cooking');
    if (cookEl) {
      cookEl.setAttribute('hidden', '');
      cookEl.classList.add('hidden');
    }
    if (wakeLock && wakeLock.release) {
      try { wakeLock.release().catch(() => {}); } catch (e) { /* noop */ }
    }
    wakeLock = null;
  }
}
