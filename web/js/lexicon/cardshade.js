// Words in your cards, faded by how often they have been remembered (prototype `card_shade`; the owner, 2026-12-07:
// "Add a gradient for words you kindve gets more white the more you've reviewed it"; his pick B of the decision picture
// card-shade-decision.png; then on the steps: "I think it should be up to reviewed 5 times and they should look
// visually distinct enough but still a fade"). Wherever words can be tapped (the player and its captions, the reader,
// books, reels, My files), a word that is one of your cards is drawn in the brand teal (the owner: "saved words should
// actually be our brands teal and then fade, in order to separate them from known and unknown words": unknown words
// stay the new-word purple, known ones plain text) fading toward plain text in six clearly different steps: a new card,
// then remembered 1, 2, 3, 4, and 5 or more times. No underline (only on a file's real page, where the print shows, a
// fading underline is the mark).
//
// The step is the count of reviews remembered since the card was last missed, one a day at most (pressing it again
// the same day doesn't count twice), from the review log (review/fsrs.js `answers`). A miss sends it back to full teal
// until it is remembered again. Painted by lexicon/seen.js (`data-cs` on each word), coloured in web/css/app.css
// (`.w[data-cs]`).
//
// Pure (no screen, no storage): shared with the phone, tested in tests/js/cardshade.test.mjs.

import { AGAIN, answers } from "../review/fsrs.js";

/** The number of steps: 0 = a new card (full teal) ... 5 = remembered 5 times or more (almost plain text). */
export const SHADE_STEPS = 6;

/** Reviews remembered since the last miss, one a day at most, from a card's review log entries ([t, rating, day, ms]). */
export function rememberedRun(entries) {
  let n = 0, lastDay = null;
  for (const [, rating, day] of answers(entries)) {
    if (rating === AGAIN) { n = 0; lastDay = null; continue; }
    if (day !== lastDay) { n++; lastDay = day; }
  }
  return n;
}

/** A card's step, 0..5, from its review log entries (none: a new card, step 0). */
export function shadeStep(entries) {
  return Math.min(SHADE_STEPS - 1, rememberedRun(entries));
}

/**
 * Every card word's step in language `lang`: a Map of lexeme key -> step. `cards` are the saved words (/api/vocab);
 * `keyOf(text)` gives a word's lexeme key as the texts on screen are keyed (lexicon/words.js lexemeOf), `logOf(card)`
 * its review log entries, `langOf(card)` its language. Deleted cards, other languages and cards of more than one word
 * (a phrase would colour common words on their own) are left out. Two cards of one word: the less known one's step.
 */
export function cardShades(cards, { lang, keyOf, logOf, langOf = (c) => c.language }) {
  const out = new Map();
  for (const c of cards || []) {
    if (!c || c.deleted) continue;
    const text = String(c.text || "").replace(/[⟦⟧]/g, "").trim();
    if (!text || /\s/.test(text)) continue;
    if (langOf(c) !== lang) continue;
    const key = keyOf(text);
    if (!key) continue;
    const step = shadeStep(logOf(c));
    if (!out.has(key) || step < out.get(key)) out.set(key, step);
  }
  return out;
}
