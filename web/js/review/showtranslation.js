// "Show translation" on the back of a review card (prototype show_translation). The owner, 2026-12-23, with a card
// whose word was saved from a video and had no sentence translation: "underneath the sentences in the back of the
// cards, there should be a show translation button, a blue one, above add picture, which you can click and show the
// English translation of the full sentence."
//
// What it does (pages/review.js draws it between the sentence and "Add picture"):
//   - A card with a sentence shows the button under it. A tap puts the sentence's translation, in the learner's own
//     language, where the back has always shown it (.rv-ans-trans: tapped to edit, a word held to light it up, a long
//     one cut to the part round the word), and the button goes.
//   - A translation the card already has is hidden until the tap (HIDE_KEPT), so the sentence is read first (the
//     owner's pick, 2026-12-23: "Yes hide until you tap the button"). It hides again on the next card, and when the
//     same card comes back: every back makes a new button, and nothing about "shown" is kept anywhere.
//   - Left alone, on purpose: the front of the card (its question is the meaning and the translated sentence,
//     review/deck.js prompt), the reading-check card (its translation is the answer: review/readcheckview.js), the
//     Vocab page's card and its editor, course word lists. Only the back of a normal review card changes.
//   - A card with none asks the learner's own AI for one (sentencetranslate.js: the Vocab card's "Generate" asks the
//     same way), says "Translating…" meanwhile, shows it and saves it on the word, so the next time needs no asking.
//   - When nothing can translate (no AI key, AI switched off, no internet, the AI refusing), a short line under the
//     button says so, with the way to put it right. It is never silent.
// With the switch off the back is exactly as before: a translation the card has shows at once, and there is no button.
// The part without a screen is tested in tests/js/showtranslation.test.mjs. Shared by every version (the phone and
// the web app take the whole review folder).

import { feature } from "../prototype.js";
import { stripMarks } from "../cardtext.js";
import { causeOf, fixFor } from "../fixes.js";
import { sentenceOf, translateCardSentence } from "./sentencetranslate.js";

export const showTranslationOn = () => feature("show_translation");

/** A translation the card already has waits for the tap too (true), or shows at once as it always did, the button then
 * only on cards with none (false). The owner picked hidden (decision 1 A, 2026-12-23: "Yes hide until you tap the
 * button"); the other way stays possible here, and is tested. */
export const HIDE_KEPT = true;

/** The key that presses the button on a computer (the reviewer's other keys: pages/review.js onKey). */
export const TRANSLATION_KEY = "t";

const kept = (v) => stripMarks(String((v && v.translation) || "")).trim();

/**
 * What the back shows under card `v`'s sentence: "shown" (its translation), "ask" (the button) or "none" (nothing: a
 * card with no sentence has nothing to translate). `shown`: the button was pressed for this card while it is on the
 * table. With the switch off (`on` false) it is as it always was: the translation when there is one.
 */
export function translationPlace(v, { on = showTranslationOn(), shown = false, hideKept = HIDE_KEPT } = {}) {
  const has = !!kept(v);
  if (!on || !sentenceOf(v)) return has ? "shown" : "none";
  if (!has) return "ask";
  return shown || !hideKept ? "shown" : "ask";
}

/** No internet, said before anything is asked. */
export const OFFLINE_LINE = "You're offline: a translation needs the internet.";
/** The AI failed without saying why. */
export const FAILED_LINE = "The translation didn't arrive. Tap to try again.";
// The causes the learner puts right in Settings: the line is the app's own words for them (fixes.js), with its link.
const FIXABLE = ["aikey", "aioff", "aikeyrefused", "aimodel"];

/**
 * The short line under the button when no translation could be had: {kind, text, button, href}. `kind`: a cause the
 * learner can put right in Settings (fixes.js: "aikey" no AI key, "aioff" AI switched off, "aikeyrefused",
 * "aimodel"; `button` and `href` are the way there), "offline", or "failed" (the AI's own message as it is).
 */
export function translationProblem(e, { online = true } = {}) {
  const cause = causeOf(e);
  if (FIXABLE.includes(cause)) {
    const fix = fixFor(cause, {});
    return { kind: cause, text: fix.text, button: fix.button, href: fix.href };
  }
  if (!online) return { kind: "offline", text: OFFLINE_LINE, button: "", href: "" };
  const said = String((e && e.message) || "").trim();
  return { kind: "failed", text: said || FAILED_LINE, button: "", href: "" };
}

/**
 * The button itself, in `host` (an empty element between the sentence and the picture), for card `v`.
 *   t, esc, icon   the app's own (i18n.js, app.js, icons.js)
 *   ask            define-service.js askAi; `study`, `speaks`: the language of the sentence and the learner's, by name
 *   online()       is there a connection at all
 *   save(change)   keep {translation} on the word, as an edit on the card is kept
 *   onChange()     the place changed (shown, or the button's line came or went): draw the translation, fit the card
 *   go(href)       leave for the page that puts the problem right (Settings)
 *   alive()        is this card still on the table (an answer may come back after it has gone: still saved)
 * Returns { paint(), press(), place(), waiting(), button() }. Nothing is drawn while the place isn't "ask".
 */
export function translationButton(host, v, { t, esc, icon, ask, study, speaks, online = () => true, save, onChange = () => {},
  go = () => {}, alive = () => true, hideKept = HIDE_KEPT }) {
  let shown = false, waiting = false, problem = null;
  const place = () => translationPlace(v, { on: true, shown, hideKept });

  function paint() {
    if (place() !== "ask") { host.hidden = true; host.innerHTML = ""; return; }
    host.hidden = false;
    const label = waiting ? "Translating…" : "Show translation";
    const link = problem && problem.href ? ` <a class="rv-trans-go" href="${esc(problem.href)}">${esc(t(problem.button))}</a>` : "";
    host.innerHTML = `<button type="button" class="rv-trans-btn"${waiting ? ' disabled aria-busy="true"' : ""} title="${esc(t("Show the sentence's translation (T)"))}">`
      + `${icon("dualsubs", 16)}<span>${esc(t(label))}</span></button>`
      + (problem ? `<p class="rv-trans-note" role="status">${esc(t(problem.text))}${link}</p>` : "");
    const btn = host.querySelector(".rv-trans-btn");
    if (btn) btn.onclick = (e) => { if (e && e.stopPropagation) e.stopPropagation(); press(); };
    const way = host.querySelector(".rv-trans-go");
    if (way) way.onclick = (e) => { if (e && e.preventDefault) e.preventDefault(); go(problem.href); };
  }

  async function press() {
    if (waiting || place() !== "ask") return;
    if (kept(v)) { shown = true; problem = null; paint(); onChange(); return; }  // the card has one: no asking
    if (!online()) { problem = translationProblem(null, { online: false }); paint(); onChange(); return; }
    waiting = true;
    problem = null;
    paint();
    onChange();
    const asked = sentenceOf(v);
    try {
      const translation = await translateCardSentence(v, { ask, study, speaks });
      // (the sentence changed while the AI wrote, by the Sentence tool: that answer is for the old one, and is dropped)
      if (sentenceOf(v) === asked && !kept(v)) {
        save({ translation });  // (also for a card that has gone meanwhile: it was paid for, and the next time needs none)
        shown = true;
      }
    } catch (e) {
      problem = translationProblem(e, { online: online() });
    }
    waiting = false;
    if (!alive()) return;
    paint();
    onChange();
  }

  return { paint, press, place, waiting: () => waiting, button: () => host.querySelector(".rv-trans-btn") };
}
