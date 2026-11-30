// Run with: node --test tests/js/
// The line under "Remembered" on a card's back (web/js/review/seeit.js): "see it in 3 days" as one whole sentence
// in every language. It was pieced together and translated piece by piece, and one piece stayed in English in all
// 16 other languages: "see it بعد 2 أيام" (the owner's Arabic screen, 2026-11-30), "la verás in 3 semanas".
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { UI_LANGUAGE_CODES, lookup, setDictionary } from "../../web/js/i18n.js";
import { waitText } from "../../web/js/review/deck.js";
import { cardsBack, countForm, countText, fillCounts, seeIt } from "../../web/js/review/seeit.js";

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const dictionary = (lang) => JSON.parse(read(`web/i18n/${lang}.json`));
const KEYS = ["see it today", "see it tomorrow", "see it in {0} days", "see it in {0} weeks", "see it in {0} months", "see it in 1 year", "see it in {0} years"];
// today, tomorrow; 2, 3, 5, 11, 20 days; 3, 5, 10 weeks; 2, 4, 11, 12 months; 1, 1.5, 2, 3, 5, 11, 21 years
const DAYS = [0, 1, 2, 3, 5, 11, 20, 21, 35, 69, 70, 120, 330, 364, 365, 548, 730, 1095, 1825, 4015, 7665];
const said = (lang, days) => { setDictionary(lang === "en" ? null : dictionary(lang)); return days.map((d) => seeIt(d, lang)); };

test("in English the line reads as it always did, for every wait", () => {
  setDictionary(null);
  for (let d = 1; d <= 9000; d++) assert.equal(seeIt(d, "en"), `see it ${d === 1 ? "" : "in "}${waitText(d)}`, `${d} days`);
  assert.equal(seeIt(0, "en"), "see it today");
  assert.deepEqual([2, 20, 21, 69, 70, 364, 365, 548, 3650].map((d) => seeIt(d, "en")),
    ["see it in 2 days", "see it in 20 days", "see it in 3 weeks", "see it in 10 weeks", "see it in 2 months", "see it in 12 months", "see it in 1 year", "see it in 1.5 years",
      "see it in 10 years"]);
});

