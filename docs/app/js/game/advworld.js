// Adventure's bigger areas, where the Waystone has to be found (prototype "adv_big_areas"; the owner, 2026-12-23: "I want
// it to be rewarding to explore, and I think maybe they should be a bit bigger. I want them to actually have to move
// around to try to find the teleporter as well"). No screen code: advworld-draw.js draws it, advworld-ui.js says it.
//
// In plain words. An area's map was laid out as a battle arena, so the Waystone always stood about 440 px from the
// start: a walk of five or six seconds, whatever the map's size. In a big area:
//   - the map is about twice the ground (BIG_AREAS), and the Waystone stands far off, in any direction;
//   - it isn't on the mini-map until the player has seen it;
//   - the place itself points to it:
//       the old road   worn road stones in broken stretches, crossing the area on their way to the Waystone. They wake
//                      as you pass, and the light runs on along the road, always toward the stone;
//       the hum        every few seconds the sleeping stone hums, and a thin ring runs out over the ground from it;
//       a wayfarer     a Muffle resting about halfway points the way, and says it in the language being learned;
//   - nobody is lost for long. HELP: after three quarters of a minute of looking the hum reaches the whole area; before a
//     minute and a half a guiding light comes and goes ahead of the player; after three the stone is on the map. Looking is
//     walking about with no fight on: fights, chests and cards don't count, so nobody is handed the stone for staying to
//     fight. A tap on "Find the Waystone" calls the light at once, and it comes by itself after six minutes in the area.
// The birds that take off as you come near are here too: they mean nothing, they only live there.
//
// The engine (advbattle.js) calls: sizeOf, newWorld (as the things are placed), tick (every step), view, crowd (which
// foes count as awake), callLight. Making a new area big is one row in BIG_AREAS.
import { seeded } from "./advareas.js";
import { WATERY, PROPS } from "./battlemap.js";
import { wayWord } from "./advworldwords.js";

/** The areas that are big: their size in tiles, and how many satchels lie about (4 in an ordinary one). */
export const BIG_AREAS = {
  shore: { cols: 116, rows: 70, satchels: 5 },
};
/** The size area `id` is made at. */
export const sizeOf = (id, info, on = false) => { const b = on ? BIG_AREAS[id] : null; return b ? { cols: b.cols, rows: b.rows } : { cols: info.cols, rows: info.rows }; };

/** Where the Waystone may stand: this far along from the start (shares of the longest walk there is), at least `min` px
 * of walking, on open ground: `open` of the tiles within `openR` can be stood on (its guardian needs the room). */
export const WAY = { from: 0.42, to: 0.9, min: 620, open: 0.75, openR: 7 };
/** It is seen once this near across and down: inside the picture on a phone held upright and on a computer alike. */
export const SEEN = { x: 165, y: 150 };
/** Seconds of looking (walking, no fight on) before each help comes; `all`: seconds in the area, whatever was done, by
 * which the light comes anyway. `pace`: px/s that counts as walking; `fight`: a foe engaged this near is a fight. */
export const HELP = { hum: 45, light: 90, map: 180, all: 360, pace: 25, fight: 130 };
/** The hum: a ring every `every` s, running out at `speed` px/s to `r` px; `wide` once the help has begun. */
export const HUM = { every: 4.5, speed: 300, r: 430, wide: 1350 };
/** Road stones: `gap` px between two of a stretch, `run` of them, then `skip` px of nothing. */
export const ROAD = { gap: 34, run: [3, 5], skip: [90, 170], from: [210, 400], wake: 30, next: 5, beat: 0.16 };
export const GUIDE = { ahead: 96, speed: 150, lost: 260 };
/** Foes this near count as awake (the wave maker); past `most` on the whole map, one far off and idle slips away. */
export const CROWD = { near: 640, most: 14, far: 760 };
export const BIRDS = { flocks: 5, each: 3, scare: 62, back: 24 };

const T = 16;
const dist = (p, q) => Math.hypot(q.x - p.x, q.y - p.y);
const W = { type: "grove", species: null };
const centre = (i, cols) => ({ x: (i % cols) * T + 8, y: Math.floor(i / cols) * T + 8 });

