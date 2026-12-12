// Drawing Lantern Cove (prototype "lantern_cove"; glyphcove.js says where everything is). habitat.js calls these as it
// draws the yard: the ground from the battle terrain (coveMap), then the standing things sorted by their feet, then the
// light. Every house is hand-drawn (game-art/cove/, from game/art-src/cove/*.aseprite, each export matching its plan in
// game/art-src/glyph/plans/cove_houses.py): two frames for the houses with windows (by day; lit from inside at night).
//
// The lighthouse is dark until the glyph's chapter 2, The Lantern Tower (1,000 known words). Lit, its lamp glows by day
// and after dark its beam sweeps slowly over the bay. On the first visit after the chapter, the moment: a spark climbs
// the tower, the lamp catches, the beam sweeps once round. With "reduce motion" the beam holds still and the moment is
// skipped.
//
// The cove alive (prototype "cove_life"; the owner's Decision 5, 2026-12-12): smoke from the chimneys (thicker in the
// evening and in autumn and winter), the boat bobbing at its mooring with ripples round it, the waves washing up the
// beach and drawing back, gulls over the bay and on the fish rack, and the long house's waterwheel turning (its own picture since 2026-12-12, drawn still
// without the prototype). With "reduce motion" all of it holds still.

import { feature } from "../prototype.js";
import { calm, glows } from "./daylight-ui.js";
import { seasonOf } from "./farm.js";
import { COVE_PIECES, LIGHTHOUSE, SHORE, chimneyTops } from "./glyphcove.js";

/** The long house's waterwheel (game-art/cove/waterwheel.png, 4 frames of 27 x 27, each 1/32 of a turn on: its 8
 * spokes make the 4 a loop), drawn over the house at picture px (52, 26). It stands still unless the cove is alive
 * (prototype "cove_life") and reduce motion is off. */
/** The washing on the line blowing in the wind (prototype "cove_life", idea C; a piece's `sway` frames): still, a breath, a gust. */
export const SWAY = { order: [0, 1, 2, 1], ms: 300 };
export const WHEEL = { on: "long_house", dx: 52, dy: 26, size: 27, frames: 4, ms: 180 };

/** The gulls (prototype "cove_life", idea E; game-art/cove/gull.png: 4 frames of 12 x 8, wings up, wings down,
 * sitting, calling; facing right): two circle the bay by day, a third flies in now and then to sit on the fish rack's
 * top bar (cove px 30; `perch` its picture's top-left) and call, then flies off. At night they all rest on the rack;
 * with reduce motion one sits there still. */
export const GULLS = { w: 12, h: 8, flap: 160, circle: { x: 596, y: 36, rx: 36, ry: 12, ms: 16000 }, perch: { x: 500, y: 22 }, visit: 26000, call: 5200 };

/** Windows lit from this much dark on (the evening; daylight.js darkAt). */
const LIT_FROM = 0.2;
/** When in the lighting moment (glyphrewards.js MOMENT_MS.lighthouse) the lamp catches (0..1). */
const CATCH = 0.55;

/** Everything standing in the cove: each hand-drawn house by its foot (its windows lit after dark),
 * and the lighthouse (`lit`: the chapter reached; `k`: how far through its moment, 1 when done). */
export function coveScene(out, { ctx, img, dark = 0, lit = false, k = 1, now = 0 }) {
  const night = dark >= LIT_FROM;
  const life = feature("cove_life"), still = calm();
  for (const p of COVE_PIECES) {
    const pic = img(`cove/${p.id}.png`);
    if (!pic) continue;
    const frame = p.sway ? (life && !still ? SWAY.order[Math.floor(now / SWAY.ms) % SWAY.order.length] : 0) : p.frames === 2 && night ? 1 : 0; // (the washing blowing: SWAY)
    const afloat = life && p.id === "boat";
    const dy = afloat && !still ? Math.floor(now / 900) % 2 : 0; // (a pixel up and down at its mooring)
    if (afloat && !still) out.push({ y: p.y - 2, draw: () => ripples(ctx, p, now) });
    out.push({ y: p.y - 1, draw: () => ctx.drawImage(pic, frame * p.w, 0, p.w, p.h, Math.round(p.x - p.w / 2), p.y - p.h + dy, p.w, p.h) });
    const wheel = p.id === WHEEL.on && img("cove/waterwheel.png");
    if (wheel) {
      const f = life && !still ? Math.floor(now / WHEEL.ms) % WHEEL.frames : 0, S = WHEEL.size;
      out.push({ y: p.y - 0.9, draw: () => ctx.drawImage(wheel, f * S, 0, S, S, Math.round(p.x - p.w / 2) + WHEEL.dx, p.y - p.h + WHEEL.dy, S, S) });
    }
  }
  if (life) {
    const thick = night || ["autumn", "winter"].includes(seasonOf());
    for (const c of chimneyTops()) out.push({ y: c.foot - 0.5, draw: () => smoke(ctx, c, now, thick, still) });
    out.push({ y: -1, draw: () => waves(ctx, now, still) }); // (on the sand, under everything standing)
    const gpic = img("cove/gull.png");
    if (gpic) gulls(out, ctx, gpic, now, still || dark >= 0.35);
  }
  const tower = img("cove/lighthouse.png");
  if (tower) {
    const on = lit && k >= CATCH;
    const L = LIGHTHOUSE;
    out.push({ y: L.y - 24, draw: () => { // (sorted by its plinth's foot, not the rock's: the keeper on the rock stands in front)
      ctx.drawImage(tower, on ? L.w : 0, 0, L.w, L.h, Math.round(L.x - L.w / 2), L.y - L.h, L.w, L.h);
      if (lit && k < CATCH && !calm()) { // the moment: a spark climbs the tower to the lamp
        const t = k / CATCH, y = Math.round(L.y - 18 - t * (L.y - 18 - L.lamp.y));
        ctx.fillStyle = (Math.floor(now / 90) % 2) ? "#fff0b8" : "#f8c868";
        ctx.fillRect(L.lamp.x - 1, y, 2, 2);
      }
    } });
  }
}

