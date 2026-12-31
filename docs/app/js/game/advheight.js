// Adventure's high ground (prototype "adv_high_ground"; the owner, 2026-12-23: "I want real verticality, cliffs and
// hills in some, in other maps entirely new floors"). This file is the cliffs and hills: the rules, no screen code.
//
// A hill is a patch of an area's own ground raised one level: its middle keeps the ground it had (grass stays grass),
// a ring of cliff runs all round it, and one or two ramps cut the ring. A big hill carries a second, smaller one on
// its top (two levels up). What a level means:
//   - walking: nobody walks through a cliff; the way up is a ramp. (Floaters drift over it, as over a fence, and so do
//     foes that fly.) A cliff tile is the map's own "fence" ground, which already means exactly that to the path
//     finder, to foes and to shots (they pass over), so no map rule had to change; `level` says which fences are cliff.
//   - jumping: a jump never goes UP a level (the cliff stops it as a wall would) unless the Ivy mitts are held; it
//     always goes DOWN: off the edge and onto the ground below. Walking into the edge from the top for a moment hops
//     down by itself (advbattle.js).
//   - attacks: a foe's LOW attack stays on the level it was made on and misses a creature on another, unless it is the
//     kind that flies (a dart, a bolt, a jet: advfoemoves.js attackCrosses); a HIGH attack reaches every level.
//   - foes: walkers go round by a ramp to climb, and drop off an edge to come down (one way); far attackers like to
//     stand on a hill and stay there while the creature is below.
// The pictures are stand-ins drawn by code (adventure-draw.js) until the art chat draws the cliff tiles; the notes'
// art brief has the list.
//
//   layHigh(map, start, open, plan, T, opts) -> high | null     levelAt(high, x, y)     rampAt(high, x, y)
//   layFixed(map, rects) -> high | null (a map laid out by hand)
//   reaches(high, lvA, rampA, lvB, rampB)               edgeAhead(high, x, y, dir)
//   hillPiece(low, tall, x, y), hillPieces(high): which cliff picture each raised tile is
//
// 2026-12-24 (the owner: every level's art and height at once; "real verticality"). A hill's south side is now a
// FACE two tiles tall (three in High pass), not one: the bottom two or three rows of the hill are rock nobody stands
// on, and the way up from the south is a stair through the whole face. Low terraces keep a face of one tile. Its
// north, west and east edges stay one tile. Outlines are stepped and uneven (rectangles joined, every step two tiles
// or more), and seven areas have hills, each its own shape (HIGH_AREAS). The cliffs have their own pictures by set
// (CLIFF_SET, CLIFF_PIECES, CLIFF_READY); which picture goes where is hillPiece, the one rule both artists' sets follow.

/** Which areas get hills. A row: `parts` rectangles [x, y, w, h] (tiles, from the shape's own corner) joined into one
 * outline, face rows and all; `face` how many tiles tall its south face is (2; 3 a cliff that matters; 1 a low
 * terrace); `near` where it would like to be (shares of the map); `ramps` the ways up it wants, each a side ("s": a
 * stair through the face, "n": a ramp over the back edge) and how far along the shape's box (a share); `tops` what
 * stands on it, one level up, in the same coordinates; `away` tiles to keep from open water; `soft` it may stand on
 * slow ground; `ground` what its top becomes; `prize` what waits up there ("letters": loose letters; "satchel": one
 * of the area's own satchels is put there, none is added); `or` a smaller shape to try where this one finds no
 * room (it keeps the row's name, face, place and ground unless it gives its own; after the last, two small hills are
 * tried: SMALL).
 * Tried in this order, each as near its place as it fits. Every shape, turned every way it may be, is checked piece by
 * piece in tests/js/advhills.test.mjs. */
