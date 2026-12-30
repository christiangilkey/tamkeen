// The way out of the lake under High pass: a staircase that rises (prototype ice_stairs; Chris, 2026-12-29: "after you defeat
// the Leviathan, there should be like an animation to where the staircase rises up dramatically from the location where you
// beat him to where you can exit out of the top of the hole", and "it should like click up step by step"). The rules only; the
// drawing is bossplace-stair-draw.js, the place itself bossplaces.js.
//
// In plain words. He is beaten and it is quiet for a moment (`waits`: the world goes on). Then the world stands still for
// about three seconds (`rises`): the roof breaks in at the back of the cave, daylight falls through, and broad steps of ice
// and snow push up one after the other, from the floor nearest to where he was beaten up to the hole, the later ones faster.
// After that they stand (`up`). The straight steps below are real ground: the player walks up and down them as they like,
// raised a little by each; their sides are ice nobody passes. Where the stair begins to narrow the way out begins: the
// creature takes a step or two more by itself, the light grows until it fills the picture, and the road is there. (Chris:
// "because of the perspective of it and getting narrower, if you walk up the entire staircase, it might ... ruin the illusion
// of it. So maybe you walk up like halfway and then it brings you out".) What still lies about is said on the first step.
//
// SAFE. The staircase is placed when the scene begins, on dry floor that can be walked to, never on or just beside the
// creature; what lies under it is put before its foot; it is kept only if the creature can still walk to its foot. Where no
// such place is found the old way out stands there with its button.
const T = 16;
/** Seconds: the quiet before; then from the scene's start: the roof breaks, the first step, the last one, the glint, its end. */
export const RISES = { quiet: 1.4, roof: 0.35, first: 0.8, last: 2.4, each: 0.26, glint: 2.7, back: 2.95, ends: 3.5, fade: 0.6 };
/** Its shape (the look Chris chose, 2026-12-29: it narrows toward the light): below, equal steps as wide as `half` twice, as
 * many as it takes; above, always the same six: how deep each is in the picture and how wide, px. */
export const UPPER = { deep: [16, 15, 14, 14, 13, 11], wide: [62, 58, 54, 50, 46, 42] };
const HIGH = UPPER.deep.reduce((k, d) => k + d, 0);
/** `step` px a step is deep in the picture; `half` the stair's width; `top` px from the room's first row to its top, `rows` those its
 * foot may be in (five to seven straight steps, so that it feels like climbing; `more` further down, only when no other place will do); `wide` tiles; `side` tiles off the room's
 * middle at most; `pace`: how fast one walks on it, as a share of walking. */
export const ICE = { step: 16, half: 32, top: 29, rows: [11, 13], more: 3, wide: 4, side: 6, pace: 0.78, lift: 4 };
/** The way out, seconds: the steps it takes by itself, until the light fills the picture, and the white after it. */
export const LIGHT = { walks: 0.75, fills: 1.15, out: 0.6 };
const clamp01 = (v) => Math.max(0, Math.min(1, v));

/** When step `k` (0 the lowest) of `n` begins to rise: each a little sooner after the one before. */
export const beginsAt = (k, n) => RISES.first + (RISES.last - RISES.first) * Math.pow(n > 1 ? k / (n - 1) : 0, 0.66);
/** How far step `k` is up at `t`: 0 under the ground .. 1; it pushes a little too far and settles. */
export function outOf(k, n, t) {
  const u = (t - beginsAt(k, n)) / RISES.each;
  return u <= 0 ? 0 : u >= 1 ? 1 : u < 0.7 ? 1.12 * Math.sin((u / 0.7) * (Math.PI / 2)) : 1.12 - 0.12 * ((u - 0.7) / 0.3);
}
/** The staircase for one beaten at `spot`: {x (its middle), y (its foot), top, n}, px on the sheet, or null.
 * `free(tx, ty)`: dry floor with nothing on it; `clear`: spots it must keep off; `reach(cells)`: with those tiles shut, whether
 * the creature can still walk to a tile, as (tx, ty) => boolean. */
