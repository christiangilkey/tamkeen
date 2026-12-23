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
// LINKS join the floors, in pairs of spots: STAIRS go both ways (stand on them a moment), a DROP goes down only (a
// shaft in the floor: jump into it and land right below). The engine moves the creature; this file only says where.
//
//   FLOOR_AREAS: which areas have floors, and what each holds (the ONE place the choice is made)
//   stack(upper, lower, plan) -> the one sheet      floorAt(map, y) -> 0 | 1 | -1 (in the band)
//   below(map, p) / above(map, p)                   onStairs(links, floor, p) -> {link, to}     dropAt(links, p) -> link
//   holeTiles(link, T) -> the tiles of a drop's hole

/** The areas with a second floor. Echo mines is the first (the session's pick and the main chat's; the owner has not
 * confirmed it: to move the floors to another area, move this row).
 *   rows: the lower floor's height in tiles    off: which row of floor 1 its top row lies under
 *   stairs, drops: how many of each            foes: foes standing on floor 2 when the area opens
 *   move: what is carried downstairs from the area's own finds: so many of its plain satchels, and these chests if rolled */
export const FLOOR_AREAS = {
  mines: { rows: 30, off: 10, stairs: 2, drops: 2, foes: 4, move: { satchels: 2, chests: ["big", "shrine"] }, name: "The lower gallery" },
};
/** Rows of solid wall between two floors: 28 tiles = 448 px, more than LEASH (430 px), AGGRO (170) and any foe's reach. */
export const BAND = 28;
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
    if (l.kind !== "stairs") continue;
    const here = floor === 0 ? l.up : l.down, to = floor === 0 ? l.down : l.up;
    if (Math.hypot(p.x - here.x, p.y - here.y) <= r) return { link: l, to, here };
  }
  return null;
}
/** The drop whose hole the point `p` is over (floor 1), else null. */
export function dropAt(links, p, T = 16) {
  const half = (HOLE_TILES * T) / 2;
  for (const l of links || []) if (l.kind === "drop" && Math.abs(p.x - l.up.x) <= half && Math.abs(p.y - l.up.y) <= half) return l;
  return null;
}
/** The tiles of a drop's hole round its middle tile (tx, ty): [[tx, ty], ...]. */
export function holeTiles(tx, ty) {
  const out = [], k = (HOLE_TILES - 1) / 2;
  for (let dy = -k; dy <= k; dy++) for (let dx = -k; dx <= k; dx++) out.push([tx + dx, ty + dy]);
  return out;
}
