// Words in your cards, faded by how well they are known (prototype `card_shade`; the owner, 2026-12-07: "Add a
// gradient for words you kindve gets more white the more you've reviewed it"; his pick A of the decision picture
// card-shade-decision.png). Wherever words can be tapped (the player and its captions, the reader, books, reels, My
// files), a word that is one of your cards is drawn in the new-word purple fading toward plain text in five steps,
// with a thin underline that stays (fainter as it fades), so a card word never looks like any other word.
//
// The step comes from the card's memory (review/fsrs.js): its stability, the days its memory lasts. About one step per
// good review; a missed one sends it back to the start until it is remembered again. Painted by lexicon/seen.js
// (`data-cs` on each word), coloured in web/css/app.css (`.w[data-cs]`).
//
// Pure (no screen, no storage): shared with the phone, tested in tests/js/cardshade.test.mjs.

/** The number of steps: 0 = a new card (full purple) ... 4 = almost plain text. */
export const SHADE_STEPS = 5;

/** The stability (days) where each step above 1 starts: under 5 days step 1, 5 to 25 step 2, 25 to 90 step 3, from 90
 *  days (about three months) step 4. Set against FSRS's answers on time: one "Remembered" gives about 2.3 days, a
 *  second about 11, a third about 46, a fourth about 160, so each good review is one step (tests/js/cardshade.test.mjs). */
export const SHADE_DAYS = [5, 25, 90];

/**
 * A card's step, 0..4, from its state (review/deck.js `states`, see fsrs.js `answer`): 0 for a card never answered,
 * one still to be remembered after "Not remembered", or no state at all; then by its stability `s`.
 */
export function shadeStep(state) {
  if (!state || !state.known || state.learning) return 0;
  const s = Number(state.s);
  if (!(s > 0)) return 0;
  let step = 1;
  for (const days of SHADE_DAYS) if (s >= days) step++;
  return step;
}

/**
 * Every card word's step in language `lang`: a Map of lexeme key -> step. `cards` are the saved words (/api/vocab);
 * `keyOf(text)` gives a word's lexeme key as the texts on screen are keyed (lexicon/words.js lexemeOf), `stateOf(card)`
 * its review state, `langOf(card)` its language. Deleted cards, other languages and cards of more than one word (a
 * phrase would colour common words on their own) are left out. Two cards of one word: the less known one's step.
 */
export function cardShades(cards, { lang, keyOf, stateOf, langOf = (c) => c.language }) {
  const out = new Map();
  for (const c of cards || []) {
    if (!c || c.deleted) continue;
    const text = String(c.text || "").replace(/[⟦⟧]/g, "").trim();
    if (!text || /\s/.test(text)) continue;
    if (langOf(c) !== lang) continue;
    const key = keyOf(text);
    if (!key) continue;
    const step = shadeStep(stateOf(c));
    if (!out.has(key) || step < out.get(key)) out.set(key, step);
  }
  return out;
}
