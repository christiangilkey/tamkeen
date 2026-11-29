// For tests that touch the day's big payout, which one streak (prototype "one_streak", 2026-11-29) changed: before
// it, the game's daily minutes goal paid the day; with it, finishing the day's flashcards does (rules.js flameDay).
// These let one test run the same whether one streak is released or not. One streak's own rules:
// tests/js/onestreak.test.mjs.
import { PROTOTYPES, feature } from "../../../web/js/prototype.js";
import { earn, flameDay } from "../../../web/js/game/rules.js";

/** Is one streak on (released, or prototype mode)? */
export const oneStreak = () => feature("one_streak");

/** A day kept, as the live rule has it: ten minutes of study (the old daily goal at its smallest), and with one
 *  streak the day's flashcards finished too. Returns the day's payout. `days`: the flashcard streak that day reaches. */
export function keepDay(s, now, { days = 1, mode = "listen" } = {}) {
  let done = null, stage = null;
  for (let i = 0; i < 120; i++) {
    const r = earn(s, { type: "study", seconds: 5, mode }, { now });
    if (r && r.stage) stage = r.stage;
    if (r && r.goalDone) done = r;
  }
  if (oneStreak()) done = flameDay(s, { days, met: true }, now);
  return done && { ...done, stage: done.stage || stage };
}

/** A test of the old daily minutes goal, run with one streak switched off so it keeps testing that rule after one
 *  streak is released. */
export const oldGoal = (fn) => async (...a) => {
  const f = PROTOTYPES.one_streak, was = f.released;
  f.released = false;
  try { return await fn(...a); } finally { f.released = was; }
};
