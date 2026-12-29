// Drawing the Wellspring Trail and cave (prototype "glyph_cave"; glyphcave.js says where everything is, glyph.js how
// far the learner has got). habitat.js calls these as it draws the yard: the ground from the battle terrain, then the
// standing things sorted by their feet, then the light. Every picture here is hand-drawn (game-art/cave/, from
// game/art-src/cave/*.aseprite); the code only places them, picks a frame, and lays the light on.
//
// The cave is always dark: its own shade over everything in it, a little darker at the edges, then the blue light of
// the glyph (stronger as more words are known), its halo, the pool, the pillars' signs, the crystals, the lit tablets
// and the lit mini glyphs, and daylight from the way out. Outside on the trail the waystones and the cave mouth glow
// after dark like the village's lamps. With "reduce motion" the glyph doesn't pulse, the pool holds still and no motes
// rise.

import { TILE } from "./battlemap.js";
import { NIGHT_DARK } from "./daylight.js";
import { calm, glows } from "./daylight-ui.js";
import { GOAL, tabletLook } from "./glyph.js";
import { signStone } from "./newprops.js";
import { CAVE_MOUTH, CAVE_PILLARS, GLYPH_SIGN, GLYPH_STONE, HILL_ROCKS, MINI_SPOTS, NORTH_WAYSTONE, NOTCHES, POOL, TABLET_COLS, TABLET_ROW,
  STREAM, TABLET_TILES, TRAIL_PILLARS, TRAIL_WAYSTONES, WALL_ROWS, WATERFALL, WAY_OUT, footSpot } from "./glyphcave.js";

const CYAN = [110, 230, 255];
/** The glyph's pulse frame (0 normal, 1 bright, 2 dim), and its light's strength with it. */
const PULSE = [0, 1, 0, 2];
const pulseAt = (now) => (calm() ? 0 : PULSE[Math.floor(now / 450) % PULSE.length]);
const PULSE_LIGHT = [1, 1.2, 0.82];
/** The lit notch's cyan in each pulse frame (the stone's own "C": plans/wellspring_glyph.py PULSE). */
const NOTCH_LIT = ["#86fcff", "#c4feff", "#5fd0e8"];

/** A standing picture by its foot tile (as the props stand: the middle of its foot, its bottom on the row's). */
function standing(out, ctx, pic, p, sx = 0, sw = pic && pic.width, depth = 0) {
  if (!pic) return;
  const s = footSpot(p);
  out.push({ y: s.y - 1 + depth, draw: () => ctx.drawImage(pic, sx, 0, sw, pic.height, Math.round(s.x - sw / 2), s.y - pic.height, sw, pic.height) });
}

/** A waystone by its foot tile, lit or dark (newprops.js signStone: today's picture or the new word stone). */
const signAt = (out, ctx, img, p, lit) => { const s = footSpot(p); out.push({ y: s.y - 1, draw: () => signStone(ctx, img, { lit, x: s.x, foot: s.y }) }); };

/** The village: the waystone at the corner of the path north (always lit: it shows the way). */
export function northScene(out, { ctx, img }) {
  signAt(out, ctx, img, NORTH_WAYSTONE, true);
}

/** The trail: the four waystones (`lit`: how many are lit, in the path's order), the ruins' pillars, the cave mouth and
 * the rocks on the hill above it. */
export function trailScene(out, { ctx, img, lit = 0 }) {
  TRAIL_WAYSTONES.forEach((p, k) => signAt(out, ctx, img, p, k < lit));
  for (const p of TRAIL_PILLARS) standing(out, ctx, img("cave/pillar.png"), p);
  standing(out, ctx, img("cave/hill_rocks.png"), HILL_ROCKS);
  standing(out, ctx, img("cave/cave_mouth.png"), CAVE_MOUTH);
}
/** The trail's moving water (prototype "trail_waterfall"): the stream's flow, then the waterfall over it, drawn on the
 * ground just after the water tiles (`left`: the camera's left edge). With "reduce motion" both hold their first frame. */
