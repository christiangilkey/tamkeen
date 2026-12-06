// Planting with friends (prototype "farm_companions"; the owner's pick 6B, 2026-11-30: "friendly pairs plus a few
// clashes"): what a plot gets from its neighbours, and which friend is worth suggesting for an empty plot. Pure: no
// screen code (farmpage.js draws the ring, farm-ui.js shows the shares in the plot's card). The rule itself, the pairs
// and the caps, is companionrule.js (farm.js grows by it).
//
// Plots still fill by themselves as before (farmloop.js): with nobody choosing, a clash can happen by chance; it is
// small, and the plot's ring (cue.js) offers a friend instead. A friend suggested is only a plan for that plot: the
// next card plants it, as every planting is a card answered.

import { CROPS, cropById, farmOf, fieldSize, inSeason, underGlass } from "./farm.js";
import { canTopUp, seedFor } from "./farmloop.js";
import { COMPANION_MAX, COMPANION_MIN, companionPct, companionsOn, neighbours, pairEffect } from "./companionrule.js";

export { COMPANION_MAX, COMPANION_MIN, companionsOn, neighbours, pairEffect };

/** A friend this much better than what would go in anyway is worth a ring (cue.js): a clear gain. */
export const CLEAR_GAIN = 0.15;

/**
 * What a plant of crop `crop` gets in plot `key` from the plants next to it: {pct (-0.3..0.5), friends, clashes}
 * (companionrule.companionPct). `crop` defaults to what grows there now.
 */
export function companionAt(state, key, crop = null) {
  const f = farmOf(state);
  return companionPct(f.plots, fieldSize(state), key, crop || (f.plots[key] && cropById(f.plots[key].crop)), cropById);
}

/**
 * What planting crop `crop` in empty plot `key` does for the patch: its own share from its neighbours plus what it adds
 * to (or takes from) each of them (an herb gets nothing from a beet beside it, but the beet grows 15% faster). A share
 * of one plant's growth, summed: 0.4 = as if one plant grew 40% faster.
 */
export function patchGain(state, key, crop) {
  const f = farmOf(state);
  const size = fieldSize(state);
  const own = companionPct(f.plots, size, key, crop, cropById).pct;
  const after = { ...f.plots, [key]: { crop: crop.id } };
  let others = 0;
  for (const n of neighbours(key, size)) {
    const nc = f.plots[n] && cropById(f.plots[n].crop);
    if (nc) others += companionPct(after, size, n, nc, cropById).pct - companionPct(f.plots, size, n, nc, cropById).pct;
  }
  return Math.round((own + others) * 100) / 100;
}

/**
 * The friend worth suggesting for empty plot `key`, or null: among the seeds that could go in now (in the tray, or one
 * the seed stand would top up with glow), the one that does most for the patch (patchGain: itself and its neighbours),
 * when it beats what the next card would plant anyway (farmloop.seedFor) by CLEAR_GAIN. {kind: "friend", key (the
 * offer, cue.js), plot, crop, pct (patchGain), own (a seed in the tray), was: {crop, pct} | null, gain}.
 * `glow`: idle.garden(state).
 */
export function friendFor(state, glow, key, picked = null, now = new Date()) {
  const f = farmOf(state);
  if (f.plots[key]) return null;
  const fits = (c) => inSeason(c, now) || underGlass(state, key);
  const can = CROPS.filter((c) => fits(c) && ((f.seeds[c.id] || 0) > 0 || canTopUp(state, glow, c, now)));
  if (!can.length) return null;
  const was = seedFor(state, glow, key, picked, now);
  const wasPct = was ? patchGain(state, key, was.crop) : 0;
  const best = can.map((c) => ({ crop: c, pct: patchGain(state, key, c), own: (f.seeds[c.id] || 0) > 0 }))
    .sort((a, b) => b.pct - a.pct || Number(b.own) - Number(a.own) || CROPS.indexOf(a.crop) - CROPS.indexOf(b.crop))[0];
  if (!best || best.pct <= 0 || (was && best.crop.id === was.crop.id)) return null;
  const gain = Math.round((best.pct - wasPct) * 100) / 100;
  if (gain < CLEAR_GAIN) return null;
  return { kind: "friend", key: `friend:${key}:${best.crop.id}`, plot: key, crop: best.crop, pct: best.pct, own: best.own, was: was ? { crop: was.crop, pct: wasPct } : null, gain };
}

/** Every empty plot's suggestion (friendFor), the best first; none with the rule off. */
export function friendOffers(state, glow, picked = null, now = new Date()) {
  if (!companionsOn()) return [];
  const [w, h] = fieldSize(state);
  const out = [];
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) { const o = friendFor(state, glow, `${c},${r}`, picked, now); if (o) out.push(o); }
  return out.sort((a, b) => b.gain - a.gain);
}

/** "+25%" / "−20%" for a share. */
export const pctLabel = (pct) => `${pct > 0 ? "+" : pct < 0 ? "−" : ""}${Math.round(Math.abs(pct) * 100)}%`;
