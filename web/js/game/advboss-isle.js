// THE TIDE LEVIATHAN ROUND ITS ISLAND (prototype "adv_leviathan_island"; the owner, 2026-12-29: "the player should be in like
// an island, like a small platform island, and then Leviathan could like circle around it"). The same trick as advboss-tide.js,
// whose leap, landing and way back it uses: stand on the sand, step out of the circle, and it strands itself. What is new is
// where it is between its attacks: under the water, on its way round the island, seen as a shape with a lantern and the rings it
// leaves. Its shape stops and swells for a second where it will come up: to the left, to the right or behind the
// island, never before it, where its picture would cover the sand. Nothing reaches it while it is under (`f.under`).
// No screen code. Drawing: advboss-strips-draw.js.
import { pending } from "./advmini-kit.js";

/** Every number of it that may still move. */
export const ISLE = {
  out: 60, over: 36,          // how far off the dry sand it swims: at the sides, and above and below (px)
  wide: 24,                   // under water it keeps this much further off to the sides, so that its shape never lies on the sand
  turn: 2.1,                  // how fast it goes round (rad/s)
  arc: [1.9, 4.2],            // how far round it goes before it comes up (rad)
  hp: 0.8,                    // its health, of what it has on the beach: it can be reached less of the time here
  wet: 1,                     // what a hit counts for while it is in the water
  tell: 1,                    // its shape swells this long where it will come up (s)
  rest: 0.7,                  // up, before it strikes and after (s)
  comes: 3, side: [0.46, 2.7, 2.6], // the second half: so long the foam warns before the sea comes over the sand; the side left dry: its middle this far out (of the sand's width), and how far it reaches (tiles)
  more: 0.4,                  // each rad further than a quarter round gives the leap's warning this much more (s)
};
const TAU = Math.PI * 2, SPOTS = [0, Math.PI, -Math.PI / 2];
const wrapped = (a) => ((a % TAU) + TAU) % TAU;
/** The island one stands on in this fight, in the map's own px: { x, y, rx, ry }; null: none (the fight as it was). */
export const isleOf = (a) => { const p = a.place, q = p && p.crossed && p.arena.isle; return q ? { x: q.x, y: q.y + p.ya * 16, rx: q.rx, ry: q.ry } : null; };
/** The way round, at angle `g` (0: to the right; a quarter back: behind the island). */
export const roundAt = (o, g) => ({ x: o.x + Math.cos(g) * (o.rx + ISLE.out), y: o.y + Math.sin(g) * (o.ry + ISLE.over) });
const angleOf = (o, x, y) => Math.atan2((y - o.y) / (o.ry + ISLE.over), (x - o.x) / (o.rx + ISLE.out));
/** From one angle to another: the turn, signed; `min` or more of it. */
function turnTo(from, to, min, dir) { let d = wrapped((to - from) * dir); if (d < min) d += TAU; return d * dir; }

/** Under it goes, and round to another side. */
export function goRound({ a, f, api, me }, s, laps = 0) {
  const o = s.isle, from = angleOf(o, f.x, f.y), last = s.rd ? s.rd.spot : null, ways = [];
  for (const g of SPOTS) for (const dir of [1, -1]) {
    const d = turnTo(from, g, ISLE.arc[0], dir); if (Math.abs(d) > ISLE.arc[1] || g === last) continue;
    ways.push({ g, d });
  }
  let w = ways.length ? ways[Math.floor(a.rand() * ways.length)] : { g: SPOTS[0], d: turnTo(from, SPOTS[0], ISLE.arc[0], 1) };
  w.d += Math.sign(w.d) * TAU * laps;
  s.rd = { part: "under", at: api.time, from, d: w.d, spot: w.g, s: Math.abs(w.d) / ISLE.turn, dx: f.x - roundAt(o, from).x, dy: f.y - roundAt(o, from).y };
  f.under = true; f.act = null;
}
/** Every moment of it that isn't the leap or the sand. True: it does nothing else now. */
export function round(ctx, s, v) {
  const { a, f, me, api } = ctx, T = api.time;
  if (!s.rd) goRound(ctx, s);
  const r = s.rd, t = T - r.at, o = s.isle;
  if (r.part === "under") {
    const k = Math.min(1, t / r.s), p = roundAt(o, r.from + r.d * k), near = Math.max(0, 1 - t / 0.7); // (from wherever it went under, onto its way)
    p.x += Math.cos(r.from + r.d * k) * ISLE.wide * Math.min(1, t / 0.6); p.x += r.dx * near; p.y += r.dy * near;
    if (Math.abs(p.x - f.x) > 0.2) f.face = p.x < f.x ? -1 : 1;
    api.teleport(p.x, p.y);
    if (k >= 1) { r.part = "tell"; r.at = T; }
  } else if (r.part === "tell" && t < ISLE.tell) {
    const p = roundAt(o, r.spot); if (r.spot !== SPOTS[2]) f.face = p.x < o.x ? 1 : -1; // (its head toward the island)
    api.teleport(p.x + Math.cos(r.spot) * ISLE.wide * (1 - t / ISLE.tell), p.y);
  } else if (r.part === "tell") {
    r.part = "up"; r.at = T; r.struck = 0; f.under = false; f.nextAt = T + ISLE.rest;
    v.splash = { x: f.x, y: f.y, at: T }; s.faced = f.face = me.x < f.x ? -1 : 1; s.turned = T;
  }
  if (r.part === "up") f.under = false;
  const p = roundAt(o, r.spot);
  v.isle = { part: r.part, t: T - r.at, x: p.x, y: p.y };
  return r.part !== "up";
}
/** Up: one blow from where it is, then the leap. */
export function strike({ a, f, me, api }, s) {
  if (!s.rd || s.rd.part !== "up" || !api.canAttack() || pending(a, f)) return;
  if (!s.rd.struck) {
    s.rd.struck = 1; s.n = (s.n || 0) + 1;
    api.attack(f.hp < f.max / 2 && s.n % 2 === 0 ? "undertow" : "spray_volley");
    f.nextAt = Math.min(f.nextAt, api.time + 2.2);
  } else { s.last = "lev_leap"; api.attack("lev_leap"); }
}
/** Its leap: up out of the water on the side away from who it is after, so that it comes right across the island.
 * { x, y } where, `d` how far round it goes to get there, `from` where from, `more` the time that takes on top (s). */
