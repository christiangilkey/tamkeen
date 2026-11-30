// Two lines that say when cards come back, each as one whole sentence in the reader's language:
//   - under "Remembered" on the back of a card: "see it in 3 days" (seeIt);
//   - on the Vocab page's Review card when everything is done: "3 cards back in 3 weeks" (cardsBack).
//
// Both used to be pieced together in the page ("see it " + "in " + "3 weeks") and translated piece by piece. Under
// "Remembered", a piece stayed in English in every one of the 16 languages: "see it بعد 2 أيام", "la verás in 3
// semanas". Either another screen's more general entry answered first (the farm's "{0} in {1} days" and "{0}
// tomorrow" have more fixed letters than the reviewer's "see it {0}{1}", and i18n.js tries the most specific entry
// first), or no entry held the "in" at all (weeks, months, years). The Review card's line came out whole, but with
// one form of each counted word for every number. Each case is now a sentence of its own, asked for by its own key
// with t(), so nothing else can answer for it, and written into the page already translated (translate="no").
//
// Counted words change with the number in some languages: Arabic has يومين (2), 3 أيام, 11 يومًا; Russian 2 дня,
// 5 дней; French 1,5 an, 2 ans. A translation of one of these sentences may therefore give several forms:
//   - a sentence with one count: its forms separated by " | ", each but the last starting with the form's name:
//         two: ستراها بعد يومين | few: ستراها بعد {0} أيام | ستراها بعد {0} يومًا
//   - a sentence with two counts: the forms of a part of it in square brackets, after the number of the count
//     ({0} or {1}) they follow:
//         {0} [0: one: карточка вернётся | few: карточки вернутся | карточек вернутся] через {1} [1: one: день | few: дня | дней]
// The names are the language's count forms as Intl.PluralRules gives them (zero, one, two, few, many, other); the
// last form, with no name, is for every other count. A language whose words don't change gives one plain sentence.
// These translations are only ever read here: left to the page's own translator, the forms would show as they are.
import { t, uiLanguage } from "../i18n.js";

const FORM = /^(zero|one|two|few|many|other):\s*/;
const GROUP = /\[(\d+): ([^\]]*)\]/g;

/** The form of `text` for the count `n` in the language `lang` (see above). A text with one form is itself. */
export function countForm(text, n, lang) {
  const forms = String(text).split(" | ");
  if (forms.length < 2) return forms[0];
  let want = "other";
  try { want = new Intl.PluralRules(lang).select(n); } catch { /* a language the browser has no rules for: the last form */ }
  let rest = null;
  for (const f of forms) {
    const named = FORM.exec(f);
    if (!named) rest = f;
    else if (named[1] === want) return f.slice(named[0].length);
  }
  return rest ?? forms[forms.length - 1].replace(FORM, "");
}

/** A count as the reader's language writes it, in the digits the app uses everywhere: 1.5 is "1,5" in French. */
export function countText(n, lang) {
  if (Number.isInteger(n)) return String(n);
  try { return n.toLocaleString(`${lang}-u-nu-latn`, { maximumFractionDigits: 1, useGrouping: false }); } catch { return String(n); }
}

/** A sentence with its counts filled in: each "[n: forms]" becomes its form for `counts[n]`, each {n} that count. */
export function fillCounts(text, counts, lang) {
  return String(text).replace(GROUP, (all, i, forms) => countForm(forms, counts[Number(i)], lang))
    .replace(/\{(\d+)\}/g, (all, i) => (counts[Number(i)] == null ? all : countText(counts[Number(i)], lang)));
}

/** A wait in days as it is told: {unit, n}. The same steps as deck.js waitText: days up to 20, then weeks, months
 * from 70 days, years from 365 (to one decimal). */
function waitOf(days) {
  if (days < 21) return { unit: "day", n: days };
  if (days < 70) return { unit: "week", n: Math.round(days / 7) };
  if (days < 365) return { unit: "month", n: Math.round(days / 30.4) };
  return { unit: "year", n: Math.round(days / 36.5) / 10 };
}

/**
 * "see it in 3 days": what "Remembered" will do with a card whose next review is `days` away, in the reader's
 * language (`lang`: the app's own unless given).
 */
export function seeIt(days, lang = uiLanguage()) {
  if (days <= 0) return t("see it today");
  if (days === 1) return t("see it tomorrow");
  // ("{0}" for the count stays in the sentence until its form for that count has been picked)
  const { unit, n } = waitOf(days);
  if (unit === "year" && n === 1) return t("see it in 1 year");
  const line = unit === "day" ? t("see it in {0} days", "{0}") : unit === "week" ? t("see it in {0} weeks", "{0}")
    : unit === "month" ? t("see it in {0} months", "{0}") : t("see it in {0} years", "{0}");
  return countForm(line, n, lang).replace("{0}", countText(n, lang));
}

/**
 * "3 cards back in 3 weeks": the Vocab page's Review card when nothing is left for today, `count` cards coming
 * back `days` from now, in the reader's language. The cards and the wait are both counted, so a translation may
 * give forms for each (the square brackets above).
 */
export function cardsBack(count, days, lang = uiLanguage()) {
  const one = count === 1;
  if (days <= 1) return one ? t("1 card back tomorrow") : fillCounts(t("{0} cards back tomorrow", "{0}"), [count], lang);
  const { unit, n } = waitOf(days);
  if (one) {
    if (unit === "year" && n === 1) return t("1 card back in 1 year");
    const line = unit === "day" ? t("1 card back in {0} days", "{0}") : unit === "week" ? t("1 card back in {0} weeks", "{0}")
      : unit === "month" ? t("1 card back in {0} months", "{0}") : t("1 card back in {0} years", "{0}");
    return fillCounts(line, [n], lang);
  }
  if (unit === "year" && n === 1) return fillCounts(t("{0} cards back in 1 year", "{0}"), [count], lang);
  const line = unit === "day" ? t("{0} cards back in {1} days", "{0}", "{1}") : unit === "week" ? t("{0} cards back in {1} weeks", "{0}", "{1}")
    : unit === "month" ? t("{0} cards back in {1} months", "{0}", "{1}") : t("{0} cards back in {1} years", "{0}", "{1}");
  return fillCounts(line, [count, n], lang);
}
