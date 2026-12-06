// A farm that never stalls (the owner, 2026-11-28: "I want the farming loop to ensure that the player can keep
// answering cards and playing while the farm plants keep going through their cycles and the player has management
// decisions", and his picks: option 2, plot plans; when the barn is full, sell the common crops; seeds topped up with
// glow, on unless switched off). Pure: no screen code (farmpage.js does the cards' jobs with it, farm-ui.js shows the
// choices). Measured before: in long card sessions 60-75% of cards did nothing on the farm once the tray ran dry or the
// barn filled (side-session notes, farm-loop-design.md).
//
//   - Each plot has a plan: the crop it grows next. Planting sets it (the plot remembers what grew there), and the
//     player can change it in the plot's card. After a harvest the next card replants the plan's crop.
//   - No seed of it? With "top up seeds" on, the seed stand sells the card one seed for glow (glow is earned by
//     studying, never money; a seed pays for itself: a tomato seed costs 24 glow, its harvest sells for 24-48).
//     Otherwise the picked seed goes in, else whichever seed in the tray can grow there.
//   - The barn full: with "sell the commons" (the default) the card sells just enough Common crops at the fruit
//     stall's price to fit the next harvest, never ones today's Muffle orders or the festival still want; with "wait"
//     the ripe crop waits, as before.
// The owner's rules hold: every action is a card answered (right or wrong alike), nothing is bought with money,
// nothing adds battle strength, nothing dies or spoils.

import { CROPS, barnCap, barnCount, buySeeds, cropById, farmOf, inSeason, plant, seedPrice, underGlass } from "./farm.js";
import { ordersToday, sell } from "./farmuses.js";
import { festivalOrder } from "./festival.js";

/** What happens when a ripe crop finds the barn full: "sell" (the Commons, just enough) or "wait". */
export const BARN_RULES = ["sell", "wait"];

/** The loop's settings and the plots' plans, kept in the farm: {barn, topUp, plans: {key: crop id}}. */
export function loopOf(state) {
  const f = farmOf(state);
  if (!f.loop || typeof f.loop !== "object" || Array.isArray(f.loop)) f.loop = {};
  const l = f.loop;
  if (!BARN_RULES.includes(l.barn)) l.barn = "sell";
  if (typeof l.topUp !== "boolean") l.topUp = true;
  if (!l.plans || typeof l.plans !== "object" || Array.isArray(l.plans)) l.plans = {};
  for (const [k, id] of Object.entries(l.plans)) if (id !== ANY && !cropById(id)) delete l.plans[k];
  return l;
}
/** A plan of "any seed", chosen: the plot doesn't remember what grew there. */
const ANY = "*";
/** Plot `key`'s plan: the crop it grows next. Unless one was chosen (or "any seed" was), the plot remembers what grows
 * there now. Null: whatever seed the cards have. */
export function planOf(state, key) {
  const id = loopOf(state).plans[key];
  if (id === ANY) return null;
  if (id) return cropById(id) || null;
  const p = farmOf(state).plots[key];
  return (p && cropById(p.crop)) || null;
}
/** Set plot `key`'s plan (`id` null: "any seed"). */
export function setPlan(state, key, id) {
  const l = loopOf(state);
  l.plans[key] = id && cropById(id) ? id : ANY;
}
/** Before a harvest empties plot `key`: it keeps what grew there as its plan, unless one was chosen. */
export function keepPlan(state, key) {
  const l = loopOf(state);
  const p = farmOf(state).plots[key];
  if (!l.plans[key] && p && cropById(p.crop)) l.plans[key] = p.crop;
}
/** The barn rule, and topping up seeds: set either. */
export function setLoop(state, { barn, topUp } = {}) {
  const l = loopOf(state);
  if (BARN_RULES.includes(barn)) l.barn = barn;
  if (typeof topUp === "boolean") l.topUp = topUp;
}

/** Can a seed of `c` go in plot `key` now (its season, or under the greenhouse's glass)? */
const fits = (state, key, c, now) => !!c && (inSeason(c, now) || underGlass(state, key));
/** Can the seed stand sell the card a seed of `c` now (topping up on, in season, not a rare one, glow enough)? */
export const canTopUp = (state, glow, c, now = new Date()) =>
  !!c && loopOf(state).topUp && !c.rare && inSeason(c, now) && Number(glow && glow.glow) >= seedPrice(c);

/** What the next card plants in empty plot `key`: {crop, buy (a seed bought first), why ("plan", "picked", "tray")}, or
 * null when nothing can go in. The plan's crop first (a seed in the tray, else topped up), then the seed picked in the
 * tray, then the commonest seed in the tray that can grow there. */
