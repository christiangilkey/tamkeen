// A tapped walk that jumps (Adventure, with prototype "adv_jump"; the owner, 2026-12-25: "you can't ever jump over
// anything because it'll always be walking in the path to go around a thing ... if there's a shorter path to a thing that
// would be possible via jumping, have the tap to go to location system jump over the thing that's in the way, if that's
// possible by the game's rules"). No screen code, and no rule of its own about what a jump clears: every jump in a route
// was tried out with the engine's own jump first (`leap`, handed in by advbattle.js).
//
// How. battlemap.findPath finds the walk, as ever. When a jump could beat it, or the place can't be walked to at all, the
// ground is searched again with LINKS in it: from a take-off spot, over something nobody can walk through, to a landing
// spot the walk doesn't reach straight. The links of a map are worked out once and kept; a tile that changes (a door
// opens, a wall breaks, a rock goes) has the links round it worked out anew at the next tap. A route is the walk's own
// list of points; a take-off is a point with `jump` {x, y (the way to jump), to: {x, y}}, and the point after it is the
// landing.
//
// When a jump is taken: it saves at least `save` seconds (SAVE_S) for each jump, with the time in the air and coming to
// rest counted; or there is no other way. Never into a place there is no way back out of, never onto ground that burns or
// has spikes, and never where `danger(x, y)` says no (fire, a foe's warning: advbattle.js).
//
//   newRoutes(env) -> routes          env: {map, who (type, species), leap(from, dir) -> landing | null, fits(x, y)}
//   planRoute(routes, from, to, opts) -> {path, jumps: [{x, y, to}], saved (s; Infinity: the only way)}
//   linksOf(routes) -> how many links the map has, as it is now
import { Heap, TILE, TERRAIN, clearLine, costGrid, findPath, nearestTile, tileCenter } from "./battlemap.js";
import { JUMP } from "./advjump.js";

/** What a jump must save, in seconds; what coming down and getting back to its pace costs on top of the time in the air. */
export const SAVE_S = 0.5;
export const SETTLE_S = 0.15;
/** Ground this dear to cross (battlemap.js costGrid: burning, spikes) is never landed on. */
const BAD_GROUND = 8;
const WAYS = Array.from({ length: 16 }, (_, k) => ({ x: Math.cos((k * Math.PI) / 8), y: Math.sin((k * Math.PI) / 8) }));
const REACH_TILES = 6; // a changed tile touches the links that begin this near it (more where the jump is longer)

export const newRoutes = (env) => ({ env, sig: null, grid: null, links: new Map(), label: null, out: new Map(), back: new Map(), allowed: new Map(), n: 0, far: REACH_TILES });

/** Each tile as the links see it: 1 can be stood on, 2 can't but a jump passes over it, 0 stops both. */
function signature(map, grid) {
  const n = map.cols * map.rows, sig = new Uint8Array(n), open = {};
  for (let i = 0; i < n; i++) {
    if (grid.ok[i]) { sig[i] = 1; continue; }
    if (map.propTiles[i]) continue;
    const id = map.tiles[i];
    if (open[id] === undefined) open[id] = TERRAIN[id] && TERRAIN[id].shots ? 2 : 0;
    sig[i] = open[id];
  }
  return sig;
}

/** The links that begin on tile `i`: from its middle, or from as near the gap as its feet fit, each way that has
 * something to clear just ahead. One for each tile it can land on. */
function linksFrom(r, sig, i) {
  const { map, leap, fits } = r.env, { cols, rows } = map, best = new Map();
  const mid = tileCenter(i % cols, Math.floor(i / cols));
  const at = (x, y) => { const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE); return tx < 0 || ty < 0 || tx >= cols || ty >= rows ? -1 : ty * cols + tx; };
  for (const d of WAYS) {
    const gap = at(mid.x + d.x * 15, mid.y + d.y * 15);
    if (gap < 0 || sig[gap] !== 2) continue;
    let off = 0;
    while (off < 12 && at(mid.x + d.x * (off + 1), mid.y + d.y * (off + 1)) === i && fits(mid.x + d.x * (off + 1), mid.y + d.y * (off + 1))) off++;
    for (const o of off > 2 ? [0, off - 1] : [0]) {
      const p = { x: mid.x + d.x * o, y: mid.y + d.y * o };
      const to = fits(p.x, p.y) ? leap(p, d) : null;
      if (!to) continue;
      const j = at(to.x, to.y), len = Math.hypot(to.x - p.x, to.y - p.y);
      if (j < 0 || sig[j] !== 1 || straight(p, to, fits)) continue;
      const was = best.get(j);
      if (!was || o + len < was.o + was.len - 0.5) best.set(j, { x: p.x, y: p.y, o, len, d: j, jump: { x: d.x, y: d.y, to: { x: to.x, y: to.y } } });
      break; // (the middle of the tile is far enough: no need to creep up to the edge)
    }
  }
  return [...best.values()];
}
/** Whether its feet could simply walk straight from one point to the other. */
function straight(a, b, fits) {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 4);
  for (let k = 1; k <= n; k++) if (!fits(a.x + ((b.x - a.x) * k) / n, a.y + ((b.y - a.y) * k) / n)) return false;
  return true;
}

