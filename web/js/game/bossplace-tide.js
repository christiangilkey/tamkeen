// The way out to the Tide leviathan's island (prototype tide_walk; Chris, 2026-12-29, of the sign and button "Run down": "it's
// just not cinematic or logical or fits in the game at all"). The rules only; the drawing is bossplace-tide-draw.js, the place
// itself bossplaces.js walksOut.
//
// In plain words. The last card is answered and the tide bell swings: three tolls, a ring running out over the water at each.
// The world stands still for about four seconds (any press skips it): the picture goes out to sea, the water draws apart before
// it, and a path of bright sand lies bare from the bell to the last island; far out a long back rolls through the water, once;
// the picture comes back. From then on the path is ground like any other, for as long as the player likes: no sign, no button.
// In its last steps the sea closes behind, faster than one walks back, and carries a straggler along; on the island, with
// water all round, the leviathan rises. No dark, no jump to another place.
const clamp01 = (v) => Math.max(0, Math.min(1, v)), hypot = Math.hypot;
/** Seconds of the scene: the three tolls; when the water begins to part. */
export const BELL = { tolls: [0.15, 1, 1.85], parts: 0.45, looks: 0.95, rolls: 1.15, still: 0.8 };
/** The closing: how far before the island's edge it begins, how far behind the creature, and its speed (px, px a second). */
export const SHUT = { near: 72, behind: 150, pace: 250 };

/** A line's own numbers: {len, marks: how far along each of its points is}. */
export function measure(line) { const marks = [0]; for (let i = 1; i < line.length; i++) marks.push(marks[i - 1] + hypot(line[i].x - line[i - 1].x, line[i].y - line[i - 1].y)); return { marks, len: marks[marks.length - 1] }; }
/** The point `s` px along it. */
export function pointAt(line, { marks }, s) {
  let i = 1; while (i < line.length - 1 && s > marks[i]) i++;
  const k = clamp01((s - marks[i - 1]) / (marks[i] - marks[i - 1] || 1)), p = line[i - 1], q = line[i];
  return { x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k };
}
/** Where a spot is on it: {s: px along, off: px beside it}. */
export function onLine(line, { marks }, q) {
  let best = { s: 0, off: Infinity };
  for (let i = 1; i < line.length; i++) {
    const p = line[i - 1], r = line[i], L = (marks[i] - marks[i - 1]) ** 2 || 1, k = clamp01(((q.x - p.x) * (r.x - p.x) + (q.y - p.y) * (r.y - p.y)) / L), off = hypot(q.x - p.x - (r.x - p.x) * k, q.y - p.y - (r.y - p.y) * k);
    if (off < best.off) best = { s: marks[i - 1] + (marks[i] - marks[i - 1]) * k, off };
  }
  return best;
}
/** How far out from the island's middle a spot is: 1 is the edge of its sand. */
export const outOf = (isle, q) => hypot((q.x - isle.x) / isle.rx, (q.y - isle.y) / isle.ry);
/** What the scene and the closing need, worked out as the bell is rung: `line` from the bell to the island. */
export function plan(line, isle) {
  const m = measure(line); let shore = m.len;
  for (let s = 0; s <= m.len; s += 4) if (outOf(isle, pointAt(line, m, s)) <= 1) { shore = s; break; }
  const there = BELL.looks + 0.85 + m.len / 900, back = there + BELL.rolls;
  return { ...m, shore, there, back, ends: back + 0.55 + m.len / 1800 };
}
/** How far along the way the water has drawn back, `t` seconds in: a little ahead of the picture. */
export const bareTo = (s, t) => (t >= s.there ? Infinity : (s.len + 160) * clamp01((t - BELL.parts) / (s.there - BELL.parts)) ** 1.15);
/** Which side of the path's last stretch is open water: the one it doesn't come from (1 right, -1 left). */
export const openSide = (line) => (line.length > 2 && line[line.length - 2].x < line[line.length - 3].x ? -1 : 1);
/** How much of the water still lies over a spot close to the bell, 0 .. 1: that near, where the eye rests, it sinks away at once. */
export const sinks = (s, t) => { const k = clamp01((s - 150) / 70); return k + (1 - k) * 0.85 * clamp01(1 - (t - BELL.parts) / 0.4); };
/** What the picture keeps to: out along the way with the water, a look at the back, and home. Null once it is over. */
export function eye(line, s, t, me) {
  if (t >= s.ends) return null;
  const ease = (k) => { const u = clamp01(k); return u * u * (3 - 2 * u); }, end = pointAt(line, s, s.len), far = { x: end.x + openSide(line) * 95, y: end.y - 80 }, mix = (p, q, k) => ({ x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k });
  if (t < BELL.looks) return mix(me, line[0], ease(t / BELL.looks) * 0.6);
  if (t < s.there) { const k = ease((t - BELL.looks) / (s.there - BELL.looks)); return mix(mix(mix(me, line[0], 0.6), pointAt(line, s, s.len * k), Math.min(1, k * 4)), far, ease((k - 0.7) / 0.3)); } // (at the end a little aside, to where the back will roll)
  if (t < s.back) return far;
  return mix(far, me, ease((t - s.back) / (s.ends - s.back)));
}
