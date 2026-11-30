// The yard outside the creature's cottage (prototype "habitat_room"), seen from above like the live battles' arenas:
// the owner, 2026-11-25: "I want outside the house to look like the over head battles where they walk around a playing
// field" and "get rid of the whole neon outside cyberpunk aethetic, more fantasy". Pure: no screen code (habitat.js
// draws it with the battle terrain's own art and battlemap.drawCorners).
//
// The outside is one field 56 tiles long and 9 high, the habitat window (20 x 9 tiles, 320 x 144) a camera on it that
// follows the creature. Its first 20 columns are the yard: the cottage at the top left (a thatched roof with a chimney
// over house walls, its door facing the path), a pond, trees along the top, the garden's plots along the front. The
// path runs east into the village (the owner's plan, 2026-11-25): a market square with its stalls and a well, the
// tavern (the guild tavern), the championship hall (the gyms) and a pier out over the water (fishing). Tap a stall or a
// door: the creature walks there and it opens (STATIONS). The Muffles, the villagers, keep the stalls (muffles.js).
// Decorations, the garden's buildings, the aquarium, gifts and eggs keep their place along the yard (their x, as
// before) and stand at a depth on it.

import { TILE } from "./battlemap.js";
import { HABITAT } from "./data.js";
import { NORTH_PATH, NORTH_WAYSTONE } from "./glyphcave.js";
import { SOUTH_PATH } from "./glyphcove.js";

const [W, H] = HABITAT.size;
export const YARD_COLS = W / TILE;   // 20: the yard, one window wide
export const YARD_ROWS = H / TILE;   // 9
export const WORLD_COLS = 56;        // the yard and the village
export const WORLD_W = WORLD_COLS * TILE;

// One letter per tile. g grass, d dirt, c cobbles, f flowers, t tall grass, s shallows, w deep water, b bridge (the
// pier), H house wall, o wooden floor (inside; a doorway in a front wall), L the hall's stone wall, S stone floor,
// F fence (the line along the farm's edge, its gap on the path: the owner, "A) Fence with a gate"), a sand (the beach
// along the pier's shore: the owner, 2026-11-29, "it should just be sand that goes into the water").
const YARD = [
  "Ftggggggggfggttgsssg",
  "FHHHHHHgggfggggswwsg",
  "FHooooHggffggggsswsg",
  "FHHoHHHgggggggggsssg",
  "Fggdggggggggggggggfg",
  "dddddddddddddggggggg",
  "Ffggggggggggdddddddd",
  "Fggggggggggggggggggt",
  "Fgggggggggggggggggtt",
];
// the village, columns 20-55
const VILLAGE = [
  "ggggggggggggggggggggLLLLLLLLaaswwwww",
  "gggggggggggggHHHHHHgLSSSSSSLaaswwwww",
  "ggccccccccccgHooooHgLSSSSSSLaaswwwww",
  "ggccccccccccgHHoHHHgLLLSSLLLaaswwwww",
  "ggccccccccccgggcgggggggccgaaaaswwwww",
  "ggccccccccccdddcdddddddccdddddbbbbbw",
  "ddccccccccccddddddddddddddddddbbbbbw",
  "ggccccccccccgggggggggggggggaaaswwwww",
  "gggggggggggggggggggggggggaaaaaswwwww",
];
// (the beach's edge wanders into the grass, as the cove's does: the owner, 2026-11-29, "The sand doesn't merge into the
// grass here like it does in the other part of the village")
const LAYOUT = YARD.map((row, i) => row + VILLAGE[i]);
const LETTERS = { g: "grass", d: "dirt", c: "cobbles", f: "flowers", t: "tall_grass", F: "fence", s: "shallows", w: "deep_water", b: "bridge",
  H: "house_wall", o: "wood_floor", L: "hall_wall", S: "stone_floor", a: "sand" };