/** How far every tile is to walk from `from`, in px (Infinity: no way there): eight ways round, never cutting a corner. */
export function walkField(cols, rows, stand, from) {
  const far = new Float64Array(cols * rows).fill(Infinity);
  const ok = new Uint8Array(cols * rows);
  for (let i = 0; i < ok.length; i++) { const p = centre(i, cols); ok[i] = stand(p.x, p.y) ? 1 : 0; }
  const s = Math.floor(from.y / T) * cols + Math.floor(from.x / T);
  if (!(s >= 0 && s < ok.length)) return far;
  far[s] = 0;
  // (rings of equal cost: 10 a step, 14 a slanting one, so no sorting is needed)
  let level = 0, left = 1;
  const rings = [[s]];
  while (left > 0 && level < rings.length + 15) {
    const ring = rings[level];
    if (ring) for (const c of ring) {
      left--;
      if (far[c] < level) continue;
      const x = c % cols, y = (c - x) / cols;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy, n = ny * cols + nx;
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || !ok[n]) continue;
        if (dx && dy && (!ok[y * cols + nx] || !ok[ny * cols + x])) continue;
        const d = level + (dx && dy ? 14 : 10);
        if (d < far[n]) { far[n] = d; (rings[d] || (rings[d] = [])).push(n); left++; }
      }
    }
    rings[level] = null;
    level++;
  }
  for (let i = 0; i < far.length; i++) far[i] *= T / 10;
  return far;
}
/** The way down a field (walkField from the goal) from tile `i`: the tiles to the goal. */
export function downhill(field, cols, rows, i, most = 400) {
  const out = [];
  for (let k = 0; k < most && field[i] > 0 && field[i] < Infinity; k++) {
    const x = i % cols, y = (i - x) / cols;
    let best = i;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy, n = ny * cols + nx;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || field[n] >= field[best]) continue;
      if (dx && dy && (field[y * cols + nx] === Infinity || field[ny * cols + x] === Infinity)) continue;
      best = n;
    }
    if (best === i) break;
    out.push((i = best));
  }
  return out;
}

/** Lay the area's world: where the Waystone stands and all that points to it. `fits(p)`: whether the Waystone's slab
 * lies on good ground there (the engine's). Its own random numbers, from the area's seed. Null: no room anywhere, and
 * the engine places the stone as it does in every area. */
