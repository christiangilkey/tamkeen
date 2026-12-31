// Adventure's floors above floors (prototype adv_floors; the owner, 2026-12-23: "I want real verticality, cliffs and
// hills in some, In other maps entirely new floors"): the rules, with no drawing and nothing of the engine's in them.
//
// ONE SHEET. An area with floors is still one tile map. Floor 1 is the area's map as it always was. Under it lies a
// band of solid wall, and under that floor 2, a smaller map made by the same map maker. The band is wider than the
// farthest a foe gives up a chase (advbattle.js LEASH), so everything in the game that works by distance or by finding a
// path keeps the floors apart with no rule of its own: nobody walks between them, a foe below never notices the
// creature above, no attack is long enough to cross, a shot stops at the wall, and a spot "someone can walk to" is always
// on the walker's own floor. tests/js/advfloors.test.mjs proves that before anything else is built on it.
//
// The floors share their left-to-right positions, and floor 2 lies under floor 1's rows `off` to `off + rows`: so
// "directly below" a point of floor 1 is a point of floor 2 (below()).
//
// UP INSTEAD OF DOWN (`up: true`, the Archive). The sheet is the same: the area's own map first, its second floor lower
// on the sheet. Only the meaning turns round: the second floor lies OVER the first, its stairs climb, and its drops start
// on it and land on floor 1. A link's `up` is always its end on floor 1 (the sheet's top) and `down` its end on floor 2.
//
// LINKS join the floors, in pairs of spots: STAIRS go both ways (stand on them a moment), a DROP goes down only (a
// shaft in the floor: jump into it and land right below). `from`: the floor a drop starts on (0 unless said). The
// engine moves the creature; this file only says where. (Tried and left out, 2026-12-24: wide openings in the gallery,
// with the hall seen through them. On a phone they read as a dark patch of floor, a round hole as a hole.)
//
//   FLOOR_AREAS: which areas have floors, and what each holds (the ONE place the choice is made)
//   layLower(kind, size) -> a second floor laid out by hand (LAYOUTS: lake, hall, gallery), for the area to dress
//   stack(upper, lower, plan) -> the one sheet      floorAt(map, y) -> 0 | 1 | -1 (in the band)
//   below(map, p) / above(map, p)                   onStairs(links, floor, p) -> {link, to}     dropAt(links, p) -> link
//   holeTiles(link, T) -> the tiles of a drop's hole

/** The areas with a second floor. Echo mines was the first; the other three came on 2026-12-24 (Chris: "In other maps
 * entirely new floors").
 *   rows: the second floor's height in tiles   off: which row of floor 1 its top row lies under (or over)
 *   stairs, drops: how many of each            foes: foes standing on floor 2 when the area opens
 *   move: what is carried there from the area's own finds: so many of its plain satchels, and these chests if rolled
 *   name, there, back: the floor's name, and what is said on coming to it and on coming back (English, for t())
 *   up: the second floor lies over the first   art: what its pictures' names begin with (LINK_ART)
 *   layout: how it is laid out (LAYOUTS); without one it is a second map of the area's own theme
 *   letters: loose letters round the layout's middle place, for whoever comes that far
 *   hazard: "first": the area's hazard is on floor 1 only (no ink rolls upstairs, no gates in the open hall) */
