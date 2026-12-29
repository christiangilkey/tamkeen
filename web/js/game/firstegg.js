// The first egg (prototype "first_egg"): until a player has hatched a creature, the Games screen has one thing to do,
// hatch it. Pure: when that is so, how far the egg is, and what to do next. No screen code (firstegg-ui.js, habitat.js).
//
// The owner, 2026-12-29: "I think while I have an egg, all of these should be blurred out ... So that way the user's not
// like super confused as to what they can do. Like, they need to hatch the egg first. And there should be a clear progress
// bar showing when the egg's about to hatch. And how to hatch it".
//
// Then, the same day, of "The first 50 words are enough.": "that's a big number and will be intimidating to new players,
// have it show the actual number needed". So a first egg is counted in flashcards. It hatches at HATCH_XP of growth, and
// while it waits every flashcard fills CARD_FILLS of it, the same whatever the answer and whatever the card rolled. A
// ready-made list fills it only as far as LIST_FILLS: LIST_CARDS flashcards are left then, never more. A word saved while
// reading or listening gives it as much as a card (its 20 XP), and all other studying what it earns, as for any creature.
// The player's own XP, level, coins and rolls are what they always were (rules.js grow).

import { STAGES } from "./data.js";
import { stageOf } from "./genome.js";
import { hadScene, markScene } from "./intro.js";
import { ADULT_XP, fade } from "./rules.js"; // (used inside functions only: rules.js uses this file too)

const HATCH_AT = STAGES.find((s) => s.id === "hatchling").from;
/** The XP that hatches an egg: HATCH_AT of rules.js ADULT_XP (a number here, as the two files load each other). */
export const HATCH_XP = 240;
/** What one flashcard fills of a first egg, and how many are left after a ready-made list. */
export const CARD_FILLS = 20;
export const LIST_CARDS = 10;
export const LIST_FILLS = HATCH_XP - LIST_CARDS * CARD_FILLS;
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

/** Fill a first egg by `xp`. (Ten cards are exactly ten: a rounding error never asks for one more.) */
export function fillEgg(egg, xp) {
  const to = (Number(egg.growth) || 0) * ADULT_XP + Math.max(0, xp);
  egg.growth = to >= HATCH_XP - 1e-6 ? Math.min(1, Math.max(HATCH_AT, to / ADULT_XP)) : to / ADULT_XP;
}

/** How many flashcards still hatch it: exactly this many, whatever the answers, or fewer when something else helps. */
export const cardsLeft = (game) => Math.ceil(xpLeft(game) / CARD_FILLS);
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

/** This many flashcards from hatching, the box says it is about to. */
export const NEARLY = 2;

/**
 * What to do next: {id, n, share, near}, `n` always what is still needed. `words`: how many the player has; `list`: a
 * ready-made list is on offer to one with none; `cards`: flashcards there are to do (reviewhere.js can open words the
 * day's allowance holds back, for this).
 *   words   no words yet: the ready-made list, then `n` flashcards
 *   cards   `n` flashcards
 *   save    no flashcards to do: `n` words saved while reading or listening
 *   later   not that today either: tomorrow's flashcards
 */
export function nextStep(game, { words = 0, list = true, cards = 0 } = {}) {
  const share = eggShare(game), n = Math.max(1, cardsLeft(game));
  const out = (id, k = n) => ({ id, n: k, share, near: n <= NEARLY });
  if (!words) return out("words", list ? Math.min(n, LIST_CARDS) : n);
  if (cards > 0) return out("cards");
  const saves = savesFor(xpLeft(game), Number(obj(game.day).saves) || 0);
  return Number.isFinite(saves) ? out("save", Math.max(1, saves)) : out("later");
}