// What stands on the field (battlemap.PROPS ids): x, y = the left tile of its foot and its row.
const PROPS_HERE = [
  { id: "tree_fruit", x: 8, y: 1 }, { id: "tree_round", x: 11, y: 1, flip: true }, { id: "tree_poplar", x: 19, y: 2 },
  { id: "bush_flower", x: 7, y: 3 }, { id: "bush", x: 14, y: 4 }, { id: "stump", x: 0, y: 7 }, { id: "boulder_mossy", x: 19, y: 5 },
  // the village: the market's stalls, the tavern's sign, the hall's banners, lamps, a barrel, a crate, a tree (the square's
  // fountain: FOUNTAIN, below)
  { id: "tree_round", x: 21, y: 1 }, { id: "stall", x: 22, y: 3 }, { id: "stall_cloth", x: 25, y: 3 }, { id: "stall_bread", x: 28, y: 3 },
  { id: "bench", x: 22, y: 6 }, { id: "vendor_cart_flowers", x: 30, y: 7 }, { id: "lamp_post", x: 32, y: 7 },
  { id: "sign_tavern", x: 37, y: 4 }, { id: "barrel", x: 39, y: 2 }, { id: "banner", x: 40, y: 4 }, { id: "banner", x: 47, y: 4 },
  { id: "crate", x: 48, y: 7 }, { id: "lamp_post", x: 48, y: 4 },
  { id: "crate", x: 50, y: 5 }, // (the pier, two planks wide: a crate at its landward end; the chair and rod at its far end)
];
// Little things lying on the ground (battlemap.DECALS): v = which picture of its strip; x, y = world px of its top left.
const DECALS_HERE = [
  { id: "flowers", v: 1, x: 120, y: 92 }, { id: "flowers", v: 3, x: 214, y: 120 }, { id: "pebbles", v: 0, x: 92, y: 74 },
  { id: "tuft", v: 2, x: 34, y: 108 }, { id: "tuft", v: 0, x: 262, y: 84 }, { id: "pebbles", v: 2, x: 170, y: 104 },
  { id: "flowers", v: 5, x: 300, y: 112 },
  // the beach: grass tufts where it meets the grass, shells by the water, a few pebbles
  { id: "tuft", v: 0, x: 736, y: 62 }, { id: "tuft", v: 1, x: 744, y: 114 }, { id: "tuft", v: 2, x: 716, y: 130 },
  { id: "shells", v: 0, x: 784, y: 16 }, { id: "shells", v: 1, x: 782, y: 120 }, { id: "pebbles", v: 1, x: 772, y: 40 },
];
/** The market square's fountain (the owner, 2026-11-29: "there should only really be 1 well per village. The well that's
 * by all the houses in the bottom part is good, but the one on top, maybe we should make it a fountain"; the well by the
 * houses is Lantern Cove's): the battle villages' own fountain, 2 x 2 tiles of its water (not walked on) with its spout
 * standing in the middle (battlemap ORNAMENTS "fountain", 4 frames), where the well stood, a row lower so the cloth
 * stall's front stays clear. */
export const FOUNTAIN = { x0: 26, y0: 5, w: 2, h: 2 };
/** The cottage: its footprint (walls included) under a thatched roof with a chimney, and its door in the front wall. */
export const COTTAGE = { x0: 1, y0: 1, w: 6, h: 3, door: { tx: 3, ty: 3 } };
/** Every building on the field (walls included): the cottage, the tavern and the championship hall, with their roofs. */
const BUILDINGS = [
  { ...COTTAGE, style: "thatch", extras: [{ id: "chimney", x: 4.5 }] },
  { x0: 33, y0: 1, w: 6, h: 3, style: "shingle", extras: [{ id: "chimney", x: 1.5 }] },
  { x0: 40, y0: 0, w: 8, h: 4, style: "slate", extras: [{ id: "bell", x: 4 }] },
];
/** The places in the village the creature can be sent to, and what opens there: where it stands (x, y) and the part of
 * the picture a tap finds it by (rect). `opens`: a game sheet's page, or "tavern", "gyms", "pond". `job`: the Muffle
 * who keeps it. */
