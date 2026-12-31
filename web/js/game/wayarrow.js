// The arrow to the boss's way in (prototype way_arrow; Chris, 2026-12-30: "after enough time, there should be an indicator pointing
// to where the boss location is for every level"). Rules only; wayarrow-draw.js draws it, adventure-ui.js says its line.
//   the clock   real seconds in the zone, as on a watch (`watch`, told by the screen every frame): on through flashcards, chests and
//               fights; not while the player has paused it or the app is away. Saved with the run (`a.sign`, a plain part of the area)
//   the arrow   comes after COMES seconds and stays until one goes in (Chris, 2026-12-30, after eight minutes in High pass without
//               ever seeing it: "Maybe we can make it like 2 minutes, 30 seconds"). Away only while one stands by the way in, and
//               BACK s more; and while one fights: a boss, or a mini boss near by that one has hurt in the last FIGHT s. One that
//               merely runs along (the Dahu circles whoever walks by, all over High pass) is no reason to hide it.
//               It points along the ground one can walk on, not through walls
//   the way out once the boss is beaten and it is out of the picture: the same arrow at once, with a star, along the walk to it
//   the map     shows the zone's own mark (a small picture of its way in: the bell, the willow, the keep) from the first moment to
//               the last (Chris, the same day: "on the top right map at all times have the boss location on there")
import { GUARDIANS } from "./advfoes.js";
import { downhill, walkField } from "./advworld.js";

/** Seconds in a zone before it comes: the one place to change it. */
export const COMES = 150;
/** s it stays away after one was at the way in and left again, and after the last blow one struck at a mini boss; px: how near that one is. */
export const BACK = 4, FIGHT = { s: 8, near: 220 };
/** s: a longer gap between two frames was the app away, not time played. */
const GAP = 5;
/** px: this near the way in is in the picture on every phone; `ahead`: how many tiles along the walk
 * it points; `again`: s between two looks at the way there. */
export const NEAR = { seen: { x: 104, y: 84 }, ahead: 11, again: 0.4, fresh: 5 };
const T = 16, W = { type: "grove", species: null }, dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const roads = new WeakMap(); // (area -> the walk there; never saved)
const now = new WeakMap(); // (area -> {watched, by, foe, hp, hit}: this moment's, never saved)
const nowOf = (a) => { let n = now.get(a); if (!n) now.set(a, (n = { watched: false, by: 1e9, foe: 0, hp: 0, hit: 1e9, isle: false })); return n; };

export const begin = (a) => { a.sign = { t: 0, on: false, told: false }; };
/** Real seconds gone by on the screen, asked every frame; `held`: the player has paused it. From then on the clock goes by these alone. */
export function watch(a, secs, held = false) {
  const s = a.sign; if (!s) return;
  nowOf(a).watched = true;
  if (!held && secs > 0 && secs < GAP && wanted(a)) s.t += secs;
}
const wayOf = (a) => a.things.find((t) => t.kind === "waystone");
/** The way in stands open: the arrow comes at once, whatever the clock says. (Before, a bare gold arrowhead of the enemies' kind did,
 * straight at the opening: in the lava zone at the crater's rim, past the steps one goes up by. Chris, 2026-12-30.) */
