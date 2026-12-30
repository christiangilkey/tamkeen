// What whirls round the Word Collector in his final form (prototype collector_forms; Chris, 2026-12-30: "some of the stuff
// swirling around them should be other assets that move around"): torn pages, jars, shards of glass and violet sparks, each a
// little picture of its own on a tilted path round him, behind him and before him. They have one clock, which no move of his
// sets back. They take part in what he does and never hurt: nothing here has a warning's colour.
import { calm as wantsCalm } from "./daylight-ui.js";

const DIR = "boss/collector_storm/", TURN = Math.PI * 2, clamp = (v) => Math.max(0, Math.min(1, v)), ease = (v) => v * v * (3 - 2 * v);
/** The pictures of the pieces (PixelLab), each kind in one row of square cells. */
const ART = { page: { file: `${DIR}bit_page.png`, size: 32 }, jar: { file: `${DIR}bit_jar.png`, size: 32 }, shard: { file: `${DIR}bit_shard.png`, size: 24 }, spark: { file: `${DIR}bit_spark.png`, size: 16 } };
export const BITS = Object.values(ART).map((a) => a.file);
/** The four pages, each turning over in a round of its own: [first cell, how many, the cell it lies on the floor in]. */
const PAGES = [[0, 6, 0], [6, 8, 9], [14, 8, 14], [22, 8, 23]];
/** The picture of piece `p` at `ms` of the pieces' own clock: [its art, which cell, turned round]. Every piece keeps its kind and
 * starts at a place of its own in it. `lies`: on the floor. */
export function pictureOf(p, ms, lies = false) {
  const k = ms + p.i * 370;
  if (p.kind === "page") { const [from, n, flat] = PAGES[(p.i >> 1) % 4]; return [ART.page, lies ? flat : from + Math.floor(k / 105) % n, p.i % 3 === 0]; }
  if (p.kind === "jar") return [ART.jar, lies ? 4 + (p.i % 2) : Math.floor(k / 170) % 4, false];
  if (p.kind === "shard") return [ART.shard, p.i % 3, !lies && Math.floor(k / 260) % 2 > 0];
  return [ART.spark, Math.floor(k / 260) % 2, false];
}
/** Piece `p`'s picture with its middle on (x, y). */
export function drawPiece(g, want, p, ms, x, y, lies = false) {
  const [{ file, size }, i, turned] = pictureOf(p, ms, lies), img = want(file); if (!img) return;
  g.save(); g.translate(Math.round(x), Math.round(y)); if (turned) g.scale(-1, 1); g.drawImage(img, i * size, 0, size, size, -size / 2, -size / 2, size, size); g.restore();
}
const ORDER = ["page", "shard", "page", "jar", "page", "spark", "page", "shard", "page", "jar", "spark", "page", "shard", "page", "spark", "jar", "page", "shard"];
export const MANY = ORDER.length, FEW = 9, SLOW_MS = 26; // how many; how many on a slow phone, and from which time for one frame it is slow
const part = (i, k) => ((i + 1) * k) % 1; // (the same for each piece every time)
/** The pieces, each with its path: how wide, how flat, how tilted, how high, how fast, and where it comes to lie (never in the middle 40 px, where the old man will stand). */
export const PIECES = ORDER.map((kind, i) => { const side = i % 2 ? 1 : -1; return { kind, i, from: part(i, 0.618) * TURN, rx: 68 + part(i, 0.755) * 34, ry: 12 + part(i, 0.569) * 12, tilt: (part(i, 0.414) - 0.5) * 0.7, up: 46 + part(i, 0.324) * 50, speed: 1.35 + part(i, 0.871) * 0.6, lieX: side * (38 + part(i, 0.732) * 78), lieY: part(i, 0.236) * 14 - 6 }; });

