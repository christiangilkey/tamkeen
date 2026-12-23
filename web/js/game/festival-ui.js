// The seasonal festival in the market square (prototype "seasons_festival", festival.js): on a festival day the square
// dresses up for the week's season (the owner's picks, 2026-11-28: the bunting recoloured and a table for each season),
// with paper lanterns hanging where the bunting's strips meet (lit at night), the season's table where the west path
// comes into the square, and a Muffle behind it with the festival's order (its note bobbing over it, as the market's
// orders have). Every picture is hand-drawn in Aseprite (game/art-src/festival/); the code only places them.

import { t } from "../i18n.js";
import { itemById } from "./data.js";
import { cropIcon } from "./farm-ui.js";
import { festivalOf, festivalOrder, fillFestival } from "./festival.js";
import { getGame, saveGame } from "./game.js";
import { openOrderCard } from "./ordercard.js";
import { calm, glows } from "./daylight-ui.js";

const DECOR = new URL("../../game-art/", import.meta.url).href;
/** The festival poles (game-art/festival/pole_<season>.png, 12 x 48, the pole's wood at its x 3-4): four stand just behind
 * the market's three stalls, in the gaps between them and at either end, rising above the stalls' roofs (the owner,
 * 2026-11-28, of the first placement: "It's like connecting from a tree to the house. It doesn't make any sense"), and
 * one beside the season's table. `x` the pole's middle, `foot` the row its foot stands on. */
export const POLES = [344, 392, 440, 488].map((x) => ({ x, foot: 50 }));
export const TABLE_POLE = { x: 322, foot: 72 }; // (just behind the table's left end, rising from behind it)
/** The bunting: a string between each two poles, over the stalls' roofs (48 x 12 strips: the rope's ends at their x 0
 * and 47, row 1, tied at the poles' knots, row 6 of the pole). */
export const BUNTING = { x0: POLES[0].x, top: POLES[0].foot - 48 + 5, w: 48, strips: POLES.length - 1 };
/** Where a pole's paper lantern hangs (game-art/festival/lantern.png, 10 x 16: its top left), under its pennant. */
const lanternAt = (p) => ({ x: p.x - 4, y: p.foot - 48 + 11 });
/** The season's table: the middle of its foot and the row its foot stands on (game-art/festival/<season>_table.png). */
export const TABLE = { x: 337, foot: 84 };
/** The Muffle who keeps the table (it stays there on a festival day instead of walking about the square). */
export const FEST_HOST = { id: "villager1", x: 337, y: 72 };

/** The poles, the table and the bunting with its lanterns for today's festival (`out`: habitat.js's standing things,
 * sorted by their feet). Nothing on other days. */
export function festivalScene(out, { ctx, img, now = new Date() }) {
  const fest = festivalOf(now);
  if (!fest) return;
  const pole = img(`festival/pole_${fest.season}.png`), lantern = img("festival/lantern.png");
  const standing = (p, withLantern) => out.push({ y: p.foot - 1, draw: () => {
    if (pole) ctx.drawImage(pole, p.x - 4, p.foot - pole.height);
    if (withLantern && lantern) { const l = lanternAt(p); ctx.drawImage(lantern, l.x, l.y); }
  } });
  for (const p of POLES) standing(p, false);
  standing(TABLE_POLE, true);
  const table = img(`festival/${fest.table}.png`);
  if (table) out.push({ y: TABLE.foot - 1, draw: () => ctx.drawImage(table, Math.round(TABLE.x - table.width / 2), TABLE.foot - table.height) });
  const bunting = img(`festival/${fest.bunting}.png`);
  // (overhead: the strings and the poles' lanterns, after everything standing, the creature too)
  out.push({ y: 9999, draw: () => {
    if (bunting) for (let k = 0; k < BUNTING.strips; k++) ctx.drawImage(bunting, BUNTING.x0 + BUNTING.w * k, BUNTING.top);
    if (lantern) for (const p of POLES) { const l = lanternAt(p); ctx.drawImage(lantern, l.x, l.y); }
  } });
}

/** The lanterns' warm glow after dark, the treat cart's brazier in winter, and what the guests hold if it shines:
 * [x, y, radius, strength] (habitat.js nightLights). */
export const festivalLights = (now = new Date()) => {
  const fest = festivalOf(now);
  if (!fest) return [];
  const cart = CART_GLOW[fest.season], held = HELD[fest.season];
  return [...[...POLES, TABLE_POLE].map((p) => { const l = lanternAt(p); return [l.x + 5, l.y + 8, 24, 0.6]; }),
    ...(cart ? [[TREAT_CART.x + cart[0], TREAT_CART.foot + cart[1], 14, 0.5]] : []),
    ...(held.glow ? GUESTS.map((g) => [g.x + (5 + held.glow[0]) * MUFFLE_K, g.y + (held.glow[1] - 11 - held.h) * MUFFLE_K, 12, 0.45]) : [])];
};

