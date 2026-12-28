// Adventure: a boss reached through a real way in, fought in a place of his own, and left by a road (prototype
// "adv_boss_places"; the owner: "I feel like the teleporter is a little bit of a cop-out"). No screen code: the drawing is
// bossplace-draw.js, the words and presses bossplace-ui.js. Off, or for a guardian without a row in PLACES, every area is
// played exactly as before.
//
// In plain words. Where the Waystone would stand is the boss's own way in (`way`), opened by the same real cards behind
// the same shield. Once they are answered and the cards have closed, the way in takes the player to the boss (`enter`,
// about 3 seconds, the world standing still). They fight in the boss's own room (`arena`). Beaten, he leaves a way out
// (`out`), and that comes out on a short road (`road`): a place to rest, a place kept for a small shop, and a fork where
// the roads on stand as signposts. The roads, their rules and what they pay are the engine's own (advbattle.js roadsRise,
// takeRoad, openSeal); this file only says where they stand.
//
// ONE SHEET, as advfloors.js: the room and the road are two more bands under the area's own map, a wide band of wall
// between, so nothing above can see, chase or hit anything below, and the camera and the small map follow by themselves.
// They are laid when everything else of the area has its spot, with random numbers of their own: the area above is the
// same one, tile for tile.
//
// NOTHING EARNED IS LOST by going in: what foes dropped and is still lying about comes along, a chest with cards already
// answered in it (or opened and not yet chosen from) waits at the road's rest spot, and the shuttered stall stands on the
// road. What was never earned stays behind: closed chests, loose letters the map itself lays out.
//
// A NEW BOSS: one row in PLACES, and a room in ROOMS if none there suits. Its way in and out are drawn by name in
// bossplace-draw.js (WAY, ENTER, OUT).
//
//   begin(a, boss, api)      the bands laid, the way in made; a.place set (or left unset: no row for this boss)
//   arm(a) -> events         the last card answered     tick(a, h, events, api) -> true while the world stands still
//   won(a, doors, sealed, f, events, api) -> bool       the boss beaten: the way out opens
//   nearOf(a, thing), use(a, id, api) -> events         the way out, the fire
//   holding(a), skip(a), calm(a), view(a), hpOf(a, i)
import { registerGround, registerProps, AREA_PROPS, GROUND } from "./advareas.js";
import { BAND, WALL } from "./advfloors.js";
import { reachable } from "./advsealed.js";

const T = 16;
/** The entrance, in seconds: when each part begins. `drop`: the creature is in the boss's room from here on. */
export const ENTER = { crack: 0, fall: 1.1, drop: 1.6, land: 2.0, end: 3.0 };
/** Climbing out: the picture goes dark, the creature is on the road at `mid`, and it comes back. */
export const CLIMB = { mid: 0.45, end: 0.9 };
/** What resting at the fire puts back: the share every run gets back between two areas anyway (adventure.js
 * HEAL_BETWEEN), given here where it can be seen and not a second time (hpOf). */
export const REST = 0.25;
/** px round the way in where the player is told, once, that there is no way back up. */
export const TELL_R = 130;

/**
 * Each boss with a place of his own, by the guardian's `boss` id (advfoes.js GUARDIANS).
 *   area    where he is
 *   way     { look: how it is drawn, solid: tiles of it nobody walks through, light: how far it shines in a dark level (px),
 *             clear: the area's own landmark taken away (it is the way in now), and its words (English, for t()) }
 *   enter   how one gets there: which entrance is drawn
 *   arena   { room: ROOMS id, rows, name, see, veil }   see, veil: a dark level's dark in there before the fight has its own
 *   out     { look, say }
 *   road    { room, rows, hour: the light out there }
 */