/** Whether tile `i` can be stood on and has something to jump over beside it. */
function byGap(r, sig, i) {
  if (sig[i] !== 1) return false;
  const { cols, rows } = r.env.map, x = i % cols, y = (i - x) / cols;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (x + dx >= 0 && y + dy >= 0 && x + dx < cols && y + dy < rows && sig[i + dy * cols + dx] === 2) return true;
  return false;
}

/** Bring the links up to date with the map as it is now (`grid`: its costGrid). */
function refresh(r, grid) {
  const { map } = r.env, { cols, rows } = map, sig = signature(map, grid), n = sig.length;
  r.grid = grid;
  let todo = null;
  if (r.sig && r.sig.length === n) {
    todo = new Set();
    for (let i = 0; i < n; i++) if (sig[i] !== r.sig[i]) {
      const x = i % cols, y = (i - x) / cols;
      for (let yy = Math.max(0, y - r.far); yy <= Math.min(rows - 1, y + r.far); yy++) for (let xx = Math.max(0, x - r.far); xx <= Math.min(cols - 1, x + r.far); xx++) todo.add(yy * cols + xx);
    }
    if (!todo.size) return;
  }
  const found = !todo && r.ahead && r.ahead.sig.length === n && r.ahead.sig.every((k, i) => k === sig[i]) ? r.ahead.got : null; r.ahead = null;
  r.sig = sig;
  if (!todo) r.links.clear();
  for (const i of todo || sig.keys()) {
    r.links.delete(i);
    if (!byGap(r, sig, i)) continue;
    const list = (found && found.get(i)) || linksFrom(r, sig, i);
    if (list.length) r.links.set(i, list);
  }
  // which patches of ground are walked between, and which a link joins (one way each)
  const label = new Int32Array(n).fill(-1), stack = [];
  let next = 0;
  for (let s = 0; s < n; s++) {
    if (sig[s] !== 1 || label[s] >= 0) continue;
    label[s] = next; stack.push(s);
    while (stack.length) {
      const i = stack.pop(), x = i % cols;
      for (const j of [x > 0 ? i - 1 : -1, x < cols - 1 ? i + 1 : -1, i - cols, i + cols]) if (j >= 0 && j < n && sig[j] === 1 && label[j] < 0) { label[j] = next; stack.push(j); }
    }
    next++;
  }
  Object.assign(r, { label, out: new Map(), back: new Map(), allowed: new Map(), n: 0 });
  const join = (m, a, b) => { let s = m.get(a); if (!s) m.set(a, (s = new Set())); s.add(b); };
  for (const [i, list] of r.links) for (const l of list) {
    r.n++;
    r.far = Math.max(r.far, Math.ceil(l.len / TILE) + 3);
    if (label[i] !== label[l.d]) { join(r.out, label[i], label[l.d]); join(r.back, label[l.d], label[i]); }
  }
}
/** The links of the whole map found ahead, for `ms` at a time: true when there is nothing left to find (linksOf then only
 * joins them up). If the map changes on the way, what was found is thrown away and linksOf does it all, as ever. */
export function linksAhead(r, ms = 6) {
  if (r.sig) return true;
  if (!r.ahead) { const sig = signature(r.env.map, costGrid(r.env.map, r.env.who)); r.ahead = { sig, at: 0, got: new Map() }; }
  const t0 = performance.now(), { sig, got } = r.ahead;
  while (r.ahead.at < sig.length) { const i = r.ahead.at++; if (byGap(r, sig, i)) { got.set(i, linksFrom(r, sig, i)); if (performance.now() - t0 >= ms) return false; } }
  return true;
}
export function linksOf(r) { refresh(r, costGrid(r.env.map, r.env.who)); return r.n; }

