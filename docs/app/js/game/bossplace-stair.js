// The way out of the lake under High pass: a staircase that rises (prototype ice_stairs; Chris, 2026-12-29: "after you defeat
// the Leviathan, there should be like an animation to where the staircase rises up dramatically from the location where you
// beat him to where you can exit out of the top of the hole", and "it should like click up step by step"). The rules only; the
// drawing is bossplace-stair-draw.js, the place itself bossplaces.js. Since 2026-12-30 other places have one too, each a row of
// bossplace-exits.js (its pictures, its ground, its sounds): what is said of ice here goes for basalt as well.
//
// In plain words. He is beaten and it is quiet for a moment (`waits`: the world goes on). Then the world stands still for
// about three seconds (`rises`): broad steps of ice and snow push up one after the other, from the floor nearest to where he
// was beaten up to the cave's back wall, the later ones faster; then the wall breaks open over the last and daylight falls down them.
// After that they stand (`up`). The steps are real ground: the player walks up and down them as they like,
// raised a little by each; their sides are ice nobody passes. All the steps are the same, straight up into an opening as
// wide as they are, and one walks all the way: whoever goes through the opening, anywhere across it, is out: two steps more
// by itself, the light grows until it fills the picture, and the road is there. (Chris, 2026-12-30: "just make it go straight
// up all the way into an entrance. And this weird like half straight up then half of it narrowing design is just
// off-putting". Before, it narrowed and took one out halfway.) What still lies about is said on the first step.
//
// SAFE. The staircase is placed when the scene begins, on dry floor that can be walked to, never on or just beside the
// creature; what lies under it is put before its foot; it is kept only if the creature can still walk to its foot. Where no
// such place is found the old way out stands there with its button.
import { EXITS } from "./bossplace-exits.js";
import { drawnIn, sizeAt } from "./way-depth.js";

const T = 16;
/** Seconds: the quiet before; then from the scene's start: the first step, the last one, the wall cracks and breaks (`roof`), the glint, its end. */
export const RISES = { quiet: 1.4, first: 0.4, last: 1.75, each: 0.26, cracks: 1.6, roof: 2.15, glint: 2.6, back: 2.95, ends: 3.5, fade: 0.6 };
/** A wall drawn in many pictures opens as one flowing scene, a little longer. */
export const FLOW = { last: 1.1, from: 0.9, roof: 3, glint: 3.2, back: 3.55, ends: 4.2 };
/** The seconds of one place's scene: its row's own `times` (bossplace-exits.js), else FLOW for a wall of eight pictures or more, else RISES. */
const times = {};
export function timesOf(look) {
  const k = look || "ice"; if (times[k]) return times[k]; const E = EXITS[k] || EXITS.ice, H = E.art.hall;
  return (times[k] = { ...RISES, ...(H && H.stages.length >= 8 ? FLOW : {}), ...(E.times || {}) });
}
/** From so many seconds on a tap goes straight to its end (not at once: the last blow's own taps are still coming). */
export const TAP_S = 1;
/** Its shape: `step` px a step is deep in the picture (a tile: the steps are real floor); `half` the stair's width; `top` px from
 * the room's first row to the top step's back edge, where the opening `door` px high stands on it; `rows` those its foot may be
 * in: eight steps, or nine (`more` further down, only when no other place will do); `wide` tiles; `side` tiles off the room's
 * middle at most; `flank`: tiles of rock or ice beside it that nobody walks on; `keep`: how far off its middle one may walk, px;
 * `edges`: where each step begins, px over the foot, and last where the top one ends, for a drawing whose steps are not all alike
 * (`n` of them and no other number: then `top` follows from the foot); `pace`: how fast one walks
 * on it, as a share of walking; `narrow`: the lane's width at the top, px, for a drawing that narrows: whoever walks up gets smaller
 * with it (way-depth.js; 0: as wide as at the foot). A place's own numbers: bossplace-exits.js, `shape`. */
