// Run with: node --test tests/js/
// The line under "Remembered" on a card's back (web/js/review/seeit.js): "see it in 3 days" as one whole sentence
// in every language. It was pieced together and translated piece by piece, and one piece stayed in English in all
// 16 other languages: "see it بعد 2 أيام" (the owner's Arabic screen, 2026-11-30), "la verás in 3 semanas".
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { UI_LANGUAGE_CODES, lookup, setDictionary } from "../../web/js/i18n.js";
import { waitText } from "../../web/js/review/deck.js";
import { countForm, countText, seeIt } from "../../web/js/review/seeit.js";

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
