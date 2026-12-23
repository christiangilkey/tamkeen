// "Review while you play" (prototype "review_play"; the screens are game/reviewplay.js): the spot checks and the
// "memory calls" meter. Rules only, no page code (the tests run it without a browser).
//
// The owner, 2026-11-27: about 1 in 6 cards marked "Remembered" gets a quick check in the game's panel, the word with
// four meanings to pick from ("four meanings only for spot checks"), 8 seconds (3 at first; then, 2026-11-28: "The
// spot checks should give the user more time"; 8 is enough to read four meanings calmly). Right: "Sharp!", and the next
// catch or harvest is luckier. Wrong, or no answer in time: the card is regraded "Not remembered", with no other
// penalty. How often "Remembered" holds up is the memory calls meter; a high one raises the odds of rare fish and golden
// crops. A check comes a couple of cards after its card, not straight away: the card's back, with its meaning, has
// only just been shown.

import { prompt, reviewable, uidOf } from "../review/deck.js";

export const CHECK_EVERY = 6;      // about one "Remembered" card in this many is checked
export const CHECK_AFTER = 2;      // ...this many cards later
export const CHECK_SECONDS = 8;    // the time to pick its meaning (the cards' own clock and streak wait meanwhile)
export const CALLS_KEPT = 40;      // the checks the meter remembers (the latest)
export const CALLS_MIN = 5;        // checks before the meter changes any luck
export const CALLS_FLOOR = 0.6;    // a share of right checks at or under this adds no luck...
export const CALLS_LUCK_MAX = 1.5; // ...and all of them right gives this much on every catch and harvest
export const SHARP_LUCK = 1.5;     // a check passed: the next catch or harvest

/** The meter's record in the saved game: the latest checks, oldest first, "1" right and "0" wrong. */
export function callsOf(state) {
  const r = state && typeof state.calls === "string" ? state.calls.replace(/[^01]/g, "") : "";
  return r.slice(-CALLS_KEPT);
}

/** A check answered: right (`ok`) or not. Kept in the saved game, so it travels with the game to other devices. */
export function noteCall(state, ok) {
  state.calls = (callsOf(state) + (ok ? "1" : "0")).slice(-CALLS_KEPT);
  return state.calls;
}

/** The share of checks answered right (0..1), or null before the first one. */
export function callShare(state) {
  const r = callsOf(state);
  return r.length ? [...r].filter((c) => c === "1").length / r.length : null;
}

/** The meter's luck on every catch and harvest: 1 until CALLS_MIN checks, then up to CALLS_LUCK_MAX with all right. */
export function callsLuck(state) {
  const r = callsOf(state);
  if (r.length < CALLS_MIN) return 1;
  const share = callShare(state);
  const over = Math.max(0, Math.min(1, (share - CALLS_FLOOR) / (1 - CALLS_FLOOR)));
  return Math.round((1 + over * (CALLS_LUCK_MAX - 1)) * 100) / 100;
}

/** Whether this "Remembered" card is one to check (`rand`: 0..1). */
export const wantsCheck = (rand = Math.random) => rand() < 1 / CHECK_EVERY;

const meaningOf = (v) => { const p = prompt(v); return p ? p.meaning.trim() : ""; };
const same = (a, b) => a.toLocaleLowerCase() === b.toLocaleLowerCase();

/**
 * A check on word `v`: {uid, word (its text), options (four meanings, its own among them), answer (that one's index)},
 * the other three from other cards in `words` with a meaning unlike its own. Null when there aren't three of those
 * (a check that couldn't be told apart is no check).
 */
export function checkFor(v, words, rand = Math.random) {
  const own = meaningOf(v);
  if (!own || !v.text) return null;
  const pool = [];
  for (const w of words || []) {
    if (w === v || uidOf(w) === uidOf(v) || !reviewable(w)) continue;
    const m = meaningOf(w);
    if (m && !same(m, own) && !pool.some((x) => same(x, m))) pool.push(m);
  }
  if (pool.length < 3) return null;
  const others = [];
  while (others.length < 3) others.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
  const answer = Math.floor(rand() * 4);
  const options = [...others];
  options.splice(answer, 0, own);
  return { uid: uidOf(v), word: v.text, options, answer };
}