export const STATIONS = [
  { id: "fruit", opens: "garden", job: "grocer", x: 22 * TILE + 16, y: 4 * TILE + 10, rect: [22 * TILE, 1 * TILE, 24 * TILE, 4 * TILE + 4] },
  { id: "cloth", opens: "shop", job: "tailor", x: 25 * TILE + 16, y: 4 * TILE + 10, rect: [25 * TILE, 1 * TILE, 27 * TILE, 4 * TILE + 4] },
  { id: "bread", opens: "supplies", job: "baker", x: 28 * TILE + 16, y: 4 * TILE + 10, rect: [28 * TILE, 1 * TILE, 30 * TILE, 4 * TILE + 4] },
  { id: "flowers", opens: "mine", job: "florist", x: 31 * TILE, y: 6 * TILE + 8, rect: [30 * TILE, 6 * TILE - 4, 32 * TILE, 8 * TILE + 4] },
  { id: "tavern", opens: "tavern", job: "barkeep", x: 35 * TILE + 8, y: 4 * TILE + 8, rect: [33 * TILE, 0, 39 * TILE, 4 * TILE + 4] },
  { id: "hall", opens: "gyms", job: "herald", x: 44 * TILE, y: 4 * TILE + 8, rect: [40 * TILE, 0, 48 * TILE, 4 * TILE + 4] },
  // (the pier: only the chair, its rod and the ripples open the pond; the rest of the dock is walked on)
  { id: "pier", opens: "pond", job: "fisher", x: 51 * TILE + 4, y: 6 * TILE + 4, rect: [51 * TILE + 8, 3 * TILE + 8, 53 * TILE + 12, 6 * TILE] },
];
/** The pier's fishing spot: the chair (its feet's middle), facing the water, and the ripples where its line goes in. */
export const PIER_CHAIR = { x: 52 * TILE + 8, y: 5 * TILE + 14 };
export const PIER_RIPPLES = { x: 52 * TILE + 7, y: 4 * TILE + 4 };
/** A station by its id. */
export const stationById = (id) => STATIONS.find((s) => s.id === id) || null;
/** Where the creature stands to go in at the door, and where it comes out to. */
export const YARD_DOOR_SPOT = { x: COTTAGE.door.tx * TILE + TILE / 2, y: (COTTAGE.door.ty + 1) * TILE + 6 };
/** The Star Shrine (prototype "farm", farm-ui.js openShrine): by the cottage, once there is stardust; its foot's middle. */
export const SHRINE = { x: 9 * TILE + 8, y: 4 * TILE + 10 };
/** Where its feet may be outside. */
export const YARD_WALK = { x0: 8, x1: WORLD_W - 8, y0: 10, y1: H - 4 };

/** The steam boat (prototype "boat", boat.js; the owner: "the pier should be a dock for a small animated steam fishing
 * boat"): the pier one plank longer (column 55) and BOAT_COLS more columns of deep water east of it, the boat moored
 * along the pier's end. `x` its picture's left, `water` the world row its waterline (the picture's row 74) sits on,
 * `front` where the creature stands on the pier to board, `rect` what a tap finds it by (its hull and cabin, below the
 * planks it overlaps). */
export const BOAT_COLS = 4;
export const BOAT_YARD = { x: 840, water: 137, front: { x: 886, y: 92 }, rect: [846, 97, 934, 138] };
/** The field's columns and width, with the boat's water or without. */
export const worldCols = (boat = false) => WORLD_COLS + (boat ? BOAT_COLS : 0);
export const worldW = (boat = false) => worldCols(boat) * TILE;
/** Where its feet may be outside, with the boat's longer pier or without. */
export const yardWalk = (boat = false) => (boat ? { ...YARD_WALK, x1: worldW(true) - 8 } : YARD_WALK);
/** Where an egg sits outside. */
export const YARD_EGG = { x: W / 2, y: 104 };

