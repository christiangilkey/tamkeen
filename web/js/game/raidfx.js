// How each of a raid boss's attacks lands (prototype "raid_fx"; the owner, 2026-12-23: "all of the different attacks
// that they do have their own animation. And they should also change depending on the element of the raid boss").
//
// Two layers. This one is the shape: for each attack, where and when its pieces go, as a list of cues. raidfxart.js is
// the element: what a piece looks like in fire, water, stone, roots, sparks or shadow. An attack never names an element
// and an element never knows the attack, so each new one works with all of the other kind at once.
//
// A cue: { t, piece, x, y, R, v, flip, hold, go }
//   t      seconds after the attack lands (less than 0: before, as something falls)
//   piece  burst, sprout, fall or scar (raidfxart.js PIECES); R its size; v which of its shapes
//   hold   it stands for this many seconds more (an attack that stays)
//   go     a moving piece: (age 0..1, the zone now) → {x, y}, over `life` seconds
// Everything comes from the attack itself (its number, its shape, its clock), never from this device, so everyone in a
// shared raid sees the same thing. Timings follow the rules' own (crowdbattle.js): a rolling ring's pieces rise where the
// wave is at that moment. Nothing here hits anybody. No page: the tests run it as it is.

import { LOST_WORDS, SPIRAL_MAX, bossMove } from "./raid.js";
import { WAVE_S, inPattern, waveOf } from "./crowdbattle.js";
import { gapHalf, ringEdges } from "./ringshape.js";
import { PIECES, STARTS, VARIANTS, rnd } from "./raidfxart.js";

const TAU = Math.PI * 2;
export const MAX_CUES = 200;   // for one danger zone (a shape that asks for more is thinned evenly, never cut off)
export const REACH = 230;      // px: shapes that cross the whole arena get pieces this far from their middle (past a phone's screen)
/** How long a cue is on the screen. */
export const cueLife = (c) => c.life || (STARTS[c.piece][PIECES[c.piece].frames] + (c.hold || 0)) / (c.quick || 1);

/** Is this spot on the ground a zone hurts? (its drawn shape, without a creature's body added) */
export function onShape(z, x, y) {
  const dx = x - z.x, dy = y - z.y, d = Math.hypot(dx, dy);
  switch (z.kind) {
    case "circle": return d <= z.r;
    case "safe": return d >= z.r;
    case "line": { const u = dx * z.dx + dy * z.dy; return u >= 0 && u <= z.len && Math.abs(dx * z.dy - dy * z.dx) <= z.w / 2; }
    case "cone": return d <= z.r && Math.abs(Math.atan2(dx * -z.dy + dy * z.dx, dx * z.dx + dy * z.dy)) <= z.half;
    case "ring": { const { inner, outer } = ringEdges(z); if (d < inner || d > outer) return false; const a = Math.atan2(dy, dx) - z.gapAt; return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > gapHalf(z.gap, d); }
    case "chain": return false;
    default: return inPattern(z, x, y, 0);
  }
}

/** A cue sheet being written: `at` puts a piece down, only on ground the attack hurts (unless `any`). */
function sheet(z) {
  const cues = [];
  let n = 0;
  const at = (t, piece, x, y, R, o = {}) => {
    n++;
    if (cues.length >= MAX_CUES * 4 || (!o.any && !onShape(z, x, y))) return;
    cues.push({ t, piece, x, y, R, v: Math.floor(rnd(z.id, n, 5) * VARIANTS), flip: rnd(z.id, n, 6) < 0.5, ...o });
  };
  const r = (k, salt = 0) => rnd(z.id, k, salt + 40);
  /** n pieces round a circle; `way` says when each comes (its place 0..1 round). */
  const round = (t, piece, rad, count, R, o = {}, way = null) => { const a0 = o.a0 ?? r(3) * TAU; for (let i = 0; i < count; i++) { const a = a0 + (i / count) * TAU; at(t + (way ? way(i / count) : 0), piece, z.x + Math.cos(a) * rad, z.y + Math.sin(a) * rad, R, o); } };
  /** Pieces along a line from (x, y) in direction (ux, uy), from u0 to u1, `when(u)` for each. */
  const along = (x, y, ux, uy, u0, u1, step, piece, R, when, o = {}) => { for (let u = u0; u <= u1; u += step) at(when(u), piece, x + ux * u, y + uy * u, typeof R === "function" ? R(u) : R, o); };
  return { cues, at, r, round, along };
}
const drop = (z, S, t, x, y, R, { high = 170, life = 0.36, slant = 0, any = true } = {}) => S.at(t - life, "fall", x, y, R, { life, any, go: (k) => ({ x: x + slant * (1 - k), y: y - R * 0.4 - high * (1 - k * k) }) });
const land = (z, S, t, R, o = {}) => { S.at(t, "burst", z.x, z.y, R, o); S.at(t + 0.1, "scar", z.x, z.y, R, o); };