// ---------- a busier festival day (the owner, 2026-11-28: "the festival should be even more visually distinct. There
// should be more going on"): a treat cart beside the table, the season's decoration on the grass, two of the village's
// Muffles come to the square holding something of the season, the season falling over it all day (snow in winter) and
// fireworks over the rooftops after dark. The musician and the dancers are not among them: they come back with the
// glyph's first chapter (glyphrewards.js). Hand-drawn: game/art-src/festival/plans/festival_busy.py.
/** The treat cart (game-art/festival/treats_<season>.png: 32 x 30, or frames of 32 x 30 side by side): left of the table. */
export const TREAT_CART = { x: 300, foot: 77 };
const CART_GLOW = { winter: [4, -17] }; // (where its brazier glows after dark, from the middle of the cart's foot)
/** The season's decoration on the grass south of the west path (festival/<name>.png): a ring of flowers in spring and a
 * sun mosaic in summer (laid flat on the grass: anyone can stand on them), a pile of pumpkins in autumn, a snowman in
 * winter. */
export const DECO = { x: 330, foot: 134 };
export const DECO_ART = { spring: { name: "flower_ring", flat: true }, summer: { name: "sun_mosaic", flat: true },
  autumn: { name: "pumpkins" }, winter: { name: "snowman" } };
/** The Muffles who come to the square for the festival (habitat.js keeps them here, as the table's host): the herald from
 * the hall and the fisher from the pier, each holding the season's thing. */
export const GUESTS = [{ id: "herald", x: 288, y: 124 }, { id: "fisher", x: 548, y: 124 }];
/** What the guests hold (festival/held_<season>.png: frames of w x h side by side, held at its foot in the Muffle's right
 * hand): `seq` its frames in turn, `ms` each frame's time, `glow` where it shines after dark (in the frame). */
export const HELD = {
  spring: { w: 11, h: 34, seq: [0, 1, 0, 2], ms: 420 },              // a balloon swaying on its string
  summer: { w: 9, h: 14, seq: [0, 1, 2, 3], ms: 110 },               // a pinwheel spinning
  autumn: { w: 9, h: 12, seq: [0, 1, 2, 1], ms: 180, glow: [6, 6] }, // a paper lantern on a stick, its flame flickering
  winter: { w: 9, h: 12, seq: [0, 1, 2], ms: 160, glow: [4, 3] },    // a sparkler fizzing
};
/** Where a Muffle stands on a festival day (the table's host, a guest), or null. */
export const festivalSpot = (id) => (id === FEST_HOST.id ? FEST_HOST : GUESTS.find((g) => g.id === id) || null);
const MUFFLE_K = 2 / 3; // (the Muffles' outdoor size: habitat.js creatureScale)
const hash = (n) => { const s = Math.sin(n * 127.1 + 31.7) * 43758.5453; return s - Math.floor(s); };

/** The busier day's standing things (`out`, as festivalScene's): the cart, the decoration, what the guests hold. */
export function festivalExtras(out, { ctx, img, now = new Date(), t = performance.now() }) {
  const fest = festivalOf(now);
  if (!fest) return;
  const cart = img(`festival/treats_${fest.season}.png`);
  const frames = cart ? Math.max(1, Math.floor(cart.width / 32)) : 1;
  if (cart) out.push({ y: TREAT_CART.foot - 1, draw: () => ctx.drawImage(cart, (Math.floor(t / 520) % frames) * 32, 0, 32, cart.height, TREAT_CART.x - 16, TREAT_CART.foot - cart.height, 32, cart.height) });
  const decoArt = DECO_ART[fest.season], deco = img(`festival/${decoArt.name}.png`);
  if (deco) out.push({ y: decoArt.flat ? DECO.foot - deco.height : DECO.foot - 1, // (one laid on the grass: under whoever stands on it)
    draw: () => ctx.drawImage(deco, Math.round(DECO.x - deco.width / 2), DECO.foot - deco.height) });
  const held = img(`festival/held_${fest.season}.png`), hd = HELD[fest.season];
  if (held) for (const [i, g] of GUESTS.entries()) out.push({ y: g.y + 0.6, draw: () => {
    const f = hd.seq[Math.floor(t / hd.ms + i) % hd.seq.length];
    ctx.save();
    ctx.translate(Math.round(g.x), Math.round(g.y));
    ctx.scale(MUFFLE_K, MUFFLE_K);
    ctx.drawImage(held, f * hd.w, 0, hd.w, hd.h, 5, -11 - hd.h, hd.w, hd.h); // (in its right hand, at its side)
    ctx.restore();
  } });
}

/** The season falling over the square (festival/fall_<season>.png, 7 x 7 each: kinds 0 and 1 the same thing turned as it
 * tumbles, then a smaller one): `speed` how fast it falls, `sway` how far it drifts. Summer's fourth picture is a firefly:
 * after dark they glow over the square instead of the fluff. */
export const FALL = { spring: { speed: 0.8, sway: 12 }, summer: { speed: 0.45, sway: 16, firefly: 3 },
  autumn: { speed: 1.1, sway: 14 }, winter: { speed: 1, sway: 9 } };
