// The stone figure's way through the canyon wall, drawn (rules: bossplace-breach.js; prototype walk_in_ways). The cleft itself is the
// canyon's own ground and rock; here are the dark in it, the warm light that falls out of it, his two eyes now and then, the broken
// blocks at its sides (the canyon's own), his footprints, and the stones that fly as he goes through.
import { calm as still } from "./daylight-ui.js";
import { zoneThing } from "./zonethings.js";
import { BREACH, CLEFT, cleftTiles, strides } from "./bossplace-breach.js";

const T = 16, R = Math.round, INK = "46, 34, 47", GOLD = "251, 185, 84", clamp = (v) => Math.max(0, Math.min(1, v));
const roll = (a, b) => { let h = Math.imul(a * 374761393 + b * 668265263 + 7, 1274126177); h ^= h >>> 13; return ((Math.imul(h, 1103515245) >>> 8) & 1023) / 1023; };
const Y0 = (CLEFT.from - 1) * T, Y1 = (CLEFT.to + 2) * T;
/** Only what lies before the cleft's end is drawn: the rock behind it hides the rest. */
export function within(g, b) { const end = b.edge + b.side * CLEFT.deep * T; g.beginPath(); if (b.side > 0) g.rect(end - 4000, -4000, 4000, 9000); else g.rect(end, -4000, 4000, 9000); g.clip(); }
/** Broken blocks, [px out of the wall's face (minus: into the cleft), y, which picture, size]: heaps at both sides, crumbs before it. */
const HEAPS = [[5, Y0 + 14, 0, 1], [16, Y0 + 24, 1, 1], [-9, Y0 + 20, 1, 1], [-24, Y0 + 16, 0, 1], [27, Y0 + 10, 0, 1], [6, Y1 - 2, 1, 1], [19, Y1 - 10, 0, 1], [-10, Y1 - 4, 0, 1], [-27, Y1 - 12, 1, 1], [32, Y1 - 1, 1, 1]];
/** His two eyes in the dark, now and then. */
function eyes(g, s, end, now) {
  if (still() || (now % 5200) < 1900 && (now % 5200) > 160 && Math.abs((now % 5200) - 1100) > 60) for (const dy of [-7, 7]) { const x = R(end - s * 13 + dy), y = R(CLEFT.foot - 78); g.fillStyle = `rgba(${GOLD}, 0.35)`; g.fillRect(x - 4, y - 3, 9, 7); g.fillStyle = "#fbb954"; g.fillRect(x - 3, y - 1, 7, 3); g.fillStyle = "#fbff86"; g.fillRect(x - 1, y - 1, 3, 3); }
}
/** Dust that drifts out of it. */
function dust(g, s, end, wide, t) {
  for (let k = 0; k < 14; k++) { const u = (t / 5200 + roll(k, 5)) % 1, x = end - s * u * (wide + 46), y = CLEFT.foot - 8 - roll(k, 6) * 62 - u * 10, z = 4 + u * 9; g.fillStyle = `rgba(171, 148, 122, ${0.26 * Math.min(1, u * 4) * (1 - u)})`; g.beginPath(); g.ellipse(R(x), R(y), z * 1.5, z, 0, 0, Math.PI * 2); g.fill(); } // (dust drifting out)
}
/** PixelLab's broken rock, back to front: [picture, px out of the wall's face, y, turned round]. */
const ROCKS = [["block_wedge", -20, Y0 + 15, false], ["block_big", -6, Y0 + 17, true], ["rubble_heap", 14, Y0 + 24, false], ["stone_2", 46, Y0 + 22, false], ["stone_1", 54, Y0 + 30, false], ["block_wedge", -22, Y1 - 9, true], ["block_big", -8, Y1 - 5, false], ["rubble_heap", 16, Y1 + 1, true], ["stone_3", 50, Y1 - 6, false], ["stone_1", 40, Y1 + 6, true]];
export function cleft(g, p, now, want) {
  const b = p.breach; if (!b.broken) return;
  const s = b.side, t = still() ? 0 : now, end = b.edge + s * CLEFT.deep * T, wide = CLEFT.deep * T;
  for (const [x, y] of cleftTiles(b)) for (let k = 0; k < 4; k++) { // (darker and darker, till nothing is to be seen)
    const X = x * T + k * 4, d = clamp(((X + 2 - b.edge) * s) / wide); g.fillStyle = `rgba(${INK}, ${Math.min(1, 0.12 + 1.02 * d * d)})`; g.fillRect(X, y * T, 4, T); }
  const beat = still() ? 0.9 : 0.82 + 0.18 * Math.sin(now / 700);
  g.save(); g.beginPath(); for (const [x, y] of cleftTiles(b)) g.rect(x * T, y * T, T, T); g.rect(s > 0 ? b.edge - 110 : b.edge, Y0 - 10, 110, Y1 - Y0 + 20); g.clip();
  for (const [out, r, a] of [[-4.6, 84, 0.75], [-2.4, 74, 0.4], [1, 92, 0.3]]) { const x = b.edge - s * out * T, y = CLEFT.foot - 6, q = g.createRadialGradient(x, y, 2, x, y, r); q.addColorStop(0, `rgba(${GOLD}, ${a * beat})`); q.addColorStop(0.5, `rgba(${GOLD}, ${a * 0.42 * beat})`); q.addColorStop(1, `rgba(${GOLD}, 0)`); g.save(); g.translate(0, y * 0.45); g.scale(1, 0.55); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); } // (the court's evening light, along the ground)
  g.restore();
  // (PixelLab's broken rock, 2026-12-30: two heaps, whole blocks and wedges, crumbs before them; till it is in, the canyon's own blocks)
  if (ROCKS.every(([name]) => want(`adventure/things/zone/${name}.png`))) { for (const [name, out, y, turn] of ROCKS) { const x = R(b.edge - s * out), w = name === "rubble_heap" ? 58 : name[0] === "s" ? 8 : 20; g.fillStyle = `rgba(${INK}, 0.4)`; g.fillRect(x - (w >> 1), R(y) - 2, w, 4); zoneThing(g, want, name, x, R(y), 0, turn !== s < 0); } eyes(g, s, end, now); if (t) dust(g, s, end, wide, t); return; }
  const im = want("battle/terrain/prop_fallen_block.png");
  for (const [out, y, look] of HEAPS) { const x = R(b.edge - s * out); g.fillStyle = `rgba(${INK}, 0.4)`; g.fillRect(x - 8, R(y) - 2, 17, 4); if (im) g.drawImage(im, look * 16, 0, 16, 16, x - 8, R(y) - 15, 16, 16); else { g.fillStyle = "#9e4539"; g.fillRect(x - 6, R(y) - 10, 12, 10); } }
  for (let k = 0; k < 16; k++) { const x = R(b.edge - s * (roll(k, 1) * 64 - 20)), y = R(Y0 + 12 + roll(k, 2) * (Y1 - Y0 - 18)), z = 2 + R(roll(k, 3) * 2); g.fillStyle = `rgba(${INK}, 0.5)`; g.fillRect(x, y + z - 1, z + 1, 2); g.fillStyle = k % 3 ? "#9e4539" : "#cd683d"; g.fillRect(x, y, z, z - 1); }
  eyes(g, s, end, now); if (t) dust(g, s, end, wide, t);
}
/** The dark at the cleft's end, over him: he goes into it, and is gone. */
export function dark(g, b) { for (let k = 0; k < 14; k++) { const a = Math.min(1, ((k + 1) / 11) ** 1.6), x = b.edge + b.side * (CLEFT.deep * T - 56 + k * 4) - (b.side < 0 ? 4 : 0); g.fillStyle = `rgba(${INK}, ${a})`; g.fillRect(x, CLEFT.from * T, 4, (CLEFT.to - CLEFT.from + 1) * T); } }
/** His footprints from where he stood into the cleft: two feet wide apart, as deep as he is heavy. */
export function prints(g, b, from, k, now) {
  const wall = strides(b, from, BREACH.hit), L = Math.hypot(wall.x - from.x, wall.y - from.y), n = Math.floor(L / 30);
  for (let i = 1; i <= n + 3; i++) {
    const u = i / n; if (u * 0.7 > k) break;
    const x = u <= 1 ? from.x + (wall.x - from.x) * u : wall.x + b.side * (i - n) * 30, y = from.y + (wall.y - from.y) * Math.min(1, u * 1.6) + (i % 2 ? 17 : -11);
    if ((x - b.edge) * b.side > 40) break;
    g.fillStyle = `rgba(${INK}, 0.5)`; g.beginPath(); g.ellipse(R(x), R(y), 10, 5, 0, 0, Math.PI * 2); g.fill();
  }
}
/** As he goes through: a burst of dust over the wall, stones up and out into the court. */
export function flying(g, b, o, now, want = null) {
  const u = (o - BREACH.hit) / 1.15; if (still() || u < 0 || u > 1) return;
  for (let k = 0; k < 34; k++) { const y0 = Y0 + roll(k, 1) * (Y1 - Y0), out = (roll(k, 2) - 0.25) * 84 * Math.sqrt(u), r = 5 + 15 * Math.min(1, u * 3) * roll(k, 3); g.fillStyle = k % 3 ? `rgba(171, 148, 122, ${0.75 * (1 - u)})` : `rgba(199, 176, 139, ${0.8 * (1 - u)})`; g.beginPath(); g.ellipse(R(b.edge - b.side * out), R(y0 - 24 * u), r, r * 0.8, 0, 0, Math.PI * 2); g.fill(); }
  for (let k = 0; k < 22; k++) { const f = 0.55 + 0.45 * roll(k, 7), v = Math.min(1, u / f), x = b.edge - b.side * (10 + roll(k, 4) * 96) * v, floor = Y0 + 20 + roll(k, 5) * (Y1 - Y0 - 24), y = floor - Math.sin(Math.PI * v) * (26 + 50 * roll(k, 6)) - (1 - v) * 40, z = 3 + R(roll(k, 8) * 5); if (v >= 1 && u > 0.9) continue; const X = R(x), Y = R(y), w = z + (k % 3); if (zoneThing(g, want, `stone_${1 + (k % 3)}`, X, Y + 4, 0, k % 2 > 0)) continue; g.fillStyle = "#6e2727"; g.fillRect(X, Y - 1, w, z + 2); g.fillRect(X - 1, Y, w + 2, z); g.fillStyle = k % 2 ? "#cd683d" : "#9e4539"; g.fillRect(X, Y, w, z); g.fillStyle = "#e6904e"; g.fillRect(X, Y, w - 1, 1); g.fillStyle = "#6e2727"; g.fillRect(X + w - 1, Y + z - 1, 1, 1); }
}
