// Stairs that are part of the building and are really walked (prototype walk_stairs; Chris, 2026-12-29: "I want it to be
// something you can actually walk up ... it should look like it's actually part of the infrastructure of the level").
// The rules only: no drawing and nothing of the engine's. (The pictures: advstairs-draw.js. The engine: advbattle.js.)
//
// A STAIRWAY is a link of advfloors.js (kind "stairs") marked `walk`, with a FLIGHT at each end, both going north:
//   the HALL ("up") on the lower storey: an alcove in a north wall. Three rows of steps climb north between two sides,
//     and at the top is a doorway in the wall, with one dark row behind it.
//   the WELL ("down") on the upper storey: an opening in the floor with a rail on three sides. One steps in from the
//     north and goes down southward, toward the viewer, until the floor's front edge hides one.
// So walking north up the hall one comes out of the well still walking north, as in a real house. Both are IN_W tiles wide
// inside, with a side of one tile on each side, and stand at the same place left to right (or a tile or two off).
//
// HEIGHT. Each step is ground with a height: STEP px deep, RISE px high. The world itself stays flat (walking, foes, ways
// and attacks go by the tiles as ever); `heightAt` says how far over the floor (hall) or under it (well) a spot of a
// flight lies, and the engine's view moves what stands there by that much. That is the way a jump is drawn too.
//
//   placeStairs(map, opts) -> [{up, down}]     digStairs(map, pair, opts): makes the two places in the map
//   heightAt(flights, p)   flightAt(flights, p)   deepIn(f, p): 0 at the mouth .. 1 at the far end
//   tapped(flights, p): where a tap on the picture leads     inKeep(flights, tx, ty): no hole, no find here

/** The areas whose stairs are walked so far. The other areas keep the flat ones until theirs are drawn. */
export const WALK_AREAS = new Set(["archive", "dungeon", "mines", "grotto"]);
const T = 16;
/** Tiles: the steps' width inside; with the two sides; rows of steps. Px: a step's depth and height; the whole climb. */
export const IN_W = 4, OUT_W = 6, ROWS = 3, STEP = 6, RISE = 4;
/** Rows of floor kept clear before every stairway: no thing, no hole (the hub, 2026-12-29). Before a hall things that stand
 * are cleared two rows more: a tall one's picture would reach up into those rows. */
export const FREE = 4, FREE_TALL = 6;
export const RUN = ROWS * T, CLIMB = (RUN / STEP) * RISE;
/** How much slower one walks on steps. */
export const PACE = 0.78;
/** Px from a flight's far end: where the floor changes; where one comes in on the other floor; where a tap leads. */
export const TURN_AT = 8, COME_AT = 13, GO_TO = 5;
/** Px before the change in which the picture darkens. */
export const DARK_RUN = 14;
/** With the way shut (the guardian is up) nobody gets farther than this share of the way. */
export const SHUT_AT = 0.5;

/** A flight whose outer left tile is `tx` and top row `ty` (the hall: the dark row behind its doorway; the well: its first
 * row of steps). `x0`..`x1`: where one walks; `mouth`: the y of its first step's edge; `end`: the y of its far end. */