export function newWorld(a, { seed = 1, fits = () => true } = {}) {
  const row = BIG_AREAS[a.area];
  if (!row) return null;
  const { cols, rows } = a.map, rand = seeded((seed ^ 0x3a7e57) >>> 0);
  const me = a.inst.starts.me;
  const stand = (x, y) => a.ground.canStand(a.map, x, y, W);
  const field = walkField(cols, rows, stand, me); // (from the start)
  let longest = 0;
  for (const d of field) if (d < Infinity && d > longest) longest = d;
  const openAt = (i) => {
    const cx = i % cols, cy = Math.floor(i / cols), R = WAY.openR;
    let n = 0, all = 0;
    for (let y = cy - R; y <= cy + R; y += 2) for (let x = cx - R; x <= cx + R; x += 2) { all++; if (x >= 0 && y >= 0 && x < cols && y < rows && field[y * cols + x] < Infinity) n++; }
    return n / all;
  };
  const place = (lo, hi, open) => {
    const cand = [];
    for (let i = 0; i < field.length; i++) if (field[i] >= Math.max(WAY.min, longest * lo) && field[i] <= longest * hi) cand.push(i);
    if (!cand.length) return null;
    const ang = rand() * Math.PI * 2; // (any way round, not only the long sides: the one nearest a direction rolled first)
    const off = (i) => { const p = centre(i, cols); return Math.abs(Math.atan2(Math.sin(Math.atan2(p.y - me.y, p.x - me.x) - ang), Math.cos(Math.atan2(p.y - me.y, p.x - me.x) - ang))); };
    const few = Array.from({ length: Math.min(160, cand.length) }, () => cand[Math.floor(rand() * cand.length)]).map((i) => ({ i, k: off(i) - field[i] / 1400 })).sort((p, q) => p.k - q.k).map((o) => o.i); // (that way, and the further the better)
    for (const i of few) { const p = centre(i, cols); if (openAt(i) >= open && fits(p)) return p; }
    return null;
  };
  const way = place(WAY.from, WAY.to, WAY.open) || place(WAY.from * 0.8, 1, WAY.open * 0.8);
  if (!way) return null;
  const home = walkField(cols, rows, stand, way); // (from the Waystone: the way to it is downhill from anywhere)
  const w = { way, walk: Math.round(field[Math.floor(way.y / T) * cols + Math.floor(way.x / T)]), home, seen: false, looked: 0, stage: 0, stones: [], folk: null, light: null, birds: [], hummed: -1, called: false };
  w.stones = layRoad(a, w, field, rand);
  w.folk = layWayfarer(a, w, field, rand);
  w.birds = layBirds(a, field, rand);
  return w;
}
/** The way in went elsewhere, or the start did (bossplaces.js, bossplace-far.js): everything that leads to it is laid anew. */
export function relay(a, way, seed = 1) {
  const w = a.world; if (!w) return;
  const { cols, rows } = a.map, own = a.place ? Math.floor(a.place.h0 / T) : rows, rand = seeded((seed ^ 0x51f15e) >>> 0), stand = (x, y) => y < own * T && a.ground.canStand(a.map, x, y, W), me = a.inst.starts.me;
  let at = { x: way.x, y: way.y }; for (let r = 1; r <= 5 && !stand(at.x, at.y); r++) for (const [dx, dy] of [[0, 1], [1, 1], [-1, 1], [1, 0], [-1, 0], [0, -1]]) if (stand(way.x + dx * r * T, way.y + dy * r * T)) { at = { x: way.x + dx * r * T, y: way.y + dy * r * T }; break; }
  const field = walkField(cols, rows, stand, me);
  Object.assign(w, { way: { x: way.x, y: way.y }, home: walkField(cols, rows, stand, at), stones: [], folk: null, birds: [] });
  w.walk = Math.round(w.home[Math.floor(me.y / T) * cols + Math.floor(me.x / T)]);
  w.stones = layRoad(a, w, field, rand); w.folk = layWayfarer(a, w, field, rand); w.birds = layBirds(a, field, rand);
}
const dry = (a, x, y) => { const t = a.ground.terrainAt ? a.ground.terrainAt(a.map, x, y) : null; return !t || (t.walk && !WATERY.has(t.id) && t.status !== "wet"); };
/** The old road: from somewhere off to one side of the start (never at it: it is come across) to the Waystone. */
function layRoad(a, w, field, rand) {
  const { cols, rows } = a.map, me = a.inst.starts.me, all = [];
  const toWay = Math.atan2(w.way.y - me.y, w.way.x - me.x);
  for (let i = 0; i < field.length; i++) {
    if (field[i] < ROAD.from[0] || field[i] > ROAD.from[1] || w.home[i] < w.walk * 0.6 || w.home[i] === Infinity) continue;
    const p = centre(i, cols), off = Math.abs(Math.atan2(Math.sin(Math.atan2(p.y - me.y, p.x - me.x) - toWay), Math.cos(Math.atan2(p.y - me.y, p.x - me.x) - toWay)));
    if (off > 0.6 && off < 2) all.push(i);
  }
  let best = [];
  for (let k = 0; k < 6 && best.length < 7; k++) { // (a road with too few stones, too much of it under water say: another way in)
    const got = lay(a, w, all.length ? all[Math.floor(rand() * all.length)] : Math.floor(me.y / T) * cols + Math.floor(me.x / T), rand);
    if (got.length > best.length) best = got;
  }
  return best;
}
function lay(a, w, from, rand) {
  const { cols, rows } = a.map;
  const path = [from, ...downhill(w.home, cols, rows, from)].map((i) => centre(i, cols));
  const out = [];
  let left = 2 + Math.floor(rand() * 2), wait = 20;
  for (let k = 1; k < path.length; k++) {
    wait -= dist(path[k], path[k - 1]);
    if (wait > 0) continue;
    const p = path[k], ahead = path[Math.min(path.length - 1, k + 3)], d = dist(p, ahead) || 1;
    if (dist(p, w.way) < 96) break;
    if (dry(a, p.x, p.y)) out.push({ id: out.length + 1, x: p.x + Math.round((rand() - 0.5) * 8), y: p.y + Math.round((rand() - 0.5) * 6), ux: (ahead.x - p.x) / d, uy: (ahead.y - p.y) / d, v: Math.floor(rand() * 4), lit: -1 });
    if (--left > 0) wait = ROAD.gap;
    else { left = ROAD.run[0] + Math.floor(rand() * (ROAD.run[1] - ROAD.run[0] + 1)); wait = ROAD.skip[0] + rand() * (ROAD.skip[1] - ROAD.skip[0]); }
  }
  return out;
}
/** The wayfarer: a Muffle resting a little off the straight way, about halfway. */
function layWayfarer(a, w, field, rand) {
  const { cols, rows } = a.map, me = a.inst.starts.me;
  const path = downhill(w.home, cols, rows, Math.floor(me.y / T) * cols + Math.floor(me.x / T)).map((i) => centre(i, cols));
  for (let k = 0; k < 60 && path.length; k++) {
    const at = path[Math.floor(path.length * (0.3 + rand() * 0.25))], ang = rand() * Math.PI * 2, r = 40 + rand() * 80;
    const p = { x: at.x + Math.cos(ang) * r, y: at.y + Math.sin(ang) * r }, i = Math.floor(p.y / T) * cols + Math.floor(p.x / T);
    if (p.x < 40 || p.y < 48 || p.x > cols * T - 40 || p.y > rows * T - 24 || !(field[i] < Infinity) || !dry(a, p.x, p.y)) continue;
    return { x: Math.round(p.x), y: Math.round(p.y), way: wayWord(p, w.way), told: -99, n: 0 };
  }
  return null;
}
function layBirds(a, field, rand) {
  const out = [], { cols } = a.map, me = a.inst.starts.me;
  for (let k = 0; k < 200 && out.length < BIRDS.flocks; k++) {
    const i = Math.floor(rand() * field.length), p = centre(i, cols);
    if (!(field[i] < Infinity) || field[i] < 160 || !dry(a, p.x, p.y) || dist(p, me) < 140 || out.some((b) => dist(b, p) < 260)) continue;
    out.push({ id: out.length + 1, x: p.x, y: p.y, up: null, dir: 1, each: Array.from({ length: BIRDS.each }, () => ({ dx: Math.round((rand() - 0.5) * 34), dy: Math.round((rand() - 0.5) * 18), v: Math.floor(rand() * 1000) })) });
  }
  return out;
}