export function seedFor(state, glow, key, picked = null, now = new Date()) {
  const f = farmOf(state);
  const has = (c) => (f.seeds[c.id] || 0) > 0;
  const plan = planOf(state, key);
  if (fits(state, key, plan, now)) {
    if (has(plan)) return { crop: plan, buy: false, why: "plan" };
    if (canTopUp(state, glow, plan, now)) return { crop: plan, buy: true, why: "plan" };
  }
  const p = cropById(picked);
  if (fits(state, key, p, now) && has(p)) return { crop: p, buy: false, why: "picked" };
  const any = Object.keys(f.seeds).map(cropById).filter((c) => c && has(c) && fits(state, key, c, now))
    .sort((a, b) => f.seeds[b.id] - f.seeds[a.id] || CROPS.indexOf(a) - CROPS.indexOf(b))[0];
  if (any) return { crop: any, buy: false, why: "tray" };
  // Nothing in the tray grows here and the plan's seed can't be had now: the season turned, and the stand sells only
  // the season's seeds (the owner, 2026-11-30, the Monday autumn came with every plot's plan a summer crop: "Farming
  // is totally broken, it doesn't do anything while I answer cards"). Topping up buys one of this season's instead, so
  // the farm never stalls: the picked seed, else one of the plan's kind, else the cheapest. The plan stays for its season.
  const buyable = CROPS.filter((c) => fits(state, key, c, now) && canTopUp(state, glow, c, now));
  const cheap = (a, b) => seedPrice(a) - seedPrice(b) || CROPS.indexOf(a) - CROPS.indexOf(b);
  const fresh = (p && buyable.includes(p) ? p : null) || buyable.filter((c) => plan && c.kind === plan.kind).sort(cheap)[0] || buyable.sort(cheap)[0];
  return fresh ? { crop: fresh, buy: true, why: "season" } : null;
}

/** How many of each crop today's open orders and the festival still want (kept back from selling). */
export function wanted(state, now = new Date()) {
  const out = {};
  for (const o of ordersToday(state, now)) if (!o.done) out[o.crop.id] = (out[o.crop.id] || 0) + o.n;
  const fest = festivalOrder(state, now);
  if (fest && !fest.done) for (const w of fest.wants) out[w.crop.id] = (out[w.crop.id] || 0) + w.n;
  return out;
}

/** What selling would make room for a harvest of crop `c` (its most, `c.give[1]`, fits): [{key, crop, n}] of Common
 * crops, the most plentiful first, never what's wanted; null when the barn has room already or the Commons can't make
 * enough (the crop waits). */
export function roomPlan(state, c, now = new Date()) {
  const f = farmOf(state);
  const need = barnCount(state) + (c ? c.give[1] : 1) - barnCap(state);
  if (barnCount(state) < barnCap(state) && need <= 0) return null;
  const keep = wanted(state, now);
  const spare = Object.entries(f.barn).filter(([k, n]) => k.endsWith(":0") && n > 0).map(([k, n]) => {
    const crop = cropById(k.split(":")[0]);
    return crop ? { key: k, crop, n: Math.max(0, n - (keep[crop.id] || 0)) } : null;
  }).filter((x) => x && x.n > 0).sort((a, b) => b.n - a.n || CROPS.indexOf(a.crop) - CROPS.indexOf(b.crop));
  const out = [];
  let left = Math.max(1, need);
  for (const s of spare) {
    if (left <= 0) break;
    const n = Math.min(s.n, left);
    out.push({ key: s.key, crop: s.crop, n });
    left -= n;
  }
  return left > 0 ? null : out;
}

/** Does a ripe crop `c` get harvested now: room in the barn, or the barn rule sells enough Commons to make it? */
export const canHarvest = (state, c, now = new Date()) =>
  barnCount(state) < barnCap(state) || (loopOf(state).barn === "sell" && !!roomPlan(state, c, now));

/** Make room for a harvest of crop `c`, by the barn rule: sells the Commons roomPlan picks. Returns {sold: [{crop, n}],
 * glow} (nothing sold: an empty list), or null when the crop has to wait. */
export function makeRoom(state, glow, c, now = new Date()) {
  if (barnCount(state) < barnCap(state)) return { sold: [], glow: 0 };
  if (loopOf(state).barn !== "sell") return null;
  const plan = roomPlan(state, c, now);
  if (!plan) return null;
  let got = 0;
  for (const s of plan) {
    const r = sell(state, glow, s.key, s.n, now);
    if (typeof r === "number") got += r;
  }
  return { sold: plan.map((s) => ({ crop: s.crop, n: s.n })), glow: got };
}

/** Plant seedFor's choice in plot `key`: its seed bought first if it needs one, then planted (the plot remembers it as
 * it remembers whatever grows there: planOf, keepPlan; a chosen "any seed" stays chosen). Returns "" or an error
 * message (nothing bought then). */
export function plantFor(state, glow, key, choice, now = new Date()) {
  if (!choice || !choice.crop) return "There are no seeds to plant.";
  if (choice.buy) {
    const err = buySeeds(state, glow, choice.crop.id, 1, now);
    if (err) return err;
  }
  const err = plant(state, key, choice.crop.id, now);
  if (err) {
    if (choice.buy) { const f = farmOf(state); f.seeds[choice.crop.id] = Math.max(0, (f.seeds[choice.crop.id] || 0) - 1); if (!f.seeds[choice.crop.id]) delete f.seeds[choice.crop.id]; glow.glow += seedPrice(choice.crop); } // (the seed handed back)
    return err;
  }
  return "";
}