export function flight(dir, tx, ty, floor, id = 0) {
  const up = dir === "up", y0 = ty * T;
  return { id, dir, floor, tx, ty, x0: (tx + 1) * T, x1: (tx + 1 + IN_W) * T, mouth: up ? y0 + T + RUN : y0, end: up ? y0 : y0 + RUN };
}
/** How far a spot lies along its flight from the mouth, px (the hall's dark row counts on). */
const along = (f, y) => (f.dir === "up" ? f.mouth - y : y - f.mouth);
const LEN = { up: RUN + T, down: RUN };
export const flightAt = (flights, p) => { for (const f of flights || []) { const t = along(f, p.y); if (p.x >= f.x0 && p.x < f.x1 && t > 0 && t <= LEN[f.dir]) return f; } return null; };
export const deepIn = (f, p) => Math.max(0, Math.min(1, along(f, p.y) / LEN[f.dir]));
/** Px left to the flight's far end. */
export const leftIn = (f, p) => LEN[f.dir] - along(f, p.y);
/** The height `t` px along a flight: up one step at a time, each taken in its first 3 px. */
export function stepHeight(t) {
  if (t <= 0) return 0;
  if (t >= RUN) return CLIMB;
  const k = Math.floor(t / STEP);
  return RISE * (k + Math.min(1, (t - k * STEP) / 3));
}
/** Px over the floor (under it: less than 0) of a spot; 0 off the stairs. */
export function heightAt(flights, p) {
  const f = flightAt(flights, p);
  return f ? stepHeight(along(f, p.y)) * (f.dir === "up" ? 1 : -1) : 0;
}
/** Which way one walks to go through it: -1 north, 1 south. */
export const through = (f) => (f.dir === "up" ? -1 : 1);
/** Where one comes in on this flight from the other floor, keeping its place from side to side (`k` 0..1). */
export const comeIn = (f, k = 0.5) => ({ x: Math.max(f.x0 + 8, Math.min(f.x1 - 8, f.x0 + k * (f.x1 - f.x0))), y: f.end - through(f) * COME_AT });
/** The floor just off its first step. */
export const landing = (f, x = null) => ({ x: x == null ? (f.x0 + f.x1) / 2 : x, y: f.mouth - through(f) * 14 });
/** The middle of the flight: its place on the small map, and what finds keep clear of. */
export const middle = (f) => ({ x: (f.x0 + f.x1) / 2, y: f.mouth + through(f) * (RUN / 2) });
/** A tap on the picture of a flight means the way through it, as a tap on the old stairs did: the spot to walk to, or null
 * for a tap that is not on one. (The hall's picture stands higher than its ground, by the climb and the doorway.) */
export function tapped(flights, p) {
  for (const f of flights || []) {
    if (p.x < f.x0 || p.x >= f.x1) continue;
    const hit = f.dir === "up" ? p.y <= f.mouth && p.y > f.end + T - CLIMB - 40 : p.y >= f.mouth && p.y < f.end + 6;
    if (hit) return { x: Math.max(f.x0 + 8, Math.min(f.x1 - 8, p.x)), y: f.end - through(f) * GO_TO };
  }
  return null;
}
/** The tiles a flight takes, sides and all: {tx, ty, w, h}. */
export const boxOf = (f) => ({ tx: f.tx, ty: f.ty, w: OUT_W, h: ROWS + 1 });
/** Whether a tile is on a flight or on the FREE rows of floor before its mouth. */
export const inKeep = (flights, tx, ty, more = 0) => (flights || []).some((f) => {
  const b = boxOf(f), up = f.dir === "up";
  return tx >= b.tx - more && tx < b.tx + b.w + more && ty >= b.ty - (up ? 0 : FREE) - more && ty < b.ty + b.h + (up ? FREE : 0) + more;
});

/** Whether (x, y) on the ground is covered by a stairway's picture: no drop from the roof lands there. */
export const onStairs = (flights, x, y) => (flights || []).some((f) => x > f.x0 - 26 && x < f.x1 + 26 && (f.dir === "up" ? y > f.end - CLIMB - 60 && y < f.mouth + 18 : y > f.mouth - 20 && y < f.end + 20));

// ---------- finding a place ----------
/** Every place a hall fits on floor `F` ({y0, rows}): its walls whole all round, `out` of its rows standing out into the
 * room (0: the whole flight lies in the wall), a room before it, never a corridor. */