export const HIGH_AREAS = {
  willow: [ // mossy hills: one big one with a second level, smaller ones round it
    { name: "hill", parts: [[2, 0, 15, 5], [0, 2, 21, 10], [4, 10, 14, 5]], near: [0.5, 0.5], ramps: [{ side: "s", at: 0.3 }, { side: "n", at: 0.3 }],
      tops: [{ name: "top", parts: [[6, 3, 9, 7]], prize: "letters", ramps: [{ side: "s", at: 0.6 }] }],
      or: { parts: [[2, 0, 11, 4], [0, 2, 15, 11]], ramps: [{ side: "s", at: 0.25 }, { side: "n", at: 0.6 }], tops: [{ name: "top", parts: [[4, 3, 7, 5]], prize: "letters", ramps: [{ side: "s", at: 0.5 }] }],
        or: { parts: [[2, 0, 9, 4], [0, 2, 13, 7], [3, 7, 8, 4]], prize: "letters", ramps: [{ side: "s", at: 0.5 }, { side: "n", at: 0.4 }] } } },
    { name: "hill", parts: [[0, 0, 9, 7], [2, 5, 9, 5]], near: [0.25, 0.3] },
    { name: "hill", parts: [[2, 0, 8, 4], [0, 2, 8, 7]], near: [0.75, 0.7] },
    { name: "hill", parts: [[0, 0, 7, 8], [2, 2, 7, 7]], near: [0.75, 0.3] },
    { name: "hill", parts: [[2, 0, 9, 4], [0, 2, 13, 7]], near: [0.25, 0.75] },
  ],
  storm: [ // storm-beaten tors: two with a second level
    { name: "tor", parts: [[3, 0, 14, 5], [0, 2, 21, 10], [2, 10, 15, 5]], near: [0.5, 0.5], ramps: [{ side: "s", at: 0.6 }, { side: "n", at: 0.6 }],
      tops: [{ name: "top", parts: [[6, 3, 9, 7]], prize: "letters", ramps: [{ side: "s", at: 0.35 }] }],
      or: { parts: [[2, 0, 11, 4], [0, 2, 15, 11]], ramps: [{ side: "s", at: 0.75 }, { side: "n", at: 0.4 }], tops: [{ name: "top", parts: [[4, 3, 7, 5]], prize: "letters", ramps: [{ side: "s", at: 0.5 }] }],
        or: { parts: [[2, 0, 9, 4], [0, 2, 13, 7], [3, 7, 8, 4]], prize: "letters", ramps: [{ side: "s", at: 0.5 }, { side: "n", at: 0.4 }] } } },
    { name: "tor", parts: [[0, 0, 12, 6], [2, 4, 16, 12]], near: [0.25, 0.3], ramps: [{ side: "s", at: 0.75 }, { side: "n", at: 0.25 }],
      tops: [{ name: "top", parts: [[5, 6, 9, 6]], prize: "letters", ramps: [{ side: "s", at: 0.4 }] }],
      or: { parts: [[0, 0, 9, 7], [2, 5, 9, 5]] } },
    { name: "tor", parts: [[0, 0, 9, 7], [2, 5, 9, 5]], near: [0.75, 0.7] },
    { name: "tor", parts: [[2, 0, 8, 4], [0, 2, 8, 7]], near: [0.75, 0.3] },
  ],
  shore: [ // dunes and bluffs: long and low, above the tide line; the long bluff bends, a satchel at its far end
    { name: "bluff", parts: [[0, 0, 25, 7], [3, 5, 12, 3], [18, 2, 9, 12]], near: [0.5, 0.72], away: 5, prize: "satchel", ramps: [{ side: "s", at: 0.82 }, { side: "s", at: 0.3 }],
      or: { parts: [[0, 0, 19, 6], [4, 4, 11, 4]], prize: "satchel", ramps: [{ side: "s", at: 0.5 }, { side: "n", at: 0.5 }],
        or: { parts: [[0, 0, 15, 6]], prize: "satchel", ramps: [{ side: "s", at: 0.3 }, { side: "n", at: 0.7 }] } } },
    { name: "bluff", parts: [[2, 0, 19, 5], [0, 2, 14, 6]], near: [0.78, 0.5], away: 5, prize: "letters", ramps: [{ side: "s", at: 0.3 }, { side: "n", at: 0.7 }],
      or: { parts: [[0, 0, 15, 6]], prize: "letters", ramps: [{ side: "s", at: 0.7 }, { side: "n", at: 0.3 }] } },
    { name: "dune", face: 1, parts: [[2, 0, 9, 3], [0, 2, 13, 5]], near: [0.2, 0.55], away: 5, ramps: [{ side: "s", at: 0.5 }, { side: "n", at: 0.5 }] },
    { name: "dune", face: 1, parts: [[0, 0, 9, 5], [2, 3, 9, 4]], near: [0.25, 0.9], away: 5, ramps: [{ side: "s", at: 0.6 }, { side: "n", at: 0.3 }] },
    { name: "dune", face: 1, parts: [[2, 0, 9, 3], [0, 2, 13, 5]], near: [0.85, 0.88], away: 5, ramps: [{ side: "s", at: 0.5 }, { side: "n", at: 0.5 }] },
  ],
  pass: [ // a mountain: the one that climbs most. Three-tile cliffs, a second and a third level, and a ridge to follow
    { name: "mountain", face: 3, parts: [[5, 0, 14, 4], [3, 2, 18, 4], [0, 4, 27, 14], [4, 18, 19, 7]], near: [0.68, 0.4], ramps: [{ side: "s", at: 0.28 }, { side: "n", at: 0.6 }],
      tops: [{ name: "shoulder", face: 2, parts: [[8, 5, 11, 3], [6, 7, 15, 6], [8, 11, 11, 9]], ramps: [{ side: "s", at: 0.62 }],
        tops: [{ name: "summit", face: 2, parts: [[10, 8, 7, 7]], prize: "satchel", ramps: [{ side: "s", at: 0.45 }] }] }],
      or: { parts: [[4, 0, 9, 3], [2, 1, 13, 4], [0, 3, 19, 10], [3, 13, 12, 5]], ramps: [{ side: "s", at: 0.3 }, { side: "n", at: 0.6 }],
        tops: [{ name: "summit", face: 2, parts: [[5, 4, 8, 7]], prize: "satchel", ramps: [{ side: "s", at: 0.6 }] }],
        or: { parts: [[2, 0, 9, 4], [0, 2, 13, 9]], prize: "satchel" } } },
    { name: "ridge", face: 3, parts: [[0, 0, 7, 16], [0, 9, 24, 8]], near: [0.28, 0.6], prize: "letters", ramps: [{ side: "n", at: 0.12 }, { side: "s", at: 0.85 }],
      or: { parts: [[0, 0, 19, 8], [4, 6, 11, 3]], prize: "letters", ramps: [{ side: "s", at: 0.5 }, { side: "n", at: 0.5 }] } },
    { name: "hill", parts: [[2, 0, 9, 4], [0, 2, 13, 8]], near: [0.2, 0.2], prize: "letters" },
    { name: "hill", parts: [[0, 0, 9, 7], [2, 5, 9, 5]], near: [0.82, 0.82] },
  ],
  ember: [ // lava terraces: steps, each face above the last, the stairs zigzagging from one to the next
    { name: "terrace", parts: [[0, 0, 21, 14], [3, 12, 15, 4]], near: [0.3, 0.32], ramps: [{ side: "s", at: 0.3 }],
      tops: [{ name: "step", parts: [[2, 2, 17, 8]], prize: "satchel", ramps: [{ side: "s", at: 0.7 }] }],
      or: { parts: [[0, 0, 15, 11], [3, 9, 10, 4]], ramps: [{ side: "s", at: 0.4 }], tops: [{ name: "step", parts: [[2, 2, 11, 6]], prize: "satchel", ramps: [{ side: "s", at: 0.6 }] }],
        or: { parts: [[0, 0, 13, 12]], ramps: [{ side: "s", at: 0.25 }], tops: [{ name: "step", parts: [[2, 2, 9, 5]], prize: "satchel", ramps: [{ side: "s", at: 0.7 }] }] } } },
    { name: "terrace", parts: [[2, 0, 15, 4], [0, 2, 19, 11]], near: [0.72, 0.72], ramps: [{ side: "s", at: 0.7 }],
      tops: [{ name: "step", parts: [[3, 4, 13, 6]], prize: "letters", ramps: [{ side: "s", at: 0.35 }] }],
      or: { parts: [[0, 0, 13, 12]], ramps: [{ side: "s", at: 0.75 }], tops: [{ name: "step", parts: [[2, 2, 9, 5]], prize: "letters", ramps: [{ side: "s", at: 0.3 }] }] } },
    { name: "shelf", face: 1, parts: [[0, 0, 13, 5], [2, 3, 9, 4]], near: [0.75, 0.25], ramps: [{ side: "s", at: 0.5 }, { side: "n", at: 0.3 }] },
    { name: "shelf", face: 1, parts: [[2, 0, 9, 3], [0, 2, 13, 5]], near: [0.25, 0.82], ramps: [{ side: "s", at: 0.5 }, { side: "n", at: 0.5 }] },
  ],
  mistmere: [ // dry knolls in the marsh: small, many, one level; their tops are dry grass in the mud. The small ones are low
    { name: "knoll", parts: [[2, 0, 9, 4], [0, 2, 13, 8]], near: [0.5, 0.75], soft: true, ground: "grass", prize: "satchel" },
    { name: "knoll", parts: [[0, 0, 9, 7], [2, 5, 9, 5]], near: [0.2, 0.3], soft: true, ground: "grass", prize: "letters" },
    { name: "knoll", face: 1, parts: [[2, 0, 7, 3], [0, 2, 11, 5]], near: [0.8, 0.25], soft: true, ground: "grass", ramps: [{ side: "s", at: 0.5 }] },
    { name: "knoll", face: 1, parts: [[0, 0, 7, 5], [2, 3, 7, 4]], near: [0.22, 0.8], soft: true, ground: "grass", ramps: [{ side: "s", at: 0.6 }] },
    { name: "knoll", parts: [[2, 0, 8, 4], [0, 2, 8, 7]], near: [0.82, 0.7], soft: true, ground: "grass", prize: "letters" },
    { name: "knoll", face: 1, parts: [[2, 0, 7, 3], [0, 2, 11, 5]], near: [0.6, 0.2], soft: true, ground: "grass", ramps: [{ side: "n", at: 0.5 }] },
  ],
  fort: [ // ramparts climbed by stairs: wall walks, built square, long and narrow, outside the moat; bastions in the yard
    { name: "wall_walk", parts: [[0, 0, 6, 24]], near: [0.07, 0.5], prize: "satchel", ramps: [{ side: "s", at: 0.5 }, { side: "n", at: 0.5 }],
      or: { parts: [[0, 0, 6, 16]], prize: "satchel", or: { parts: [[0, 0, 5, 16]], prize: "satchel" } } },
    { name: "wall_walk", parts: [[0, 0, 6, 24]], near: [0.93, 0.5], prize: "letters", ramps: [{ side: "s", at: 0.5 }, { side: "n", at: 0.5 }],
      or: { parts: [[0, 0, 6, 16]], prize: "letters", or: { parts: [[0, 0, 5, 16]], prize: "letters" } } },
    { name: "bastion", parts: [[0, 0, 13, 7], [0, 5, 5, 4]], near: [0.63, 0.63], prize: "letters", ramps: [{ side: "s", at: 0.7 }, { side: "n", at: 0.4 }], or: { parts: [[0, 0, 9, 7]] } },
    { name: "bastion", parts: [[0, 0, 13, 6]], near: [0.63, 0.36], ramps: [{ side: "s", at: 0.3 }], or: { parts: [[0, 0, 9, 6]] } },
    { name: "bastion", parts: [[0, 0, 9, 7]], near: [0.36, 0.66], ramps: [{ side: "s", at: 0.5 }] },
  ],
};
/** What a row falls back on when none of its own shapes finds room: a small hill, then a smaller one. */
const SMALL = [{ parts: [[2, 0, 8, 4], [0, 2, 8, 7]] }, { parts: [[0, 0, 9, 7]] }];
export const CLIFF = "fence"; // (the map's own ground that blocks walking but not attacks; see above)
/** The tallest a face may be, in tiles. */
export const FACE_MAX = 3;

