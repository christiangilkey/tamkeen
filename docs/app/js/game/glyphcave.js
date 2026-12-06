// The Wellspring Trail and the Wellspring cave (prototype "glyph_cave"; glyph.js is the counting). Pure: no screen code
// (habitat.js draws them as it draws the yard, with the battle terrain's own tiles and props seen from above, and
// glyphcave-ui.js adds the hand-drawn pieces: game-art/cave/, from game/art-src/cave/).
//
// The owner, 2026-11-27: "the path should extend upward to a new screen for the overworld … I want a detailed overworld
// the player can explore." So:
//   - In the village a path turns north between the round tree and the pond (column 13), a glowing waystone at its
//     corner. Walking up it and off the top of the window leads to the trail.
//   - The trail is two windows wide (40 x 9 tiles), the window following the creature: pine woods in the west, a
//     meadow, a spring at the hill's foot whose stream runs south under a bridge, the ruins of a paved square with two
//     carved pillars, then the cave mouth in the hill at the east end. Four waystones line the path; the k-th lights
//     with the Glyph's k-th chapter (glyph.js waystonesLit). Walking down off the bottom where the path came in goes
//     back to the village.
//   - The cave is one window (20 x 9): its back wall of cut stone (hand-drawn tiles), the Wellspring Glyph on its dais
//     between two carved pillars, the dialects' mini glyphs in a stone circle round the dais, a pool, crystals and
//     stalagmites. The wall's twelve word tablets light as their words are known. The way out is at the bottom.

import { TILE } from "./battlemap.js";
import { HABITAT } from "./data.js";

const [W, H] = HABITAT.size;
const ROWS = H / TILE; // 9

// ---------- the village's path north (yard.js yardMap with `trail`) ----------
/** The path's column and rows (dirt), and the waystone at its corner (its foot tile; game-art/cave/waystone.png). */
export const NORTH_PATH = { x: 13, y0: 0, y1: 5 };
export const NORTH_WAYSTONE = { x: 12, y: 3 };
/** Where the creature goes to walk off the top (and comes back in). */
export const NORTH_TOP = { x: NORTH_PATH.x * TILE + 8, y: 12 };
/** Whether a tap in the village is for the path north: on its upper part, or on the waystone. */
export const onNorthPath = (x, y) => (x >= NORTH_PATH.x * TILE - 6 && x <= (NORTH_PATH.x + 1) * TILE + 6 && y < 3 * TILE + 8)
  || (x >= NORTH_WAYSTONE.x * TILE + 1 && x <= (NORTH_WAYSTONE.x + 1) * TILE - 1 && y >= (NORTH_WAYSTONE.y + 1) * TILE - 30 && y <= (NORTH_WAYSTONE.y + 1) * TILE + 2);

// ---------- the trail ----------
export const TRAIL_COLS = 40;
export const TRAIL_W = TRAIL_COLS * TILE;
// h the hill (high ground), F forest floor, g grass, f flowers, t tall grass, d dirt (the path), s shallows,
// w deep water (the stream), b bridge, c cobbles (the ruins' old paving)
const TRAIL = [
  "hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh",
  "hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh",
  "hhhFFFFFgghhhggggggggsssggggggghhhhhhhhh",
  "FFFFFFFFffffgggfffgggswsggcccccggghhhhhh",
  "FFFFFFFFffffgggggggggswsggcccgcggggddggg",
  "FFFFFFFFgggggggggggggswsgggccgggdddddggg",
  "FFFgdddddddddddddddddbbbdddddddddgggggtt",
  "FFFgdgggggggtttttggggswsggggggggtttttgtt",
  "FFFgdgggggggtttttggggswsggggggggtttttgtt",
];
const TRAIL_LETTERS = { h: "high", F: "forest_floor", g: "grass", f: "flowers", t: "tall_grass", d: "dirt", s: "shallows",
  w: "deep_water", b: "bridge", c: "cobbles" };