/** The patches one can jump to from patch `mine` and come back from (itself among them). */
function patches(r, mine) {
  let set = r.allowed.get(mine);
  if (set) return set;
  const flood = (m) => { const seen = new Set([mine]), todo = [mine]; while (todo.length) for (const k of m.get(todo.pop()) || []) if (!seen.has(k)) { seen.add(k); todo.push(k); } return seen; };
  const there = flood(r.out), home = flood(r.back);
  set = new Set([...there].filter((k) => home.has(k)));
  r.allowed.set(mine, set);
  return set;
}

/** The cheapest way over the tiles with the links in it: [{tile, via: link | null}], or null (none, or none under `most`). */
function search(r, start, goal, { hop, ok, most }) {
  const { map } = r.env, { cols, rows } = map, { grid, label, links } = r, { cost } = grid, can = grid.ok, n = cols * rows;
  const g = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), via = new Map();
  const gx = goal % cols, gy = (goal - gx) / cols;
  const h = (i) => { const x = i % cols, y = (i - x) / cols, dx = Math.abs(x - gx), dy = Math.abs(y - gy); return grid.minCost * (Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy)); };
  g[start] = 0;
  const heap = new Heap();
  heap.push(h(start), start);
  while (heap.size) {
    const i = heap.pop();
    if (i === goal) break;
    if (heap.lastKey > g[i] + h(i) + 1e-9) continue;
    const x = i % cols, y = (i - x) / cols;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const j = ny * cols + nx;
      if (!can[j] || (dx && dy && (!can[y * cols + nx] || !can[ny * cols + x]))) continue;
      const nd = g[i] + ((dx && dy ? Math.SQRT2 : 1) * (cost[i] + cost[j])) / 2;
      if (nd < g[j] && nd + h(j) < most) { g[j] = nd; prev[j] = i; via.delete(j); heap.push(nd + h(j), j); }
    }
    for (const l of links.get(i) || []) {
      const nd = g[i] + Math.max(hop, (l.len / TILE + 2) * grid.minCost) + (l.o / TILE) * cost[i];
      if (!(nd < g[l.d]) || nd + h(l.d) >= most || cost[l.d] > BAD_GROUND || !ok(l, i, label[l.d])) continue;
      g[l.d] = nd; prev[l.d] = i; via.set(l.d, l); heap.push(nd + h(l.d), l.d);
    }
  }
  if (g[goal] === Infinity) return null;
  const out = [];
  for (let i = goal; i !== -1; i = prev[i]) out.push({ tile: i, via: via.get(i) || null });
  return out.reverse();
}

/** Seconds to go a list of points from `from`, at `speed` px a second on plain ground, the jumps and the waits between
 * them counted. */
export function timeOf(r, from, path, speed) {
  const { map } = r.env, { cost } = r.grid;
  let t = 0, here = from, down = -JUMP.wait;
  for (let k = 0; k < path.length; k++) {
    const p = path[k], len = Math.hypot(p.x - here.x, p.y - here.y), n = Math.max(1, Math.ceil(len / 8));
    for (let s = 0; s < n; s++) {
      const x = here.x + ((p.x - here.x) * (s + 0.5)) / n, y = here.y + ((p.y - here.y) * (s + 0.5)) / n;
      const i = Math.max(0, Math.min(map.rows - 1, Math.floor(y / TILE))) * map.cols + Math.max(0, Math.min(map.cols - 1, Math.floor(x / TILE)));
      t += ((len / n) / speed) * cost[i];
    }
    here = p;
    if (p.jump) { t = Math.max(t, down + JUMP.wait) + JUMP.s + SETTLE_S; down = t; here = path[++k]; }
  }
  return t;
}