/** Which cliff pictures an area's hills are drawn with: web/game-art/adventure/cliffs/<set>_<name>.png. */
export const CLIFF_SET = { willow: "willow", storm: "meadow", shore: "shore", pass: "snow", ember: "volcanic", mistmere: "marsh", fort: "rampart" };
/** A full set's pictures and each one's size in px (the art brief's sections 7 and 10). `face` and the three rows of a
 * tall face hold 4 variants side by side (or 8: 128 px wide, the rampart's), `rim_n` 2, `rim_w` and `rim_e` 2 stacked;
 * a ramp or a stair row is its two tiles in one picture. */
export const CLIFF_PIECES = {
  face_top: [64, 16], face_mid: [64, 16], face_foot: [64, 16],
  face_top_end_w: [16, 16], face_top_end_e: [16, 16], face_mid_end_w: [16, 16], face_mid_end_e: [16, 16], face_foot_end_w: [16, 16], face_foot_end_e: [16, 16],
  ramp_s_top: [32, 16], ramp_s_mid: [32, 16], ramp_s_foot: [32, 16],
  face: [64, 16], face_end_w: [16, 16], face_end_e: [16, 16], corner_sw: [16, 16], corner_se: [16, 16], ramp_s: [32, 16],
  rim_n: [32, 16], rim_w: [16, 32], rim_e: [16, 32], corner_nw: [16, 16], corner_ne: [16, 16],
  inner_nw: [16, 16], inner_ne: [16, 16], inner_sw: [16, 16], inner_se: [16, 16], ramp_n: [32, 16],
  shadow_s: [16, 10], shadow_e: [6, 16],
};
/** Pictures a set may have besides: side ramps (a terrace of one tile only), the ground on the hill (`top`: 4 variants;
 * `top_tint`: one tile; with neither, the top gets a light wash), a stair four tiles wide through a tall face (the
 * temple's: `stair_s_top`, `stair_s_foot`), and the temple's carved spiral, laid once on its paving (`top_spiral`). */
export const CLIFF_EXTRAS = { ramp_w: [16, 32], ramp_e: [16, 32], top: [64, 16], top_tint: [16, 16], stair_s_top: [64, 16], stair_s_mid: [64, 16], stair_s_foot: [64, 16], top_spiral: [16, 16] };
const FULL = Object.keys(CLIFF_PIECES);
/** The sets whose pictures are in the game, and which pictures each has. A set not named here is never asked for (a
 * picture that is not there would be asked for again and again), and its hills keep the plain stand-in; a tile whose
 * picture a set lacks keeps it too. To switch a finished set on, add its row; tests/js/advhills.test.mjs checks its
 * files and their sizes. The green sets' middle row (face_mid, ramp_s_mid) was laid out for an older willow only: no
 * level of theirs has a face over two tiles (a test holds it), so it is never asked for; look at it before one does.
 * The temple's set (Cíbola's terraces) has its own pieces only: tall faces, a stair four tiles wide, side stairs,
 * and no one-tile face. */
export const CLIFF_READY = {
  willow: [...FULL, "ramp_w", "ramp_e", "top", "top_tint"],
  meadow: [...FULL, "ramp_w", "ramp_e", "top", "top_tint"],
  shore: [...FULL, "ramp_w", "ramp_e", "top", "top_tint"],
  snow: [...FULL, "ramp_w", "ramp_e", "top", "top_tint"],
  volcanic: [...FULL, "ramp_w", "ramp_e", "top", "top_tint"],
  rampart: [...FULL, "ramp_w", "ramp_e", "top", "top_tint"],
  marsh: [...FULL, "ramp_w", "ramp_e", "top", "top_tint"],
  temple: ["corner_nw", "corner_ne", "rim_n", "rim_w", "rim_e", "inner_nw", "inner_ne", "inner_sw", "inner_se",
    "face_top", "face_top_end_w", "face_top_end_e", "face_mid", "face_mid_end_w", "face_mid_end_e", "face_foot", "face_foot_end_w", "face_foot_end_e",
    "stair_s_top", "stair_s_mid", "stair_s_foot", "ramp_w", "ramp_e", "top", "top_spiral", "shadow_s", "shadow_e"],
};
export const cliffFile = (set, name) => `adventure/cliffs/${set}_${name}.png`;
/** Every cliff picture a map's hills will ask for. */
export const cliffFiles = (high) => [...new Set((high.hills || []).map((h) => cliffSetOf(high, h)))].flatMap((set) => (CLIFF_READY[set] || []).map((n) => cliffFile(set, n)));
/** The set a hill is drawn with: the area's (`high.set`), or Cíbola's own (advcanyon.js names its hills): `temple` for
 * its temple's terraces, `canyon` for its ledges and rim. */
export const cliffSetOf = (high, hill) => (hill && hill.name ? (/^temple/.test(hill.name) ? "temple" : "canyon") : (high && high.set) || null);