// What stands on it (battlemap.PROPS ids): x, y = the left tile of its foot and its row; w its foot's width.
const TRAIL_PROPS = [
  // trees and rocks along the hilltop
  { id: "pine", x: 7, y: 1, w: 2 }, { id: "pine_tall", x: 15, y: 1, w: 2 }, { id: "rock_big_cluster", x: 11, y: 1, w: 2 },
  // the west woods
  { id: "pine_tall", x: 1, y: 4, w: 2 }, { id: "pine", x: 5, y: 3, w: 2 }, { id: "pine", x: 0, y: 8, w: 2 }, { id: "log_mossy", x: 5, y: 8, w: 3 },
  { id: "stump_mossy", x: 7, y: 4 }, { id: "mushroom", x: 3, y: 5 }, { id: "bush", x: 2, y: 6 },
  // the meadow and the stream
  { id: "rock_big", x: 13, y: 3, w: 2 }, { id: "tree_willow", x: 18, y: 3, w: 3 }, { id: "boulder_mossy", x: 10, y: 7 }, { id: "stump_mossy", x: 19, y: 8 },
  { id: "bush_flower", x: 16, y: 4 },
  // the ruins and the way up to the cave
  { id: "tree_birch", x: 24, y: 3, w: 2 }, { id: "pine", x: 38, y: 4, w: 2 }, { id: "bush_flower", x: 30, y: 7 }, { id: "rock_big_cluster", x: 37, y: 7, w: 2 },
];
// Little things on the ground (battlemap.DECALS): v which picture of its strip, x, y its top left in px.
const TRAIL_DECALS = [
  { id: "leaves", v: 0, x: 40, y: 92 }, { id: "leaves", v: 2, x: 100, y: 52 }, { id: "mushrooms", v: 1, x: 18, y: 100 },
  { id: "pebbles", v: 0, x: 150, y: 84 }, { id: "tuft", v: 1, x: 200, y: 70 }, { id: "pebbles", v: 2, x: 300, y: 118 },
  { id: "flowers", v: 3, x: 236, y: 120 }, { id: "pebbles", v: 1, x: 452, y: 62 }, { id: "tuft", v: 2, x: 410, y: 120 },
  { id: "rubble", v: 0, x: 452, y: 76 }, { id: "rubble", v: 1, x: 468, y: 92 }, { id: "rubble", v: 2, x: 410, y: 66 },
  { id: "pebbles", v: 3, x: 590, y: 92 }, { id: "tuft", v: 0, x: 520, y: 104 },
];
/** The hand-drawn pieces on the trail, each by its foot tile (x, y; w its width in tiles): the four waystones in the
 * order the path passes them, the ruins' two carved pillars, the cave mouth. */
export const TRAIL_WAYSTONES = [{ x: 9, y: 5 }, { x: 17, y: 5 }, { x: 31, y: 5 }, { x: 37, y: 4 }];
export const TRAIL_PILLARS = [{ x: 26, y: 3 }, { x: 30, y: 3 }];
export const CAVE_MOUTH = { x: 34, y: 3, w: 4 };
/** The mossy rocks half sunk in the hilltop above the cave mouth (game-art/cave/hill_rocks.png, 32 x 24; hand-drawn
 * 2026-11-28 in place of the battle props' little boulder there, which the owner found out of place). */
export const HILL_ROCKS = { x: 33, y: 1, w: 2 };
/** The waterfall where the stream comes over the hill's ledge, and the stream flowing down its channel past the bridge
 * (prototype "trail_waterfall"; the owner, 2026-11-29: "This should be a moving waterfall"): hand-drawn strips of 8
 * frames (game-art/cave/waterfall.png and stream.png, from game/art-src/cave/plans/trail_waterfall.py), laid on the
 * ground over the water tiles; x, y their top left on the trail, ms a frame. Only pictures: the hill and the water stay
 * as unwalkable as before, so no walkable square changes. */
export const WATERFALL = { x: 335, y: 0, w: 48, h: 48, frames: 8, ms: 100 };
export const STREAM = { x: 337, y: 48, w: 44, h: 96, frames: 8, ms: 160 };
/** A piece's picture spot: the middle of its foot tiles and the bottom of its row (as habitat.js stands props). */
export const footSpot = (p) => ({ x: p.x * TILE + ((p.w || 1) * TILE) / 2, y: (p.y + 1) * TILE });

/** Where its feet may be on the trail; where it comes in from the village (the bottom of the path, column 4) and
 * walks to; where it stands at the cave mouth to go in. */
