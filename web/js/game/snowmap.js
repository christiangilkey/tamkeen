// The snow lying on the game's outdoor places (theme.js: when; prototype "winter_theme"): a place's map as it is drawn
// under snow, and which sprites have a picture of the snow on them. Pure; theme-ui.js and habitat.js draw it. Apart from
// theme.js so that Settings and the top bar, which only ask what is on, don't load the maps.

import { PROPS, addProp } from "./battlemap.js";

const hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

/** What each ground becomes under snow. Paths, cobbles and sand stay swept clear, so the way round is as plain as ever. */
export const SNOWED = { grass: "snow", flowers: "snow", tall_grass: "snow", forest_floor: "snow" };
/** The still water that freezes over: the pond by the cottage (tiles, both ends counted), by its map's seed. The sea and
 * the trail's stream keep moving. */
export const FROZEN = { yard: { x0: 13, y0: 0, x1: 19, y1: 4 } };
const WET = new Set(["shallows", "deep_water"]);
// The frosted trees (game/art-src/adventure/frost_trees.py, shared with Adventure's High pass; battlemap.js PROPS once
// added here).
for (const [id, kind, w, h, foot] of [["frost_pine", "pine", 32, 64, 2], ["frost_spruce", "pine", 32, 80, 2], ["snow_ghost", "pine", 32, 48, 2],
  ["frost_sapling", "pine", 16, 32, 1], ["hoarfrost_tree", "tree", 48, 64, 2], ["frost_log", "log_fallen", 48, 32, 3]]) addProp(id, PROPS[kind].name, w, h, foot);
/** What each tree and small thing of the green places is drawn as under snow, on the same foot. What it `was` goes along, for
 * whoever has a snowy picture of that very tree. */
export const SNOWY = { tree_fruit: "snow_ghost", tree_round: "frost_pine", tree_poplar: "frost_spruce", tree: "hoarfrost_tree", tree_tall: "frost_spruce",
  tree_birch: "hoarfrost_tree", tree_willow: "hoarfrost_tree", pine: "frost_pine", pine_tall: "frost_spruce", log_mossy: "frost_log", log_fallen: "frost_log",
  bush_flower: "frost_sapling", boulder_mossy: "boulder" };
const GREEN_DECALS = new Set(["tuft", "flowers"]);
/** Which of the snow's middle tiles to draw for tile `fill` (battlemap.js fillIndex): two of them have a twig or a stone
 * in them, which over a whole village read as dirt, so their plain neighbours stand in. */
export const cleanSnow = (fill) => (fill === 1 || fill === 3 ? fill - 1 : fill);
const DRIFT_EVERY = 0.16; // (the share of the open snow's squares with a drift lying on them)

// Snow on the things that stand there: a picture `<sprite>_snow.png` beside the sprite, the same size, laid over it (a
// strip of frames: either as wide as the strip, or one frame's snow, laid on each). A building's roof is put together from
// 16 px pieces, so its snow is one picture for the whole roof (roofSnow). Only what is listed here is ever asked for: a
// piece still to be drawn isn't listed, and its sprite shows as it is. tests/js/theme.test.mjs checks the list against the
// files, both ways. Add a piece: put its file in place and its sprite here.
export const SNOW_ART = new Set([
  "battle/terrain/roof_thatch_6x3_snow.png", "battle/terrain/roof_shingle_6x3_snow.png", "battle/terrain/roof_slate_8x4_snow.png", "battle/terrain/roof_shingle_4x3_snow.png", // (the cottage, the tavern, the hall, the barn)
  "battle/terrain/roof_chimney.png",
  "battle/terrain/prop_stall.png", "battle/terrain/prop_stall_cloth.png", "battle/terrain/prop_stall_bread.png",
  "battle/terrain/prop_lamp_post.png", "battle/terrain/prop_vendor_cart_flowers.png", "battle/terrain/prop_well.png", "battle/terrain/prop_bush.png", "battle/terrain/prop_boulder.png",
  "battle/terrain/fence.png", "battle/terrain/roof_bell.png", "room/mailbox.png", "room/mailbox_flag.png",
  "cove/balcony_house.png", "cove/boathouse.png", "cove/cottage.png", "cove/hill_house.png", "cove/lighthouse.png", "cove/long_house.png", "cove/round_house.png", "cove/stilt_house.png", "cove/tall_house.png", "cove/tiny_hut.png",
]);
/** The snow picture of sprite `file` (game-art path), or null when there is none (a whole roof's snow has none of its own). */
export const snowOf = (file) => (SNOW_ART.has(file) && !file.endsWith("_snow.png") ? file.replace(/\.png$/, "_snow.png") : null);
/** The snow for a whole roof (a map's `roofs` entry), or null: battle/terrain/roof_<style>_<w>x<h>_snow.png, the roof's
 * picture (w * 16 + 6 by h * 16) with ROOF_SNOW.top rows more above it for the snow's height and ROOF_SNOW.under below its
 * eaves for the icicles over the wall. */