function halls(map, F, t) {
  const out = [];
  for (let ty = F.y0 + 2; ty < F.y0 + F.rows - 7; ty++) for (let tx = 1; // (from the second row: its doorway's top is just in the window)
    tx < map.cols - OUT_W - 1; tx++) {
    for (let o = 0; o <= 2; o++) {
      const foot = ty + ROWS + 1; // (the first row of floor before the steps)
      if (!t.all(tx + 1, foot - o, IN_W, 2 + o, t.land) || !t.all(tx + 1, foot, IN_W, FREE, t.bare) || !t.all(tx, ty - 4, OUT_W, 4, t.wall) || !t.all(tx - 1, ty, OUT_W + 2, ROWS + 1 - o, t.wall)) continue;
      if (o && !t.all(tx, foot - o, OUT_W, 1 + o, t.land)) continue;
      const room = t.count(tx - 1, foot, OUT_W + 2, 4, t.land);
      if (room < 20) continue; // (a room before it: most of 8 x 4 tiles)
      out.push({ tx, ty, out: o, cost: o * 2 + (32 - room) * 0.6 + (t.count(tx + 1, foot, IN_W, FREE, t.wall) ? 14 : 0) }); // (a pier in the water before it: only where nothing better is near)
      break;
    }
    if (out.length && out[out.length - 1].tx === tx && out[out.length - 1].ty === ty) continue;
    // (or where a side room or a nook lies behind that wall, with nothing in it: it is walled up, dearly)
    const foot = ty + ROWS + 1, rock = [];
    if (!t.all(tx + 1, foot, IN_W, 2, t.land) || !t.all(tx + 1, foot, IN_W, FREE, t.bare)) continue;
    const room = t.count(tx - 1, foot, OUT_W + 2, 4, t.land);
    if (room < 20) continue;
    let ok = true;
    for (let y = ty - 4; y < foot && ok; y++) for (let x = tx - 1; x <= tx + OUT_W && ok; x++) if (!t.wall(x, y)) { if (y < F.y0 || !t.rock(x, y)) ok = false; else rock.push(y * map.cols + x); }
    if (ok && rock.length <= 40) out.push({ tx, ty, out: 0, cost: 14 + rock.length * 0.3 + (32 - room) * 0.6 + (t.count(tx + 1, foot, IN_W, FREE, t.wall) ? 14 : 0), rock });
  }
  return out;
}
/** In a cave there is no wall to go into: the rock at the lower floor's north edge comes down into the room, and the hall
 * lies in that. Every place for it (`rock`: the tiles that turn to rock). */
function spurs(map, F, t, free = false) { // (`free`: where rails run along that edge, a crag standing in the cave)
  const out = [];
  for (let ty = F.y0 + 4; ty < F.y0 + (free ? F.rows - 10 : 5); ty += 2) for (let tx = 6; tx < map.cols - OUT_W - 6; tx++) {
    const foot = ty + ROWS + 1, top = ty - 4, edge = top === F.y0;
    if (!t.all(tx, foot, OUT_W, 2, t.land) || !t.all(tx, foot, OUT_W, FREE, t.bare) || t.count(tx - 1, foot, OUT_W + 2, 4, t.land) < 24) continue;
    const rock = [];
    let ok = true;
    for (let y = top; y < foot && ok; y++) {
      const k = y - top, west = (edge ? [5, 4, 4, 4, 3, 3, 2, 1] : [1, 2, 3, 3, 3, 3, 2, 1])[k] - ((tx + k) % 3 === 0 && k > 0 && k < 7 ? 1 : 0), east = (edge ? [4, 4, 5, 4, 3, 2, 2, 1] : [0, 2, 2, 3, 3, 2, 2, 1])[k] - ((tx + k) % 4 === 1 && k > 0 && k < 7 ? 1 : 0);
      for (let x = tx - west; x < tx + OUT_W + east && ok; x++) { if (!t.rock(x, y)) ok = false; else rock.push(y * map.cols + x); }
    }
    if (ok) out.push({ tx, ty, out: 0, cost: edge ? 0 : 10, rock });
  }
  return out;
}
/** Every place a well fits: plain floor, open before its mouth, and against something that stands: a wall along a side or
 * its foot (`side`), else a short wall can be built along a side (`build`: that column). Never cutting a way in two. */