export const TRAIL_WALK = { x0: 8, x1: TRAIL_W - 8, y0: 2 * TILE + 4, y1: H - 4 };
export const TRAIL_IN = { x: 4 * TILE + 8, y: H - 5 };
export const TRAIL_UP = { x: 4 * TILE + 8, y: 6 * TILE + 6 };
export const MOUTH_SPOT = { x: footSpot(CAVE_MOUTH).x, y: 4 * TILE + 6 };
const MOUTH_RECT = [CAVE_MOUTH.x * TILE + 2, TILE, (CAVE_MOUTH.x + CAVE_MOUTH.w) * TILE - 2, 4 * TILE + 2];

/** The camera's left edge for the creature at x on the trail. */
export const trailCamera = (x) => Math.max(0, Math.min(TRAIL_W - W, x - W / 2));

const made = {};
function mapOf(key, rows, letters, base, props, decals, seedNum) {
  if (made[key]) return made[key];
  const cols = rows[0].length;
  const tiles = [];
  for (const row of rows) for (const ch of row) tiles.push(letters[ch] || base);
  const propTiles = tiles.map(() => null);
  const list = props.map((p) => ({ ...p, w: p.w || 1 }));
  for (const p of list) for (let k = 0; k < p.w; k++) propTiles[p.y * cols + p.x + k] = p.id;
  made[key] = {
    seed: key, seedNum, theme: "village", cols, rows: rows.length, width: cols * TILE, height: H, base,
    light: "day", tiles, propTiles, under: tiles.map(() => null), props: list.sort((a, b) => a.y - b.y || a.x - b.x),
    decals, ornaments: [], hazards: [], secrets: [], roofs: [],
  };
  return made[key];
}
/** The trail as a battle map (battlemap.drawCorners draws its ground, as yard.js yardMap). */
export const trailMap = () => mapOf("trail", TRAIL, TRAIL_LETTERS, "grass", TRAIL_PROPS, TRAIL_DECALS, 20261127);

const TRAIL_WALKABLE = new Set(["grass", "dirt", "flowers", "tall_grass", "forest_floor", "bridge", "cobbles"]); // (no water: only the bridge crosses the stream)
/** The grid squares (room.js cells over TRAIL_WALK) the creature can't walk on: the hill, the stream (shallows and deep), the
 * props' feet, the waystones', the pillars'. */
export function trailBlocked(cellKeyOf, extra = new Set()) {
  const out = new Set(extra);
  const m = trailMap();
  const pieces = new Set([...TRAIL_WAYSTONES, ...TRAIL_PILLARS].map((p) => p.y * m.cols + p.x));
  for (let y = TRAIL_WALK.y0; y <= TRAIL_WALK.y1; y += 2) {
    for (let x = TRAIL_WALK.x0; x <= TRAIL_WALK.x1; x += 2) {
      const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE), i = ty * m.cols + tx;
      if (!TRAIL_WALKABLE.has(m.tiles[i]) || m.propTiles[i] || pieces.has(i)) out.add(cellKeyOf({ x, y }));
    }
  }
  return out;
}
/** What a tap on the trail means: "down" (back to the village: the bottom of the path), "mouth" (into the cave),
 * "waystone" (one of the four: its chapter), or "ground". */
export function tapTrail(x, y) {
  if (x >= 3 * TILE && x <= 6 * TILE && y >= H - 20) return { kind: "down" };
  if (x >= MOUTH_RECT[0] && x <= MOUTH_RECT[2] && y >= MOUTH_RECT[1] && y <= MOUTH_RECT[3]) return { kind: "mouth" };
  const k = TRAIL_WAYSTONES.findIndex((p) => { const s = footSpot(p); return Math.abs(x - s.x) <= 7 && y <= s.y + 2 && y >= s.y - 30; });
  if (k >= 0) return { kind: "waystone", k };
  return { kind: "ground" };
}

