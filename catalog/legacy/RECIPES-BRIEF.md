# Recipe data contract (data/recipes.json)

JSON array. Every recipe object, exactly these keys:

```json
{
  "slug": "beef-wellington",
  "title": "Beef Wellington",
  "subtitle": "Mushroom duxelles, prosciutto and a glossy, crackling crust",
  "category": "Main",                     // "Starter" | "Main" | "Dessert"
  "cuisine": "British",
  "tags": ["showstopper", "dinner party"],  // 2–4 lowercase tags
  "difficulty": "Advanced",               // "Easy" | "Medium" | "Advanced"
  "time": { "prep": 60, "cook": 45, "rest": 60, "total": 165 },   // minutes, total = sum
  "serves": 6,
  "kcal": 780,                            // per serving, realistic estimate
  "image": "img/beef-wellington.jpg",
  "intro": "Two to three sentences, warm, confident, magazine voice. Why this dish is worth the fuss.",
  "ingredients": [
    { "group": "For the duxelles", "items": [
      { "qty": 500, "unit": "g", "name": "chestnut mushrooms", "note": "finely chopped" },
      { "qty": 2, "unit": "", "name": "shallots", "note": "minced" },
      { "qty": null, "unit": "", "name": "flaky sea salt", "note": "to taste" }
    ]}
  ],
  "steps": [
    { "title": "Make the duxelles", "text": "2–4 precise sentences with temperatures (°C, fan), visual cues and timings.", "timer": 12 }
  ],
  "chef_tip": "One genuinely useful professional tip (1–2 sentences).",
  "make_ahead": "What can be prepared ahead and how long it keeps (1 sentence).",
  "pairing": "A specific drink pairing (wine style or cocktail) in one short sentence.",
  "inspired_by": "Short credit line, e.g. \"Classic British\" or \"Bon Appétit's most-saved list, 2026\""
}
```

Rules: metric units only (g, ml, tbsp, tsp, pinch, ""), qty is a number (decimals allowed: 0.5) or null; oven temps in °C
(fan); 5–9 steps; `timer` = minutes for steps with a real wait/cook time, else null; accurate, tested-feeling
quantities; no brand names; British English.

## The 16 dishes (slug — title — category — notes)

1. burrata-charred-peaches — Burrata with Charred Peaches — Starter — basil oil, hot honey, toasted hazelnuts, sourdough
2. tuna-tartare-yuzu — Yellowfin Tuna Tartare — Starter — avocado, yuzu-soy dressing, crispy shallots, sesame, nori crisps
3. burnt-aubergine-tahini — Burnt Aubergine with Tahini — Starter — pomegranate, herbs, lemon, chilli; inspired by Ottolenghi
4. seared-scallops-cauliflower — Seared Scallops, Cauliflower & Brown Butter — Starter — cauliflower purée, capers, raisins, hazelnut
5. beef-wellington — Beef Wellington — Main — duxelles, prosciutto, crêpe, puff pastry; Classic British
6. miso-black-cod — Miso-Glazed Black Cod — Main — 48h saikyo-style miso marinade, pickled ginger, bok choy; Japanese, Nobu-style
7. hot-honey-salmon — Hot Honey Salmon — Main — broiled, chilli honey glaze, herby rice, cucumber; Bon Appétit most popular 2026
8. short-ribs-polenta — Red Wine–Braised Short Ribs — Main — creamy parmesan polenta, gremolata; Bon Appétit most-saved 2026
9. gochujang-yogurt-chicken — Gochujang Yogurt Chicken — Main — marinated thighs, charred spring onion, sesame rice; trend 2026
10. wild-mushroom-risotto — Wild Mushroom Risotto — Main — porcini stock, truffle oil, parmesan crisp; vegetarian; Italian
11. dark-chocolate-fondant — Dark Chocolate Fondant — Dessert — molten centre, salted caramel, crème fraîche
12. vanilla-creme-brulee — Vanilla Bean Crème Brûlée — Dessert — classic French, torched sugar crust
13. buttermilk-panna-cotta — Buttermilk Panna Cotta — Dessert — caramelised peaches, thyme, almond crumble
14. passion-fruit-pavlova — Passion Fruit Pavlova — Dessert — marshmallowy meringue, mascarpone cream, berries
15. classic-tiramisu — Classic Tiramisu — Dessert — espresso, marsala, mascarpone, cocoa; Italian
16. lemon-tart-meringue — Lemon Tart with Torched Meringue — Dessert — sweet shortcrust, sharp curd, Italian meringue; French