/** The trophy fish (prototype "trophy_fish", trophy-ui.js; the owner: "extend the pier inland"): a square of pier planks
 * where the path meets the pier (columns 47-49, rows 4-6), and on it the post the week's biggest catch hangs from.
 * `x, y` the post picture's top left (game-art/village/trophy_post.png, 32 x 48), `foot` its feet's row, `hook` where a
 * fish's mouth hangs, `front` where the creature stands to look, `tile` the square its foot blocks. */
export const TROPHY_DECK = { x0: 47, x1: 49, y0: 4, y1: 6 };
export const TROPHY_POST = { x: 787, y: 32, w: 32, h: 48, foot: 79, hook: { x: 811, y: 52 }, front: { x: 790, y: 92 }, tile: { x: 49, y: 4 } };

const made = {};
/** The yard as a battle-map object (battlemap.js format: tiles, props, decals, roofs), so the arena's drawing works on it.
 * `trophy`: with the trophy fish's deck at the pier (prototype "trophy_fish"). `boat`: with the steam boat's longer
 * pier and the deep water east of it (prototype "boat"). `trail`: with the path north to the Wellspring Trail
 * (prototype "glyph_cave", glyphcave.js NORTH_PATH: dirt up column 13 from the path to the window's top). `cove`: with
 * the path south to Lantern Cove (prototype "lantern_cove", glyphcove.js SOUTH_PATH: dirt down column 33 off the road). */
export function yardMap(trophy = false, boat = false, trail = false, cove = false) {
  const key = `${trophy ? "trophy" : "plain"}${boat ? "+boat" : ""}${trail ? "+trail" : ""}${cove ? "+cove" : ""}`;
  if (made[key]) return made[key];
  const cols = worldCols(boat);
  const tiles = [];
  for (const row of LAYOUT) {
    for (const ch of row) tiles.push(LETTERS[ch] || "grass");
    if (boat) for (let k = 0; k < BOAT_COLS; k++) tiles.push("deep_water");
  }
  const at = (x, y) => y * cols + x;
  if (trophy) for (let y = TROPHY_DECK.y0; y <= TROPHY_DECK.y1; y++) for (let x = TROPHY_DECK.x0; x <= TROPHY_DECK.x1; x++) tiles[at(x, y)] = "bridge";
  if (boat) { tiles[at(55, 5)] = "bridge"; tiles[at(55, 6)] = "bridge"; } // (the pier's end, where the boat is moored)
  if (trail) for (let y = NORTH_PATH.y0; y <= NORTH_PATH.y1; y++) tiles[at(NORTH_PATH.x, y)] = "dirt"; // (the path north)
  if (cove) for (let y = SOUTH_PATH.y0; y <= SOUTH_PATH.y1; y++) tiles[at(SOUTH_PATH.x, y)] = "dirt"; // (the path south)
  for (let y = FOUNTAIN.y0; y < FOUNTAIN.y0 + FOUNTAIN.h; y++) for (let x = FOUNTAIN.x0; x < FOUNTAIN.x0 + FOUNTAIN.w; x++) tiles[at(x, y)] = "fountain";
  const propTiles = tiles.map(() => null);
  const props = PROPS_HERE.map((p) => ({ ...p, w: footOf(p.id) }));
  for (const p of props) for (let k = 0; k < p.w; k++) if (p.x + k < cols) propTiles[at(p.x + k, p.y)] = p.id;
  made[key] = {
    seed: "yard", seedNum: 20261125, theme: "village", cols, rows: YARD_ROWS, width: cols * TILE, height: H, base: "grass",
    light: "day", tiles, propTiles, under: groundUnder(tiles, cols), props: props.sort((a, b) => a.y - b.y || a.x - b.x),
    decals: DECALS_HERE, hazards: [], secrets: [],
    ornaments: [{ id: "fountain", v: 0, x: (FOUNTAIN.x0 + 1) * TILE - 16, y: (FOUNTAIN.y0 + 1) * TILE + 6 - 48 }], // (as battlemap's villages)
    roofs: BUILDINGS.map((b) => ({ x0: b.x0, y0: b.y0, w: b.w, h: b.h, style: b.style, extras: b.extras, alpha: 1 })),
  };
  return made[key];
}
/** What lies under a tile where two grounds meet (battlemap chainAt's `under`). Every tile sits on the map's grass, so
 * where two other grounds touched, grass showed as a thin rim between them. Beside the beach, sand: the water and the
 * pier touching it (corners too, for the dual grid) keep their own layers on it (deep water on shallows), and the
 * path's dirt beside it lies on it (the owner, 2026-11-29: "it looks like the sand has a grass outline ... it should
 * just be sand that goes into the water"). And the cobbles touching the dirt path (the market square, the tavern's
 * step, the hall's) lie on dirt ("the cobble coming out of the buildings still having a grass outline where it's
 * meeting the dirt path"). And planks laid on land (the trophy fish's deck) lie on the ground that was there, not on
 * water (a bridge's own `under` is deep water, which showed as a blue rim round the deck's landward edges). */
