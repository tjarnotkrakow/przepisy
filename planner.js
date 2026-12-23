// planner.js – "Plan a menu" page for the Maison Mira recipe site

const COURSE_ORDER = ["Starter", "Soup", "Main", "Dessert"];

/**
 * Find menus by random search.
 * @param {Array} recipes – all recipe objects
 * @param {Object} opts – { courses, maxKcal, minProtein, maxCarbs, maxSugar, vegetarian }
 * @param {Object} cfg – { count, tries, rng }
 * @returns {Array} array of { dishes, totals }
 */
export function findMenus(recipes, opts, { count = 6, tries = 40000, rng = Math.random } = {}) {
  const { courses, maxKcal, minProtein, maxCarbs, maxSugar, vegetarian } = opts;

  // 1. If no courses chosen, return empty
  if (!courses || courses.length === 0) return [];

  // 2. Build one pool per chosen course in fixed course order
  const pools = [];
  for (const course of COURSE_ORDER) {
    if (!courses.includes(course)) continue;

    const pool = recipes.filter(r => {
      if (r.category !== course) return false;
      if (!r.nutrition) return false;
      if (vegetarian && r.diet !== "vegetarian") return false;
      // Drop dishes that alone already break maxKcal, maxCarbs, or maxSugar
      if (maxKcal !== null && r.nutrition.kcal > maxKcal) return false;
      if (maxCarbs !== null && r.nutrition.carbs > maxCarbs) return false;
      if (maxSugar !== null && r.nutrition.sugar > maxSugar) return false;
      return true;
    });

    if (pool.length === 0) return [];
    pools.push(pool);
  }

  // 3 & 4. Random search with variety constraints
  const accepted = [];
  const seen = new Set(); // track duplicate menus by slug key
  const dishCount = new Map(); // track how many accepted menus each dish appears in

  for (let i = 0; i < tries && accepted.length < count; i++) {
    const dishes = [];
    const totals = { kcal: 0, protein: 0, carbs: 0, sugar: 0, fat: 0, fibre: 0 };
    const slugs = [];
    let skip = false;

    for (const pool of pools) {
      const dish = pool[Math.floor(rng() * pool.length)];
      dishes.push(dish);
      slugs.push(dish.slug);
      totals.kcal += dish.nutrition.kcal;
      totals.protein += dish.nutrition.protein;
      totals.carbs += dish.nutrition.carbs;
      totals.sugar += dish.nutrition.sugar;
      totals.fat += dish.nutrition.fat;
      totals.fibre += dish.nutrition.fibre;
    }

    // Check if this menu already found (same slugs)
    const key = slugs.slice().sort().join("|");
    if (seen.has(key)) continue;

    // Check if any dish already appears in 2 accepted menus
    for (const slug of slugs) {
      if ((dishCount.get(slug) || 0) >= 2) {
        skip = true;
        break;
      }
    }
    if (skip) continue;

    // Check all limits
    if (maxKcal !== null && totals.kcal > maxKcal) continue;
    if (minProtein !== null && totals.protein < minProtein) continue;
    if (maxCarbs !== null && totals.carbs > maxCarbs) continue;
    if (maxSugar !== null && totals.sugar > maxSugar) continue;

    // Accept this menu
    seen.add(key);
    for (const slug of slugs) {
      dishCount.set(slug, (dishCount.get(slug) || 0) + 1);
    }

    // Round totals: kcal to integer, rest to one decimal
    const rounded = {
      kcal: Math.round(totals.kcal),
      protein: Math.round(totals.protein * 10) / 10,
      carbs: Math.round(totals.carbs * 10) / 10,
      sugar: Math.round(totals.sugar * 10) / 10,
      fat: Math.round(totals.fat * 10) / 10,
      fibre: Math.round(totals.fibre * 10) / 10
    };

    accepted.push({ dishes, totals: rounded });
  }

  // 5. Sort: by protein descending when minProtein is set, otherwise by kcal ascending
  if (minProtein !== null) {
    accepted.sort((a, b) => b.totals.protein - a.totals.protein);
  } else {
    accepted.sort((a, b) => a.totals.kcal - b.totals.kcal);
  }

  return accepted;
}

/**
 * Render the planner page into the app container.
 * @param {HTMLElement} app – the container element
 * @param {Array} recipes – all recipe objects
 * @param {Object} helpers – { t, esc, bySlug, toBasket(dishes) }
 */