export const PLACES = {
  geode_warden: {
    area: "grotto",
    way: {
      look: "geode", solid: 4, light: 104, clear: "geode_chamber",
      title: "Cracking the great geode", away: "The great geode is on the floor above.",
      wake: "Crack the great geode · {0} cards", shield: "The shield is up: answer {0} cards to crack the geode.", count: "The geode: {0} of {1} cards",
      line: "The geode {0}/{1}", open: "The geode is cracked.",
      tell: "The floor is thin here. Once you fall, there is no way back up.", tellChests: "The floor is thin here. Once you fall, there is no way back up: open your chests first.",
      woke: "The floor is breaking!",
    },
    enter: "fall",
    arena: { room: "geode_heart", rows: 26, name: "The heart of the geode", see: 124, veil: 0.6,
      still: { geode: "stands", t: 0, lights: [], left: 9, r: 37 } }, // (how his own fight, advboss-geode.js, draws him before its first step)
    out: { look: "crystal_steps", say: "His shell has broken open a way up. Climb out.", button: "Climb out" },
    road: { room: "hill_road", rows: 24, name: "The hill road", hour: 17.5, say: "Fresh air. Two ways on.", sayOne: "Fresh air. The road goes on." },
  },
};
/** The row for a guardian in an area, or null. */
export const placeFor = (boss, area) => { const r = Object.hasOwn(PLACES, boss || "") ? PLACES[boss] : null; return r && r.area === area ? r : null; };

