// Lantern Cove, the Muffles' village to the south, and its lighthouse (prototype "lantern_cove"; the glyph's chapter 4,
// The Lantern Tower, lights the lighthouse at 2,000 known words: glyph.js CHAPTERS). Pure: no screen code (habitat.js
// draws its ground with the battle terrain's own tiles and props, as the trail's; glyphcove-ui.js adds the hand-drawn
// houses: game-art/cove/, from game/art-src/cove/*.aseprite, planned in game/art-src/glyph/plans/cove_houses.py).
//
// The owner, 2026-11-27: the Lantern Tower "should be a lighthouse, in the southern region … another downward path that
// leads to the Muffles' village, with houses, cottages in different styles". Sketch v4 approved 2026-11-29 ("Everything
// looks good"), with the boathouse moved down to the beach by the boat and the sand running straight into the water.
//   - In the village a dirt path turns south off the main road where the path north (to the waystone) meets it, a
//     crossroads (column 13; below the tavern, column 33, until the owner's move, 2026-11-29: "I think the path to the new
//     southern section should be here"). Walking down it and off the bottom of the window leads to the cove; walking up off
//     the top there comes back.
//   - The cove is two windows wide (40 x 9 tiles), the window following the creature: the path comes in at the top
//     left past the timbered house; a little square with a well, a round house, a cottage with a lean-to, a balcony
//     house; a stream with a waterwheel turning a long house's mill, a bridge, a hill house dug into a bank; then a sandy
//     beach (the fish rack, the boathouse with its slip down to the boat), a stilt house over the shallows, and the
//     lighthouse on its rocks out in the bay.
//   - Open from the start (nothing in it waits for words), except the lighthouse: dark until 2,000 known words.

import { TILE } from "./battlemap.js";
import { HABITAT } from "./data.js";
import { feature } from "../prototype.js";

const [W, H] = HABITAT.size;

// ---------- the village's path south (yard.js yardMap with `cove`) ----------
/** The path's column and rows (dirt, down from the main road to the window's bottom): straight on from the path north,
 * glyphcave.js NORTH_PATH, across the road. */
export const SOUTH_PATH = { x: 13, y0: 7, y1: 8 };
/** Where the creature goes to walk off the bottom (and comes back in). */
export const SOUTH_BOTTOM = { x: SOUTH_PATH.x * TILE + 8, y: H - 5 };
/** Whether a tap in the village is for the path south. */
export const onSouthPath = (x, y) => x >= SOUTH_PATH.x * TILE - 6 && x <= (SOUTH_PATH.x + 1) * TILE && y >= SOUTH_PATH.y0 * TILE; // (east: the Story Circle's logs)

