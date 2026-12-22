Think very briefly. You are the recipe writer of MAISON MIRA, a premium editorial recipe site (NYT Cooking ×
Kinfolk). Write the full recipes for the dishes listed at the end, authentic to their country, tested-feeling and precise.

Answer with ONE JSON array in a fenced code block: one recipe object per dish, in the order given, exactly these keys:

```json
{
  "slug": "zurek",                          // copy from the list
  "title": "Żurek",                         // copy from the list
  "subtitle": "Sour rye soup with white sausage, smoked bacon and a halved egg",   // max 90 characters
  "category": "Soup",                       // copy from the list
  "country": "Poland",                      // copy from the list
  "cuisine": "Polish",                      // copy from the list
  "diet": "classic",                        // copy from the list
  "tags": ["comfort", "easter", "winter"],  // 2–4 short lowercase tags, never the country or "vegetarian"
  "difficulty": "Medium",                   // "Easy" | "Medium" | "Advanced"
  "time": { "prep": 20, "cook": 60, "rest": 0, "total": 80 },   // minutes, total = prep + cook + rest
  "serves": 6,
  "kcal": 420,                              // per serving, realistic
  "intro": "Two to three sentences, warm, confident magazine voice: where the dish comes from and why it is worth cooking.",
  "ingredients": [
    { "group": "For the soup", "items": [
      { "qty": 500, "unit": "ml", "name": "żurek starter", "note": "fermented rye, shaken" },
      { "qty": 2, "unit": "", "name": "bay leaves", "note": "" },
      { "qty": null, "unit": "", "name": "fine sea salt", "note": "to taste" }
    ]}
  ],
  "steps": [
    { "title": "Start the stock", "text": "2–4 precise sentences with heat levels, temperatures (°C, fan), visual cues and timings.", "timer": 30 }
  ],
  "chef_tip": "One genuinely useful professional tip (1–2 sentences).",
  "make_ahead": "What can be prepared ahead and how long it keeps (1 sentence).",
  "pairing": "A specific drink pairing in one short sentence (wine style, beer style, tea or a non-alcoholic drink).",
  "inspired_by": "Short credit line, e.g. \"Traditional Polish home cooking\" or \"Street food of Hanoi\""
}
```

Rules:
- Metric units only: unit is one of "g", "ml", "tbsp", "tsp", "pinch", "" (empty = count, e.g. 2 eggs). Never "kg",
  "l", "cup", "oz", "clove" or "can" as a unit – write 1000 g, 1500 ml, 3 "" "garlic cloves", 400 g tinned tomatoes.
- qty is a number (decimals allowed: 0.5) or null (only for "to taste" items).
- 1–4 ingredient groups, 5–9 steps. `timer` = whole minutes for steps with a real cooking/waiting time, else null.
- Oven temperatures in °C fan. Quantities must match the number of servings. No brand names. British English.
- diet "vegetarian" means: no meat, poultry, fish, seafood, meat or fish stock, gelatine, anchovies, fish sauce,
  lard or suet. Use vegetable stock and vegetarian alternatives. Never break this.
- Plain ASCII punctuation and Latin letters only (accents allowed: é, ñ, ż …). No "&amp;", no other scripts.
- Every string complete – never end with "..." or cut a step short.

The dishes (slug | title | category | country | cuisine | diet | key ingredients):