/**
 * Which picture a tile of a hill is. `low(x, y)`: whether that tile is lower than the hill (off it); `tall`: how many
 * tiles its south face is. One rule for every set (both artists' tables, cliffs_green and hills_wild, say the same):
 *
 * A FACE tile has lower ground one to `tall` tiles straight south of it; every other tile of the hill is GROUND.
 *   tall face: face_top / face_mid / face_foot by how far down the lower ground is (`tall` tiles: top; one: foot).
 *     A side is OPEN beside lower ground, or beside a face that ends further north (it stands behind): then
 *     ..._end_w or ..._end_e. Beside ground, or a face that ends further south, the plain piece, variant x % n in
 *     every row (the clefts run on; n: how many its sheet holds, 4, or 8 for the rampart: `v` is x % 8).
 *   one-tile face: open on the west: face_end_w where the tile to the south-east is lower too (the south face starts
 *     here), corner_sw where the hill goes on further south one tile inward; east the same way round; else face,
 *     variant (3x + y) % n.
 *   ground, the first that fits ("low" to the west or east: off the hill, or a face's mid or foot row there):
 *     north off the hill: corner_nw if west is low, corner_ne if east is low, else rim_n (x % 2)
 *     west low: rim_w (y % 2); east low: rim_e (y % 2)
 *     the west neighbour is a face's top row (or a one-tile face): inner_sw; the east one: inner_se (the lip turns)
 *     only the north-west tile off the hill: inner_nw; the north-east: inner_ne
 *     else top (one of its four tiles, "0130213102310120"[(5x + 7y) % 16]): the only tile a creature stands on
 * Returns {name, v, row} (`row`: 0 ground, 1 a face's top row, 2 mid, 3 foot, 4 a one-tile face), or null for a tile
 * no picture fits: a face one tile wide, a tile with lower ground on two opposite sides, a face with nothing above it.
 */
const TOP_SPREAD = "0130213102310120";
export function hillPiece(low, tall, x, y) {
  const drop = (X, Y) => { for (let k = 1; k <= tall; k++) if (low(X, Y + k)) return k; return 0; };
  const d = drop(x, y);
  if (d) {
    if (low(x, y - 1)) return null;
    if (tall === 1) {
      const w = low(x - 1, y), e = low(x + 1, y);
      if (w && e) return null;
      if (w) return { name: low(x + 1, y + 1) ? "face_end_w" : "corner_sw", v: 0, row: 4 };
      if (e) return { name: low(x - 1, y + 1) ? "face_end_e" : "corner_se", v: 0, row: 4 };
      return { name: "face", v: (x * 3 + y) & 7, row: 4 };
    }
    const open = (X) => { if (low(X, y)) return true; const dn = drop(X, y); return dn > 0 && dn < d; };
    const w = open(x - 1), e = open(x + 1);
    if (w && e) return null;
    const row = d === tall ? "top" : d === 1 ? "foot" : "mid";
    return { name: `face_${row}${w ? "_end_w" : e ? "_end_e" : ""}`, v: x & 7, row: d === tall ? 1 : d === 1 ? 3 : 2 };
  }
  // ground: what lies west and east of it: "off" the hill, a face's "wall" (mid, foot), a face's "lip" (top row), or ground
  const beside = (X) => { if (low(X, y)) return "off"; const dn = drop(X, y); return !dn ? "ground" : tall === 1 || dn === tall ? "lip" : "wall"; };
  const W = beside(x - 1), E = beside(x + 1), wLow = W === "off" || W === "wall", eLow = E === "off" || E === "wall";
  if (wLow && eLow) return null;
  if (low(x, y - 1)) {
    if (W === "lip" || E === "lip") return null;
    return wLow ? { name: "corner_nw", v: 0, row: 0 } : eLow ? { name: "corner_ne", v: 0, row: 0 } : { name: "rim_n", v: x & 1, row: 0 };
  }
  if (wLow) return E === "lip" ? null : { name: "rim_w", v: y & 1, row: 0 };
  if (eLow) return W === "lip" ? null : { name: "rim_e", v: y & 1, row: 0 };
  if (W === "lip" && E === "lip") return null;
  if (W === "lip") return { name: "inner_sw", v: 0, row: 0 };
  if (E === "lip") return { name: "inner_se", v: 0, row: 0 };
  const nw = low(x - 1, y - 1), ne = low(x + 1, y - 1);
  if (nw && ne) return null;
  if (nw) return { name: "inner_nw", v: 0, row: 0 };
  if (ne) return { name: "inner_ne", v: 0, row: 0 };
  return { name: "top", v: +TOP_SPREAD[(x * 5 + y * 7) & 15], row: 0 };
}

/** What each raised tile is, for the pictures and the mini-map: 1 a hill's top, 2 a cliff with lower ground to its
 * south (a face's foot), 3 any other cliff, 4 a ramp; `side`: which of its sides look out on lower ground (N 1, E 2,
 * S 4, W 8). */
function kinds(map, level, ramp, T) {
  const { cols, rows, tiles } = map;
  const kind = new Uint8Array(cols * rows), side = new Uint8Array(cols * rows);
  for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) {
    const i = y * cols + x, lv = level[i];
    if (!lv) continue;
    let bits = 0;
    [[0, -1, 1], [1, 0, 2], [0, 1, 4], [-1, 0, 8]].forEach(([dx, dy, b]) => { if (level[(y + dy) * cols + x + dx] < lv) bits |= b; });
    side[i] = bits;
    kind[i] = ramp[i] ? 4 : tiles[i] !== CLIFF ? 1 : bits & 4 ? 2 : 3;
  }
  return { cols, rows, T, level, ramp, kind, side };
}

/** A row's tiles in a frame W x H (its own box, or for a top its hill's), turned over as its hill was: 1 where it is. */
function gridOf(entry, W, H, flipX) {
  const g = new Uint8Array(W * H);
  for (const [px, py, pw, ph] of entry.parts) for (let y = py; y < py + ph; y++) for (let x = px; x < px + pw; x++) {
    if (x < 0 || y < 0 || x >= W || y >= H) continue;
    g[y * W + (flipX ? W - 1 - x : x)] = 1;
  }
  return g;
}
const boxOf = (entry) => ({ W: Math.max(...entry.parts.map((p) => p[0] + p[2])), H: Math.max(...entry.parts.map((p) => p[1] + p[3])) });
const faceOf = (entry) => Math.max(1, Math.min(FACE_MAX, entry.face || 2));

/**
 * The makers' shared part: one hill's tiles on the map. `cells`: [[x, y]], already at `lv` in `level`. Marks its cliff
 * (every tile but those hillPiece calls "top") and cuts its ramps. `wants`: [{side, x, y}] (a side and the tile it
 * should be near); `fixed`: [{side, x, y}] the ramps' first tiles, for a map laid out by hand (cut as given).
 * `open1(x, y)`: ground outside it a ramp may come down on. `strict`: every tile must have a picture, and a tall
 * face's every run be two tiles wide or more; else null and nothing changed.
 * Returns the ramps cut: [{x, y (px: the middle of its first row), tx, ty (its first tile: the west one of a stair's
 * top row), dx, dy (the way down), len (tiles long: a stair through a tall face)}], or null.
 */