/** Whether the Waystone is on the map and named: seen, the help has got that far, or an item shows it (`map`: the
 * run's map level, advitems.js mapLevel). */
export const shown = (w, map = 0) => !w || w.seen || w.stage >= 3 || map >= 1;
/** "Find the Waystone" tapped: the guiding light comes now. True when that did something. */
export function callLight(w) {
  if (!w || w.seen || w.called) return false;
  w.called = true;
  return true;
}
/** One step: `m` the player's creature, `busy` while cards are open or the area is past exploring. */
export function tick(a, h, events, busy = false) {
  const w = a.world, m = a.inst.mine[a.inst.me], now = a.inst.time;
  if (!w || !m || m.fainted) return;
  if (!w.seen && a.phase !== "explore") w.seen = true;
  // seen: it comes into the picture
  if (!w.seen && Math.abs(m.x - w.way.x) <= SEEN.x && Math.abs(m.y - w.way.y) <= SEEN.y) { w.seen = true; w.foundAt = w.looked; w.foundT = now; events.push({ kind: "way-seen", x: w.way.x, y: w.way.y }); }
  const foe = a.engaged ? a.foes.find((f) => f.id === a.engaged) : null;
  const walking = !!w.last && h > 0 && dist(w.last, m) / h > HELP.pace && !(foe && dist(foe, m) < HELP.fight);
  w.last = { x: m.x, y: m.y };
  if (!w.seen && !busy) { w.here = (w.here || 0) + h; if (walking) w.looked += h; }
  const stage = w.looked >= HELP.map ? 3 : w.looked >= HELP.light || w.called || w.here >= HELP.all ? 2 : w.looked >= HELP.hum ? 1 : 0;
  if (!w.seen && stage > w.stage) { w.stage = stage; events.push({ kind: "way-help", stage }); }
  // the road wakes under the creature's feet, and the light runs on along it
  const feet = { x: m.x, y: m.y };
  w.stones.forEach((s, i) => {
    if (dist(s, feet) > ROAD.wake || (s.lit >= 0 && now - s.lit < 6)) return;
    for (let k = 0; k <= ROAD.next && w.stones[i + k]; k++) { const o = w.stones[i + k]; if (o.lit < 0 || now - o.lit > 3) o.lit = now + k * ROAD.beat; }
    if (!w.roadTold) { w.roadTold = true; events.push({ kind: "way-road", x: s.x, y: s.y }); }
  });
  // the hum, as its ring passes the creature (a sound; the ring itself is only drawn)
  const beat = Math.floor(now / HUM.every), d = dist(w.way, feet);
  if (!w.seen && !busy && beat !== w.hummed && d < reach(w) && (now % HUM.every) * HUM.speed >= d) { w.hummed = beat; events.push({ kind: "way-hum", near: 1 - Math.min(1, d / HUM.wide) }); }
  // the wayfarer says which way, once each time you come up to them
  const f = w.folk;
  if (f && !busy && dist(f, feet) < 52 && now - f.told > 14) { f.told = now; f.n++; events.push({ kind: "wayfarer", way: f.way, seen: w.seen, x: f.x, y: f.y }); }
  guide(a, w, m, h);
  for (const b of w.birds) {
    if (b.up === null) { if (dist(b, feet) < BIRDS.scare) { b.up = now; b.dir = m.x < b.x ? 1 : -1; } }
    else if (now - b.up > BIRDS.back && dist(b, feet) > 260) b.up = null;
  }
}
const reach = (w) => (w.stage >= 1 ? HUM.wide : HUM.r);
/** The tile a walk to the stone starts from: the creature's own, or the nearest one that has a way there (a creature that
 * swims or floats can be where no walker stands; the light once waited beside it for good). */
