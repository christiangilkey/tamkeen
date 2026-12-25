// Adventure mode: Cíbola, the canyon (prototype adv_starts; it replaces Dry wells and keeps its id, "wells"). The owner,
// 2026-12-23: "canyons with like red rocks, valleys, like caves that you can go into, like in the cliff faces ... sand
// pits that you can like walk close to and they'll try to like suck you in"; then "it should be more like canyon, red
// rock themed", with "a sandstone ... pyramid looking thing" (a stepped temple) and a carved monument before it that
// comes to life.
//
// Its name is the Spanish legend of the seven golden cities that were looked for and never found, so the place hints at
// a lost city: a searcher's cold camp and map in one cave, and a glint of gold on the shrine's roof late in the day.
// (Spanish records also used the name for a real Zuni pueblo: nothing here imitates Pueblo buildings or sacred things.)
//
// This file lays the place out; it draws nothing and holds none of the engine's rules.
//
// A LAID-OUT MAP, NOT A FIELD. Every other area asks the map maker for a field and dresses it. The canyon is solid
// rock with the ways through cut out of it, so that the walls shape where a player can go:
//   - the way in at the bottom, then a long S: along the bottom valley (the river bed and its thin stream), up the
//     east valley, back west along the middle valley, and north through a narrow neck into the temple's court;
//   - off it, places to find: the west branch (a dead end with the searcher's cave at its head and a ledge), the bowl
//     (a round side canyon with the big sand pit in its middle), the rim terrace (climbed from the middle valley by a
//     ramp, two levels high, with a hop down into the bottom valley: a short cut back), the roost cave in the middle
//     valley's wall (the foes session's mini boss lives there), and spots along the walls where a rock door can sit;
//   - at the head, the stepped temple: two terraces (advheight.js: real levels, a front stair four tiles wide, a
//     narrow stair each side), the shrine house on top with the doorway in, and the wide paved court in front where
//     the guardian is fought. `map.bossSpot` is the middle of the court (the foes session stands its monument there);
//     the Waystone stands between it and the stair.
// The whole plan is mirrored east to west on about half the seeds, the valleys' edges are ragged by the seed, and what
// stands in them is scattered by the seed, so two visits differ while the shape stays learnable.
//
// INSIDES. The two caves and the inside of the temple lie on the same sheet below a band of wall (advfloors.js: one
// sheet, floors kept apart by distance). Each is its own closed place, reached only by its own way in (a `link` of two
// spots: stand on one a moment and you are at the other). So "walking into the cliff face" needs no new rule.
// Inside the temple: the entrance hall; north of it the seal room, whose four seal stones open the vault; west, the
// plate room; east, a door with a feather-shaped hollow that only the mini boss's key opens (`map.keyDoor`).
//
// STAND-INS. Until the art lands (notes: adventure-canyon-art-brief.md) the ground is drawn with existing tiles
// (advareas.js GROUND `stand`) and the walls, terraces, shrine, court and pits by code (advcanyon-draw.js).
//
//   makeCanyon(seed, ground, variant, {keys}) -> the map (battlemap.js's shape), with besides:
//     high, floors, links       the levels (advheight.js), the two sheets (advfloors.js), the ways in and out
//     bossSpot {x, y}           the middle of the court: the guardian stands and wakes there
//     minibossSpot {x, y}       the middle of the roost cave: about 12 x 9 tiles of open floor round it
//     keyDoor {x, y, keyId, from, tiles, shown}   the locked room's door, by the tile in front of it
//     rockDoors [{x, y, depth}] the foot of a south-facing wall with solid rock behind it, for a rock door and its chamber
//     canyon                    everything the engine and the pictures ask about (pits, rooms, the walls' kinds)
import * as HG from "./advheight.js";
import * as FL from "./advfloors.js";
import { GROUND, AREA_PROPS, registerGround, registerProps, registerDecals } from "./advareas.js";

/** The area's id (Dry wells', which this place replaces: saves and the other builders' rows keep working). */
export const AREA = "wells";
export const COLS = 100, ROWS = 67, IN_ROWS = 34, T = 16; // (67 rows since 2026-12-24: the temple grew three rows taller, and everything south of it moved down three with the court)
export const WALL = FL.WALL;
/** What a walled tile is, for the pictures (`map.canyon.kind`): 0 open ground, 1 the top of the rock, 2 a face (the
 * two rows above open ground to the south), 3 inside rock (the caves' and the temple's walls). */
export const KIND = { open: 0, top: 1, face: 2, inside: 3 };
/** How many tiles high a cliff's face is drawn where the rock behind it is deep enough. */
export const FACE_ROWS = 3;
/** The locked room's key (the foes session's, notes: adventure-contracts.md "Foes and bosses"). */
export const KEY = { keyId: "gold_feather", from: "alicanto" };
/** The prop a shut door is made of until its own picture lands: a row of stone posts. */
export const DOOR_PROP = "pillar";

const rng32 = (seed) => { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
/** A cave's way in: px below the foot of the cliff face (the mouth's sill) where the creature's feet are taken in. */
export const MOUTH_IN = 5;
const hash = (a, b, c) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 2147483647)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/** The plan, as if the way in were at the bottom left (mirrored on half the seeds). Tiles. */
export const PLAN = {
  start: { x: 8, y: 60 },
  // the ways through: [points], width
  ways: [
    { name: "bottom", pts: [[5, 60], [18, 59], [34, 61], [52, 59], [70, 60], [86, 58], [92, 55]], w: 10 },
    { name: "east", pts: [[90, 56], [91, 49], [88, 43]], w: 10 },
    { name: "middle", pts: [[88, 45], [74, 45], [60, 44], [49, 45]], w: 8 },
    { name: "neck", pts: [[50, 45], [50, 35]], w: 5 }, // (five tiles: the arch's feet stand in its first and last)
    { name: "west", pts: [[12, 58], [10, 49], [13, 39], [12, 30], [14, 25]], w: 8 },
    { name: "bowlway", pts: [[32, 59], [31, 52]], w: 6 },
  ],
  bowl: { x: 31, y: 46, r: 7.2 },
  court: { x0: 34, y0: 19, w: 32, h: 17 },
  yard: { x0: 37, y0: 1, w: 26, h: 18 }, // (the ground the temple stands on, with an alley round its back)
  // The temple, row by row (its art: game/art-src/adventure/plans/canyon_temple): 3 the lower terrace's back edge, 4 its
  // floor behind the upper one, 5 the upper terrace's back edge, 6-11 the upper floor (the shrine on it), 12-13 the
  // upper wall (`top.face` 2 tiles), 14-15 the lower floor in front, 16-18 the lower wall (`face` 3 tiles), and the
  // court from 19. The front stairs run through the whole of each wall; the side stairs are at rows 7-8.
  temple: { x0: 39, y0: 3, w: 23, h: 16, face: 3, top: { x0: 43, y0: 5, w: 15, h: 9, face: 2 }, stairAt: 9, sideAt: 4 },
  shrine: { x0: 47, y: 10, w: 6 },  // (its foot: tiles x0..x0+w-1 on row y, on the top terrace; the doorway is its middle two)
  waystone: { x: 50, y: 22 },   // (three tiles clear of the stair's foot, on the line from the stair to the monument)
  boss: { x: 50, y: 28 },       // (El Testigo's spot: 13 x 13 tiles of open paving round it, the pits outside them, the Waystone at their edge)
  rim: { x0: 55, y0: 47, w: 17, h: 10, top: { x0: 59, y0: 49, w: 9, h: 6 } },
  ledge: { x0: 16, y0: 31, w: 9, h: 9 },
  // (the big one fills the bowl's middle; one lies at the east valley's inner bend, with the outer half of the way clear
  // of its pull; two lie in the court's bottom corners, far from its middle where the guardian is fought)
  pits: [{ x: 31, y: 46, r: 2.6, big: true }, { x: 87, y: 50, r: 1.8 }, { x: 37, y: 33, r: 1.8 }, { x: 62, y: 33, r: 1.8 }],
  // Places in the cliff face, each the left tile of a foot two tiles wide at the bottom of a south-facing wall. The
  // wall is cut there on purpose (`notch` below): the rock above stands solid, the ground before it is open and joins
  // the valley, on every seed.
  // (`look`: which of things/cave_mouth.png's three a mouth wears. The west cave holds the seep, so its way in is the
  // low wide hole with the dry stain under it; the roost's is the tall arch a great bird flies through)
  mouths: [{ id: "west", x: 14, y: 20, look: "low" }, { id: "roost", x: 77, y: 42, look: "plain" }],
  // (where a rock door may sit, with deep rock behind for a chamber: the bottom valley's wall twice, the bowl's far
  // wall behind its pit, the middle valley's wall, the head of the east valley)
  doors: [[22, 55], [41, 55], [31, 39], [68, 41], [88, 39]],
  arch: { x: 50, y: 38 },
};
/** The worn flags of the court's rim, "dx,dy" from its top left corner: its four corners, two runs in the bottom edge
 * clear of the neck, one in each side. Each carries a broken flag or weeds (decals), the paving whole under them. */