export const ICE = { step: 16, half: 32, top: 48, door: 64, rows: [10, 11], more: 3, wide: 4, side: 6, flank: 1, keep: 99, n: 0, pace: 0.78, lift: 4, narrow: 0 };
/** The measures of a staircase that stands: by its place's row. */
const shapes = {};
export const shapeOf = (s) => shapes[s.look || "ice"] || (shapes[s.look || "ice"] = { ...ICE, ...(EXITS[s.look || "ice"] || EXITS.ice).shape });
/** The last row of tiles one walks on: the first bit of floor in the opening. */
const lastRow = (s) => Math.floor((s.top - 10) / T);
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
export function plan({ spot, mid, y0, clear = [], free, reach, look = "ice" }) {
  const S = shapeOf({ look }), cx = Math.floor(mid.x / T), list = [];
  for (let r = S.rows[0]; r <= S.rows[1] + S.more; r++) for (let x0 = cx - S.side - 2; x0 <= cx + S.side - 2; x0++) {
    const y = (y0 + r + 1) * T, s = { look, x: (x0 + S.wide / 2) * T, y, top: S.edges ? y - S.edges[S.n] : y0 * T + S.top }; s.n = S.n || (s.y - s.top) / S.step;
    if (clear.some((q) => Math.abs(q.x - s.x) < S.half + S.flank * T + 9 && q.y > s.top - 8 && q.y < s.y + 14)) continue;
    let good = true;
    for (let ty = y0 + r; ty <= y0 + r + 2 && good; ty++) for (let tx = x0; tx < x0 + S.wide; tx++) if (!free(tx, ty)) { good = false; break; }
    if (good) list.push({ s, d: Math.hypot(s.x - spot.x, s.y - spot.y) + (r > S.rows[1] ? 1000 : 0) });
  }
  list.sort((p, q) => p.d - q.d);
  for (const { s } of list.slice(0, 12)) if (reach(shut(s))(Math.floor(s.x / T), s.y / T - 1)) return s;
  return null;
}
/** When picture `k` (1 ..) of the `n` a wall opens in shows, `there`: its steps stand there from the start. The last: it is open. */
export const stageAt = (k, n, R = RISES) => { const from = R.from || R.first + 0.5; return from + ((R.roof - from) * (k - 1)) / Math.max(1, n - 1); };
/** One that has its place in the room's back wall (bossplace-hall-draw.js): `at` is the middle of its foot. */
export function stands(at, look) { const S = shapeOf({ look }); return { look, x: at.x, y: at.y, top: at.y - S.edges[S.n], n: S.n }; }
/** The tiles of the steps and of the first bit of floor in the opening, walkable whatever lies under them (snow, or the lake's edge). */
export function walked(s) {
  const S = shapeOf(s), out = [], x0 = s.x / T - S.wide / 2;
  for (let ty = s.y / T - 1; ty >= lastRow(s); ty--) for (let c = 0; c < S.wide; c++) out.push([x0 + c, ty]);
  return out;
}
/** The tiles nobody walks on once it stands: beside the steps (their shards) and the opening, and behind it. */
export function shut(s) {
  const S = shapeOf(s), out = [], x0 = s.x / T - S.wide / 2;
  for (let ty = lastRow(s); ty < s.y / T; ty++) for (let q = 0; q < S.flank; q++) out.push([x0 - 1 - q, ty], [x0 + S.wide + q, ty]);
  for (let c = 0; c < S.wide; c++) out.push([x0 + c, lastRow(s) - 1]);
  return out;
}
/** Whether a spot lies under it, or under the ice at its sides. */
export const under = (s, p, more = 0) => Math.abs(p.x - s.x) < shapeOf(s).half + shapeOf(s).flank * T + more && p.y > s.top - more && p.y < s.y + more;
/** Step `k`'s place: {low: px over the foot where it begins, deep, wide}. */
export function stepAt(s, k) {
  const { edges: e, step, half } = shapeOf(s);
  return e ? { low: e[k], deep: e[k + 1] - e[k], wide: 2 * half } : { low: k * step, deep: step, wide: 2 * half };
}
/** How high it is with `n` steps. */
export const tall = (s) => stepAt(s, s.n - 1).low + stepAt(s, s.n - 1).deep;
/** Which step the creature stands on (0 the lowest), -1 beside it. */
export function stepOf(s, m) {
  if (Math.abs(m.x - s.x) >= shapeOf(s).half || m.y >= s.y || m.y <= s.top - T) return -1;
  for (let k = 0; k < s.n; k++) { const q = stepAt(s, k); if (s.y - m.y < q.low + q.deep) return k; }
  return s.n - 1;
}
/** How far up the steps it is, 0 .. 1: the light grows by it. */
export const climbed = (s, m) => (m && Math.abs(m.x - s.x) < shapeOf(s).half + 4 ? clamp01((s.y - m.y) / (s.y - s.top)) : 0);
/** Whether it has gone through the opening, wherever across it: from here the light takes it. */
export const begins = (s, m) => Math.abs(m.x - s.x) < shapeOf(s).half && m.y < s.top - 1 && m.y > s.top - 2 * T;
/** WHERE ONE IS TAKEN IN (Chris, 2026-12-30: "big enough to where it encompasses the places the area the player is likely to walk
 * into. Like not just a specific small point"). Once it stands, whoever walks up to the drawn steps anywhere across them, or up to
 * `beside` px beside them, straight on or at a slant, is led sideways onto them as it goes, then up their middle. Whoever only
 * walks along before them is left alone. `deep`: so far before the foot, px; `up`: how much of the stick must point up; `fast`: px a second. */