const FIREWORK_GLOW = { spring: [255, 200, 225], summer: [255, 225, 150], autumn: [255, 190, 120], winter: [200, 220, 255] };

/** Over the whole scene, after the night's shade (so it stays bright): the season falling over the village all day, and
 * after dark a firework bursting over the rooftops now and then (firework_<season>.png, 5 frames of 21 x 21). `cam`: the
 * view's left edge in the world; `dark`: how dark it is; `fall`: false when the village's own snow is falling (theme.js).
 * Nothing moves with "reduce motion". */
export function festivalOverlay(ctx, { img, cam = 0, w = 320, h = 144, dark = 0, still = calm(), now = new Date(), t = performance.now(), fall: falls = true }) {
  const fest = festivalOf(now);
  if (!fest || still) return;
  const fall = falls && img(`festival/fall_${fest.season}.png`), how = FALL[fest.season], small = 7 * MUFFLE_K;
  if (fall && how.firefly != null && dark > 0.3) { // (summer evenings: fireflies drifting over the grass, blinking)
    for (let i = 0; i < 14; i++) {
      const lit = Math.sin(t / 700 + i * 1.7) + 0.3;
      if (lit <= 0) continue;
      const x = cam + (i * 97) % w + Math.sin(t / 1900 + i * 2.1) * 18, y = 70 + (i * 37) % 60 + Math.sin(t / 1300 + i * 1.3) * 8;
      glows(ctx, [[x + small / 2, y + small / 2, 10, 0.4 * lit]], dark, [255, 240, 150]);
      ctx.drawImage(fall, how.firefly * 7, 0, 7, 7, Math.round(x * 3) / 3, Math.round(y * 3) / 3, small, small);
    }
  } else if (fall) {
    const kinds = Math.min(3, Math.floor(fall.width / 7));
    for (let i = 0; i < 34; i++) {
      const speed = (8 + (i * 7) % 9) * how.speed;
      const y = ((t / 1000) * speed + i * 41) % (h + 12) - 8;
      const x = cam + (((i * 67 + Math.sin(t / 1100 + i) * how.sway + (t / 1000) * 3) % (w + 12)) + w + 12) % (w + 12) - 8;
      const kind = i % kinds === 0 ? Math.floor(t / 700 + i) % Math.min(2, kinds) : i % kinds;
      ctx.drawImage(fall, kind * 7, 0, 7, 7, Math.round(x * 3) / 3, Math.round(y * 3) / 3, small, small);
    }
  }
  const fw = dark > 0.3 && img(`festival/firework_${fest.season}.png`);
  if (fw) { // (two streams of bursts, out of step, so one is often opening as another fades)
    const FRAME = 130;
    for (const [every, off, lane] of [[1100, 0, 0], [1700, 600, 1]]) {
      const s = Math.floor((t - off) / every), f = Math.floor((t - off - s * every) / FRAME);
      if (f < 0 || f > 4) continue;
      const x = 320 + hash(s * 2 + lane) * 310, y = 1 + hash(s * 2 + lane + 7) * 24; // (over the market's roofs and the tavern's)
      if (f >= 1 && f <= 3) glows(ctx, [[x + 10, y + 10, 36, 0.55 - f * 0.1]], dark, FIREWORK_GLOW[fest.season]);
      ctx.drawImage(fw, f * 21, 0, 21, 21, Math.round(x), Math.round(y), 21, 21);
    }
  }
}

/** Is a tap at (x, y) on the festival's table (or the Muffle behind it)? */
export const festivalTap = (x, y, now = new Date()) => !!festivalOf(now) && Math.abs(x - TABLE.x) <= 19 && y >= TABLE.foot - 40 && y <= TABLE.foot + 2;

/** The festival's order card (ordercard.js): the season's three crops, 25 coins, and the season's lantern the first
 * time. `changed()`: after it's filled (the coins counter, the scene). */
export function openFestival({ changed = () => {} } = {}) {
  const game = getGame();
  const o = festivalOrder(game);
  if (!o) return null;
  const item = itemById(o.decor);
  const name = item ? t(item.name) : "";
  return openOrderCard({
    title: t(o.name),
    folk: FEST_HOST.id,
    wants: o.wants.map((w) => ({ key: w.crop.id, pic: (px) => cropIcon(w.crop, px), name: t(w.crop.name), n: w.n, have: w.have })),
    coins: o.coins,
    gift: o.gift && item ? { pic: `<img alt="" width="32" height="32" src="${DECOR}${o.decor}.png">`, name } : null,
    done: o.done,
    doneText: t("Filled. The next festival is next Sunday."),
    thanks: o.gift && item ? t("Thank you! The {0} is yours: it stands in your cottage.", name) : t("Thank you!"),
    give: () => {
      const r = fillFestival(game);
      if (typeof r === "string") return r;
      saveGame();
      changed();
      return r;
    },
  });
}
