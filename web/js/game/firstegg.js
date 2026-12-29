// The first egg (prototype "first_egg"): until a player has hatched a creature, the Games screen has one thing to do,
// hatch it. Pure: when that is so, how far the egg is, and what to do next. No screen code (firstegg-ui.js, habitat.js).
//
// The owner, 2026-12-29: "I think while I have an egg, all of these should be blurred out ... So that way the user's not
// like super confused as to what they can do. Like, they need to hatch the egg first. And there should be a clear progress
// bar showing when the egg's about to hatch. And how to hatch it".
//
// What makes an egg grow (rules.js): all XP that studying earns grows the creature that is out, and an egg hatches at
// HATCH_XP of it. A word from a ready-made list 5 (50 a day), a word saved while reading or listening 20 (the day's first
// 15), a flashcard about 7 (at least 1, remembered or not), the day's flashcards finished 120, once a day.

import { STAGES } from "./data.js";
import { stageOf } from "./genome.js";
import { hadScene, markScene } from "./intro.js";
import { ADULT_XP, DAILY_COMPLETE_XP, fade } from "./rules.js";

const HATCH_AT = STAGES.find((s) => s.id === "hatchling").from;
/** The XP that hatches an egg (240). */
export const HATCH_XP = Math.round(HATCH_AT * ADULT_XP);
/** What one flashcard gives an egg: at least 1, and 6.8 on average (measured against rules.earn in the tests). */
export const CARD_LEAST = 1;
export const CARD_XP = 6.8;
export const SAVE_XP = 20;
/** Kept in `game.scenes` (joined from both copies by merge.js, never taken out): the games are open for good. */
export const OPEN = "games_open";

const list = (v) => (Array.isArray(v) ? v : []);
const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});

/** Whether this player has ever hatched a creature, on any device. Each sign only ever comes, never goes, when two
 * copies of a game are joined (merge.js: the more grown copy of each creature, released creatures, badges, the most
 * battles), so once it is true on one device it is true everywhere. */
export function everHatched(game) {
  return list(game.roster).some((g) => g && stageOf(Number(g.growth) || 0).id !== "egg")
    || list(obj(game.idle).released).length > 0
    || list(game.badges).includes("first_hatch")
    || (Number(obj(game.stats).battles) || 0) > 0;
}

/** Whether the games are in use already, with an egg that never hatched (they were open to eggs before this): something
 * bought, planted, built or caught. Such a player is never locked out of what they have. */
export function inUse(game) {
  const spent = (k) => Object.values(obj(obj(game.tally)[k])).some((e) => Array.isArray(e) && Number(e[1]) > 0);
  const farm = obj(game.farm), fishing = obj(game.fishing);
  return spent("coins") || spent("gems") || Object.keys(obj(farm.plots)).length > 0 || Number(farm.fence) > 0
    || Number(fishing.caught) > 0 || list(obj(game.idle).plots).some((p) => p && Number(p.tier) > 0);
}

/** Whether the first egg is still to hatch, so the games wait for it. */
export const eggFirst = (game) => !!game && !hadScene(game, OPEN) && !everHatched(game) && !inUse(game);

/** Keep the games open for good (true when that is new). */
export const keepOpen = (game) => markScene(game, OPEN);

const outNow = (game) => game.creature || list(game.roster)[game.active] || list(game.roster)[0];
/** How far the egg is, 0 to 1. */
export const eggShare = (game) => Math.max(0, Math.min(1, (Number((outNow(game) || {}).growth) || 0) / HATCH_AT));
/** The XP it still needs (0: it hatches). */
export const xpLeft = (game) => Math.max(0, Math.ceil(HATCH_XP - (Number((outNow(game) || {}).growth) || 0) * ADULT_XP - 1e-6));

/** How many flashcards, at the average, give `xp` (`done`: how many were answered today: they fade after 50). */
export function cardsFor(xp, done = 0) {
  let n = 0;
  for (let left = xp; left > 1e-6; n++) {
    const each = CARD_XP * fade(done + n, 50, 150);
    if (!each) return Infinity;
    left -= each;
  }
  return n;
}
/** How many saved words give `xp` for certain (`done`: saved today already), or Infinity when today's can't. */
export function savesFor(xp, done = 0) {
  let n = 0;
  for (let left = xp; left > 1e-6; n++) {
    const each = Math.round(SAVE_XP * fade(done + n, 15, 45));
    if (!each) return Infinity;
    left -= each;
  }
  return n;
}

/** Near enough that the box says so. */
export const NEARLY = 0.85;
const LIKELY = 0.7; // (a promise of "should": kept even when the cards pay a good deal less than usual)

/**
 * What to do next: {id, n, share, near}. `words`: how many the player has; `cards`: flashcards left today; `pays`: the
 * day's payout for finishing them is still to come.
 *   words   no words yet: the ready-made list
 *   finish  finishing today's `n` flashcards hatches it for certain
 *   cards   about `n` more flashcards
 *   likely  today's `n` flashcards should be enough
 *   part    today's `n` flashcards bring it closer, finishing them most of all
 *   save    no flashcards waiting: `n` words saved while reading or listening are enough
 *   later   nor that today: tomorrow's flashcards
 */
export function nextStep(game, { words = 0, cards = 0, pays = true } = {}) {
  const share = eggShare(game), left = xpLeft(game), day = obj(game.day);
  const out = (id, n = 0) => ({ id, n, share, near: share >= NEARLY });
  if (!words) return out("words");
  if (cards > 0) {
    const need = cardsFor(left, Number(day.cards) || 0), bonus = pays ? DAILY_COMPLETE_XP : 0;
    if (need <= cards) return out("cards", Math.max(1, need));
    if (left < bonus + cards * CARD_LEAST) return out("finish", cards);
    if (left <= bonus + cards * CARD_XP * LIKELY) return out("likely", cards);
    return out("part", cards);
  }
  const n = savesFor(left, Number(day.saves) || 0);
  return Number.isFinite(n) ? out("save", Math.max(1, n)) : out("later");
}
