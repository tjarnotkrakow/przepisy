import { cardHTML } from './app.js';

/* ---------- helpers ---------- */

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

export function fmtTime(min) {
  const m = Math.round(Number(min) || 0);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h}h ${r}m` : `${h}h`;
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
    return s.endsWith('.0') ? s.slice(0, -2) : s;
  }
  if (v < 100) return String(Math.round(v));
  return String(Math.round(v / 5) * 5);
}

function qtyText(qty, unit, factor) {
  if (qty === null || qty === undefined) return '';
  const v = Number(qty) * factor;
  const n = (unit === 'g' || unit === 'ml') ? fmtMetric(v) : fmtFractional(v);
  return unit ? `${n} ${unit}` : n;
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
        toast(`Timer done: ${title}`);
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

export function renderRecipe(app, r, all, { isSaved, toggleSave, toast }) {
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

  let servings = Number(r.serves) || 1;
  const factor = () => servings / (Number(r.serves) || 1);

  const more = (all || []).filter((x) => x.category === r.category && x.slug !== r.slug).slice(0, 3);

  /* ---------- markup ---------- */

  const metaCells = [
    ['Prep', fmtTime(t.prep)],
    ['Cook', fmtTime(t.cook)],
    ['Total', fmtTime(t.total)],
    ['Difficulty', r.difficulty],
    ['Serves', `${r.serves}`],
    ['kcal', `${r.kcal} / serving`]
  ].map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');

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
      <button class="step-num" type="button" aria-label="Mark step ${i + 1} done">${i + 1}</button>
      <div>
        <h3>${esc(s.title)}</h3>
        <p>${esc(s.text)}</p>
        ${s.timer ? `<button class="timer btn btn-ghost" type="button" data-min="${s.timer}" data-title="${esc(s.title)}">⏱ ${s.timer} min</button>` : ''}
      </div>
    </li>`).join('');

  const saved = !!isSaved(r.slug);

  app.innerHTML = `
  <section class="recipe">
    <nav class="crumbs" aria-label="Breadcrumb">
      <a href="#/">Recipes</a> / <a href="#/?cat=${encodeURIComponent(r.category)}">${esc(r.category)}s</a> / <span>${esc(r.title)}</span>
    </nav>

    <div class="recipe-hero">
      <figure class="recipe-media">
        <img src="${esc(r.image)}" alt="${esc(r.title)}">
      </figure>
      <div class="recipe-head">
        <p class="label">${esc(r.category)} · ${esc(r.cuisine)}</p>
        <h1 class="recipe-title">${esc(r.title)}</h1>
        <p class="recipe-sub">${esc(r.subtitle)}</p>
        <p class="recipe-intro">${esc(r.intro)}</p>
        <dl class="meta-grid">${metaCells}</dl>
        <ul class="tags">${tags}</ul>
        <div class="actions">
          <button class="save" type="button" aria-pressed="${saved}">${saved ? 'Saved ♥' : 'Save'}</button>
          <button id="printBtn" class="btn btn-ghost" type="button">Print</button>
          <button id="cookBtn" class="btn btn-primary" type="button">Start cook mode</button>
        </div>
      </div>
    </div>

    <div class="recipe-body">
      <aside class="ingredients">
        <div class="servings">
          <button id="minus" type="button" aria-label="Fewer servings">−</button>
          <span id="servings">${servings}</span>
          <button id="plus" type="button" aria-label="More servings">+</button>
          <small>servings</small>
        </div>
        ${ingGroups}
        <button id="copyList" class="btn btn-ghost" type="button">Copy shopping list</button>
      </aside>

      <section class="method">
        <h2>Method</h2>
        <ol class="steps">${stepsHTML}</ol>
      </section>
    </div>

    <div class="notes">
      <aside class="note tip"><h4>Chef's tip</h4><p>${esc(r.chef_tip)}</p></aside>
      <aside class="note ahead"><h4>Make ahead</h4><p>${esc(r.make_ahead)}</p></aside>
      <aside class="note pair"><h4>Pairing</h4><p>${esc(r.pairing)}</p></aside>
      <p class="inspired">Inspired by ${esc(r.inspired_by)}</p>
    </div>

    <section class="more">
      <h2>You might also cook</h2>
      <div class="grid">${more.map((x) => cardHTML(x)).join('')}</div>
    </section>
  </section>`;

  document.title = `${r.title} — Maison Mira`;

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
      toast('Shopping list copied');
    } catch (e) {
      toast('Could not copy the list');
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
    saveBtn.textContent = now ? 'Saved ♥' : 'Save';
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
          <button class="cook-close" type="button" aria-label="Close cook mode">×</button>
        </header>
        <div class="cook-progress"><i></i></div>
        <p class="cook-count"></p>
        <h2 class="cook-title"></h2>
        <p class="cook-text"></p>
        <div class="cook-timer"></div>
        <nav class="cook-nav">
          <button class="prev btn btn-ghost" type="button">← Previous</button>
          <button class="cook-ing btn btn-ghost" type="button" aria-expanded="false">Ingredients</button>
          <button class="next btn btn-primary" type="button">Next step →</button>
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
      if (cur >= steps.length - 1) { close(); toast('Cook complete — enjoy'); }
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
    cookEl.querySelector('.cook-count').textContent = `Step ${cur + 1} / ${steps.length}`;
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
    cookEl.querySelector('.next').textContent = cur === steps.length - 1 ? 'Finish' : 'Next step →';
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