// ---------- the rooms ----------
function seeded(n) { let s = n >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** A sheet of paper to lay a room on: grounds by the areas' own names, props, and what lies under a ground. */
function paper(cols, rows, fill) {
  const p = { cols, rows, adv: new Array(cols * rows).fill(fill), under: new Array(cols * rows).fill(null), props: [], taken: new Set(), lights: [] };
  p.in = (x, y) => x >= 0 && y >= 0 && x < cols && y < rows;
  p.at = (x, y) => (p.in(x, y) ? p.adv[y * cols + x] : null);
  p.set = (x, y, g, under = null) => { if (p.in(x, y)) { p.adv[y * cols + x] = g; p.under[y * cols + x] = under; } };
  p.free = (x, y) => p.in(x, y) && !p.taken.has(y * cols + x);
  /** A prop, its foot's left end on (x, y). `solid`: nothing breaks it. */
  p.put = (id, x, y, { solid = false, flip = false } = {}) => {
    const w = AREA_PROPS[id].foot;
    for (let k = 0; k < w; k++) if (!p.free(x + k, y)) return false;
    for (let k = 0; k < w; k++) p.taken.add(y * cols + x + k);
    p.props.push({ id, x, y, w, solid, flip });
    return true;
  };
  return p;
}
const px = (x, y) => ({ x: x * T + T / 2, y: y * T + T / 2 });
/** Ground nobody can walk to from (x, y) becomes rock: never a pocket behind a tree. */
function close(p, x, y) {
  const open = (i) => p.adv[i] !== WALL && !p.taken.has(i), seen = new Set([y * p.cols + x]);
  for (const i of seen) for (const d of [1, -1, p.cols, -p.cols]) if (!seen.has(i + d) && open(i + d)) seen.add(i + d); // (the rooms never touch the paper's edge)
  for (let i = 0; i < p.adv.length; i++) if (open(i) && !seen.has(i)) p.set(i % p.cols, Math.floor(i / p.cols), WALL, p.adv[i] === "grass" ? ["grass"] : null);
}
/** The rooms, each laid in the middle of the sheet's width. Spots are in the room's own px: `land` where one arrives, `boss`
 * where the boss stands, `out` his way out; on a road `fire`, `shop`, `chests` (where a chest brought along waits) and `forks`:
 * where the roads stand, for one, two, three or four of them. */
export const ROOMS = {
  /** The Geode warden's cave: an oval floor, plain and open in the middle, a ring of crystal round its edge that shines, so
   * the edge is always seen, and four great geodes standing in it. His crystals sprout in a straight line and stop at a
   * geode: that is the cover. They stand far enough apart for him, his marks and the lights he sheds between them. */
  geode_heart(cols, rows, rand) {
    const p = paper(cols, rows, WALL), cx = Math.floor(cols / 2), cy = Math.floor(rows / 2) + 1, rx = 16.5, ry = rows / 2 - 2.4;
    const a1 = rand() * 6.28, a2 = rand() * 6.28;
    const edge = (x, y) => { const th = Math.atan2((y - cy) / ry, (x - cx) / rx); return Math.hypot((x - cx) / rx, (y - cy) / ry) / (1 + 0.035 * Math.sin(3 * th + a1) + 0.025 * Math.sin(5 * th + a2)); }; // (1: the wall)
    for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) {
      const d = edge(x, y);
      if (d < 1) p.set(x, y, d > 0.84 ? "crystal_floor" : "cave_floor");
    }
    for (let k = 0; k < 5; k++) { // moss here and there on the ring
      const th = rand() * 6.28, mx = cx + Math.cos(th) * rx * 0.92, my = cy + Math.sin(th) * ry * 0.92;
      for (let y = Math.floor(my - 2); y <= my + 2; y++) for (let x = Math.floor(mx - 2); x <= mx + 2; x++) if (p.at(x, y) === "crystal_floor" && Math.hypot(x - mx, y - my) < 1.9) p.set(x, y, "glow_moss");
    }
    for (const [dx, dy] of [[-9, -4], [7, -4], [-9, 5], [7, 5]]) { // the four geodes, two rows deep each
      p.put("geode", cx + dx, cy + dy, { solid: true, flip: dx > 0 });
      p.put("geode", cx + dx, cy + dy - 1, { solid: true, flip: dx < 0 });
      p.lights.push({ ...px(cx + dx + 0.5, cy + dy - 1), r: 46 });
    }
    for (let x = 2; x < cols - 2; x++) for (let y = 1; y < rows - 2; y++) { // what grows on the wall over the floor: on the wall's own tiles, so it takes no ground
      if (p.at(x, y) !== WALL || p.at(x, y + 1) === WALL || Math.abs(x - cx) < 3) continue;
      const r = rand();
      if (r < 0.62) p.put(r < 0.24 ? "stalactite" : r < 0.46 ? "glow_thread" : "singing_crystal", x, y, { solid: true });
    }
    for (let k = 0; k < 18; k++) { const th = (k / 18) * 6.2832; p.lights.push({ ...px(cx + Math.cos(th) * rx * 0.95, cy + Math.sin(th) * ry * 0.95), r: 50 }); }
    close(p, cx, cy + 4);
    let top = 1;
    while (top < rows && p.at(cx, top) === WALL) top++;
    return { p, land: px(cx, cy + 4), boss: px(cx, cy - 2), out: px(cx, top + 1) };
  },
  /** The road over the hill: a green shelf between rocks, a dirt road from the hole one climbs out of, past a fire and a flat
   * place kept for a shop, to a fork. */
  hill_road(cols, rows, rand) {
    const p = paper(cols, rows, WALL), cx = Math.floor(cols / 2), my = 12, x0 = cx - 20, x1 = cx + 22;
    const w1 = rand() * 6.28, w2 = rand() * 6.28;
    for (let x = x0; x <= x1; x++) {
      const wide = Math.min(1, (x - x0 + 1) / 5, (x1 - x + 1) / 4), up = my - Math.round((9.4 + Math.sin(x * 0.45 + w1)) * Math.sqrt(wide)), down = my + Math.round((8.6 + Math.sin(x * 0.4 + w2)) * Math.sqrt(wide));
      for (let y = Math.max(1, up); y <= Math.min(rows - 2, down); y++) p.set(x, y, "grass");
    }
    const spots = { one: [[cx + 16, my]], two: [[cx + 14, 6], [cx + 14, 17]], three: [[cx + 11, 5], [cx + 11, 18], [cx + 18, my]], four: [[cx + 11, 5], [cx + 11, 18], [cx + 18, my], [cx, 19]] };
    const ways = [[x0 + 2, my, cx + 5, my], [cx + 5, my, cx + 18, my], [cx + 5, my, cx + 14, 6], [cx + 5, my, cx + 14, 17]];
    const near = (x, y, list) => Math.min(...list.map(([ax, ay, bx, by]) => { const L = (bx - ax) ** 2 + (by - ay) ** 2, k = L ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L)) : 0; return Math.hypot(x - ax - k * (bx - ax), y - ay - k * (by - ay)); }));
    const fire = [cx - 9, my - 4], shop = [cx - 1, my - 4], chests = [[cx - 14, my + 4], [cx - 11, my + 5], [cx - 8, my + 4], [cx - 5, my + 5], [cx - 14, my - 4]];
    p.ways = ways;
    p.road = (forks) => { // (the dirt is laid once it is known how many roads there are)
      const lines = [ways[0], ...forks.map(([fx, fy]) => [cx + 5, my, fx, fy])];
      for (let y = 1; y < rows - 1; y++) for (let x = x0; x <= x1; x++) if (p.at(x, y) !== WALL && near(x, y, lines) < 1.35) p.set(x, y, "dirt", ["grass"]);
    };
    for (let i = 0; i < p.adv.length; i++) if (p.adv[i] === WALL) p.under[i] = ["grass"]; // (grass runs on under the rocks' ragged edge)
    const keep = [...spots.four, ...spots.two, ...spots.one, fire, shop, ...chests];
    const clear = (x, y, w) => { for (let k = -1; k <= w; k++) { if (near(x + k, y, ways) < 3.2 || p.at(x + k, y) !== "grass" || p.at(x + k, y + 1) !== "grass") return false; if (keep.some(([kx, ky]) => Math.abs(kx - x - k) < 4 && Math.abs(ky - y) < 3)) return false; } return true; };
    const kinds = ["crag", "bent_pine", "blue_caps", "bent_pine", "cairn", "crag", "blue_caps"], stood = [];
    for (let k = 0, tries = 0; k < 20 && tries < 260; tries++) {
      const id = kinds[k % kinds.length], x = x0 + 1 + Math.floor(rand() * (x1 - x0 - 2)), y = 3 + Math.floor(rand() * (rows - 6)), w = AREA_PROPS[id].foot;
      if (!clear(x, y, w) || stood.some(([sx, sy]) => Math.abs(sx - x) < 3 && Math.abs(sy - y) < 3)) continue; // (never two so close that a pocket forms between them)
      if (p.put(id, x, y, { flip: rand() < 0.5 })) { stood.push([x, y]); k++; }
    }
    close(p, x0 + 4, my);
    const P = ([x, y]) => px(x, y);
    return { p, land: px(x0 + 4, my), fire: P(fire), shop: P(shop), chests: chests.map(P), hole: px(x0 + 2, my),
      forks: [spots.one, spots.two, spots.three, spots.four].map((l) => l.map(P)), lay: (n) => p.road(n === 4 ? spots.four : n === 3 ? spots.three : n === 2 ? spots.two : spots.one) };
  },
};

