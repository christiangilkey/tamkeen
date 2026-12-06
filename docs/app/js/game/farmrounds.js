// Farm rounds (prototype "farm_rounds"; the owner, 2026-11-30: "I feel like in farming they shouldn't just sit there
// watering the same plant over and over, I feel like one plant should just be watered once for a while move on to the
// next plot whether it's a seed that need planted land to be tilled or whatever then watered later, I want it to feel
// like the creature is really going around doing things and they are changing visually while they play"; the picks
// R1 B, R2 B, R3 C, built for his confirmation). Pure look and feel, kept for one visit to the farm:
//
// - R1 B, rounds: once every plant has had its water today, each card waters the plant watered longest ago (one not
//   watered on this visit first, the nearest of those), so your creature goes round the field instead of standing at
//   the plant nearest ripe. Every card still waters one plant with the same boost: only WHICH plant changes.
// - R2 B, the soil dries as you go: dark for the first few cards after a watering, damp after DAMP_AFTER cards, light
//   again after DRY_AFTER. Only a look: a dry-looking plant isn't thirsty (that still means not watered today).
// - R3 C, tilling on the way: an empty plot your creature walks past (or up to, to plant it) is hoed, and shows fresh
//   furrows until something is planted; a harvested plot is bare again. No card is spent on it.
//
// Nothing here touches growth, rewards, the barn or which word comes next (farm.js and the cards decide those).

import { feature } from "../prototype.js";

export const roundsOn = () => feature("farm_rounds");

/** Cards after a watering when the soil looks damp, and when it looks dry again. */
export const DAMP_AFTER = 3;
export const DRY_AFTER = 9;
/** Where each look is in farm/soil.png (16 x 16 tiles): dry, wet, damp, freshly tilled. */
export const SOIL_X = { dry: 0, wet: 16, damp: 32, tilled: 48 };

/** One visit's rounds: cards answered, when each plot was last watered (in cards), the plots hoed. */
export function newRounds() {
  return { card: 0, wateredAt: new Map(), tilled: new Set() };
}

/** A card answered. */
export function tick(r) { r.card++; }

/** A plot watered now (a right answer's splash or a wrong one's drizzle: a full watering either way). */
export function watered(r, key) { r.wateredAt.set(key, r.card); }

/**
 * How the soil of a planted plot looks: "wet", "damp" or "dry". A plant watered earlier today, before this visit,
 * starts damp (as if watered DAMP_AFTER cards ago) and dries with the rest.
 */
export function soilLook(r, key, wateredToday) {
  if (!r.wateredAt.has(key)) {
    if (!wateredToday) return "dry";
    r.wateredAt.set(key, r.card - DAMP_AFTER);
  }
  const age = r.card - r.wateredAt.get(key);
  return age < DAMP_AFTER ? "wet" : age < DRY_AFTER ? "damp" : "dry";
}

/**
 * The plant a card waters once all have had their water today: the one watered longest ago (never on this visit
 * first), the nearest of those (`dist(key)`, from your creature). Null with nothing growing.
 */
export function roundPick(r, keys, dist) {
  if (!keys.length) return null;
  const when = (k) => (r.wateredAt.has(k) ? r.wateredAt.get(k) : -Infinity);
  const first = Math.min(...keys.map(when));
  return keys.filter((k) => when(k) === first).sort((a, b) => dist(a) - dist(b))[0];
}

/** A plot no longer empty (planted), or empty again (harvested, dug up): hoed again only when next passed. */
export function untill(r, key) { r.tilled.delete(key); }
