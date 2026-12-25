// Adventure's secret shop (prototype "adv_shops"; the owner, 2026-12-23: "Maybe we could have shops as well, like secret
// shops", and to "a shop that only opens if you come back after beating the boss": "That's a great idea"). No screen
// code: advworld-draw.js draws it, advworld-ui.js is its sheet.
//
// In plain words. Not far from where you walk in stands a stall with its shutter down and a light behind it. Nobody
// answers. Once the guardian has fallen, the shutter goes up; the roads on have risen by then, so the player has to
// choose to walk back. The stall sells one of each thing on its counter, for loose letters and a few real cards.
//
// How it differs from the Quiet Market (the caravan in the fog behind the sealed door): that is a place, reached instead
// of an area, with satchels. This is one Muffle's stall inside an area, and the player sees what each thing is before
// paying. The rules that keep it from being the best way to win:
//   - it opens after the area's fight, so it never helps against that guardian;
//   - one of each thing, and a shown item costs more letters than a chest that rolls one, and as many cards;
//   - letters come only from play (never money, coins or gems), and the letters spent here are missing at the next chests;
//   - what is sold only here (Jamshid's cup) helps to find things, not to fight.
import * as IT from "./advitems.js";
import { SATCHEL_LETTERS, SATCHEL_CARDS } from "./adventure.js";
import { behindCrown } from "./advworld.js";
import { AREAS, seeded } from "./advareas.js";

/** The stall's name (a working name until names-cultural.md settles it; kept here and nowhere else). A "dokkaebi market"
 * is what Koreans call a market that springs up and is gone again, after the dokkaebi of their old tales. */
export const STALL_NAME = "The Dokkaebi stall";
/** What the counter holds. `letters`: in satchels' prices (they grow with the fog as a chest's do); `cards`: real cards. */
export const SHOP_WARES = [
  { id: "soup", letters: 2, cards: 3, heal: 0.4 },                       // the whole team, now
  { id: "cup", letters: 2, cards: 5, item: "jamshids_cup" },            // sold nowhere else
  { id: "shown", letters: 4, cards: SATCHEL_CARDS, chest: true, tier: "uncommon" },   // one uncommon item, seen before it is paid for (`chest`: as many cards as a chest, however many that is)
];
/** How often an ordinary area has the stall; a big area always has it (the walk back is the point). */
export const SHOP_CHANCE = 0.3;
/** Never here: hidden places, the Archive (its guardian ends the run), and the area being rebuilt (Dry wells). */
const NOT = new Set(["archive", "wells"]);

/** The stall's things for this area, or null: placed with its own random numbers after everything else. `spotAt`: the
 * engine's; `rand` seeded by the area. */
export function shopFor(a, seed, spotAt) {
  const row = AREAS[a.area] || {};
  if (a.calm || row.hidden || row.clockStops || NOT.has(a.area)) return null;
  const rand = seeded((seed ^ 0x5409) >>> 0);
  for (let k = 0; k < 3; k++) rand();
  if (rand() >= (a.world ? 1 : SHOP_CHANCE)) return null;
  const from = a.inst.starts.me, own = a.rand;
  a.rand = rand;
  try {
    for (let k = 0; k < 70; k++) {
      const p = spotAt(a, null, { min: 110, max: k < 40 ? 260 : 420 });
      if (!p || p.y < 72 || (k < 60 && behindCrown(a.map, p.x, p.y)) || a.things.some((t) => !t.hidden && Math.hypot(t.x - p.x, t.y - p.y) < (k < 40 ? 100 : 64))) continue;
      if (![[-18, 0], [18, 0], [0, 14], [-12, 14], [12, 14]].every(([dx, dy]) => a.ground.canStand(a.map, p.x + dx, p.y + dy, { type: "grove", species: null }))) continue;
      const shown = IT.rollItem(rand, "uncommon", Object.keys(a.run.items || {}));
      return { kind: "stall", x: Math.round(p.x), y: Math.round(p.y), up: false, seen: false, wares: SHOP_WARES.filter((w) => !w.item || !(a.run.items || {})[w.item]).map((w) => ({ ...w, ...(w.tier ? { item: shown } : {}), sold: false })), far: Math.round(Math.hypot(p.x - from.x, p.y - from.y)) };
    }
  } finally { a.rand = own; }
  return null;
}
/** What a ware costs now (`more`: as advchests.js priceOf). */
export const priceOf = (w, fog = 1, mult = 1, more = null) => ({ letters: Math.round(Math.round(SATCHEL_LETTERS * w.letters * Math.max(1, fog) ** 1.25) * mult), cards: more && w.chest ? more.chestCards : w.cards });
/** Whether the stall has anything left. */
export const open = (t) => !!t && t.kind === "stall" && !!t.up && t.wares.some((w) => !w.sold);

/** Every step: seen shut (once, close by), and the shutter up when the guardian falls. */
export function tick(a, events) {
  const t = a.shop, m = a.inst.mine[a.inst.me];
  if (!t || !m) return;
  if (!t.up && a.phase === "cleared" && !a.over) { t.up = true; t.upAt = a.inst.time; events.push({ kind: "shop-open", x: t.x, y: t.y, seen: t.seen }); }
  if (!t.up && !t.seen && !m.fainted && Math.hypot(m.x - t.x, m.y - t.y) < 64) { t.seen = true; events.push({ kind: "shop-shut", x: t.x, y: t.y }); }
}
/** Paid for (its last card answered): the ware is the player's. `give`: {heal(share), item(id)} from the engine. */
export function sold(a, t, wareId, give) {
  const w = t.wares.find((x) => x.id === wareId);
  if (!w || w.sold) return [];
  w.sold = true;
  const out = [{ kind: "shop-sold", ware: w.id, item: w.item || null, ...(w.takes ? { takes: w.takes } : {}), x: t.x, y: t.y }];
  if (w.takes) { give.take(w.takes); for (const o of t.wares) o.sold = true; } // (a swap, advlocks.js bowl_mat: one is all they make)
  if (w.heal) give.heal(w.heal);
  if (w.item) out.push(...give.item(w.item));
  return out;
}