export const FLOOR_AREAS = {
  mines: { rows: 30, off: 10, stairs: 2, drops: 2, foes: 4, move: { satchels: 2, chests: ["big", "shrine"] }, own: ["cave_floor", "cave_floor_low"], name: "The lower gallery" },
  // a cavern that is one glowing lake, an island in it: the only bright place in the dark grotto
  grotto: { rows: 30, off: 10, stairs: 2, drops: 2, foes: 3, move: { satchels: 2, chests: ["vault", "shrine"] }, layout: "lake", own: ["cave_floor", "cave_floor_low"], letters: 18,
    name: "The lake below", there: "Down to the lake below.", back: "Back up." },
  // under the cells and corridors, one long hall under water: dry walkways, or wading straight across
  dungeon: { rows: 30, off: 10, stairs: 2, drops: 2, foes: 3, move: { satchels: 2, chests: ["vault", "big"] }, layout: "hall", own: ["stone_floor", "dungeon_lower_floor"], letters: 18, hazard: "first", art: "dungeon_",
    name: "The drowned hall", there: "Down to the drowned hall.", back: "Back up." },
  // over the stacks, one wide quiet reading floor between low shelves: the ink never reaches it, and one can drop into the hall
  archive: { rows: 30, off: 10, stairs: 2, drops: 3, foes: 2, move: { satchels: 2, chests: ["shrine", "cart"] }, layout: "gallery", letters: 18, hazard: "first", art: "archive_", up: true,
    name: "The reading gallery", there: "Up to the reading gallery.", back: "Back down." },
};
/** Said after the line above while the Waystone sleeps, so nobody searches the wrong floor for it (English, for t()). */
export const WAY_LINE = { above: "The Waystone is on the floor above.", below: "The Waystone is on the floor below." };
/** The links' pictures (game-art/adventure/things/<art><name>.png, frames side by side): each one's frame in px, and how
 * long a frame stands (ms). Until a picture is in, adventure-draw.js draws its own plain shape. */
export const LINK_ART = {
  stairs_down: { w: 32, h: 24 }, stairs_up: { w: 32, h: 24 }, stairs_shut: { w: 32, h: 24, ms: 150 },
  hole: { w: 48, h: 48, ms: 180 }, hole_shut: { w: 48, h: 48, ms: 150 }, hole_light: { w: 52, h: 36, ms: 220 },
};
/** The picture's file, for `want`. */
export const linkArt = (name, art = "") => `adventure/things/${art || ""}${name}.png`;
/** Which picture a link shows to someone on floor `at`. `up`: floor 2 is over floor 1. */
export function linkLook(l, at, up = false) {
  if (l.kind === "stairs") return (at === 0) === !up ? "stairs_down" : "stairs_up";
  return at === (l.from || 0) ? "hole" : "hole_light";
}
/** Rows of solid wall between two floors: 28 tiles = 448 px, more than LEASH (430 px), AGGRO (170) and any foe's reach. */
export const BAND = 28;
/** Whether a spot lies so near its floor's top edge that, on a phone, the line said along the window's top on arriving
 * would cover the creature there (the window stops at the edge, so the creature stands high in it). */
export const nearTop = (map, floor, y) => !!(map && map.floors && map.floors[floor]) && y < (map.floors[floor].y0 + 9) * 16;
/** The band's ground: nobody crosses it, no shot passes it. */
export const WALL = "dungeon_wall";
/** A drop's hole in the floor: a ground nobody stands on that a jump and a shot pass over (the map's own fence ground,
 * as the cliffs use: no new map rule). Its side in tiles. */
export const HOLE = "fence";
export const HOLE_TILES = 3;
/** Seconds stood on a stairway before it takes the creature; the screen's fade after a change of floor; how near a
 * stairway's middle counts as on it (px), and how far off before the stairs it arrived by work again. */
export const STAIR_S = 0.4, FADE_S = 0.35, STAIR_R = 11, STAIR_OFF = 26;
/** Foes that were chasing within this of the stairs come after the creature, the first this many seconds later. */
export const FOLLOW_R = 200, FOLLOW_S = 1;

/** The one sheet: `upper` with a band of wall and then `lower` under it (same width). Every per-tile list of the upper
 * map grows; the lower map's props, decals and area props come along, moved down. `map.floors` says where each floor is
 * ({y0, rows} in tiles; `off` on the lower one). Returns null when the two don't fit one sheet. */