/** The points to walk over a run of tiles, straight past the corners it doesn't need (as findPath does), ending at `end`. */
function walkOver(r, from, tiles, end) {
  const { map } = r.env, { grid } = r, out = [];
  const pts = tiles.slice(1).map((i) => tileCenter(i % map.cols, Math.floor(i / map.cols)));
  if (pts.length) pts[pts.length - 1] = end;
  else { pts.push(end); tiles = [tiles[0], tiles[0]]; }
  let here = from, k = 0;
  while (k < pts.length) {
    let far = k, most = Math.max(grid.cost[tiles[k]], grid.cost[tiles[k + 1]]);
    for (let j = k + 1; j < pts.length; j++) {
      most = Math.max(most, grid.cost[tiles[j + 1]]);
      if (!clearLine(map, grid, here, pts[j], most)) break;
      far = j;
    }
    out.push(pts[far]); here = pts[far]; k = far + 1;
  }
  return out;
}

/**
 * The way from one point to another, with jumps where they pay. opts: {speed: its walk in px a second, save: seconds a
 * jump must save, danger(x, y): not to be landed on now, bar: a take-off {x, y} not to be used}. Where no jump pays it is
 * battlemap.findPath's own answer, point for point.
 */
export function planRoute(r, from, to, { speed = 110, save = SAVE_S, danger = null, bar = null } = {}) {
  const { map, who } = r.env, { cols, rows } = map;
  const walk = findPath(map, from, to, who), none = { path: walk, jumps: [], saved: 0 };
  const tileAt = (p) => { const tx = Math.floor(p.x / TILE), ty = Math.floor(p.y / TILE); return tx < 0 || ty < 0 || tx >= cols || ty >= rows ? -1 : ty * cols + tx; };
  const start = tileAt(from);
  if (start < 0 || !walk) return none;
  // a walk that is about as good as the straight line: nothing to win (most taps end here)
  const end = walk.length ? walk[walk.length - 1] : from, there = Math.hypot(end.x - to.x, end.y - to.y) < 1;
  if (there) {
    let len = 0, here = from;
    for (const p of walk) { len += Math.hypot(p.x - here.x, p.y - here.y); here = p; }
    if (len <= Math.hypot(to.x - from.x, to.y - from.y) + save * speed) return none;
  }
  const grid = costGrid(map, who);
  refresh(r, grid);
  if (!r.links.size) return none;
  let mine = r.label[start];
  if (mine < 0) { const near = nearestTile(map, from, (i) => r.label[i] >= 0); if (near < 0) return none; mine = r.label[near]; grid.ok[start] = 1; }
  const perS = speed / TILE, hop = (JUMP.s + SETTLE_S + save) * perS; // (seconds as tiles of plain ground)
  let goal = tileAt(to), aim = to, most = Infinity, only = false;
  const walkS = timeOf(r, from, walk, speed);
  if (there) most = walkS * perS * 1.1 + 2; // (a tile path is up to a tenth longer than the walk itself)
  else { // it can't be walked to: by a jump, if there is a way back too; else as near as a jump gets it, where that is nearer by more than a tile
    const set = patches(r, mine);
    if (set.size < 2) return none;
    if (goal < 0 || !set.has(r.label[goal])) {
      goal = nearestTile(map, to, (i) => set.has(r.label[i]));
      if (goal < 0) return none;
      aim = tileCenter(goal % cols, Math.floor(goal / cols));
      if (Math.hypot(aim.x - to.x, aim.y - to.y) + TILE > Math.hypot(end.x - to.x, end.y - to.y)) return none;
    }
    only = true;
  }
  if (goal === start) return none;
  const set = patches(r, mine);
  const way = search(r, start, goal, { hop, most, ok: (l, i, patch) => set.has(patch) && !(bar && Math.hypot(l.x - bar.x, l.y - bar.y) < 12) && !(danger && danger(l.jump.to.x, l.jump.to.y, l)) });
  if (!way || !way.some((w) => w.via)) return none;
  const path = [], jumps = [];
  let here = from, tiles = [];
  for (const w of way) {
    if (w.via) {
      path.push(...walkOver(r, here, tiles, { x: w.via.x, y: w.via.y, jump: w.via.jump }));
      here = { ...w.via.jump.to };
      path.push(here);
      jumps.push({ x: w.via.x, y: w.via.y, to: here });
      tiles = [];
    }
    tiles.push(w.tile);
  }
  path.push(...walkOver(r, here, tiles, { x: aim.x, y: aim.y }));
  const saved = only ? Infinity : walkS - timeOf(r, from, path, speed);
  return saved >= save * jumps.length ? { path, jumps, saved } : none;
}