function wellAt(map, F, t, tx, ty, build) {
  if (tx < 2 || tx + OUT_W > map.cols - 2 || ty < F.y0 + 3 || ty + ROWS + 1 >= F.y0 + F.rows) return null;
  if (!t.all(tx + 1, ty - 2, IN_W, 2, t.land) || !t.all(tx, ty - FREE, OUT_W, FREE, t.bare)) return null;
  for (let o = 0; o <= 2; o++) if (t.all(tx - 1, ty + o, OUT_W + 2, ROWS + 2 - o, t.wall) && t.all(tx, ty, OUT_W, o, t.land)) return { side: true, build: null }; // (in the wall at a room's south side: the end of the way)
  if (!t.all(tx, ty - 2, OUT_W, ROWS + 3, t.floor)) return null;
  const west = t.count(tx - 1, ty, 1, ROWS + 1, t.wall), east = t.count(tx + OUT_W, ty, 1, ROWS + 1, t.wall), foot = t.count(tx, ty + ROWS + 1, OUT_W, 1, t.wall);
  if (west >= 3 || east >= 3 || foot >= 5) return { side: true, build: null };
  if (!build) return null;
  if (build === "rock") { // (in a cave: a rib of rock beside it)
    for (const west of tx % 2 ? [true, false] : [false, true]) {
      const rock = [];
      let ok = true;
      for (let y = ty - 2; y <= ty + ROWS + 2 && ok; y++) { const n = [1, 2, 3, 3, 3, 2, 2, 1][y - ty + 2]; for (let k = 1; k <= n && ok; k++) { const x = west ? tx - k : tx + OUT_W - 1 + k; if (!t.rock(x, y)) ok = false; else rock.push(y * map.cols + x); } }
      if (ok) return { side: true, build: null, rock };
    }
    return null;
  }
  for (const bx of [tx - 1, tx + OUT_W]) if (t.all(bx, ty - 1, 1, ROWS + 2, t.floor)) return { side: false, build: bx };
  return null;
}
/** Whether every tile walked to from `from` can still be walked to once the tiles of `gone` are not floor. */
function stillJoined(map, F, t, from, gone) {
  const c = map.cols, lo = F.y0 * c, hi = (F.y0 + F.rows) * c;
  const reach = (blocked) => {
    const seen = new Uint8Array(hi - lo), start = from.ty * c + from.tx, list = [start];
    if (blocked && blocked.has(start)) return null;
    seen[start - lo] = 1;
    for (let k = 0; k < list.length; k++) {
      const i = list[k], x = i % c;
      for (const j of [x > 0 ? i - 1 : -1, x < c - 1 ? i + 1 : -1, i - c, i + c]) if (j >= lo && j < hi && !seen[j - lo] && !(blocked && blocked.has(j)) && t.walk(j % c, Math.floor(j / c))) { seen[j - lo] = 1; list.push(j); }
    }
    return { seen, n: list.length };
  };
  const was = reach(null), now = reach(gone);
  if (!was || !now) return false;
  let lost = 0;
  for (const j of gone) if (was.seen[j - lo]) lost++;
  return now.n === was.n - lost;
}
/** The stairways' places, best first and apart from each other: [{up: flight, down: flight, build}], at most `n`.
 *   low, high    the lower and the upper storey ({y0, rows}, and `floor`: its number)
 *   shift        rows from a place of the lower storey to the same place of the upper one on the sheet
 *   test         {floor, walk, wall, land, rock}: (tx, ty) -> plain dry floor, a loose thing on it or not / walked on as it is /
 *                solid wall / floor good enough to stand before a hall (shallow water too) / may turn to rock /
 *                bare: nothing stands there that has to stay
 *   clear        (tx, ty, w, h, floor) -> no find, no start and no secret there
 *   start        {low, high}: a tile the team can walk to, on the storey it begins on; the other one null (there: any place
 *                joined to most of it)
 *   far          px along the lower storey from the start: {min, max} for the first stairway
 *   build        whether a short wall may be built beside a well that has none (a floor laid out by hand); "rock": a cave,
 *                rock comes down round the hall and stands beside the well */