/** One room put under the sheet `map`, a band of wall between: every list with one entry a tile grows (new lists, never the
 * old ones changed). Returns its first row. `ground`: battlemap.js. */
function lay(map, room, ground) {
  const { p } = room, cols = map.cols, n = cols * map.rows, y0 = map.rows + BAND, more = cols * p.rows;
  const known = (g) => !!(ground.TERRAIN && ground.TERRAIN[g]), show = (g) => (known(g) || !GROUND[g] ? g : GROUND[g].stand);
  const propTiles = new Array(more).fill(null), props = [];
  for (const q of p.props) {
    const real = !!(ground.PROPS && ground.PROPS[q.id]), id = real ? q.id : AREA_PROPS[q.id].stand;
    for (let k = 0; k < q.w; k++) propTiles[q.y * cols + q.x + k] = id;
    props.push({ id, x: q.x, y: q.y + y0, w: q.w, flip: q.flip, adv: q.id, ...(q.solid ? { solid: true } : AREA_PROPS[q.id].breaks ? { breaks: AREA_PROPS[q.id].breaks } : {}) });
  }
  const parts = { tiles: p.adv.map(show), advTiles: p.adv, propTiles, under: p.under };
  for (const key of Object.keys(map)) { // (`tiles` first of all; any other list with one entry a tile gets nothing in the new rows)
    const list = map[key];
    if (!Array.isArray(list) || list.length !== n || key === "props" || key === "decals" || key === "advProps") continue;
    const wall = key === "tiles" || key === "advTiles" ? WALL : null;
    map[key] = [...list, ...new Array(cols * BAND).fill(wall), ...(parts[key] || new Array(more).fill(null))];
  }
  map.props = [...(map.props || []), ...props];
  if (Array.isArray(map.advProps)) map.advProps = [...map.advProps, ...props];
  map.floors = [...(map.floors || [{ y0: 0, rows: map.rows }]), { y0, rows: p.rows }];
  map.rows = y0 + p.rows;
  map.height = map.rows * T;
  return y0;
}
/** The road's dirt, once it is known how many roads there are: the same tiles painted again. */
function pave(map, room, y0, n, ground) {
  room.lay(n);
  const show = (g) => ((ground.TERRAIN && ground.TERRAIN[g]) || !GROUND[g] ? g : GROUND[g].stand), at = y0 * map.cols;
  room.p.adv.forEach((g, i) => { map.tiles[at + i] = show(g); if (map.advTiles) map.advTiles[at + i] = g; if (Array.isArray(map.under)) map.under[at + i] = room.p.under[i]; });
}
const down = (q, y0) => ({ x: q.x, y: q.y + y0 * T });