// ----- one gesture for each attack -----
const GESTURES = {
  // circles
  rain(z, S) { drop(z, S, 0, z.x, z.y, z.r * 0.7, { slant: 26 }); land(z, S, 0, z.r); S.round(0.09, "sprout", z.r * 0.72, 5, 16); },
  well(z, S) { for (let i = 0; i < 12; i++) { const a = S.r(1) * TAU + i * 0.95, d = z.r * (0.92 - i * 0.07); S.at(i * 0.024, "sprout", z.x + Math.cos(a) * d, z.y + Math.sin(a) * d, i < 5 ? 16 : 24); } land(z, S, 0.24, z.r * 0.95); S.at(0.5, "scar", z.x, z.y, z.r); },
  echo(z, S) { const back = z.step > 1; [0.28, 0.6, 0.9].forEach((k, i) => S.round((back ? 2 - i : i) * 0.1, "sprout", z.r * k, 4 + i * 3, 16)); S.at(back ? 0.24 : 0, "burst", z.x, z.y, 16); S.at(0.15, "scar", z.x, z.y, z.r); },
  strikes(z, S) { const w = S.r(1) * 0.1; S.at(w, "burst", z.x, z.y, z.r * 1.2); S.round(w + 0.05, "sprout", z.r * 0.75, 3, 16, {}, (k) => k * 0.18); S.at(w + 0.12, "scar", z.x, z.y, z.r); },
  slam(z, S) { drop(z, S, 0, z.x, z.y, 26, { high: 260, life: 0.42 }); land(z, S, 0, 42); S.round(0.06, "sprout", z.r * 0.6, 7, 24); S.round(0.15, "sprout", z.r * 0.92, 11, 16); },
  pounce(z, S) { for (let i = 0; i < 3; i++) S.at(-0.75, "fall", z.x, z.y, 10, { any: true, life: 0.75, v: i, go: (k, q) => { const a = i * (TAU / 3) + k * 7, d = 30 * (1 - k * k); return { x: q.x + Math.cos(a) * d, y: q.y - 6 + Math.sin(a) * d * 0.6 }; } }); S.at(0, "burst", z.x, z.y, z.r); S.at(0.1, "scar", z.x, z.y, z.r); },
  hunt(z, S) { S.at(-0.6, "fall", z.x, z.y, 16, { any: true, life: 0.6, go: (k, q) => { const a = S.r(2) * TAU; return { x: q.x + Math.cos(a) * 70 * (1 - k) + Math.sin(k * 9) * 9 * (1 - k), y: q.y - 8 - Math.abs(Math.sin(k * Math.PI * 2)) * 16 + Math.sin(a) * 44 * (1 - k) }; } }); S.round(0, "sprout", z.r * 0.65, 4, 24); S.at(0.08, "burst", z.x, z.y, 16); S.at(0.2, "scar", z.x, z.y, z.r); },
  drift(z, S) { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + S.r(1) * 6, d = i ? z.r * 0.62 : 0, x = z.x + Math.cos(a) * d, y = z.y + Math.sin(a) * d, t = i * 0.045; S.at(t - 0.8, "fall", x, y, 10, { any: true, life: 0.8, go: (k) => ({ x: x + Math.sin(k * 7 + i * 2) * 12 * (1 - k), y: y - 95 * (1 - k) }) }); S.at(t, "sprout", x, y, 16); } S.at(0.08, "burst", z.x, z.y, 16); S.at(0.14, "scar", z.x, z.y, z.r * 1.05); },
  pillars(z, S) { S.at(0, "burst", z.x, z.y, z.r * 1.2); for (let i = 0; i < 3; i++) S.at(0.12 + i * 0.05, "sprout", z.x + (i - 1) * z.r * 0.55, z.y + (i === 1 ? 5 : -3), i === 1 ? 34 : 24, { hold: Math.max(0, (z.stay || 0) - 0.35) }); S.at((z.stay || 0) + 0.05, "scar", z.x, z.y, z.r); },
  stakes(z, S) { S.at(0, "scar", z.x, z.y, z.r, { hold: z.stay || 0 }); S.round(0, "sprout", z.r * 0.8, 8, 24, { hold: Math.max(0, (z.stay || 0) - 0.3) }, (k) => k * 0.22); S.at(0.2, "burst", z.x, z.y, 16); },
  grab(z, S) { [0.95, 0.66, 0.36].forEach((k, i) => S.round(i * 0.08, "sprout", z.r * k, 9 - i * 2, i === 2 ? 24 : 16, { a0: i * 0.3 })); land(z, S, 0.2, z.r * 0.8); },
  appear(z, S) { for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; S.at(-0.4, "fall", z.x, z.y, 10, { any: true, life: 0.4, go: (k) => ({ x: z.x + Math.cos(a + k * 2) * 74 * (1 - k), y: z.y + Math.sin(a + k * 2) * 48 * (1 - k) - 10 }) }); } S.round(0, "sprout", z.r * 0.4, 6, 24); S.round(0.09, "sprout", z.r * 0.85, 12, 16); S.at(0.05, "scar", z.x, z.y, z.r); },
  crash(z, S) { land(z, S, 0, 42); for (const e of [-1, 1]) for (let i = 1; i <= 3; i++) S.at(i * 0.05, "sprout", z.x + e * i * z.r * 0.3, z.y + 4, i === 3 ? 16 : 24); S.round(0.2, "sprout", z.r * 0.9, 10, 16); },
  stomp(z, S) { const e = (z.n || 1) % 2 ? 1 : -1; S.at(0, "burst", z.x, z.y, z.r * 0.95); S.at(0.04, "sprout", z.x + e * 9, z.y + 6, 24); S.at(0.08, "sprout", z.x - e * 11, z.y - 5, 16); S.at(0.1, "scar", z.x, z.y, z.r); },
  trade(z, S) { for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; S.at(-0.3 + i * 0.02, "sprout", z.x + Math.cos(a) * z.r * 0.8, z.y + Math.sin(a) * z.r * 0.8, 16); } land(z, S, 0, z.r); for (let i = -2; i <= 2; i++) { S.at(0.08 + Math.abs(i) * 0.03, "sprout", z.x + i * z.r * 0.36, z.y + i * z.r * 0.36, 24); if (i) S.at(0.08 + Math.abs(i) * 0.03, "sprout", z.x - i * z.r * 0.36, z.y + i * z.r * 0.36, 24); } },
  step(z, S) { const e = (z.step || 1) % 2 ? 1 : -1; for (let i = 0; i < 3; i++) S.at(i * 0.05, "sprout", z.x + e * (i - 1) * 8, z.y + (i - 1) * 7, 24); S.at(0.1, "scar", z.x, z.y, z.r); },
  nibble(z, S) { for (let i = 0; i < 3; i++) S.at(-0.5, "fall", z.x, z.y, 10, { any: true, life: 0.5, v: i, go: (k, q) => ({ x: q.x + (i - 1) * 26 * (1 - k), y: q.y - 5 - Math.abs(Math.sin(k * Math.PI * 3 + i)) * 13 }) }); S.round(0, "sprout", z.r * 0.55, 3, 16); S.at(0.1, "scar", z.x, z.y, 14); },
  // rings: the pieces rise where the wave is
  wave(z, S) { rolling(z, S, 20, (i, j) => ({ piece: "sprout", R: (i + j) % 3 ? 16 : 24 }), 17); },
  spokes(z, S) { const { inner, outer } = ringEdges(z), n = 18; for (let i = 0; i < n; i++) { const a = z.gapAt + ((i + 0.5) / n) * TAU; for (let d = inner + 10; d <= outer; d += 21) { const f = (d - inner) / (outer - inner); S.at(when(z, d), "sprout", z.x + Math.cos(a) * d, z.y + Math.sin(a) * d, f < 0.3 ? 16 : f < 0.7 ? 24 : 34); } } S.at(0, "burst", z.x, z.y, 32, { any: true }); },
  hedge(z, S) { rolling(z, S, 40, () => ({ piece: "sprout", R: 24, o: { hold: 0.2 } }), 19); },
  boltring(z, S) { rolling(z, S, 44, (i, j, n) => ({ piece: "burst", R: 16, dt: ((j * 5) % n) / n * 0.1 }), 34); },
  halves(z, S) { rolling(z, S, 26, (i, j, n) => (j < n / 2 ? { piece: "sprout", R: 34 } : { piece: j % 2 ? "scar" : "sprout", R: 16 }), 24, Math.PI / 2); },
  drag(z, S) { for (let i = 0; i < 16; i++) { const half = Math.max(0.3, gapHalf(z.gap, Math.max(z.r0, z.r1))), a = z.gapAt + half + ((i + 0.5) / 16) * (TAU - 2 * half); S.at((i % 4) * 0.06, "fall", z.x, z.y, 10, { any: true, life: waveOf(z), go: (k) => { const d = z.r0 + (z.r1 - z.r0) * k; return { x: z.x + Math.cos(a + k * 0.5) * d, y: z.y + Math.sin(a + k * 0.5) * d }; } }); } rolling(z, S, 34, (i, j) => ({ piece: j % 2 ? "sprout" : "scar", R: 16 }), 26); S.at(WAVE_S, "burst", z.x, z.y, 32, { any: true }); },
  // in front of it
  breath(z, S) { const a = Math.atan2(z.dy, z.dx); for (const again of [0, 0.18]) for (let i = 0; i < 6; i++) { const d = z.r * (0.14 + i * 0.16), n = 1 + Math.round(i * 0.9 * (z.half / 0.6)); for (let j = 0; j < n; j++) { const b = a + (n > 1 ? (j / (n - 1) - 0.5) * 1.72 * z.half : 0) + (S.r(i * 9 + j) - 0.5) * 0.08; S.at(again + (d / z.r) * 0.17, again && (i + j) % 2 ? "scar" : "sprout", z.x + Math.cos(b) * d, z.y + Math.sin(b) * d, i < 2 ? 16 : i < 4 ? 24 : 34); } } },
  lash(z, S) { const a = Math.atan2(z.dy, z.dx), e = S.r(1) < 0.5 ? 1 : -1; for (let i = 0; i < 7; i++) { const b0 = a + e * (i / 6 - 0.5) * 1.85 * z.half; for (let k = 1; k <= 7; k++) { const d = (z.r * k) / 7.2, b = b0 + e * (k / 7) ** 2 * 0.18; S.at(i * 0.026 + k * 0.012, "sprout", z.x + Math.cos(b) * d, z.y + Math.sin(b) * d, k > 5 ? 24 : 16); } } for (let i = 0; i < 3; i++) S.at(0.1 + i * 0.09, "burst", z.x + Math.cos(a + e * (i - 1) * 0.6 * z.half) * z.r * 0.8, z.y + Math.sin(a + e * (i - 1) * 0.6 * z.half) * z.r * 0.8, 22); },
  rake(z, S) { const a = Math.atan2(z.dy, z.dx); for (const e of [-0.62, 0, 0.62]) { const b = a + e * z.half; S.along(z.x, z.y, Math.cos(b), Math.sin(b), 18, z.r, 13, "sprout", (u) => (u > z.r * 0.6 ? 24 : 16), (u) => (u / z.r) * 0.2 + (e + 0.62) * 0.07); S.along(z.x, z.y, Math.cos(b), Math.sin(b), 30, z.r, 34, "scar", 14, (u) => 0.25 + (u / z.r) * 0.2); S.at(0.24 + (e + 0.62) * 0.07, "burst", z.x + Math.cos(b) * z.r * 0.9, z.y + Math.sin(b) * z.r * 0.9, 22); } },
  stream(z, S) { const nx = -z.dy, ny = z.dx; for (let i = 0; i < 9; i++) { const o = (S.r(i) - 0.5) * z.w * 0.7; S.at(i * 0.035, "fall", z.x, z.y, i % 3 ? 10 : 16, { any: true, life: 0.36, go: (k) => ({ x: z.x + z.dx * z.len * k + nx * o, y: z.y + z.dy * z.len * k + ny * o - 5 }) }); } for (const e of [-1, 1]) S.along(z.x + nx * e * z.w * 0.4, z.y + ny * e * z.w * 0.4, z.dx, z.dy, 12 + (e > 0 ? 9 : 0), z.len, 19, "sprout", 16, (u) => (u / z.len) * 0.34); S.along(z.x, z.y, z.dx, z.dy, 20, z.len, 40, "scar", 14, (u) => 0.12 + (u / z.len) * 0.34); S.at(0.34, "burst", z.x + z.dx * (z.len - 8), z.y + z.dy * (z.len - 8), 22); },
  wall(z, S) { const mid = z.len / 2, hold = Math.max(0, (z.stay || 0) - 0.3); S.along(z.x, z.y, z.dx, z.dy, 6, z.len, 15, "sprout", (u) => (Math.round(u / 15) % 3 ? 24 : 34), (u) => (Math.abs(u - mid) / mid) * 0.32, { hold }); S.along(z.x, z.y, z.dx, z.dy, 20, z.len, 44, "scar", 14, () => (z.stay || 0) + 0.1); },
  sweep(z, S) { for (let i = 0; i <= 8; i++) { const a = z.a0 + (z.turn * i) / 8; for (let d = 16; d < z.len; d += 18) S.at((i / 8) * WAVE_S, "sprout", z.x + Math.cos(a) * d, z.y + Math.sin(a) * d, 16, { any: true }); } },
  // everywhere but one spot
  flood(z, S) { for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; S.at(0.14 + (i % 3) * 0.03, "sprout", z.x + Math.cos(a) * (z.r + 13), z.y + Math.sin(a) * (z.r + 13) + 3, 24); } field(z, S, 31, (x, y, d) => ["burst", 22, Math.max(0, 0.2 * (1 - (d - z.r) / REACH))], (i) => i % 4 === 0); field(z, S, 31, (x, y, d) => ["sprout", 24, Math.max(0, 0.2 * (1 - (d - z.r) / REACH))], (i) => i % 4 !== 0); },
  closing(z, S) { const hold = Math.max(0, (z.stay || 0) - 0.3); for (let j = 0; j < 3; j++) for (let i = 0; i < 22 + j * 6; i++) { const n = 22 + j * 6, a = (i / n) * TAU + j * 0.13, d = z.r + 14 + j * 27; S.at((2 - j) * 0.09 + (i % 2) * 0.04, "sprout", z.x + Math.cos(a) * d, z.y + Math.sin(a) * d + 3, j ? 34 : 24, { hold }); } field(z, S, 52, (x, y, d) => ["scar", 24, d > z.r + 80 ? 0.05 : 9, { hold }]); },
  whisper(z, S) { for (let j = 5; j >= 0; j--) { const d = z.r + 14 + j * 34, n = Math.min(34, Math.round((TAU * d) / 26)); for (let i = 0; i < n; i++) { const a = (i / n) * TAU + j * 0.4; S.at((5 - j) * 0.045, "sprout", z.x + Math.cos(a) * d, z.y + Math.sin(a) * d + 3, j % 2 ? 16 : 24); } } },
  // patterns
  lanesRun(z, S) { stripes(z, S, z.angle, 22, (u, m) => ((u + REACH) / (2 * REACH)) * 0.34 + (m % 2 ? 0.05 : 0), (i) => (i % 5 === 2 ? ["burst", 16] : ["sprout", 24])); },
  lanesRise(z, S) { stripes(z, S, z.angle, 17, (u) => (Math.abs(u) / REACH) * 0.12, (i) => ["sprout", i % 2 ? 34 : 24], 0.25); },
  tear(z, S) { stripes(z, S, z.angle, 20, (u) => 0.3 * (1 - Math.abs(u) / REACH), (i) => (i % 4 === 0 ? ["scar", 14] : ["sprout", i % 2 ? 16 : 24])); },
  cage(z, S) { for (const q of [0, 1]) stripes(z, S, z.angle + (q * Math.PI) / 2, z.period / 3, (u) => q * 0.12 + ((u + REACH) / (2 * REACH)) * 0.16, (i) => (q && i % 3 === 0 ? ["burst", 16] : ["sprout", 16])); },
  weave(z, S) { for (const q of [0, 1]) stripes(z, S, z.angle + (q * Math.PI) / 2, 21, (u, m) => ((m % 2 ? u : -u) + REACH) / (2 * REACH) * 0.3 + q * 0.05, (i) => ["sprout", i % 3 ? 16 : 24]); },
  cross(z, S) { for (let i = 0; i < z.n; i++) { const a = z.rot + (i * TAU) / z.n, nx = -Math.sin(a), ny = Math.cos(a); for (const e of [-0.28, 0.28]) S.along(z.x + nx * e * z.w, z.y + ny * e * z.w, Math.cos(a), Math.sin(a), 10 + (e > 0 ? 9 : 0), z.len, 18, "sprout", (u) => (u < 70 ? 34 : 24), (u) => (u / z.len) * 0.3); S.at(0.3, "burst", z.x + Math.cos(a) * (z.len - 14), z.y + Math.sin(a) * (z.len - 14), 16); } S.at(0, "burst", z.x, z.y, 32); },
  ripples(z, S) { for (let j = 0; j < z.n; j++) { const d = z.r0 + j * z.apart, n = d ? Math.round((TAU * d) / 19) : 1; if (!d) S.at(0, "burst", z.x, z.y, 16); else S.round(j * 0.13, "sprout", d, n, 24, { a0: j }); if (d) S.round(j * 0.13 + 0.3, "scar", d, Math.round(n / 3), 14, { a0: j + 0.2 }); } },
  bloom(z, S) { petals(z, S, (i, f) => 0.06 + f * 0.24); S.at(0, "burst", z.x, z.y, z.heart || 16); },
  bloomTurn(z, S) { petals(z, S, (i, f) => (i / z.n) * 0.3 + (1 - f) * 0.08); S.at(0.34, "burst", z.x, z.y, z.heart || 16); },
  unwind(z, S) { arms(z, S, (f) => f * 0.34); S.at(0, "burst", z.x, z.y, 16); },
  coil(z, S) { arms(z, S, (f) => (1 - f) * 0.34); S.at(0.36, "burst", z.x, z.y, 22); },
  tiles(z, S) { const c = z.cell, n = Math.ceil(REACH / c); for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) { const x = z.x + (i + 0.5) * c, y = z.y + (j + 0.5) * c, t = Math.abs(i + j + 1) * 0.022; if (!onShape(z, x, y)) continue; for (const [a, b] of [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]]) S.at(t + (a || b ? 0 : 0.05), "sprout", x + a * c * 0.3, y + b * c * 0.3, a || b ? 16 : 24); } },
  curtain(z, S) { const c = Math.cos(z.angle), s = Math.sin(z.angle), len = z.len || 100; for (let d = 9; d < len; d += 23) for (let u = -REACH; u <= REACH; u += 29) S.at((d / len) * 0.3 + (S.r(u + d * 7) * 0.04), (Math.round(u / 29) + Math.round(d / 23)) % 6 === 0 ? "burst" : "sprout", z.x + c * d - s * (u + (d % 2) * 12), z.y + s * d + c * (u + (d % 2) * 12), (Math.round(u / 29) + Math.round(d / 23)) % 6 === 0 ? 22 : d < 30 ? 34 : 24); },
  write(z, S) { const g = LOST_WORDS[z.glyph] || LOST_WORDS[0], cols = g.rows[0].length, rows = g.rows.length, c = z.cell, pad = z.neg ? 1 : 0; let k = 0; const total = cols * rows; for (let i = cols - 1 + pad; i >= -pad; i--) for (let j = -pad; j < rows + pad; j++) { k++; const x = z.x + (i + 0.5 - cols / 2) * c, y = z.y + (j + 0.5 - rows / 2) * c; if (!onShape(z, x, y)) continue; const t = z.neg ? 0.12 * Math.min(1, k / total) : 0.3 * (k / total); S.at(t, "sprout", x - 6, y, 24); S.at(t + 0.03, "sprout", x + 8, y + 5, 16); } },
  leap() { /* Chain Lightning's bolts run between creatures: chainCues, as it lands */ },
};
/** When a ring's wave is `d` px from its middle, in seconds after it lands. */
const when = (z, d) => (waveOf(z) * (d - z.r0)) / (z.r1 - z.r0 || 1);
function rolling(z, S, step, what, apart, from = 0) {
  const { inner, outer } = ringEdges(z);
  let i = 0;
  for (let d = inner + step * 0.5; d <= outer; d += step, i++) {
    const n = Math.max(6, Math.round((TAU * d) / apart / (d > 120 ? 1.35 : 1)));
    for (let j = 0; j < n; j++) { const a = z.gapAt + from + ((j + 0.5 + (i % 2) * 0.5) / n) * TAU, w = what(i, j, n); S.at(when(z, d) + (w.dt || 0), w.piece, z.x + Math.cos(a) * d, z.y + Math.sin(a) * d, w.R, w.o); }
  }
}
/** Pieces over the whole arena round a clear spot (never in it, nor just below it: they stand tall). */
function field(z, S, step, what, which = () => true) {
  let i = 0;
  for (let y = -REACH; y <= REACH; y += step) for (let x = -REACH * 0.75; x <= REACH * 0.75; x += step) { i++; if (!which(i)) continue; const px = z.x + x + (S.r(i) - 0.5) * step * 0.5, py = z.y + y + (S.r(i, 7) - 0.5) * step * 0.5, d = Math.hypot(px - z.x, py - z.y); if (d < z.r + 30) continue; const [piece, R, t, o] = what(px, py, d); if (t < 5) S.at(t, piece, px, py, R, o); }
}
function stripes(z, S, ang, step, time, what, hold = 0) {
  const c = Math.cos(ang), s = Math.sin(ang), n = Math.ceil((REACH * 0.8) / z.period);
  for (let m = -n - 1; m <= n; m++) { const w = (((z.off % z.period) + z.period) % z.period) + m * z.period; if (Math.abs(w) > REACH * 0.8) continue; let i = 0; for (let u = -REACH + (m % 2 ? step / 2 : 0); u <= REACH; u += step, i++) { const x = z.x + u * c - w * s, y = z.y + u * s + w * c; const [piece, R] = what(i, m); S.at(Math.max(0, time(u, m)), piece, x, y, R, hold ? { hold } : {}); } }
}
function petals(z, S, time) {
  for (let i = 0; i < z.n; i++) { const a = z.rot + (i * TAU) / z.n, ux = Math.cos(a), uy = Math.sin(a), rx = z.pr * 1.5, ry = z.pr * 0.75; for (let j = 0; j < 5; j++) { const f = j / 4, u = z.r + (f - 0.5) * 1.7 * rx, wide = ry * 0.72 * Math.sqrt(Math.max(0, 1 - ((f - 0.5) * 1.7) ** 2)); for (const e of j === 0 || j === 4 ? [0] : [-1, 1]) S.at(time(i, f), "sprout", z.x + ux * u - uy * e * wide, z.y + uy * u + ux * e * wide, j === 2 ? 24 : 16); } S.at(time(i, 0.5) + 0.12, "burst", z.x + ux * z.r, z.y + uy * z.r, 16); }
}
function arms(z, S, time) {
  const end = SPIRAL_MAX / z.pitch;
  for (let k = 0; k < z.arms; k++) for (let th = 0.55; th <= end; th += 17 / Math.hypot(z.pitch, z.pitch * th)) { const d = z.pitch * th, a = z.rot + (k * TAU) / z.arms + th; S.at(time(d / SPIRAL_MAX), "sprout", z.x + Math.cos(a) * d, z.y + Math.sin(a) * d, d < 50 ? 16 : 24); }
}