test("every one of the 16 languages has each case as a sentence of its own, with nothing left in English", () => {
  const strings = new Set(JSON.parse(read("tools/i18n/strings.json")).map((s) => s.k));
  for (const k of KEYS) assert.ok(strings.has(k), `the app asks for "${k}"`);
  assert.ok(!strings.has("see it {0}{1}"), "the pieced-together line is gone");
  for (const lang of UI_LANGUAGE_CODES.filter((c) => c !== "en")) {
    const d = dictionary(lang);
    for (const k of KEYS) assert.ok(d[k], `${lang} has "${k}"`);
    assert.ok(d["comes back in a moment"], `${lang}: the line under "Not remembered" too`);
    for (const line of said(lang, DAYS)) {
      assert.doesNotMatch(line, /\{\d|\||^(zero|one|two|few|many|other):/, `${lang}: no hole or form name left in "${line}"`);
      assert.doesNotMatch(line, /see it|\b(days|weeks|months|years?|tomorrow|today)\b/i, `${lang}: no English left in "${line}"`);
      if (lang !== "de") assert.doesNotMatch(line, /\bin\b/, `${lang}: no English "in" left in "${line}"`);  // (German has an "in" of its own)
      assert.ok(line.trim() === line && line.length > 3);
    }
    // and each wait reads differently from the others that it should differ from
    const lines = said(lang, DAYS);
    assert.equal(new Set(lines).size, lines.length, `${lang}: ${DAYS.length} waits, ${DAYS.length} different lines`);
  }
});

test("the counted word takes the form its number asks for (Arabic, Russian, French, Portuguese)", () => {
  // Arabic: the dual for 2, the plural for 3 to 10, the singular from 11; no number is written with the dual.
  assert.deepEqual(said("ar", [1, 2, 3, 10, 11, 20, 21, 69, 70, 120, 330, 365, 548, 730, 1095, 4015]), [
    "ستراها غدًا", "ستراها بعد يومين", "ستراها بعد 3 أيام", "ستراها بعد 10 أيام", "ستراها بعد 11 يومًا", "ستراها بعد 20 يومًا",
    "ستراها بعد 3 أسابيع", "ستراها بعد 10 أسابيع", "ستراها بعد شهرين", "ستراها بعد 4 أشهر", "ستراها بعد 11 شهرًا",
    "ستراها بعد سنة", "ستراها بعد 1.5 سنة", "ستراها بعد سنتين", "ستراها بعد 3 سنوات", "ستراها بعد 11 سنة"]);
  // Russian: 2 to 4, 5 to 20, and 21 again as 1; a part of a year as "года".
  assert.deepEqual(said("ru", [2, 4, 5, 20, 21, 28, 35, 70, 120, 150, 365, 548, 730, 1825, 7665]), [
    "снова через 2 дня", "снова через 4 дня", "снова через 5 дней", "снова через 20 дней", "снова через 3 недели", "снова через 4 недели", "снова через 5 недель",
    "снова через 2 месяца", "снова через 4 месяца", "снова через 5 месяцев", "снова через год", "снова через 1,5 года", "снова через 2 года", "снова через 5 лет",
    "снова через 21 год"]);
  // French and Brazilian Portuguese keep the singular under 2; the decimal comma where the language uses one.
  assert.deepEqual(said("fr", [365, 548, 730]), ["vous le reverrez dans 1 an", "vous le reverrez dans 1,5 an", "vous le reverrez dans 2 ans"]);
  assert.deepEqual(said("pt", [548, 730]), ["você a verá em 1,5 ano", "você a verá em 2 anos"]);
  assert.deepEqual(said("de", [2, 548]), ["wieder: in 2 Tagen", "wieder: in 1,5 Jahren"]);
  assert.deepEqual(said("es", [1, 2, 548]), ["la verás mañana", "la verás en 2 días", "la verás en 1,5 años"]);
});

test("countForm picks a form by the language's own count rules, and falls back to the last one", () => {
  const ar = "two: A | few: B {0} | C {0}";
  assert.deepEqual([2, 3, 10, 11, 99, 100, 1.5].map((n) => countForm(ar, n, "ar")), ["A", "B {0}", "B {0}", "C {0}", "C {0}", "C {0}", "C {0}"]);
  const ru = "one: год | few: года | many: лет | года*";
  assert.deepEqual([1, 2, 4, 5, 20, 21, 22, 25, 1.5].map((n) => countForm(ru, n, "ru")), ["год", "года", "года", "лет", "лет", "год", "года", "лет", "года*"]);
  // A sentence with one form is itself, whatever it starts with ("wieder: …" is not a form's name).
  assert.equal(countForm("wieder: in {0} Tagen", 5, "de"), "wieder: in {0} Tagen");
  assert.equal(countForm("one: x", 5, "en"), "one: x");
  // A language with no form of that name, or a language the browser has no rules for: the last form.
  assert.equal(countForm("two: A | few: B | C", 7, "ja"), "C");
  assert.equal(countForm("two: A | C", 2, "not a language"), "C");
  assert.equal(countForm("two: A | few: B", 50, "ar"), "B", "every form named: the last one, without its name");
  // Counts are written in the app's own digits, with the language's decimal mark.
  assert.deepEqual([countText(3, "ar"), countText(1.5, "ar"), countText(1.5, "fa"), countText(1.5, "fr"), countText(1.5, "en"), countText(12, "hi")], ["3", "1.5", "1.5", "1,5", "1.5", "12"]);
});

test("the reviewer writes the line in already translated, and no other screen's entry can answer for it", () => {
  const js = read("web/js/pages/review.js");
  assert.match(js, /<small translate="no">\$\{esc\(seeIt\(wait\)\)\} <kbd>2<\/kbd><\/small>/, "one sentence, marked so the page's translator leaves it alone");
  assert.doesNotMatch(js, /see it \$\{/, "no longer pieced together in the page");
  assert.match(js, /<small>comes back in a moment <kbd>1<\/kbd><\/small>/, "the other button's line is a whole sentence already");
  const own = read("web/js/review/seeit.js");
  for (const k of KEYS) assert.ok(own.includes(`t("${k}"`), `asked for with t(): ${k}`);
  // What went wrong: the page's translator answers with the entry that has the most fixed letters, and the farm's
  // "{0} in {1} days" and "{0} tomorrow" have more than "see it {0}{1}" had. They still do, for sentences pieced
  // together elsewhere; this line no longer goes that way.
  setDictionary(dictionary("ar"));
  assert.equal(lookup("comes back in a moment"), "تعود بعد لحظة");
  assert.equal(seeIt(2, "ar"), "ستراها بعد يومين");
  setDictionary(null);
});

// ----- the Vocab page's Review card, when nothing is left for today: "3 cards back in 3 weeks" (cardsBack) -----
const CARD_KEYS = ["1 card back tomorrow", "{0} cards back tomorrow", "1 card back in {0} days", "1 card back in {0} weeks", "1 card back in {0} months", "1 card back in 1 year",
  "1 card back in {0} years", "{0} cards back in {1} days", "{0} cards back in {1} weeks", "{0} cards back in {1} months", "{0} cards back in 1 year", "{0} cards back in {1} years"];
const back = (lang, pairs) => { setDictionary(lang === "en" ? null : dictionary(lang)); return pairs.map(([count, days]) => cardsBack(count, days, lang)); };

test("the Review card's line reads in English as it always did, for any number of cards and any wait", () => {
  setDictionary(null);
  for (const count of [1, 2, 3, 11, 240]) {
    for (let d = 1; d <= 4000; d++) {
      const was = d === 1 ? (count === 1 ? "1 card back tomorrow" : `${count} cards back tomorrow`) : count === 1 ? `1 card back in ${waitText(d)}` : `${count} cards back in ${waitText(d)}`;
      assert.equal(cardsBack(count, d, "en"), was, `${count} cards, ${d} days`);
    }
  }
});

test("in every language the Review card's line is a whole sentence, each count in its place", () => {
  const strings = new Set(JSON.parse(read("tools/i18n/strings.json")).map((s) => s.k));
  for (const k of CARD_KEYS) assert.ok(strings.has(k), `the app asks for "${k}"`);
  assert.ok(!strings.has("{0} cards back in {1}") && !strings.has("1 card back in {0}"), "the sentences with a wait put into them are gone");
  // 7 and 12 are numbers no wait in the list is, so each must show exactly once: the cards.
  const pairs = [1, 7, 12].flatMap((count) => DAYS.slice(1).map((days) => [count, days]));
  for (const lang of UI_LANGUAGE_CODES.filter((c) => c !== "en")) {
    const d = dictionary(lang);
    for (const k of CARD_KEYS) assert.ok(d[k], `${lang} has "${k}"`);
    const lines = back(lang, pairs);
    lines.forEach((line, i) => {
      const [count] = pairs[i];
      assert.doesNotMatch(line, /\{\d|\||\[|\]|(^|\s)(zero|one|two|few|many|other):/, `${lang}: no hole, bracket or form name left in "${line}"`);
      assert.doesNotMatch(line, /\b(cards? back|days|weeks|months|years?|tomorrow)\b/i, `${lang}: no English left in "${line}"`);
      if (count > 1) assert.equal(line.split(String(count)).length - 1 >= 1, true, `${lang}: says how many cards in "${line}"`);
    });
    assert.equal(new Set(lines).size, lines.length, `${lang}: every case reads differently`);
  }
});

test("both counted words take the form their own number asks for (Arabic, Russian)", () => {
  // Arabic: the cards (بطاقتان for 2 with a dual verb, 3 بطاقات, 11 بطاقة) and the wait (يومين, 3 أيام, 11 يومًا), each by its own number.
  assert.deepEqual(back("ar", [[1, 1], [2, 1], [3, 1], [11, 1], [1, 2], [1, 5], [1, 12], [2, 2], [3, 2], [3, 5], [11, 12], [2, 21], [5, 70], [240, 365], [4, 730], [12, 548]]), [
    "بطاقة واحدة تعود غدًا", "بطاقتان تعودان غدًا", "3 بطاقات تعود غدًا", "11 بطاقة تعود غدًا",
    "بطاقة واحدة تعود بعد يومين", "بطاقة واحدة تعود بعد 5 أيام", "بطاقة واحدة تعود بعد 12 يومًا",
    "بطاقتان تعودان بعد يومين", "3 بطاقات تعود بعد يومين", "3 بطاقات تعود بعد 5 أيام", "11 بطاقة تعود بعد 12 يومًا",
    "بطاقتان تعودان بعد 3 أسابيع", "5 بطاقات تعود بعد شهرين", "240 بطاقة تعود بعد سنة", "4 بطاقات تعود بعد سنتين", "12 بطاقة تعود بعد 1.5 سنة"]);
  // Russian: 1 and 21 карточка вернётся, 2 to 4 карточки вернутся, 5 and up карточек вернутся; the wait by its own number.
  assert.deepEqual(back("ru", [[1, 1], [2, 1], [5, 1], [21, 1], [1, 2], [1, 5], [3, 2], [3, 5], [5, 3], [21, 21], [22, 35], [7, 70], [7, 150], [2, 365], [5, 548], [3, 1825]]), [
    "1 карточка вернётся завтра", "2 карточки вернутся завтра", "5 карточек вернутся завтра", "21 карточка вернётся завтра",
    "1 карточка вернётся через 2 дня", "1 карточка вернётся через 5 дней", "3 карточки вернутся через 2 дня", "3 карточки вернутся через 5 дней",
    "5 карточек вернутся через 3 дня", "21 карточка вернётся через 3 недели", "22 карточки вернутся через 5 недель", "7 карточек вернутся через 2 месяца",
    "7 карточек вернутся через 5 месяцев", "2 карточки вернутся через год", "5 карточек вернутся через 1,5 года", "3 карточки вернутся через 5 лет"]);
  // The others: the verb with one card and with several, the wait in its place, the decimal mark.
  assert.deepEqual(back("es", [[1, 5], [3, 21], [3, 548]]), ["1 tarjeta vuelve en 5 días", "3 tarjetas vuelven en 3 semanas", "3 tarjetas vuelven en 1,5 años"]);
  assert.deepEqual(back("fr", [[1, 548], [4, 730]]), ["1 carte revient dans 1,5 an", "4 cartes reviennent dans 2 ans"]);
  assert.deepEqual(back("de", [[1, 5], [3, 70]]), ["1 Karte kommt in 5 Tagen wieder", "3 Karten kommen in 2 Monaten wieder"]);
  assert.deepEqual(back("ja", [[1, 5], [3, 21]]), ["5日後に 1 枚のカードが戻ります", "3週間後に 3 枚のカードが戻ります"]);
  setDictionary(null);
});

test("fillCounts fills each bracket by its own count, and the Vocab page writes the line in already translated", () => {
  const ru = "[0: one: {0} карта | few: {0} карты | {0} карт] через [1: one: {1} день | few: {1} дня | {1} дней]";
  assert.deepEqual([[1, 1], [2, 5], [5, 2], [21, 22]].map((c) => fillCounts(ru, c, "ru")), ["1 карта через 1 день", "2 карты через 5 дней", "5 карт через 2 дня", "21 карта через 22 дня"]);
  assert.equal(fillCounts("[0: two: A | few: B {0} | C {0}] x {1}", [2, 1.5], "ar"), "A x 1.5", "a form may leave its number out");
  assert.equal(fillCounts("{0} plain {1}", [3, 4], "en"), "3 plain 4");
  assert.equal(fillCounts("{0} and {1}", [3], "en"), "3 and {1}", "a hole with no count is left for whoever has it");
  const js = read("web/js/pages/vocab.js");
  assert.match(js, /: cardsBack\(next\.count, next\.days\) \}\);/);
  assert.match(js, /if \(!noneLeft && next\) banner\.querySelector\("\.rb-run"\)\.setAttribute\("translate", "no"\);/, "the page's own translator leaves it alone");
  assert.ok(!js.includes("cards back in ${") && !js.includes("card back in ${") && !js.includes("cards back tomorrow`"), "no longer worded in the page");
  const own = read("web/js/review/seeit.js");
  for (const k of CARD_KEYS) assert.ok(own.includes(`t("${k}"`), `asked for with t(): ${k}`);
});