export function placeStairs(map, { n = 2, low, high, shift, test, clear = () => true, start, far = { min: 100, max: 460 }, apart = 320, rand = Math.random, build = false }) {
  const t = { ...test,
    count: (x, y, w, h, is) => { let k = 0; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && i < map.cols && j >= 0 && j < map.rows && is(i, j)) k++; return k; } };
  t.all = (x, y, w, h, is) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i < 0 || i >= map.cols || j < 0 || j >= map.rows || !is(i, j)) return false; return true; };
  /** Each hall with the best well for it, `ax` and `ay` tiles about the place right over it. */
  const pairs = (ax, ay, free = false) => { const list = []; for (const h of build === "rock" ? spurs(map, low, t, free) : halls(map, low, t)) {
    if (!clear(h.tx, h.ty - 1, OUT_W, ROWS + 2 + FREE, low.floor) || (h.rock && !clear(h.tx - 4, h.ty - 4, OUT_W + 8, 7, low.floor))) continue;
    let best = null;
    const wy = h.ty - ROWS + shift; // (right behind the doorway: one goes on north, out of the well)
    for (let dy = -ay; dy <= ay; dy++) for (let dx = -ax; dx <= ax; dx++) {
      const cost = Math.abs(dx) * 2.5 + Math.abs(dy);
      if (best && cost >= best.cost - 2) continue;
      const w = wellAt(map, high, t, h.tx + dx, wy + dy, build);
      if (!w || !clear(h.tx + dx, wy + dy - FREE, OUT_W, ROWS + 1 + FREE, high.floor) || (w.rock && !clear(h.tx + dx - 3, wy + dy - 1, OUT_W + 6, ROWS + 2, high.floor))) continue;
      const c = cost + (w.side ? 0 : 2);
      if (!best || c < best.cost) best = { tx: h.tx + dx, ty: wy + dy, build: w.build, rock: w.rock || null, cost: c };
    }
    if (best) list.push({ hall: h, well: best, cost: h.cost + best.cost + rand() * 5 });
  }
  return list.sort((p, q) => p.cost - q.cost); };
  const REACH = [[4, 8], [11, 15], [16, 30], [40, 40]]; // (tiles the well may lie off the place right over its hall: as near as the building allows)
  let list = pairs(...REACH[0]), wide = 0;
  const found = [], up = !!start.low, spot = (c) => (up ? { x: (c.hall.tx + OUT_W / 2) * T, y: (c.hall.ty + ROWS + 1.5) * T } : { x: (c.well.tx + OUT_W / 2) * T, y: (c.well.ty - 0.5) * T }), dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
  const from0 = start.low || start.high, team = reachOf(map, up ? low : high, t, from0);
  const home = { x: (from0.tx + 0.5) * T, y: (from0.ty + 0.5) * T };
  const goneOf = (w) => { const s = new Set(); for (let y = w.ty; y <= w.ty + ROWS; y++) for (let x = w.tx; x < w.tx + OUT_W; x++) s.add(y * map.cols + x); if (w.build != null) for (let y = w.ty - 1; y <= w.ty + ROWS; y++) s.add(y * map.cols + w.build); for (const i of w.rock || []) s.add(i); return s; };
  const fits = (c, min, max, gap) => {
    const p = spot(c), d = dist(p, home);
    if (d < min || d > max || found.some((f) => dist(spot(f), p) < gap || Math.abs(f.hall.tx - c.hall.tx) < OUT_W + 10 && Math.abs(f.hall.ty - c.hall.ty) < ROWS + 8 || Math.abs(f.well.tx - c.well.tx) < OUT_W + 3 && Math.abs(f.well.ty - c.well.ty) < ROWS + 5)) return false;
    const steps = (c.hall.ty + ROWS + 1) * map.cols + c.hall.tx + 2;
    if (!team.has(up ? steps : (c.well.ty - 1) * map.cols + c.well.tx + 2)) return false; // (the team walks there)
    const from = { tx: c.well.tx + 2, ty: c.well.ty - 1 }, gone = goneOf(c.well);
    for (const f of found) for (const j of goneOf(f.well)) gone.add(j);
    if (!stillJoined(map, high, t, from, gone)) return false;
    if (!up && !(c.open != null ? c.open : (c.open = joinedShare(map, low, t, { tx: c.hall.tx + 2, ty: c.hall.ty + ROWS + 1 }) >= 0.6))) return false;
    if (c.hall.rock && !stillJoined(map, low, t, { tx: c.hall.tx + 2, ty: c.hall.ty + ROWS + 1 }, new Set([...c.hall.rock, ...found.flatMap((f) => f.hall.rock || [])]))) return false;
    // (the well's mouth is joined to most of its floor: not a pocket behind water or shelves)
    return c.roomy != null ? c.roomy : (c.roomy = joinedShare(map, high, t, from) >= 0.6);
  };
  for (let k = 0; k < n; k++) {
    const tries = k === 0 ? [[far.min, far.max, 0], [far.min, 760, 0], [60, 1e9, 0]] : [[100, 1e9, apart], [60, 1e9, apart * 0.6], [60, 1e9, 130]];
    let got = null;
    for (const [min, max, gap] of tries) { got = list.find((c) => !found.includes(c) && fits(c, min, max, gap)); if (got) break; }
    if (!got && wide < (k ? 2 : REACH.length - 1)) { list = pairs(...REACH[++wide], true); k--; continue; } // (nothing that near: farther apart; the last step only for the first stairway)
    if (!got) break;
    found.push(got);
  }
  if (n > 1 && found.length === 1) { // (the best first one leaves no room for a second: the first pair that does have room for both)
    const only = found[0];
    for (const near of [true, false]) { // (then, once in a hundred maps, wells farther off their halls)
      if (!near) list = pairs(...REACH[3], true);
      const wells = new Set(); // (one try for each well: it is the wells that are rare)
      for (const c of list) {
        const key = c.well.ty * map.cols + c.well.tx;
        found.length = 0;
        if (wells.has(key) || !fits(c, 60, 1e9, 0)) continue;
        wells.add(key); found.push(c);
        const two = list.find((o) => o !== c && fits(o, 60, 1e9, 130));
        if (two) { found.push(two); break; }
      }
      if (found.length > 1) break;
    }
    if (found.length < 2) { found.length = 0; found.push(only); }
  }
  return found.map((c, i) => ({ up: flight("up", c.hall.tx, c.hall.ty, low.floor, i * 2 + 1), down: flight("down", c.well.tx, c.well.ty, high.floor, i * 2 + 2), out: c.hall.out, build: c.well.build, rock: [...(c.hall.rock || []), ...(c.well.rock || [])] }));
}
/** The tiles of a floor one walks to from the tile `from` (tile numbers). */
function reachOf(map, F, t, from) {
  const c = map.cols, seen = new Set([from.ty * c + from.tx]), list = [...seen];
  for (let k = 0; k < list.length; k++) { const i = list[k], x = i % c; for (const j of [x > 0 ? i - 1 : -1, x < c - 1 ? i + 1 : -1, i - c, i + c]) if (j >= F.y0 * c && j < (F.y0 + F.rows) * c && !seen.has(j) && t.walk(j % c, Math.floor(j / c))) { seen.add(j); list.push(j); } }
  return seen;
}
function joinedShare(map, F, t, from) {
  let all = 0;
  for (let y = F.y0; y < F.y0 + F.rows; y++) for (let x = 0; x < map.cols; x++) if (t.walk(x, y)) all++;
  return all ? reachOf(map, F, t, from).size / all : 0;
}