const opened = (a) => a.place.state === "open" && !!a.place.ready;
/** Where to go: the way in; over the parted sea, once one is on that path, the island. */
const goalOf = (a) => { const p = a.place, i = p.walks && opened(a) && p.nearIt && p.arena && p.arena.isle; return i ? { x: i.x, y: i.y + p.ya * T, isle: true } : wayOf(a); };
/** Whether there is still a way in to look for: shut, or open and waiting to be walked into (where El Testigo went, too). */
const wanted = (a) => !!(a.sign && a.place && !a.place.crossed && (a.place.state === "way" || opened(a)) && !a.over);
/** The boss is beaten: what one leaves by (a cart, a raft, a stair), or null. */
const outOf = (a) => (a.sign && a.place && a.place.crossed && a.place.state === "won" && !a.over ? a.things.find((t) => t.kind === "way_out") || null : null);
/** Is a fight on? `fight` is advbattle.js fightOn: {boss} or {mini}, and `foe`, its id. */
function busy(a, n, h, fight, m) {
  if (!fight) { n.foe = 0; return false; }
  if (!fight.mini) return true;
  const f = a.foes.find((o) => o.id === fight.foe); if (!f) return false;
  if (n.foe !== f.id) Object.assign(n, { foe: f.id, hp: f.hp, hit: 1e9 });
  n.hit = f.hp < n.hp ? 0 : n.hit + h; n.hp = f.hp;
  return n.hit < FIGHT.s && dist(f, m) < FIGHT.near;
}
/** One step; `fight`: the fight that is on, or null. */
export function tick(a, h, events, fight = null) {
  const s = a.sign, m = a.inst.mine[a.inst.me]; if (!s || !m) return;
  const n = nowOf(a), fights = busy(a, n, h, fight, m);
  if (!wanted(a)) { s.on = false; return; }
  if (!n.watched) s.t += h; // (nobody watches: a test, a simulation)
  const w = goalOf(a), here = !a.floors || m.y < a.place.h0, open = opened(a); if (!w) return;
  if (n.isle !== !!w.isle) { n.isle = !!w.isle; n.by = 1e9; } // (a new goal: at once)
  n.by = here && Math.abs(m.x - w.x) < NEAR.seen.x && Math.abs(m.y - w.y) < NEAR.seen.y ? 0 : n.by + h;
  s.on = (open || s.t >= COMES) && n.by >= BACK && !fights;
  if (s.on && !open && !s.told && !a.seal && !(a.inst.quiz && a.inst.quiz.card)) { s.told = true; if (a.world) a.world.stage = 3; events.push({ kind: "way-arrow", x: w.x, y: w.y }); }
}
/** The walk to the way in from everywhere: made when asked for, and again every few seconds, as a door may have opened. */
function road(a, w, rows = Math.floor(a.place.h0 / T)) {
  const at = a.inst.time, old = roads.get(a);
  if (old && old.x === w.x && old.y === w.y && at - old.at < NEAR.fresh && at >= old.at) return old;
  const cols = a.map.cols, stand = (x, y) => y < rows * T && a.ground.canStand(a.map, x, y, W); let from = null;
  for (let r = 0; r <= 6 && !from; r++) for (let dy = r; dy >= -r && !from; dy--) for (let dx = -r; dx <= r && !from; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && stand(w.x + dx * T, w.y + dy * T)) from = { x: w.x + dx * T, y: w.y + dy * T };
  const out = { x: w.x, y: w.y, at, cols, rows, field: from ? walkField(cols, rows, stand, from) : null, look: null }; roads.set(a, out); return out;
}
/** Where it points now: a spot some way along the walk, the way in itself when that is nearer; from another floor, the stairs. */
export function aim(a) {
  const w = goalOf(a), m = a.inst.mine[a.inst.me]; if (!w || !m) return null;
  if (w.isle) return { x: w.x, y: w.y };
  if (a.floors && m.y >= a.place.h0) { const F = a.map.floors.find((f) => m.y >= f.y0 * T && m.y < (f.y0 + f.rows) * T), ups = (a.floors.links || []).filter((l) => l.kind === "stairs" && l.down && F && l.down.y >= F.y0 * T && l.down.y < (F.y0 + F.rows) * T).map((l) => l.down).sort((p, q) => dist(p, m) - dist(q, m)); return ups.length ? { x: ups[0].x, y: ups[0].y } : null; }
  return along(a, road(a, w), w, m);
}
function along(a, R, w, m) {
  const time = a.inst.time; if (!R.field) return { x: w.x, y: w.y };
  if (R.look && time - R.look.at < NEAR.again && time >= R.look.at) return R.look.to;
  const mx = Math.floor(m.x / T), my = Math.floor(m.y / T); let at = -1;
  for (let r = 0; r < 20 && at < 0; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const x = mx + dx, y = my + dy, i = y * R.cols + x; if (x >= 0 && y >= 0 && x < R.cols && y < R.rows && R.field[i] < Infinity && (at < 0 || R.field[i] < R.field[at])) at = i; } // (in the water, or up on a hill: from the nearest shore)
  let to = { x: w.x, y: w.y };
  if (at >= 0 && R.field[at] > NEAR.ahead * T) { const line = downhill(R.field, R.cols, R.rows, at, NEAR.ahead), i = line.length ? line[line.length - 1] : at; to = { x: (i % R.cols) * T + 8, y: Math.floor(i / R.cols) * T + 8 }; }
  R.look = { at: time, to }; return to;
}
/** What the screen needs, or null: `on` the arrow, `map` the mark on both maps, `way` where it is, `to` where to point, `mark` whose
 * picture (the area), `boss`: who waits there (an id), or null. */
export function view(a) {
  const o = outOf(a), me = a.inst.mine[a.inst.me]; if (o && me) return { on: true, map: false, out: true, mark: null, way: { x: o.x, y: o.y }, to: along(a, road(a, o, a.map.rows), o, me), boss: null };
  const s = a.sign, p = a.place; if (!s || !p || p.crossed || a.over || !["way", "open", "enter"].includes(p.state)) return null;
  const w = wayOf(a), at = p.state !== "way" && p.guide && p.mouth ? p.mouth : goalOf(a); if (!w) return null; // (El Testigo has run off: where one follows)
  const on = s.on && wanted(a);
  return { on, map: true, mark: a.area, way: { x: at.x, y: at.y }, to: on ? aim(a) : null, boss: a.calm ? null : p.boss, name: a.calm ? null : (Object.values(GUARDIANS).find((g) => g.boss === (p.row.boss || p.boss)) || {}).name || null };
}
