// Adventure mode: how Cíbola, the canyon, is drawn (advcanyon.js lays it out; the pieces asked of the art chat are in
// the notes, adventure-canyon-art-brief.md). Its rock is the tall cliff's own art: tops, faces up to three tiles high
// and the shadows they throw, picked tile by tile from five sheets (`cliffPieces` below). The rest is STAND-INS still,
// drawn by code in the palette's reds and sandstones: the caves' mouths in the face, the sand pits, the shrine house
// on the temple's top with its doorway, the rock arch over the neck, the ring in the court's paving where the
// guardian stands, the ways out of the insides, and the insides' own dark rock. Until the cliff's sheets are in, the
// rock too is its old stand-in (flat stripes), and it is drawn again when they arrive.
//
// The rock is still, so it is drawn once into pictures of CHUNK px square and those are laid down each frame (at most
// KEEP of them are kept: a weak phone's memory). Everything that moves (the pits, a glint) is a few shapes a frame.
//
//   const cn = canyonDrawer({ ctx, want });   cn.ground(adv, now, calm)   cn.things(adv, put, seen)   cn.thing(t, now, calm)
//   (`want(file)`: the battle screen's picture loader, null until the picture is in; without it, the stand-in stays)
import { KIND, T } from "./advcanyon.js";
import { pulledBy } from "./advpits.js";
import { feature } from "../prototype.js";

const CHUNK = 256, KEEP = 12;
/** The temple's own pictures, under game-art/. */
const ART = { shrine: "battle/terrain/prop_temple_shrine.png", fog: "adventure/things/temple_door_fog.png", glint: "adventure/fx/temple_glint.png", door: "adventure/things/sealed_door.png",
  templeExit: "adventure/things/temple_exit.png", caveExit: "adventure/things/cave_exit.png",
  pit: "adventure/things/sand_pit.png", pitSmall: "adventure/things/sand_pit_small.png", pull: "adventure/things/sand_pit_pull.png",
  span: "adventure/things/arch_span.png", leg: "battle/terrain/prop_arch_leg.png", marks: "adventure/things/wall_marks.png",
  plinth: "adventure/things/monument_plinth.png", vaultPlinth: "adventure/things/temple_plinth.png",
  // (the canyon's cave mouths: the full paths, for the caves' own cave/cave_mouth.png is another picture)
  mouth: "adventure/things/cave_mouth.png", mouthFog: "adventure/things/cave_mouth_fog.png", mouthCue: "adventure/things/cave_mouth_cue.png" };
/**
 * The fog over a shut way out, inside (things/temple_exit.png and cave_exit.png, 32 x 32: the opening is the lower
 * part, between the jambs): which part of a fog frame is laid where in that picture, one row a layer, `pic` its name
 * in ART. The temple's doorway takes the middle of temple_door_fog.png, cut to its opening. A cave's opening is a
 * bright light, and cave_mouth_fog.png's thin wisps alone left it looking open (seen in the browser): so it takes
 * the door fog cut to its own opening, and the wisps whole over that, six pixels down.
 */
export const OUT_FOG = {
  temple: [{ pic: "fog", sx: 6, sy: 10, w: 20, h: 18, dx: 6, dy: 14 }],
  cave: [{ pic: "fog", sx: 9, sy: 12, w: 17, h: 16, dx: 9, dy: 16 }, { pic: "mouthFog", sx: 0, sy: 0, w: 32, h: 26, dx: 0, dy: 6 }],
};
/** A layer's frame: the door fog steps every 180 ms as at the shrine's door, the wisps every FOG_MS; one frame held when less movement is asked for. */
export const outFogFrame = (pic, now, calm) => (calm ? 0 : Math.floor(now / (pic === "mouthFog" ? 160 : 180)) % 4);
/** things/cave_mouth.png's three looks (32 x 32 each), and how long a frame of its fog and of its cue shows (ms). */
export const MOUTH_LOOK = { plain: 0, door: 1, low: 2 };
export const FOG_MS = 160, CUE_MS = 140;
/**
 * What shows at a cave's mouth: `fog` the frame of the purple fog over it (null: none), `cue` the frame of the small
 * "a way in" sign at its sill (null: none). The cue shows only while the cave can be entered: never while the way is
 * `shut` (the guardian is up), nor while the fog is still thinning (`fogA`, 1 full to 0 gone). With `calm` (less
 * movement asked for) each holds one frame: the fog its first, the cue its bright glint.
 */
export const mouthShows = (shut, fogA, now, calm) => ({
  fog: fogA > 0.02 ? (calm ? 0 : Math.floor(now / FOG_MS) % 4) : null,
  cue: !shut && fogA <= 0.02 ? (calm ? 1 : Math.floor(now / CUE_MS) % 4) : null,
});
/** How see-through the arch's span goes while someone stands behind it (as a big tree's crown does, livebattle-ui.js). */
const SPAN_THIN = 0.36;
/** El Testigo and his court are the same red: with his drawn pictures (prototype adv_boss_art) the court's own paving goes
 * one step cooler and calmer, so he, the warnings and the player stand out. Nothing outside the court. */