// ---------- the cave ----------
// k cave floor, z shadow (along the wall's foot), x crystal ground (the corners)
const CAVE = [
  "kkkkkkkkkkkkkkkkkkkk",
  "kkkkkkkkkkkkkkkkkkkk",
  "kkkkkkkkkkkkkkkkkkkk",
  "kkkkkkkkkkkkkkkkkkkk",
  "xzzzzzzzzzzzzzzzzxxx",
  "xkkkkkkkkkkkkkkkkxxx",
  "xxxkkkkkkkkkkkkkkxxx",
  "xxxkkkkkkkkkkkkkkkkx",
  "xxxkkkkkkkkkkkkkkkkk",
];
const CAVE_LETTERS = { k: "cave_floor", z: "shadow", x: "crystals" };
const CAVE_PROPS = [
  { id: "stalagmite", x: 1, y: 4 }, { id: "boulder", x: 3, y: 4 }, { id: "crystal_cluster", x: 4, y: 4 },
  { id: "boulder", x: 15, y: 4 }, { id: "crystal", x: 17, y: 5 }, { id: "crystal_cluster", x: 18, y: 4 },
  { id: "stalagmite", x: 19, y: 5 }, { id: "crystal", x: 0, y: 6 }, { id: "crystal_cluster", x: 2, y: 8 },
  { id: "stalagmite", x: 17, y: 8 }, { id: "boulder", x: 18, y: 8 }, { id: "boulder", x: 9, y: 8 },
];
const CAVE_DECALS = [
  { id: "rubble", v: 0, x: 84, y: 66 }, { id: "rubble", v: 2, x: 224, y: 68 }, { id: "pebbles", v: 1, x: 120, y: 110 },
  { id: "pebbles", v: 3, x: 196, y: 104 }, { id: "rubble", v: 1, x: 268, y: 96 }, { id: "pebbles", v: 0, x: 40, y: 92 },
];
/** The back wall: the hand-drawn tile (game-art/cave/cave_wall.png, 16 x 16 each) in each column of its four rows:
 * 0/1 the top rim, 2/3 rock, 4 a glowing vein, 5/6 the word tablets (their look by how many of their words are known:
 * TABLET_TILES). */
export const WALL_ROWS = [
  [0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1],
  [2, 3, 2, 4, 3, 2, 3, 2, 3, 2, 3, 2, 3, 2, 3, 4, 2, 3, 2, 3],
  [5, 6, 5, 3, 6, 5, 6, 2, 3, 2, 3, 2, 3, 6, 5, 2, 6, 5, 6, 5],
  [3, 2, 3, 2, 3, 2, 4, 3, 2, 3, 2, 3, 2, 4, 2, 3, 2, 3, 2, 3],
];
/** The wall row the tablets are in, and the columns of the twelve tablets, left to right (tablet k: words
 * k*250+1 to (k+1)*250). */
export const TABLET_ROW = 2;
export const TABLET_COLS = WALL_ROWS[TABLET_ROW].map((t, c) => (t === 5 || t === 6 ? c : -1)).filter((c) => c >= 0);
/** A tablet's tile by its kind (5 = A, 6 = B) and its look (glyph.js tabletLook). */
export const TABLET_TILES = { 5: { none: 7, dark: 7, part: 5, lit: 8 }, 6: { none: 9, dark: 9, part: 6, lit: 10 } };
/** The hand-drawn pieces in the cave by where they stand (x the middle, y the feet): the Wellspring Glyph on its dais
 * (game-art/cave/wellspring.png, 6 frames of 48 x 64: its pulse asleep, then awake; the stone remade 2026-11-29,
 * game/art-src/cave/plans/wellspring_v2.py), the two carved pillars, the pool (2 frames), and the mini glyphs' five
 * places in the circle round the dais (glyph.js DIALECTS order). */
export const GLYPH_STONE = { x: 160, y: 100, w: 48, h: 64 };
export const CAVE_PILLARS = [{ x: 108, y: 88 }, { x: 212, y: 88 }];
export const POOL = { x: 70, y: 140, w: 48, h: 24 };
/** The pool's basin in the cave's px, its stone rim included (pool.png's rows 1-20, columns 1-46): never walked on
 * (until 2026-11-28 only its front half was blocked, so the creature could stand on the water's far side). */
export const POOL_BASIN = { x0: POOL.x - 23, y0: POOL.y - 23, x1: POOL.x + 22, y1: POOL.y + 2 };
export const MINI_SPOTS = [{ x: 128, y: 97 }, { x: 138, y: 108 }, { x: 160, y: 113 }, { x: 182, y: 108 }, { x: 192, y: 97 }];
/** The glyph stone's six chapter notches: the left of each 2-pixel notch in the stone's own picture
 * (game/art-src/cave/plans/wellspring_v2.py NOTCH_X, where the first stone had them), lit in its cyan as chapters are reached. */
