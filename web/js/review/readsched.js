// When a reading check (a "reverse card": review/readcheck.js) comes, and which word it asks. Two prototypes, each with
// its own switch (the owner, 2026-12-22); with both off everything is as readcheck.js says.
//
// reading_share: the learner chooses what share of their cards are reading checks, 0 to SHARE_MAX percent, instead of
//   Off / A few / More often ("I want students to be able to change what percentage is reverse and what percentage is
//   forward"). The share is the one thing that decides HOW MANY come. They are extra cards, on top of the session's own,
//   so no card that is due waits for one. Each card answered earns its part of a check, and a whole one earned is shown
//   before the next card: evenly spread, and carried on into the next session, so short sessions get theirs too. It is
//   the most there can be: with too few words ready fewer come, and those missed out on are not caught up later.
//   (It took the place of reading_gap and reading_short, which were never released.)
// reading_schedule: reading as a second skill with a memory record of its own ("it should be its own scheduler tracking
//   that almost as a second skill"). The same memory model as the cards' (fsrs.js), fed ONLY by reading-check answers:
//   an answer here never reaches the card's record (the review log), and a card's answer never reaches this one. It
//   says WHICH word fills a check, the most overdue for reading first; never how many checks there are.
//
// The record is the list of answers, [t, rating, day] as the review log's, on the word's own entry in the reading store
// (readcheck.js `r`): a state is worked out by replaying it. What is earned towards the next check is kept apart
// (OWED_KEY), as it is written after every card. All on this device, like the rest of the reading checks.
// Pure apart from that; tested in tests/js/readsched.test.mjs, simulated by tools/reading_sim.mjs. The control:
// components/readingshare.js.

import { AGAIN, GOOD, dayNumber, replay } from "./fsrs.js";
import { chosenLevel } from "./readcheck.js";

export const SHARE_KEY = "reviewReadingShare";
export const OWED_KEY = "tamkeenReadingOwed";
export const SHARE_MAX = 50;   // (never more than half: the normal cards are what the schedule is made from)
export const SHARE_STEP = 5;
/** Until the learner chooses one (the owner, 2026-12-28; it was 5): about 9 on top of every 20 normal cards. */
export const DEFAULT_SHARE = 30;
/** What the setting before it becomes for whoever chose one by hand, "A few" too: about as many as it gave (1 in 16
 * cards, and 1 in 7). Only somebody who never chose has nothing kept, and gets DEFAULT_SHARE. */
export const FROM_LEVEL = { off: 0, few: 5, more: 15 };

/** The learner's calendar day now, as the review log counts days. */
export const readingDay = () => dayNumber();

// ---------- how many ----------
/** A share as it is kept, in whole steps from 0 to SHARE_MAX; `other` for anything that isn't a number. */
export function cleanShare(raw, other = DEFAULT_SHARE) {
  if (raw === null || raw === "" || !Number.isFinite(Number(raw))) return other;
  return Math.min(SHARE_MAX, Math.max(0, Math.round(Number(raw) / SHARE_STEP) * SHARE_STEP));
}

/** Reading checks earned by each normal card, for `share` percent of all the cards to be checks. */
export const perCard = (share) => share / (100 - share);

/** About how many come on top of `cards` normal cards. */
export const checksFor = (share, cards) => Math.round(cards * perCard(share));

/** What is owed after one more normal card (at most one whole check is ever carried over). */
export const owedAfter = (owed, share) => Math.min(1, Math.max(0, owed)) + perCard(share);

/** Is a whole check earned? (19 cards at 5% make one: the sum is rounded.) */
export const isOwed = (owed, share) => share > 0 && owed > 1 - 1e-6;

/** The learner's share on this device; until they move the slider, what they chose before it comes to (DEFAULT_SHARE if nothing). */
export function readingShare() {
  const old = FROM_LEVEL[chosenLevel()] ?? DEFAULT_SHARE;
  try { return cleanShare(localStorage.getItem(SHARE_KEY), old); } catch { return old; }
}
export function setReadingShare(share) {
  try { localStorage.setItem(SHARE_KEY, String(cleanShare(share))); } catch { /* storage unavailable */ }
}
export function loadOwed() {
  try { const n = Number(localStorage.getItem(OWED_KEY)); return n > 0 && n <= 2 ? n : 0; } catch { return 0; }
}
export function saveOwed(owed) {
  try { localStorage.setItem(OWED_KEY, String(owed)); } catch { /* storage unavailable */ }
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