export function stack(upper, lower, plan, { band = BAND, wall = WALL, T = 16 } = {}) {
  if (!upper || !lower || upper.cols !== lower.cols || !Array.isArray(upper.tiles) || !Array.isArray(lower.tiles)) return null;
  const cols = upper.cols, n1 = cols * upper.rows, n2 = cols * lower.rows, y0 = upper.rows + band;
  const out = { ...upper };
  for (const key of Object.keys(upper)) { // (every list with one entry a tile grows: tiles, what stands on them, what lies under)
    const list = upper[key];
    if (!Array.isArray(list) || list.length !== n1 || key === "props" || key === "decals") continue;
    const ground = key === "tiles" || key === "advTiles";
    const low = Array.isArray(lower[key]) && lower[key].length === n2 ? lower[key] : ground ? lower.tiles : new Array(n2).fill(null);
    out[key] = [...list, ...new Array(cols * band).fill(ground ? wall : null), ...low];
  }
  if (lower.base && lower.base !== upper.base) out.lowBase = { y0: y0 - 4, id: lower.base }; // (what lies under everything down there, battlemap.js: from a little up in the wall, so no edge of it shows)
  if (Array.isArray(lower.ornaments) && lower.ornaments.length) out.ornaments = [...(upper.ornaments || []), ...lower.ornaments.map((o) => ({ ...o, y: o.y + y0 * T }))]; // (torches on a laid-out floor's walls; px positions)
  const down = (p) => ({ ...p, y: p.y + y0 }); // (tile positions)
  out.props = [...(upper.props || []), ...(lower.props || []).map(down)];
  if (Array.isArray(upper.advProps)) out.advProps = [...upper.advProps, ...(lower.advProps || []).map(down)];
  out.decals = [...(upper.decals || []), ...(lower.decals || []).map((d) => ({ ...d, y: d.y + y0 * T }))]; // (px positions)
  out.rows = y0 + lower.rows;
  out.height = out.rows * T;
  out.floors = [{ y0: 0, rows: upper.rows }, { y0, rows: lower.rows, off: Math.max(0, Math.min(upper.rows - lower.rows, plan && plan.off != null ? plan.off : 0)) }];
  return out;
}

/** Which floor the world's height `y` (px) is on: 0, 1, or -1 in the wall between. A map without floors: 0. */
export function floorAt(map, y, T = 16) {
  const F = map && map.floors;
  if (!F) return 0;
  for (let i = 0; i < F.length; i++) if (y >= F[i].y0 * T && y < (F[i].y0 + F[i].rows) * T) return i;
  return -1;
}
/** The point of floor 2 directly below a point of floor 1 (null when floor 2 doesn't reach under it), and back. */
export function below(map, p, T = 16) {
  const F = map && map.floors;
  if (!F || F.length < 2) return null;
  const y = p.y - F[1].off * T;
  return y >= 0 && y < F[1].rows * T ? { x: p.x, y: y + F[1].y0 * T } : null;
}
export function above(map, p, T = 16) {
  const F = map && map.floors;
  if (!F || F.length < 2) return null;
  const y = p.y - F[1].y0 * T;
  return y >= 0 && y < F[1].rows * T ? { x: p.x, y: y + F[1].off * T } : null;
}