export const NOTCHES = [[8, 58], [15, 59], [21, 60], [27, 60], [33, 59], [39, 58]];
/** The stone's glyph (the ring round the diamond) and its light, in the cave's px. */
export const GLYPH_SIGN = { x: 157, y: 56 };

/** Where its feet may be in the cave; where it comes in (the way out at the bottom) and walks to; where it stands to
 * look at the glyph. */
export const CAVE_WALK = { x0: 8, x1: W - 8, y0: 4 * TILE + 2, y1: H - 4 };
export const CAVE_IN = { x: 13 * TILE + 8, y: H - 5 };
export const CAVE_UP = { x: 13 * TILE, y: 7 * TILE };
export const GLYPH_FRONT = { x: 160, y: 124 };
/** Daylight from the way out. */
export const WAY_OUT = { x: 13 * TILE + 8, y: H + 12 };

/** The cave as a battle map. */
export const caveMap = () => mapOf("cave", CAVE, CAVE_LETTERS, "cave_floor", CAVE_PROPS, CAVE_DECALS, 20261128);

const CAVE_WALKABLE = new Set(["cave_floor", "shadow"]);
/** The cave's squares the creature can't walk on: the crystal corners, the props' feet, the glyph's dais, the pillars,
 * the pool and the mini glyphs' stones (`minis`: the slots shown). */
export function caveBlocked(cellKeyOf, minis = []) {
  const out = new Set();
  const m = caveMap();
  const inBox = (x, y, x0, y0, x1, y1) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
  for (let y = CAVE_WALK.y0; y <= CAVE_WALK.y1; y += 2) {
    for (let x = CAVE_WALK.x0; x <= CAVE_WALK.x1; x += 2) {
      const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE), i = ty * m.cols + tx;
      const piece = inBox(x, y, GLYPH_STONE.x - 22, GLYPH_STONE.y - 14, GLYPH_STONE.x + 22, GLYPH_STONE.y + 4)
        || CAVE_PILLARS.some((p) => inBox(x, y, p.x - 10, p.y - 10, p.x + 10, p.y + 2)) // (its base 20 px wide)
        || inBox(x, y, POOL_BASIN.x0, POOL_BASIN.y0, POOL_BASIN.x1, POOL_BASIN.y1)
        || minis.some((s) => inBox(x, y, MINI_SPOTS[s].x - 6, MINI_SPOTS[s].y - 6, MINI_SPOTS[s].x + 6, MINI_SPOTS[s].y + 2));
      if (!CAVE_WALKABLE.has(m.tiles[i]) || m.propTiles[i] || piece) out.add(cellKeyOf({ x, y }));
    }
  }
  return out;
}
/** What a tap in the cave means: "out" (the way out at the bottom), "glyph" (the stone: its card), "mini" (a dialect's
 * mini glyph, `slot`; `minis`: the slots shown), "tablet" (a word tablet on the wall, `k`), or "floor". */
export function tapCave(x, y, minis = []) {
  if (y >= H - 18 && Math.abs(x - CAVE_IN.x) <= 26) return { kind: "out" };
  const slot = minis.find((s) => Math.abs(x - MINI_SPOTS[s].x) <= 8 && y <= MINI_SPOTS[s].y + 2 && y >= MINI_SPOTS[s].y - 20);
  if (slot !== undefined) return { kind: "mini", slot };
  if (Math.abs(x - GLYPH_STONE.x) <= 22 && y >= GLYPH_STONE.y - GLYPH_STONE.h + 4 && y <= GLYPH_STONE.y + 2) return { kind: "glyph" };
  if (y >= TABLET_ROW * TILE - 2 && y <= (TABLET_ROW + 1) * TILE + 2) {
    const k = TABLET_COLS.findIndex((c) => x >= c * TILE && x < (c + 1) * TILE);
    if (k >= 0) return { kind: "tablet", k };
  }
  return { kind: "floor" };
}
/** Where the creature stands to read tablet k: on the floor under it (those behind the crystals in the east corner: as
 * near as the floor goes, at its edge). */
export const tabletFront = (k) => ({ x: Math.min(TABLET_COLS[k] * TILE + 8, 16 * TILE + 8), y: 5 * TILE + 4 });
export { ROWS as CAVE_ROWS };