// ---------- the route ----------
const me = (a) => a.inst.mine[a.inst.me];
const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const walker = { type: "grove", species: null };

/** The area is made: does its guardian have a place of his own? Then his room and the road are laid under the map, and the
 * Waystone becomes his way in (its cards, its shield and what it pays stay as they are). */
export function begin(a, boss, api) {
  const row = placeFor(boss, a.area), way = a.things.find((t) => t.kind === "waystone");
  if (!row || !way || a.calm || !Array.isArray(a.map.tiles)) return null;
  registerGround(a.ground, true); registerProps(a.ground, true); // (the grounds and props his place is made of; an area without the new art still shows none of them, advareas.js dressMap)
  const map = a.map, h0 = a.height, floor0 = map.floors ? map.floors.length : 1, rand = seeded((Number(a.seedNo) || map.seedNum || 1) ^ 0x9e0de);
  const arena = ROOMS[row.arena.room](map.cols, row.arena.rows, rand), road = ROOMS[row.road.room](map.cols, row.road.rows, rand);
  if (row.way.clear) { // (the landmark is the way in now: never two of it)
    const gone = (map.props || []).filter((q) => q.adv === row.way.clear && q.landmark);
    if (gone.length) {
      map.propTiles = map.propTiles.slice();
      for (const q of gone) for (let k = 0; k < q.w; k++) map.propTiles[q.y * map.cols + q.x + k] = null;
      map.props = map.props.filter((q) => !gone.includes(q));
      if (map.advProps) map.advProps = map.advProps.filter((q) => !gone.includes(q));
    }
  }
  const ya = lay(map, arena, a.ground), yr = lay(map, road, a.ground);
  a.height = a.inst.height = map.height;
  way.way = row.way.look;
  a.place = { row, boss, state: "way", t: 0, h0, floor0, arena, road, ya, yr, told: false, seen: false, later: [], healed: null, rested: false, crossed: false };
  for (const d of a.drops) d.laid = true; // (what the map itself lays out: not earned, so it is not brought along)
  block(a, way, row.way.solid);
  if (a.hazard && a.hazard.parts && a.hazard.parts.dark) { // (seen from far off in the dark, and the room's own edge)
    if (row.way.light) a.hazard.lights.push({ x: way.x, y: way.y - 18, r: row.way.light, until: Infinity });
    for (const l of arena.p.lights) a.hazard.lights.push({ ...down(l, ya), r: l.r, until: Infinity });
  }
  return a.place;
}
/** The way in is a thing one walks round, not through: `n` tiles across its foot are shut, unless that would cut anything on
 * the map off from the start or shut someone in. */
