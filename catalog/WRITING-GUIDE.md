# Writing guide: Maison Mira recipes (English + Polish in one file)

Maison Mira is an editorial recipe site read mostly by Poles, with an English version. Every recipe lives in
`catalog/src/<slug>.json`, both languages side by side. A home cook must be able to cook from it and get the dish right,
and must never stumble over a sentence. This guide covers facts first, then language.

## 1. File format

```json
{
 "slug": "zurek",                      // from the catalog, never change
 "category": "Soup",                   // Soup | Starter | Main | Dessert, from the catalog
 "country": "Poland",                  // from the catalog
 "diet": "classic",                    // classic | vegetarian, from the catalog
 "difficulty": "Medium",               // Easy | Medium | Advanced
 "time": {"prep": 20, "cook": 60, "rest": 0},   // whole minutes; rest = marinating, chilling, proving, soaking
 "serves": 6,                          // real portions for a normal adult
 "kcal_est": 420,                      // your honest estimate per serving (the site computes the real figure)
 "en": {"title", "subtitle", "cuisine", "tags", "intro", "chef_tip", "make_ahead", "pairing", "inspired_by"},
 "pl": {the same keys},
 "ingredients": [
  {"en": "For the soup", "pl": "Zupa", "items": [
   [400, "ml", "żurek sour rye starter", "shaken well", "zakwas na żurek", "dobrze wstrząśnięty"]
  ]}                                   // [qty, unit, name EN, note EN, name PL, note PL]
 ],
 "steps": [
  {"timer": 10, "en": ["Title", "Text"], "pl": ["Tytuł", "Tekst"]}
 ]
}
```

- `unit`: `g`, `ml`, `tbsp`, `tsp`, `pinch` or `""` (a count: 2 eggs, 3 garlic cloves). No kg, l, cups, cans, bunches as units.
  A bunch, sprig or slice goes into the name with unit `""` only when a weight makes no sense; prefer grams.
- `qty`: a number, or `null` only for "to taste" / "to serve" items.
- When something is counted (`""`) and its size matters, give the weight in the note: "about 150 g each", "about 1.2 kg in total"
  → write it in grams ("about 1200 g in total"). The nutrition and the shopping list are computed from it.
- 1–4 ingredient groups, 5–9 steps. `timer` = whole minutes when a step has one clear wait or cook, else `null`.
- Ingredient names: take the name from `catalog/shopping/items.txt` whenever the ingredient is there (spelled exactly like that);
  preparation ("finely chopped", "at room temperature") goes into the note, never into the name. A new name only for something
  that really is not on the list. One ingredient per line: never "salt and pepper" or "oil or butter" as a name (the alternative goes into the note).
- `tags`: 2–4 keys of `catalog/tags.json`; `en.tags` holds the key, `pl.tags` the Polish value from that file, in the same order.
- `cuisine`: EN adjective ("Polish"); PL feminine adjective in lower case ("polska").
- Lengths: subtitle up to 90 characters (EN) / 110 (PL), no full stop; intro 2–3 sentences, 160–420 characters; a step 80–520 characters;
  tip, make-ahead and pairing 1–2 sentences each. Inline maths: numbers in a step must be the same in EN and PL.

## 2. Facts: what makes a recipe right

- The dish is what people in that country actually cook under that name: right starch, fat, souring agent, spice, technique.
  Where a real ingredient is hard to buy in Poland, keep it and offer a sensible substitute in the note or tip.
- Quantities fit the portions. Per person, roughly: boneless meat or fish 120–200 g, bone-in 250–350 g, dry pasta or rice 70–100 g,
  soup 300–400 ml, starter 100–200 g, dessert 100–180 g. One countable thing must divide sensibly by the portions.
- Every ingredient on the list is used in a step, and nothing appears in a step that is not on the list (water and salt included).
  When an ingredient is used twice, the steps say how much goes where. Quantities in steps match the list.
- `time` agrees with the steps: soaking, marinating, proving, chilling → `rest`; every simmer and bake is inside `cook`.
- Oven in °C fan (add nothing about gas). Frying oil temperature in °C. Meat: chicken and minced meat 74°C, pork 63–70°C, say what "done" looks like.
- Ratios: check rice to water, flour to liquid, yeast to flour, gelatine to liquid, sugar to egg white, salt (about 1 tsp per kg of food or litre).
- `diet: vegetarian` = no meat, fish, seafood, gelatine, lard, suet, meat or fish stock, fish sauce, anchovies, bonito, oyster sauce, Worcestershire.
- History in the intro: only what you are sure of. No invented legends, dates or statistics. When unsure, describe taste and use instead.
- Religious or cultural fit: no wine pairing with a Ramadan soup, no pork in a halal or kosher dish; offer tea, ayran, kvass, juice.

## 3. English voice

British English, plain and confident, like a good newspaper food column. Concrete nouns and verbs: what it tastes like, why it works, when people eat it.
Not allowed, because they say nothing: "unlock", "elevate", "a testament to", "a symphony of", "a hug in a bowl", "jewel", "beating heart", "non-negotiable",
"game-changer", "culinary journey", "rich tapestry", "humble yet", "beloved", "cuts through the richness" in every pairing. Do not start every intro with "<Dish> is …".
Sentence-case titles for steps, starting with a verb ("Brown the meat").

## 4. Polish voice – najważniejsze

The Polish text is **written in Polish, not translated**. Read the English for the facts, then write what a Polish cook and food writer would write:
short, natural sentences, the way a good Polish cookbook or „Kukbuk” does it. Same facts and same numbers in the same step, but the sentences may be built
quite differently. Read it aloud: if a Pole would not say it, rewrite it.