export const TAKES = { beside: 16, deep: 22, up: 0.42, fast: 150 };
/** Half the width before it that takes one in: the drawn steps' foot and a little more on each side. */
export const mouthHalf = (s) => { const S = shapeOf(s); const room = EXITS[s.look] && EXITS[s.look].room, neck = room && room.neck; return neck ? neck.half : Math.max(S.half, (S.across || 0) / 2) + TAKES.beside; }; // (in a passage: its full width)
/** How far sideways one is led within `h` seconds; `move`: where it wants to go, {x, y}, 1 long at most, or null. */
export function takenIn(s, m, move, h) {
  if (!move) return 0;
  const len = Math.hypot(move.x, move.y), off = m.x - s.x, S = shapeOf(s), room = Math.max(4, S.half - 14), over = Math.abs(off) - room;
  if (len < 0.2 || -move.y / len < TAKES.up || over <= 0 || Math.abs(off) > mouthHalf(s) || m.y < s.y - 6 || m.y > s.y + TAKES.deep) return 0;
  return -Math.sign(off) * Math.min(over, TAKES.fast * h);
}
/** Where a tap on the staircase or its opening leads: that step, or out into the light. */
export function tapped(s, p) {
  const S = shapeOf(s), off = Math.min(S.half - 8, S.keep);
  if (Math.abs(p.x - s.x) > mouthHalf(s) || p.y < s.top - S.door - 8 || p.y >= s.y) return null;
  const top = s.top - 8, x = Math.max(s.x - off, Math.min(s.x + off, p.x));
  return p.y < s.top + 6 ? { x, y: top } : { x, y: p.y };
}
/** Px one is shown over its flat place: up onto each step, then along it; 0 where a step begins and ends. */
export function liftAt(s, p) {
  const k = stepOf(s, p);
  if (k < 0 || s.y - p.y < (shapeOf(s).flat || 0)) return 0; // (`flat`: level ground before the first step)
  const { low, deep } = stepAt(s, k), u = (s.y - p.y - low) / deep;
  return ((shapeOf(s).lift * deep) / 16) * Math.max(0, u < 0.3 ? u / 0.3 : (1 - u) / 0.7);
}
/** A staircase whose drawing narrows, as a way with depth; null: it is as wide at the top as at its foot. */
const depthOf = (s) => { const S = shapeOf(s); return S.narrow ? { x: s.x, foot: s.y, top: s.top, wide: S.across || 2 * S.half, narrow: S.narrow, n: s.n } : null; };
/** How large whoever stands there is shown, and how fast it goes. */
export const sizeOn = (s, p) => { const w = p.y < s.y && Math.abs(p.x - s.x) < shapeOf(s).half && depthOf(s); return w ? sizeAt(w, p.y) : 1; }; // (through the opening too: it stays as small as at the top)
/** On a narrow one: how far to its middle it is led within `h` seconds, so that no foot stands on what is beside the steps. */
export function led(s, m, h) {
  const deep = stepOf(s, m) >= 0 && depthOf(s); if (deep) return drawnIn(deep, m, h);
  const keep = shapeOf(s).keep, over = Math.abs(m.x - s.x) - keep;
  return over > 0 && stepOf(s, m) >= 0 ? -Math.sign(m.x - s.x) * Math.min(over, 70 * h) : 0;
}
/** Seconds of the way out: until all is white, and until the road is there. */
export const climbS = () => ({ mid: LIGHT.fills, end: LIGHT.fills + LIGHT.out });
/** Where the creature is `t` seconds into it, begun at `from`: straight on into the opening, a step and a half. */
export function climbAt(s, from, t) {
  const k = clamp01(t / LIGHT.walks), to = s.top - 26;
  return { x: from.x, y: from.y + (to - from.y) * k };
}
/** Seconds the picture takes to show the shut wall, there and back. */
export const HALL_LOOK = 1.3;
/** What it keeps to as a boss is named before a wall that is the way out: up to the wall and back to the creature, `u` 0 .. 1. */
export function hallEye(hall, me, u) {
  const k = Math.min(1, Math.max(0, Math.min(u, 1 - u)) * 3), e = k * k * (3 - 2 * k), to = { x: hall.x, y: hall.y - Math.min(70, (EXITS[hall.look] ? EXITS[hall.look].art.hall.h : 240) / 2 - 10) };
  return { x: me.x + (to.x - me.x) * e, y: me.y + (to.y - me.y) * e };
}
/** What it keeps to in the quiet moment after the last blow: over to where he falls, and there until he is down. `f`: {x, y, t}. */
export function fallEye(f, me) {
  const k = clamp01(f.t / 0.45), e = k * k * (3 - 2 * k);
  return { x: me.x + (f.x - me.x) * e, y: me.y + (f.y - 16 - me.y) * e };
}
/** What the picture keeps to while they rise: from the creature to the foot, up with the steps, the opening, back to the creature. */
export function eye(s, me) {
  if (s.st !== "rises") return null;
  const RISES = timesOf(s.look), t = s.t, foot = { x: s.x, y: s.y - 60 }, top = { x: s.x, y: s.top + 28 }, mix = (p, q, k) => { const u = clamp01(k), e = u * u * (3 - 2 * u); return { x: p.x + (q.x - p.x) * e, y: p.y + (q.y - p.y) * e }; };
  if (t < RISES.first) return mix(s.saw ? { x: s.saw.x, y: s.saw.y - 16 } : me, foot, t / RISES.first); // (from where he fell)
  if (t < RISES.back) return mix(foot, top, (t - RISES.first) / (RISES.last - RISES.first));
  return mix(top, me, (t - RISES.back) / (RISES.ends - RISES.back));
}