function shapeHill(map, level, ramp, cells, lv, tall, { wants = [], open1 = null, strict = true, ground = null, fixed = null } = {}) {
  const { cols, rows, tiles } = map, at = (x, y) => y * cols + x;
  const low = (x, y) => x < 0 || y < 0 || x >= cols || y >= rows || level[at(x, y)] < lv;
  const piece = new Map();
  for (const [x, y] of cells) {
    const p = hillPiece(low, tall, x, y);
    if (!p && strict) return null;
    piece.set(at(x, y), p || { name: null, v: 0, row: 0 });
  }
  const nameAt = (x, y) => { const p = piece.get(at(x, y)); return p ? p.name : undefined; };
  if (strict && tall > 1) for (const [x, y] of cells) { // a face's foot never stands alone: a run is two tiles or more
    if (piece.get(at(x, y)).row !== 3) continue;
    const foot = (X) => { const q = piece.get(at(X, y)); return !!q && q.row === 3; };
    if (!foot(x - 1) && !foot(x + 1)) return null;
  }
  for (const [x, y] of cells) {
    if (nameAt(x, y) !== "top") tiles[at(x, y)] = CLIFF;
    else if (ground) tiles[at(x, y)] = ground;
  }
  const T = 16, out = [];
  const stands = (x, y) => nameAt(x, y) === "top" && !ramp[at(x, y)];
  const lands = (x, y) => x >= 1 && y >= 1 && x < cols - 1 && y < rows - 1 && level[at(x, y)] === lv - 1 && tiles[at(x, y)] !== CLIFF && !ramp[at(x, y)] && (!open1 || lv > 1 || open1(x, y));
  /** The ramp whose first tile (the west one, or the north one) is (x, y) on `side`, or null: its tiles, top row first. */
  const rampHere = (side, x, y, asked) => {
    if (side === "s") { // through the whole face: two tiles wide, `tall` long, plain face all the way down
      const names = tall > 1 ? ["face_top", ...(tall > 2 ? ["face_mid"] : []), "face_foot"] : ["face"], run = [];
      for (let k = 0; k < names.length; k++) for (const X of [x, x + 1]) { if ((nameAt(X, y + k) !== names[k] && !asked) || ramp[at(X, y + k)]) return null; run.push([X, y + k]); }
      if (!asked) for (const X of [x, x + 1]) if (!stands(X, y - 1) || !lands(X, y + tall) || !lands(X, y + tall + 1)) return null;
      return { cells: run, dx: 0, dy: 1, len: tall, in: [x, y - 1] };
    }
    if (side === "n") {
      if (!asked) for (const X of [x, x + 1]) if (nameAt(X, y) !== "rim_n" || ramp[at(X, y)] || !stands(X, y + 1) || !lands(X, y - 1) || !lands(X, y - 2)) return null;
      return { cells: [[x, y], [x + 1, y]], dx: 0, dy: -1, len: 1, in: [x, y + 1] };
    }
    if (!asked) return null; // (a side ramp: only where a map laid out by hand asks for one)
    const dx = side === "e" ? 1 : -1;
    return { cells: [[x, y], [x, y + 1]], dx, dy: 0, len: 1, in: [x - dx, y] };
  };
  const cut = (r) => {
    for (const [X, Y] of r.cells) { tiles[at(X, Y)] = r.dx ? tiles[at(r.in[0], Y)] : tiles[at(X, r.in[1])]; ramp[at(X, Y)] = 1; } // (each takes the ground just inside it)
    const [x, y] = r.cells[0];
    out.push({ x: (x + 1) * T, y: (y + (r.dx ? 1 : 0.5)) * T, tx: x, ty: y, dx: r.dx, dy: r.dy, len: r.len });
  };
  if (fixed) { for (const f of fixed) { const r = rampHere(f.side, f.x, f.y, true); if (r) cut(r); } return out; }
  const cand = [];
  for (const [x, y] of cells) for (const side of ["s", "n"]) if (rampHere(side, x, y, false)) cand.push({ side, x, y });
  for (const [k, want] of wants.entries()) {
    let best = null, bd = Infinity;
    for (const c of cand) {
      if (out.some((q) => Math.max(Math.abs(q.tx - c.x), Math.abs(q.ty - c.y)) < 4) || !rampHere(c.side, c.x, c.y, false)) continue;
      if (c.side !== want.side && (k > 0 || out.length)) continue; // (the first way up may end up on another side; a second is cut only where it was wanted)
      const d = Math.hypot(c.x + 0.5 - want.x, c.y - want.y) + (c.side !== want.side ? 1000 : 0);
      if (d < bd) { bd = d; best = c; }
    }
    if (best) cut(rampHere(best.side, best.x, best.y, false));
  }
  return out;
}

/**
 * Lay the hills of `plan` on `map` (its tiles changed in place: give it a copy). `open(tx, ty)`: plain dry ground that
 * may be built on. `start`: where the team steps in (kept clear by 6 tiles). No random draws: each hill takes the free
 * place nearest where it would like to be, turned over left to right where that fits sooner, so nothing else in the
 * area moves by chance. A hill is kept only when every tile of it has a picture (hillPiece), it has a way up, and
 * nothing that could be walked to before is cut off by it. `opts`: `walk(tx, ty)` ground that can be walked (left out:
 * that is not checked); `soft(tx, ty)` ground a row marked `soft` may also stand on; `wet(tx, ty)` open water (for
 * `away`).
 * Returns {cols, rows, T, level, ramp, kind, side, tall (each raised tile's face height), owner (its hill's id),
 * hills: [{id, lv, x0, y0, w, h (its box, face and all), x, y (a place to stand on it), ramps, shape, face, prize, on
 * (the hill it stands on)}]}, or null when none fitted.
 */