/** Which gesture each attack makes, and how the boss's own body goes with it (bossPose). A new attack: one row here. */
export const ACTS = {
  babble_wave: ["wave", "spread"], garble_rain: ["rain", "raise"], fog_bank: ["well", "spread"], oblivion: ["flood", "raise"],
  crackle: ["strikes", "raise"], spilled_words: ["stream", "lean"], stopper_slam: ["slam", "slam"], bottled_storm: ["boltring", "spread"],
  smoke_breath: ["breath", "lean"], ember_spit: ["pounce", "lean"], ash_fall: ["drift", "raise"], flare: ["spokes", "spread"],
  thorn_lash: ["lash", "lean"], bramble_snare: ["grab", "raise"], borrowed_voice: ["appear", "sink"], thicket_ring: ["hedge", "spread"],
  hop_crash: ["crash", "leap"], half_shadow: ["rake", "lean"], wisp_chase: ["hunt", "raise"], split_fog: ["halves", "spread"],
  lost_word: ["write", "raise"], word_lattice: ["tiles", "slam"], forgotten_mandala: ["bloom", "spread"],
  storm_stripes: ["lanesRun", "slam"], spilled_spiral: ["unwind", "spread"], bottle_grid: ["cage", "slam"],
  fire_lanes: ["lanesRise", "raise"], ember_cross: ["cross", "spread"], lantern_rings: ["ripples", "raise"],
  thorn_mandala: ["bloomTurn", "raise"], vine_lattice: ["weave", "raise"], bramble_spiral: ["coil", "spread"],
  missing_half: ["curtain", "lean"], hop_trail: ["stomp", "leap"], split_stripes: ["tear", "slam"],
  swarm_chaser: ["nibble", null], echo_fog: ["echo", "raise"], closing_fog: ["closing", "spread"],
  chain_lightning: ["leap", "raise"], bottle_undertow: ["drag", "sink"], lantern_wall: ["wall", "raise"], flame_pillars: ["pillars", "slam"],
  root_net: ["stakes", "slam"], whisper_lure: ["whisper", "sink"], half_swap: ["trade", "leap"], shadow_step: ["step", "slam"],
};
/** For an attack with no row yet: a gesture that suits its shape, so it is never a bare flash. */
const BY_KIND = { circle: "rain", ring: "wave", line: "stream", cone: "breath", sweep: "sweep", safe: "flood", chain: "leap", half: "curtain", stripes: "lanesRun", grid: "cage", checker: "tiles", petals: "bloom", spiral: "unwind", cross: "cross", bands: "ripples", word: "write" };
export const gestureOf = (z) => (ACTS[z.move] && GESTURES[ACTS[z.move][0]] ? ACTS[z.move][0] : BY_KIND[z.kind] || "rain");
export const GESTURE_IDS = Object.keys(GESTURES);

