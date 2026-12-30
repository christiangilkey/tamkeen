// Choosing the next road (prototype road_fork; Chris, 2026-12-29: "it should just be like an animation of you on the wagon
// and like coming up to like a forking path, and you choose one or the other, and the paths can be like very different
// looking ... And it should stay in our game screen"). The fork's own piece of ground: a road from below that parts in two
// or three, each branch turning into the zone it leads to, tile by tile, the farther up the more. No page code.
import { AREA_PROPS, GROUND } from "./advareas.js";

/** The fork, in tiles: its size, where the roads part, and each road's way up ([x, y] points) for one to four roads; `wide`: half
 * a road, by how many there are. A small phone shows 15.7 tiles across and 14.8 down, from about 9 above `eye` to 6 below it. */
export const FORK = { cols: 26, rows: 30, part: [12.5, 11.2], wagon: [12.5, 14.3], wide: [0, 1.75, 1.05, 0.9, 0.75], stem: 1.5, eye: 9.9,
  ways: { 1: [[[12.5, 11.2], [12.5, 6], [12.5, -1]]],
    2: [[[12.5, 11.2], [10.3, 9.5], [8.7, 7.2], [7.8, 4.2], [7.6, -1]], [[12.5, 11.2], [14.7, 9.5], [16.3, 7.2], [17.2, 4.2], [17.4, -1]]],
    3: [[[12.5, 11.2], [9.4, 9.8], [7.2, 7.6], [6.6, 4], [6.5, -1]], [[12.5, 11.2], [12.5, -1]], [[12.5, 11.2], [15.6, 9.8], [17.8, 7.6], [18.4, 4], [18.5, -1]]],
    4: [[[12.5, 11.2], [8.6, 9.8], [6.7, 7.4], [6.3, 4], [6.2, -1]], [[12.5, 11.2], [11, 8.6], [10.5, 4], [10.4, -1]], [[12.5, 11.2], [14, 8.6], [14.5, 4], [14.6, -1]], [[12.5, 11.2], [16.4, 9.8], [18.3, 7.4], [18.7, 4], [18.8, -1]]] } };
/** What a zone gives its side, from the fork's plain grass on: `ground`: three steps of its ground, `road`: its road's, each a little
 * further up; `pools`: [rim, water, x out from the road, y, rx, ry]; `rows`: what stands along the road, near .. far, [id, side]
 * (1 outside, -1 in the wedge); `lone`: [id, x out, y]. */