// ---------- the cove ----------
export const COVE_COLS = 40;
export const COVE_W = COVE_COLS * TILE;
// g grass, d dirt (the lanes), c cobbles (the square), s sand, S shallows, w deep water, b bridge, f flowers,
// t tall grass
const COVE = (() => {
  const rows = Array.from({ length: H / TILE }, () => Array(COVE_COLS).fill("g"));
  const set = (x, y, ch) => { if (rows[y] && x >= 0 && x < COVE_COLS) rows[y][x] = ch; };
  const area = (x0, y0, x1, y1, ch) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, ch); };
  area(30, 0, 33, 8, "s"); // the beach
  for (const [x, y] of [[28, 1], [29, 0], [29, 3], [28, 6], [29, 7], [29, 5], [27, 8], [29, 2]]) set(x, y, "s");
  area(34, 0, 39, 8, "w"); // the bay
  for (let y = 0; y < 9; y++) set(33, y, "S");
  area(31, 6, 33, 6, "S"); area(30, 7, 33, 8, "S"); // the inlet the boathouse's slip runs down to
  for (let y = 0; y < 9; y++) { set(21, y, "S"); set(22, y, "w"); set(23, y, "S"); } // the stream
  area(21, 6, 23, 6, "b");
  for (let y = 0; y <= 5; y++) set(3, y, "d"); // the path in from the village, and the lanes
  area(3, 5, 8, 5, "d"); area(4, 6, 6, 6, "d");
  area(9, 3, 14, 6, "c");
  for (const [x, y] of [[15, 5], [16, 5], [17, 6], [18, 6], [19, 6], [20, 6], [17, 5], [8, 4], [15, 6], [9, 7]]) set(x, y, "d");
  area(24, 6, 29, 6, "d"); set(27, 5, "d");
  area(0, 7, 1, 8, "t"); area(16, 7, 18, 8, "f"); area(25, 0, 26, 1, "f"); area(6, 0, 7, 0, "f"); area(26, 2, 27, 3, "t");
  return rows.map((r) => r.join(""));
})();
const COVE_LETTERS = { g: "grass", d: "dirt", c: "cobbles", s: "sand", S: "shallows", w: "deep_water", b: "bridge", f: "flowers", t: "tall_grass" };
// What stands on it (battlemap.PROPS ids): x, y = the left tile of its foot and its row; w its foot's width.
const COVE_PROPS = [
  { id: "well", x: 11, y: 4, w: 2 }, { id: "bench", x: 13, y: 6, w: 2 }, { id: "barrel", x: 9, y: 3 }, { id: "crate", x: 10, y: 8 },
  { id: "lamp_post", x: 9, y: 6 }, { id: "lamp_post", x: 16, y: 6 }, { id: "lamp_post", x: 27, y: 5 },
  { id: "tree_fruit", x: 0, y: 2, w: 2 }, { id: "tree_willow", x: 24, y: 2, w: 2 }, { id: "tree_birch", x: 17, y: 1 }, { id: "pine", x: 29, y: 2, w: 2 },
  { id: "bush_flower", x: 7, y: 3 }, { id: "bush", x: 16, y: 7 }, { id: "sacks", x: 11, y: 8 }, { id: "barrel", x: 26, y: 4 },
  { id: "crate", x: 32, y: 4 }, { id: "stump", x: 2, y: 8 }, { id: "cart", x: 24, y: 8, w: 2 }, { id: "haystack", x: 1, y: 4 },
];
const COVE_DECALS = [
  { id: "puddle", v: 0, x: 56, y: 82 }, { id: "puddle", v: 1, x: 250, y: 84 }, { id: "pebbles", v: 0, x: 148, y: 100 }, { id: "pebbles", v: 2, x: 290, y: 90 },
  { id: "flowers", v: 1, x: 120, y: 120 }, { id: "flowers", v: 3, x: 400, y: 120 }, { id: "tuft", v: 0, x: 450, y: 20 }, { id: "tuft", v: 1, x: 444, y: 70 },
  { id: "tuft", v: 0, x: 444, y: 92 }, { id: "shells", v: 0, x: 470, y: 30 }, { id: "shells", v: 1, x: 520, y: 84 },
  { id: "pebbles", v: 1, x: 456, y: 120 }, { id: "seaweed", v: 0, x: 516, y: 64 }, { id: "tuft", v: 2, x: 30, y: 30 }, { id: "flowers", v: 4, x: 60, y: 130 },
  { id: "pebbles", v: 3, x: 330, y: 120 }, { id: "tuft", v: 1, x: 400, y: 128 }, { id: "flowers", v: 2, x: 230, y: 30 },
];

/** The hand-drawn pieces (game-art/cove/<id>.png): x the middle of the picture, y its foot (bottom edge), w x h its
 * size; `frames` 2 when the picture has a second frame with its windows lit for the night; `glows` its windows (px in
 * the picture) for the night's light; `block` how deep its foot blocks the ground (0: nothing); `life` only with the
 * prototype "cove_life" (coveBlocked's and tapCove's `life`); `over` drawn over everything standing (strung up high). */