/** The stairway under a creature standing at `p` on floor `floor`: {link, to: its other end}, else null. */
export function onStairs(links, floor, p, r = STAIR_R) {
  for (const l of links || []) {
    if (l.kind !== "stairs" || l.walk) continue; // (`walk`: walked step by step, advstairs.js)
    const here = floor === 0 ? l.up : l.down, to = floor === 0 ? l.down : l.up;
    if (Math.hypot(p.x - here.x, p.y - here.y) <= r) return { link: l, to, here };
  }
  return null;
}
// ----- an opening one walks through (a link with a `look`: a cave's mouth, a temple's door) -----
// (Chris, 2026-12-30: "There's no way to leave this cave right now." The spot that took one out lay a step before the light, and
// whoever walked onto the light or was held down against the wall stood below it, outside its 11 px.)
/** How far below the spot one comes in at (`down`) the way out begins, and how far to its sides; how near one is told of it. */
export const OUT_AT = 4, OUT_WIDE = 24, OUT_SAY = 64;
/** The way out of an inside `p` stands in: the whole opening, from just under the spot one comes in at down to the wall. */
export function outAt(links, floor, p) {
  if (floor < 1) return null;
  const l = (links || []).find((q) => q.look && q.kind === "stairs" && !q.walk && Math.abs(p.x - q.down.x) <= OUT_WIDE && p.y - q.down.y >= OUT_AT && p.y - q.down.y <= 40);
  return l ? { link: l, to: l.up, here: l.down } : null;
}
/** Where a tap at `to` on an opening's light, or on the wall under or beside it, walks: into the opening; else null. `at`: where one stands. */
export function tappedOut(links, floor, at, to) {
  if (floor < 1) return null;
  const l = (links || []).find((q) => q.look && q.kind === "stairs" && !q.walk && Math.abs(to.x - q.down.x) <= 40 && to.y - q.down.y >= OUT_AT && Math.hypot(at.x - q.down.x, at.y - q.down.y) <= 400);
  return l ? { x: l.down.x, y: l.down.y + 14 } : null;
}
/** The way out nearest to `p`, as {link, d}; null outdoors and in an area without one. */
export function outNear(links, floor, p) {
  let best = null;
  if (floor > 0) for (const l of links || []) if (l.look && l.kind === "stairs" && !l.walk) { const d = Math.hypot(p.x - l.down.x, p.y - l.down.y); if (!best || d < best.d) best = { link: l, d }; }
  return best;
}
/** The drop whose hole the point `p` on floor `floor` is over, else null. */
export function dropAt(links, p, T = 16, floor = 0) {
  const half = (HOLE_TILES * T) / 2;
  for (const l of links || []) {
    if (l.kind !== "drop" || (l.from || 0) !== floor) continue;
    const at = l.from ? l.down : l.up;
    if (Math.abs(p.x - at.x) <= half && Math.abs(p.y - at.y) <= half) return l;
  }
  return null;
}
/** The tiles of a drop's hole round its middle tile (tx, ty): [[tx, ty], ...]. */
export function holeTiles(tx, ty) {
  const out = [], k = (HOLE_TILES - 1) / 2;
  for (let dy = -k; dy <= k; dy++) for (let dx = -k; dx <= k; dx++) out.push([tx + dx, ty + dy]);
  return out;
}
/** The 16 tiles round a drop's hole, in order round it: [[tx, ty], ...]. */
export function ringTiles(tx, ty) {
  const out = [], k = (HOLE_TILES + 1) / 2;
  for (let d = -k; d < k; d++) out.push([tx + d, ty - k]);
  for (let d = -k; d < k; d++) out.push([tx + k, ty + d]);
  for (let d = k; d > -k; d--) out.push([tx + d, ty + k]);
  for (let d = k; d > -k; d--) out.push([tx - k, ty + d]);
  return out;
}
/** Floor 1 alone, as a map of its own: what a hazard kept to it is made from (its tiles have the same numbers). */
export function firstFloor(map) {
  const F = map && map.floors;
  if (!F) return map;
  const n = map.cols * F[0].rows, out = { ...map, rows: F[0].rows };
  for (const key of ["tiles", "advTiles", "propTiles", "under"]) if (Array.isArray(map[key])) out[key] = map[key].slice(0, n);
  return out;
}