function block(a, way, n) {
  if (!n) return;
  const map = a.map, ty = Math.floor((way.y - 6) / T), tx = Math.round(way.x / T - n / 2), was = map.propTiles;
  const x0 = tx * T, x1 = (tx + n) * T, inBox = (q) => q.x > x0 - 14 && q.x < x1 + 14 && Math.abs(q.y - (ty * T + 8)) < 24;
  if (tx < 1 || tx + n >= map.cols - 1 || a.foes.some(inBox) || a.things.some((t) => t !== way && inBox(t)) || inBox(me(a))) return;
  const flood = () => reachable(map.cols, Math.floor(a.place.h0 / T), T, (x, y) => a.ground.canStand(map, x, y, walker), a.inst.starts.me);
  const count = (r) => r.reduce((k, v) => k + v, 0);
  const before = count(flood());
  map.propTiles = was.slice();
  for (let k = 0; k < n; k++) map.propTiles[ty * map.cols + tx + k] = "geode_chamber";
  if (before - count(flood()) > n * 3 + 6) { map.propTiles = was; return; } // (more lost than the tiles it stands on and their edge)
  a.place.shut = { x: tx, y: ty, n };
}

/** The last card answered: the way in gives. It waits for the cards to be off the screen (tick). */
export function arm(a) { a.place.state = "armed"; a.place.t = 0; return [{ kind: "place-armed", boss: a.place.boss }]; }
/** Whether the world stands still for the way in or the climb. */
export const holding = (a) => !!a.place && (a.place.state === "enter" || a.place.state === "climb");
/** Whether the fog's clock stands still: on the road. */
export const calm = (a) => !!a.place && a.place.state === "road";
/** Whether the creature is off the area's own map. */
export const away = (a) => !!a.place && a.place.crossed;
/** Any press during an entrance that was seen before: straight to the fight. */
export function skip(a) {
  const p = a.place;
  if (!p || p.state !== "enter" || !p.seen) return false;
  p.skip = true;
  return true;
}
/** What was earned above and is still lying there: into the pocket now, said once the fight begins. */
function gather(a, api, events, laidToo = false) {
  let n = 0;
  for (const d of a.drops) {
    if (d.gone || (d.laid && !laidToo)) continue;
    if (d.kind === "letters") n += d.n; else if (d.kind === "item") api.addItem(d.item, events);
  }
  a.drops = [];
  if (n) { a.run.letters += n; events.push({ kind: "letters", n, x: me(a).x, y: me(a).y, total: a.run.letters }); }
}
/** Down (or up) to a room of the boss's place. */
function cross(a, to, api) {
  a.zones = a.zones.filter((z) => z.landed);
  a.finishing = null;
  api.moveMe(to);
  a.inst.starts = { ...a.inst.starts, me: { x: to.x, y: to.y } }; // (what looks for "a spot one can walk to" starts from here now)
  a.place.crossed = true;
}
function fallIn(a, api, events) {
  const p = a.place, chests = p.road.chests.map((q) => down(q, p.yr));
  gather(a, api, p.later);
  for (const t of a.things) { // (a chest already paid into, or opened and not yet chosen from, is not lost: it waits on the road)
    const paid = !t.open && (t.kept > 0) && !t.lit, choosing = !!(t.choices && t.choices.length && !t.picked);
    if ((paid || choosing) && !t.secret && t.kind !== "waystone" && chests.length) Object.assign(t, chests.shift(), { brought: true, hidden: false });
  }
  if (a.shop) Object.assign(a.shop, down(p.road.shop, p.yr));
  a.foes = [];
  a.engaged = null; a.picked = null;
  cross(a, down(p.arena.land, p.ya), api);
  if (a.hazard && api.brighten) api.brighten(a.hazard, { see: p.row.arena.see, veil: p.row.arena.veil });
  const boss = down(p.arena.boss, p.ya);
  if (a.hazard && a.hazard.lights) a.hazard.lights.push({ x: boss.x, y: boss.y - 14, r: 84, until: a.inst.time + 0.2 }); // (a light on him while he is shown; his own fight brings its own)
  events.push(...api.wake({ x: boss.x - 60, y: boss.y + 30 })); // (wakeGuardian puts him up and to the right of what it is given)
  const f = a.foes.find((q) => q.id === a.guardian);
  if (f) { f.home = { ...boss }; if (a.bossIdeas && p.row.arena.still && !f.show) f.show = { ...p.row.arena.still, lights: [] }; } // (he is seen as himself while the world still stands)
}
/** Every step, before the world's own. True: the world stands still this step. */
export function tick(a, h, events, api) {
  const p = a.place, m = me(a);
  if (p.state === "way") {
    if (!p.told && m && !m.fainted && !a.seal) {
      const w = a.things.find((t) => t.kind === "waystone");
      if (dist(w, m) < TELL_R) { p.told = true; events.push({ kind: "place-tell", boss: p.boss, chests: a.things.some((t) => !t.open && !t.gone && !t.hidden && !t.secret && !t.cloaked && ["satchel", "big", "vault", "cart", "shrine"].includes(t.kind)) }); }
    }
    return false;
  }
  if (p.state === "armed") {
    if (a.seal || a.picking || a.jump || (a.inst.quiz && !a.over)) return false;
    p.state = "enter"; p.t = 0; p.down = false;
    api.halt();
    events.push({ kind: "place-enter", boss: p.boss });
    return true;
  }
  if (p.state === "enter") {
    p.t = p.skip ? ENTER.end : p.t + h;
    if (!p.down && p.t >= ENTER.drop) { p.down = true; fallIn(a, api, events); events.push({ kind: "place-land", boss: p.boss }); }
    if (p.t < ENTER.end) return true;
    p.state = "arena"; a.popUntil = 0;
    api.halt();
    events.push(...p.later.splice(0), { kind: "place-fight", boss: p.boss });
    return true;
  }
  if (p.state === "climb") {
    p.t += h;
    if (!p.down && p.t >= CLIMB.mid) { p.down = true; comeOut(a, api, events); }
    if (p.t < CLIMB.end) return true;
    p.state = "road";
    events.push(...p.later.splice(0));
    return true;
  }
  return false;
}
/** The boss is beaten: the roads on are the ones that would have risen here (`doors`, `sealed`: advbattle.js roadsRise), and
 * they stand on the road outside. From now the area is won, whatever happens. False: more of them than the fork has room for
 * (the door screen shows them instead, as it does when an area has no room). */