export const COVE_PIECES = [
  { id: "tall_house", x: 88, y: 66, w: 48, h: 61, frames: 2, glows: [[23, 18], [9, 35], [18, 35], [25, 50], [35, 50]], block: 12 },
  { id: "laundry", x: 142, y: 60, w: 46, h: 26, frames: 1, sway: 3, glows: [], block: 0 }, // (`sway`: its cloths blowing, 3 frames played 1, 2, 3, 2 with prototype "cove_life": glyphcove-ui.js SWAY)
  { id: "cottage", x: 236, y: 64, w: 56, h: 44, frames: 2, glows: [[8, 29], [26, 29]], block: 10 },
  { id: "long_house", x: 326, y: 66, w: 78, h: 56, frames: 2, glows: [[10, 36], [22, 36], [47, 36]], block: 10 },
  { id: "hill_house", x: 420, y: 62, w: 50, h: 44, frames: 1, glows: [[14, 26], [33, 26]], block: 10 },
  { id: "fish_rack", x: 516, y: 52, w: 40, h: 30, frames: 1, glows: [], block: 6 },
  { id: "boathouse", x: 482, y: 110, w: 44, h: 56, frames: 2, glows: [[6, 38]], block: 12 },
  { id: "tiny_hut", x: 40, y: 142, w: 30, h: 36, frames: 2, glows: [[17, 24]], block: 10 },
  { id: "round_house", x: 112, y: 142, w: 44, h: 46, frames: 2, glows: [[11, 30], [31, 30]], block: 10 },
  { id: "balcony_house", x: 222, y: 144, w: 52, h: 70, frames: 2, glows: [[11, 36], [39, 36], [13, 55], [38, 55]], block: 12 },
  { id: "boat", x: 506, y: 140, w: 40, h: 18, frames: 1, glows: [], block: 0 },
  { id: "stilt_house", x: 548, y: 142, w: 46, h: 62, frames: 2, glows: [[12, 31]], block: 0 },
  // (the fish stall below the square, idea G, clear of the well (the owner, 2026-12-12): tapped, your own Fishdex; it never sells)
  { id: "fish_stall", x: 174, y: 124, w: 40, h: 34, frames: 2, glows: [[37, 16.5]], block: 6, life: true },
  // (the lantern string over the square between its two lamp posts, idea K: lit at dusk)
  { id: "lantern_string", x: 208, y: 97, w: 108, h: 15, frames: 2, glows: [[16, 7], [31, 10], [46, 11], [61, 11], [76, 10], [91, 7]], block: 0, life: true, over: true },
];
// ---------- the new houses and the new layout (prototype "new_ground"; the owner, 2026-12-29: "Add the new stands", "ensure that the
// straw house goes behind the adventure gate", "the striped stand should probably go on the other side of the cobblestone, so ... people
// can walk to the front of it. And maybe we should put something there in its place") ----------
/** Pieces as they are with it: `art` (game-art path, a whole winter picture `_snow` beside it), size, foot, windows. The round house a
 * little east of the gate and beyond it; the fish stand at the square's far edge, its counter to the stones; the washing on the
 * grass across the garden from the balcony house. */
const REDONE = {
  tiny_hut: { art: "village/tiny_hut", w: 45, h: 40, glows: [[14, 25]] },
  round_house: { art: "village/round_house", x: 123, y: 141, w: 48, h: 51, glows: [[9, 35.5], [36, 35.5]], block: 12 },
  fish_stall: { art: "village/fish_stall", x: 150, y: 66, w: 46, h: 41, glows: [[40.5, 18.5, 26, 0.85]], block: 9,
    keeper: { art: "muffle/herald.png", x: 25, y: 18, box: [8, 14, 35, 24] } }, // (the seller behind the counter: the middle of the face, and the opening it shows through)
  laundry: { x: 311, y: 138 },
};
const REDONE_PIECES = COVE_PIECES.map((p) => (REDONE[p.id] ? { ...p, ...REDONE[p.id] } : p));
/** The props that change with it: the barrel off the stand's place; where the stand was, a bench beside a flower bed, facing the
 * square, with the crate and sacks close by. */
const MOVED = { "barrel,9,3": { x: 9, y: 7 }, "crate,10,8": { x: 9, y: 8 }, "sacks,11,8": { x: 10, y: 8 } };
const ADDED = [{ id: "bench", x: 10, y: 7, w: 2 }];
/** The flower bed before that bench, one of the grass's own (its middle and foot, cove px); under snow it isn't there. */
export const BED = { art: "battle/things/small_pink_39.png", x: 184, y: 143 };
/** Whether the village stands in its new form. */
export const redone = () => feature("new_ground");
/** The hand-drawn pieces as they stand now. */
export const covePieces = () => (redone() ? REDONE_PIECES : COVE_PIECES);

/** The lighthouse on its rocks in the bay (game-art/cove/lighthouse.png, 2 frames: dark, lit), its lamp and the
 * keeper's window (px in the cove), and where a tap finds it. */
export const LIGHTHOUSE = { x: 604, y: 144, w: 72, h: 120, lamp: { x: 583, y: 38 }, window: { x: 616, y: 106 }, rect: [568, 24, 602, 140] };

// ---------- the cove alive (prototype "cove_life"; the owner's Decision 5, 2026-12-12: all of the "livelier" ideas,
// decision-pictures/lantern-cove-livelier-ideas.png; the ones without new art first: smoke, the boat, the waves) ----------
/** The chimneys that smoke: the piece, and the chimney's middle in px from the picture's left (its top is the
 * picture's top row). */