/** Where your creature stands beside him in the ending nothing lies on it: those pieces come to lie further to the front. */
const clearOf = (x, y) => (Math.abs(x) > 34 && Math.abs(x) < 92 ? Math.max(y, 24 + (Math.abs(x) % 7)) : y);
/** Torn pages raining down through the room as he comes apart, `t` s after it: [{p, x, y, lies}] from his place on the ground. */
export function rainAt(t, still = false) {
  const out = [];
  for (let i = 0; i < 16; i++) {
    const p = { kind: i % 5 === 4 ? "shard" : "page", i: i + 20 }, at = 0.15 + part(i, 0.618) * 1.5, k = still ? 1 : (t - at) / (1.1 + part(i, 0.755) * 0.8); if (k < 0) continue;
    const x = (i % 2 ? 1 : -1) * (34 + part(i, 0.414) * 82), foot = clearOf(x, part(i, 0.236) * 22 - 6), u = Math.min(1, k); out.push({ p, x: x + (u < 1 ? Math.sin(t * 3 + i) * 9 * (1 - u) : 0), y: foot - 150 * (1 - u), lies: u >= 1 });
  }
  return out;
}
/** Pages torn off him as he is thrown from `a` to `b` in `over` s: each where he passed, sinking to the floor. */
export function trailAt(t, a, b, over) {
  const out = [];
  for (let i = 0; i < 12; i++) { const u = (i + 0.5) / 12, s = t - u * over; if (s < 0) continue; const e = 1 - (1 - u) ** 2, up = Math.max(0, 70 - part(i, 0.569) * 40 - s * 62), lies = up <= 0; out.push({ p: { kind: i % 4 === 3 ? "spark" : "page", i: i + 40 }, x: a.x + (b.x - a.x) * e + Math.sin(s * 3 + i) * (lies ? 0 : 6) + (part(i, 0.755) - 0.5) * 40, y: a.y + (b.y - a.y) * e - up, lies }); const l = out[out.length - 1], dx = l.x - b.x, dy = l.y + up - b.y; if (dy > -20 && dy < 24) l.y = b.y + clearOf(dx, dy) - up; }
  return out.filter((q) => !(q.lies && q.p.kind === "spark"));
}
/** What they do now, from the fight: "gather" (`t` 0 to 1), "rush", "flung", "down", "over", "swirl". */
export function moodOf(f, m = {}, now = 0) {
  if (f.leaving) return { is: f.leaveT < 0.02 ? "hangs" : "over" }; // (the moment of quiet after the last blow: all of it hangs in the air)
  if (f.fin && f.fin.worn != null) return { is: "down" };
  const s = f.show; if (s && s.tale === "opens" && s.t < 0.75) return { is: "gather", t: clamp(s.t / 0.75) };
  if (f.act && f.act.kind === "attack" && f.act.warnEnd > f.act.t) return { is: "rush" };
  return { is: m.landed != null && now - m.landed < 260 ? "flung" : "swirl" };
}
const WANTS = { gather: [1.5, 1, 0], rush: [2.3, 1.22, 0], flung: [1.9, 1.5, 0], swirl: [1, 1, 0], down: [0, 1.05, 1], hangs: [0, 1.06, 0], over: [0, 1.35, 1] }; // turning, how wide, lying
/** One frame on. `st`: {turn, spin, wide, lies, last, slow, n}, kept from frame to frame: `turn` only ever grows. */
export function step(st, mood, now, still = false) {
  const [spin, wide, lies] = WANTS[mood.is], dt = st.last == null ? 0 : Math.max(0, Math.min(0.05, (now - st.last) / 1000));
  if (st.last != null && now > st.last && now - st.last < 250) { st.ms += (now - st.last - st.ms) * 0.03; if (++st.n > 60 && st.ms > SLOW_MS) st.few = true; } // (once fewer, fewer for this fight: none come and go)
  st.last = now;
  if (still) { Object.assign(st, { spin: 0, wide: 1, lies }); return st; }
  const go = (a, b, rate) => a + (b - a) * (1 - Math.exp(-dt * rate));
  st.spin = go(st.spin, spin, 4); st.wide = go(st.wide, wide, mood.is === "flung" ? 14 : 3.2); st.lies = go(st.lies, lies, lies ? 2.6 : 3.4); if (mood.is === "hangs") st.spin *= Math.exp(-dt * 9); st.turn += dt * st.spin;
  return st;
}
export const begin = () => ({ turn: 0, spin: 1, wide: 1, lies: 0, last: null, ms: 16, n: 0, few: false });
/** Where piece `p` is, from his place on the ground: {x, y, front}; null: not here yet. `from`: where it comes flying from. */
export function placeOf(p, st, mood, from = null) {
  const a = p.from + st.turn * p.speed, c = Math.cos(a), s = Math.sin(a), rx = p.rx * st.wide;
  let x = c * rx, y = -p.up + s * p.ry * st.wide + c * rx * p.tilt * 0.45, front = s > 0;
  if (mood.is === "gather" && from) { const u = clamp((mood.t - (p.i / PIECES.length) * 0.45) / 0.55); if (u <= 0) return null; const e = ease(u); x = from.x + (x - from.x) * e; y = from.y + (y - from.y) * e - Math.sin(u * Math.PI) * 18; }
  const l = clamp(st.lies * 1.25 - (p.i % 5) * 0.05); if (l > 0) { const e = l * l; x += (p.lieX * (st.wide > 1.2 ? 1.25 : 1) - x) * l; y += (p.lieY - y) * e; if (l > 0.7) front = p.lieY > 0; }
  return { x, y, front, lies: l > 0.95 };
}

export function stormDraw({ ctx, want }) {
  const live = new Map();
  /** The pieces behind him ("back": also takes the step of this frame) or before him ("front"). */
  function draw(f, now, x, y, side, m = {}) {
    let st = live.get(f.id); if (!st) { live.set(f.id, (st = begin())); if (live.size > 4) live.delete(live.keys().next().value); }
    const still = wantsCalm(), mood = moodOf(f, m, now); if (side === "back") step(st, mood, now, still);
    const jars = (f.show && f.show.jars) || [], shudder = !still && m.hitAt != null && now - m.hitAt < 260 ? 1 : 0;
    for (const p of PIECES) {
      if (st.few && p.i >= FEW) break;
      const j = jars[p.i % 3], from = p.i % 2 && j ? { x: j.x - x, y: j.y - y - 50 } : { x: (p.i % 4 < 2 ? -1 : 1) * (120 + p.i * 4), y: -128 };
      const at = placeOf(p, st, mood, still ? null : from); if (!at || at.front !== (side === "front") || (at.lies && p.kind === "spark")) continue;
      drawPiece(ctx, want, p, still ? 0 : st.turn * 620 + now * 0.4, x + at.x + (shudder ? (Math.floor(now / 40 + p.i) % 2 ? 2 : -2) : 0), y + at.y, at.lies);
    }
  }
  /** Which picture of the storm's own strips shows now. */
  const cell = (f) => Math.floor(((live.get(f.id) || { turn: 0 }).turn * 1000) / 110) % 8;
  return { draw, cell, few: (f) => !!(live.get(f.id) || {}).few };
}