/** A ring hurts only where its wave is: what it throws up is down again soon after it has passed, so the ground behind it
 * doesn't look as if it still hurt. */
export const RING_QUICK = 1.8;
/** Whether a ring's piece stands clear of the way through (its middle being on hurting ground isn't enough: it is wide). */
function besideLane(z, c) {
  if (!(z.gap > 0)) return true;
  const ux = Math.cos(z.gapAt), uy = Math.sin(z.gapAt), dx = c.x - z.x, dy = c.y - z.y;
  return dx * ux + dy * uy < 0 || Math.abs(dy * ux - dx * uy) >= z.gap / 2 + c.R * 0.7;
}
/** Everything that happens as this danger zone lands, in the order it comes. */
export function cuesFor(z) {
  const S = sheet(z);
  GESTURES[gestureOf(z)](z, S);
  const all = z.kind === "ring" ? S.cues.filter((c) => c.any || c.piece === "scar" || besideLane(z, c)) : S.cues, over = all.length / MAX_CUES;
  if (z.kind === "ring") for (const c of all) if (c.piece !== "scar" && !c.life) c.quick = RING_QUICK;
  return (over > 1 ? all.filter((_, i) => Math.floor(i / over) !== Math.floor((i - 1) / over)) : all).sort((a, b) => a.t - b.t);
}
/** An attack that comes down on many spots at once (one under each of eight creatures, twice): fewer pieces on each, so all
 * of them together stay about what one big attack throws up. `spots`: how many it has, the same on every device. */