// ---------- second floors laid out by hand ----------
// Each has its own shape, unlike its area's first floor: that is half the reason to go there. A layout uses only the
// theme's own old grounds and props; the area's dressMap then puts the area's grounds, props and decals over it, as it
// does upstairs. It says where the best find lies (`heart`), where others lie well (`nooks`), which grounds to lay after
// the dressing (`over`: tile number -> an area ground), and what shines in the dark (`lights`: tiles, r in px).
const clampN = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
function paper(cols, rows, base, rand) {
  const p = { cols, rows, tiles: new Array(cols * rows).fill(base), propTiles: new Array(cols * rows).fill(null), props: [], ornaments: [], over: new Map(), nooks: [], lights: [], heart: null };
  p.has = (x, y) => x >= 0 && y >= 0 && x < cols && y < rows;
  p.at = (x, y) => (p.has(x, y) ? p.tiles[y * cols + x] : null);
  p.set = (x, y, g) => { if (p.has(x, y)) p.tiles[y * cols + x] = g; };
  p.fill = (x0, y0, w, h, g) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) p.set(x, y, g); };
  p.put = (id, x, y) => { // (a prop one tile wide)
    if (!p.has(x, y) || p.propTiles[y * cols + x]) return false;
    p.propTiles[y * cols + x] = id;
    p.props.push({ id, x, y, w: 1, flip: rand() < 0.5 });
    return true;
  };
  p.int = (a, b) => a + Math.floor(rand() * (b - a + 1));
  return p;
}
export const LAYOUTS = {
  /** The grotto's lake: one open cavern, a deep lake in its middle with glowing moss all round it, and an island one
   * reaches by two narrow ways of stone. */
  lake(cols, rows, rand) {
    const p = paper(cols, rows, "cave_floor", rand);
    const cx = Math.round(cols / 2) + p.int(-5, 5), cy = Math.floor(rows / 2), rx = cols * (0.25 + 0.03 * rand()), ry = rows * (0.28 + 0.03 * rand());
    const a1 = rand() * 6.28, a2 = rand() * 6.28;
    const shore = (x, y) => { const dx = (x - cx) / rx, dy = (y - cy) / ry, th = Math.atan2(dy, dx); return Math.hypot(dx, dy) / (1 + 0.09 * Math.sin(3 * th + a1) + 0.06 * Math.sin(5 * th + a2)); }; // (1: the water's edge)
    const isle = (x, y) => Math.hypot((x - cx) / 5.6, (y - cy) / 3.4);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const d = shore(x, y), i = isle(x, y);
      if (i <= 1) continue;
      if (d < 0.88 && i > 1.35) p.set(x, y, "deep_water"); else if (d < 1) p.set(x, y, "shallows");
      else if (d < 1.2 + 0.12 * rand()) p.over.set(y * cols + x, "glow_moss");
    }
    const ways = ["w", "e", "n", "s"]; // (two of the four, never the same twice)
    for (let k = 0; k < 2; k++) {
      const way = ways.splice(Math.floor(rand() * ways.length), 1)[0], dx = way === "w" ? -1 : way === "e" ? 1 : 0, dy = way === "n" ? -1 : way === "s" ? 1 : 0;
      for (let s = 0, x = cx, y = cy; p.has(x, y) && (s < 3 || shore(x, y) < 1.02); s++, x += dx, y += dy) for (let o = -1; o <= 1; o++) {
        const xx = x + (dy ? o : 0), yy = y + (dx ? o : 0);
        if (isle(xx, yy) > 1) p.set(xx, yy, "cave_floor");
      }
    }
    for (let k = 0; k < 6; k++) { // crystals on the shore
      const x0 = p.int(3, cols - 4), y0 = p.int(2, rows - 3), r = 1.6 + rand() * 1.4;
      for (let y = Math.floor(y0 - r); y <= y0 + r; y++) for (let x = Math.floor(x0 - r); x <= x0 + r; x++) if (p.at(x, y) === "cave_floor" && shore(x, y) > 1.25 && Math.hypot(x - x0, y - y0) <= r) { p.set(x, y, "crystals"); p.over.delete(y * cols + x); }
      if (shore(x0, y0) > 1.4 && p.at(x0, y0) === "crystals") p.put("crystal", x0, y0);
    }
    for (let x = 0; x < cols; x++) for (const y of [0, rows - 1]) if (rand() < 0.5) p.put(rand() < 0.75 ? "stalagmite" : "boulder", x, y); // (the cavern's rough edge)
    for (let y = 1; y < rows - 1; y++) for (const x of [0, cols - 1]) if (rand() < 0.5) p.put(rand() < 0.75 ? "stalagmite" : "boulder", x, y);
    for (let k = 0; k < 16; k++) { // (the moss shines: its light lies all round the water, and the island has its own, so the lake is seen from far off)
      const th = (k / 16) * Math.PI * 2, wob = 1 + 0.09 * Math.sin(3 * th + a1) + 0.06 * Math.sin(5 * th + a2);
      p.lights.push({ x: cx + Math.cos(th) * rx * wob * 1.02, y: cy + Math.sin(th) * ry * wob * 1.02, r: 62 });
    }
    p.lights.push({ x: cx, y: cy, r: 92 });
    p.heart = { x: cx, y: cy };
    p.nooks = [[7, 5], [cols - 8, 5], [7, rows - 6], [cols - 8, rows - 6]].map(([x, y]) => ({ x: x + p.int(-3, 3), y: y + p.int(-1, 1) }));
    return p;
  },
  /** The dungeon's hall: one long hall under shallow water, thick piers down both sides, a dry road along its middle,
   * a few sunken pits, and small rooms off it, some with a dry way to the door and some to be waded to. */
  hall(cols, rows, rand) {
    const p = paper(cols, rows, "dungeon_wall", rand);
    const top = 6, foot = rows - 7, mid = Math.floor(rows / 2) - 2, n = Math.floor((cols - 3) / 9); // (the hall's first and last rows; the road's first; the rooms on each side)
    p.fill(2, top, cols - 4, foot - top + 1, "shallows");
    p.fill(2, mid, cols - 4, 4, "stone_floor");
    for (const north of [true, false]) {
      const order = Array.from({ length: n }, (_, k) => k);
      for (let i = n - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      const open = new Set(order.slice(0, 3 + p.int(0, 2)));
      for (let k = 0; k < n; k++) {
        const x0 = 2 + 9 * k, cy = north ? 8 : foot - 3; // (a room's left side; its half of the hall's middle rows)
        if (k > 0) p.fill(x0 - 2, north ? 9 : foot - 4, 2, 2, "dungeon_wall"); // a pier
        if (open.has(k)) {
          p.fill(x0, north ? 1 : foot + 2, 7, 4, "stone_floor");
          p.fill(x0 + 2, north ? top - 1 : foot + 1, 3, 1, "stone_floor");
          p.nooks.push({ x: x0 + 3, y: north ? 2 : foot + 4 });
          if (rand() < 0.55) p.fill(x0 + 2, north ? top : mid + 4, 3, north ? mid - top : foot - mid - 3, "stone_floor"); // a dry way to its door
          for (const tx of [x0 + 1, x0 + 5]) if (north) p.ornaments.push({ id: "torch", v: 0, x: tx * 16, y: (top - 1) * 16 });
        } else if (rand() < 0.55) { // where the floor has given way: deep water, waded round
          for (let y = cy - 1; y <= cy + 2; y++) for (let x = x0 + 1; x <= x0 + 5; x++) if (Math.hypot((x - x0 - 3) / 2.4, (y - cy - 0.5) / 1.6) <= 1 && p.at(x, y) === "shallows") p.set(x, y, "deep_water");
        }
      }
    }
    const west = rand() < 0.5, x0 = west ? 2 : cols - 10; // the dry end of the hall, two braziers on it
    p.fill(x0, mid - 2, 8, 8, "stone_floor");
    for (const y of [mid - 2, mid + 5]) p.put("brazier", west ? x0 + 1 : x0 + 6, y);
    p.heart = { x: west ? x0 + 3 : x0 + 4, y: mid + 1 };
    return p;
  },
  /** The Archive's gallery: one wide reading floor with short shelves standing out into it like the sides of bays, and
   * low rows of shelves to walk among at both ends. */
  gallery(cols, rows, rand) {
    const p = paper(cols, rows, "stone_floor", rand);
    p.fill(0, 0, cols, 2, "dungeon_wall"); p.fill(0, rows - 1, cols, 1, "dungeon_wall"); p.fill(0, 0, 1, rows, "dungeon_wall"); p.fill(cols - 1, 0, 1, rows, "dungeon_wall");
    for (const left of [true, false]) for (let y = 6; y < rows - 4; y += 4) { // the rows of shelves at the ends, three rows of floor between
      const x0 = left ? 3 : cols - 18, gap = p.int(4, 8);
      for (let x = 0; x < 15; x++) if (x < gap || x > gap + 2) p.set(x0 + x, y, "dungeon_wall");
      p.nooks.push({ x: x0 + p.int(2, 12), y: y + 2 });
    }
    const x0 = 22, bay = 8, n = Math.floor((cols - 2 * x0) / bay);
    for (const north of [true, false]) for (let k = 0; k <= n; k++) { // the bays along both long walls, open to the middle
      const x = x0 + k * bay, deep = p.int(3, 5);
      p.fill(x, north ? 4 : rows - 3 - deep, 1, deep, "dungeon_wall"); // (a way along the wall stays behind each)
      if (k < n) p.nooks.push({ x: x + 4, y: north ? 4 : rows - 4 });
    }
    p.heart = { x: Math.floor(cols / 2), y: Math.floor(rows / 2) };
    return p;
  },
};
/** A second floor laid out as `kind`, in the shape battlemap.js makes a map in (so an area can dress it and stack() can
 * lay it on the sheet), with `lay`: {heart, nooks, lights, over}. The ground round its heart is kept clear when dressed. */