export function renderPlanner(app, recipes, { t, esc, bySlug, toBasket }) {
  // Try to restore state from sessionStorage
  let restored = null;
  try {
    const saved = sessionStorage.getItem("mm.plan");
    if (saved) restored = JSON.parse(saved);
    if (!restored || !Array.isArray(restored.courses)) restored = null;
  } catch (e) {
    // ignore parse errors
  }

  // Build initial HTML
  const courseChecks = COURSE_ORDER.map(course => {
    const checked = restored
      ? restored.courses.includes(course)
      : (course === "Soup" || course === "Main");
    return `<label class="chip-check"><input type="checkbox" name="course" value="${esc(course)}"${checked ? " checked" : ""}> <span>${esc(t("cat." + course))}</span></label>`;
  }).join("\n      ");

  const maxKcalVal = restored && restored.maxKcal !== null ? restored.maxKcal : "";
  const minProteinVal = restored && restored.minProtein !== null ? restored.minProtein : "";
  const maxCarbsVal = restored && restored.maxCarbs !== null ? restored.maxCarbs : "";
  const maxSugarVal = restored && restored.maxSugar !== null ? restored.maxSugar : "";
  const vegChecked = restored ? restored.vegetarian : false;

  app.innerHTML = `<section class="page planner">
  <h1>${esc(t("plan.title"))}</h1>
  <p class="planner-lede">${esc(t("plan.lede", { n: recipes.length }))}</p>
  <form id="planForm" class="planner-form" novalidate>
    <fieldset class="planner-courses">
      <legend>${esc(t("plan.courses"))}</legend>
      ${courseChecks}
    </fieldset>
    <fieldset class="planner-limits">
      <legend>${esc(t("plan.limits"))}</legend>
      <label class="limit"><span>${esc(t("plan.maxKcal"))}</span><input type="number" id="maxKcal" min="0" step="50" inputmode="numeric" placeholder="${esc(t("plan.noLimit"))}" value="${maxKcalVal}"><small>kcal</small></label>
      <label class="limit"><span>${esc(t("plan.minProtein"))}</span><input type="number" id="minProtein" min="0" step="5" inputmode="numeric" placeholder="${esc(t("plan.noLimit"))}" value="${minProteinVal}"><small>g</small></label>
      <label class="limit"><span>${esc(t("plan.maxCarbs"))}</span><input type="number" id="maxCarbs" min="0" step="5" inputmode="numeric" placeholder="${esc(t("plan.noLimit"))}" value="${maxCarbsVal}"><small>g</small></label>
      <label class="limit"><span>${esc(t("plan.maxSugar"))}</span><input type="number" id="maxSugar" min="0" step="5" inputmode="numeric" placeholder="${esc(t("plan.noLimit"))}" value="${maxSugarVal}"><small>g</small></label>
    </fieldset>
    <label class="planner-veg"><input type="checkbox" id="planVeg"${vegChecked ? " checked" : ""}> <span>${esc(t("plan.vegOnly"))}</span></label>
    <p class="planner-hint">${esc(t("plan.hint"))}</p>
    <button class="btn btn-primary" type="submit" id="planGo">${esc(t("plan.go"))}</button>
  </form>
  <div id="planResults" class="planner-results" aria-live="polite"></div>
</section>`;

  // Helper to read form values
  function readOpts() {
    const form = app.querySelector("#planForm");
    const courseInputs = form.querySelectorAll('input[name="course"]:checked');
    const courses = Array.from(courseInputs).map(cb => cb.value);

    const maxKcalInput = form.querySelector("#maxKcal").value.trim();
    const minProteinInput = form.querySelector("#minProtein").value.trim();
    const maxCarbsInput = form.querySelector("#maxCarbs").value.trim();
    const maxSugarInput = form.querySelector("#maxSugar").value.trim();
    const vegetarian = form.querySelector("#planVeg").checked;

    return {
      courses,
      maxKcal: maxKcalInput === "" ? null : Number(maxKcalInput),
      minProtein: minProteinInput === "" ? null : Number(minProteinInput),
      maxCarbs: maxCarbsInput === "" ? null : Number(maxCarbsInput),
      maxSugar: maxSugarInput === "" ? null : Number(maxSugarInput),
      vegetarian
    };
  }

  // Helper to save state to sessionStorage
  function saveState(opts) {
    try {
      sessionStorage.setItem("mm.plan", JSON.stringify(opts));
    } catch (e) {
      // ignore storage errors
    }
  }

  // The menus on screen are remembered, so that coming back from a recipe or a shopping list shows the same ones
  function saveMenus(menus) {
    try {
      sessionStorage.setItem("mm.plan.menus", JSON.stringify(menus.map((m) => ({ slugs: m.dishes.map((d) => d.slug), totals: m.totals }))));
    } catch (e) {
      // ignore storage errors
    }
  }
  function readMenus() {
    try {
      const saved = JSON.parse(sessionStorage.getItem("mm.plan.menus") || "[]");
      return saved.map((m) => ({ dishes: m.slugs.map((s) => bySlug.get(s)), totals: m.totals })).filter((m) => m.dishes.every(Boolean));
    } catch (e) {
      return [];
    }
  }

  // Helper to render results
  function renderResults(menus) {
    const resultsEl = app.querySelector("#planResults");
    saveMenus(menus);

    if (menus.length === 0) {
      // Check if no course was selected
      const opts = readOpts();
      if (opts.courses.length === 0) {
        resultsEl.innerHTML = `<p class="planner-empty">${esc(t("plan.pickCourse"))}</p>`;
      } else {
        resultsEl.innerHTML = `<p class="planner-empty">${esc(t("plan.none"))}</p>`;
      }
      return;
    }

    let html = `<p class="planner-count">${esc(t("plan.found", { n: menus.length }))}</p>`;
    html += `<ol class="menu-list">`;

    for (const [i, menu] of menus.entries()) {
      html += `<li class="menu-option">`;
      html += `<div class="menu-totals">`;
      html += `<strong>${menu.totals.kcal} kcal</strong>`;
      html += `<span>${esc(t("nutri.protein"))} ${Math.round(menu.totals.protein)} g</span>`;
      html += `<span>${esc(t("nutri.carbs"))} ${Math.round(menu.totals.carbs)} g</span>`;
      html += `<span>${esc(t("nutri.sugar"))} ${Math.round(menu.totals.sugar)} g</span>`;
      html += `<span>${esc(t("nutri.fat"))} ${Math.round(menu.totals.fat)} g</span>`;
      html += `</div>`;
      html += `<ul class="menu-dishes">`;

      for (const dish of menu.dishes) {
        html += `<li class="menu-dish">`;
        html += `<a href="#/r/${esc(dish.slug)}">`;
        if (dish.image) {
          html += `<img src="${esc(dish.image)}" alt="" loading="lazy">`;
        } else {
          html += `<span class="menu-ph"></span>`;
        }
        html += `<span class="menu-dish-text">`;
        const dietIcon = dish.diet === "vegetarian" ? " 🌿" : "";
        html += `<small>${esc(t("cat." + dish.category))} · ${esc(t("country." + dish.country))}${dietIcon}</small>`;
        html += `<b>${esc(dish.title)}</b>`;
        html += `<em>${dish.nutrition.kcal} kcal · ${esc(t("nutri.protein"))} ${Math.round(dish.nutrition.protein)} g</em>`;
        html += `</span>`;
        html += `</a>`;
        html += `</li>`;
      }

      html += `</ul>`;
      html += `<div class="menu-shop"><a class="btn btn-ghost" href="#/shop?d=${menu.dishes.map((d) => encodeURIComponent(d.slug)).join(",")}">${esc(t("plan.shop"))}</a>`;
      html += `<button class="btn btn-primary" type="button" data-menu="${i}">${esc(t("basket.add"))}</button></div>`;
      html += `</li>`;
    }

    html += `</ol>`;
    html += `<button class="btn btn-ghost" type="button" id="planMore">${esc(t("plan.more"))}</button>`;

    resultsEl.innerHTML = html;

    resultsEl.querySelectorAll("button[data-menu]").forEach((btn) => {
      btn.addEventListener("click", () => toBasket(menus[Number(btn.dataset.menu)].dishes));
    });

    // Attach listener to the "more" button
    const moreBtn = app.querySelector("#planMore");
    if (moreBtn) {
      moreBtn.addEventListener("click", () => {
        const opts = readOpts();
        saveState(opts);
        const menus = findMenus(recipes, opts);
        renderResults(menus);
      });
    }
  }

  // Handle form submission
  const form = app.querySelector("#planForm");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const opts = readOpts();
    saveState(opts);

    if (opts.courses.length === 0) {
      const resultsEl = app.querySelector("#planResults");
      resultsEl.innerHTML = `<p class="planner-empty">${esc(t("plan.pickCourse"))}</p>`;
      return;
    }

    const menus = findMenus(recipes, opts);
    renderResults(menus);
  });

  // If state was restored, run search immediately
  if (restored) {
    if (restored.courses && restored.courses.length > 0) {
      const previous = readMenus();
      renderResults(previous.length ? previous : findMenus(recipes, restored));
    }
  }
}
