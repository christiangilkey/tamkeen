// When a reading check (a "reverse card": review/readcheck.js) comes, and which word it asks. Three prototypes, each
// with its own switch (the owner, 2026-12-22: "Yes build"); with all three off everything is as readcheck.js says.
//
// reading_gap: misses decide the gap. After a missed one the next comes sooner; after EASY_RUN right in a row it comes
//   later, until the next miss. The cards since the last one are counted across sessions, or somebody who does fewer
//   cards a day than the longer gap would never meet another one.
// reading_short: one in a session too short to reach the gap, about halfway through, at most one such a day. Without it
//   somebody doing 10 cards a day never sees one. While they are all right (reading_gap's later), every second day.
// reading_schedule: reading as a second skill with a memory record of its own ("it should be its own scheduler tracking
//   that almost as a second skill"). The same memory model as the cards' (fsrs.js), fed ONLY by reading-check answers:
//   an answer here never reaches the card's record (the review log), and a card's answer never reaches this one. It
//   says WHICH word fills a check, the most overdue for reading first; never HOW MANY checks there are.
//
// The record is the list of answers, [t, rating, day] as the review log's, on the word's own entry in the reading store
// (readcheck.js `r`): a state is worked out by replaying it. The gap's own numbers are kept apart (PACE_KEY), as they are
// written after every card. Both on this device, like the rest of the reading checks.
// Pure apart from that; tested in tests/js/readsched.test.mjs, simulated by tools/reading_sim.mjs.

import { AGAIN, GOOD, dayNumber, replay } from "./fsrs.js";
import { LEVELS, level } from "./readcheck.js";

export const PACE_KEY = "tamkeenReadingPace";
/** Cards between two checks at each setting: after a miss, as a rule (the setting's own), after EASY_RUN right in a row. */
export const GAPS = { few: { sooner: 8, usual: LEVELS.few, later: 25 }, more: { sooner: 4, usual: LEVELS.more, later: 10 } };
export const EASY_RUN = 5;   // right this many times in a row: the checks come later
export const SHORT_MIN = 5;  // a session shorter than this gets no check of its own (it would be one card in three)

/** The learner's calendar day now, as the review log counts days. */
export const readingDay = () => dayNumber();

// ---------- how often ----------
/** {run: right in a row, or minus missed in a row; since: cards since the last check; short: the day of the last check
 * given to a short session} from what was kept, anything malformed as new. */
export function readPace(raw) {
  let p = null;
  try { p = typeof raw === "string" ? JSON.parse(raw) : raw; } catch { p = null; }
  const num = (x) => (p && Number.isFinite(p[x]) ? Math.trunc(p[x]) : 0);
  return { run: num("run"), since: Math.max(0, num("since")), short: num("short") };
}

/** Cards between two checks now, at setting `raw`; 0 when they are off. */
export function gapNow(raw, run) {
  const g = GAPS[level(raw)];
  if (!g) return 0;
  return run < 0 ? g.sooner : run >= EASY_RUN ? g.later : g.usual;
}

/** A check answered: the run of right (or missed) ones. */
export const runAfter = (run, right) => (right ? Math.max(0, run) + 1 : Math.min(0, run) - 1);

/**
 * Should a check come now? "gap" (the usual one), "short" (the one of a short session) or "". `since`: cards answered
 * since the last check; `answered`, `left`: cards answered and still to come this session; `shown`: a check has come
 * this session; `pace`: readPace; `today`; `gaps`, `short`: the switches reading_gap and reading_short.
 */
export function slotNow({ raw, since, answered = since, left = 0, shown = false, pace = readPace(null), today = 0, gaps = false, short = false }) {
  const run = gaps ? pace.run : 0;
  const gap = gapNow(raw, run);
  if (!gap) return "";
  if (since >= gap) return "gap";
  if (!short || shown || answered + left < SHORT_MIN || answered < left) return "";
  if (since + left > gap) return "";  // (the usual one still comes in this session)
  return today - pace.short >= (run >= EASY_RUN ? 2 : 1) ? "short" : "";
}

export function loadPace() {
  try { return readPace(localStorage.getItem(PACE_KEY)); } catch { return readPace(null); }
}
export function savePace(pace) {
  try { localStorage.setItem(PACE_KEY, JSON.stringify(pace)); } catch { /* storage unavailable */ }
}

// ---------- the reading record ----------
/** A word's reading state (fsrs.js `answer`) from its entry in the reading store; null for one never checked since the
 * record began. */
export const readingState = (rec) => (rec && rec.r ? replay(rec.r) : null);

/** A reading check of `uid` answered: into its reading record, and nowhere else (after readcheck.js noteAnswer, which
 * makes the word's entry). */
export function noteReading(store, uid, right, now = Date.now(), day = dayNumber(new Date(now))) {
  const rec = store.words[String(uid)];
  if (rec) (rec.r = rec.r || []).push([now, right ? GOOD : AGAIN, day]);
  return store;
}

/** For readcheck.js `candidates`: what the reading record says of a word on `day`, {due, at: the day it was due}, or null
 * for a word that has none. */
export const readingPlan = (day) => (rec) => {
  const c = readingState(rec);
  return c ? { due: c.due <= day, at: c.due } : null;
};
