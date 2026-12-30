// The openings of the ways in and on, as they are SEEN (Chris, 2026-12-30: "I'm standing in this portal and it does absolutely
// nothing. There's not a button"; "you can walk straight through the rest of the portal"). A tap anywhere on an opening or its
// steps, or the button beside it, means "in": the creature walks to its foot by itself and goes in. Rules only, no drawing.
// Switch walk_in_ways; used by bossplaces.js, drawn by bossplace-looks.js.
const T = 16;

/** Each opening by its entrance: px from the way in's own spot (its picture's foot): half its width, how far up, how far down; `dx`: its
 * middle. A little generous: a finger is wide. (The hole in the floor and the cleft in Cibola's wall: from their own ground, faceOf.) */
const FACE = {
  upsteps: { dx: -8, hw: 32, up: 90, down: 10 }, ride: { dx: 0, hw: 34, up: 60, down: 10 }, crater: { dx: 0, hw: 34, up: 92, down: 8 },
  gate: { dx: 0, hw: 36, up: 68, down: 10 }, icefall: { dx: 0, hw: 26, up: 100, down: 10 }, shelf: { dx: 0, hw: 28, up: 76, down: 12 },
  cart: { dx: 0, hw: 30, up: 82, down: 8 }, stair: { dx: 0, hw: 42, up: 68, down: 10 }, voice: { dx: 0, hw: 28, up: 60, down: 10 },
  keep: { dx: 0, hw: 32, up: 136, down: 10 }, volcano: { dx: 0, hw: 32, up: 250, down: 4 },
  willow: { dx: 0, hw: 34, up: 156, down: 10 }, archway: { dx: 0, hw: 36, up: 134, down: 10 }, sunken: { dx: 0, hw: 34, up: 192, down: 8 },
};
/** The opening as a box in world px. `z`: its own ground (bossplaces.js mouthOf). */
export function faceOf(enter, way, z, breach = null) {
  if (z.r) return { x0: z.x - z.r * 1.5, x1: z.x + z.r * 1.5, y0: z.y - z.r * 1.4, y1: z.y + z.r * 1.4 };
  if (breach) { const far = z.x + breach.side * (z.hw + 8), near = breach.edge - breach.side * 6; return { x0: Math.min(far, near), x1: Math.max(far, near), y0: z.y1 - 3 * T, y1: z.y2 + 6 }; }
  const f = FACE[enter] || { dx: 0, hw: z.hw + 6, up: 60, down: 10 };
  return { x0: way.x + f.dx - f.hw, x1: way.x + f.dx + f.hw, y0: way.y - f.up, y1: way.y + f.down };
}
/** px each side of an opening that still count as it, walking. */
export const WIDER = 16;
/** Whether someone at `q` who walks along (`x`, `y`) is going in: at the opening or its steps, full width and WIDER more, and towards its
 * middle, straight on or at a slant; along beside it never. `in`: which way the opening leads. */
export function goesIn(f, z, q, move) {
  const n = Math.hypot(move.x, move.y); if (n < 0.2 || !z.to || q.x < f.x0 - WIDER || q.x > f.x1 + WIDER || q.y < f.y0 || q.y > f.y1 + WIDER) return false;
  const along = (move.x * z.to.x + move.y * z.to.y) / n, mid = { x: (f.x0 + f.x1) / 2, y: z.y1 != null ? Math.min(z.y1, f.y1 - 24) : z.y }, dx = mid.x - q.x, dy = mid.y - q.y, d = Math.hypot(dx, dy) || 1;
  const at = (move.x * dx + move.y * dy) / (n * d), side = z.to.y < 0 && q.y < f.y1 - 14 && at > 0.8; // (into its side)
  return side || (along > 0.3 && at > 0.5);
}
export const inFace = (f, q) => q.x >= f.x0 && q.x <= f.x1 && q.y >= f.y0 && q.y <= f.y1;

/** The Lost Steps' portal (PixelLab, 2026-12-30; Chris: "I like Portal B more"): every measure of it in one place, so that a new picture
 * only changes numbers. All px are from its foot, the middle of the lowest step's front edge; the pictures: bossplace-looks.js LOOK_ART.
 *   dx      the foot from the way in's own spot
 *   solid   the tiles nobody walks or jumps through ([dx, dy] from the way in's own): pillars, wall stumps and the snow beside the
 *           steps, two rows deep, so it is as thick as it looks
 *   open    the opening: x0..x1, y0..y1, its round top `round` high
 *   steps   n steps, each `rise` px, the lowest `first` px over the ground; before: where one stands before them
 *   sort    px over the foot where its front stands: who is lower is before it, who is higher is behind it
 *   go      pace: px a second to the foot, `walk` s at most; s: each step, into the mist, the light
 *   breath  ms each picture of the mist takes to fade over into the next */
export const ARCH = {
  dx: -8, solid: [-1, 0].flatMap((dy) => Array.from({ length: 13 }, (_, k) => [k - 6, dy])),
  open: { x0: -22, x1: 22, y0: -80, y1: -23, round: 24 },
  steps: { n: 4, rise: 5.6, first: 5, before: 6 },
  sort: 14, breath: 1100,
  go: { pace: 105, walk: 0.55, step: 0.2, mist: 0.5, light: 0.32 },
};
/** The way into the arch from `from`: {foot, walk, up, ends} (s). `way`: its own spot. */
export function planArch(way, from) {
  const S = ARCH.steps, G = ARCH.go, foot = { x: way.x + ARCH.dx, y: way.y + S.before }, walk = Math.min(G.walk, Math.hypot(foot.x - from.x, foot.y - from.y) / G.pace);
  return { from: { x: from.x, y: from.y }, foot, walk, up: S.n * G.step, ends: walk + S.n * G.step + G.mist + G.light };
}
/** Where the creature is `t` s in: {x, y, step (steps up so far), k (how far into the mist, 0..1), light (0..1)}. Each step is one stride
 * with the feet set down on it. */
export function archAt(m, t) {
  const S = ARCH.steps, G = ARCH.go, c = (v) => Math.max(0, Math.min(1, v));
  if (t < m.walk) { const u = c(t / (m.walk || 1)); return { x: m.from.x + (m.foot.x - m.from.x) * u, y: m.from.y + (m.foot.y - m.from.y) * u, step: 0, k: 0, light: 0 }; }
  const q = Math.min(S.n, (t - m.walk) / G.step), i = Math.floor(q), u = c((q - i) / 0.7), at = i >= S.n ? S.n : i + u * u * (3 - 2 * u), base = m.foot.y - S.before, y = at < 1 ? m.foot.y + (base - S.first - m.foot.y) * at : base - S.first - (at - 1) * S.rise;
  const k = c((t - m.walk - m.up) / G.mist);
  return { x: m.foot.x, y: y - 5 * k, step: Math.min(S.n, i), k, light: c((t - m.walk - m.up - G.mist * 0.55) / (G.mist * 0.45 + G.light)) };
}