// ---------- making it ----------
/** Whether a thing standing on the map may be cleared away for a stairway: never a landmark, a secret's own, a door. */
export const loose = (p) => !p.landmark && p.taken === undefined && !p.door && !p.secret;
function clearProps(map, boxes) {
  const hit = (p) => boxes.some((b) => p.x < b.x + b.w && p.x + (p.w || 1) > b.x && p.y >= b.y && p.y < b.y + b.h);
  const gone = map.props.filter(hit);
  if (!gone.length) return;
  for (const p of gone) for (let k = 0; k < (p.w || 1); k++) map.propTiles[p.y * map.cols + p.x + k] = null;
  map.props = map.props.filter((p) => !hit(p));
  if (Array.isArray(map.advProps)) map.advProps = map.advProps.filter((p) => !hit(p));
}
/** The library's ladders lean on the shelves (the hub, 2026-12-29: none stands free in the middle of the floor): each one
 * the map stood somewhere goes to the nearest free spot under a shelf front, in the same room, else it is gone. They are
 * only looked at then, nothing to walk into. Returns [{x, y}]: the floor tile's middle and its upper edge, px. */
export function leanLadders(map, flights, floor) {
  const c = map.cols, own = map.props.filter((p) => p.id === "ladder" || p.adv === "ladder"), out = [];
  const front = (x, y) => floor(x, y) && !map.propTiles[y * c + x] && [1, 2, 3].every((k) => y >= k && map.tiles[(y - k) * c + x] === "shelf_wall") && !inKeep(flights, x, y, 1) && !out.some((o) => Math.abs(o.tx - x) < 5 && Math.abs(o.ty - y) < 3);
  clearProps(map, own.map((p) => ({ x: p.x, y: p.y, w: 1, h: 1 })));
  for (const p of own) {
    let best = null;
    for (let dy = -7; dy <= 7; dy++) for (let dx = -7; dx <= 7; dx++) {
      const x = p.x + dx, y = p.y + dy, d = Math.hypot(dx, dy);
      if (x > 0 && x < c - 1 && y > 3 && y < map.rows && (!best || d < best.d) && front(x, y)) best = { tx: x, ty: y, d };
    }
    if (best) out.push(best);
  }
  return out.map((o) => ({ x: o.tx * T + 8, y: o.ty * T }));
}
/** Digs a stairway's two places into the map: floor to walk on inside, `rail` (a wall to walkers, jumps and
 * shots; shown as the floor it stands on, `map.bare`) along the sides that stand in a room, wall left as it is, and a short piece of `wall` beside a well that needed one. What lay on
 * the ground there goes. */