/** One gull, its picture's top-left at x, y; flipped to face left. */
function gull(ctx, pic, frame, x, y, left) {
  const { w, h } = GULLS;
  x = Math.round(x); y = Math.round(y);
  if (!left) { ctx.drawImage(pic, frame * w, 0, w, h, x, y, w, h); return; }
  ctx.save();
  ctx.translate(x + w, y);
  ctx.scale(-1, 1);
  ctx.drawImage(pic, frame * w, 0, w, h, 0, 0, w, h);
  ctx.restore();
}

/** The gulls of the bay (GULLS): circling and visiting the rack, or (`resting`: night, or reduce motion) one sitting
 * still on it. Fliers are drawn over everything; the one on the rack just in front of it. */
function gulls(out, ctx, pic, now, resting) {
  const P = GULLS.perch, sitY = 51.5; // (the fish rack's foot is cove y 52)
  if (resting) { out.push({ y: sitY, draw: () => gull(ctx, pic, 2, P.x, P.y, false) }); return; }
  const flap = Math.floor(now / GULLS.flap) % 2;
  const C = GULLS.circle;
  for (const [phase, grow] of [[0, 0], [0.45, 6]]) {
    const a = (now / C.ms + phase) * Math.PI * 2;
    const x = C.x + Math.cos(a) * (C.rx + grow) - GULLS.w / 2, y = C.y + Math.sin(a) * (C.ry + grow / 3) - GULLS.h / 2;
    out.push({ y: 1000, draw: () => gull(ctx, pic, (flap + (grow ? 1 : 0)) % 2, x, y, Math.sin(a) > 0) }); // (moving left when sin > 0)
  }
  const t = (now % GULLS.visit) / 1000; // (in, 0-3 s; sitting, 3-20 s; off, 20-23 s; away till 26 s)
  const ease = (k) => k * k * (3 - 2 * k);
  if (t < 3) {
    const k = ease(t / 3);
    out.push({ y: 1000, draw: () => gull(ctx, pic, flap, 640 + (P.x - 640) * k, 2 + (P.y - 2) * k - Math.sin(k * Math.PI) * 10, true) });
  } else if (t < 20) {
    const calling = (now % GULLS.call) < 400;
    out.push({ y: sitY, draw: () => gull(ctx, pic, calling ? 3 : 2, P.x, P.y, false) });
  } else if (t < 23) {
    const k = ease((t - 20) / 3);
    out.push({ y: 1000, draw: () => gull(ctx, pic, flap, P.x + (440 - P.x) * k, P.y + (-14 - P.y) * k, true) });
  }
}

/** A thread of smoke from a chimney (as the village's, habitat.js): puffs rising, drifting and fading; more of them
 * and thicker when `thick`; still puffs with "reduce motion". */
function smoke(ctx, c, now, thick, still) {
  const n = thick ? 6 : 4, a0 = thick ? 0.7 : 0.5;
  for (let i = 0; i < n; i++) {
    const k = still ? (i + 0.5) / n : ((now / 2600) + i / n) % 1;
    ctx.fillStyle = `rgba(230, 226, 236, ${(a0 * (1 - k)).toFixed(2)})`;
    const px = Math.round(c.x + Math.sin(k * 5 + i) * 2 + k * 8), py = Math.round(c.y - 1 - k * 26), r = 1 + Math.round(k * 3);
    ctx.fillRect(px - r, py - r + 1, r * 2, r * 2 - 2);
    ctx.fillRect(px - r + 1, py - r, r * 2 - 2, r * 2);
  }
}

