// The fishing spots in Adventure's new look (prototype "fish_new_look"; the owner, 2026-12-28: "The water and tiles and
// assets should be reflected in the fishing game as well"). DRAWING ONLY: the spot's map, its props, where one casts,
// where the fish swim and what bites are pondscenes.js's and fishing.js's as ever. The ground is softground.js's (bent
// borders, the new pictures of web/game-art/battle/surface), the water newwater.js's, both laid once for this one still
// view: a picture a frame of the water's loop, so nothing is worked out while one fishes.
//
// To change the look: WHERE (which spots have it), EDGE and DARK (the fish shadows), GLOW (the water after dark), POSTS.
// Another ground: other files of the same names in battle/surface. Another water: newwater.js RAMPS.

import { feature } from "../prototype.js";
import * as BM from "./battlemap.js";
import { BITS, EDGE as RIM, TALL, extras, grounds, isCave, needs, paint, patches, softPlan, surfacesOf, texture, tuftsFor } from "./softground.js";
import { standIn } from "./newprops.js";
import { FRAME_MS, LOOP, bake, banks, finish, ring, waterShow } from "./newwater.js";
import { worldOf } from "./softwater.js";
import { SPOT_H, SPOT_LIFT, SPOT_W } from "./pondscenes.js";

/** The spots that have the new look with "fish_new_look" alone; "new_ground" gives it to all six. */
export const WHERE = new Set(["tide"]);
/** The spot's things that have a new picture of the same size (newprops.js; props_2 of 2026-12-28): today's -> the new one. */
const WEARS = { "battle/terrain/prop_tree_birch.png": "battle/props/tree_birch.png", "battle/terrain/prop_bush_flower.png": "battle/props/bush_flower.png" };
/** What stands in the water besides the props, scene px (its foot): the dock's three legs (fishing-ui.js DOCK). */
const POSTS = [[5, 126], [38, 126], [74, 126]];
const EDGE = { colour: "#8fd3ff", day: 0.6, night: 0.5 }; // (a fish shadow's thin light rim: so it shows on light and dark swells alike, and after dark)
const GLOW = 0.6; // (how bright foam, glints and the line of light stay in the darkest night)

export const newLookAt = (id) => feature("new_ground") || (WHERE.has(id) && feature("fish_new_look"));

/** The spot with its new pictures, each thing where it stood. */
export const dressed = (spot, snow = false) => ({ ...spot, props: spot.props.map((q) => {
  const id = (q.art.match(/^battle\/terrain\/prop_(\w+)\.png$/) || [])[1], piece = id && !q.crop && !q.fw && !q.anim ? standIn({ id, was: q.was, x: Math.round(q.x / 16), y: Math.round(q.y / 16), flip: q.flip }, { art: q.art }, snow) : null; // (prototype new_ground: the approved pieces, their foot where it was)
  if (piece) return { ...q, art: piece.file, y: q.y + piece.under, shade: piece.shade, cap: piece.cap };
  if (q.art === "cove/round_house.png" && feature("new_ground")) return { ...q, art: `village/round_house${snow ? "_snow" : ""}.png`, fw: 48, y: q.y + 3 }; // (the new one: 48 x 51, three rows of shadow)
  return WEARS[q.art] ? { ...q, art: WEARS[q.art] } : q;
}) });