export const CROWD_CUES = 200;
export function thinFor(cues, spots) {
  const k = Math.ceil((cues.length * spots) / CROWD_CUES);
  let i = 0;
  return spots < 2 || k < 2 ? cues : cues.filter((c) => c.piece !== "sprout" || i++ % k === 0);
}
/** Chain Lightning as it lands: from each creature to each one it reaches (`who`: [{x, y}], `z.r` its reach). */
export function chainCues(z, who) {
  const S = sheet(z);
  who.forEach((p, i) => { let near = false; who.forEach((q, j) => { const d = Math.hypot(q.x - p.x, q.y - p.y); if (i === j || d > z.r) return; near = true; if (j > i) for (let k = 1; k * 11 < d; k++) S.at((k * 11 / d) * 0.12, "sprout", p.x + ((q.x - p.x) * k * 11) / d, p.y + ((q.y - p.y) * k * 11) / d, 16, { any: true }); }); if (near) { S.at(i * 0.03, "burst", p.x, p.y, 22, { any: true }); S.at(0.2, "scar", p.x, p.y, 14, { any: true }); } });
  return S.cues;
}
/** Where the ground stirs while an attack warns: a few spots inside its shape, well apart, the same for everyone. */
export function hintsFor(z, most = 9) {
  const spots = [], wide = z.kind === "circle" ? z.r * 0.7 : z.kind === "ring" ? ringEdges(z).outer : z.kind === "cone" ? z.r : z.kind === "line" ? z.len : 150;
  const cx = z.kind === "line" ? z.x + z.dx * z.len / 2 : z.x, cy = z.kind === "line" ? z.y + z.dy * z.len / 2 : z.y, count = z.kind === "circle" ? (z.r > 28 ? 4 : z.r > 20 ? 2 : 1) : most;
  if (count === 1) return [{ x: z.x, y: z.y, v: 0 }];
  for (let i = 0; i < 90 && spots.length < count; i++) { const x = cx + (rnd(z.id, i, 1) * 2 - 1) * wide, y = cy + (rnd(z.id, i, 2) * 2 - 1) * wide; if (onShape(z, x, y) && onShape(z, x - 6, y) && onShape(z, x + 6, y) && spots.every((s) => Math.hypot(s.x - x, s.y - y) > (z.kind === "circle" ? 15 : 34))) spots.push({ x, y, v: Math.floor(rnd(z.id, i, 3) * VARIANTS) }); }
  return spots;
}