export function won(a, doors, sealed, f, events) {
  const p = a.place, n = doors.length + (sealed ? 1 : 0);
  a.roadsStanding = { doors, sealed: sealed ? { area: sealed.area, cards: sealed.cards, word: null } : null };
  if (n > p.road.forks.length) { a.roadsLeft = a.roadsStanding; return false; }
  for (const o of a.foes) if (!o.leave) { o.leave = 1e-6; o.act = null; }
  a.zones = a.zones.filter((z) => z.landed);
  p.state = "won"; p.doors = doors; p.sealed = sealed;
  pave(a.map, p.road, p.yr, n, a.ground);
  a.sealedShown = !!sealed;
  a.roadsUp = true;
  a.things.push({ id: ++a.seq, kind: "way_out", look: p.row.out.look, ...down(p.arena.out, p.ya), from: { x: f.x, y: f.y }, at: a.inst.time });
  events.push({ kind: "place-won", boss: p.boss, x: f.x, y: f.y }, { kind: "terrain-change", tiles: [], terrain: null, x: f.x, y: f.y }); // (the second: the screen keeps the ground as one picture, and paints it again for the road's dirt)
  return true;
}
function comeOut(a, api, events) {
  const p = a.place, doors = p.doors, sealed = p.sealed, n = doors.length + (sealed ? 1 : 0), at = p.road.forks[n - 1].map((q) => down(q, p.yr));
  gather(a, api, p.later, true); // (all that lies in his room)
  a.foes = []; a.engaged = null; a.picked = null;
  a.hazard = null; // (open air)
  cross(a, down(p.road.land, p.yr), api);
  a.things.push({ id: ++a.seq, kind: "road_hole", ...down(p.road.hole, p.yr) }, { id: ++a.seq, kind: "rest_fire", ...down(p.road.fire, p.yr) });
  if (!a.shop) a.things.push({ id: ++a.seq, kind: "shop_place", ...down(p.road.shop, p.yr) });
  doors.forEach((d, i) => a.things.push({ id: ++a.seq, kind: "road", x: at[i].x, y: at[i].y, door: { ...d }, label: d.label || null, open: false, sign: true }));
  if (sealed) { const q = at[doors.length]; a.things.push({ id: ++a.seq, kind: "sealed_door", x: q.x, y: q.y, need: sealed.cards, got: 0, open: false, road: sealed.area, label: sealed.label }); }
  a.roadsUp = doors.length > 0; // (only the sealed door: "Walk on" is offered beside it, as ever)
  events.push({ kind: "place-road", boss: p.boss, count: n, x: at[0].x, y: at[0].y });
}

