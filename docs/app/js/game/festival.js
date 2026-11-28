// The seasonal festival in the village (prototype "seasons_festival"; the owner, 2026-11-27: "Small seasonal festival
// in the village. That's sick", and 2026-11-28 his picks: Sundays only; all four seasons, the bunting recoloured and a
// table for each; the festival's order asks for 3 of the season's crops and pays 25 coins and the season's home
// decoration, "no words woken"). Pure: no screen code (festival-ui.js draws it in the market square and opens its card).
//
// On a festival day (farmuses.festivalDay: Sundays, the last day of each season's week) the market square dresses up
// for the week's season, and a Muffle at the festival table by the square's west way in asks for the season's harvest:
// three kinds of this season's crops, a few of each. Filled once a festival, it pays FESTIVAL_COINS and, the first time
// that season's festival is filled, the season's lantern to keep at home (never sold: `prize: "festival"`).
// The owner's reward rules hold: no money, nothing adds battle strength, it is grown with answered words first.

import { CROPS, farmOf, seasonOf } from "./farm.js";
import { festivalDay, have, take } from "./farmuses.js";
import { dayKey, placeDecor } from "./rules.js";

/** What a filled festival order pays, in coins: five ordinary orders' worth (farmuses.ORDER_COINS 5). */
export const FESTIVAL_COINS = 25;
/** Each season's festival: its name, its home decoration (data.js DECOR, never sold), its table and bunting pictures
 * (game-art/festival/). */
export const FESTIVALS = {
  spring: { name: "The Spring festival", decor: "decor/blossom_lantern", table: "spring_table", bunting: "bunting_spring" },
  summer: { name: "The Summer festival", decor: "decor/sun_lantern", table: "summer_table", bunting: "bunting_summer" },
  autumn: { name: "The Autumn festival", decor: "decor/harvest_lantern", table: "autumn_table", bunting: "bunting_autumn" },
  winter: { name: "The Winter festival", decor: "decor/snow_lantern", table: "winter_table", bunting: "bunting_winter" },
};
/** How many of each of the three crops the order asks for. */
export const WANT_COUNTS = [3, 2, 2];

const hash = (s) => { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0; return h; };

/** Is it a festival day now? */
export const festivalNow = (now = new Date()) => festivalDay(now);
/** The festival on now: {season, ...FESTIVALS[season]}, or null on other days. */
export function festivalOf(now = new Date()) {
  if (!festivalDay(now)) return null;
  const season = seasonOf(now);
  return { season, ...FESTIVALS[season] };
}

/** Today's festival order (the same for everyone on the day), or null on other days: {day, season, name, decor,
 * wants: [{crop, n, have}], coins, done, gift} (`gift`: the decoration comes with it, not owned yet). */
export function festivalOrder(state, now = new Date()) {
  const fest = festivalOf(now);
  if (!fest) return null;
  const f = farmOf(state);
  const day = dayKey(now);
  const done = !!(f.festival && f.festival.day === day && f.festival.done);
  const crops = CROPS.filter((c) => !c.rare && c.season === fest.season);
  const pick = [];
  let h = hash(`festival:${day}`);
  while (pick.length < Math.min(3, crops.length)) {
    const c = crops[h % crops.length];
    if (!pick.includes(c)) pick.push(c);
    h = Math.imul(h ^ (h >>> 13), 2246822519) >>> 0;
  }
  const wants = pick.map((crop, i) => ({ crop, n: WANT_COUNTS[i], have: have(state, crop.id) }));
  const owned = Array.isArray(state.owned) && state.owned.includes(fest.decor);
  return { day, season: fest.season, name: fest.name, decor: fest.decor, wants, coins: FESTIVAL_COINS, done, gift: !owned };
}

/** Can today's festival order be filled from the barn? */
export const canFill = (o) => !!o && !o.done && o.wants.every((w) => w.have >= w.n);

/** Fill today's festival order from the barn: the crops leave it (commonest first), FESTIVAL_COINS go to
 * `state.coins`, and the season's lantern is the owner's (and stands at home) if it isn't already. Returns
 * {coins, decor (its id, or null when owned before)} or an error message string. */
export function fillFestival(state, now = new Date()) {
  const o = festivalOrder(state, now);
  if (!o) return "The festival is only on Sundays.";
  if (o.done) return "You've filled the festival's order.";
  if (!canFill(o)) return "You don't have enough in your barn.";
  const f = farmOf(state);
  for (const w of o.wants) take(f, w.crop.id, w.n);
  f.festival = { day: o.day, done: true };
  f.at = Math.floor(now.getTime() / 1000);
  state.coins = (Number(state.coins) || 0) + o.coins;
  let decor = null;
  if (o.gift) {
    if (!Array.isArray(state.owned)) state.owned = [];
    state.owned.push(o.decor);
    if (Array.isArray(state.decor)) placeDecor(state, o.decor, true);
    decor = o.decor;
  }
  return { coins: o.coins, decor };
}