export const COURT_CALM = feature("adv_boss_art") && feature("adv_bosses_new") ? "rgba(98, 85, 101, 0.5)" : null;
/** The look of things/sealed_door.png that shows the door open (0 to 4: that many sockets lit). */
export const DOOR_OPEN = 5;
// Resurrect 64, as the art brief lists them: red rock dark to light, the temple's sandstone, the insides' dark
const RED = { deep: "#45293f", d2: "#6e2727", d1: "#7a3045", mid: "#9e4539", hi: "#b33831", rim: "#cd683d", glow: "#e6904e", pale: "#fdcbb0", sand: "#fbb954" };
const STONE = { shade: "#625565", dark: "#3e3546", base: "#ab947a", mid: "#966c6c", hi: "#fdcbb0", gold: "#f9c22b", ink: "#2e222f" };
// A wash of colour over a ground's stand-in tile, for the three grounds still waiting for their picture: the grey paving
// reads as sandstone, the caves' dark floor as red rock. (The valley's six grounds are drawn: nothing is laid over them.)
const WASH = { court_flags: "rgba(240, 190, 120, 0.38)", temple_floor: "rgba(240, 190, 120, 0.34)", red_cave_floor: "rgba(158, 69, 57, 0.42)" };
const hash = (x, y, k = 0) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(k | 0, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// ---------- the tall cliff's pieces (the art chat's sheets; the rules: game/art-src/adventure/plans/canyon_tall/README.md) ----------
/** The sheets, under game-art/. Tiles of T px. */
export const CLIFF_ART = {
  face: "adventure/cliffs/canyon_tall_face.png",      // 13 columns (tx % 13) x 3 rows: top, mid, foot
  ends: "adventure/cliffs/canyon_tall_face_ends.png", // 5 columns (END_COL) x the same 3 rows
  top: "adventure/cliffs/canyon_tall_top.png",        // 16 tiles, 4 a row (TOP_TILE)
  shadowS: "adventure/cliffs/canyon_tall_shadow_s.png", // on the floor tile below a face's foot
  shadowE: "adventure/cliffs/canyon_tall_shadow_e.png", // on the left edge of a floor tile with rock to its west
};
export const FACE_COLS = 13;
export const FACE_ROW = { top: 0, mid: 1, foot: 2 };
export const END_COL = { end_w: 0, end_e: 1, inner_w: 2, inner_e: 3, pillar: 4 };
export const TOP_TILE = { fill_a: 0, fill_b: 1, fill_c: 2, fill_d: 3, n_a: 4, n_b: 5, w_a: 6, w_b: 7, e_a: 8, e_b: 9, nw: 10, ne: 11, we: 12, nwe: 13, inner_nw: 14, inner_ne: 15 };
/** Rows 0-9 of the `top` piece over rows 10-15 of the `foot` piece: a face one tile high. */
export const ONE_SPLIT = 10;

/**
 * Which piece each tile of the canyon's rock is drawn with. `kind` is the map's (KIND, row by row, `cols` wide);
 * off the map is rock, as the canyon's edge is. Returns
 *   piece(tx, ty)  null for open ground and for the insides' own rock; for a face
 *                  { sheet: "face" | "ends", name, col, row: "top" | "mid" | "foot" | "one", west, east } (a side is
 *                  "open", "inner" or "same"); for a top { sheet: "top", name, tile, over: [tile…] } (the overlays)
 *   shadow(tx, ty) { s, e } for open ground: the foot's shadow from the north, the rock's from the west
 * Nothing here draws, so it can be asked in a test.
 */
export function cliffPieces(kind, cols, rows) {
  const off = (x, y) => x < 0 || y < 0 || x >= cols || y >= rows;
  const k = (x, y) => (off(x, y) ? KIND.top : kind[y * cols + x]);
  const face = (x, y) => k(x, y) === KIND.face, floor = (x, y) => k(x, y) === KIND.open;
  const start = (x, y) => { while (face(x, y - 1)) y--; return y; }; // (the row its face begins on)
  const side = (x, y, dx) => {
    if (off(x + dx, y)) return "same"; // (the level's edge is solid rock: the wall runs on)
    if (floor(x + dx, y)) return "open";
    if (!face(x + dx, y)) return "inner"; // (a top beside it: this face stands back in a corner)
    const a = start(x + dx, y), b = start(x, y);
    return a === b ? "same" : a > b ? "inner" : "open"; // (a neighbour that begins lower stands in front, one higher behind)
  };
  function piece(tx, ty) {
    const kd = k(tx, ty);
    if (off(tx, ty) || kd === KIND.open || kd === KIND.inside) return null;
    if (kd === KIND.face) {
      const up = face(tx, ty - 1), down = face(tx, ty + 1);
      const row = !up && !down ? "one" : !up ? "top" : !down ? "foot" : "mid";
      const west = side(tx, ty, -1), east = side(tx, ty, 1);
      const name = west === "open" && east === "open" ? "pillar" : west === "open" ? "end_w" : east === "open" ? "end_e" : west === "inner" ? "inner_w" : east === "inner" ? "inner_e" : "strip";
      return name === "strip" ? { sheet: "face", name, col: ((tx % FACE_COLS) + FACE_COLS) % FACE_COLS, row, west, east } : { sheet: "ends", name, col: END_COL[name], row, west, east };
    }
    const n = floor(tx, ty - 1), opens = (x, y) => floor(x, y) || face(x, y), w = opens(tx - 1, ty), e = opens(tx + 1, ty), v = (((tx + ty) % 2) + 2) % 2;
    const name = n && w && e ? "nwe" : w && e ? "we" : n && e ? "ne" : n && w ? "nw" : e ? (v ? "e_b" : "e_a") : w ? (v ? "w_b" : "w_a") : n ? (v ? "n_b" : "n_a")
      : ["fill_a", "fill_b", "fill_c", "fill_d"][(((tx * 5 + ty * 3) % 4) + 4) % 4];
    const over = [];
    if (!n && !w && floor(tx - 1, ty - 1)) over.push(TOP_TILE.inner_nw);
    if (!n && !e && floor(tx + 1, ty - 1)) over.push(TOP_TILE.inner_ne);
    return { sheet: "top", name, tile: TOP_TILE[name], over };
  }
  const rock = (x, y) => { const q = k(x, y); return q === KIND.top || q === KIND.face; };
  const shadow = (tx, ty) => (floor(tx, ty) && !off(tx, ty) ? { s: face(tx, ty - 1), e: rock(tx - 1, ty) } : { s: false, e: false }); // (off the map is rock: it shadows too)
  return { piece, shadow, side, start };
}

// ---------- the low ledge's pieces (the art chat's sheets; the rules: game/art-src/adventure/plans/canyon_low/README.md) ----------
/** The sheets, under game-art/. The ring round a ledge's top is the tall set's `top`; `soft` is the red earth's own
 * edge sheet (the ground joiner's): where it leaves a corner of the top clear the ring's rock is drawn, so the top's
 * inner edge is the earth's own ragged, round-cornered one and not a ruled line. */
export const LEDGE_ART = {
  face: "adventure/cliffs/canyon_face.png",      // 13 tiles, one tile high (tx % 13)
  ends: "adventure/cliffs/canyon_face_ends.png", // 5 tiles (END_COL)
  ramps: "adventure/cliffs/canyon_ramps.png",    // the four ramps (RAMP_AT) and the top's wash (TINT_AT)
  shadowS: "adventure/cliffs/canyon_shadow_s.png", shadowE: "adventure/cliffs/canyon_shadow_e.png",
  top: CLIFF_ART.top, under: "battle/terrain/red_earth_fill.png", soft: "battle/terrain/red_earth.png",
};
/** Where each ramp is in its sheet: [sx, sy, tiles wide, tiles tall]. A ramp is pasted whole at its first tile. */
export const RAMP_AT = { S: [0, 0, 2, 1], N: [32, 0, 2, 1], W: [0, 16, 1, 2], E: [16, 16, 1, 2] };
export const TINT_AT = [32, 16];

/**
 * Which piece each tile of one of Cíbola's low ledges (its `ledge`, its `rim`, the rim's top) is drawn with, by the
 * art's own rules. `high` is the hills' grid (advheight.js layFixed), `hill` one of its hills. A tile is, as the art's
 * reference picker names them: "." lower ground, "G" the walkable top (and whatever stands on it), "F" a face (on the
 * ring, lower ground to its south), "R" the rock ring, "S" "N" "W" "E" a ramp. Returns
 *   letter(tx, ty)
 *   cells    [{ tx, ty, k: "top", under } | { k: "ramp", side, w, h (tiles), sx, sy } (at its first tile) |
 *             { k: "face", sheet: "face" | "ends", name, col } | { k: "ring", name, tile, over: [tile…] }]
 *   shadows  [{ tx, ty, s, e }] on the lower ground: under a face or a south ramp, east of the ledge
 *   joins    [{ cx, cy, mask, on }] the half-offset cells (battlemap.js: the dual grid; corners NW 1 NE 2 SW 4 SE 8)
 *            where top and ring meet: the earth's edge tile is `mask` (every corner but the ring's), and in the
 *            top's corners (`on`) the ring's rock shows wherever that tile is clear
 * Nothing here draws, so it can be asked in a test.
 */
export function ledgePieces(high, hill) {
  const { cols, rows, level, kind, ramp } = high, lv = hill.lv, at = (x, y) => y * cols + x;
  const rampOf = new Map();
  for (const r of hill.ramps || []) {
    const side = r.dx ? (r.dx > 0 ? "E" : "W") : r.dy > 0 ? "S" : "N";
    (r.dx ? [[r.tx, r.ty], [r.tx, r.ty + 1]] : [[r.tx, r.ty], [r.tx + 1, r.ty]]).forEach(([x, y], k) => rampOf.set(at(x, y), { side, first: k === 0 }));
  }
  const letter = (x, y) => {
    if (x < 0 || y < 0 || x >= cols || y >= rows) return ".";
    const i = at(x, y);
    if (level[i] < lv) return ".";
    if (level[i] > lv) return "G";
    const r = rampOf.get(i);
    return r ? r.side : ramp[i] ? "G" : kind[i] === 2 ? "F" : kind[i] === 3 ? "R" : "G";
  };
  const cells = [], shadows = [], joins = [];
  for (let ty = hill.y0 - 1; ty <= hill.y0 + hill.h; ty++) for (let tx = hill.x0 - 1; tx <= hill.x0 + hill.w; tx++) {
    const k = letter(tx, ty);
    if (k === ".") {
      if (tx < 0 || ty < 0 || tx >= cols || ty >= rows || kind[at(tx, ty)] > 1) continue; // (never on another face, a rim or a ramp)
      const s = "FS".includes(letter(tx, ty - 1)), e = letter(tx - 1, ty) !== ".";
      if (s || e) shadows.push({ tx, ty, s, e });
    } else if (k === "G") cells.push({ tx, ty, k: "top", under: level[at(tx, ty)] > lv });
    else if (RAMP_AT[k]) {
      if (!rampOf.get(at(tx, ty)).first) continue;
      const [sx, sy, w, h] = RAMP_AT[k];
      cells.push({ tx, ty, k: "ramp", side: k, w, h, sx, sy });
    } else if (k === "F") {
      const side = (dx) => { const n = letter(tx + dx, ty); return n === "." ? "open" : n === "F" || n === "S" ? "same" : "inner"; };
      const w = side(-1), e = side(1);
      const name = w === "open" && e === "open" ? "pillar" : w === "open" ? "end_w" : e === "open" ? "end_e" : w === "inner" ? "inner_w" : e === "inner" ? "inner_e" : "strip";
      cells.push(name === "strip" ? { tx, ty, k: "face", sheet: "face", name, col: tx % FACE_COLS } : { tx, ty, k: "face", sheet: "ends", name, col: END_COL[name] });
    } else {
      const opens = (x, y) => ".F".includes(letter(x, y));
      const n = letter(tx, ty - 1) === ".", w = opens(tx - 1, ty), e = opens(tx + 1, ty), v = (tx + ty) % 2;
      const name = n && w && e ? "nwe" : w && e ? "we" : n && e ? "ne" : n && w ? "nw" : e ? (v ? "e_b" : "e_a") : w ? (v ? "w_b" : "w_a") : n ? (v ? "n_b" : "n_a")
        : ["fill_a", "fill_b", "fill_c", "fill_d"][(tx * 5 + ty * 3) % 4];
      const over = [];
      if (!n && !w && letter(tx - 1, ty - 1) === ".") over.push(TOP_TILE.inner_nw);
      if (!n && !e && letter(tx + 1, ty - 1) === ".") over.push(TOP_TILE.inner_ne);
      cells.push({ tx, ty, k: "ring", name, tile: TOP_TILE[name], over });
    }
  }
  for (let cy = hill.y0; cy <= hill.y0 + hill.h; cy++) for (let cx = hill.x0; cx <= hill.x0 + hill.w; cx++) {
    let mask = 0, on = 0;
    let ring = 0;
    [[cx - 1, cy - 1, 1], [cx, cy - 1, 2], [cx - 1, cy, 4], [cx, cy, 8]].forEach(([x, y, bit]) => { const k = letter(x, y); if (k === "R") ring |= bit; else { mask |= bit; if (k === "G") on |= bit; } });
    if (ring && on) joins.push({ cx, cy, mask, on });
  }
  return { letter, cells, shadows, joins };
}

/** The red earth's middle tiles: laid under a piece of cliff that has clear pixels (a rounded corner, the foot's stones). */
const UNDER = "battle/terrain/red_earth_fill.png";

export function canyonDrawer({ ctx, want = null }) {
  let of = null; // (the plan the kept pictures are of)
  let withArt = false; // (whether they were drawn from the cliff's sheets)
  let pieces = null; // (cliffPieces for that plan)
  const chunks = new Map();
  /** The cliff's sheets, once every one of them is in; else null (and they have been asked for). */
  function sheets() {
    if (!want) return null;
    const a = { face: want(CLIFF_ART.face), ends: want(CLIFF_ART.ends), top: want(CLIFF_ART.top), shadowS: want(CLIFF_ART.shadowS), shadowE: want(CLIFF_ART.shadowE), under: want(UNDER) };
    return a.face && a.ends && a.top && a.shadowS && a.shadowE && a.under ? a : null;
  }
  /** One tile of rock from the sheets, at (x, y) in the picture `c`. */
  function cliffTile(c, art, p, tx, ty, x, y) {
    if (p.sheet === "top") {
      if (p.tile >= TOP_TILE.n_a) c.drawImage(art.under, ((((tx * 7 + ty * 3) % 4) + 4) % 4) * T, 0, T, T, x, y, T, T); // (an edge: its corners are clear)
      c.drawImage(art.top, (p.tile % 4) * T, Math.floor(p.tile / 4) * T, T, T, x, y, T, T);
      for (const o of p.over) c.drawImage(art.top, (o % 4) * T, Math.floor(o / 4) * T, T, T, x, y, T, T);
      return;
    }
    const img = p.sheet === "face" ? art.face : art.ends, sx = p.col * T;
    if (p.row !== "mid") c.drawImage(art.under, ((((tx * 7 + ty * 3) % 4) + 4) % 4) * T, 0, T, T, x, y, T, T);
    if (p.row === "one") { // a face one tile high: the top piece's lip over the foot piece's stones
      c.drawImage(img, sx, FACE_ROW.top * T, T, ONE_SPLIT, x, y, T, ONE_SPLIT);
      c.drawImage(img, sx, FACE_ROW.foot * T + ONE_SPLIT, T, T - ONE_SPLIT, x, y + ONE_SPLIT, T, T - ONE_SPLIT);
    } else c.drawImage(img, sx, FACE_ROW[p.row] * T, T, T, x, y, T, T);
  }

  /** One square of rock, drawn once: from the cliff's sheets (`art`), or as the old stand-in while they are not in. */
  function chunkPic(plan, cols, rows, cx, cy, tiles = null, known = null, art = null) {
    const pic = document.createElement("canvas");
    pic.width = CHUNK; pic.height = CHUNK;
    const c = pic.getContext("2d"), K = plan.kind;
    const kAt = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows ? KIND.top : K[y * cols + x]);
    const x0 = (cx * CHUNK) / T, y0 = (cy * CHUNK) / T, n = CHUNK / T;
    for (let ty = y0 - 1; ty < y0 + n; ty++) for (let tx = x0; tx < x0 + n; tx++) {
      if (art && ty < y0) continue; // (the row above the square is only for the stand-in's own shapes)
      const k = kAt(tx, ty), x = (tx - x0) * T, y = (ty - y0) * T, r = hash(tx, ty);
      if (k === KIND.open) {
        const gAt = (ax, ay) => (tiles && ax >= 0 && ay >= 0 && ax < cols && ay < rows ? tiles[ay * cols + ax] : null);
        const g0 = gAt(tx, ty);
        if (g0 && WASH[g0] && !(known && known(g0))) { // (not once the ground has its own picture)
          c.fillStyle = WASH[g0]; c.fillRect(x, y, T, T);
          if (g0 === "court_flags" && plan.court && plan.boss) {
            // the court's paving, laid out: a darker band round its edge, a paler way from the arch to the stair, wide
            // flags marked by their joints, and red earth blown in where the paving ends
            const ct = plan.court, ex = Math.min(tx - ct.x0, ct.x0 + ct.w - 1 - tx), ey = Math.min(ty - ct.y0, ct.y0 + ct.h - 1 - ty);
            const inCourt = ex >= 0 && ey >= 0, bx = Math.floor(plan.boss.x / T);
            if (inCourt && Math.min(ex, ey) === 1) { c.fillStyle = "rgba(98, 85, 101, 0.3)"; c.fillRect(x, y, T, T); }
            else if (Math.abs(tx - bx) <= 1) { c.fillStyle = "rgba(253, 203, 176, 0.22)"; c.fillRect(x, y, T, T); }
            c.fillStyle = "rgba(62, 53, 70, 0.22)";
            if (tx % 3 === 0) c.fillRect(x, y, 1, T);
            if (ty % 3 === 0) c.fillRect(x, y, T, 1);
            let edge = false;
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = gAt(tx + dx, ty + dy); if (q === "red_earth" || q === "slickrock" || q === "river_bed") edge = true; }
            if (edge || (inCourt && Math.min(ex, ey) <= 2 && r < 0.3)) {
              c.fillStyle = "rgba(179, 86, 61, 0.5)";
              for (let k = 0; k < (edge ? 9 : 4); k++) c.fillRect(x + Math.floor(hash(tx, ty, 20 + k) * 14), y + Math.floor(hash(tx, ty, 40 + k) * 14), 2 + Math.floor(hash(tx, ty, 60 + k) * 3), 2);
            }
          }
        }
        if (COURT_CALM && g0 === "court_flags" && plan.court) { const ct = plan.court; if (tx >= ct.x0 && ty >= ct.y0 && tx < ct.x0 + ct.w && ty < ct.y0 + ct.h) { c.fillStyle = COURT_CALM; c.fillRect(x, y, T, T); } }
        // the shadow a face throws on the ground at its foot (and, with the cliff's art, the rock's to its east)
        if (art && tx >= 0 && ty >= 0 && tx < cols && ty < rows) {
          const sh = pieces.shadow(tx, ty);
          if (sh.s) c.drawImage(art.shadowS, x, y);
          if (sh.e) c.drawImage(art.shadowE, x, y);
        } else if (kAt(tx, ty - 1) === KIND.face) { const g = c.createLinearGradient(0, y, 0, y + 12); g.addColorStop(0, "rgba(46, 34, 47, 0.55)"); g.addColorStop(1, "rgba(46, 34, 47, 0)"); c.fillStyle = g; c.fillRect(x, y, T, 12); }
        continue;
      }
      if (k === KIND.inside) { // the rock round a cave or a room: dark, with a lit wall face where a floor lies to its south
        const temple = ty >= plan.inside && tx >= plan.templeIn.x0 && tx < plan.templeIn.x1;
        // (once the insides' walls have their pictures the map's own tiles show them: nothing is laid over)
        if (ty >= plan.inside && plan.wallLook && (temple ? plan.wallLook.temple : plan.wallLook.cave)) continue;
        c.fillStyle = STONE.ink; c.fillRect(x, y, T, T);
        if (kAt(tx, ty + 1) === KIND.open) {
          c.fillStyle = temple ? STONE.mid : RED.d1; c.fillRect(x, y + 2, T, T - 2);
          c.fillStyle = temple ? STONE.base : RED.mid; c.fillRect(x, y + 2, T, 5);
          c.fillStyle = temple ? STONE.hi : RED.rim; c.fillRect(x, y + 2, T, 1);
          c.fillStyle = temple ? STONE.shade : RED.deep;
          if (temple) { c.fillRect(x + ((tx % 2) ? 0 : 8), y + 7, 1, 9); c.fillRect(x, y + 11, T, 1); } // (dressed blocks)
          else c.fillRect(x + 3 + Math.floor(r * 9), y + 8, 1, 6);
          c.fillRect(x, y + T - 1, T, 1);
        }
        continue;
      }
      if (art) { const p = pieces.piece(tx, ty); if (p) { cliffTile(c, art, p, tx, ty, x, y); continue; } } // (its own art; a tile off the map is not drawn)
      if (k === KIND.top) { // the stand-in. The top of the rock: flat red, flecked, with a bright rim where it looks out over lower ground
        c.fillStyle = RED.mid; c.fillRect(x, y, T, T);
        c.fillStyle = RED.d1; c.fillRect(x + Math.floor(r * 12), y + Math.floor(hash(tx, ty, 1) * 13), 3, 1); c.fillRect(x + Math.floor(hash(tx, ty, 2) * 13), y + Math.floor(hash(tx, ty, 3) * 12), 1, 2);
        c.fillStyle = RED.hi; c.fillRect(x + Math.floor(hash(tx, ty, 4) * 11), y + Math.floor(hash(tx, ty, 5) * 14), 4, 1);
        const o = (dx, dy) => { const q = kAt(tx + dx, ty + dy); return q === KIND.open || q === KIND.face; };
        c.fillStyle = RED.rim;
        if (o(0, 1)) c.fillRect(x, y + T - 3, T, 3);
        if (o(-1, 0)) c.fillRect(x, y, 2, T);
        if (o(1, 0)) c.fillRect(x + T - 2, y, 2, T);
        if (o(0, -1)) c.fillRect(x, y, T, 2);
        c.fillStyle = RED.deep;
        if (kAt(tx - 1, ty) === KIND.open) c.fillRect(x, y, 1, T);
        if (kAt(tx + 1, ty) === KIND.open) c.fillRect(x + T - 1, y, 1, T);
        if (kAt(tx, ty - 1) === KIND.open) c.fillRect(x, y, T, 1);
        continue;
      }
      // a face: layered rock, up to three tiles high. Its top row carries the bright lip and the pale band, the rows
      // between are strata, its bottom row the dark foot.
      const lower = kAt(tx, ty + 1) === KIND.open;
      const upper = kAt(tx, ty - 1) !== KIND.face;
      c.fillStyle = lower ? RED.d1 : RED.hi; c.fillRect(x, y, T, T);
      if (upper) {
        c.fillStyle = RED.glow; c.fillRect(x, y, T, 2);
        c.fillStyle = RED.rim; c.fillRect(x, y + 2, T, 3);
        c.fillStyle = RED.pale; c.fillRect(x, y + 9, T, 2);
        c.fillStyle = RED.mid; c.fillRect(x, y + 11, T, 5);
      } else if (!lower) { // a row of strata between the lip and the foot
        c.fillStyle = RED.mid; c.fillRect(x, y, T, 4);
        c.fillStyle = RED.rim; c.fillRect(x, y + 4, T, 1);
        c.fillStyle = RED.d1; c.fillRect(x, y + 10, T, 3);
        c.fillStyle = RED.pale; c.fillRect(x, y + 13, T, 1);
      }
      if (lower) {
        if (!upper) { c.fillStyle = RED.mid; c.fillRect(x, y, T, 3); c.fillStyle = RED.rim; c.fillRect(x, y + 3, T, 1); }
        c.fillStyle = RED.d2; c.fillRect(x, y + 9, T, 5);
        c.fillStyle = RED.deep; c.fillRect(x, y + 14, T, 2);
      }
      c.fillStyle = RED.deep; // the cracks that run down it, and its sides where the face ends
      const cr = 2 + Math.floor(r * 11); c.fillRect(x + cr, y + (upper ? 5 : 0), 1, lower ? 10 : T - 5);
      if (hash(tx, ty, 7) < 0.4) c.fillRect(x + ((cr + 7) % 14), y + 4, 1, 7);
      if (kAt(tx - 1, ty) === KIND.open) c.fillRect(x, y, 1, T);
      if (kAt(tx + 1, ty) === KIND.open) c.fillRect(x + T - 1, y, 1, T);
    }
    return pic;
  }
  function chunk(adv, cx, cy) {
    const key = cx + "," + cy;
    let pic = chunks.get(key);
    if (pic) { chunks.delete(key); chunks.set(key, pic); return pic; } // (used again: the last to go)
    pic = chunkPic(adv.canyon.plan, adv.canyon.cols, adv.canyon.rows, cx, cy, adv.canyon.tiles, adv.canyon.drawn, withArt ? sheets() : null);
    chunks.set(key, pic);
    if (chunks.size > KEEP) chunks.delete(chunks.keys().next().value);
    return pic;
  }
  /**
   * One of the low ledges, into `c` (its hill's own picture: the hill's first tile at 0, 0; adventure-draw.js hillPic).
   * Returns null once drawn, or the pictures still on their way (then nothing is drawn: the stand-in stays).
   */
  let softPic = null;
  function ledge(c, high, hill) {
    const im = {}, waits = [];
    for (const [k, f] of Object.entries(LEDGE_ART)) { im[k] = want && want(f); if (!im[k]) waits.push(f); }
    if (waits.length) return waits;
    const P = ledgePieces(high, hill), X = (tx) => (tx - hill.x0) * T, Y = (ty) => (ty - hill.y0) * T;
    const top = (tile, x, y) => c.drawImage(im.top, (tile % 4) * T, Math.floor(tile / 4) * T, T, T, x, y, T, T);
    const under = (tx, ty, w = 1, h = 1) => { for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) c.drawImage(im.under, Math.floor(hash(tx + dx, ty + dy, 5) * Math.max(1, Math.floor(im.under.width / T))) * T, 0, T, T, X(tx + dx), Y(ty + dy), T, T); };
    for (const s of P.shadows) { if (s.s) c.drawImage(im.shadowS, X(s.tx), Y(s.ty)); if (s.e) c.drawImage(im.shadowE, X(s.tx), Y(s.ty)); }
    for (const p of P.cells) {
      const x = X(p.tx), y = Y(p.ty);
      if (p.k === "ramp") { under(p.tx, p.ty, p.w, p.h); c.drawImage(im.ramps, p.sx, p.sy, p.w * T, p.h * T, x, y, p.w * T, p.h * T); }
      else if (p.k === "face") { under(p.tx, p.ty); c.drawImage(im[p.sheet], p.col * T, 0, T, T, x, y, T, T); }
      else if (p.k === "ring") { top(p.tile, x, y); for (const o of p.over) top(o, x, y); }
    }
    for (const p of P.cells) if (p.k === "top") c.drawImage(im.ramps, TINT_AT[0], TINT_AT[1], T, T, X(p.tx), Y(p.ty), T, T);
    // the top's inner edge: in each cell where top and ring meet, the ring's rock over the top's corners wherever the
    // earth's own edge tile is clear there (its rounded corners, its ragged sides)
    if (!softPic) { softPic = document.createElement("canvas"); softPic.width = T; softPic.height = T; }
    const sc = softPic.getContext("2d"), H = T / 2;
    for (const j of P.joins) {
      sc.globalCompositeOperation = "source-over"; sc.clearRect(0, 0, T, T);
      [[1, 0, 0, -1, -1], [2, H, 0, 0, -1], [4, 0, H, -1, 0], [8, H, H, 0, 0]].forEach(([bit, qx, qy, dx, dy]) => { // (each corner: that tile's own rock, its far quarter)
        if (!(j.on & bit)) return;
        const tile = ((j.cx + dx) * 5 + (j.cy + dy) * 3) % 4;
        sc.drawImage(im.top, (tile % 4) * T + H - qx, Math.floor(tile / 4) * T + H - qy, H, H, qx, qy, H, H);
      });
      sc.globalCompositeOperation = "destination-out";
      sc.drawImage(im.soft, (j.mask % 4) * T, Math.floor(j.mask / 4) * T, T, T, 0, 0, T, T);
      c.drawImage(softPic, X(j.cx) - H, Y(j.cy) - H);
    }
    sc.globalCompositeOperation = "source-over";
    return null;
  }
  /** What of the world is on screen (world px), read off the canvas's own transform. */
  function sight() {
    const m = ctx.getTransform(), w = ctx.canvas.width / m.a, h = ctx.canvas.height / m.d;
    return { x: -m.e / m.a, y: -m.f / m.d, w, h };
  }

  /** A sand pit: a funnel of rings turning toward its middle; the nearer someone is to being swallowed, the darker. */
  function pit(p, now, calm) {
    const x = Math.round(p.x), y = Math.round(p.y), turn = calm ? 0 : now / 2600;
    const img = want && want(p.big ? ART.pit : ART.pitSmall);
    if (img) { // (things/sand_pit.png 64 x 64, sand_pit_small.png 48 x 48: six looks, the grooves turning one step each)
      const size = p.big ? 64 : 48;
      ctx.drawImage(img, (calm ? 0 : Math.floor(now / 170) % 6) * size, 0, size, size, x - size / 2, y - size / 2, size, size);
      if (p.sink > 0) { ctx.fillStyle = `rgba(27, 20, 32, ${(0.55 * p.sink).toFixed(2)})`; ctx.beginPath(); ctx.ellipse(x, y, 4 + p.sink * size * 0.16, 3 + p.sink * size * 0.13, 0, 0, Math.PI * 2); ctx.fill(); } // (someone is sinking: its eye widens)
      return;
    }
    ctx.fillStyle = "rgba(205, 104, 61, 0.28)"; ctx.beginPath(); ctx.ellipse(x, y, p.reach, p.reach * 0.86, 0, 0, Math.PI * 2); ctx.fill(); // (its reach: a faint stain on the sand)
    const rings = [[1, RED.sand], [0.78, "#e6904e"], [0.55, RED.rim], [0.34, RED.mid], [0.16, RED.d2]];
    for (const [k, col] of rings) { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y + (1 - k) * 2, p.r * k, p.r * k * 0.86, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = "rgba(69, 41, 63, 0.55)"; ctx.lineWidth = 1; // the grains sliding in: three curved lines, turning
    for (let a = 0; a < 3; a++) {
      ctx.beginPath();
      for (let s = 0; s <= 10; s++) { const k = 1 - s / 11, ang = turn * (1 + s * 0.12) + (a * Math.PI * 2) / 3 + s * 0.42; const px = x + Math.cos(ang) * p.r * k, py = y + Math.sin(ang) * p.r * k * 0.86; if (s) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
      ctx.stroke();
    }
    ctx.fillStyle = RED.deep; ctx.beginPath(); ctx.ellipse(x, y + 2, 3 + p.r * 0.06 + p.sink * p.r * 0.3, 2 + p.r * 0.05 + p.sink * p.r * 0.24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = RED.deep; ctx.beginPath(); ctx.ellipse(x, y, p.r, p.r * 0.86, 0, 0, Math.PI * 2); ctx.stroke();
  }
  /** A cave's mouth in the cliff face: a dark arch two tiles wide and nearly two high, its foot on the ground. */
  let cut = 0;
  const fogOf = new Map(); // (each mouth's fog, 1 full to 0 gone: it thins away when the guardian falls)
  function mouth(l, shut, now, calm, at) {
    const x = Math.round(l.up.x), foot = at ? at.ty * T : Math.floor(l.up.y / T) * T;
    const img = want && want(ART.mouth), fog = want && want(ART.mouthFog), cue = want && want(ART.mouthCue);
    if (img && fog && cue) { // (two columns of the tall face, its bottom row on the face's bottom row; the fog over it; the cue on its threshold)
      const was = fogOf.has(l.id) ? fogOf.get(l.id) : shut ? 1 : 0, to = shut ? 1 : 0;
      const a = calm || Math.abs(to - was) < 0.02 ? to : was + (to - was) * (to ? 0.25 : 0.06);
      fogOf.set(l.id, a);
      const show = mouthShows(shut, a, now, calm), look = MOUTH_LOOK[at && at.look] || 0;
      ctx.drawImage(img, look * 32, 0, 32, 32, x - 16, foot - 32, 32, 32);
      if (show.fog != null) { ctx.save(); ctx.globalAlpha *= a; ctx.drawImage(fog, show.fog * 32, 0, 32, 32, x - 16, foot - 32, 32, 32); ctx.restore(); }
      if (show.cue != null) ctx.drawImage(cue, show.cue * 16, 0, 16, 16, x - 8, foot - 16, 16, 16);
      return;
    }
    ctx.fillStyle = RED.deep; ctx.beginPath(); ctx.moveTo(x - 17, foot); ctx.lineTo(x - 17, foot - 15); ctx.quadraticCurveTo(x - 15, foot - 30, x, foot - 31); ctx.quadraticCurveTo(x + 15, foot - 30, x + 17, foot - 15); ctx.lineTo(x + 17, foot); ctx.fill();
    ctx.fillStyle = "#1b1420"; ctx.beginPath(); ctx.moveTo(x - 14, foot); ctx.lineTo(x - 14, foot - 14); ctx.quadraticCurveTo(x - 12, foot - 27, x, foot - 28); ctx.quadraticCurveTo(x + 12, foot - 27, x + 14, foot - 14); ctx.lineTo(x + 14, foot); ctx.fill();
    ctx.fillStyle = RED.glow; ctx.fillRect(x - 14, foot - 1, 28, 1); // the sill, lit
    if (shut) { ctx.fillStyle = `rgba(144, 94, 169, ${(0.5 + 0.12 * Math.sin(now / 400 + l.id)).toFixed(2)})`; ctx.beginPath(); ctx.ellipse(x, foot - 12, 13, 13, 0, 0, Math.PI * 2); ctx.fill(); }
  }
  /** The way back out, from inside: daylight lying on the floor at the foot of the south wall. */
  function wayOut(l, shut, now, calm) {
    const x = Math.round(l.down.x), y = Math.round(l.down.y);
    const cave = l.look === "cave", img = want && want(cave ? ART.caveExit : ART.templeExit);
    if (img) { // (32 x 32: the doorway's row and the wall under it, six pixels up into the floor)
      const top = (Math.floor(l.down.y / T) + 1) * T - 6;
      ctx.drawImage(img, x - 16, top);
      // shut while the guardian is up: the drawn fog in the doorway, thinning away when the guardian falls. The
      // temple's built doorway is filled by the door fog, cut to its opening; a cave's by the same fog with the
      // cave mouth's wisps across it (OUT_FOG). The purple block until the fog's pictures are in.
      const key = "out" + l.id, was = fogOf.has(key) ? fogOf.get(key) : shut ? 1 : 0, to = shut ? 1 : 0;
      const a = calm || Math.abs(to - was) < 0.02 ? to : was + (to - was) * (to ? 0.25 : 0.06);
      fogOf.set(key, a);
      if (a > 0.02) {
        const lay = (cave ? OUT_FOG.cave : OUT_FOG.temple).map((F) => [F, want && want(ART[F.pic])]);
        ctx.save(); ctx.globalAlpha *= a;
        if (lay.every(([, fog]) => fog)) for (const [F, fog] of lay) ctx.drawImage(fog, outFogFrame(F.pic, now, calm) * 32 + F.sx, F.sy, F.w, F.h, x - 16 + F.dx, top + F.dy, F.w, F.h);
        else { ctx.fillStyle = `rgba(144, 94, 169, ${(0.55 + 0.12 * Math.sin(now / 400 + l.id)).toFixed(2)})`; ctx.fillRect(x - 11, top + 14, 22, 18); }
        ctx.restore();
      }
      return;
    }
    ctx.fillStyle = "rgba(143, 211, 255, 0.16)"; ctx.beginPath(); ctx.ellipse(x, y + 2, 26, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255, 255, 255, 0.22)"; ctx.beginPath(); ctx.ellipse(x, y + 5, 15, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#c7dcd0"; ctx.fillRect(x - 3, y + 4, 6, 1); ctx.fillRect(x - 2, y + 5, 4, 1); ctx.fillRect(x - 1, y + 6, 2, 1); // an arrowhead: out is this way
    if (shut) { ctx.fillStyle = `rgba(144, 94, 169, ${(0.5 + 0.12 * Math.sin(now / 400 + l.id)).toFixed(2)})`; ctx.beginPath(); ctx.ellipse(x, y + 2, 21, 11, 0, 0, Math.PI * 2); ctx.fill(); }
  }

  /** Under everything that stands: the rock, the court's ring, the pits, the caves' mouths and the ways out. */
  function ground(adv, now, calm = false, v = null) {
    const cv = adv.canyon;
    if (!cv || typeof document === "undefined") return;
    const plan = cv.plan;
    const art = !!sheets();
    if (of !== plan || art !== withArt || cut !== (plan.cut || 0)) { chunks.clear(); of = plan; cut = plan.cut || 0; /* (a way broken through the rock: bossplace-breach.js) */ withArt = art; pieces = cliffPieces(plan.kind, cv.cols, cv.rows); } // (the sheets have come in: drawn again, from them)
    const s = sight();
    for (let cy = Math.max(0, Math.floor(s.y / CHUNK)); cy * CHUNK < s.y + s.h && cy * CHUNK < cv.rows * T; cy++)
      for (let cx = Math.max(0, Math.floor(s.x / CHUNK)); cx * CHUNK < s.x + s.w && cx * CHUNK < cv.cols * T; cx++) ctx.drawImage(chunk(adv, cx, cy), cx * CHUNK, cy * CHUNK);
    const near = (p, r) => p.x > s.x - r && p.x < s.x + s.w + r && p.y > s.y - r && p.y < s.y + s.h + r;
    if (near(plan.boss, 60) && !(want && want(ART.plinth) && !(adv.things || []).some((o) => o.kind === "sleeping_boss" || o.kind === "boss_plinth"))) { // where the guardian stands: a ring set in the court's paving (not round the plinth's own picture)
      const x = Math.round(plan.boss.x), y = Math.round(plan.boss.y);
      ctx.strokeStyle = "rgba(62, 53, 70, 0.55)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(x, y, 46, 30, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "rgba(253, 203, 176, 0.35)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(x, y, 42, 27, 0, 0, Math.PI * 2); ctx.stroke();
      for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; ctx.fillStyle = "rgba(62, 53, 70, 0.55)"; ctx.fillRect(Math.round(x + Math.cos(a) * 44) - 1, Math.round(y + Math.sin(a) * 28.5) - 1, 3, 3); }
    }
    for (const p of cv.pits) if (near(p, p.reach + 4)) pit(p, now, calm);
    { // under whoever a pit is drawing in: a streak of sand sliding toward its eye (things/sand_pit_pull.png, 16 x 16, four looks), turned that way
      const pull = want && want(ART.pull);
      if (pull) for (const q of [v && v.me, ...((adv.foes || []).filter((f) => !f.fly && !f.guardian && !f.leaving))]) {
        const p = q && near(q, 20) ? pulledBy(cv.pits, q.x, q.y) : null;
        if (!p) continue;
        ctx.save(); ctx.translate(Math.round(q.x), Math.round(q.y)); ctx.rotate(Math.round(Math.atan2(p.y - q.y, p.x - q.x) / (Math.PI / 4)) * (Math.PI / 4));
        ctx.drawImage(pull, (calm ? 0 : Math.floor(now / 110) % 4) * 16, 0, 16, 16, -8, -8, 16, 16); ctx.restore();
      }
    }
    // the plinths: the monument's in the court while no boss of its own stands there (whole, then cracked and empty
    // once it has stepped off: things/monument_plinth.png, two looks of 64 x 32), the vault's where its find lies
    // (things/temple_plinth.png, two looks of 32 x 32: plain, and lit once the door is open)
    const own = (adv.things || []).some((o) => o.kind === "sleeping_boss" || o.kind === "boss_plinth"), mp = !own && want && want(ART.plinth);
    if (mp && near(plan.boss, 60)) ctx.drawImage(mp, adv.phase === "explore" ? 0 : 64, 0, 64, 32, Math.round(plan.boss.x) - 32, Math.round(plan.boss.y) - 20, 64, 32);
    const vp = plan.rooms && plan.rooms.plinth, vimg = vp && near(vp, 40) && want && want(ART.vaultPlinth);
    if (vimg) ctx.drawImage(vimg, plan.doors && plan.doors.vault && plan.doors.vault.open ? 32 : 0, 0, 32, 32, Math.round(vp.x) - 16, Math.round(vp.y) - 20, 32, 32);
    // old marks on the caves' walls (things/wall_marks.png, three looks of 32 x 16): across the foot of a north wall
    const wm = (plan.wallMarks || []).length && want && want(ART.marks);
    if (wm) for (const k of plan.wallMarks) if (near(k, 40)) ctx.drawImage(wm, k.v * 32, 0, 32, 16, k.x - 16, k.y - 8, 32, 16);
    const fl = adv.floors;
    if (fl) for (const l of fl.links) {
      if (fl.at === 0 && l.look === "cave" && near(l.up, 40)) mouth(l, fl.shut, now, calm, (plan.mouths || []).find((q) => q.id === l.name));
      if (fl.at !== 0 && near(l.down, 40)) wayOut(l, fl.shut, now, calm);
    }
  }

  /** What stands and is sorted among the creatures: the shrine house, the rock arch over the neck, the temple's doors. */
  const shrine = { kind: "canyon_shrine" }, arch = { kind: "canyon_arch" }, monument = { kind: "canyon_monument" };
  const doors = { vault: { kind: "canyon_door" }, key: { kind: "canyon_door" } };
  const legs = [{ kind: "canyon_leg" }, { kind: "canyon_leg" }];
  let spanA = 1; // (the span's see-through, eased)
  function things(adv, put, seen) {
    const plan = adv.canyon && adv.canyon.plan;
    if (!plan) return;
    const sh = plan.shrine, x = sh.x0 * T, foot = (sh.y + 1) * T;
    if (seen(x - 8, foot - 100, x + sh.w * T + 8, foot)) { Object.assign(shrine, { x: x + (sh.w * T) / 2, y: foot, w: sh.w * T, plan, shut: !!(adv.floors && adv.floors.shut) }); put(foot - 1, 11, shrine); }
    // the doors inside the temple (advcanyon.js `doors`): each a slab in a north wall, seen from the front. The vault's
    // shows as many lit sockets as seal stones are lit; an open one shows the way through.
    for (const id of ["vault", "key"]) {
      const d = plan.doors && plan.doors[id];
      if (!d || !d.at || !seen(d.at.x - 26, d.at.y - 50, d.at.x + 26, d.at.y + 2)) continue;
      const seals = id === "vault" ? adv.things.find((o) => o.kind === "seals") : null;
      const lit = seals ? (seals.marks || []).filter((m) => m.lit).length : 0;
      Object.assign(doors[id], { x: d.at.x, y: d.at.y, frame: d.open ? DOOR_OPEN : Math.min(4, lit) });
      put(d.at.y - 1, 11, doors[id]);
    }
    const a = plan.arch;
    // the arch over the neck: two feet (prop_arch_leg.png, 16 x 48: the west one, the east one) and the span across
    // them (things/arch_span.png, 80 x 32, its top 16 px above the feet's tops). Each foot is sorted by its own
    // bottom; the span with them, so whoever walks under it is drawn first and shows in the gap beneath.
    const feet = plan.archLegs || [];
    if (feet.length === 2 && seen(a.x - 50, a.y - 70, a.x + 50, a.y + 12)) {
      const foot = feet[0].y, mid = (feet[0].x + feet[1].x) / 2;
      feet.forEach((f, k) => { Object.assign(legs[k], { x: f.x, y: f.y, east: f.east }); put(f.y - 1, 11, legs[k]); });
      Object.assign(arch, { x: mid, y: foot, built: true }); put(foot, 11, arch);
    } else if (seen(a.x - 70, a.y - 60, a.x + 70, a.y + 8)) { Object.assign(arch, { x: a.x, y: a.y, built: false }); put(a.y + 6, 11, arch); }
    // the carved monument in the court. It stands only until the guardian wakes: the guardian is the monument come
    // alive (the foes session's), so once woken, or beaten, the court's middle is bare. Only a picture: the boss's
    // spot stays open ground, as that session asked. With El Testigo in the game (adv_bosses_new) he is the monument.
    const b = plan.boss;
    if (adv.phase === "explore" && seen(b.x - 32, b.y - 76, b.x + 32, b.y + 10) && !adv.things.some((o) => o.kind === "sleeping_boss")) { Object.assign(monument, { x: b.x, y: b.y }); put(b.y, 11, monument); }
  }
  function thing(t, now, calm = false, v = null) {
    const x = Math.round(t.x), y = Math.round(t.y);
    if (t.kind === "canyon_leg") {
      const img = want && want(ART.leg);
      if (img) ctx.drawImage(img, t.east ? 16 : 0, 0, 16, 48, x - 8, y - 48, 16, 48);
      else { ctx.fillStyle = RED.deep; ctx.fillRect(x - 7, y - 46, 14, 46); ctx.fillStyle = RED.hi; ctx.fillRect(x - 6, y - 45, 10, 44); } // (the stand-in: a plain pillar of rock)
      return;
    }
    if (t.kind === "canyon_arch" && t.built) {
      const img = want && want(ART.span);
      if (img) {
        // (someone behind the span, north of the feet's line: it thins, as a big tree's crown does, so they stay in sight)
        const behind = (q) => !!q && q.x > x - 44 && q.x < x + 44 && q.y < y - 14 && q.y > y - 74;
        const thin = !!v && (behind(v.me) || ((v.adv && v.adv.foes) || []).some((f) => !f.leaving && behind(f)) || (v.zones || []).some(behind));
        const to = thin ? SPAN_THIN : 1; spanA = calm || Math.abs(to - spanA) < 0.02 ? to : spanA + (to - spanA) * 0.18;
        ctx.save(); ctx.globalAlpha *= spanA; ctx.drawImage(img, x - 40, y - 64); ctx.restore();
        return;
      }
    }
    if (t.kind === "canyon_monument") { // a stand-in: a tall carved pillar on a stepped foot, its own world's marks cut in it
      // (broad and squat, a watcher's shape: a stepped foot, a wide body with shoulders, a head block with two hollows)
      ctx.fillStyle = "rgba(46, 34, 47, 0.28)"; ctx.beginPath(); ctx.ellipse(x, y + 1, 30, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = STONE.shade; ctx.fillRect(x - 26, y - 6, 52, 7);
      ctx.fillStyle = STONE.mid; ctx.fillRect(x - 22, y - 12, 44, 7);
      ctx.fillStyle = STONE.base; ctx.fillRect(x - 18, y - 44, 36, 33); // the body
      ctx.fillStyle = STONE.hi; ctx.fillRect(x - 18, y - 44, 3, 33); ctx.fillRect(x - 22, y - 48, 44, 5); // its lit side, its shoulders
      ctx.fillStyle = STONE.mid; ctx.fillRect(x + 13, y - 43, 5, 32); ctx.fillRect(x - 22, y - 44, 44, 1);
      ctx.fillStyle = STONE.base; ctx.fillRect(x - 11, y - 64, 22, 16); // the head
      ctx.fillStyle = STONE.hi; ctx.fillRect(x - 11, y - 64, 3, 16); ctx.fillRect(x - 13, y - 67, 26, 4);
      ctx.fillStyle = STONE.mid; ctx.fillRect(x + 7, y - 63, 4, 15);
      ctx.fillStyle = STONE.dark; // the carving: two hollows in the head, a ring and three bars on the body
      ctx.fillRect(x - 7, y - 58, 4, 3); ctx.fillRect(x + 3, y - 58, 4, 3);
      ctx.fillRect(x - 5, y - 40, 10, 1); ctx.fillRect(x - 5, y - 32, 10, 1); ctx.fillRect(x - 6, y - 39, 1, 7); ctx.fillRect(x + 5, y - 39, 1, 7);
      for (let k = 0; k < 3; k++) ctx.fillRect(x - 10, y - 27 + k * 5, 20, 2);
      ctx.fillStyle = STONE.gold; ctx.fillRect(x - 1, y - 37, 2, 2);
      return;
    }
    if (t.kind === "canyon_arch") { // a span of red rock from wall to wall, a creature's height up: walked under
      ctx.fillStyle = "rgba(46, 34, 47, 0.25)"; ctx.fillRect(x - 52, y - 2, 104, 5); // its shadow on the ground
      ctx.fillStyle = RED.deep; ctx.beginPath(); ctx.moveTo(x - 58, y - 30); ctx.quadraticCurveTo(x, y - 60, x + 58, y - 30); ctx.lineTo(x + 58, y - 44); ctx.quadraticCurveTo(x, y - 76, x - 58, y - 44); ctx.fill();
      ctx.fillStyle = RED.hi; ctx.beginPath(); ctx.moveTo(x - 57, y - 32); ctx.quadraticCurveTo(x, y - 61, x + 57, y - 32); ctx.lineTo(x + 57, y - 42); ctx.quadraticCurveTo(x, y - 73, x - 57, y - 42); ctx.fill();
      ctx.fillStyle = RED.glow; ctx.beginPath(); ctx.moveTo(x - 57, y - 40); ctx.quadraticCurveTo(x, y - 71, x + 57, y - 40); ctx.lineTo(x + 57, y - 42); ctx.quadraticCurveTo(x, y - 73, x - 57, y - 42); ctx.fill();
      ctx.fillStyle = RED.pale; ctx.beginPath(); ctx.moveTo(x - 57, y - 36); ctx.quadraticCurveTo(x, y - 66, x + 57, y - 36); ctx.lineTo(x + 57, y - 37.5); ctx.quadraticCurveTo(x, y - 67.5, x - 57, y - 37.5); ctx.fill();
      return;
    }
    if (t.kind === "canyon_door") { // (things/sealed_door.png: 48 x 48 a look, 0-4 sockets lit, then open)
      const img = want && want(ART.door);
      if (img) { ctx.drawImage(img, t.frame * 48, 0, 48, 48, x - 24, y - 44, 48, 48); return; } // (its sill four pixels onto the room's floor, as it was drawn to stand)
      ctx.fillStyle = STONE.ink; ctx.fillRect(x - 24, y - 40, 48, 40); // the stand-in: a lintel, two posts, the slab or the dark
      ctx.fillStyle = STONE.mid; ctx.fillRect(x - 23, y - 39, 46, 6); ctx.fillRect(x - 23, y - 33, 6, 33); ctx.fillRect(x + 17, y - 33, 6, 33);
      if (t.frame === DOOR_OPEN) return;
      ctx.fillStyle = STONE.base; ctx.fillRect(x - 15, y - 31, 30, 31);
      for (let k = 0; k < 4; k++) { ctx.fillStyle = STONE.ink; ctx.fillRect(x - 14 + k * 7, y - 20, 6, 6); ctx.fillStyle = k < t.frame ? STONE.gold : STONE.dark; ctx.fillRect(x - 13 + k * 7, y - 19, 4, 4); }
      return;
    }
    if (t.kind !== "canyon_shrine") return;
    { // the shrine house from its picture (96 x 80, standing on its foot's bottom edge; the doorway its middle two tiles)
      const img = want && want(ART.shrine);
      if (img) {
        ctx.drawImage(img, x - 48, y - 80);
        if (t.shut) { const fog = want(ART.fog); if (fog) ctx.drawImage(fog, (calm ? 0 : Math.floor(now / 180) % 4) * 32, 0, 32, 32, x - 16, y - 37, 32, 32); else { ctx.fillStyle = `rgba(144, 94, 169, ${(0.5 + 0.12 * Math.sin(now / 400)).toFixed(2)})`; ctx.fillRect(x - 14, y - 34, 28, 30); } }
        if (t.plan.golden) { // late in the day the disc on the comb catches the sun: a glint, now and then
          const gl = want(ART.glint), at = calm ? 250 : now % 5600;
          if (gl && at < 600) ctx.drawImage(gl, Math.floor(at / 100) * 32, 0, 32, 32, x - 16, y - 80 + 6 - 16, 32, 32);
        }
        return;
      }
    }
    // (the stand-in, until the picture is in): thick sandstone walls leaning in a little, a flat roof with a stepped comb, a wide dark doorway
    const w = t.w, l = x - w / 2;
    ctx.fillStyle = "rgba(46, 34, 47, 0.3)"; ctx.fillRect(l + 2, y - 2, w, 5);
    ctx.fillStyle = STONE.ink; ctx.beginPath(); ctx.moveTo(l, y); ctx.lineTo(l + 4, y - 44); ctx.lineTo(l + w - 4, y - 44); ctx.lineTo(l + w, y); ctx.fill();
    ctx.fillStyle = STONE.base; ctx.beginPath(); ctx.moveTo(l + 1, y - 1); ctx.lineTo(l + 5, y - 43); ctx.lineTo(l + w - 5, y - 43); ctx.lineTo(l + w - 1, y - 1); ctx.fill();
    ctx.fillStyle = STONE.mid; for (let r = 0; r < 4; r++) { ctx.fillRect(l + 3, y - 11 - r * 10, w - 6, 1); for (let b = (r % 2) * 8 + 8; b < w - 8; b += 16) ctx.fillRect(l + b, y - 10 - r * 10, 1, 9); }
    ctx.fillStyle = STONE.hi; ctx.fillRect(l + 5, y - 43, w - 10, 2);
    ctx.fillStyle = STONE.ink; ctx.fillRect(l + 2, y - 50, w - 4, 7); // the roof's edge
    ctx.fillStyle = STONE.mid; ctx.fillRect(l + 3, y - 49, w - 6, 5);
    ctx.fillStyle = STONE.hi; ctx.fillRect(l + 3, y - 49, w - 6, 1);
    for (const [dx, dw, dh] of [[-30, 60, 6], [-20, 40, 12], [-10, 20, 18]]) { // the comb: three steps up to its middle
      ctx.fillStyle = STONE.ink; ctx.fillRect(x + dx - 1, y - 50 - dh - 1, dw + 2, dh + 1);
      ctx.fillStyle = STONE.base; ctx.fillRect(x + dx, y - 50 - dh, dw, dh);
      ctx.fillStyle = STONE.hi; ctx.fillRect(x + dx, y - 50 - dh, dw, 1);
    }
    ctx.fillStyle = STONE.gold; ctx.beginPath(); ctx.arc(x, y - 60, 3, 0, Math.PI * 2); ctx.fill(); // the disc of pale gold in the comb
    ctx.fillStyle = STONE.mid; ctx.fillRect(x - 1, y - 61, 2, 2);
    ctx.fillStyle = STONE.ink; ctx.fillRect(x - 17, y - 30, 34, 30); // the doorway, under a heavy lintel
    ctx.fillStyle = "#1b1420"; ctx.fillRect(x - 14, y - 27, 28, 27);
    ctx.fillStyle = STONE.hi; ctx.fillRect(x - 19, y - 33, 38, 3);
    ctx.fillStyle = STONE.shade; ctx.fillRect(x - 19, y - 30, 38, 1);
    if (t.shut) { ctx.fillStyle = `rgba(144, 94, 169, ${(0.5 + 0.12 * Math.sin(now / 400)).toFixed(2)})`; ctx.fillRect(x - 14, y - 27, 28, 27); }
    if (t.plan.golden) { // late in the day the disc catches the sun: a glint, now and then
      const k = calm ? 0.6 : Math.max(0, Math.sin(now / 900)) ** 6;
      if (k > 0.02) { ctx.fillStyle = `rgba(255, 255, 255, ${k.toFixed(2)})`; ctx.fillRect(x - 1, y - 60 - 9 * k - 1, 2, 18 * k + 2); ctx.fillRect(x - 9 * k - 1, y - 61, 18 * k + 2, 2); ctx.fillStyle = `rgba(249, 194, 43, ${(k * 0.5).toFixed(2)})`; ctx.beginPath(); ctx.arc(x, y - 60, 3 + 5 * k, 0, Math.PI * 2); ctx.fill(); }
    }
  }
  return { ledge, ground, things, thing };
}