function groundUnder(tiles, cols) {
  const rows = tiles.length / cols;
  const is = (x, y, id) => x >= 0 && y >= 0 && x < cols && y < rows && tiles[y * cols + x] === id;
  const laid = (x, y) => (x < WORLD_COLS ? LETTERS[LAYOUT[y][x]] || "grass" : "deep_water"); // (the field before any planks)
  const SAND = "sand", DIRT = "dirt";
  const ground = (x, y, id) => is(x, y, id) || (id === SAND && is(x, y, "bridge") && laid(x, y) === SAND); // (planks on the sand count)
  const near = (x, y, id, corners) => [[0, -1], [1, 0], [0, 1], [-1, 0], ...(corners ? [[-1, -1], [1, -1], [-1, 1], [1, 1]] : [])]
    .some(([dx, dy]) => ground(x + dx, y + dy, id));
  const ON_SAND = { shallows: [SAND], deep_water: [SAND, "shallows"], bridge: [SAND, "shallows", "deep_water"] };
  return tiles.map((t, k) => {
    const x = k % cols, y = Math.floor(k / cols);
    if (t === "bridge" && !["shallows", "deep_water", "bridge"].includes(laid(x, y))) {
      return laid(x, y) === DIRT && near(x, y, SAND, true) ? [SAND, DIRT] : [laid(x, y)]; // (the path, on the beach's sand)
    }
    if (ON_SAND[t] && near(x, y, SAND, true)) return ON_SAND[t];
    if (t === DIRT && near(x, y, SAND, false)) return [SAND];
    if (t === "cobbles" && near(x, y, DIRT, false)) return [DIRT];
    if (t === "fountain") return ["cobbles"]; // (the square's fountain stands in its cobbles, not on grass)
    return null;
  });
}
const FOOT = { tree_fruit: 2, tree_round: 2, tree_poplar: 1, bush_flower: 1, bush: 1, stump: 1, boulder_mossy: 1,
  stall: 2, stall_cloth: 2, stall_bread: 2, well: 2, vendor_cart_flowers: 2, bench: 2 };
const footOf = (id) => FOOT[id] || 1;