export function layLower(kind, { cols, rows, seed = 0, rand = Math.random, theme = null, base = null, T = 16 } = {}) {
  if (!LAYOUTS[kind]) return null;
  const p = LAYOUTS[kind](cols, rows, rand), px = (q) => ({ x: clampN(q.x, 1, cols - 2) * T + T / 2, y: clampN(q.y, 1, rows - 2) * T + T / 2 });
  return { seed, seedNum: seed >>> 0, theme, base, cols, rows, width: cols * T, height: rows * T, tiles: p.tiles, propTiles: p.propTiles, under: new Array(cols * rows).fill(null),
    props: p.props.sort((a, b) => a.y - b.y || a.x - b.x), decals: [], roofs: [], ornaments: p.ornaments, hazards: [], secrets: [], starts: { me: px(p.heart), foe: px(p.heart) },
    lay: { heart: px(p.heart), nooks: p.nooks.map(px), lights: p.lights.map((q) => ({ x: q.x * T + T / 2, y: q.y * T + T / 2, r: q.r })), over: p.over } };
}
/** After the area has dressed a laid-out floor: its landmark and its secrets' own things go (there is one of each, on
 * floor 1), and the grounds the layout wants on top are laid (`show(id)`: the tile that ground is drawn as today).
 * `own` [from, to]: the area's plain floor becomes this floor's own, the ground under everything there too. */