export const COURT_LOST = new Set(["0,0", "1,0", "0,1", "31,0", "30,0", "31,1", "0,16", "1,16", "2,16", "0,15", "31,16", "30,16", "31,15",
  "8,16", "9,16", "10,16", "22,16", "23,16", "0,7", "0,8", "31,10", "31,11"]);
/** The insides, on their own sheet (tiles from its top left). Rooms: [x0, y0, w, h].
 * The temple's two doors stand in a NORTH wall, seen from the front (things/sealed_door.png: three tiles wide and
 * three tall, its lit sockets facing the room): the vault's in the seal room's north wall, the locked room's in the
 * north wall of a passage off the hall. Each is three tiles across on the wall's last row (`vaultDoor`, `keyDoor`: its
 * west tile), with a passage three rows long behind it, which the door's picture stands over. */
export const INSIDE = {
  temple: {
    hall: [16, 23, 13, 9], way: [21, 17, 3, 7], seals: [11, 10, 23, 8], vaultway: [21, 7, 3, 3], vault: [19, 1, 7, 6],
    wingway: [13, 26, 3, 3], wing: [4, 22, 9, 9], keyway: [29, 25, 12, 3], keypass: [37, 22, 3, 3], keyroom: [36, 16, 6, 6],
    exit: { x: 22, y: 30 }, vaultDoor: { x: 21, y: 9 }, keyDoor: { x: 37, y: 24 }, // (each door: three tiles east from here)
    stones: [{ x: 14, y: 12 }, { x: 30, y: 12 }, { x: 14, y: 15 }, { x: 30, y: 15 }], slab: { x: 17, y: 10 }, plinth: { x: 22, y: 3 },
    plate: { x: 8, y: 24 }, block: { x: 8, y: 28 }, keyPrize: { x: 39, y: 18 },
  },
  // (`pool`: the seep pool, shallow water to wade through, in the cave's west lobe off the line from the way in to the camp)
  west: { blobs: [[61, 17, 4.6], [59, 11, 5.2], [65, 8, 3.6]], exit: { x: 61, y: 20 }, camp: { x: 65, y: 7 }, pool: { x: 56.5, y: 11.5, r: 2.3 } },
  roost: { blobs: [[86, 13, 5.2], [91, 13, 5.2], [88.5, 12, 5.6]], exit: { x: 88, y: 17 }, nest: { x: 88.5, y: 12 } },
};

// The paler earth's patches: `size` tiles between the slow noise's points, `fray` between the quick one's, and the
// noise above `over` is pale (about three tenths of the red earth, a fifth to two fifths by seed).
const PALE = { size: 9, fray: 3, over: 0.6 };
// The bare rock's slabs, by a noise of their own the same way (about a sixth of the valley's earth).
const SLAB = { size: 7, fray: 3, over: 0.65 };
const own = (g, ground) => (ground && ground.TERRAIN && ground.TERRAIN[g] ? g : (GROUND[g] && GROUND[g].stand) || g);

/** Cíbola for `seed`. `ground`: battlemap.js (its terrain and props, to know what is already drawn); `variant`: the look
 * this visit ({id, light, weather, look}); `keys`: the mini bosses' keys exist (the locked room shows its door). */
/**
 * Walls the tall cliff's pictures can be laid on (advcanyon-draw.js `cliffPieces`; the art's rules: game/art-src/
 * adventure/plans/canyon_tall/README.md). The valleys' ragged edges leave shapes the tiles have no good piece for: a
 * foot one tile wide (a tooth hanging from the wall, a slot cut up into it, a stair whose every step is a single tile,
 * which would be drawn as a row of pillars), and rock too thin from north to south for a face three tiles high with a
 * row of top above it (its face would be lower than its neighbours': a corner piece in the middle of a straight wall).
 * So, tile by tile, and never against `keep` (the plan's own places; per tile, 1: ground that stays ground, 2: rock
 * that stays rock): a tooth is opened, a slot is filled, a step is moved
 * a tile up or down to join the step beside it, and thin rock is thickened on its north side. Ground is only filled
 * where that cannot shut a way (the open ground round the tile stays in one piece, with two tiles clear beyond it).
 * Changes `open` in place; returns what it did, [x, y, 1 opened | 0 filled, why].
 */
export function squareWalls(open, cols, rows, keep) {
  const at = (x, y) => y * cols + x, inMap = (x, y) => x >= 0 && y >= 0 && x < cols && y < rows;
  const op = (x, y) => inMap(x, y) && open[at(x, y)] === 1, rock = (x, y) => !op(x, y);
  const inner = (x, y) => x >= 2 && y >= 2 && x < cols - 2 && y < rows - 2;
  const mayOpen = (x, y) => inner(x, y) && !(keep[at(x, y)] & 2), mayFill = (x, y) => inner(x, y) && !(keep[at(x, y)] & 1);
  const foot = (x, y) => inMap(x, y) && rock(x, y) && op(x, y + 1);
  const RING = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
  /** Filling (x, y) leaves the open ground round it in one piece (so it cannot cut a way through). */
  const safeFill = (x, y) => {
    const o = RING.map(([dx, dy]) => op(x + dx, y + dy));
    let arcs = 0;
    for (let i = 0; i < 8; i++) if (o[i] && !o[(i + 7) % 8]) { let side = false; for (let j = i; o[j % 8] && j < i + 8; j++) if (j % 2 === 1) side = true; if (side) arcs++; }
    return o.every(Boolean) ? false : arcs <= 1;
  };
  const done = [];
  const set = (x, y, v, why) => { open[at(x, y)] = v; done.push([x, y, v, why]); };
  for (let pass = 0; pass < 16; pass++) {
    const before = done.length;
    // a foot one tile wide: the fewest tiles are changed that join it to a foot beside it (four at most)
    for (let y = 2; y < rows - 3; y++) for (let x = 2; x < cols - 2; x++) {
      if (!foot(x, y) || foot(x - 1, y) || foot(x + 1, y)) continue;
      const w = op(x - 1, y), e = op(x + 1, y);
      // how many tiles, opened from the foot up, bring it level with a foot beside it or use its rock up (0: no way)
      const carve = () => { for (let k = 1; k <= 4; k++) { if (!mayOpen(x, y - k + 1)) return 0; if (!rock(x, y - k) || foot(x - 1, y - k) || foot(x + 1, y - k)) return k; } return 0; };
      // and how many, filled from the foot down: to a foot beside it with two tiles of ground left clear below, or
      // until a hole in the wall (rock under it too) is shut
      const fill = () => { for (let k = 1; k <= 3; k++) { if (!mayFill(x, y + k)) return 0; if (rock(x, y + k + 1)) return k; if ((foot(x - 1, y + k) || foot(x + 1, y + k)) && op(x, y + k + 2)) return k; } return 0; };
      const open1 = (k, why) => { for (let j = 0; j < k; j++) set(x, y - j, 1, why); };
      const shut = (k, why) => { // (each tile only if the ground round it stays in one piece: else none of them)
        const from = done.length;
        for (let j = 1; j <= k; j++) { if (!safeFill(x, y + j)) { while (done.length > from) { const [qx, qy] = done.pop(); open[at(qx, qy)] = 1; } return false; } set(x, y + j, 0, why); }
        return true;
      };
      if (w && e) { const c = carve(); if (c) open1(c, "tooth"); continue; } // a tooth hanging from the wall (a long one is a pillar, which has its piece)
      // the rock on side `s` opened a tile under the foot's row (a dent in the wall, or the end of the step below), so
      // the foot is two wide; not if that would leave the step below one wide
      const widen = (s) => mayOpen(x + s, y + 1) && rock(x + s, y + 1) && (rock(x + s, y + 2) || !foot(x + 2 * s, y + 1) || foot(x + 3 * s, y + 1));
      if (!w && !e) { // a slot cut up into the wall: filled, or made two wide
        const f = fill();
        if (f && shut(f, "slot")) continue;
        if (widen(1)) set(x + 1, y + 1, 1, "widen"); else if (widen(-1)) set(x - 1, y + 1, 1, "widen");
        continue;
      }
      // a step one tile wide, between a foot that is higher on one side and rock that goes lower on the other: it
      // joins the step above (opened) or the step below (filled), or is made two wide
      const s = w ? 1 : -1; // (the side the rock goes on down)
      const c = carve(), f = fill();
      if (c === 1) open1(1, "step");
      else if (f === 1 && shut(1, "step")) continue;
      else if (widen(s)) set(x + s, y + 1, 1, "widen");
      else if (c && (!f || c <= f)) open1(c, "step");
      else if (f) shut(f, "step");
    }
    // what that leaves: a single tile of rock in open ground, a wall a tile thick from north to south (as makeCanyon opens them)
    for (let y = 3; y < rows - 2; y++) for (let x = 2; x < cols - 2; x++) {
      if (!rock(x, y) || !mayOpen(x, y)) continue;
      const c = op(x + 1, y) + op(x - 1, y) + op(x, y + 1) + op(x, y - 1);
      if (c >= 3 || (op(x, y - 1) && op(x, y + 1))) set(x, y, 1, "thin");
    }
    // rock too thin for its face: a tile more on its north side where rock stands beside that tile (a dent in the
    // wall's back), up to a face's three rows and the top above them. (A rib thin all along keeps a lower face.)
    for (let y = 4; y < rows - 3; y++) for (let x = 2; x < cols - 2; x++) {
      if (!foot(x, y)) continue;
      let t = 1; while (t < FACE_ROWS + 1 && rock(x, y - t)) t++;
      if (t > FACE_ROWS) continue;
      const ny = y - t; // (the open tile on its north side)
      if (mayFill(x, ny) && op(x, ny - 1) && op(x, ny - 2) && (rock(x - 1, ny) || rock(x + 1, ny)) && safeFill(x, ny)) set(x, ny, 0, "thicken");
    }
    if (done.length === before) break;
  }
  return done;
}