export const SIDES = {
  fog: { ground: ["grass", "moss_grass", "shadow"], road: ["dirt", "dirt", "dirt"], rows: ["tree_twisted", "tree_dead", "tree_dead_tall", "tree_dead_broken", "tree_dead"], lone: [["boulder_mossy", 3.4, 10.4], ["stump_mossy", -3.2, 7.4]] },
  mistmere: { ground: ["grass", "marsh", "marsh"], road: ["dirt", "boardwalk", "boardwalk"], pools: [["black_shallows", "black_water", -2.6, 3.2, 2.3, 2.7], ["black_shallows", "black_water", 3.1, 4, 1.4, 2.6]], rows: ["tree_willow", "reeds", "standing_stone", "reeds", "standing_stone", "reeds"], lone: [["broken_arch", 3, 8.6], ["blue_caps", -2.8, 7], ["reeds", 2.6, 6], ["reeds", 3.4, 6], ["reeds", -2.6, 2.6]] },
  ember: { ground: ["grass", "ash", "cooled_crust"], road: ["dirt", "dirt", "red_earth_pale"], pools: [["cooled_crust", "lava", -2.7, 3.4, 1.35, 2]], rows: ["tree_charred", "charred_shrub", "crag", "tree_charred", "crag"], lone: [["charred_shrub", 3, 9.4], ["kiln", -3, 7]] },
  pass: { ground: ["grass", "snow", "snow"], road: ["dirt", "dirt", "bare_ground"], rows: ["pine", "frost_sapling_big", "frost_pine_big", "frost_spruce_big", "snow_ghost_big", "frost_pine_big"], lone: [["snow_rock_low", 3, 9.6], ["snow_cairn", -2.8, 7.2], ["snow_boulder", 2.8, 6.6]] },
  willow: { ground: ["grass", "grass", "flowers"], road: ["dirt", "dirt", "dirt"], pools: [["shallows", "deep_water", -2.7, 3.4, 1.35, 2]], rows: ["tree_round", "tree_willow", "bush_flower", "tree_willow", "tree_willow", "bush_flower"], lone: [["mushroom_giant", 3, 8.6], ["reeds", 3, 6.2]] },
  shore: { ground: ["grass", "sand", "wet_sand"], road: ["dirt", "dirt", "dirt"], pools: [["shallows", "deep_water", -2.7, 3.4, 1.35, 2]], rows: ["bush", "palm", "mooring_post", "palm", "net_pole", "palm"], lone: [["rowboat", 3.4, 8.8], ["lobster_pot", -2.8, 6.8]] },
  wells: { ground: ["grass", "red_earth_pale", "red_earth_pale"], road: ["dirt", "court_flags", "court_flags"], rows: ["sage_brush", "canyon_tree_small", "red_rock_low", "hoodoo", "canyon_tree", "hoodoo_big"], lone: [["wagon_wheel", 3, 9], ["old_bones", -3, 6.6]] },
  storm: { ground: ["grass", "heather", "peat"], road: ["dirt", "dirt", "dirt"], pools: [["tarn_shallows", "deep_water", -2.7, 3.4, 1.35, 2]], rows: ["bush", "bent_pine", "cairn", "bent_pine", "watchtower_ruin", "bent_pine"], lone: [["cairn", 3, 8.8], ["boulder", -2.8, 6.8]] },
  grotto: { ground: ["grass", "cave_floor", "crystal_floor"], road: ["dirt", "dirt", "dirt"], pools: [["still_pool", "still_pool", -2.7, 3.4, 1.35, 2]], rows: ["boulder_mossy", "stalagmite", "crystal", "geode", "crystal_cluster", "crystal_pink"], lone: [["mushroom", 3, 9], ["crystal", -2.8, 6.8]] },
  dungeon: { ground: ["grass", "stone_floor", "stone_floor"], road: ["dirt", "dirt", "dirt"], pools: [["flooded_floor", "deep_water", -2.7, 3.4, 1.35, 2]], rows: ["tree_dead", "pillar", "drowned_candles", "pillar", "gargoyle_spout", "pillar"], lone: [["pillar_fallen", 3.2, 8.6], ["drowned_candles", -2.6, 6.6]] },
  fort: { ground: ["grass", "broken_flags", "broken_flags"], road: ["dirt", "dirt", "dirt"], rows: ["straw_target", "collector_banner", "barrel", "collector_banner", "weapon_rack", "collector_banner"], lone: [["jar_cart", 3.2, 8.8], ["crate", -2.6, 6.8]] },
  mines: { ground: ["grass", "cave_floor", "cave_floor"], road: ["dirt", "dirt", "rails"], rows: ["boulder", "timber_prop", "ore_heap", "hook_lantern", "timber_prop", "hook_lantern"], lone: [["mine_cart", 3.2, 8.8], ["ore_heap", -3, 6.8]] },
  archive: { ground: ["grass", "ink_boards", "ink_boards"], road: ["dirt", "parchment_floor", "parchment_floor"], pools: [["ink_pool", "ink_pool", -2.7, 3.4, 1.35, 2]], rows: ["tree_dead", "book_stack", "word_jar", "tall_clock", "book_stack", "word_jar"], lone: [["giant_quill", 3, 8.8], ["book_stack", -2.6, 6.8]] },
  market: { ground: ["grass", "grass", "flowers"], road: ["dirt", "packed_earth", "packed_earth"], rows: ["bush_flower", "lamp_post", "stall_cloth", "lamp_post", "stall_bread", "lamp_post"], lone: [["barrel", 3, 9], ["crate", -2.6, 6.8]] },
  steps: { ground: ["grass", "snow", "snow"], road: ["dirt", "worn_steps", "worn_steps"], rows: ["pine", "milestone", "frost_sapling_big", "milestone", "frost_pine_big", "milestone"], lone: [["broken_railing", 3, 8.8], ["snow_boulder", -2.8, 6.8]] },
  sealed: { ground: ["grass", "moss_grass", "shadow"], road: ["dirt", "dirt", "dirt"], rows: ["boulder_mossy", "pillar", "pillar", "pillar", "pillar", "pillar"], lone: [["pillar_fallen", 3, 9.2]] },
};
const roll = (x, y) => { let h = Math.imul(x * 374761393 + y * 668265263 + 11, 1274126177); h ^= h >>> 13; return ((Math.imul(h, 1103515245) >>> 8) & 1023) / 1023; };
const off = (x, y, way) => { let best = 99; for (let i = 1; i < way.length; i++) { const [ax, ay] = way[i - 1], [bx, by] = way[i], L = (bx - ax) ** 2 + (by - ay) ** 2, k = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L)); best = Math.min(best, Math.hypot(x - ax - k * (bx - ax), y - ay - k * (by - ay))); } return best; };
/** A way's middle at row `y`. */
export function wayAt(way, y) { for (let i = 1; i < way.length; i++) { const [ax, ay] = way[i - 1], [bx, by] = way[i]; if (y <= ay && y >= by) return ax + ((bx - ax) * (ay - y)) / (ay - by || 1); } return way[way.length - 1][0]; }

