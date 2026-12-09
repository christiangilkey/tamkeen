// "Practise again" (prototype "practice_again"; the owner approved it on 2026-12-08, after a DLI student wrote that once a
// chapter's cards are done for the day the only way to go over them again was to open each word in the Vocab list one by
// one, and asked for short bursts of restudy several times a day, with no rewards for repeats).
//
// A practice round is the ordinary flashcards (the same card, its audio and its turn) over a set of cards, shuffled. It
// changes nothing in the schedule: no answer goes to the review log, no memory state moves, so every card comes due
// exactly when it would have. It earns nothing: no XP, rolls, glow, coins, study-time pay, day's goal or streak. "Not
// remembered" only brings the card back a few cards later in the same round. Stop at any time.
//
// This part has no screen, so it can be tested on its own (tests/js/practice.test.mjs): which cards a round holds, in
// what order, and which sets the "Practise again" box offers. The reviewer (pages/review.js) runs the round; the box is
// review/practicepick.js. Shared by the desktop app, the phone and the web app.

import { requeue, reviewable, uidOf } from "./deck.js";
import { inPicks } from "./folderpicks.js";

/** A card missed in a practice round comes back after about this many other cards (fewer if fewer are left). */
export const PRACTICE_GAP = 3;

/** `list` in a random order (a copy). `rand` () => [0, 1). */
export function shuffled(list, rand = Math.random) {
  const out = [...(list || [])];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** The cards of a round: those of `words` that can be shown as a card (a meaning to ask), each once, shuffled. */
export function practiceDeck(words, rand = Math.random) {
  const seen = new Set();
  const cards = (words || []).filter((v) => {
    if (!reviewable(v)) return false;
    const uid = uidOf(v);
    if (seen.has(uid)) return false;
    seen.add(uid);
    return true;
  });
  return shuffled(cards, rand);
}

/** What is left of the round after `word` was answered "Not remembered" (`rest`: the cards after it): it comes back
 * PRACTICE_GAP cards on, or last when fewer are left. Nothing else changes. */
export const practiceAgain = (rest, word) => requeue(rest, word, PRACTICE_GAP);

/** Was a word answered on day `day` (its log `entries`: [t, rating, day, ms], rating 0 = taken back)? */
export const answeredOn = (entries, day) => Array.isArray(entries) && entries.some((e) => Array.isArray(e) && e[2] === day && Number(e[1]) > 0);

/** The cards answered today (the review log's `log`, `day` today's day number), in the order they are in `words`. */
export function todaysCards(words, log, day) {
  return (words || []).filter((v) => reviewable(v) && answeredOn((log || {})[uidOf(v)], day));
}

/**
 * The sets "Practise again" offers, in order: [{key, title, words, own}], each with cards to show (`own`: the title is
 * the learner's own folder name, not to be translated).
 *   first    {title, words, own} put first when it has cards: the folder the Vocab page has open, or the game's word
 *            choice under a game
 *   then     each folder (`folders`, in the Vocab page's order) with a card answered today, with ALL its cards; then
 *            the cards in no folder, if one of them was answered today
 *   last     "All of today's cards": every card answered today
 * A set the same as one already offered (the same cards) is left out.
 */
export function practiceChoices({ words = [], log = {}, folders = [], day, first = null, noneName = "Not in a folder", todayName = "All of today's cards" } = {}) {
  const out = [];
  const keys = new Set();
  const sig = (list) => list.map(uidOf).sort().join("\n");
  const add = (key, title, list, own) => {
    const cards = practiceDeck(list, () => 0); // (each once, only those that can be shown; the order doesn't matter here)
    if (!cards.length) return;
    const s = sig(cards);
    if (keys.has(s)) return;
    keys.add(s);
    out.push({ key, title, words: (list || []).filter(reviewable), own });
  };
  if (first && first.words) add("first", first.title || "", first.words, first.own !== false);
  const today = todaysCards(words, log, day);
  if (today.length) {
    for (const f of folders || []) {
      if (!today.some((v) => inPicks(v, f.uid))) continue;
      add(f.uid, f.name, words.filter((v) => inPicks(v, f.uid)), true);
    }
    if (today.some((v) => inPicks(v, "none"))) add("none", noneName, words.filter((v) => inPicks(v, "none")), false);
    add("today", todayName, today, false);
  }
  return out;
}

/** How a round went, for its summary: {answered, cards, firstTry, share} (`share` null before any answer). */
export function roundSummary({ answered = 0, tried = 0, firstTry = 0 } = {}) {
  return { answered, cards: tried, firstTry, share: tried ? firstTry / tried : null };
}