export const ROOF_SNOW = { top: 4, under: 8 };
export const roofSnow = (r) => { const f = `battle/terrain/roof_${r.style}_${r.w}x${r.h}_snow.png`; return SNOW_ART.has(f) ? f : null; };

// The snow creeps over a wide stretch of stones (the market square, the cove's, the ruins'): some of the squares along its
// edge are under it, a few further in, and small heaps lie between the stones. Kept clear: the stones of a doorstep or a
// lane (too narrow to be a square), every row a dirt path runs into, and those beside the path.
const CREEP = { edge: 0.5, inside: 0.12, heap: 0.3 };
/** Which squares of `tiles` (cobbles) the snow covers (`snow`) and which have a small heap (`heap`), by their number. */
export function creep(map, tiles) {
  const { cols, rows } = map, at = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows ? null : tiles[y * cols + x]);
  const stone = (x, y) => { const t = at(x, y); return t === "cobbles" || t === "fountain"; };
  const snow = new Set(), heap = new Set();
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = y * cols + x;
    if (tiles[i] !== "cobbles") continue;
    let wide = 0, byDirt = false, edge = false;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      if (stone(x + dx, y + dy)) wide++;
      if (Math.abs(dx) < 2 && Math.abs(dy) < 2) { const t = at(x + dx, y + dy); if (t === "dirt") byDirt = true; if (t === "snow" && !(dx && dy)) edge = true; }
    }
    if (wide < 9 || byDirt) continue;
    let l = x, r = x;
    while (stone(l - 1, y)) l--;
    while (stone(r + 1, y)) r++;
    if (at(l - 1, y) === "dirt" || at(r + 1, y) === "dirt") continue; // (the way through)
    const k = hash(x + 3, y + 90);
    if (!(map.propTiles && map.propTiles[i]) && k < (edge ? CREEP.edge : CREEP.inside)) snow.add(i);
    else if (hash(x + 11, y + 50) < CREEP.heap) heap.add(i);
  }
  return { snow, heap };
}

const snowed = new WeakMap(); // map -> it under snow
/** A place's map (yard.js yardMap) as it is drawn under snow: its grass is snow, its trees snowy, drifts here and there.
 * For drawing only: where the creature walks is worked out from the map itself, and nothing here changes that one. */
export function snowMap(map) {
  let out = snowed.get(map);
  if (out) return out;
  const ground = (id) => SNOWED[id] || id;
  const pond = FROZEN[map.seed];
  const tiles = map.tiles.map((id, i) => {
    const x = i % map.cols, y = Math.floor(i / map.cols);
    return pond && WET.has(id) && x >= pond.x0 && x <= pond.x1 && y >= pond.y0 && y <= pond.y1 ? "ice" : ground(id);
  });
  const drifts = [], over = creep(map, tiles);
  for (const i of over.snow) tiles[i] = "snow";
  for (const i of over.heap) drifts.push({ id: "snowdrift", v: Math.floor(hash(i, 7) * 4), x: (i % map.cols) * 16, y: Math.floor(i / map.cols) * 16 });
  for (let y = 0; y < map.rows; y++) for (let x = 0; x < map.cols; x++) {
    const i = y * map.cols + x;
    if (tiles[i] !== "snow" || (map.propTiles && map.propTiles[i]) || hash(x + 1, y + 40) >= DRIFT_EVERY) continue;
    drifts.push({ id: "snowdrift", v: Math.floor(hash(x, y + 7) * 4), x: x * 16, y: y * 16 });
  }
  const at = (d) => tiles[Math.floor((d.y + 8) / 16) * map.cols + Math.floor((d.x + 8) / 16)];
  out = {
    ...map, base: ground(map.base), tiles,
    under: map.under && map.under.map((u, i) => (over.snow.has(i) ? null : u && u.map(ground))),
    props: map.props.map((p) => (SNOWY[p.id] ? { ...p, id: SNOWY[p.id], was: p.id } : p)),
    decals: [...map.decals.filter((d) => at(d) !== "snow" && !GREEN_DECALS.has(d.id)), ...drifts], // (what grew in the grass is under the snow)
  };
  snowed.set(map, out);
  return out;
}