function ashore(home, cols, rows, x, y) {
  for (let r = 0; r < 24; r++) {
    let best = -1;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const nx = x + dx, ny = y + dy, i = ny * cols + nx;
      if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && home[i] < Infinity && (best < 0 || home[i] < home[best])) best = i;
    }
    if (best >= 0) return best;
  }
  return y * cols + x;
}
/** The guiding light: it keeps a little ahead along the way to the stone, waits when you stop, and comes back for you. */
function guide(a, w, m, h) {
  if (w.stage < 2 && !w.light) return;
  const { cols, rows } = a.map;
  if (w.seen) { if (w.light && (w.light.gone = (w.light.gone || 0) + h) > 1.2) w.light = null; return; }
  if (!w.light) w.light = { x: m.x, y: m.y - 24, born: a.inst.time };
  const at = ashore(w.home, cols, rows, Math.floor(m.x / T), Math.floor(m.y / T));
  let to = w.way;
  if (w.home[at] < Infinity && dist(centre(at, cols), m) > 40) to = centre(at, cols); // (out in the water: first to the nearest shore)
  else if (w.home[at] < Infinity) { const path = downhill(w.home, cols, rows, at, Math.ceil(GUIDE.ahead / T)); if (path.length) to = centre(path[path.length - 1], cols); }
  else to = m;
  const l = w.light, d = dist(l, to), far = dist(l, m) > GUIDE.lost;
  if (d > 2) { const s = Math.min(d, GUIDE.speed * (far ? 3 : 1) * h); l.x += ((to.x - l.x) / d) * s; l.y += ((to.y - l.y) / d) * s; }
}

/** The foes that count as awake here (the wave maker, advbattle.js director): the ones near the player. And when the
 * whole map holds too many, one far off, idle and nobody's guard slips away, so a long walk never fills the area up. */
export function crowd(a, m) {
  const alive = a.foes.filter((f) => !f.leave);
  if (!m) return alive.length;
  if (alive.length > CROWD.most) {
    let gone = null, gd = CROWD.far;
    for (const f of alive) { const d = dist(f, m); if (d > gd && f.state === "wander" && !f.guard && !f.guardian && !f.act && f.id !== a.engaged && f.id !== a.picked) { gd = d; gone = f; } }
    if (gone) a.foes = a.foes.filter((f) => f !== gone);
  }
  let n = 0;
  for (const f of alive) if (dist(f, m) <= CROWD.near) n++;
  return n;
}

/** What the screen draws. */
export function view(a, map = 0) {
  const w = a.world, now = a.inst.time;
  const t = now % HUM.every, r = t * HUM.speed;
  return {
    way: { x: w.way.x, y: w.way.y }, seen: w.seen, shown: shown(w, map), stage: w.stage, time: now,
    hum: !w.seen && a.phase === "explore" && r > 24 && r < reach(w) ? { r, k: 1 - r / reach(w) } : null,
    stones: w.stones, folk: w.folk, light: w.light ? { x: w.light.x, y: w.light.y, k: w.light.gone ? Math.max(0, 1 - w.light.gone / 1.2) : Math.min(1, (now - w.light.born) / 0.6) } : null,
    birds: w.birds,
  };
}

/** Whether something `w` px wide and `h` tall with its feet at (x, y) would stand behind a tree's crown or another tall
 * thing (drawn over it, as its own feet are further down): a secret must be there to be seen. */
export function behindCrown(map, x, y, w = 40, h = 30) {
  for (const p of map.props || []) {
    const size = (PROPS[p.id] || {}).size;
    if (!size || size[1] < 40) continue;
    const foot = (p.y + 1) * T, mid = (p.x + (p.w || 1) / 2) * T;
    if (foot > y && foot - size[1] < y - 4 && Math.abs(mid - x) < (size[0] + w) / 2 - 4) return true;
  }
  return false;
}
