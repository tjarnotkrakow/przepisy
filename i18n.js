// i18n.js – UI strings, plural rules, units and time formats for English and Polish.
// Generated from tr/ui-en.json + tr/ui-pl.json by tr/build-i18n.py – edit those, not the dictionaries below.
const DICT = {
 "en": {
  "lang.label": "Language",
  "nav.all": "All recipes",
  "nav.starters": "Starters",
  "nav.mains": "Mains",
  "nav.desserts": "Desserts",
  "nav.saved": "Saved",
  "nav.menu": "Menu",
  "nav.search": "Search recipes",
  "nav.categories": "Categories",
  "search.label": "Search the collection",
  "search.ph": "Beef, lemon, chocolate…",
  "search.hint": "Press / to search · Esc to close",
  "search.close": "Close",
  "search.closeAria": "Close search",
  "search.empty": "No recipes match that.",
  "footer.ethos": "Cooked slowly, written carefully.",
  "footer.letter": "Our letter, once a month",
  "footer.subscribe": "Subscribe",
  "footer.copy": "© 2026 Maison Mira — a fictional kitchen for demo purposes.",
  "nl.invalid": "Please enter a valid email address.",
  "nl.thanks": "Thank you — see you next month.",
  "title.home": "Maison Mira — Recipes worth the fuss",
  "title.saved": "Your recipes — Maison Mira",
  "title.notfound": "Not found — Maison Mira",
  "hero.label": "WINTER MENU · 2026",
  "hero.titleHtml": "Recipes worth the <em>fuss</em>.",
  "hero.lede": "Three hundred dishes from thirty countries — soups, starters, mains and desserts, tested, timed and written so you can cook them with confidence.",
  "hero.browse": "Browse recipes",
  "hero.pick": "Tonight's pick",
  "hero.alt": "A table laid for a long dinner",
  "strip.collection": "In the collection",
  "strip.course": "By course",
  "strip.avg": "Average cook",
  "featured.label": "CHOSEN AT RANDOM",
  "featured.cta": "Cook this",
  "coll.title": "The collection",
  "filter.all": "All",
  "cat.Starter": "Starter",
  "cat.Main": "Main",
  "cat.Dessert": "Dessert",
  "cats.Starter": "Starters",
  "cats.Main": "Mains",
  "cats.Dessert": "Desserts",
  "diff.any": "Any difficulty",
  "diff.Easy": "Easy",
  "diff.Medium": "Medium",
  "diff.Advanced": "Advanced",
  "diff.aria": "Difficulty",
  "time.any": "Any time",
  "time.45": "≤ 45 min",
  "time.90": "≤ 90 min",
  "time.180": "≤ 3 h",
  "time.aria": "Total time",
  "sort.featured": "Featured",
  "sort.quick": "Quickest",
  "sort.az": "A–Z",
  "sort.light": "Lightest",
  "sort.aria": "Sort",
  "quote.text": "Cooking is just patience that you can eat.",
  "empty.filters": "Nothing matches — try fewer filters.",
  "empty.reset": "Reset filters",
  "saved.title": "Your recipes",
  "saved.empty": "Nothing saved yet — tap the heart on anything you fancy.",
  "saved.back": "Back to the collection",
  "nf.title": "This page went off the boil.",
  "nf.text": "We couldn't find that recipe.",
  "nf.back": "Back to the collection",
  "load.title": "The kitchen is closed.",
  "load.text": "Recipes could not be loaded.",
  "card.serves": "Serves {n}",
  "card.kcal": "{n} kcal",
  "save.add": "Save {title}",
  "save.remove": "Remove {title}",
  "toast.saved": "Saved to your recipes",
  "toast.removed": "Removed from saved",
  "crumbs.recipes": "Recipes",
  "crumbs.aria": "Breadcrumb",
  "meta.prep": "Prep",
  "meta.cook": "Cook",
  "meta.total": "Total",
  "meta.difficulty": "Difficulty",
  "meta.serves": "Serves",
  "meta.kcal": "kcal",
  "meta.perServing": "{n} / serving",
  "btn.save": "Save",
  "btn.saved": "Saved ♥",
  "btn.print": "Print",
  "btn.cook": "Start cook mode",
  "servings.label": "servings",
  "servings.fewer": "Fewer servings",
  "servings.more": "More servings",
  "list.copy": "Copy shopping list",
  "list.copied": "Shopping list copied",
  "list.fail": "Could not copy the list",
  "method.title": "Method",
  "step.doneAria": "Mark step {n} done",
  "note.tip": "Chef's tip",
  "note.ahead": "Make ahead",
  "note.pair": "Pairing",
  "note.inspired": "Inspired by {x}",
  "more.title": "You might also cook",
  "timer.done": "Timer done: {x}",
  "cook.closeAria": "Close cook mode",
  "cook.prev": "← Previous",
  "cook.next": "Next step →",
  "cook.finish": "Finish",
  "cook.ing": "Ingredients",
  "cook.step": "Step {i} / {n}",
  "cook.done": "Cook complete — enjoy",
  "nav.soups": "Soups",
  "cat.Soup": "Soup",
  "cats.Soup": "Soups",
  "filter.anyDiet": "Any diet",
  "diet.vegetarian": "Vegetarian",
  "diet.classic": "Classic",
  "diet.aria": "Diet",
  "country.aria": "Country",
  "country.all": "All countries",
  "more.btn": "Show more ({n} left)",
  "strip.countries": "Around the world",
  "countries.title": "Cook around the world",
  "country.Poland": "Poland",
  "country.Italy": "Italy",
  "country.France": "France",
  "country.Spain": "Spain",
  "country.Portugal": "Portugal",
  "country.Greece": "Greece",
  "country.United Kingdom": "United Kingdom",
  "country.Ireland": "Ireland",
  "country.Germany": "Germany",
  "country.Austria": "Austria",
  "country.Hungary": "Hungary",
  "country.Ukraine": "Ukraine",
  "country.Georgia": "Georgia",
  "country.Sweden": "Sweden",
  "country.Turkey": "Turkey",
  "country.Lebanon": "Lebanon",
  "country.Israel": "Israel",
  "country.Morocco": "Morocco",
  "country.Ethiopia": "Ethiopia",
  "country.India": "India",
  "country.Thailand": "Thailand",
  "country.Vietnam": "Vietnam",
  "country.China": "China",
  "country.Japan": "Japan",
  "country.South Korea": "South Korea",
  "country.Indonesia": "Indonesia",
  "country.Mexico": "Mexico",
  "country.Peru": "Peru",
  "country.Brazil": "Brazil",
  "country.United States": "United States",
  "country.Australia": "Australia",
  "featured.another": "Pick another",
  "nutri.title": "Nutrition per serving",
  "nutri.kcal": "Energy",
  "nutri.protein": "Protein",
  "nutri.carbs": "Carbohydrates",
  "nutri.sugar": "of which sugars",
  "nutri.fat": "Fat",
  "nutri.fibre": "Fibre",
  "nutri.note": "Approximate values, calculated from the ingredients (USDA data).",
  "nav.plan": "Plan a menu",
  "title.plan": "Plan a menu — Maison Mira",
  "plan.title": "Plan a menu",
  "plan.lede": "Choose the courses, set your limits, and we will put together menus from our 300 recipes that fit them.",
  "plan.courses": "Courses",
  "plan.limits": "Limits for the whole menu, per person",
  "plan.maxKcal": "Calories, at most",
  "plan.minProtein": "Protein, at least",
  "plan.maxCarbs": "Carbohydrates, at most",
  "plan.maxSugar": "Sugars, at most",
  "plan.noLimit": "no limit",
  "plan.vegOnly": "Vegetarian dishes only",
  "plan.hint": "Each menu has one serving of every chosen course. Leave a field empty for no limit.",
  "plan.go": "Find menus",
  "plan.more": "Show other options",
  "plan.pickCourse": "Choose at least one course.",
  "plan.none": "No menu fits these limits. Try loosening one of them or choosing fewer courses.",
  "plan.found": "{n} menus that fit"
 },
 "pl": {
  "lang.label": "Język",
  "nav.all": "Wszystkie przepisy",
  "nav.starters": "Przystawki",
  "nav.mains": "Dania główne",
  "nav.desserts": "Desery",
  "nav.saved": "Zapisane",
  "nav.menu": "Menu",
  "nav.search": "Szukaj przepisów",
  "nav.categories": "Kategorie",
  "search.label": "Przeszukaj kolekcję",
  "search.ph": "Wołowina, cytryna, czekolada…",
  "search.hint": "Naciśnij /, by szukać · Esc zamyka",
  "search.close": "Zamknij",
  "search.closeAria": "Zamknij wyszukiwanie",
  "search.empty": "Brak przepisów pasujących do zapytania.",
  "footer.ethos": "Gotowane powoli, pisane starannie.",
  "footer.letter": "Nasz list, raz w miesiącu",
  "footer.subscribe": "Zapisz się",
  "footer.copy": "© 2026 Maison Mira — fikcyjna kuchnia stworzona na potrzeby dema.",
  "nl.invalid": "Podaj poprawny adres e-mail.",
  "nl.thanks": "Dziękujemy — do zobaczenia za miesiąc.",
  "title.home": "Maison Mira — Przepisy warte zachodu",
  "title.saved": "Twoje przepisy — Maison Mira",
  "title.notfound": "Nie znaleziono — Maison Mira",
  "hero.label": "MENU ZIMOWE · 2026",
  "hero.titleHtml": "Przepisy warte <em>zachodu</em>.",
  "hero.lede": "Trzysta dań z trzydziestu krajów — zup, przystawek, dań głównych i deserów — sprawdzonych, rozpisanych co do minuty i opisanych tak, żeby gotowanie było przyjemnością, a nie stresem.",
  "hero.browse": "Przeglądaj przepisy",
  "hero.pick": "Propozycja na dziś",
  "hero.alt": "Stół nakryty do długiej kolacji",
  "strip.collection": "W kolekcji",
  "strip.course": "Według dań",
  "strip.avg": "Średni czas",
  "featured.label": "WYLOSOWANE DLA CIEBIE",
  "featured.cta": "Ugotuj to",
  "coll.title": "Kolekcja",
  "filter.all": "Wszystkie",
  "cat.Starter": "Przystawka",
  "cat.Main": "Danie główne",
  "cat.Dessert": "Deser",
  "cats.Starter": "Przystawki",
  "cats.Main": "Dania główne",
  "cats.Dessert": "Desery",
  "diff.any": "Każdy poziom",
  "diff.Easy": "Łatwe",
  "diff.Medium": "Średnie",
  "diff.Advanced": "Zaawansowane",
  "diff.aria": "Poziom trudności",
  "time.any": "Dowolny czas",
  "time.45": "≤ 45 min",
  "time.90": "≤ 90 min",
  "time.180": "≤ 3 godz.",
  "time.aria": "Czas całkowity",
  "sort.featured": "Polecane",
  "sort.quick": "Najszybsze",
  "sort.az": "A–Ż",
  "sort.light": "Najlżejsze",
  "sort.aria": "Sortowanie",
  "quote.text": "Gotowanie to po prostu cierpliwość, którą można zjeść.",
  "empty.filters": "Nic nie pasuje — spróbuj z mniejszą liczbą filtrów.",
  "empty.reset": "Wyczyść filtry",
  "saved.title": "Twoje przepisy",
  "saved.empty": "Nic jeszcze nie zapisano — kliknij serduszko przy daniu, które Ci się podoba.",
  "saved.back": "Wróć do kolekcji",
  "nf.title": "Ta strona wykipiała.",
  "nf.text": "Nie znaleźliśmy tego przepisu.",
  "nf.back": "Wróć do kolekcji",
  "load.title": "Kuchnia jest zamknięta.",
  "load.text": "Nie udało się wczytać przepisów.",
  "card.serves": "Porcje: {n}",
  "card.kcal": "{n} kcal",
  "save.add": "Zapisz: {title}",
  "save.remove": "Usuń z zapisanych: {title}",
  "toast.saved": "Zapisano w Twoich przepisach",
  "toast.removed": "Usunięto z zapisanych",
  "crumbs.recipes": "Przepisy",
  "crumbs.aria": "Ścieżka nawigacji",
  "meta.prep": "Przygotowanie",
  "meta.cook": "Gotowanie",
  "meta.total": "Razem",
  "meta.difficulty": "Trudność",
  "meta.serves": "Porcje",
  "meta.kcal": "kcal",
  "meta.perServing": "{n} / porcja",
  "btn.save": "Zapisz",
  "btn.saved": "Zapisane ♥",
  "btn.print": "Drukuj",
  "btn.cook": "Tryb gotowania",
  "servings.label": "porcje",
  "servings.fewer": "Mniej porcji",
  "servings.more": "Więcej porcji",
  "list.copy": "Kopiuj listę zakupów",
  "list.copied": "Skopiowano listę zakupów",
  "list.fail": "Nie udało się skopiować listy",
  "method.title": "Sposób przygotowania",
  "step.doneAria": "Oznacz krok {n} jako zrobiony",
  "note.tip": "Rada szefa kuchni",
  "note.ahead": "Co zrobić wcześniej",
  "note.pair": "Do kieliszka",
  "note.inspired": "Inspiracja: {x}",
  "more.title": "Może też Ci zasmakuje",
  "timer.done": "Minutnik: {x} — gotowe",
  "cook.closeAria": "Zamknij tryb gotowania",
  "cook.prev": "← Wstecz",
  "cook.next": "Następny krok →",
  "cook.finish": "Koniec",
  "cook.ing": "Składniki",
  "cook.step": "Krok {i} / {n}",
  "cook.done": "Gotowe — smacznego!",
  "nav.soups": "Zupy",
  "cat.Soup": "Zupa",
  "cats.Soup": "Zupy",
  "filter.anyDiet": "Każda dieta",
  "diet.vegetarian": "Wegetariańskie",
  "diet.classic": "Klasyczne",
  "diet.aria": "Dieta",
  "country.aria": "Kraj",
  "country.all": "Wszystkie kraje",
  "more.btn": "Pokaż więcej (jeszcze {n})",
  "strip.countries": "Z całego świata",
  "countries.title": "Kuchnie świata",
  "country.Poland": "Polska",
  "country.Italy": "Włochy",
  "country.France": "Francja",
  "country.Spain": "Hiszpania",
  "country.Portugal": "Portugalia",
  "country.Greece": "Grecja",
  "country.United Kingdom": "Wielka Brytania",
  "country.Ireland": "Irlandia",
  "country.Germany": "Niemcy",
  "country.Austria": "Austria",
  "country.Hungary": "Węgry",
  "country.Ukraine": "Ukraina",
  "country.Georgia": "Gruzja",
  "country.Sweden": "Szwecja",
  "country.Turkey": "Turcja",
  "country.Lebanon": "Liban",
  "country.Israel": "Izrael",
  "country.Morocco": "Maroko",
  "country.Ethiopia": "Etiopia",
  "country.India": "Indie",
  "country.Thailand": "Tajlandia",
  "country.Vietnam": "Wietnam",
  "country.China": "Chiny",
  "country.Japan": "Japonia",
  "country.South Korea": "Korea Południowa",
  "country.Indonesia": "Indonezja",
  "country.Mexico": "Meksyk",
  "country.Peru": "Peru",
  "country.Brazil": "Brazylia",
  "country.United States": "Stany Zjednoczone",
  "country.Australia": "Australia",
  "featured.another": "Losuj inne",
  "nutri.title": "Wartości odżywcze na porcję",
  "nutri.kcal": "Energia",
  "nutri.protein": "Białko",
  "nutri.carbs": "Węglowodany",
  "nutri.sugar": "w tym cukry",
  "nutri.fat": "Tłuszcz",
  "nutri.fibre": "Błonnik",
  "nutri.note": "Wartości przybliżone, wyliczone ze składników (dane USDA).",
  "nav.plan": "Ułóż menu",
  "title.plan": "Ułóż menu — Maison Mira",
  "plan.title": "Ułóż menu",
  "plan.lede": "Wybierz dania, ustaw limity, a my ułożymy z naszych 300 przepisów menu, które je spełniają.",
  "plan.courses": "Dania",
  "plan.limits": "Limity na całe menu, na osobę",
  "plan.maxKcal": "Kalorie, najwyżej",
  "plan.minProtein": "Białko, co najmniej",
  "plan.maxCarbs": "Węglowodany, najwyżej",
  "plan.maxSugar": "Cukry, najwyżej",
  "plan.noLimit": "bez limitu",
  "plan.vegOnly": "Tylko dania wegetariańskie",
  "plan.hint": "Każde menu to jedna porcja każdego wybranego dania. Puste pole oznacza brak limitu.",
  "plan.go": "Szukaj menu",
  "plan.more": "Pokaż inne propozycje",
  "plan.pickCourse": "Wybierz co najmniej jedno danie.",
  "plan.none": "Żadne menu nie mieści się w tych limitach. Poluzuj któryś z nich albo wybierz mniej dań.",
  "plan.found": "Pasujące menu: {n}"
 }
};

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