export const CHIMNEYS = [["tall_house", 35], ["cottage", 8], ["long_house", 16], ["long_house", 43], ["hill_house", 34], ["tiny_hut", 22], ["balcony_house", 41], ["stilt_house", 33]];
/** Where each chimney's smoke starts (cove px), and its house's foot (the smoke is drawn just after the house). */
export const chimneyTops = () => CHIMNEYS.map(([id, was]) => {
  const p = covePieces().find((q) => q.id === id), dx = id === "tiny_hut" && redone() ? 35 : was; // (the new hut's chimney is on its right)
  return p && { x: Math.round(p.x - p.w / 2) + dx, y: p.y - p.h, foot: p.y };
}).filter(Boolean);
/** The beach's edge, where the waves wash up and draw back: the sand meets the shallows at x (cove px), from y0 to y1;
 * `reach` how far up the sand a wave comes. */
export const SHORE = { x: 533, y0: 0, y1: 95, reach: 5 };

// ---------- the village gate (prototype "adventure"; the owner's pick, 2026-12-12: on the cove's south side, by a low
// wall, decision-pictures/village-gate-cove-south.png): the way out of the village to an Adventure run ----------
/** The gate at the cove's bottom edge, west of the round house: its two leaves (game-art/village/village_gate.png, 5
 * frames of 32 x 32, closed then opening) across x0..x1, their foot on the bottom edge; the low wall to its left
 * (village_wall.png's 16 px tiles: [column, tile], 1 a plain run, 3 its right end; the stump stands in column 2); the
 * lantern post on its left side (village_post.png's second 16 x 32); the sign by the path (village_sign.png, painted
 * marks: advwords.js gateSign says it); the path down to it; where Bix stands, and where the creature stops to go out. */
export const GATE = {
  x0: 4 * TILE, x1: 6 * TILE, foot: H,
  wall: [[0, 1], [1, 3]],
  post: { x: 3 * TILE + 8, foot: H },
  sign: { x: 3 * TILE + 8, foot: 6 * TILE + 8 },
  path: [[4, 7], [5, 7], [4, 8], [5, 8]],
  bix: { x: 34, y: 122 }, // (on the grass behind the low wall, beside the post)
  spot: { x: 5 * TILE, y: H - 6 },
};
/** Whether a point is in the gate's way out (the bottom of its opening). */
export const atGate = (x, y) => x >= GATE.x0 + 2 && x <= GATE.x1 - 2 && y >= H - 14;

/** Where its feet may be in the cove; where it comes in from the village (the top of the path, column 3) and walks to. */
export const COVE_WALK = { x0: 8, x1: COVE_W - 8, y0: 20, y1: H - 4 };
export const COVE_IN = { x: 3 * TILE + 8, y: 6 };
export const COVE_DOWN = { x: 3 * TILE + 8, y: 3 * TILE + 8 };

/** The camera's left edge for the creature at x in the cove. */
export const coveCamera = (x) => Math.max(0, Math.min(COVE_W - W, x - W / 2));

/** What lies under a tile where two grounds meet (battlemap chainAt's `under`; as yard.js groundUnder). Every tile sits
 * on the map's grass, so where two other grounds touched, grass showed as a thin rim between them. The water beside the
 * beach lies on sand (the owner, 2026-11-29: "it should just be sand that goes into the water"), deep water on shallows
 * too; the path's dirt beside the sand lies on it; the water beside the path's dirt lies on dirt; and the cobbles
 * touching the dirt path lie on dirt ("the cobble ... still having a grass outline where it's meeting the dirt path"). */
function groundUnder(tiles, cols) {
  const rows = tiles.length / cols;
  const is = (x, y, id) => x >= 0 && y >= 0 && x < cols && y < rows && tiles[y * cols + x] === id;
  const near = (x, y, id, corners) => [[0, -1], [1, 0], [0, 1], [-1, 0], ...(corners ? [[-1, -1], [1, -1], [-1, 1], [1, 1]] : [])]
    .some(([dx, dy]) => is(x + dx, y + dy, id));
  const WET = { shallows: [], deep_water: ["shallows"] };
  return tiles.map((t, i) => {
    const x = i % cols, y = Math.floor(i / cols);
    if (WET[t] && near(x, y, "sand", true)) return ["sand", ...WET[t]];
    if (WET[t] && near(x, y, "dirt", true)) return ["dirt", ...WET[t]];
    if (t === "dirt" && near(x, y, "sand", false)) return ["sand"];
    if (t === "cobbles" && near(x, y, "dirt", false)) return ["dirt"];
    return null;
  });
}