/**
 * The checks waiting (a list of {word, at}): after answer number `n` of the session (counting from 1), the first whose
 * turn has come, taken out of the list; else null.
 */
export function dueCheck(waiting, n) {
  const i = waiting.findIndex((c) => c.at <= n);
  return i < 0 ? null : waiting.splice(i, 1)[0];
}

// ---------- held until the thing is done (Adventure, prototype "adv_progress") ----------
// The owner, 2026-12-23: a spot check must not come up in the middle of a chest's cards (it broke the count and did not
// fill a pip). While real cards are open for a thing in a run, a check that falls due is owed instead: `owed` is a list
// the run's screen keeps for the whole visit to the area, so a check outlives the cards it came from. At most one is
// owed at a time (they never pile up), it is never dropped, and it is asked once the thing is done; walk away early
// and it is still owed at the next thing, so leaving a chest is no way round it.
/** A check on `word` falls due while checks are held: owed, unless one is owed already. Returns whether it was taken. */
export function oweCheck(owed, word) {
  if (!Array.isArray(owed) || owed.length || !word) return false;
  owed.push({ word });
  return true;
}
/** The thing is done: the check owed, to ask now (taken off the list), or null. */
export const owedCheck = (owed) => (Array.isArray(owed) && owed.length ? owed.shift() : null);

// ---------- practice ("Keep playing", prototype "practice_round") ----------
// The owner, 2026-11-28: once the cards are done under a game, "Keep playing" asks words already learned, spot-check
// style (the word and four meanings). It never touches the schedule, the memory calls, the day's goal or the streak; a
// right answer is one game moment, smaller than the cards' (Common or Uncommon at most: PRACTICE_TOP_TIER), a wrong one
// is nothing.

/** The rarest a practice catch or harvest may be: Uncommon (loot.js TIERS[1]). */
export const PRACTICE_TOP_TIER = 1;

/**
 * The next word to practise, from the words already learned (`cards`: deck.js states, a word counts once it has been
 * remembered: `known`): the ones asked fewest times this round first (`asked`: uid -> times); then one just missed
 * (`learning`); then those forgotten before, the latest first; then the lowest stability. Never `last` (a uid) again
 * straight away. Null when there is none to ask.
 */
export function nextPractice(words, cards, asked = new Map(), last = "") {
  const list = (words || []).filter((v) => {
    const c = cards && cards.get(uidOf(v));
    return reviewable(v) && meaningOf(v) && c && c.known && uidOf(v) !== String(last || "");
  });
  if (!list.length) return null;
  const n = (v) => asked.get(uidOf(v)) || 0;
  list.sort((a, b) => {
    const ca = cards.get(uidOf(a)), cb = cards.get(uidOf(b));
    const lapsed = (c) => (c.lapses > 0 ? Number(c.day) || 0 : -1);
    return n(a) - n(b) || (cb.learning ? 1 : 0) - (ca.learning ? 1 : 0) || lapsed(cb) - lapsed(ca) || (Number(ca.s) || 0) - (Number(cb.s) || 0);
  });
  return list[0];
}

/**
 * Keep playing at the pond (the owner, 2026-11-28: "one answer should not do both the cast and the catch"): what an
 * answer does there. The answers take turns: with the line in (`lineOut` false) an answer casts, right or wrong; with it
 * out, a right answer lands the fish and a wrong one (or none in time) loses it, so the line comes back empty and the
 * next answer casts again. "cast" | "land" | "lose".
 */
export function practiceTurn(lineOut, right) {
  if (!lineOut) return "cast";
  return right ? "land" : "lose";
}

/** A clock that runs only while `paused()` is false: returns () => the ms it has run. A spot check's and a Keep playing
 * question's 8 seconds use it, waiting while a box opened from the game covers the play (the seed stand, the barn, the
 * pond's boxes, a choice box) or the app is hidden (the owner, 2026-11-30: "Opening the seed stand should pause the
 * countdown of the game"). `now`: ms (performance.now). Read it often (every 100 ms): a pause starts at the last read. */
export function clockWhile(now, paused) {
  let ms = 0, last = now();
  return () => { const t = now(); if (!paused()) ms += t - last; last = t; return ms; };
}
