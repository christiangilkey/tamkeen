// El Testigo makes his own way out (prototype walk_in_ways; Chris, 2026-12-30: "The entrance to where Testigo runs to is not
// obvious at all ... it also clearly wasn't big enough to account for how big his sprite and character is"). In plain words:
// awake, he strides across the court to the canyon's wall, goes through it with his shoulder at his full size, and is gone in the
// dark behind it. What stays is ground, not a picture: a cleft in the rock, a little higher than he is, that one walks into. No page
// code; the drawing: bossplace-breach-draw.js.
import { KIND } from "./advcanyon.js";

const T = 16, clamp01 = (v) => Math.max(0, Math.min(1, v)), ease = (k) => { const u = clamp01(k); return u * u * (3 - 2 * u); };
/** How big he is standing, px: his limbs' feet and shoulders across (advboss-witness.js: hip and home, the drawn foot), and from the
 * front feet's soles up to the cap (its lift, the four blocks, the feet's own depth). */
export const SIZE = { w: 124, h: 142, up: 115, down: 27 };
/** The cleft, in tiles: `from` .. `to` are its rows clear all the way (nine, 144 px), one ragged row more above and below here and
 * there; `deep` into the rock. He walks on `foot` (px). */
export const CLEFT = { from: 20, to: 28, deep: 7, ragTop: [0, 1, 4], ragLow: [0, 2, 3], foot: 27.25 * T };
/** Seconds from its opening: he begins to wake, is up, is at the wall and through it, is gone, and the picture is back. */
export const BREACH = { wake: 0.1, up: 0.9, hit: 1.95, gone: 2.95, ends: 3.45, still: 0.6, lays: 0.7 }; // (`lays`: the ground under the rock is ready so long before, so that nothing else shows for a moment as it breaks)

/** Where he goes through: the court's side wall on the side of `flip`. `court`: map.canyon.court. {side, edge (px, the wall's face)}. */
export function planBreach(court, flip) { const side = flip ? 1 : -1, x = flip ? court.x0 + court.w : court.x0; return { side, col: flip ? x : x - 1, edge: x * T }; }
/** The cleft's tiles, [x, y]. */
export function cleftTiles(b) {
  const out = [];
  for (let d = 0; d < CLEFT.deep; d++) for (let y = CLEFT.from - 1; y <= CLEFT.to + 1; y++) if ((y >= CLEFT.from || CLEFT.ragTop.includes(d)) && (y <= CLEFT.to || CLEFT.ragLow.includes(d))) out.push([b.col + b.side * d, y]);
  return out;
}
/** Every tile that must be rock before he comes: the cleft and what stays standing round it. */
export const rockOf = (b) => { const out = []; for (let d = 0; d <= CLEFT.deep; d++) for (let y = CLEFT.from - 1; y <= CLEFT.to + 1; y++) out.push([b.col + b.side * d, y]); return out; };
/** The part of it that takes one through: its inner half, just what shines. Nobody walking along the court gets there by accident. */
export const mouthIn = (b) => ({ x: b.edge + b.side * 5.1 * T, y: 26 * T, hw: 1.7 * T, y1: CLEFT.from * T, y2: (CLEFT.to + 1) * T, to: { x: b.side, y: 0 } });
/** Where he is, `o` seconds in: {x, y, k (0 .. 1 of the whole way)}; `from`: where he stood. */
export function strides(b, from, o) {
  const wall = { x: b.edge - b.side * (SIZE.w / 2 - 6), y: CLEFT.foot }, end = { x: b.edge + b.side * (CLEFT.deep * T + SIZE.w / 2 + 8), y: CLEFT.foot };
  if (o < BREACH.hit) { const k = clamp01((o - BREACH.up) / (BREACH.hit - BREACH.up)), u = k * k * (2 - k); return { x: from.x + (wall.x - from.x) * u, y: from.y + (wall.y - from.y) * Math.min(1, u * 1.6), k: u * 0.7 }; } // (faster and faster)
  const u = clamp01((o - BREACH.hit) / (BREACH.gone - BREACH.hit)); return { x: wall.x + (end.x - wall.x) * u, y: CLEFT.foot, k: 0.7 + 0.3 * u };
}
/** What the picture keeps to while it plays: him, the wall as it breaks (it shakes), and back to the creature. Null once it is over. */
export function eye(b, from, o, me) {
  if (o >= BREACH.ends) return null;
  const mix = (p, q, k) => ({ x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k }), at = strides(b, from, Math.min(o, BREACH.hit)), him = { x: at.x + b.side * 16, y: at.y - 40 }, wall = { x: b.edge + b.side * 14, y: CLEFT.foot - 44 };
  if (o < BREACH.up) return mix(me, him, ease(o / 0.6));
  if (o < BREACH.hit) return mix(him, wall, ease((o - BREACH.up) / (BREACH.hit - BREACH.up) * 1.8 - 0.8));
  if (o < BREACH.gone) { const k = clamp01(1 - (o - BREACH.hit) / 0.45) * 5; return { x: wall.x + Math.sin(o * 71) * k, y: wall.y + Math.cos(o * 93) * k }; }
  return mix(wall, me, ease((o - BREACH.gone) / (BREACH.ends - BREACH.gone)));
}
/** The rock's kinds (advcanyon.js KIND) after the cleft is open: new faces above it. Written into the area's own list (bossplaces.js canyonRows
 * made it), so that a kept run holds only what changed. */
export function kindsAfter(out, open, cols, b) {
  for (let d = 0; d <= CLEFT.deep + 1; d++) for (let y = CLEFT.from - 5; y <= CLEFT.to + 2; y++) { const x = b.col + b.side * d, i = y * cols + x; out[i] = open(i) ? KIND.open : [1, 2, 3].some((k) => open(i + k * cols)) ? KIND.face : KIND.top; }
}