/** The frame of its attack drawing in which each boss strikes (six frames: it winds up, strikes, recovers). */
const STRIKE = { forgetting: 3, marid: 2, ifrit: 2, silat: 4, nasnas: 3 };
export const RECOVER_S = 0.42;
/**
 * How the boss holds itself, `s` seconds from its attack landing (less than 0: still winding up over `warn` seconds):
 * { frame, dx, dy, sx, sy } or null once it is over. `dir` -1..1: which way its attack goes. Its pictures are the ones it
 * has; the strike falls on the moment the attack lands, whatever its warning's length. `still`: only the pictures.
 */
export function bossPose(boss, move, s, warn, dir = 0, still = false) {
  const act = ACTS[move], strike = STRIKE[boss] ?? 3;
  if (!act || !act[1] || s > RECOVER_S || s < -warn) return null;
  const k = 1 + s / warn; // the wind-up, 0..1
  const frame = s >= -0.04 ? Math.min(5, strike + Math.floor((s + 0.04) / 0.16)) : k < 0.3 ? 0 : Math.min(strike - 1, k < 0.72 ? 1 : strike - 1);
  const pose = { frame, dx: 0, dy: 0, sx: 1, sy: 1 };
  if (still) return pose;
  const up = k < 1 ? Math.min(1, k * 1.5) ** 2 : 0, hit = s >= 0 ? (1 - s / RECOVER_S) ** 2 : 0, shake = s < 0 && s > -0.3 ? (Math.floor(-s * 30) % 2 ? 0.7 : -0.7) : 0;
  switch (act[1]) {
    case "raise": pose.dy = -5 * up + 2 * hit; pose.sy = 1 + 0.07 * up - 0.1 * hit; pose.sx = 1 - 0.03 * up + 0.08 * hit; break;            // arms up, then down hard
    case "slam": pose.dy = -9 * up + 3 * hit; pose.sy = 1 + 0.09 * up - 0.17 * hit; pose.sx = 1 - 0.05 * up + 0.13 * hit; break;             // higher, and it lands with its weight
    case "lean": pose.dx = dir * (-6 * up + 11 * hit); pose.sx = 1 - 0.04 * up + 0.07 * hit; break;                                          // back, then into it
    case "spread": pose.sy = 1 - 0.1 * up + 0.12 * hit; pose.sx = 1 - 0.05 * up + 0.12 * hit; pose.dy = 2 * up - 3 * hit; break;             // it gathers itself in and throws it all out
    case "sink": pose.sy = 1 - 0.2 * up + 0.12 * hit; pose.sx = 1 + 0.07 * up - 0.05 * hit; break;                                           // down into the ground
    case "leap": { const j = s < 0 && s > -0.36 ? Math.sin(((s + 0.36) / 0.36) * Math.PI) : 0; pose.dy = -46 * j + 3 * hit; pose.sy = 1 - 0.13 * (j ? 0 : up) - 0.18 * hit; pose.sx = 1 + 0.08 * (j ? 0 : up) + 0.14 * hit; break; } // it crouches, jumps, lands
    default: break;
  }
  pose.dx += shake;
  return pose;
}
/** An attack nobody has given a row: for the tests, and for whoever adds one. */
export const unsorted = (ids) => ids.filter((id) => bossMove(id) && !ACTS[id]);