export function trailWater(ctx, img, now, left = 0) {
  for (const [pic, p] of [[img("cave/stream.png"), STREAM], [img("cave/waterfall.png"), WATERFALL]]) {
    if (!pic) continue;
    const f = calm() ? 0 : Math.floor(now / p.ms) % p.frames;
    ctx.drawImage(pic, f * p.w, 0, p.w, p.h, Math.round(p.x - left), p.y, p.w, p.h);
  }
}
/** The trail's lights after dark (and the village's waystone): [x, y, radius, strength], cyan (habitat.js lays them on
 * with daylight-ui.js glows). */
export function trailLights({ village = false, lit = 0 } = {}) {
  const sign = (p) => { const s = footSpot(p); return [s.x, s.y - 20, 14, 0.45]; };
  if (village) return [sign(NORTH_WAYSTONE)];
  const m = footSpot(CAVE_MOUTH);
  // (the glow from deep inside, where the steps go down (the mouth's row 41 of 56), and its carved glyph (row 15))
  return [...TRAIL_WAYSTONES.slice(0, lit).map(sign), [m.x, m.y - 15, 18, 0.4], [m.x, m.y - 41, 8, 0.3]];
}

/** The cave's back wall, its tablets by how many of their words are known (`tablets`: glyph.js tabletShares, or none
 * yet: all dark). Drawn on the ground, before anything stands on it. */
export function caveWall(ctx, img, tablets = null) {
  const sheet = img("cave/cave_wall.png");
  if (!sheet) return;
  WALL_ROWS.forEach((row, r) => row.forEach((tile, c) => {
    let t = tile;
    if (r === TABLET_ROW && TABLET_TILES[tile]) {
      const k = TABLET_COLS.indexOf(c);
      t = TABLET_TILES[tile][tabletLook(tablets ? tablets[k] ?? null : 0)];
    }
    ctx.drawImage(sheet, t * TILE, 0, TILE, TILE, c * TILE, r * TILE, TILE, TILE);
  }));
}

/** Everything standing in the cave: the glyph on its dais (its pulse; `notches` chapters lit; `awake`: the Glyph Awakens
 * reached, its ring risen out of the stone and every letter on it lit: frames 4-6), the pillars, the pool,
 * the mini glyphs (`minis`: glyph.js miniGlyphs, each at its slot; `burst`: slot -> when a newly lit one's sparkle
 * began). */
export function caveScene(out, { ctx, img, now, notches = 0, minis = [], burst = {}, awake = false }) {
  const stone = img("cave/wellspring.png");
  if (stone) {
    const f = pulseAt(now), x0 = GLYPH_STONE.x - GLYPH_STONE.w / 2, y0 = GLYPH_STONE.y - GLYPH_STONE.h;
    out.push({ y: GLYPH_STONE.y - 1, draw: () => {
      ctx.drawImage(stone, (f + (awake ? 3 : 0)) * GLYPH_STONE.w, 0, GLYPH_STONE.w, GLYPH_STONE.h, x0, y0, GLYPH_STONE.w, GLYPH_STONE.h);
      ctx.fillStyle = NOTCH_LIT[f];
      for (const [nx, ny] of NOTCHES.slice(0, notches)) ctx.fillRect(x0 + nx, y0 + ny, 2, 1);
    } });
  }
  const pillar = img("cave/pillar.png");
  if (pillar) for (const p of CAVE_PILLARS) out.push({ y: p.y - 1, draw: () => ctx.drawImage(pillar, p.x - pillar.width / 2, p.y - pillar.height) });
  const pool = img("cave/pool.png");
  if (pool) {
    const f = calm() ? 0 : Math.floor(now / 650) % 2;
    out.push({ y: POOL.y - 20, draw: () => ctx.drawImage(pool, f * POOL.w, 0, POOL.w, POOL.h, POOL.x - POOL.w / 2, POOL.y - POOL.h, POOL.w, POOL.h) });
  }
  const mini = img("cave/mini_glyph.png");
  if (mini) for (const m of minis) {
    const s = MINI_SPOTS[m.slot];
    out.push({ y: s.y - 1, draw: () => {
      ctx.drawImage(mini, m.done ? 14 : 0, 0, 14, 20, s.x - 7, s.y - 20, 14, 20);
      const t0 = burst[m.slot];
      if (t0 && now - t0 < 2400 && !calm()) { // (newly lit: a few sparks rise from it)
        const k = (now - t0) / 2400;
        ctx.fillStyle = `rgba(196, 254, 255, ${(1 - k).toFixed(2)})`;
        for (let i = 0; i < 6; i++) ctx.fillRect(Math.round(s.x - 6 + ((i * 5) % 13)), Math.round(s.y - 14 - k * 22 - ((i * 7) % 9)), 1, 1);
      }
    } });
  }
}

