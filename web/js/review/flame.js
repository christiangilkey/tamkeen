// My flashcard streak (the flame next to my name in the friends list), worked out from this
// device's saved words and answer log by review/streak.js. Shared by every version: the desktop
// answers /vocab and /reviews from its Python server, the phones and the web app from their own
// store (mobile/src/js/backend.js), and the log syncs, so a new device finds the same streak.

import { api } from "../app.js";
import { hasStudyLanguage, studyLanguage } from "../languages.js";
import { dayNumber } from "./fsrs.js";
import { freezeGap, keepDays, keptDays, streak, streakUntil } from "./streak.js";
import { feature } from "../prototype.js";

let last = null;

/** Work it out now: {row: {streak, streak_until} (what friends are sent), result (streak.js `streak`)}. */
export async function myStreak() {
  // pages/review.js holds the "new words a day" setting; loaded here, not at the top, as it is the
  // whole reviewer.
  const [words, log, review] = await Promise.all([
    api("/vocab"), api("/reviews").then((r) => (r && r.reviews) || {}), import("../pages/review.js"),
  ]);
  const lang = hasStudyLanguage() ? studyLanguage() : "";
  const today = dayNumber();
  const list = Array.isArray(words) ? words : [];
  const goal = review.newPerDay();
  const kept = keptDays(lang);
  // One streak (prototype "one_streak"): this is the game's streak too, so the game's streak freezes guard it. Missed
  // days just before today are covered first if there are freezes enough (game.js coverFlame), then passed over.
  const game = feature("one_streak") ? await import("../game/game.js").catch(() => null) : null;
  let frozen = game ? game.frozenDays() : new Set();
  if (game) {
    const gap = freezeGap(list, log, { today, goal, kept, frozen, freezes: game.coverable() });
    if (gap.length && game.coverFlame(gap)) frozen = game.frozenDays();
  }
  const result = streak(list, log, { today, goal, kept, frozen });
  keepDays(lang, result, today);
  last = { row: { streak: result.days, streak_until: streakUntil(result.alive ?? result.through) }, result };
  if (game) {
    game.syncFlame(result); // (the game keeps the days; today's flashcards done pays the day: rules.js flameDay)
    if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("tamkeen:flame", { detail: last })); // (the game's bar)
  }
  return last;
}

/** The last one worked out (null before the first), without waiting. */
export const lastStreak = () => last;