export function makeCanyon(seed, ground = null, variant = null, { keys = false } = {}) {
  registerGround(ground); registerProps(ground); registerDecals(ground); // (the pieces whose art has landed: drawn as themselves)
  // (the stream is water to every check that asks battlemap, as the shallows it stood as were: nothing is put in it)
  if (ground && ground.WATERY && ground.TERRAIN && ground.TERRAIN.thin_stream) ground.WATERY.add("thin_stream");
  if (ground && ground.WATERY && ground.TERRAIN && ground.TERRAIN.seep_pool) ground.WATERY.add("seep_pool");
  const rand = rng32((seed ^ 0xca9709) >>> 0);
  for (let k = 0; k < 3; k++) rand();
  const flip = rand() < 0.5, salt = Math.floor(rand() * 1e6);
  const X = (x) => (flip ? COLS - 1 - x : x), X0 = (x0, w) => (flip ? COLS - x0 - w : x0);
  const n = COLS * ROWS, at = (x, y) => y * COLS + x;
  const open = new Uint8Array(n), path = new Uint8Array(n);
  const rag = (x, y) => (hash(salt, Math.floor(x / 3), Math.floor(y / 3)) - 0.5) * 1.6 + (hash(salt + 7, x, y) - 0.5) * 0.7; // (ragged edges: lumps three tiles across, and grain)
  /** 0..1, changing smoothly over `size` tiles (a noise of its own for each `k`): where a ground lies in patches. */
  const soft = (k, x, y, size) => {
    const gx = x / size, gy = y / size, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = hash(salt + k, x0, y0), b = hash(salt + k, x0 + 1, y0), c = hash(salt + k, x0, y0 + 1), d = hash(salt + k, x0 + 1, y0 + 1);
    return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
  };
  const disc = (cx, cy, r, mark = open, ragged = true) => {
    for (let y = Math.floor(cy - r - 2); y <= cy + r + 2; y++) for (let x = Math.floor(cx - r - 2); x <= cx + r + 2; x++) {
      if (x < 2 || y < 2 || x >= COLS - 2 || y >= ROWS - 2) continue;
      if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= r + (ragged ? rag(x, y) : 0)) mark[at(x, y)] = 1;
    }
  };
  const line = (pts, w, mark = open, ragged = true) => {
    for (let k = 0; k + 1 < pts.length; k++) {
      const [x1, y1] = pts[k], [x2, y2] = pts[k + 1], len = Math.hypot(x2 - x1, y2 - y1);
      for (let s = 0; s <= len; s += 0.5) disc(X(x1 + ((x2 - x1) * s) / len) + 0.5, y1 + ((y2 - y1) * s) / len + 0.5, w / 2, mark, ragged);
    }
  };
  const rect = (r, mark = open) => { const x0 = X0(r.x0, r.w); for (let y = r.y0; y < r.y0 + r.h; y++) for (let x = x0; x < x0 + r.w; x++) mark[at(x, y)] = 1; };
  for (const w of PLAN.ways) { line(w.pts, w.w); line(w.pts, 3, path, false); }
  disc(X(PLAN.bowl.x) + 0.5, PLAN.bowl.y + 0.5, PLAN.bowl.r);
  disc(X(14) + 0.5, 25.5, 5.2); // (the head of the west branch: room in front of its cave)
  rect(PLAN.court); rect(PLAN.yard);
  rect({ x0: PLAN.rim.x0 - 1, y0: PLAN.rim.y0, w: PLAN.rim.w + 2, h: PLAN.rim.h + 1 });
  rect({ x0: PLAN.ledge.x0 - 1, y0: PLAN.ledge.y0 - 1, w: PLAN.ledge.w + 2, h: PLAN.ledge.h + 2 });
  // the cliff cut for a cave's mouth or a rock door: `deep` rows of solid rock over a foot `wide` tiles across (and a
  // tile more each side), and four rows of open ground before it, which reach the valley whatever its ragged edge did
  const notch = (xu, y, wide, deep) => {
    const x0 = X0(xu, wide);
    for (let x = x0 - 1; x <= x0 + wide; x++) {
      for (let d = 1; d <= deep; d++) { open[at(x, y - d)] = 0; path[at(x, y - d)] = 0; }
      for (let d = 0; d <= 3; d++) open[at(x, y + d)] = 1;
    }
  };
  for (const mo of PLAN.mouths) notch(mo.x, mo.y, 2, 4);
  for (const [dx, dy] of PLAN.doors) notch(dx, dy, 2, 6);
  // a single tile of rock standing in open ground reads as noise: open it
  for (let pass = 0; pass < 2; pass++) for (let y = 3; y < ROWS - 3; y++) for (let x = 3; x < COLS - 3; x++) {
    let c = 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) c += open[at(x + dx, y + dy)];
    if (!open[at(x, y)] && c >= 3) open[at(x, y)] = 1;
  }
  // and a wall one tile thick from north to south has no room for its face: open it too
  for (let y = 3; y < ROWS - 3; y++) for (let x = 3; x < COLS - 3; x++) if (!open[at(x, y)] && open[at(x, y - 1)] && open[at(x, y + 1)]) open[at(x, y)] = 1;
  // and the walls are squared for the cliff's pictures (`squareWalls`), leaving the plan's own places as they are.
  // Ground that stays ground (1): the court, the yard, the rim and the ledge (each with its tile of margin), the middle of
  // every way, the sand round the pits. Rock and ground that both stay (3): the cuts for the caves' mouths and the
  // rock doors, and the rock over each door that a chamber is dug in.
  const asLaid = new Uint8Array(n);
  const keepRect = (r, pad, bits) => { const x0 = X0(r.x0, r.w); for (let y = Math.max(0, r.y0 - pad); y < Math.min(ROWS, r.y0 + r.h + pad); y++) for (let x = Math.max(0, x0 - pad); x < Math.min(COLS, x0 + r.w + pad); x++) asLaid[at(x, y)] |= bits; };
  keepRect(PLAN.court, 0, 1); keepRect(PLAN.yard, 0, 1);
  keepRect({ x0: PLAN.rim.x0 - 1, y0: PLAN.rim.y0, w: PLAN.rim.w + 2, h: PLAN.rim.h + 1 }, 0, 1);
  keepRect({ x0: PLAN.ledge.x0 - 1, y0: PLAN.ledge.y0 - 1, w: PLAN.ledge.w + 2, h: PLAN.ledge.h + 2 }, 0, 1);
  for (const mo of PLAN.mouths) keepRect({ x0: mo.x - 1, y0: mo.y - 4, w: 4, h: 8 }, 0, 3);
  for (const [dx, dy] of PLAN.doors) {
    keepRect({ x0: dx - 1, y0: dy - 6, w: 4, h: 10 }, 0, 3);
    // (how deep a chamber may be dug: the rock over the door's two tiles, up to the first open tile, which stays too)
    const x0 = X0(dx, 2);
    for (let y = dy - 7; y > 2; y--) { asLaid[at(x0, y)] |= 3; asLaid[at(x0 + 1, y)] |= 3; if (open[at(x0, y)] || open[at(x0 + 1, y)]) break; }
  }
  for (let i = 0; i < n; i++) if (path[i]) asLaid[i] |= 1;
  { const sandy = new Uint8Array(n); for (const p of PLAN.pits) disc(X(p.x) + 0.5, p.y + 0.5, p.r + 2.6, sandy, false); for (let i = 0; i < n; i++) if (sandy[i]) asLaid[i] |= 1; }
  // (under the arch the neck is five tiles wide, no more and no less, for three rows: the arch's feet stand in the
  // first and the last, with the canyon's wall at each one's back)
  for (let dy = -1; dy <= 1; dy++) for (let dx = -3; dx <= 3; dx++) { const j = at(X(PLAN.arch.x) + dx, PLAN.arch.y + dy); open[j] = Math.abs(dx) <= 2 ? 1 : 0; asLaid[j] |= 3; }
  const squared = squareWalls(open, COLS, ROWS, asLaid);

  // ----- the ground -----
  const adv = new Array(n).fill(WALL);
  const bed = new Uint8Array(n), water = new Uint8Array(n), sand = new Uint8Array(n);
  line(PLAN.ways[0].pts, 3.2, bed, false); line(PLAN.ways[1].pts, 2.6, bed, false);
  const flooded = !!variant && variant.look === "flooded"; // (after rain: the whole bed runs)
  line(PLAN.ways[0].pts.slice(1, 6), flooded ? 3.2 : 1.2, water, false);
  if (flooded) line(PLAN.ways[1].pts, 2.2, water, false);
  // (a pit's funnel is its picture's: 64 px across the big one, 48 the others; `r` in the plan is its pocket of sand)
  const pits = PLAN.pits.map((p) => ({ x: (X(p.x) + 0.5) * T, y: (p.y + 0.5) * T, r: p.big ? 32 : 24, big: !!p.big }));
  for (const p of PLAN.pits) disc(X(p.x) + 0.5, p.y + 0.5, p.r + 1.6, sand, true);
  const inRect = (r, x, y, pad = 0) => { const x0 = X0(r.x0, r.w); return x >= x0 - pad && x < x0 + r.w + pad && y >= r.y0 - pad && y < r.y0 + r.h + pad; };
  // (the court's rim is worn: a few flags at its corners and edges are broken or have weeds coming through, laid as flat
  // pictures over whole paving; nothing is cut out of the court, so its edge stays a clean line)
  const lost = (x, y) => { const c = PLAN.court, dx = flip ? X0(c.x0, c.w) + c.w - 1 - x : x - c.x0; return COURT_LOST.has(dx + "," + (y - c.y0)); };
  // (a ledge's top and the ground a tile round it are earth, never a slab of bare rock: a slab has a rim and a face
  // of its own, and on a ledge it reads as more of the ledge's ring)
  const pad1 = (r) => ({ x0: r.x0 - 1, y0: r.y0 - 1, w: r.w + 2, h: r.h + 2 }), onLedge = (x, y) => inRect(pad1(PLAN.rim), x, y) || inRect(pad1(PLAN.ledge), x, y);
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const i = at(x, y);
    if (!open[i]) continue;
    adv[i] = sand[i] ? "red_sand" : inRect(PLAN.court, x, y) || inRect(PLAN.temple, x, y) ? "court_flags"
      : water[i] ? "thin_stream" : bed[i] ? "river_bed"
      : !onLedge(x, y) && soft(47, x, y, SLAB.size) * 0.75 + soft(49, x, y, SLAB.fray) * 0.25 > SLAB.over ? "slickrock" : "red_earth";
  }
  // bare rock lies in whole slabs (its picture has a rim and a face: a lone tile of it reads as a stump): a tile of it
  // with rock on fewer than two sides goes back to earth, and earth shut in by rock on all four becomes rock
  for (let pass = 0; pass < 2; pass++) {
    const was = adv.slice(), rock = (x, y) => was[at(x, y)] === "slickrock";
    for (let y = 1; y < ROWS - 1; y++) for (let x = 1; x < COLS - 1; x++) {
      const i = at(x, y), n = rock(x + 1, y) + rock(x - 1, y) + rock(x, y + 1) + rock(x, y - 1);
      if (was[i] === "slickrock" && n < 2) adv[i] = "red_earth";
      else if (was[i] === "red_earth" && n === 4) adv[i] = "slickrock";
    }
  }

  // ----- what a rock tile is: a face (the rows above open ground to its south), or the top -----
  // A canyon's walls tower: a face is FACE_ROWS tiles high where the rock is deep enough, and always leaves a row of
  // top above it, so a thin rib of rock still reads as rock seen from above and not as a wall on edge. Faces are rock
  // north of the ground they stand over, so however tall, they never cover a creature.
  const kind = new Uint8Array(n);
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const i = at(x, y);
    if (open[i]) continue;
    let d = 0; // (rows down to open ground, through rock only)
    for (let k = 1; k <= FACE_ROWS && y + k < ROWS; k++) if (open[at(x, y + k)]) { d = k; break; }
    if (!d) { kind[i] = KIND.top; continue; }
    let run = d; // (rows of rock from that ground up, counted as far as matters)
    while (run <= FACE_ROWS && y + d - run - 1 >= 0 && !open[at(x, y + d - run - 1)]) run++;
    kind[i] = d <= Math.min(FACE_ROWS, Math.max(1, run - 1)) ? KIND.face : KIND.top;
  }
  // One wall, one height. Along a foot (a run of face over the same row of ground) the face is as high as its lowest
  // column, the rest of the rock above it top: columns of unlike height side by side would be drawn as a corner in
  // the middle of a straight wall. And where a wall steps down a row or two to the wall beside it, the lower one (it
  // stands in front) is no higher than lets its face begin below the other's: else the two would be drawn joined at
  // the top and parted at the foot. Only the pictures' kinds change. After `squareWalls` this touches little: rock
  // it could not thicken, and what stands beside that.
  {
    const isFace = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS && kind[at(x, y)] === KIND.face;
    const isFoot = (x, y) => isFace(x, y) && y + 1 < ROWS && open[at(x, y + 1)] === 1;
    const high = (x, y) => { let k = 1; while (isFace(x, y - k)) k++; return k; };
    const lower = (x, y, h) => { let did = false; for (let k = h; isFace(x, y - k); k++) { kind[at(x, y - k)] = KIND.top; did = true; } return did; };
    for (let again = true, pass = 0; again && pass < 12; pass++) {
      again = false;
      for (let y = 0; y < ROWS - 1; y++) for (let x = 0; x < COLS; x++) {
        if (!isFoot(x, y)) continue;
        if (!isFoot(x - 1, y)) { // (the run's west end: the whole run to its lowest)
          let x1 = x, h = FACE_ROWS;
          for (; isFoot(x1, y); x1++) h = Math.min(h, high(x1, y));
          for (let q = x; q < x1; q++) if (lower(q, y, h)) again = true;
        }
        const h = high(x, y);
        for (const dx of [-1, 1]) for (let d = 1; d <= 2; d++) { // a wall beside it whose foot is one or two rows lower
          if (x + dx < 0 || x + dx >= COLS || open[at(x + dx, y)]) break;
          if (isFoot(x + dx, y + d)) { if (lower(x + dx, y + d, Math.max(1, h + d - 1))) again = true; break; }
          if (y + d + 1 >= ROWS || open[at(x + dx, y + d)]) break;
        }
      }
    }
  }

  // ----- places in the cliff face: the caves' mouths, and where a rock door can sit -----
  // The foot of a south-facing wall: `wide` tiles of open ground with `deep` rows of solid rock straight above them (a
  // real cliff, not a lump in the valley) and open ground below, as near (cx, cy) as one is found within 7 tiles: the
  // spot the plan cut (`notch`), which is found at once.
  const faceAt = (cx, cy, wide = 2, deep = 4, taken = []) => {
    let best = null;
    for (let y = cy + 6; y >= cy - 7; y--) for (let x = cx - 7; x <= cx + 7; x++) {
      if (x < 4 || x + wide > COLS - 4 || y < deep + 3 || y > ROWS - 5) continue;
      let ok = open[at(x - 1, y)] && open[at(x + wide, y)];
      for (let k = 0; ok && k < wide; k++) {
        for (let d = 0; d <= 2; d++) if (!open[at(x + k, y + d)]) ok = false;
        for (let d = 1; d <= deep; d++) if (open[at(x + k, y - d)]) ok = false;
      }
      if (!ok || taken.some((q) => Math.abs(q.x - x) + Math.abs(q.y - y) < 8)) continue;
      const d = Math.abs(x - cx) + Math.abs(y - cy) * 0.6;
      if (!best || d < best.d) best = { x, y, d };
    }
    return best;
  };
  const mouths = [], taken = [];
  for (const mo of PLAN.mouths) { const f = faceAt(X0(mo.x, 2), mo.y, 2, 4, taken); if (f) { mouths.push({ id: mo.id, tx: f.x, ty: f.y, look: mo.look }); taken.push(f); } }
  const rockDoors = [];
  for (const [dx, dy] of PLAN.doors) {
    // (a chamber behind it: rock six rows deep and a tile wider each side than the door's own two)
    const f = faceAt(X0(dx, 2), dy, 2, 6, taken);
    if (!f || open[at(f.x - 1, f.y - 3)] || open[at(f.x + 2, f.y - 3)]) continue;
    let depth = 0;
    while (f.y - depth - 1 > 2 && !open[at(f.x, f.y - depth - 1)] && !open[at(f.x + 1, f.y - depth - 1)]) depth++;
    rockDoors.push({ x: (f.x + 1) * T, y: f.y * T, tx: f.x, ty: f.y, depth }); // (x: the door's middle; y: the foot of the rock face, as adventure-contracts.md asks)
    taken.push(f);
  }

  // ----- the upper map -----
  const tiles = adv.map((g) => own(g, ground));
  // the paler earth: wide, loose patches over the red earth, by a slow noise with a quicker one fraying its rim. The
  // picture only (advTiles go on saying red_earth, and it walks the same), and only once its picture is there.
  if (ground && ground.TERRAIN && ground.TERRAIN.red_earth_pale) {
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (tiles[at(x, y)] === "red_earth" && soft(41, x, y, PALE.size) * 0.72 + soft(43, x, y, PALE.fray) * 0.28 > PALE.over) tiles[at(x, y)] = "red_earth_pale";
    }
  }
  const upper = {
    seed, seedNum: seed >>> 0, theme: "desert", cols: COLS, rows: ROWS, width: COLS * T, height: ROWS * T, base: own("red_earth", ground),
    light: (variant && variant.light) || "day", symmetry: "none", attempt: 0,
    tiles, advTiles: adv, propTiles: new Array(n).fill(null), under: new Array(n).fill(null),
    props: [], advProps: [], decals: [], roofs: [], ornaments: [], hazards: [], secrets: [],
    starts: { me: { x: (X(PLAN.start.x) + 0.5) * T, y: (PLAN.start.y + 0.5) * T }, foe: { x: (X(PLAN.waystone.x) + 0.5) * T, y: (PLAN.waystone.y + 0.5) * T } },
  };

  // ----- the insides, on their own sheet -----
  const n2 = COLS * IN_ROWS, adv2 = new Array(n2).fill(WALL), kind2 = new Uint8Array(n2).fill(KIND.inside), at2 = (x, y) => y * COLS + x;
  const floorAt = (x, y, g) => { if (x > 0 && y > 0 && x < COLS - 1 && y < IN_ROWS - 1) { adv2[at2(x, y)] = g; kind2[at2(x, y)] = KIND.open; } };
  const room = ([x0, y0, w, h], g) => { const fx = X0(x0, w); for (let y = y0; y < y0 + h; y++) for (let x = fx; x < fx + w; x++) floorAt(x, y, g); };
  const blob = (list, g) => { for (const [cx, cy, r] of list) for (let y = 1; y < IN_ROWS - 1; y++) for (let x = 1; x < COLS - 1; x++) {
    if (Math.hypot(x - X(cx), y - cy) <= r + rag(x + 40, y + 90) * 0.5) floorAt(x, y, g); } };
  const patch = (p, g, r = 1) => { for (let y = p.y - r; y <= p.y + r; y++) for (let x = Math.floor(X(p.x)) - r; x <= Math.floor(X(p.x)) + r + 1; x++) floorAt(x, y, g); };
  const IT = INSIDE.temple;
  // (the locked room, its passage and the way to it are cut only where the mini bosses' keys exist: else the hall's
  // east wall is plain, as if nothing were there)
  for (const k of ["hall", "way", "seals", "vaultway", "vault", "wingway", "wing", ...(keys ? ["keyway", "keypass", "keyroom"] : [])]) room(IT[k], "temple_floor");
  blob(INSIDE.west.blobs, "red_cave_floor"); blob(INSIDE.roost.blobs, "red_cave_floor");
  { const sp = INSIDE.west.pool, cx = flip ? COLS - 1 - sp.x : sp.x; // (the seep pool: only where the cave's floor already lies)
    for (let y = 1; y < IN_ROWS - 1; y++) for (let x = 1; x < COLS - 1; x++) if (adv2[at2(x, y)] === "red_cave_floor" && Math.hypot(x - cx, y - sp.y) <= sp.r + rag(x + 11, y + 57) * 0.35) adv2[at2(x, y)] = "seep_pool"; }
  for (const p of [INSIDE.west.exit, INSIDE.west.camp, INSIDE.roost.exit, INSIDE.roost.nest]) patch(p, "red_cave_floor"); // (never closed by a ragged edge)
  // each way out is a doorway two tiles wide in a straight piece of south wall, a row below where the creature comes
  // in (the pictures temple_exit and cave_exit are drawn for that: daylight between two jambs)
  for (const [e, g] of [[IT.exit, "temple_floor"], [INSIDE.west.exit, "red_cave_floor"], [INSIDE.roost.exit, "red_cave_floor"]]) {
    const x0 = flip ? X(e.x) - 1 : X(e.x);
    for (let y = e.y + 1; y < IN_ROWS; y++) for (let x = x0 - 8; x <= x0 + 9; x++) if (x > 0 && x < COLS - 1) { adv2[at2(x, y)] = WALL; kind2[at2(x, y)] = KIND.inside; }
    floorAt(x0, e.y + 1, g); floorAt(x0 + 1, e.y + 1, g);
  }
  // the insides' walls have their own pictures, once drawn: dressed stone in the columns the temple's rooms lie in,
  // red rock round the caves (the picture only: advTiles go on saying WALL)
  const templeCols = { x0: X0(2, 42), x1: X0(2, 42) + 42 };
  const has = (g) => !!(ground && ground.TERRAIN && ground.TERRAIN[g]);
  const wallLook = { temple: has("temple_wall") ? "temple_wall" : null, cave: has("red_cave_wall") ? "red_cave_wall" : null };
  const wallOf = (i) => { const x = i % COLS; return (x >= templeCols.x0 && x < templeCols.x1 ? wallLook.temple : wallLook.cave) || own(WALL, ground); };
  const lower = { cols: COLS, rows: IN_ROWS, tiles: adv2.map((g, i) => (g === WALL ? wallOf(i) : own(g, ground))), advTiles: adv2, propTiles: new Array(n2).fill(null), under: new Array(n2).fill(null), props: [], advProps: [], decals: [] };

  const map = FL.stack(upper, lower, { off: 0 });
  const Y2 = map.floors[1].y0; // (the insides' first row on the sheet)
  const px = (tx, ty) => ({ x: (tx + 0.5) * T, y: (ty + 0.5) * T });
  const inPx = (p) => ({ x: (X(p.x) + 0.5) * T, y: (Y2 + p.y + 0.5) * T }); // (a spot of the insides, in world px)

  // ----- the temple's terraces, the rim terrace and the ledge: real levels -----
  const tp = PLAN.temple, rm = PLAN.rim, lg = PLAN.ledge;
  const rects = [
    { name: "temple", x0: X0(tp.x0, tp.w), y0: tp.y0, w: tp.w, h: tp.h, lv: 1, cut: 0, face: tp.face,
      ramps: [{ side: "s", at: tp.stairAt + (flip ? 1 : 0), wide: 4 }, { side: "w", at: tp.sideAt, wide: 2 }, { side: "e", at: tp.sideAt, wide: 2 }] },
    { name: "temple_top", x0: X0(tp.top.x0, tp.top.w), y0: tp.top.y0, w: tp.top.w, h: tp.top.h, lv: 2, cut: 0, face: tp.top.face,
      ramps: [{ side: "s", at: tp.stairAt - (tp.top.x0 - tp.x0) + (flip ? 1 : 0), wide: 4 }] },
    { name: "rim", x0: X0(rm.x0, rm.w), y0: rm.y0, w: rm.w, h: rm.h, lv: 1, ramps: [{ side: "n", at: 7, wide: 2 }] },
    { name: "rim_top", x0: X0(rm.top.x0, rm.top.w), y0: rm.top.y0, w: rm.top.w, h: rm.top.h, lv: 2, ramps: [{ side: "n", at: 3, wide: 2 }] },
    { name: "ledge", x0: X0(lg.x0, lg.w), y0: lg.y0, w: lg.w, h: lg.h, lv: 1, ramps: [{ side: flip ? "e" : "w", at: 3, wide: 2 }] },
  ];
  map.high = HG.layFixed(map, rects, T);

  // ----- the shrine house on the top terrace: rock to the engine, its doorway the way in -----
  const sh = PLAN.shrine, shx = X0(sh.x0, sh.w);
  for (let x = shx; x < shx + sh.w; x++) for (let y = sh.y - 1; y <= sh.y; y++) { map.tiles[at(x, y)] = own(WALL, ground); map.advTiles[at(x, y)] = WALL; }
  const doorway = { tx: shx + sh.w / 2 - 1, ty: sh.y + 1 }; // (the two tiles in front of the doorway)

  // ----- links: a way in, and where it comes out -----
  const exitOf = { temple: IT.exit, west: INSIDE.west.exit, roost: INSIDE.roost.exit };
  const links = [];
  const link = (id, look, upTx, upTy) => {
    const e = exitOf[id], down = { x: (X(e.x) + (flip ? 0 : 1)) * T, y: (Y2 + e.y + 0.5) * T };
    // (a cave's way in is at its mouth's very sill, the dark opening's middle: a creature is taken in as it steps
    // into the opening, not a tile short of it. `MOUTH_IN`: how far below the face's foot its feet stand)
    links.push({ id: links.length + 1, kind: "stairs", look, name: id, up: { x: (upTx + 1) * T, y: look === "cave" ? upTy * T + MOUTH_IN : (upTy + 0.5) * T }, down });
  };
  link("temple", "door", doorway.tx, doorway.ty);
  for (const m of mouths) link(m.id, "cave", m.tx, m.ty);

  // ----- the doors inside the temple: a slab three tiles across in a north wall, taken away when it opens -----
  // (the three tiles are shut to walking by the map's own prop marks; the picture is the door's, advcanyon-draw.js
  // `canyon_door`, standing on the wall's foot: `at` its middle and its foot, in px)
  const doorAt = (d, which) => {
    const x0 = X0(d.x, 3), ty = Y2 + d.y, out = [];
    for (let k = 0; k < 3; k++) { map.propTiles[ty * COLS + x0 + k] = DOOR_PROP; out.push({ tx: x0 + k, ty }); }
    return { tiles: out, at: { x: (x0 + 1.5) * T, y: (ty + 1) * T } };
  };
  const vaultDoor = { id: "vault", ...doorAt(IT.vaultDoor, "vault"), open: false };
  let keyDoor;
  { // (the locked room: shown, with its hollow, only when the mini bosses' keys exist; else plain wall, as if nothing were there)
    const d = IT.keyDoor, front = { x: (X0(d.x, 3) + 1.5) * T, y: (Y2 + d.y + 1.5) * T }; // (the tile before its middle)
    if (keys) keyDoor = { ...front, ...KEY, id: "key", ...doorAt(d, "key"), shown: true, open: false };
    else keyDoor = { ...front, ...KEY, id: "key", tiles: [], shown: false, open: false };
  }

  // ----- what stands in it (existing props under the canyon's own names, advareas.js AREA_PROPS) -----
  const keep = new Uint8Array(map.tiles.length); // (kept clear: the path, the start, the ways in, the stairs, the court's middle, the pits)
  const clearAt = (tx, ty, r) => { for (let y = ty - r; y <= ty + r; y++) for (let x = tx - r; x <= tx + r; x++) if (x >= 0 && y >= 0 && x < COLS && y < map.rows) keep[y * COLS + x] = 1; };
  for (let i = 0; i < n; i++) if (path[i]) keep[i] = 1;
  clearAt(X(PLAN.start.x), PLAN.start.y, 3);
  // (three tiles round a way in, outdoors: a trail laid toward it, the Alicanto's gold flecks, has its first place two tiles out on any line)
  for (const l of links) { clearAt(Math.floor(l.up.x / T), Math.floor(l.up.y / T), 3); clearAt(Math.floor(l.down.x / T), Math.floor(l.down.y / T), 2); }
  for (const d of rockDoors) clearAt(d.tx, d.ty, 2);
  for (const h of map.high.hills) for (const r of h.ramps) clearAt(r.tx - r.dx, r.ty - r.dy, 2);
  { const c = PLAN.court, x0 = X0(c.x0, c.w); for (let y = c.y0; y < c.y0 + c.h; y++) for (let x = x0 + 3; x < x0 + c.w - 3; x++) keep[at(x, y)] = 1; }
  for (const p of PLAN.pits) clearAt(X(p.x), p.y, Math.ceil(p.r) + 1);
  const TR = (ground && ground.TERRAIN) || {}, PR = (ground && ground.PROPS) || {};
  // (`set`: a piece set down on purpose, which may stand on ground the scatter keeps clear)
  const put = (pid, tx, ty, extra = {}, set = false) => {
    const p = AREA_PROPS[pid];
    if (!p) return null;
    const real = !!PR[pid], shown = real ? pid : p.stand, foot = (PR[shown] && PR[shown].foot) || p.foot;
    if (tx < 2 || ty < 3 || tx + foot >= COLS - 1 || ty >= map.rows - 1) return null;
    for (let k = -1; k <= foot; k++) for (let dy = -1; dy <= 1; dy++) {
      const j = (ty + dy) * COLS + tx + k, t = TR[map.tiles[j]];
      // (it may stand at the very foot of a wall, the rock to its north: scree, boulders and brush gather there, and
      // with the ground beside and south of it clear it closes no way through)
      const rockNorth = dy === -1 && (ty < ROWS ? !open[j] : map.advTiles[j] === WALL);
      if (map.propTiles[j] || (!set && k >= 0 && k < foot && dy === 0 && keep[j]) || (!rockNorth && t && (!t.walk || t.fixed)) || (map.high.level[j] && (map.high.ramp[j] || map.tiles[j] === HG.CLIFF))) return null;
    }
    for (let k = 0; k < foot; k++) map.propTiles[ty * COLS + tx + k] = shown;
    const prop = { id: shown, x: tx, y: ty, w: foot, flip: rand() < 0.5, adv: pid, ...(p.breaks ? { breaks: p.breaks } : {}), ...(p.fade && real ? { fade: true } : {}), ...extra }; // (`fade`: four tiles tall, so it thins while someone is behind it)
    map.props.push(prop); map.advProps.push(prop);
    return prop;
  };
  const nearRock = (x, y, d = 1) => { for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) if (!open[at(x + dx, y + dy)]) return true; return false; };
  const nearWater = (x, y) => { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (water[at(x + dx, y + dy)]) return true; return false; };
  const pick = (list) => { let roll = rand() * list.reduce((s, [, w]) => s + w, 0); for (const [id, w] of list) { roll -= w; if (roll <= 0) return id; } return list[0][0]; };
  // the arch over the neck: its two feet stand in the first and the last of the neck's five tiles (rock to walk
  // round), the span over the three between is a picture a creature walks under (advcanyon-draw.js)
  const archAt = { tx: X(PLAN.arch.x), ty: PLAN.arch.y }, archLegs = [];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -3; dx <= 3; dx++) keep[(archAt.ty + dy) * COLS + archAt.tx + dx] = 1; // (nothing else stands in the gap)
  for (const dx of [-2, 2]) { const j = archAt.ty * COLS + archAt.tx + dx; if (open[j] && !map.propTiles[j]) { map.propTiles[j] = DOOR_PROP; archLegs.push({ x: (archAt.tx + dx + 0.5) * T, y: (archAt.ty + 1) * T, east: dx > 0 }); } }
  for (let y = 4; y < ROWS - 3; y++) for (let x = 3; x < COLS - 4; x++) {
    const i = at(x, y), g = adv[i];
    if (!open[i] || keep[i] || g === "court_flags" || g === "thin_stream" || g === "red_sand") continue;
    const r = rand();
    if (nearWater(x, y) && r < 0.14) put(pick([["canyon_tree", 2], ["canyon_tree_small", 1.5], ["reeds_dry", 3], ["sage_brush", 1]]), x, y);
    else if (nearRock(x, y, 3) && r < 0.16) put(pick([["hoodoo", 2], ["hoodoo_big", 0.9], ["balanced_rock", 0.5], ["red_rock_big", 2], ["red_rock_low", 2], ["twisted_tree", 1.2], ["red_boulder", 2], ["dry_brush", 1.5]]), x, y);
    else if (r < 0.09) put(pick([["sage_brush", 4], ["dry_brush", 3], ["red_boulder", 2], ["spike_plant", 1.5], ["trail_cairn", 0.4], ["red_rock_low", 0.8], ["twisted_tree", 0.4]]), x, y);
  }
  // set pieces: warning stakes at each pit, what travellers left in the bowl, lamp bowls and carved posts at the court
  const SET = true;
  for (const p of PLAN.pits) for (const an of [0.6, 2.6, 4.4]) put("pit_stake", Math.round(X(p.x) + Math.cos(an) * (p.r + 2.4)), Math.round(p.y + Math.sin(an) * (p.r + 2.4)), { solid: true }, SET);
  // (a set piece stands at the clear spot nearest to where the plan wants it, at most eight tiles off)
  const nearest = (pid, ax, ay) => { const pr = AREA_PROPS[pid], x0 = X0(ax, pr ? pr.foot : 1), spots = [];
    for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) spots.push([Math.hypot(dx, dy), x0 + dx, ay + dy]);
    for (const [, tx, ty] of spots.sort((a, b) => a[0] - b[0])) { if (ty < 4 || ty >= ROWS - 3 || adv[at(tx, ty)] === "court_flags" || adv[at(tx, ty)] === "thin_stream" || PLAN.pits.some((q) => Math.hypot(X(q.x) - tx, q.y - ty) < q.r + 2.5)) continue;
      let kept = false; for (let k = 0; k < (pr ? pr.foot : 1); k++) if (keep[at(tx + k, ty)]) kept = true; // (never on a way through, a doorstep, a way in)
      if (kept) continue;
      const got = put(pid, tx, ty, {}, SET); if (got) return got; }
    return null; };
  nearest("wagon_wreck", 35, 42); nearest("wagon_wheel", 27, 50); nearest("old_bones", 25, 43); nearest("old_bones", 83, 54);
  const c = PLAN.court, cx0 = X0(c.x0, c.w);
  for (const yy of [c.y0 + 3, c.y0 + 8, c.y0 + 13]) { put("carved_post", cx0 + 1, yy, {}, SET); put("carved_post", cx0 + c.w - 2, yy, {}, SET); }
  const stairX = map.high.hills[0].ramps[0].tx;
  put("lamp_bowl", stairX - 2, tp.y0 + tp.h + 1, {}, SET); put("lamp_bowl", stairX + 5, tp.y0 + tp.h + 1, {}, SET);
  // along the court's two sides, between the carved posts: lamp bowls, and what has fallen since. All of it outside
  // the open square round the boss's spot (13 x 13 tiles, the foes session's).
  for (const yy of [c.y0 + 5, c.y0 + 10]) { put("lamp_bowl", cx0 + 1, yy, {}, SET); put("lamp_bowl", cx0 + c.w - 2, yy, {}, SET); }
  put("broken_column", X0(39, 2), c.y0 + 14, {}, SET); put("fallen_block", X0(59, 1), c.y0 + 2, {}, SET); put("fallen_block", X0(40, 1), c.y0 + 6, {}, SET);
  put("broken_column", X0(59, 2), c.y0 + 11, {}, SET); put("fallen_block", X0(61, 1), c.y0 + 15, {}, SET); put("fallen_block", X0(38, 1), c.y0 + 1, {}, SET);
  put("trail_cairn", X(PLAN.arch.x) + 2, PLAN.arch.y + 5, {}, SET); nearest("trail_cairn", 19, 57); nearest("trail_cairn", 88, 47); nearest("old_bones", 52, 48); nearest("wagon_wheel", 70, 43);
  // a free-standing rock arch in the east valley and one by the bowl (seen, not walked through), a balanced rock and a
  // cluster of spires where the ways meet: each at the first of its spots that is clear
  nearest("rock_arch", 80, 47); nearest("rock_arch", 20, 50); nearest("balanced_rock", 64, 46); nearest("hoodoo_big", 40, 47); nearest("hoodoo_big", 9, 44);
  // inside: lamp bowls in the hall and the seal room, the searcher's cold camp in the west cave
  const inTile = (p) => [Math.floor(X(p.x)), Y2 + p.y];
  for (const p of [{ x: 17, y: 24 }, { x: 27, y: 24 }, { x: 12, y: 11 }, { x: 32, y: 11 }, { x: 12, y: 16 }, { x: 32, y: 16 }]) put("temple_brazier", ...inTile(p), {}, SET);
  // what the keepers left, at the foot of the north walls, off every way through
  for (const p of [{ x: 14, y: 10 }, { x: 30, y: 10 }, { x: 28, y: 10 }, { x: 19, y: 23 }, { x: 6, y: 22 }, { x: 10, y: 22 }]) put("temple_jar", ...inTile(p), {}, SET);
  put("temple_bench", X0(24, 2), Y2 + 23, {}, SET);
  // (beside the camp's own spot, wherever the cave leaves room for it)
  for (const [dx, dy] of [[-2, -1], [2, -1], [-3, 0], [2, 0], [-2, 1], [2, 1], [-1, -2], [0, 2]]) if (put("old_camp", ...inTile({ x: INSIDE.west.camp.x + (flip ? -dx : dx), y: INSIDE.west.camp.y + dy }), { solid: true }, SET)) break;
  // in the caves: stalagmites and fallen slabs off the ways through, dry roots down the north walls
  for (let y = 2; y < IN_ROWS - 2; y++) for (let x = 2; x < COLS - 2; x++) {
    if (adv2[at2(x, y)] !== "red_cave_floor") continue;
    const wallN = kind2[at2(x, y - 1)] !== KIND.open, edge = wallN || kind2[at2(x - 1, y)] !== KIND.open || kind2[at2(x + 1, y)] !== KIND.open, r = rand();
    const far = (q) => Math.hypot(X(q.x) - x, q.y - y) > 3.2;
    if (![INSIDE.west.exit, INSIDE.west.camp, INSIDE.roost.exit].every(far) || Math.hypot(X(INSIDE.roost.nest.x) - x, INSIDE.roost.nest.y - y) < 7) continue; // (the roost is the mini boss's: kept open)
    if (wallN && r < 0.8) put(r < 0.35 ? "cave_roots" : r < 0.6 ? "red_stalagmite" : "cave_rubble", x, Y2 + y); // (at the foot of a north wall)
    else if (!edge && r < 0.06) put(r < 0.04 ? "red_stalagmite" : "cave_rubble", x, Y2 + y);
  }
  // torches on the temple rooms' north walls (battlemap.js ORNAMENTS: the wall tile, then the floor tile in front)
  if (ground && ground.ORNAMENTS && ground.ORNAMENTS.temple_torch) {
    for (const p of [{ x: 18, y: 23 }, { x: 26, y: 23 }, { x: 13, y: 10 }, { x: 31, y: 10 }, { x: 20, y: 1 }, { x: 24, y: 1 }, { x: 8, y: 22 }, { x: 39, y: 16 }]) {
      const [tx, ty] = inTile(p);
      if (kind2[at2(tx, p.y)] === KIND.open && kind2[at2(tx, p.y - 1)] !== KIND.open && !map.propTiles[ty * COLS + tx]) map.ornaments.push({ id: "temple_torch", v: 0, x: tx * T, y: (ty - 1) * T });
    }
  }
  // what lies flat on the ground (battlemap.js DECALS, pictures the game has): pebbles in the river bed and by the
  // stream, scree at the walls' feet, cracks in the dry earth and in the court's paving, tufts, twigs, a few bones;
  // cobwebs in the corners indoors. Nothing here blocks or slows anyone: it only breaks up the floor.
  const deco = (id, tx, ty) => map.decals.push({ id, v: Math.floor(rand() * 4), x: tx * T, y: ty * T, flip: rand() < 0.5 });
  const roll = (list) => { let r = rand(); for (const [id, p] of list) { if (r < p) return id; r -= p; } return null; };
  // (the canyon's own flat pictures where the game has them, advareas.js AREA_DECALS; else the built-in one each stands as)
  const DC = (ground && ground.DECALS) || {}, mine = (id, stand) => (DC[id] ? id : stand);
  const bossTx = X(PLAN.boss.x), cc = PLAN.court, ccx0 = X0(cc.x0, cc.w), patch2 = new Uint8Array(n);
  const free2 = (x, y, want) => [[0, 0], [1, 0], [0, 1], [1, 1]].every(([dx, dy]) => { const j = at(x + dx, y + dy); return open[j] && !map.propTiles[j] && !patch2[j] && want(adv[j]) && !map.high.level[j]; });
  for (let y = 3; y < ROWS - 3; y++) for (let x = 3; x < COLS - 4; x++) { // the two big patches first: two tiles each way
    const g = adv[at(x, y)], r = rand();
    const id = g === "red_sand" ? (r < 0.16 && DC.sand_ripples && free2(x, y, (q) => q === "red_sand") && pits.every((p) => Math.hypot(p.x - (x + 1) * T, p.y - (y + 1) * T) > p.r + 20) ? "sand_ripples" : null)
      : (g === "red_earth" || g === "red_earth_pale") && r < 0.02 && DC.cracked_pan && free2(x, y, (q) => q === "red_earth" || q === "red_earth_pale") ? "cracked_pan" : null;
    if (!id) continue;
    deco(id, x, y);
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) patch2[at(x + dx, y + dy)] = 1;
  }
  for (let y = 3; y < ROWS - 2; y++) for (let x = 3; x < COLS - 3; x++) {
    const i = at(x, y), g = adv[i];
    const tr = TR[map.tiles[i]];
    if (!open[i] || patch2[i] || map.propTiles[i] || g === "thin_stream" || g === "red_sand" || map.high.ramp[i] || (tr && (!tr.walk || tr.fixed))) continue;
    const wallN = !open[at(x, y - 1)] && !map.high.level[i];
    let id;
    if (g === "river_bed") id = roll([[mine("stream_pebbles", "pebbles"), 0.14], [mine("pebbles_red", "pebbles"), 0.06], ["puddle", flooded ? 0.08 : 0]]);
    else if (g === "court_flags") {
      const inCourt = inRect(cc, x, y), dEdge = inCourt ? Math.min(x - ccx0, ccx0 + cc.w - 1 - x, cc.y0 + cc.h - 1 - y) : 9;
      const yard = Math.abs(x - bossTx) <= 6 && Math.abs(y - PLAN.boss.y) <= 6; // (El Testigo's: plain, so his marks read on it)
      id = inCourt && lost(x, y) ? roll([[mine("court_broken_flag", "crack"), 0.6], [mine("court_weeds", "tuft"), 0.4]])
        : roll([[mine("court_weeds", "tuft"), dEdge === 0 ? 0.3 : dEdge <= 2 ? 0.07 : 0.008], [mine("court_broken_flag", "crack"), dEdge === 0 ? 0.16 : yard ? 0.01 : 0.03],
          [mine("sand_drift", "pebbles"), dEdge === 0 ? 0.12 : 0], [mine("court_carving", "crack"), yard || !inCourt ? 0.004 : 0.014]]);
    }
    else if (wallN) id = roll([[mine("scree", "rubble"), 0.42]]); // (directly below a wall: what has fallen from its face)
    else if (nearWater(x, y)) id = roll([[mine("dry_tuft", "tuft"), 0.08], [mine("canyon_grass", "tuft"), 0.07], [mine("pebbles_red", "pebbles"), 0.07]]);
    else if (nearRock(x, y)) id = roll([[mine("pebbles_red", "pebbles"), 0.07], [mine("earth_cracks", "crack"), 0.03], [mine("dry_tuft", "tuft"), 0.03]]);
    else id = roll([[mine("earth_cracks", "crack"), 0.045], [mine("pebbles_red", "pebbles"), 0.035], [mine("dry_tuft", "tuft"), 0.025], [mine("canyon_grass", "tuft"), 0.02], [mine("old_tracks", "twigs"), 0.012], [mine("small_bones", "bones"), 0.005]]);
    if (id) deco(id, x, y);
  }
  for (let y = 1; y < IN_ROWS - 1; y++) for (let x = 1; x < COLS - 1; x++) {
    const tr = TR[map.tiles[(Y2 + y) * COLS + x]];
    if (kind2[at2(x, y)] !== KIND.open || adv2[at2(x, y)] === "seep_pool" || map.propTiles[(Y2 + y) * COLS + x] || (tr && (!tr.walk || tr.fixed))) continue;
    const wall = (dx, dy) => kind2[at2(x + dx, y + dy)] !== KIND.open;
    const corner = wall(0, -1) && (wall(-1, 0) || wall(1, 0));
    const temple = adv2[at2(x, y)] === "temple_floor";
    const id = temple ? roll([["cobweb", corner ? 0.5 : 0], [mine("temple_dust", "rubble"), wall(0, -1) ? 0.3 : 0], [mine("floor_dust", "crack"), 0.04]]) // (dust lies directly below a wall)
      : roll([[mine("cave_stones", "pebbles"), 0.08], ["rubble", DC.cave_stones ? 0 : wall(0, -1) || wall(-1, 0) || wall(1, 0) ? 0.07 : 0.02], [mine("small_bones", "bones"), 0.008]]);
    if (id) deco(id, x, Y2 + y);
  }
  map.decals.sort((p, q) => p.y - q.y || p.x - q.x);
  // old marks on the caves' north walls (things/wall_marks.png, 32 x 16: three looks), each across two wall tiles
  // over floor, clear of the roots and of each other: two in a cave
  const wallMarks = [];
  for (const cave of [INSIDE.west, INSIDE.roost]) {
    let got = 0;
    for (let y = 3; y < IN_ROWS - 2 && got < 2; y++) for (let x = 2; x < COLS - 3 && got < 2; x++) {
      const near = cave.blobs.some(([bx, by, br]) => Math.hypot(X(bx) - x, by - y) <= br + 1.5);
      if (!near || hash(salt, x, y + 300) > 0.34) continue;
      const ok = [0, 1].every((k) => adv2[at2(x + k, y)] === "red_cave_floor" && kind2[at2(x + k, y - 1)] !== KIND.open && kind2[at2(x + k, y - 2)] !== KIND.open && !map.propTiles[(Y2 + y) * COLS + x + k]);
      if (!ok || wallMarks.some((m) => Math.hypot(m.x - (x + 1) * T, m.y - (Y2 + y) * T) < 5 * T)) continue;
      wallMarks.push({ x: (x + 1) * T, y: (Y2 + y) * T, v: (got + wallMarks.length) % 3 }); got++;
    }
  }
  map.props.sort((p, q) => p.y - q.y || p.x - q.x);

  // ----- what the engine and the pictures ask about -----
  const kindAll = new Uint8Array(map.tiles.length);
  kindAll.set(kind, 0);
  for (let i = n; i < Y2 * COLS; i++) kindAll[i] = KIND.inside;
  kindAll.set(kind2, Y2 * COLS);
  for (let x = shx; x < shx + sh.w; x++) for (let y = sh.y - 1; y <= sh.y; y++) kindAll[at(x, y)] = KIND.inside; // (the shrine's own walls: drawn as the shrine)
  map.area = AREA;
  map.variant = (variant && variant.id) || null;
  map.light = (variant && variant.light) || "day";
  map.weather = (variant && variant.weather) || "none";
  if (variant && variant.glow >= 0) map.glow = variant.glow; // (a warm look's orange glow as a share of the usual, for the battle screen when the area's look is not asked: adv_light off)
  map.bossSpot = px(X(PLAN.boss.x), PLAN.boss.y);
  map.minibossSpot = { x: X(INSIDE.roost.nest.x) * T + T / 2, y: (Y2 + INSIDE.roost.nest.y + 0.5) * T };
  map.keyDoor = keyDoor;
  map.rockDoors = rockDoors;
  map.links = links;
  map.canyon = {
    flip, kind: kindAll, squared, pits, mouths, links, rockDoors, golden: !!variant && variant.id === "golden", flooded, archLegs, wallMarks,
    court: { x0: cx0, y0: c.y0, w: c.w, h: c.h }, temple: { x0: X0(tp.x0, tp.w), y0: tp.y0, w: tp.w, h: tp.h }, shrine: { x0: shx, y: sh.y, w: sh.w },
    waystone: px(X(PLAN.waystone.x), PLAN.waystone.y), boss: map.bossSpot, arch: px(X(PLAN.arch.x), PLAN.arch.y),
    bowl: px(X(PLAN.bowl.x), PLAN.bowl.y), start: upper.starts.me, inside: Y2,
    templeIn: templeCols, // (the columns the temple's inside lies in, on the insides' sheet: its walls are dressed stone, the caves' are rock)
    wallLook, // (the insides' walls drawn from their own pictures: {temple, cave}, each the ground's id or null while it is a stand-in)
    doors: { vault: vaultDoor, key: keyDoor },
    rooms: {
      stones: IT.stones.map(inPx), slab: inPx(IT.slab), plinth: inPx(IT.plinth), plate: inPx(IT.plate), block: inPx(IT.block),
      keyPrize: inPx(IT.keyPrize), camp: inPx(INSIDE.west.camp), nest: map.minibossSpot, hall: inPx({ x: 22, y: 27 }),
    },
  };
  return map;
}