/** The cave's light, over everything in it (the creature too): its dark, then the lights. `known` (out of GOAL) makes
 * the glyph's light stronger; `tablets` lights the tablets by their share; `minis` the mini glyphs. */
export function caveLight(ctx, { now, w, h, known = 0, tablets = null, minis = [] }) {
  ctx.save();
  ctx.globalCompositeOperation = "multiply"; // (dimmed and cooled, darker toward the edges)
  const shade = ctx.createRadialGradient(w / 2, h * 0.42, 10, w / 2, h * 0.42, w * 0.62);
  shade.addColorStop(0, "rgb(176, 184, 204)");
  shade.addColorStop(1, "rgb(92, 96, 107)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
  const pulse = PULSE_LIGHT[pulseAt(now)];
  const share = Math.min(1, known / GOAL);
  glows(ctx, [[GLYPH_SIGN.x, GLYPH_SIGN.y + 4, 80, (0.26 + 0.2 * share) * pulse]], NIGHT_DARK, [70, 170, 255]); // the glyph's light on the chamber
  glows(ctx, [[GLYPH_SIGN.x, GLYPH_SIGN.y - 2, 13, 0.22 * pulse]], NIGHT_DARK, [120, 240, 255]); // its halo
  glows(ctx, [[POOL.x, POOL.y - 12, 30, 0.32]], NIGHT_DARK, [60, 170, 230]); // the pool
  glows(ctx, CAVE_PILLARS.map((p) => [p.x, p.y - 27, 12, 0.3]), NIGHT_DARK, [100, 230, 255]); // the pillars' signs (their row 25 of 52)
  glows(ctx, [[280, 80, 16, 0.28], [8, 96, 16, 0.28], [38, 132, 16, 0.28], [296, 70, 16, 0.28], [24, 124, 16, 0.28], [72, 72, 16, 0.28]], NIGHT_DARK, [70, 150, 255]); // crystals
  const lit = [];
  TABLET_COLS.forEach((c, k) => { const s = tablets ? tablets[k] : 0; if (s > 0) lit.push([c * TILE + 8, TABLET_ROW * TILE + 8, 10, 0.1 + 0.12 * s]); });
  glows(ctx, lit, NIGHT_DARK, [90, 220, 255]); // the tablets, as their words are known
  glows(ctx, minis.map((m) => [MINI_SPOTS[m.slot].x, MINI_SPOTS[m.slot].y - 12, 9, m.done ? 0.32 * pulse : 0.06 + 0.14 * (m.total ? m.known / m.total : 0)]), NIGHT_DARK, CYAN);
  glows(ctx, [[WAY_OUT.x, WAY_OUT.y, 46, 0.22]], NIGHT_DARK, [255, 236, 200]); // daylight from the way out
  if (calm()) return;
  ctx.fillStyle = "rgb(196, 254, 255)"; // a few motes of light drifting up from the glyph
  for (const [mx, my] of [[148, 40], [171, 30], [163, 20], [142, 54], [181, 46], [155, 12]]) {
    const y = my - ((now / 160) % 12);
    if (y > 0) ctx.fillRect(mx, Math.round(y), 1, 1);
  }
}