// (no water: the shallows were walked on until 2026-11-28, the owner: "The creature shouldn't be able to walk on the
// water": the pond's edge, the harbour's shallows along the shore)
const WALKABLE = new Set(["grass", "dirt", "cobbles", "flowers", "tall_grass", "bridge", "sand"]);
/** The water tiles (the pond, the harbour): never walked on; the pier crosses them. */
export const WATER = new Set(["shallows", "deep_water"]);
/** The grid squares (room.js cells over YARD_WALK) the creature can't walk on: the cottage, the water, the props'
 * feet. `extra`: the squares of what else stands there (room.blockedCells with YARD_WALK). `trophy`: with the trophy
 * fish's deck and post (prototype "trophy_fish"; the post's foot is in the way, its deck walked on). `boat`: with the
 * steam boat's longer pier (prototype "boat"; the boat itself is on deep water). `trail`: with the path north and its
 * waystone (prototype "glyph_cave"; the waystone's foot is in the way). */
export function yardBlocked(cellKeyOf, extra = new Set(), trophy = false, boat = false, trail = false, cove = false) {
  const out = new Set(extra);
  const m = yardMap(trophy, boat, trail, cove);
  const walk = yardWalk(boat);
  for (let y = walk.y0; y <= walk.y1; y += 2) {
    for (let x = walk.x0; x <= walk.x1; x += 2) {
      const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
      const id = m.tiles[ty * m.cols + tx];
      const inHouse = BUILDINGS.some((b) => tx >= b.x0 && tx < b.x0 + b.w && ty >= b.y0 && ty < b.y0 + b.h);
      const post = (trophy && tx === TROPHY_POST.tile.x && ty === TROPHY_POST.tile.y) || (trail && tx === NORTH_WAYSTONE.x && ty === NORTH_WAYSTONE.y);
      if (inHouse || post || !WALKABLE.has(id) || m.propTiles[ty * m.cols + tx]) out.add(cellKeyOf({ x, y }));
    }
  }
  return out;
}

// Where the things that used to stand on the side-on ground line stand on the field: their x as before, a depth each.
/** A garden plot's building: along the front of the field. */
export const plotSpot = (x) => ({ x, y: H - 6 });
/** An outdoor decoration (the k-th): in two rows across the middle, so neighbours don't hide each other. */
export const decorSpot = (x, k, spot = null) => (spot && Number.isFinite(spot.x) && Number.isFinite(spot.y)
  ? { x: Math.max(YARD_WALK.x0, Math.min(YARD_WALK.x1, spot.x)), y: Math.max(YARD_WALK.y0 + 30, Math.min(YARD_WALK.y1, spot.y)) } // (where the creature put it down)
  : { x, y: k % 2 ? 112 : 94 });
/** A gift or an egg waiting: on the grass in front of the path. */
export const thingSpot = (x) => ({ x, y: 124 });
/** The aquarium. */
export const tankSpot = (x) => ({ x, y: H - 4 });

/** The station a tap at (x, y) outside finds (a stall, a door, the pier), or null. */
export const stationAt = (x, y) => STATIONS.find((s) => x >= s.rect[0] && x <= s.rect[2] && y >= s.rect[1] && y <= s.rect[3]) || null;

/** Where the camera stands (its left edge) for the creature at x: it in the middle, kept on the field (`boat`: the
 * field with the steam boat's water, prototype "boat"). */
export const cameraFor = (x, boat = false) => Math.max(0, Math.min(worldW(boat) - W, x - W / 2));
/** Whether a tap at (x, y) outside is on the moored boat (prototype "boat"). */
export const boatAt = (x, y) => x >= BOAT_YARD.rect[0] && x <= BOAT_YARD.rect[2] && y >= BOAT_YARD.rect[1] && y <= BOAT_YARD.rect[3];

/** What a tap at (x, y) outside means: "door" (the cottage's door: in it goes) or "ground" (walk there). */
export function tapYard(x, y) {
  const d = COTTAGE.door;
  const x0 = d.tx * TILE - 6, x1 = (d.tx + 1) * TILE + 6;
  const roofBottom = (COTTAGE.y0 + COTTAGE.h) * TILE - 10;
  if (x >= x0 && x <= x1 && y >= roofBottom - 14 && y <= (d.ty + 1) * TILE + 8) return "door";
  return "ground";
}
