// Choosing the next road (prototype road_fork; Chris, 2026-12-29: "it should just be like an animation of you on the wagon
// and like coming up to like a forking path, and you choose one or the other, and the paths can be like very different
// looking ... And it should stay in our game screen"). The fork's own piece of ground: a road from below that parts in two
// or three, each branch turning into the zone it leads to, tile by tile, the farther up the more. No page code.
import { AREA_PROPS, GROUND } from "./advareas.js";

/** The fork, in tiles: its size, where the roads part, and each road's way up ([x, y] points) for two and three roads. */
export const FORK = { cols: 26, rows: 22, part: [12.5, 12.6], wagon: [12.5, 14.6],
  ways: { 2: [[[12.5, 12.6], [9.8, 9.8], [8.2, 7], [7.4, 4], [7.4, 0]], [[12.5, 12.6], [15.2, 9.8], [16.8, 7], [17.6, 4], [17.6, 0]]],
    3: [[[12.5, 12.6], [9, 10.4], [7, 8], [6.4, 4], [6.4, 0]], [[12.5, 12.6], [12.5, 0]], [[12.5, 12.6], [16, 10.4], [18, 8], [18.6, 4], [18.6, 0]]] } };
/** What a zone gives its side: `ground` near and far, `path` its road, `pool` its water, `stands` its things: [id, x, y] in
 * tiles from the side's own middle line (x outwards) and the picture's top. */
export const SIDES = {
  fog: { near: "tall_grass", far: "shadow", path: "dirt", stands: [["tree_dead_tall", 2, 7], ["tree_dead", -3, 5], ["boulder_mossy", 4, 11], ["tree_dead_broken", 4, 9], ["tree_dead", 3, 13], ["stump_mossy", -2, 8]] },
  mistmere: { near: "tall_grass", far: "marsh", path: "dirt", pool: ["black_shallows", "black_water", 3.2, 6.6, 1.6, 1.8], stands: [["standing_stone", -3, 6], ["broken_arch", 2, 11], ["standing_stone", 2, 6], ["blue_caps", -3, 8], ["standing_stone", -3, 4]] },
};
const roll = (x, y) => { let h = Math.imul(x * 374761393 + y * 668265263 + 11, 1274126177); h ^= h >>> 13; return ((Math.imul(h, 1103515245) >>> 8) & 1023) / 1023; };
const off = (x, y, way) => { let best = 99; for (let i = 1; i < way.length; i++) { const [ax, ay] = way[i - 1], [bx, by] = way[i], L = (bx - ax) ** 2 + (by - ay) ** 2, k = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L)); best = Math.min(best, Math.hypot(x - ax - k * (bx - ax), y - ay - k * (by - ay))); } return best; };
/** A way's middle at row `y`. */
export function wayAt(way, y) { for (let i = 1; i < way.length; i++) { const [ax, ay] = way[i - 1], [bx, by] = way[i]; if (y <= ay && y >= by) return ax + ((bx - ax) * (ay - y)) / (ay - by || 1); } return way[way.length - 1][0]; }

/** The fork laid on a map at tile (x0, y0). `sides`: SIDES' names from left to right. Gives {x0, y0, ways (px), wagon, part}. */
export function layFork(map, terrain, x0, y0, sides) {
  const { cols, rows } = FORK, W = map.cols, ways = FORK.ways[sides.length], show = (g) => (terrain[g] || !GROUND[g] ? g : GROUND[g].stand);
  const set = (x, y, g) => { const i = (y0 + y) * W + x0 + x; map.tiles[i] = show(g); if (map.advTiles) map.advTiles[i] = g; if (Array.isArray(map.under)) map.under[i] = null; };
  const inside = (p, w = 1) => p.x + w > x0 - 3 && p.x < x0 + cols + 3 && p.y >= y0 - 3 && p.y < y0 + rows + 6;
  map.propTiles = map.propTiles.slice();
  for (const p of map.props) if (inside(p, p.w || 1)) for (let k = 0; k < (p.w || 1); k++) map.propTiles[p.y * W + p.x + k] = null;
  map.props = map.props.filter((p) => !inside(p, p.w || 1)); if (Array.isArray(map.advProps)) map.advProps = map.advProps.filter((p) => !inside(p, p.w || 1));
  const px = (d) => d.x >= x0 * 16 - 32 && d.x < (x0 + cols) * 16 + 32 && d.y >= y0 * 16 - 32 && d.y < (y0 + rows) * 16 + 32;
  for (const k of ["decals", "ornaments"]) if (Array.isArray(map[k])) map[k] = map[k].filter((d) => !px(d));
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    let side = 0; for (let i = 1; i < ways.length; i++) if (Math.abs(x + 0.5 - wayAt(ways[i], Math.min(y, 12.6))) < Math.abs(x + 0.5 - wayAt(ways[side], Math.min(y, 12.6)))) side = i;
    const S = SIDES[sides[side]], deep = (12.5 - y) / 8 + (Math.abs(x + 0.5 - 12.5) - 2) / 8, n = (roll(x >> 1, y >> 1) + roll(x, y)) / 2 - 0.5; // (how far into the zone, with a ragged edge)
    let g = deep + n * 0.3 > 0.42 ? S.far : deep + n * 1.2 > 0.42 ? S.near : "tall_grass";
    if (S.pool) { const [rim, water, cx, cy, rx, ry] = S.pool, d = Math.hypot((Math.abs(x + 0.5 - 12.5) - (Math.abs(wayAt(ways[side], cy) - 12.5) + cx)) / rx, (y + 0.5 - cy) / ry); if (d < 1) g = water; else if (d < 1.45) g = rim; }
    if (Math.min(...ways.map((w) => off(x + 0.5, y + 0.5, w))) < 1.35 || (y >= 12 && Math.abs(x + 0.5 - 12.5) < 1.2)) g = S.path;
    set(x, y, g);
  }
  const add = [];
  sides.forEach((name, i) => { for (const [id, dx, y] of SIDES[name].stands) {
    const out = ways[i][ways[i].length - 1][0] < 12.5 ? -1 : 1, x = Math.round(wayAt(ways[i], y) + out * dx), own = AREA_PROPS[id], w = own ? own.foot : /willow|twisted|round|log_mossy/.test(id) ? 2 : 1;
    if (x < 0 || x + w > cols) continue;
    add.push({ id, ...(own ? { adv: id } : {}), x: x0 + x, y: y0 + y, w, solid: true, flip: false });
    for (let k = 0; k < w; k++) map.propTiles[(y0 + y) * W + x0 + x + k] = own ? "boulder" : id;
  } });
  map.props = [...map.props, ...add]; if (Array.isArray(map.advProps)) map.advProps = [...map.advProps, ...add];
  const P = ([x, y]) => ({ x: (x0 + x) * 16, y: (y0 + y) * 16 });
  return { x0, y0, sides, ways: ways.map((w) => w.map(P)), wagon: P(FORK.wagon), part: P(FORK.part), eye: P([12.5, 11.7]) };
}