export function leapFrom(f, s, x, y) {
  const o = s.isle, from = angleOf(o, f.x, f.y), side = x < o.x ? 0 : Math.PI, d = [1, -1].map((dir) => turnTo(from, side, 0, dir)).sort((p, q) => Math.abs(p) - Math.abs(q))[0], p = roundAt(o, side);
  return { x: p.x, y: Math.max(o.y - 34, Math.min(o.y + 30, y - 18)), d: Math.abs(d) > TAU - 0.01 ? 0 : d, from, more: ISLE.more * Math.max(0, Math.abs(d) - Math.PI / 2) };
}
/** Who wades at the island's edge is leapt at in the water, where it doesn't strand; only never out in the deep. */
export function ontoSand(s, z, up) {
  const o = s.isle, dx = (z.x - o.x) / o.rx, dy = (z.y + up - o.y) / o.ry, d = Math.hypot(dx, dy);
  if (d > 1.12) { z.x = o.x + (dx / d) * 1.12 * o.rx; z.y = o.y + (dy / d) * 1.12 * o.ry - up; }
}
/** On that way, `k` 0 to 1. */
export function leapWay(s, up, k) {
  const p = roundAt(s.isle, up.from + up.d * k), end = roundAt(s.isle, up.from + up.d);
  return { x: p.x + (up.x - end.x) * k + Math.cos(up.from + up.d * k) * ISLE.wide * Math.min(1, k * 4, (1 - k) * 4), y: p.y + (up.y - end.y) * k };
}
/** The sand of one side of the island (-1: left, 1: right), and all of it: the map's tiles. */
function sandOf(a, o, side = 0) {
  const T = a.map.advTiles || a.map.tiles, cols = a.map.cols, out = [], [mid, rx, ry] = ISLE.side, cx = o.x + side * mid * o.rx;
  for (let y = Math.floor((o.y - o.ry) / 16) - 2; y <= (o.y + o.ry) / 16 + 2; y++) for (let x = Math.floor((o.x - o.rx) / 16) - 2; x <= (o.x + o.rx) / 16 + 2; x++) {
    const i = y * cols + x; if (!/^(sand|wet_sand)$/.test(T[i] || "")) continue;
    if (!side || Math.hypot((x * 16 + 8 - cx) / (rx * 16), (y * 16 + 8 - o.y) / (ry * 16)) <= 1) out.push(i);
  }
  return out;
}
/** The second half: at half its health the sea comes over the island but for one side, the one nearer to the player; it
 * keeps going round till the water is in. Each time it has lain on the sand the other side comes up dry, and only then
 * does the first go under, the foam ahead of it again. `pour(warn)`: the water becomes s.base (advboss-tide.js). */
export function rising(ctx, s, pour) {
  const { a, f, me, api } = ctx, o = s.isle, T = api.time, but = (...sides) => { const dry = new Set(sides.flatMap((q) => sandOf(a, o, q))); return new Set(sandOf(a, o).filter((i) => !dry.has(i))); };
  if (!s.act2) {
    if (f.hp > f.max / 2 || !(f.hp > 0) || !s.rd || s.rd.part !== "under" || api.shielded()) return;
    s.act2 = true; s.dry = me.x < o.x ? -1 : 1; s.base = but(s.dry); pour(ISLE.comes);
    const was = s.rd; goRound(ctx, s, 1); s.rd.spot = was.spot ?? s.rd.spot; f.nextAt = Math.max(f.nextAt, T + ISLE.comes + 0.8);
    s.rd.d = turnTo(s.rd.from, s.rd.spot, 0, Math.sign(s.rd.d)) + Math.sign(s.rd.d) * TAU; s.rd.s = Math.abs(s.rd.d) / ISLE.turn;
  } else if (s.turnSide) { s.turnSide = false; s.dry = -s.dry; s.base = but(-1, 1); pour(0.6); s.shut = true; }
  else if (s.shut && !s.next) { s.shut = false; s.base = but(s.dry); pour(ISLE.comes); }
}
/** Which side is dry now ({x, y}); null: all of it is. */
export const drySide = (s) => (s && s.isle && s.act2 ? { x: s.isle.x + s.dry * ISLE.side[0] * s.isle.rx, y: s.isle.y } : null);