export function layHigh(map, start, open, plan, T = 16, opts = null) {
  const o = opts || {};
  const { cols, rows, tiles } = map, n = cols * rows;
  const level = new Uint8Array(n), ramp = new Uint8Array(n), owner = new Uint8Array(n), tall = new Uint8Array(n);
  const hills = [];
  const at = (x, y) => y * cols + x;
  const sx = Math.floor(start.x / T), sy = Math.floor(start.y / T);
  let dry = null; // (steps from open water, counted once, out to 12)
  const fromWater = (i) => {
    if (!o.wet) return 99;
    if (!dry) {
      dry = new Uint8Array(n).fill(99);
      let edge = [];
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (o.wet(x, y)) { dry[at(x, y)] = 0; edge.push(at(x, y)); }
      for (let d = 1; d <= 12 && edge.length; d++) {
        const next = [];
        for (const j of edge) { const x = j % cols, y = (j - x) / cols; for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = at(x + ox, y + oy); if (x + ox >= 0 && y + oy >= 0 && x + ox < cols && y + oy < rows && dry[k] === 99) { dry[k] = d; next.push(k); } } }
        edge = next;
      }
    }
    return dry[i];
  };
  const reachNow = () => { // every tile that can be walked to from where the team steps in (tiles only: what stands on them is not asked)
    const seen = new Uint8Array(n);
    if (!o.walk || !o.walk(sx, sy)) return seen;
    const todo = [at(sx, sy)]; seen[todo[0]] = 1;
    while (todo.length) {
      const i = todo.pop(), x = i % cols, y = (i - x) / cols;
      for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = x + ox, Y = y + oy;
        if (X < 0 || Y < 0 || X >= cols || Y >= rows || seen[at(X, Y)] || !o.walk(X, Y)) continue;
        seen[at(X, Y)] = 1; todo.push(at(X, Y));
      }
    }
    return seen;
  };
  let reach = o.walk ? reachNow() : null;
  // (the spots tried for a hill are many and the map stays as it is between them: its shape and which tiles are open are
  // each worked out once)
  const shapes = new Map();
  const shapeOf = (entry, W, H, flipX) => { let l = shapes.get(entry); if (!l) shapes.set(entry, (l = [])); const k = flipX ? 1 : 0; return l[k] || (l[k] = cellsAt(gridOf(entry, W, H, flipX), W, H, 0, 0)); };
  let said = [new Int8Array(n), new Int8Array(n)];
  const forget = () => { said = [new Int8Array(n), new Int8Array(n)]; };
  /** fits() for a shape's tiles moved by (x0, y0), at the first level. */
  const fitsAt = (cells, x0, y0, entry) => {
    const soft = entry.soft && o.soft, may = soft ? o.soft : open, m = said[soft ? 1 : 0];
    for (const [cx, cy] of cells) {
      const x = x0 + cx, y = y0 + cy;
      if (x < 3 || y < 3 || x >= cols - 3 || y >= rows - 3) return false;
      for (let j = at(x, y) - cols - 1, r = 0; r < 3; r++, j += cols - 3) for (let k = 0; k < 3; k++, j++) if (level[j] || ramp[j]) return false;
      const i = at(x, y); if (!m[i]) m[i] = may(x, y) ? 1 : 2;
      if (m[i] === 2 || Math.max(Math.abs(x - sx), Math.abs(y - sy)) < 6) return false;
      if (entry.away && fromWater(i) < entry.away) return false;
    }
    return true;
  };
  const cellsAt = (g, W, H, x0, y0) => { const out = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (g[y * W + x]) out.push([x0 + x, y0 + y]); return out; };
  const fits = (cells, lv, entry) => {
    const may = entry.soft && o.soft ? o.soft : open;
    for (const [x, y] of cells) {
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const X = x + dx, Y = y + dy;
        if (X < 2 || Y < 2 || X >= cols - 2 || Y >= rows - 2) return false;
        const i = at(X, Y);
        if (level[i] !== lv - 1 || ramp[i] || (lv > 1 && tiles[i] === CLIFF)) return false; // (on the level below, off its cliff and its ramps)
      }
      if (lv === 1 && (!may(x, y) || Math.max(Math.abs(x - sx), Math.abs(y - sy)) < 6)) return false; // (plain ground, clear of where the team steps in)
      if (lv === 1 && entry.away && fromWater(at(x, y)) < entry.away) return false;
    }
    return true;
  };
  const save = () => ({ tiles: tiles.slice(), level: level.slice(), ramp: ramp.slice(), owner: owner.slice(), tall: tall.slice(), hills: hills.length });
  const back = (k) => { for (let j = 0; j < n; j++) tiles[j] = k.tiles[j]; level.set(k.level); ramp.set(k.ramp); owner.set(k.owner); tall.set(k.tall); hills.length = k.hills; };
  /** One row and what stands on it, at (x0, y0) of a frame W x H, turned as given; false when it could not be built
   * (the caller puts the map back from its copy). */
  const build = (entry, W, H, x0, y0, flipX, lv, parent) => {
    const cells = cellsAt(gridOf(entry, W, H, flipX), W, H, x0, y0);
    if (!cells.length || !fits(cells, lv, entry)) return false;
    const id = hills.length + 1, face = faceOf(entry);
    for (const [x, y] of cells) { const i = at(x, y); level[i] = lv; owner[i] = id; tall[i] = face; }
    let bx0 = cols, by0 = rows, bx1 = 0, by1 = 0;
    for (const [x, y] of cells) { bx0 = Math.min(bx0, x); by0 = Math.min(by0, y); bx1 = Math.max(bx1, x); by1 = Math.max(by1, y); }
    const first = sy < (by0 + by1) / 2 && Math.abs(sy - (by0 + by1) / 2) >= Math.abs(sx - (bx0 + bx1) / 2) / 2 ? "n" : "s"; // (a plain hill: its first way up is the stair in its face, unless the team steps in north of it)
    const wants = (entry.ramps || [{ side: first, at: 0.5 }, { side: first === "s" ? "n" : "s", at: 0.5 }])
      .map((r) => ({ side: r.side, x: x0 + (flipX ? 1 - r.at : r.at) * (W - 1), y: r.side === "n" ? by0 : by1 - face + 1 }));
    const ramps = shapeHill(map, level, ramp, cells, lv, face, { wants, open1: entry.soft && o.soft ? o.soft : open, ground: entry.ground || null });
    if (!ramps || !ramps.length) return false;
    const hill = { id, lv, x0: bx0, y0: by0, w: bx1 - bx0 + 1, h: by1 - by0 + 1, x: 0, y: 0, ramps, shape: entry.name || "hill", face, ...(entry.prize ? { prize: entry.prize } : {}), ...(parent ? { on: parent.id } : {}) };
    hills.push(hill);
    for (const top of entry.tops || []) { const k = save(); if (!build(top, W, H, x0, y0, flipX, lv + 1, hill)) back(k); } // (a top that finds no room is left out; its hill stays)
    // where to stand on it: the tile of its own level nearest the middle of them all
    const own = cells.filter(([x, y]) => level[at(x, y)] === lv && tiles[at(x, y)] !== CLIFF && !ramp[at(x, y)]);
    if (own.length < 4) return false;
    const mx = own.reduce((s, c) => s + c[0], 0) / own.length, my = own.reduce((s, c) => s + c[1], 0) / own.length;
    let best = own[0], bd = Infinity;
    for (const c of own) { const d = Math.hypot(c[0] - mx, c[1] - my); if (d < bd) { bd = d; best = c; } }
    hill.x = (best[0] + 0.5) * T; hill.y = (best[1] + 0.5) * T;
    return true;
  };
  const NEAR = [[0.5, 0.5], [0.25, 0.3], [0.75, 0.7], [0.75, 0.3], [0.25, 0.7]];
  plan.forEach((first, i) => {
    const kept = { name: first.name, face: first.face, away: first.away, soft: first.soft, ground: first.ground };
    const chain = [];
    for (let e = first; e; e = e.or) chain.push(e === first ? e : { ...kept, ...e });
    const worth = first.prize || (first.tops ? "letters" : null); // (what the row held up high waits on the small hill that stands in for it)
    for (const e of SMALL) chain.push({ ...kept, ...(worth ? { prize: worth } : {}), ...e });
    for (const entry of chain) {
      const { W, H } = boxOf(entry);
      const [fx, fy] = first.near || NEAR[i % NEAR.length];
      const cx = Math.round(cols * fx), cy = Math.round(rows * fy);
      let tries = 0, done = false;
      for (let r = 0; r <= Math.max(cols, rows) && !done && tries < 40; r++) {
        for (let k = -r; k <= r && !done && tries < 40; k++) for (const [x, y] of r ? [[cx + k, cy - r], [cx + k, cy + r], [cx - r, cy + k], [cx + r, cy + k]] : [[cx, cy]]) {
          const x0 = Math.round(x - W / 2), y0 = Math.round(y - H / 2);
          if (x0 < 3 || y0 < 3 || x0 + W > cols - 3 || y0 + H > rows - 3) continue;
          if (!hills.every((p) => p.lv !== 1 || x0 > p.x0 + p.w + 2 || p.x0 > x0 + W + 2 || y0 > p.y0 + p.h + 2 || p.y0 > y0 + H + 2)) continue;
          for (const flipX of entry.flip === false ? [false] : [false, true]) {
            if (!fitsAt(shapeOf(entry, W, H, flipX), x0, y0, entry)) continue;
            // a place it fits: build it, and keep it only if it is whole and cuts nothing off
            const keep = save(); forget();
            let good = build(entry, W, H, x0, y0, flipX, 1, null), after = null;
            if (good && reach) {
              after = reachNow();
              for (let j = 0; j < n && good; j++) if (reach[j] && !after[j] && !(tiles[j] === CLIFF && owner[j] > keep.hills)) good = false;
            }
            if (good) { if (after) reach = after; done = true; break; }
            back(keep); forget();
            tries++;
          }
          if (done) break;
        }
      }
      if (done) break;
    }
  });
  if (!hills.length) return null;
  edgeGround(map, level, ramp, owner, hills);
  return { ...kinds(map, level, ramp, T), tall, owner, hills };
}