// ---------- what stands there ----------
const KINDS = { way_out: "climb", rest_fire: "rest", road_hole: null, shop_place: null };
export const isOurs = (t) => !!t && Object.hasOwn(KINDS, t.kind);
export const usable = (a, t) => (t.kind === "way_out" ? !!a.place && a.place.state === "won" : t.kind === "rest_fire" ? !!a.place && a.place.state === "road" && !a.place.rested : false);
/** What the button offers there (advbattle.js nearThing). */
export const nearOf = (a, t) => ({ thing: t.id, kind: KINDS[t.kind], letters: 0, cards: 0, can: true, why: null });
/** The button pressed there: up the way out, or a rest at the fire. */
export function use(a, id, api) {
  const t = a.things.find((x) => x.id === id), p = a.place;
  if (!p || !isOurs(t) || !usable(a, t) || a.over || a.seal) return [];
  if (t.kind === "way_out") { p.state = "climb"; p.t = 0; p.down = false; api.halt(); return [{ kind: "place-climb", boss: p.boss }]; }
  p.rested = true;
  p.healed = a.inst.mine.map((f) => { const was = f.hp; if (!f.fainted) f.hp = Math.min(f.max, f.hp + f.max * REST); return f.hp - was; });
  return [{ kind: "place-rest", x: t.x, y: t.y }];
}
/** What creature `i` has for the run's next area: without what the fire showed it, which every run gets between areas. */
export const hpOf = (a, i) => { const f = a.inst.mine[i], k = a.place && a.place.healed ? a.place.healed[i] || 0 : 0; return k ? Math.max(1, f.hp - k) : f.hp; };

/** For the screen (view().adv.place). */
export function view(a) {
  const p = a.place, r = p.row, way = a.things.find((t) => t.kind === "waystone"), g = p.crossed ? a.foes.find((f) => f.id === a.guardian) : null;
  return { boss: p.boss, state: p.state, t: p.t, enter: r.enter, words: r.way, out: r.out, seen: p.seen, crossed: p.crossed, got: way.got, need: way.need, way: { x: way.x, y: way.y },
    name: p.state === "road" ? r.road.name : p.crossed ? r.arena.name : null, hour: p.state === "road" || (p.state === "climb" && p.down) ? r.road.hour : null,
    down: !!p.down, foe: g ? { x: g.x, y: g.y } : null, rested: p.rested };
}