export function finishLower(lower, show = (id) => id, own = null) {
  if (!lower) return lower;
  if (own && lower.advTiles) {
    const [from, to] = own, tile = show(to);
    for (let i = 0; i < lower.advTiles.length; i++) if (lower.advTiles[i] === from) { lower.advTiles[i] = to; lower.tiles[i] = tile; }
    lower.base = tile;
    if (Array.isArray(lower.under) && lower.tiles.includes("flooded_floor")) lower.tiles.forEach((g, i) => { if (g === "deep_water") lower.under[i] = ["flooded_floor"]; }); // (a pit in this water, not in a lake's)
  }
  if (!lower.lay) return lower;
  const gone = (q) => !!q.landmark || q.taken !== undefined;
  for (const q of lower.props) if (gone(q)) for (let k = 0; k < (q.w || 1); k++) lower.propTiles[q.y * lower.cols + q.x + k] = null;
  lower.props = lower.props.filter((q) => !gone(q));
  if (lower.advProps) lower.advProps = lower.advProps.filter((q) => !gone(q));
  for (const [i, g] of lower.lay.over) if (/^(cave_floor|cave_floor_low|shadow|glow_moss|stone_floor)$/.test((lower.advTiles || lower.tiles)[i])) { if (lower.advTiles) lower.advTiles[i] = g; lower.tiles[i] = show(g); }
  return lower;
}