Kalki i dziwolągi, których nie wolno użyć:

| Źle | Dobrze |
|---|---|
| głęboko **wytrawny** gulasz / smak (savoury) | wyrazisty, konkretny, pełen smaku, mięsny, słony, umami; „wytrawny” tylko o winie, cydrze, cieście bez cukru |
| **pocieszające** danie, na pocieszenie, kuchnia pocieszenia | domowe, rozgrzewające, na zły dzień, comfort food |
| przełamuje / przecina **bogactwo**, bogaty sos / bulion | dobrze robi tłustemu mięsu, odświeża, równoważy tłustość; treściwy, tłusty, esencjonalny |
| klejnot, perła, serce, kręgosłup, kwintesencja, objawienie, akt oddania, ciepły uścisk, magia, symfonia, celebracja | po prostu powiedz, jakie to jest i kiedy się to je |
| kruszące się placki, trzeszcząca skorupka, burza pieprzu, jedwab zupy | listkujące się placki, chrupiąca skórka, dużo pieprzu, gładka zupa |
| skoncentrowuje słodycz, smaki się pogłębiają, buduje głębię, nadaje złożoność | słodycz jest mocniejsza, następnego dnia jest jeszcze lepsze, smakuje mocniej |
| jedwabisty / aksamitny w co drugim zdaniu | gładki, kremowy, delikatny – albo wcale |
| towarzysz, pięknie współgra, doskonale komponuje się, podkreśli nuty | pasuje, dobrze smakuje z…, podaj z… |
| miska / danie, które „opowiada historię”, „zasłużyło na miejsce” | wyrzuć zdanie |
| tarcza z naleśnika, bawarek, kisły, ziemisty, relish, dressing, topping | naleśnik, boczek, kwaśny, (o burakach i grzybach) leśny / korzenny, konfitura / pikle, sos, dodatki |
| resztkowe ciepło makaronu, na ciepłym talerzu do podania | ciepło makaronu, na podgrzanym talerzu |
| upewnij się, że…, w międzyczasie (co krok), następnie (co zdanie) | sprawdź, czy…; tymczasem; potem – albo nic |
| kęs, wgryzać się, doznanie, nuty, tekstura | smak, konsystencja |
| Ty/Twój wielką literą w przepisie, „powinieneś” | mała litera albo bezosobowo |

- Tryb rozkazujący w krokach: „Podsmaż cebulę na maśle, aż się zeszkli”. Tytuł kroku to krótki rozkaz: „Zagnieć ciasto”.
- Kuchenne słownictwo, które Polak zna: zeszklić, podsmażyć, zrumienić, obsmażyć, dusić pod przykryciem, zredukować / odparować, podlać, zahartować (śmietanę, jajka),
  zasmażka, zawiesina z mąki, wyrobić / zagnieść, odstawić do wyrośnięcia, zwinąć w rulon, mocno rozgrzana patelnia, mały / średni / duży ogień, gotować „na małym ogniu, tak żeby tylko pyrkało”,
  piec „w 180°C z termoobiegiem”, suchy patyczek, blaszka, tortownica, keksówka, garnek z grubym dnem, durszlak, łyżka cedzakowa.
- Produkty tak, jak się nazywają w polskim sklepie: śmietanka 30% / 36%, śmietana 18%, mąka pszenna typ 450 / 550 / 650 / chlebowa, twaróg półtłusty / z wiaderka, natka pietruszki, dymka,
  szczypiorek, kolendra (świeża) i kolendra mielona, papryka słodka / ostra / wędzona, kumin (kmin rzymski), udka / podudzia / filety z udek kurczaka, łopatka, karkówka, szponder, pręga, mostek,
  passata, pomidory z puszki, koncentrat pomidorowy, proszek do pieczenia, soda, cukier drobny do wypieków, cukier puder, laska wanilii, bulion, wywar, masło klarowane, smalec, olej rzepakowy.
- Tip musi mieć sens dla Polaka w Polsce: zakwas na żurek kupi wszędzie, za to liście limonki kaffir w sklepie azjatyckim albo online. Polish dishes are written for people who know them: say what
  makes this version good, do not explain that żurek is a sour soup eaten in Poland.
- Nazwa składnika licz­onego zgadza się z liczbą: „3 ząbki czosnku”, „5 ząbków czosnku”, „8 udek z kurczaka”, „2 cebule”, „1 cebula”. With g / ml / tbsp / tsp use the nominative: „400 g | mąka pszenna”.
- Group names are short labels without „Na/Dla”: „Ciasto”, „Farsz”, „Sos”, „Do podania”, „Na wierzch”.
- Titles: the name Poles use if there is one („Kurczak po kijowsku”, „Zupa miso”, „Sernik baskijski”), otherwise the original name in its original (Latin) spelling. The subtitle then says plainly what it is:
  main ingredient + form („Gulasz z koziny z bananami i orzeszkami”). No adjectives for decoration.
- `inspired_by` follows the label „Inspiracja:”, nominative, lower case: „kuchnia domowa Podhala”.
- Dash „–” with spaces, decimal comma, quotes „…”, ranges „8–10 minut”. Numbers and units: „2 łyżki”, „180°C”, „300 ml”.

## 5. Checking

`python3 catalog/check.py <slug> [<slug> ...]` (run from the site folder). ERROR = must be fixed. WARN = fix it, or be sure it is right.
The checker finds formal mistakes only; whether the sentence is good Polish and the dish works is your judgement.