/** The fork laid on a map at tile (x0, y0). `sides`: SIDES' names from left to right. Gives {x0, y0, ways (px), wagon, part}. */
export function layFork(map, terrain, x0, y0, sides) {
  const { cols, rows } = FORK, W = map.cols, ways = FORK.ways[sides.length], wide = FORK.wide[sides.length], show = (g) => (terrain[g] || !GROUND[g] ? g : GROUND[g].stand);
  const set = (x, y, g) => { const i = (y0 + y) * W + x0 + x; map.tiles[i] = show(g); if (map.advTiles) map.advTiles[i] = g; if (Array.isArray(map.under)) map.under[i] = null; };
  const inside = (p, w = 1) => p.x + w > x0 - 3 && p.x < x0 + cols + 3 && p.y >= y0 - 3 && p.y < y0 + rows + 6;
  map.propTiles = map.propTiles.slice();
  for (const p of map.props) if (inside(p, p.w || 1)) for (let k = 0; k < (p.w || 1); k++) map.propTiles[p.y * W + p.x + k] = null;
  map.props = map.props.filter((p) => !inside(p, p.w || 1)); if (Array.isArray(map.advProps)) map.advProps = map.advProps.filter((p) => !inside(p, p.w || 1));
  const px = (d) => d.x >= x0 * 16 - 32 && d.x < (x0 + cols) * 16 + 32 && d.y >= y0 * 16 - 32 && d.y < (y0 + rows) * 16 + 32;
  for (const k of ["decals", "ornaments"]) if (Array.isArray(map[k])) map[k] = map[k].filter((d) => !px(d));
  sides = sides.map((s) => (SIDES[s] ? s : "willow"));
  const mid = FORK.part[0], outward = (i) => Math.sign(ways[i][ways[i].length - 1][0] - mid) || 1, step = (y, n) => { const k = (10.8 - y) / 9 + n * 0.8; return k < 0.14 ? 0 : k < 0.42 ? 1 : 2; }; // (plain at the wagon, the zone's own further up, its edges ragged)
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const X = x + 0.5, Y = y + 0.5; let side = 0; for (let i = 1; i < ways.length; i++) if (Math.abs(X - wayAt(ways[i], Math.min(Y, FORK.part[1]))) < Math.abs(X - wayAt(ways[side], Math.min(Y, FORK.part[1])))) side = i;
    const S = SIDES[sides[side]], n = (roll(x >> 1, y >> 1) * 0.6 + roll(x, y) * 0.4 - 0.5) * 0.34; let g = S.ground[step(Y, n)];
    for (const [k, name] of sides.entries()) for (const [rim, water, dx, cy, rx, ry] of (ways.length > 2 && k !== side ? null : SIDES[name].pools) || []) { const d = Math.hypot((X - wayAt(ways[k], cy) - outward(k) * dx) / rx, (Y - cy) / ry) + (roll(x, y) - 0.5) * 0.12; if (d < 0.86) g = water; else if (d < 1.2) g = rim; }
    const d = Math.min(...ways.map((w) => off(X, Y, w)), 99), low = Y > FORK.part[1] - 0.6 && Math.abs(X - mid) < FORK.stem;
    if (d < wide || low) g = Y > FORK.part[1] + 0.5 ? "dirt" : S.road[step(Y, n * 0.7)];
    set(x, y, g);
  }
  const add = [], put = (id, x, y) => {
    const own = AREA_PROPS[id], w = own ? own.foot : /willow|twisted|round|^pine$|dead_tall/.test(id) ? 2 : 1; x = Math.round(x - w / 2); y = Math.round(y);
    if (y > FORK.part[1] - 1 && Math.abs(x + w / 2 - mid) < FORK.stem + w / 2) return;
    if (x < 0 || x + w > cols || y < 0 || y >= rows || Math.min(...ways.map((v) => off(x + w / 2, y + 0.5, v))) < wide + w / 2 - 0.1 || add.some((p) => p.y === y0 + y && p.x < x0 + x + w && p.x + p.w > x0 + x)) return;
    if (Array.from({ length: w }, (_, k) => map.advTiles ? map.advTiles[(y0 + y) * W + x0 + x + k] : "").some((g) => /water|lava/.test(g))) return;
    add.push({ id, ...(own ? { adv: id } : {}), x: x0 + x, y: y0 + y, w, solid: true, flip: roll(x, y) < 0.5 });
    for (let k = 0; k < w; k++) map.propTiles[(y0 + y) * W + x0 + x + k] = own ? "boulder" : id;
  };
  sides.forEach((name, i) => {
    const S = SIDES[name], o = outward(i);
    for (const [id, dx, y] of S.lone) put(id, wayAt(ways[i], y) + o * dx, y);
    for (let y = 9.6, k = 0; y > 0; y -= 1.7, k++) { const id = S.rows[Math.min(S.rows.length - 1, k)]; for (const s of [1, -1]) put(id, wayAt(ways[i], y) + o * s * (wide + (s > 0 ? 0.8 : 1) + roll(k, i + s) * 0.6), y + (s < 0 ? 0.6 : 0)); if (k % 2) put(S.rows[(k + 2) % S.rows.length], wayAt(ways[i], y) + o * (wide + 3.6), y + 0.8); } // (rows of trees, each zone's own kind)
  });
  for (let y = 13, k = 0; y < rows - 1; y += 2.4, k++) for (const s of [1, -1]) if (roll(k, s + 5) < 0.86) put(["tree_round", "bush", "tree", "boulder_mossy", "bush_flower"][(k * 2 + (s > 0 ? 1 : 0)) % 5], mid + s * (FORK.stem + 1.7 + roll(k, s) * 2.6), y + (s < 0 ? 0.9 : 0)); // (along the stem, for the wagon to pass)
  map.props = [...map.props, ...add]; if (Array.isArray(map.advProps)) map.advProps = [...map.advProps, ...add];
  const P = ([x, y]) => ({ x: (x0 + x) * 16, y: (y0 + y) * 16 });
  return { x0, y0, sides, pools: sides.map((n) => (SIDES[n].pools || [])[0] || null), ways: ways.map((w) => w.map(P)), wagon: P(FORK.wagon), part: P(FORK.part), eye: P([12.5, FORK.eye]) };
}