/** A patch of other ground on a hill (a dirt trail in the snow, a sheet of ice) never runs into the hill's rock, where
 * the cliff would chop it off square: the strip of a hill's ground along its own cliffs and ramps, along the cliffs
 * of a level standing on it, and the ramps themselves take the hill's main ground, so the patch ends a tile short
 * with the rounded edge it has everywhere else, and a trail ends at the foot of the stairs. */
function edgeGround(map, level, ramp, owner, hills) {
  const { cols, rows, tiles } = map, at = (x, y) => y * cols + x;
  const main = new Map();
  for (const h of hills) {
    const count = {};
    for (let y = h.y0; y < h.y0 + h.h; y++) for (let x = h.x0; x < h.x0 + h.w; x++) {
      const i = at(x, y);
      if (owner[i] === h.id && tiles[i] !== CLIFF && !ramp[i]) count[tiles[i]] = (count[tiles[i]] || 0) + 1;
    }
    const best = Object.keys(count).sort((p, q) => count[q] - count[p] || (p < q ? -1 : 1))[0];
    if (best) main.set(h.id, best);
  }
  const rock = (x, y) => x >= 0 && y >= 0 && x < cols && y < rows && level[at(x, y)] > 0 && (tiles[at(x, y)] === CLIFF || ramp[at(x, y)]);
  const change = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = at(x, y), to = main.get(owner[i]);
    if (!level[i] || !to || tiles[i] === CLIFF || tiles[i] === to) continue;
    let edge = !!ramp[i];
    for (let dy = -1; dy <= 1 && !edge; dy++) for (let dx = -1; dx <= 1 && !edge; dx++) if ((dx || dy) && rock(x + dx, y + dy)) edge = true;
    if (edge) change.push([i, to]);
  }
  for (const [i, to] of change) tiles[i] = to;
}

/**
 * Hills at places given, for a map that is laid out by hand (Cíbola, advcanyon.js): each of `rects` is
 * {x0, y0, w, h, lv (1 or 2), cut (tiles cut off each corner, 0 for a built terrace), face (how many tiles tall its
 * south face is, 1; its box holds the face's rows), ramps: [{side: "n"|"e"|"s"|"w", at (tiles along the side to the
 * ramp's first tile), wide (2 or 4)}]}. A level 2 one must lie inside a level 1 one, a tile clear of its cliff.
 * Nothing is checked against the ground: the map's maker has left the room. The map's tiles are changed in place
 * (cliff; a ramp takes the ground just inside it). Returns what layHigh returns.
 */
export function layFixed(map, rects, T = 16) {
  const { cols, rows } = map, n = cols * rows;
  const level = new Uint8Array(n), ramp = new Uint8Array(n), owner = new Uint8Array(n), tall = new Uint8Array(n);
  const hills = [];
  const at = (x, y) => y * cols + x;
  for (const r of [...rects].sort((p, q) => p.lv - q.lv)) {
    const { x0, y0, w, h, lv } = r, cut = r.cut == null ? Math.min(2, Math.floor((Math.min(w, h) - 5) / 2)) : r.cut, face = Math.max(1, Math.min(FACE_MAX, r.face || 1));
    const inside = (x, y) => { const dx = Math.min(x - x0, x0 + w - 1 - x), dy = Math.min(y - y0, y0 + h - 1 - y); return dx >= 0 && dy >= 0 && dx + dy >= cut; };
    const hill = { id: hills.length + 1, lv, x0, y0, w, h, x: (x0 + w / 2) * T, y: (y0 + (h - face + 1) / 2) * T, ramps: [], face, ...(r.name ? { name: r.name } : {}), ...(lv === 2 ? { prize: "letters" } : {}) };
    if (lv === 2) { const on = hills.find((p) => p.lv === 1 && x0 > p.x0 && y0 > p.y0 && x0 + w < p.x0 + p.w && y0 + h < p.y0 + p.h); if (on) hill.on = on.id; }
    const cells = [];
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (inside(x, y)) { cells.push([x, y]); level[at(x, y)] = lv; owner[at(x, y)] = hill.id; tall[at(x, y)] = face; }
    const fixed = [];
    for (const rp of r.ramps || []) for (let k = 0; k < (rp.wide || 2); k += 2) { // (as pairs of tiles: each pair is one ramp to the pictures and to the foes)
      fixed.push(rp.side === "s" ? { side: "s", x: x0 + rp.at + k, y: y0 + h - face } : rp.side === "n" ? { side: "n", x: x0 + rp.at + k, y: y0 }
        : { side: rp.side, x: rp.side === "e" ? x0 + w - 1 : x0, y: y0 + rp.at + k });
    }
    hill.ramps = shapeHill(map, level, ramp, cells, lv, face, { strict: false, fixed });
    hills.push(hill);
  }
  if (!hills.length) return null;
  return { ...kinds(map, level, ramp, T), tall, owner, hills };
}

/**
 * Every raised tile's picture, for the screen and the tests: hillPieces(high).piece(tx, ty) ->
 *   null (not raised) | {name, v, row} as hillPiece gives it ("top": the hill's ground; `name` null: a tile no picture
 *   fits, the stand-in is drawn there) | for a ramp {name: "ramp_s" | "ramp_s_top" | "ramp_s_mid" | "ramp_s_foot" |
 *   "ramp_n" | "ramp_w" | "ramp_e", part: 0 | 1 (which of its two tiles: west to east, or north to south), row, and
 *   where two stairs stand side by side `wide: {name: "stair_s_...", part: 0..3}`}.
 * `shadowS`: its shadow falls on the tile south of it (a face's foot, not a ramp); `shadowE`: on the tile east of it.
 */
