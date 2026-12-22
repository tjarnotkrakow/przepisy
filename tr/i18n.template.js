// i18n.js – UI strings, plural rules, units and time formats for English and Polish.
// Generated from tr/ui-en.json + tr/ui-pl.json by tr/build-i18n.py – edit those, not the dictionaries below.
const DICT = __DICT__;

/** Continent -> country keys (tr/countries.json); labels are 'continent.<id>' and 'country.<Name>'. */
export const CONTINENTS = __CONTINENTS__;

const KEY = 'mm.lang';
let lang = (() => {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'en' || saved === 'pl') return saved;
  } catch { /* storage blocked */ }
  return (navigator.language || '').toLowerCase().startsWith('pl') ? 'pl' : 'en';
})();

export const getLang = () => lang;

export function setLang(next) {
  if (next !== 'en' && next !== 'pl') return;
  lang = next;
  try { localStorage.setItem(KEY, next); } catch { /* ignore */ }
  document.documentElement.lang = next === 'pl' ? 'pl' : 'en-GB';
}

/** t('card.serves', {n: 4}) – falls back to English, then to the key. */
export function t(key, vars = {}) {
  const s = (DICT[lang] && DICT[lang][key]) ?? DICT.en[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
}

/** Polish plural form for integers: one (1), few (2–4, not 12–14), many (rest). */
function plForm(n) {
  if (n === 1) return 0;
  const d = n % 10, h = n % 100;
  return d >= 2 && d <= 4 && !(h >= 12 && h <= 14) ? 1 : 2;
}

/** "12 recipes" / "12 przepisów" */
export function countRecipes(n) {
  if (lang === 'pl') return `${n} ${['przepis', 'przepisy', 'przepisów'][plForm(n)]}`;
  return `${n} ${n === 1 ? 'recipe' : 'recipes'}`;
}

/** courseLine({Soup, Starter, Main, Dessert}) → "72 soups · 69 starters · 90 mains · 69 desserts" /
 *  "72 zupy · 69 przystawek · 90 dań głównych · 69 deserów". Courses with 0 recipes are left out. */
export function courseLine(c) {
  const f = (n, forms) => `${n} ${forms[lang === 'pl' ? plForm(n) : (n === 1 ? 0 : 1)]}`;
  const forms = lang === 'pl'
    ? { Soup: ['zupa', 'zupy', 'zup'], Starter: ['przystawka', 'przystawki', 'przystawek'],
        Main: ['danie główne', 'dania główne', 'dań głównych'], Dessert: ['deser', 'desery', 'deserów'] }
    : { Soup: ['soup', 'soups'], Starter: ['starter', 'starters'], Main: ['main', 'mains'], Dessert: ['dessert', 'desserts'] };
  return ['Soup', 'Starter', 'Main', 'Dessert'].filter((k) => c[k]).map((k) => f(c[k], forms[k])).join(' · ');
}

/** "30 countries" / "30 krajów" */
export function countCountries(n) {
  if (lang === 'pl') return `${n} ${['kraj', 'kraje', 'krajów'][plForm(n)]}`;
  return `${n} ${n === 1 ? 'country' : 'countries'}`;
}

const PL_UNITS = {
  tbsp: ['łyżka', 'łyżki', 'łyżek'],
  tsp: ['łyżeczka', 'łyżeczki', 'łyżeczek'],
  pinch: ['szczypta', 'szczypty', 'szczypt'],
};

/** The unit word for a quantity v (already scaled). Fractions take the genitive ("½ łyżki", "1½ łyżki"). */
export function unitLabel(unit, v) {
  if (!unit) return '';
  if (lang !== 'pl' || !PL_UNITS[unit]) return unit;
  const forms = PL_UNITS[unit];
  return Number.isInteger(v) ? forms[plForm(v)] : forms[1];
}

/** 35 → "35 min"; 100 → "1h 40m" / "1 godz. 40 min" */
export function fmtTime(min) {
  const m = Math.round(Number(min) || 0);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60), r = m % 60;
  if (lang === 'pl') return r ? `${h} godz. ${r} min` : `${h} godz.`;
  return r ? `${h}h ${r}m` : `${h}h`;
}

/** Fill the static shell: [data-i18n] text, [data-i18n-html], [data-i18n-ph] placeholder, [data-i18n-aria] aria-label. */
export function applyStatic(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-ph]').forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
  root.querySelectorAll('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
  root.querySelectorAll('.lang-switch button[data-lang]').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
  });
  document.documentElement.lang = lang === 'pl' ? 'pl' : 'en-GB';
}