/** Rings of ripples round the moored boat: short light dashes at its waterline, sliding out and fading. */
function ripples(ctx, p, now) {
  for (let r = 0; r < 2; r++) {
    const k = ((now / 2400) + r / 2) % 1;
    const half = Math.round(p.w / 2 + 1 + k * 8), wide = Math.round(8 + k * 14);
    ctx.fillStyle = `rgba(214, 240, 255, ${(0.7 * (1 - k)).toFixed(2)})`;
    ctx.fillRect(p.x - half - 3, p.y - 4, 3, 1); // (off the stern and the bow)
    ctx.fillRect(p.x + half, p.y - 4, 3, 1);
    ctx.fillRect(p.x - wide, p.y + 1 + Math.round(k * 2), 5, 1); // (below the hull)
    ctx.fillRect(p.x + wide - 5, p.y + 1 + Math.round(k * 2), 5, 1);
  }
}

/** The waves at the beach's edge (glyphcove.js SHORE): a line of foam washing up the sand and drawing back, a fainter
 * one behind it, and the wet sand it leaves darker for a moment. */
function waves(ctx, now, still) {
  const s = still ? 0.5 : (Math.sin(now / 1500) + 1) / 2; // (0: drawn back, 1: as far up the sand as it comes)
  const x0 = SHORE.x - Math.round(s * SHORE.reach);
  const wob = (y, t) => Math.round(Math.sin(y * 0.45 + t) * 1.2);
  const t = still ? 0 : now / 1100;
  ctx.fillStyle = `rgba(120, 92, 60, ${(0.22 * (1 - s)).toFixed(2)})`; // (the wet sand, as the wave draws back)
  for (let y = SHORE.y0; y <= SHORE.y1; y += 2) ctx.fillRect(SHORE.x - SHORE.reach + wob(y, t), y, SHORE.reach - Math.round(s * SHORE.reach), 2);
  ctx.fillStyle = "rgba(244, 250, 255, 0.85)";
  for (let y = SHORE.y0; y <= SHORE.y1; y++) ctx.fillRect(x0 + wob(y, t), y, 2, 1);
  ctx.fillStyle = "rgba(244, 250, 255, 0.35)";
  for (let y = SHORE.y0; y <= SHORE.y1; y += 2) ctx.fillRect(x0 + 3 + wob(y, t + 1.3), y, 1, 1);
}

/** The beam's direction (radians, 0 = east, sweeping round), slow and steady; still with "reduce motion". */
export const beamAngle = (now) => (calm() ? Math.PI : (now / 9000) * Math.PI * 2);

/** The cove's lights after dark (and the lighthouse's lamp and beam whenever it is lit): the houses' windows, the
 * keeper's window, the lamp's glow, the beam over the bay; during the moment, the beam sweeping once round. */
export function coveLights(ctx, { dark = 0, lit = false, k = 1, now = 0 }) {
  if (dark >= LIT_FROM) {
    const windows = [];
    for (const p of COVE_PIECES) if (p.frames === 2) for (const [wx, wy] of p.glows) windows.push([p.x - p.w / 2 + wx + 0.5, p.y - p.h + wy + 0.5, 12, 0.5, p.y + 3]); // (+ the ground in front: its pool of light, prototype "hd_lighting")
    if (lit) windows.push([LIGHTHOUSE.window.x, LIGHTHOUSE.window.y, 12, 0.5]);
    glows(ctx, windows, dark);
  }
  if (!lit || k < CATCH) return;
  const L = LIGHTHOUSE.lamp;
  const moment = k < 1;
  // by day the lamp only glows softly; after dark (or during the moment) its glow and beam are strong
  const strength = Math.max(moment ? 0.55 : 0, Math.min(0.55, dark));
  glows(ctx, [[L.x, L.y + 2, 26, 0.8]], Math.max(0.18, strength));
  if (!(strength > 0)) return;
  const a = moment ? Math.PI + ((k - CATCH) / (1 - CATCH)) * Math.PI * 2 : beamAngle(now);
  const len = 300, spread = 0.16;
  const ex = Math.cos(a), ey = Math.sin(a) * 0.35; // (flattened: the beam lies over the bay, seen from above)
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const g = ctx.createLinearGradient(L.x, L.y, L.x + ex * len, L.y + ey * len);
  g.addColorStop(0, `rgba(255, 230, 160, ${(0.55 * strength / 0.55).toFixed(3)})`);
  g.addColorStop(1, "rgba(255, 230, 160, 0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(L.x, L.y - 2);
  ctx.lineTo(L.x + Math.cos(a - spread) * len, L.y - 2 + Math.sin(a - spread) * 0.35 * len - 26);
  ctx.lineTo(L.x + Math.cos(a + spread) * len, L.y - 2 + Math.sin(a + spread) * 0.35 * len + 26);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