export function digStairs(map, { up, down, out = 0, build = null, rock = [] }, { rail, wall, dry = (id) => id }) {
  map.tiles = map.tiles.slice(); map.propTiles = map.propTiles.slice(); // (new lists: the ways through are remembered by them, battlemap.js)
  clearProps(map, [{ x: up.tx, y: up.ty - 4, w: OUT_W, h: ROWS + 5 + FREE }, { x: up.tx + 1, y: up.ty + ROWS + 1 + FREE, w: IN_W, h: FREE_TALL - FREE }, { x: down.tx, y: down.ty - FREE, w: OUT_W, h: ROWS + 1 + FREE }, ...rock.map((i) => ({ x: i % map.cols, y: Math.floor(i / map.cols), w: 1, h: 1 })), ...(build != null ? [{ x: build, y: down.ty - 1, w: 1, h: ROWS + 2 }] : [])]);
  const c = map.cols, put = (x, y, g) => { const i = y * c + x; map.tiles[i] = g; if (Array.isArray(map.advTiles) && map.advTiles.length === map.tiles.length) map.advTiles[i] = g; if (Array.isArray(map.under)) map.under[i] = null; };
  const bare = { ...(map.bare || {}) }, railing = (x, y) => { const on = map.tiles[y * c + x]; put(x, y, rail); bare[y * c + x] = on; if (Array.isArray(map.advTiles) && map.advTiles.length === map.tiles.length) map.advTiles[y * c + x] = on; };
  const foot = map.tiles[(up.ty + ROWS + 1) * c + up.tx + 2], floor = dry(foot), brink = map.tiles[(down.ty - 1) * c + down.tx + 2];
  for (const i of rock) put(i % c, Math.floor(i / c), wall);
  if (dry(brink) !== brink) for (let y = down.ty - 2; y < down.ty; y++) for (let x = down.tx + 1; x <= down.tx + IN_W; x++) put(x, y, dry(brink));
  if (floor !== foot) for (let y = up.ty + ROWS + 1; y < up.ty + ROWS + 3; y++) for (let x = up.tx; x < up.tx + OUT_W; x++) put(x, y, floor); // (a dry landing at the water's edge)
  for (let y = up.ty; y <= up.ty + ROWS; y++) for (let x = up.tx; x < up.tx + OUT_W; x++) {
    const side = x === up.tx || x === up.tx + OUT_W - 1;
    if (!side) put(x, y, floor); else if (y > up.ty + ROWS - out) railing(x, y);
  }
  const floors = new Set([brink]); // (in a wall: the steps go down where it was)
  for (let y = down.ty; y <= down.ty + ROWS; y++) for (let x = down.tx; x < down.tx + OUT_W; x++) if (x === down.tx || x === down.tx + OUT_W - 1 || y === down.ty + ROWS) railing(x, y); else if (!floors.has(map.tiles[y * c + x])) put(x, y, brink);
  if (build != null) for (let y = down.ty - 1; y <= down.ty + ROWS; y++) put(build, y, wall);
  map.bare = bare;
  const over = (x, y, w = 0) => [up, down].some((f) => x + w >= f.tx * T - 6 && x <= (f.tx + OUT_W) * T + 6 && y >= (f.dir === "up" ? f.ty - 4 : f.ty) * T - 6 && y <= (f.ty + ROWS + 1) * T + 4) || (build != null && x >= build * T - 4 && x <= build * T + 20 && y >= (down.ty - 1) * T - 4 && y <= (down.ty + ROWS + 1) * T);
  if (Array.isArray(map.decals)) map.decals = map.decals.filter((d) => !over(d.x, d.y));
  if (Array.isArray(map.ornaments)) map.ornaments = map.ornaments.filter((o) => !over(o.x, o.y, 16));
}