export function plan({ spot, mid, y0, clear = [], free, reach }) {
  const cx = Math.floor(mid.x / T), list = [];
  for (let r = ICE.rows[0]; r <= ICE.rows[1] + ICE.more; r++) for (let x0 = cx - ICE.side - 2; x0 <= cx + ICE.side - 2; x0++) {
    const s = { x: (x0 + 2) * T, y: (y0 + r + 1) * T, top: y0 * T + ICE.top }; s.n = (s.y - s.top - HIGH) / ICE.step + UPPER.deep.length;
    if (clear.some((q) => Math.abs(q.x - s.x) < ICE.half + T + 9 && q.y > s.top - 8 && q.y < s.y + 14)) continue;
    let good = true;
    for (let ty = y0 + r; ty <= y0 + r + 2 && good; ty++) for (let tx = x0; tx < x0 + ICE.wide; tx++) if (!free(tx, ty)) { good = false; break; }
    if (good) list.push({ s, d: Math.hypot(s.x - spot.x, s.y - spot.y) + (r > ICE.rows[1] ? 1000 : 0) });
  }
  list.sort((p, q) => p.d - q.d);
  for (const { s } of list.slice(0, 12)) if (reach(shut(s))(Math.floor(s.x / T), s.y / T - 1)) return s;
  return null;
}
/** How many of its steps are straight: those one walks on. */
export const straight = (s) => s.n - UPPER.deep.length;
/** The tiles of the straight steps, walkable whatever lies under them (snow, or the lake's edge). */
export function walked(s) {
  const out = [], x0 = s.x / T - ICE.wide / 2, foot = s.y / T - 1;
  for (let k = 0; k < straight(s); k++) for (let c = 0; c < ICE.wide; c++) out.push([x0 + c, foot - k]);
  return out;
}
/** The tiles nobody walks on once it stands: beside the straight steps (their shards), and all under the narrow ones. */
export function shut(s) {
  const out = [], x0 = s.x / T - ICE.wide / 2, line = s.y / T - straight(s);
  for (let ty = line; ty < s.y / T; ty++) out.push([x0 - 1, ty], [x0 + ICE.wide, ty]);
  for (let ty = Math.floor(s.top / T); ty < line; ty++) for (let c = 0; c < ICE.wide; c++) out.push([x0 + c, ty]);
  return out;
}
/** Whether a spot lies under it, or under the ice at its sides. */
export const under = (s, p, more = 0) => Math.abs(p.x - s.x) < ICE.half + T + more && p.y > s.top - more && p.y < s.y + more;
/** Step `k`'s place: {low: px over the foot where it begins, deep, wide}. */
export function stepAt(s, k) {
  const equal = s.n - UPPER.deep.length, i = k - equal;
  return i < 0 ? { low: k * ICE.step, deep: ICE.step, wide: 2 * ICE.half } : { low: equal * ICE.step + UPPER.deep.slice(0, i).reduce((q, d) => q + d, 0), deep: UPPER.deep[i], wide: UPPER.wide[i] };
}
/** Which step the creature stands on (0 the lowest), -1 beside it. */
export function stepOf(s, m) {
  if (Math.abs(m.x - s.x) >= ICE.half || m.y >= s.y || m.y <= s.top - T) return -1;
  for (let k = 0; k < s.n; k++) { const q = stepAt(s, k); if (s.y - m.y < q.low + q.deep) return k; }
  return s.n - 1;
}
/** How far up the straight steps it is, 0 .. 1: the light grows by it. */
export const climbed = (s, m) => (m && Math.abs(m.x - s.x) < ICE.half + 4 ? clamp01((s.y - m.y) / (straight(s) * ICE.step)) : 0);
/** Whether it has come to where the stair narrows: from here the light takes it. */
export const begins = (s, m) => stepOf(s, m) >= 0 && m.y < s.y - straight(s) * ICE.step + 7;
/** Where a tap on the staircase, its narrow part or the hole leads: that step, or up into the light. */
export function tapped(s, p) {
  if (Math.abs(p.x - s.x) > ICE.half + 8 || p.y < s.top - 70 || p.y >= s.y) return null;
  const top = s.y - straight(s) * ICE.step + 5, x = Math.max(s.x - ICE.half + 8, Math.min(s.x + ICE.half - 8, p.x));
  return p.y < top + 8 ? { x: s.x, y: top } : { x, y: p.y };
}
/** Px one is shown over its flat place: up onto each step, then along it; 0 where a step begins and ends. */
export function liftAt(s, p) {
  const k = stepOf(s, p);
  if (k < 0) return 0;
  const { low, deep } = stepAt(s, k), u = (s.y - p.y - low) / deep;
  return ((ICE.lift * deep) / ICE.step) * Math.max(0, u < 0.3 ? u / 0.3 : (1 - u) / 0.7);
}
/** Seconds of the way out: until all is white, and until the road is there. */
export const climbS = () => ({ mid: LIGHT.fills, end: LIGHT.fills + LIGHT.out });
/** Where the creature is `t` seconds into it, begun at `from`: a step and a half further, toward the middle. */
export function climbAt(s, from, t) {
  const k = clamp01(t / LIGHT.walks), to = s.y - straight(s) * ICE.step - 18;
  return { x: from.x + (s.x - from.x) * 0.6 * k, y: from.y + (to - from.y) * k };
}
/** What the picture keeps to while they rise: the roof, down to the foot, up with the steps, back to the creature. */
export function eye(s, me) {
  if (s.st !== "rises") return null;
  const t = s.t, foot = { x: s.x, y: s.y - 24 }, top = { x: s.x, y: s.top + 34 }, mix = (p, q, k) => { const e = k * k * (3 - 2 * k); return { x: p.x + (q.x - p.x) * e, y: p.y + (q.y - p.y) * e }; };
  const low = mix(top, foot, 0.6);
  if (t < 0.3) return top;
  if (t < RISES.first) return mix(top, low, (t - 0.3) / (RISES.first - 0.3));
  if (t < RISES.back) return mix(low, top, clamp01((t - RISES.first) / (RISES.last - RISES.first)));
  return mix(top, me, clamp01((t - RISES.back) / (RISES.ends - RISES.back)));
}
