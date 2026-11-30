// The line under "Remembered" on the back of a card: "see it in 3 days", as one whole sentence in the reader's
// language.
//
// It used to be pieced together in the page ("see it " + "in " + "3 weeks") and translated piece by piece, and in
// every one of the 16 languages a piece stayed in English: "see it بعد 2 أيام", "la verás in 3 semanas". Either
// another screen's more general entry answered first (the farm's "{0} in {1} days" and "{0} tomorrow" have more
// fixed letters than the reviewer's "see it {0}{1}", and i18n.js tries the most specific entry first), or no entry
// held the "in" at all (weeks, months, years). Each case is now a sentence of its own, asked for by its own key
// with t(), so nothing else can answer for it, and written into the page already translated.
//
// Counted words change with the number in some languages: Arabic has يومين (2), 3 أيام, 11 يومًا; Russian 2 дня,
// 5 дней; French 1,5 an, 2 ans. So the translation of one of these sentences may give several forms, separated by
// " | ", each but the last starting with the form's name and a colon:
//     two: ستراها بعد يومين | few: ستراها بعد {0} أيام | ستراها بعد {0} يومًا
// The names are the language's count forms as Intl.PluralRules gives them (zero, one, two, few, many, other); the
// last one, with no name, is for every other count. A language whose words don't change gives one plain sentence.
import { t, uiLanguage } from "../i18n.js";

const FORM = /^(zero|one|two|few|many|other):\s*/;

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

/**
 * "see it in 3 days": what "Remembered" will do with a card whose next review is `days` away, in the reader's
 * language (`lang`: the app's own unless given). The same steps as deck.js waitText: days up to 20, then weeks,
 * months from 70 days, years from 365 (to one decimal).
 */
export function seeIt(days, lang = uiLanguage()) {
  if (days <= 0) return t("see it today");
  if (days === 1) return t("see it tomorrow");
  // ("{0}" for the count stays in the sentence until its form for that count has been picked)
  let n = days;
  let line;
  if (days < 21) line = t("see it in {0} days", "{0}");
  else if (days < 70) { n = Math.round(days / 7); line = t("see it in {0} weeks", "{0}"); }
  else if (days < 365) { n = Math.round(days / 30.4); line = t("see it in {0} months", "{0}"); }
  else {
    n = Math.round(days / 36.5) / 10;
    if (n === 1) return t("see it in 1 year");
    line = t("see it in {0} years", "{0}");
  }
  return countForm(line, n, lang).replace("{0}", countText(n, lang));
}