export function hillPieces(high) {
  const { cols, rows, level, ramp, tall } = high;
  const lvAt = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows ? 0 : level[y * cols + x]);
  const ramps = new Map();
  for (const h of high.hills) for (const r of h.ramps) {
    const side = r.dx ? (r.dx > 0 ? "e" : "w") : r.dy > 0 ? "s" : "n", len = r.len || 1;
    const twin = side === "s" && h.ramps.find((q) => q !== r && q.dy > 0 && q.ty === r.ty && Math.abs(q.tx - r.tx) === 2); // (two stairs side by side: one stair four tiles wide)
    for (let k = 0; k < len; k++) for (const part of [0, 1]) {
      const x = r.tx + (r.dx ? 0 : part), y = r.ty + (r.dx ? part : 0) + (side === "s" ? k : 0);
      const row = side !== "s" || len === 1 ? "" : k === 0 ? "_top" : k === len - 1 ? "_foot" : "_mid";
      ramps.set(y * cols + x, { name: `ramp_${side}${row}`, part, v: 0, row: len === 1 ? 4 : k === 0 ? 1 : k === len - 1 ? 3 : 2, ...(twin ? { wide: { name: `stair_s${row}`, part: part + (twin.tx < r.tx ? 2 : 0) } } : {}) });
    }
  }
  const piece = (tx, ty) => {
    if (tx < 0 || ty < 0 || tx >= cols || ty >= rows) return null;
    const i = ty * cols + tx, lv = level[i];
    if (!lv) return null;
    if (ramp[i]) return ramps.get(i) || { name: null, part: 0, v: 0, row: 0 };
    const low = (x, y) => lvAt(x, y) < lv;
    const p = hillPiece(low, (tall && tall[i]) || 1, tx, ty) || { name: null, v: 0, row: 0 };
    return { ...p, shadowS: low(tx, ty + 1), shadowE: low(tx + 1, ty) };
  };
  return { piece };
}
/** Where in its picture a piece is cut from: [sx, sy] (a tile, 16 x 16). */
export function pieceSource(p) {
  if (!p || !p.name) return null;
  if (/^(face|top)/.test(p.name) && !/_end_/.test(p.name)) return [p.v * 16, 0]; // (a face: `v` taken % how many tiles its sheet holds, by the drawer)
  if (p.name === "rim_n") return [p.v * 16, 0];
  if (p.name === "rim_w" || p.name === "rim_e") return [0, p.v * 16];
  if (/^(ramp_s|ramp_n|stair_s)/.test(p.name)) return [p.part * 16, 0];
  if (p.name === "ramp_w" || p.name === "ramp_e") return [0, p.part * 16];
  return [0, 0];
}

/**
 * The ways up the hills, for the mini-map (livebattle-ui.js paintMini): one box a stair, in tiles {x, y, w, h}: the
 * stair's own tiles and a tile more at each end, so it shows as a bright notch through the dark line of the cliff
 * and is found on a phone, where a tile of the map is under a pixel wide. None without hills.
 */
export function stepMarks(high) {
  const out = [];
  for (const h of (high && high.hills) || []) for (const r of h.ramps || []) {
    const len = r.len || 1;
    if (r.dx) out.push({ x: r.tx - 1, y: r.ty, w: 3, h: 2 });
    else out.push({ x: r.tx, y: r.ty - 1, w: 2, h: len + 2 });
  }
  return out.filter((m) => m.x >= 0 && m.y >= 0 && m.x + m.w <= high.cols && m.y + m.h <= high.rows);
}

const tile = (high, x, y) => { const tx = Math.floor(x / high.T), ty = Math.floor(y / high.T); return tx < 0 || ty < 0 || tx >= high.cols || ty >= high.rows ? -1 : ty * high.cols + tx; };
/** The level of the ground at a point: 0 the area's own ground, 1 a hill, 2 a hill's top. */
export const levelAt = (high, x, y) => { if (!high) return 0; const i = tile(high, x, y); return i < 0 ? 0 : high.level[i]; };
/** Whether the point is on a ramp (between its hill's level and the one below). */
export const rampAt = (high, x, y) => { if (!high) return false; const i = tile(high, x, y); return i >= 0 && high.ramp[i] === 1; };
/** Whether something on level `la` reaches something on level `lb`: the same level, or either of them on a ramp between
 * the two (a ramp joins its hill's level to the one below). */
export const reaches = (la, rampA, lb, rampB) => la === lb || (rampA && la - 1 === lb) || (rampB && lb - 1 === la);

/**
 * The edge of a hill just ahead: standing at (x, y) on level L (not on a ramp) and heading `dir`, whether the cliff of
 * its own hill lies within `near` px that way with lower ground beyond it. Returns the level beyond, or -1.
 */
export function edgeAhead(high, map, x, y, dir, near = 11) {
  if (!high || !dir) return -1;
  const d = Math.hypot(dir.x, dir.y);
  if (d < 0.01) return -1;
  const L = levelAt(high, x, y);
  if (L < 1 || rampAt(high, x, y)) return -1;
  const ux = dir.x / d, uy = dir.y / d;
  const i = tile(high, x + ux * near, y + uy * near);
  if (i < 0 || high.level[i] !== L || map.tiles[i] !== CLIFF) return -1;
  for (let s = near + 4; s <= near + high.T * (FACE_MAX + 1.5); s += 4) { // the first ground past the cliff (a tall face is up to three tiles of it)
    const j = tile(high, x + ux * s, y + uy * s);
    if (j < 0) return -1;
    if (map.tiles[j] === CLIFF && high.level[j] === L) continue;
    return high.level[j] < L ? high.level[j] : -1;
  }
  return -1;
}

/**
 * A jump at a hill's tall face: begun at (x, y) on level `lv` and heading `dir`, when a jump `reach` px long would
 * come down on a face (rock nobody stands on) with ground beyond it that the jump may come down on (lower ground: off
 * the hill; the hill's own top, where `climb` levels up are allowed: the Ivy mitts), how long it has to be to come
 * down just past the rock instead; else 0.
 */
export function faceAhead(high, map, x, y, dir, lv, reach, climb = 0) {
  if (!high || !dir) return 0;
  const d = Math.hypot(dir.x, dir.y);
  if (d < 0.01) return 0;
  const ux = dir.x / d, uy = dir.y / d;
  const i = tile(high, x + ux * reach, y + uy * reach);
  if (i < 0 || map.tiles[i] !== CLIFF || !high.level[i] || high.level[i] > lv + climb) return 0;
  const L = high.level[i];
  for (let s = reach + 4; s <= reach + high.T * (FACE_MAX + 0.5); s += 4) {
    const j = tile(high, x + ux * s, y + uy * s);
    if (j < 0) return 0;
    if (map.tiles[j] === CLIFF && high.level[j] === L) continue;
    return high.level[j] <= L && map.tiles[j] !== CLIFF ? s + 6 : 0;
  }
  return 0;
}

/** Whether a jump begun on level `from` may pass over the point: never onto a higher level (`climb`: how many levels
 * up the Ivy mitts allow, 0 without them). */
export const jumpStops = (high, x, y, from, climb = 0) => !!high && levelAt(high, x, y) > from + climb;

/** A standing place on a hill for a far attacker: on level `lv` or higher, near the rim (within `rim` tiles of a cliff),
 * the one nearest `p`. `ok(x, y)`: a foe may stand there. Returns {x, y, hill} or null. */
export function ledgeNear(high, map, p, ok, far = 420) {
  if (!high) return null;
  let best = null, bd = far;
  for (const h of high.hills) {
    for (let ty = h.y0 + 1; ty < h.y0 + h.h - 1; ty++) for (let tx = h.x0 + 1; tx < h.x0 + h.w - 1; tx++) {
      const i = ty * high.cols + tx;
      if (high.level[i] !== h.lv || high.ramp[i] || map.tiles[i] === CLIFF) continue;
      let rim = false;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (map.tiles[i + dx + dy * high.cols] === CLIFF) rim = true;
      if (!rim) continue;
      const x = (tx + 0.5) * high.T, y = (ty + 0.5) * high.T, d = Math.hypot(x - p.x, y - p.y);
      if (d < bd && d > 60 && ok(x, y)) { bd = d; best = { x, y, hill: h.id }; }
    }
  }
  return best;
}