/** The new look of spot `id`, whose ground is `map`; null: the spot is drawn as it was. */
export function pondLook(id, map, spot) {
  if (!newLookAt(id)) return null;
  if (id === "stone") map = { ...map, theme: "cave" }; // (the Crystal grotto: its walls are natural rock)
  const plan = softPlan(map, BM, true), files = [BITS], large = (t) => surfacesOf(t, isCave(map)), all = [...needs(plan), ...extras(plan)], tufts = tuftsFor(plan);
  files.push(...tufts);
  plan.dry = true; // (the water is newwater.js's: no foam or shore of the old one)
  plan.anim = plan.anim.map((a, k) => a && plan.fam[k] !== "water");
  for (const t of all) files.push(...(large(t) || [BM.SHEETS[t].fill]));
  const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  const show = waterShow({ canvas });
  let land = null, world = null, sea = null, seaRain = false, job = null, bad = false, fish = [], outline = [], hole = null, moon = null;

  const dataOf = (pic) => { const g = canvas(pic.width, pic.height).getContext("2d", { willReadFrequently: true }); g.drawImage(pic, 0, 0); return g.getImageData(0, 0, pic.width, pic.height); };
  /** The ground onto `g` (once worked out it is kept). False until its pictures are in: the old ground is drawn then. */
  function ground(g, img) {
    if (bad || files.some((f) => !img[f])) return false;
    try {
      if (!land) {
        const tex = { [BITS]: dataOf(img[BITS]) };
        for (const t of all) { const l = large(t); tex[t] = l ? texture(t, { fill: dataOf(img[l[0]]), two: l[1] ? dataOf(img[l[1]]) : null, snap: true }) : texture(t, { fill: dataOf(img[BM.SHEETS[t].fill]), snap: true }); }
        if (tufts.length) tex[TALL] = Object.fromEntries(tufts.map((f) => [f.match(/tufts_(\w+)/)[1], dataOf(img[f])]));
        world = worldOf({ map, BM, plan, tex });
        world.bottom = world.under(patches(plan.seed, -2, SPOT_LIFT - 2, SPOT_W + 4, SPOT_H + 4));
        world.posts = [...POSTS, ...(spot.props || []).filter((q) => /mooring_post/.test(q.art)).map((q) => [q.x, q.y - 1])].map(([x, y]) => ({ x, y: y + SPOT_LIFT, r: 5 }));
        const out = new ImageData(SPOT_W, SPOT_H);
        paint(plan, tex, 0, SPOT_LIFT, SPOT_W, SPOT_H, 0, out.data, grounds(plan, -RIM, SPOT_LIFT - RIM, SPOT_W + 2 * RIM, SPOT_H + 2 * RIM));
        banks(world, 0, SPOT_LIFT, SPOT_W, SPOT_H, out.data);
        sea = finish(bake(world, 0, SPOT_LIFT, SPOT_W, SPOT_H, out.data, null, 1)); // (its first frame now, the loop bit by bit: water)
        land = out;
      }
      g.putImageData(land, 0, 0);
      hole = null;
      return true;
    } catch (e) { bad = true; console.warn("new pond:", e); return false; } // (the pond as it was, never a black one)
  }
  const placed = (p) => ({ ...p, y0: 0 }); // (from the map's px to the scene's)
  let piece = null;
  /** The water of this moment, over the ground and under all that stands there. */
  function water(ctx, now, { still = false, rain = false } = {}) {
    fish = []; outline = [];
    if (!land || !sea) return;
    if (!piece || piece.data !== sea.data) piece = placed(sea);
    if (!still && !job && (sea.n < LOOP || seaRain !== rain)) { const wet = rain; job = { wet, it: bake({ ...world, rain }, 0, SPOT_LIFT, SPOT_W, SPOT_H, land.data, null, LOOP) }; }
    if (job) { const r = job.it.next(); if (r.done) { if (r.value) { sea = r.value; seaRain = job.wet; piece = placed(sea); } job = null; } }
    show.draw(ctx, [piece], now, { still });
  }
  /** A fish shadow, told as it is drawn: `bars` its columns [x, y, height], `alpha` how far it has faded in. */
  const seen = (bars, alpha) => { fish.push({ bars, alpha }); };
  /** Once all are drawn: one thin light edge round them, so fish that swim together share it. */
  function rims(ctx) {
    const on = new Map(), edge = new Map(); // (pixel -> how far its fish has faded in)
    for (const q of fish) for (const [x, y, h] of q.bars) for (let j = 0; j < h; j++) { const k = (y + j) * 1024 + x; on.set(k, Math.max(on.get(k) || 0, q.alpha)); }
    for (const [k, a] of on) for (const d of [1, -1, 1024, -1024]) if (!on.has(k + d)) edge.set(k + d, Math.max(edge.get(k + d) || 0, a));
    outline = [...edge].map(([k, a]) => [k % 1024, Math.floor(k / 1024), a]); line(ctx, EDGE.day);
  }
  function line(ctx, a) {
    const was = ctx.globalAlpha; ctx.fillStyle = EDGE.colour;
    for (const [x, y, k] of outline) { ctx.globalAlpha = k * a; ctx.fillRect(x, y, 1, 1); }
    ctx.globalAlpha = was;
  }
  /** After the light: the water's foam and glints and the fishes' rims, pale over the dark (`share`: how dark, 0 to 1).
   * `cut(g)` draws all that stands before the water, so nothing shines through it, and says whether that
   * was all of it (a picture may still be on its way). */
  function after(ctx, share, cut) {
    if (!piece || !land || !(share > 0.05)) return;
    if (!moon) moon = canvas(SPOT_W, SPOT_H).getContext("2d");
    let front = hole; if (!front) { front = canvas(SPOT_W, SPOT_H); if (cut(front.getContext("2d"))) hole = front; } // (kept once all of it is there)
    const g = moon; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, SPOT_W, SPOT_H);
    show.glow(g, [piece], 1);
    g.globalCompositeOperation = "destination-out"; g.drawImage(front, 0, 0);
    for (const q of fish) { g.globalAlpha = q.alpha; for (const [x, y, h] of q.bars) g.fillRect(x, y, 1, h); g.globalAlpha = 1; }
    g.globalCompositeOperation = "source-over";
    const k = Math.min(1, share); ctx.save(); ctx.globalAlpha = GLOW * k; ctx.drawImage(g.canvas, 0, 0); ctx.restore();
    line(ctx, EDGE.night * k);
  }
  /** The rings that go out from the float at (x, y); quicker when a fish pulls at it. */
  function float(ctx, x, y, now, { still = false, taut = false } = {}) {
    const t = still ? 5 : Math.floor(now / (taut ? FRAME_MS / 2 : FRAME_MS)) % 12;
    for (const [from, c] of [[0, "#c7dcd0"], [6, "#8ff8e2"]]) {
      const k = (t + from) % 12; if (still && from) continue;
      ctx.fillStyle = c;
      for (const [dx, dy, part] of ring(5 + k * 0.6)) if (k < 6 || (k < 9 ? part % 3 : part & 1)) ctx.fillRect(Math.round(x) + dx, Math.round(y) + 1 + dy, 1, 1);
    }
  }
  return { plan, files, ground, water, seen, rims, after, float, show, get loop() { return sea ? sea.n : 0; }, get world() { return world; } };
}
