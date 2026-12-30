// New words or the ones you know? What a game suggests when its cards are done (prototype practice_cards; the owner,
// 2026-12-29: "have it recommend whether you should learn new words or review the ones you already know based on your
// current goals"). Pure: the facts come from what the app already keeps (deck.js plan and forecast, goal.js looks,
// longgoalview.js goalToday); there is no other goal here. finishcard.js words it (tests/js/recommend.test.mjs).

/** A batch of new words: this many, never more than MOST however far behind a goal is. */
export const BATCH = 5, MOST = 10;
/** The reviews a day that count as a lot: a quarter over the learner's own usual day, between these two. */
export const LOAD = { least: 60, most: 150, over: 1.25 };
/** "Some words were hard today": at least this many known words missed, and this share of those asked. */
export const HARD = { least: 5, share: 0.3 };

/** The usual number of answers on a day with any, over the 14 days before `today` (`all`: goal.js looks), and today's known words asked and missed. */
export function habits(all, today) {
  const days = new Map();
  let asked = 0, missed = 0;
  for (const l of all) {
    if (l.day === today) { if (l.kind === "review") { asked++; if (!l.yes) missed++; } } else if (l.day < today && l.day >= today - 14) days.set(l.day, (days.get(l.day) || 0) + 1);
  }
  let sum = 0;
  for (const n of days.values()) sum += n;
  return { usual: days.size ? sum / days.size : 0, asked, missed };
}

const limitOf = (usual = 0) => Math.min(LOAD.most, Math.max(LOAD.least, Math.round(usual * LOAD.over)));
/**
 * What to suggest: {pick: "new" | "practice", why, n, count, limit}. `count`: how many new words are ticked to begin with
 * (the player may take any number); `limit`: the reviews a day that are a lot; `why` the reason's kind, with its number `n`.
 *   perDay, started   the new-words-a-day setting, and those started today: today's goal when no long-term one says it
 *   goal              null, or a running long-term "new words" goal: {left: of today's part, days: how many it is behind}
 *   goalOther         a goal of another kind (reviews, minutes) is running and today's part isn't done
 *   tomorrow          reviews due tomorrow
 *   usual, asked, missed   habits()
 *   canPlay           there is a learned word to practise
 */
export const recommendNext = (f = {}) => ({ ...suggest(f), limit: limitOf(f.usual) });
function suggest({ perDay = 0, started = 0, goal = null, goalOther = false, tomorrow = 0, usual = 0, asked = 0, missed = 0, canPlay = true }) {
  const limit = limitOf(usual);
  const room = Math.max(0, limit - tomorrow);          // (a word learned today is asked again tomorrow)
  const batch = (want) => Math.min(BATCH, MOST, Math.max(1, want), room);
  const left = Math.max(0, goal ? goal.left : perDay - started), any = Boolean(goal) || perDay > 0; // (one number: the one the bar shows)
  const practice = (why, n = 0) => ({ pick: "practice", why, n, count: Math.max(1, batch(left || BATCH)) });
  const fresh = (why, n, want) => ({ pick: "new", why, n, count: batch(want) });
  if (!canPlay) return { ...practice("start"), pick: "new" };
  if (room < 1) return practice("heavy", tomorrow);
  if (missed >= HARD.least && missed >= asked * HARD.share) return practice("hard", missed);
  if (left) return goal && goal.days > 0 ? fresh("behind", goal.days, left) : fresh("today", left, left);
  if (goal) return practice("done");
  // (no goal at all: tomorrow decides, today's new words counted in, as they come back)
  if (!any && !goalOther) return tomorrow + started + BATCH <= limit / 2 ? fresh("light", tomorrow, BATCH) : started >= tomorrow ? practice("enough", started) : practice("tomorrow", tomorrow);
  // (no long-term goal: a few more on a light day, once; then what is known)
  if (!goalOther && started < perDay + BATCH && tomorrow + BATCH <= limit / 2) return fresh("light", tomorrow, BATCH);
  return any ? practice("done") : practice("tomorrow", tomorrow);
}