let made = null;
/** The cove as a battle map (battlemap.drawCorners draws its ground, as glyphcave.js trailMap). */
export function coveMap(gate = false) {
  const fresh = redone();
  if (made && made.gate === !!gate && made.fresh === fresh) return made;
  const cols = COVE_COLS;
  const tiles = [];
  for (const row of COVE) for (const ch of row) tiles.push(COVE_LETTERS[ch] || "grass");
  if (gate) for (const [x, y] of GATE.path) tiles[y * cols + x] = "dirt"; // (prototype "adventure": the path on down to the gate)
  if (fresh) tiles[7 * cols + 9] = "grass"; // (the short lane to the stand's old place)
  const propTiles = tiles.map(() => null);
  const props = (fresh ? [...COVE_PROPS.map((p) => ({ ...p, ...MOVED[`${p.id},${p.x},${p.y}`] })), ...ADDED] : COVE_PROPS).map((p) => ({ ...p, w: p.w || 1 }));
  for (const p of props) for (let k = 0; k < p.w; k++) propTiles[p.y * cols + p.x + k] = p.id;
  made = {
    seed: "cove", seedNum: 20261129, theme: "village", cols, rows: COVE.length, width: cols * TILE, height: H, base: "grass",
    light: "day", tiles, propTiles, under: groundUnder(tiles, cols), props: props.sort((a, b) => a.y - b.y || a.x - b.x),
    decals: COVE_DECALS, ornaments: [], hazards: [], secrets: [], roofs: [], gate: !!gate, fresh,
  };
  return made;
}

const COVE_WALKABLE = new Set(["grass", "dirt", "flowers", "tall_grass", "sand", "bridge", "cobbles"]); // (no water: the bridge crosses the stream)
/** Whether a point is under a piece's foot (its picture's bottom `block` px, less 3 px each side). */
const underPiece = (x, y, life = false) => covePieces().some((p) => p.block && (!p.life || life) && x >= p.x - p.w / 2 + 3 && x <= p.x + p.w / 2 - 3 && y >= p.y - p.block && y <= p.y);
/** Whether a point is under the gate's wall or its post (their bottom 6 px). */
const underGate = (x, y) => y >= H - 6 && (GATE.wall.some(([c]) => x >= c * TILE && x < (c + 1) * TILE) || Math.abs(x - GATE.post.x) <= 6);
/** The grid squares (room.js cells over COVE_WALK) the creature can't walk on: the water, the props' feet, the houses';
 * with the gate (prototype "adventure"), its wall's and post's feet. */
export function coveBlocked(cellKeyOf, extra = new Set(), gate = false, life = false) {
  const out = new Set(extra);
  const m = coveMap(gate);
  for (let y = COVE_WALK.y0; y <= COVE_WALK.y1; y += 2) {
    for (let x = COVE_WALK.x0; x <= COVE_WALK.x1; x += 2) {
      const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE), i = ty * m.cols + tx;
      if (!COVE_WALKABLE.has(m.tiles[i]) || m.propTiles[i] || underPiece(x, y, life) || (gate && underGate(x, y))) out.add(cellKeyOf({ x, y }));
    }
  }
  return out;
}
/** Where the creature stands to look at the fish stall (at its front left corner: the crate and sacks lie in front of it). */
export const STALL_FRONT = { x: 150, y: 128 };
/** Where that is now: with the new layout on the stones before its counter. */
export const stallFront = () => (redone() ? { x: 150, y: 76 } : STALL_FRONT);
/** What a tap in the cove means: "up" (back to the village: the top of the path), "lighthouse", "gate" (with the gate,
 * prototype "adventure": its leaves, post or sign), "stall" (with `life`, prototype "cove_life": the fish stall), or "ground". */
export function tapCove(x, y, gate = false, life = false) {
  const st = life && covePieces().find((p) => p.id === "fish_stall");
  if (st && Math.abs(x - st.x) <= st.w / 2 && y >= st.y - st.h && y <= st.y + 2) return { kind: "stall" }; // (prototype "cove_life")
  if (x >= 2 * TILE && x <= 5 * TILE && y <= 22) return { kind: "up" };
  if (gate && ((x >= GATE.x0 && x <= GATE.x1 && y >= H - 30) || (Math.abs(x - GATE.post.x) <= 8 && y >= H - 32) || (Math.abs(x - GATE.sign.x) <= 8 && y >= GATE.sign.foot - 30 && y <= GATE.sign.foot))) return { kind: "gate" };
  const r = LIGHTHOUSE.rect;
  if (x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]) return { kind: "lighthouse" };
  return { kind: "ground" };
}
