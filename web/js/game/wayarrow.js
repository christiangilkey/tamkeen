// The arrow to the boss's way in (prototype way_arrow; Chris, 2026-12-30: "after enough time, there should be an indicator pointing
// to where the boss location is for every level"). Rules only; wayarrow-draw.js draws it, adventure-ui.js says its line.
//   the clock   runs from the moment one comes into a zone, on through flashcards and fights; not while the game is paused or
//               shut (nothing steps then), and it is saved with the run (`a.sign`, a plain part of the area)
//   the arrow   comes after COMES seconds, never during a boss's or a mini boss's fight, and goes for good once one has been at
//               the way in; it points along the ground one can walk on, not through walls
//   the way out once the boss is beaten and it is out of the picture: the same arrow at once, with a star, along the walk to it
//               shows for SHOWS seconds, then rests for RESTS, and so on; not at all while the way in can be seen
//   the map     shows the zone's own mark (a small picture of its way in: the bell, the willow, the keep) from the first moment to
//               the last (Chris, the same day: "on the top right map at all times have the boss location on there")
import { GUARDIANS } from "./advfoes.js";
import { downhill, walkField } from "./advworld.js";

/** Seconds in a zone before it comes: the one place to change it. */
export const COMES = 120;
/** s it shows at a time, and rests in between. */
export const SHOWS = 9, RESTS = 21;
/** px: this near one is at the way in; it is found once it is in the picture on every phone; `ahead`: how many tiles along the walk
 * it points; `again`: s between two looks at the way there. */
export const NEAR = { at: 64, seen: { x: 104, y: 84 }, ahead: 11, again: 0.4, fresh: 5 };
const T = 16, W = { type: "grove", species: null }, dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const roads = new WeakMap(); // (area -> the walk there; never saved)

export const begin = (a) => { a.sign = { t: 0, on: false, met: false, seen: false, told: false }; };
const wayOf = (a) => a.things.find((t) => t.kind === "waystone");
/** Whether there is still a way in to look for. */
const wanted = (a) => !!(a.sign && a.place && !a.place.crossed && a.place.state === "way" && !a.over);
/** The boss is beaten: what one leaves by (a cart, a raft, a stair), or null. */
const outOf = (a) => (a.sign && a.place && a.place.crossed && a.place.state === "won" && !a.over ? a.things.find((t) => t.kind === "way_out") || null : null);
/** One step; `fighting`: a boss or a mini boss is up. */
export function tick(a, h, events, fighting = false) {
  const s = a.sign, m = a.inst.mine[a.inst.me]; if (!s || !m) return;
  if (!wanted(a)) { s.on = false; return; }
  s.t += h;
  const w = wayOf(a), here = !a.floors || m.y < a.place.h0; if (!w) return;
  if (here && Math.abs(m.x - w.x) < NEAR.seen.x && Math.abs(m.y - w.y) < NEAR.seen.y) s.seen = true;
  if (here && dist(m, w) < NEAR.at) s.met = true;
  s.on = s.t >= COMES && !s.met && !fighting;
  if (s.on && !s.told && !a.seal && !(a.inst.quiz && a.inst.quiz.card)) { s.told = true; if (a.world) a.world.stage = 3; events.push({ kind: "way-arrow", x: w.x, y: w.y }); }
}
/** The walk to the way in from everywhere: made when asked for, and again every few seconds, as a door may have opened. */
function road(a, w, rows = Math.floor(a.place.h0 / T)) {
  const now = a.inst.time, old = roads.get(a);
  if (old && old.x === w.x && old.y === w.y && now - old.at < NEAR.fresh && now >= old.at) return old;
  const cols = a.map.cols, stand = (x, y) => y < rows * T && a.ground.canStand(a.map, x, y, W); let from = null;
  for (let r = 0; r <= 6 && !from; r++) for (let dy = r; dy >= -r && !from; dy--) for (let dx = -r; dx <= r && !from; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && stand(w.x + dx * T, w.y + dy * T)) from = { x: w.x + dx * T, y: w.y + dy * T };
  const out = { x: w.x, y: w.y, at: now, cols, rows, field: from ? walkField(cols, rows, stand, from) : null, look: null }; roads.set(a, out); return out;
}
/** Where it points now: a spot some way along the walk, the way in itself when that is nearer; from another floor, the stairs. */
export function aim(a) {
  const w = wayOf(a), m = a.inst.mine[a.inst.me]; if (!w || !m) return null;
  if (a.floors && m.y >= a.place.h0) { const F = a.map.floors.find((f) => m.y >= f.y0 * T && m.y < (f.y0 + f.rows) * T), ups = (a.floors.links || []).filter((l) => l.kind === "stairs" && l.down && F && l.down.y >= F.y0 * T && l.down.y < (F.y0 + F.rows) * T).map((l) => l.down).sort((p, q) => dist(p, m) - dist(q, m)); return ups.length ? { x: ups[0].x, y: ups[0].y } : null; }
  return along(a, road(a, w), w, m);
}
function along(a, R, w, m) {
  const now = a.inst.time; if (!R.field) return { x: w.x, y: w.y };
  if (R.look && now - R.look.at < NEAR.again && now >= R.look.at) return R.look.to;
  const mx = Math.floor(m.x / T), my = Math.floor(m.y / T); let at = -1;
  for (let r = 0; r < 20 && at < 0; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const x = mx + dx, y = my + dy, i = y * R.cols + x; if (x >= 0 && y >= 0 && x < R.cols && y < R.rows && R.field[i] < Infinity && (at < 0 || R.field[i] < R.field[at])) at = i; } // (in the water, or up on a hill: from the nearest shore)
  let to = { x: w.x, y: w.y };
  if (at >= 0 && R.field[at] > NEAR.ahead * T) { const line = downhill(R.field, R.cols, R.rows, at, NEAR.ahead), i = line.length ? line[line.length - 1] : at; to = { x: (i % R.cols) * T + 8, y: Math.floor(i / R.cols) * T + 8 }; }
  R.look = { at: now, to }; return to;
}
/** What the screen needs, or null: `on` the arrow, `map` the mark on both maps, `way` where it is, `to` where to point, `mark` whose
 * picture (the area), `boss`: who waits there (an id), or null. */
export function view(a) {
  const o = outOf(a), me = a.inst.mine[a.inst.me]; if (o && me) return { on: true, map: false, out: true, mark: null, way: { x: o.x, y: o.y }, to: along(a, road(a, o, a.map.rows), o, me), boss: null };
  const s = a.sign, p = a.place; if (!s || !p || p.crossed || a.over || !["way", "open", "enter"].includes(p.state)) return null;
  const w = wayOf(a), at = p.state !== "way" && p.guide && p.mouth ? p.mouth : w; if (!w) return null; // (El Testigo has run off: where one follows)
  const on = p.state === "way" && s.on && (s.t - COMES) % (SHOWS + RESTS) < SHOWS;
  return { on, map: true, mark: a.area, way: { x: at.x, y: at.y }, to: on ? aim(a) : null, boss: a.calm ? null : p.boss, name: a.calm ? null : (Object.values(GUARDIANS).find((g) => g.boss === (p.row.boss || p.boss)) || {}).name || null };
}
