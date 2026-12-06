// Planting with friends: the rule itself (prototype "farm_companions"; the owner's pick 6B, 2026-11-30: "friendly
// pairs plus a few clashes"). Kept apart from farm.js and companions.js, importing nothing of the farm's, so farm.js can
// grow by it without the two files needing each other. companions.js has the rest (what a plot gets, what to suggest).
//
// Some crops grow faster beside their friends, and a few pairs slow each other. Only the four plots touching a plot
// (above, below, left, right) count. Growth still comes only from words studied: this only changes how much each word
// grows a plant (farm.js wordGrowth), never what is asked, its order, or a harvest's rarity.
//   - an herb or a flower helps any neighbour: +15%
//   - root crops and leafy greens help each other: +25%
//   - vines and stalks (beans by the corn): +25%
//   - a tree shades leafy greens: +25%
//   - two sprawling gourds side by side: -20%
//   - bulbs and roots (onions crowd the carrots): -20%
// A plant's total is capped at +50% and -30%.

import { feature } from "../prototype.js";

export const HELPER_KINDS = new Set(["herb", "flower"]);
export const HELPER = 0.15;
export const FRIEND = 0.25;
export const CLASH = -0.2;
export const COMPANION_MAX = 0.5;
export const COMPANION_MIN = -0.3;

const PAIRS = new Map([
  ["root|leafy", FRIEND], ["vine|stalk", FRIEND], ["tree|leafy", FRIEND],
  ["gourd|gourd", CLASH], ["bulb|root", CLASH],
]);
const pairOf = (a, b) => PAIRS.get(`${a}|${b}`) ?? PAIRS.get(`${b}|${a}`);

/** Is the rule on (the prototype)? */
export const companionsOn = () => feature("farm_companions");

/** What a neighbour of kind `b` does for a plant of kind `a`: a share (+0.25, -0.2, 0...). */
export function pairEffect(a, b) {
  const p = pairOf(a, b);
  if (p !== undefined) return p;
  return HELPER_KINDS.has(b) ? HELPER : 0;
}

/** The plots touching `key` ("c,r") inside a field `w` x `h` across. */
export function neighbours(key, [w, h]) {
  const [c, r] = String(key).split(",").map(Number);
  return [[c - 1, r], [c + 1, r], [c, r - 1], [c, r + 1]].filter(([x, y]) => x >= 0 && y >= 0 && x < w && y < h).map(([x, y]) => `${x},${y}`);
}

/**
 * What a plant of crop `crop` gets in plot `key` from the plants next to it: {pct (the capped share, -0.3..0.5),
 * friends: [{key, crop, pct}], clashes: [{key, crop, pct}]}. `plots`: the farm's plots ({key: {crop}}), `size`: the
 * field's [w, h], `byId`: a crop by its id (farm.js cropById).
 */
export function companionPct(plots, size, key, crop, byId) {
  const out = { pct: 0, friends: [], clashes: [] };
  if (!crop) return out;
  let sum = 0;
  for (const n of neighbours(key, size)) {
    const nc = plots[n] && byId(plots[n].crop);
    if (!nc) continue;
    const e = pairEffect(crop.kind, nc.kind);
    if (!e) continue;
    sum += e;
    (e > 0 ? out.friends : out.clashes).push({ key: n, crop: nc, pct: e });
  }
  out.pct = Math.round(Math.max(COMPANION_MIN, Math.min(COMPANION_MAX, sum)) * 100) / 100;
  return out;
}
