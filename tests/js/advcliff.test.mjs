// Cíbola's tall cliff (the owner's pick, 2026-12-24; the art chat's sheets in web/game-art/adventure/cliffs/). The
// rules for picking a piece are the art's own, game/art-src/adventure/plans/canyon_tall/README.md; `cliffPieces` in
// advcanyon-draw.js is the game's reading of them, `squareWalls` in advcanyon.js makes the canyon's ragged walls
// shapes those pieces fit. The drawer is run here against a pretend canvas: no browser.
import { test } from "node:test";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import * as CN from "../../web/js/game/advcanyon.js";
import * as CD from "../../web/js/game/advcanyon-draw.js";
import * as AR from "../../web/js/game/advareas.js";
import * as battlemap from "../../web/js/game/battlemap.js";

const { KIND } = CN, T = 16;
const SEEDS = Array.from({ length: 30 }, (_, k) => k + 1);
const canyon = (seed, keys = false) => CN.makeCanyon(seed, battlemap, null, { keys });
/** A map in the README's letters ('.' floor, 'T' top, 'F' face) and the pieces picked on it. */
function letters(rows) {
  const cols = rows[0].length, kind = new Uint8Array(rows.length * cols);
  rows.forEach((r, y) => { assert.equal(r.length, cols); for (let x = 0; x < cols; x++) kind[y * cols + x] = { ".": KIND.open, T: KIND.top, F: KIND.face }[r[x]]; });
  return CD.cliffPieces(kind, cols, rows.length);
}
const name = (P, x, y) => { const p = P.piece(x, y); return p ? `${p.name}${p.row ? ":" + p.row : ""}` : null; };

test("the sheets are the sizes the README gives, and the game's numbers for them agree", () => {
  const size = (f) => { const b = readFileSync(new URL(`../../web/game-art/${f}`, import.meta.url)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
  assert.deepEqual(size(CD.CLIFF_ART.face), [CD.FACE_COLS * T, 3 * T]);
  assert.deepEqual(size(CD.CLIFF_ART.ends), [Object.keys(CD.END_COL).length * T, 3 * T]);
  assert.deepEqual(size(CD.CLIFF_ART.top), [4 * T, 4 * T]);
  assert.deepEqual(size(CD.CLIFF_ART.shadowS), [T, T]);
  assert.deepEqual(size(CD.CLIFF_ART.shadowE), [T / 2, T]);
  assert.equal(CD.FACE_COLS, 13);
  assert.deepEqual(CD.FACE_ROW, { top: 0, mid: 1, foot: 2 });
  assert.deepEqual(Object.keys(CD.END_COL), ["end_w", "end_e", "inner_w", "inner_e", "pillar"]); // (left to right on the sheet)
  assert.deepEqual(Object.keys(CD.TOP_TILE), ["fill_a", "fill_b", "fill_c", "fill_d", "n_a", "n_b", "w_a", "w_b", "e_a", "e_b", "nw", "ne", "we", "nwe", "inner_nw", "inner_ne"]); // (left to right, then down)
  assert.deepEqual(Object.values(CD.TOP_TILE), Array.from({ length: 16 }, (_, k) => k));
  assert.equal(CN.FACE_ROWS, 3, "a face is up to three tiles high");
});

test("a face tile's row: top, mid, foot, and the face one tile high", () => {
  const P = letters([
    ".......",
    ".TTTTT.",
    ".FFFTT.",
    ".FFFFF.",
    ".FFF...",
    ".......",
  ]);
  assert.deepEqual([P.piece(2, 2).row, P.piece(2, 3).row, P.piece(2, 4).row], ["top", "mid", "foot"]);
  assert.equal(P.piece(5, 3).row, "one", "neither above nor below is face");
  assert.equal(CD.ONE_SPLIT, 10, "rows 0-9 of the top piece, then rows 10-15 of the foot piece");
  assert.equal(P.piece(0, 0), null, "floor has no piece");
});

test("a face tile's sides and its piece: open to floor, inner to a top, and to another face by where that one begins", () => {
  //            0123456789
  const P = letters([
    "..........",
    ".TTTTTTT..",
    ".TTFFFTT..",   // (cols 3-5: a recess, its face begins a row higher than the walls' beside it)
    ".FFFFFFF..",
    ".FFFFFFF..",
    ".FF...FF..",
    "..........",
    "..T.......",   // a pillar: one tile wide
    "..F.......",
    "..F.......",
    "..........",
  ]);
  // floor beside it: open
  assert.deepEqual([P.side(1, 3, -1), P.side(7, 4, 1)], ["open", "open"]);
  // a top beside it: inner
  assert.deepEqual([P.side(3, 2, -1), P.side(5, 2, 1)], ["inner", "inner"]);
  // a face that begins on the same row: same
  assert.deepEqual([P.side(1, 3, 1), P.side(4, 2, -1), P.side(4, 2, 1)], ["same", "same", "same"]);
  // a face that begins lower stands in front: inner. One that begins higher is behind: open.
  assert.deepEqual([P.side(3, 3, -1), P.side(5, 4, 1)], ["inner", "inner"], "the recess, toward the walls in front of it");
  assert.deepEqual([P.side(2, 3, 1), P.side(6, 4, -1)], ["open", "open"], "the walls, toward the recess behind them");
  // the piece: both open a pillar; west open end_w, east open end_e; west inner inner_w, east inner inner_e; else the strip
  assert.deepEqual([name(P, 2, 8), name(P, 2, 9)], ["pillar:top", "pillar:foot"]);
  assert.deepEqual([name(P, 1, 3), name(P, 1, 5)], ["end_w:top", "end_w:foot"]);
  assert.deepEqual([name(P, 7, 3), name(P, 7, 5)], ["end_e:top", "end_e:foot"]);
  assert.deepEqual([name(P, 3, 2), name(P, 3, 3), name(P, 3, 4)], ["inner_w:top", "inner_w:mid", "inner_w:foot"]);
  assert.deepEqual([name(P, 5, 2), name(P, 5, 4)], ["inner_e:top", "inner_e:foot"]);
  assert.equal(name(P, 4, 3), "strip:mid");
  assert.deepEqual([name(P, 2, 4), name(P, 6, 4)], ["end_e:mid", "end_w:mid"], "the walls' ends at the recess: open wins");
  // the sheet and the column of each
  assert.deepEqual([P.piece(4, 3).sheet, P.piece(4, 3).col], ["face", 4]);
  for (const [x, y, n] of [[1, 3, "end_w"], [7, 3, "end_e"], [3, 2, "inner_w"], [5, 2, "inner_e"], [2, 8, "pillar"]]) assert.deepEqual([P.piece(x, y).sheet, P.piece(x, y).col], ["ends", CD.END_COL[n]], n);
  // west is asked first: open on the west and inner on the east is end_w
  const Q = letters(["......", "..TTT.", "..FTT.", "..FFF.", "......"]);
  assert.deepEqual([Q.side(2, 2, -1), Q.side(2, 2, 1), name(Q, 2, 2)], ["open", "inner", "end_w:top"]);
});

test("the face strip wraps every 13 tiles: a long wall never repeats inside 13", () => {
  const W = 30, P = letters([".".repeat(W), "." + "T".repeat(W - 2) + ".", "." + "F".repeat(W - 2) + ".", "." + "F".repeat(W - 2) + ".", ".".repeat(W)]);
  const cols = [];
  for (let x = 2; x < W - 2; x++) { const p = P.piece(x, 2); assert.equal(p.sheet, "face"); assert.equal(p.col, x % 13); cols.push(p.col); }
  for (let k = 0; k + 13 <= cols.length; k++) assert.equal(new Set(cols.slice(k, k + 13)).size, 13);
});

test("a top tile: fill, the north, west and east edges and their corners, by the README's table", () => {
  const P = letters([
    ".........",
    ".TTT.T.T.",
    ".TTT.T.T.",
    ".TTT.T.F.",
    ".FFF.F...",
    ".........",
  ]);
  // none open: fill, variant (x*5 + y*3) % 4
  assert.equal(name(P, 2, 2), ["fill_a", "fill_b", "fill_c", "fill_d"][(2 * 5 + 2 * 3) % 4]);
  // one side: two variants by (x + y) % 2
  assert.equal(name(P, 2, 1), (2 + 1) % 2 ? "n_b" : "n_a");
  assert.equal(name(P, 1, 2), (1 + 2) % 2 ? "w_b" : "w_a");
  assert.equal(name(P, 3, 2), (3 + 2) % 2 ? "e_b" : "e_a");
  assert.deepEqual([name(P, 1, 3), name(P, 3, 3)], ["w_a", "e_a"]);
  // two and three
  assert.deepEqual([name(P, 1, 1), name(P, 3, 1), name(P, 5, 2), name(P, 5, 1), name(P, 7, 1)], ["nw", "ne", "we", "nwe", "nwe"]);
  // every one of the eight, counted on a map that has them all, and each tile's number on the sheet
  for (const [x, y] of [[2, 2], [2, 1], [1, 2], [3, 2], [1, 1], [3, 1], [5, 2], [5, 1]]) { const p = P.piece(x, y); assert.deepEqual([p.sheet, p.tile], ["top", CD.TOP_TILE[p.name]]); assert.deepEqual(p.over, []); }
  // west and east count as open beside a face too, not only beside floor
  const Q = letters(["......", ".TTT..", ".TTF..", ".FFF..", "......"]);
  assert.equal(name(Q, 2, 2), "e_a", "a top with a face to its east");
  const fills = new Set();
  const big = letters(Array.from({ length: 8 }, () => "T".repeat(8)));
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { assert.equal(big.piece(x, y).name, ["fill_a", "fill_b", "fill_c", "fill_d"][(x * 5 + y * 3) % 4]); fills.add(big.piece(x, y).name); }
  assert.equal(fills.size, 4);
});

test("the inner corners are overlays on a top tile: floor to the north-west (or north-east), rock to the north and that side", () => {
  const P = letters([
    ".....",
    "..T..",
    ".TTT.",
    ".TTT.",
    ".FFF.",
    ".....",
  ]);
  assert.deepEqual(P.piece(2, 2).over, [CD.TOP_TILE.inner_nw, CD.TOP_TILE.inner_ne]);
  assert.equal(P.piece(2, 2).name, "fill_" + "abcd"[(2 * 5 + 2 * 3) % 4], "under the overlays, the tile its own sides give");
  assert.deepEqual(P.piece(1, 2).over, [], "north open: the n edge, no overlay");
  assert.deepEqual(P.piece(2, 3).over, [], "the tile north-west is rock");
  const Q = letters(["....", "..TT", ".TTT", ".FFF", "...."]);
  assert.deepEqual(Q.piece(2, 2).over, [CD.TOP_TILE.inner_nw], "only the west one");
  const R = letters(["....", "TT..", "TTT.", "FFF.", "...."]);
  assert.deepEqual(R.piece(1, 2).over, [CD.TOP_TILE.inner_ne], "only the east one");
});

test("off the map is rock: a face's side there is the same wall, a top's west side at x = 0 is not open", () => {
  const P = letters([
    "TTT..",
    "FFF..",
    "FFF..",
    ".....",
  ]);
  assert.equal(P.side(0, 1, -1), "same");
  assert.deepEqual([name(P, 0, 1), name(P, 1, 1), name(P, 2, 2)], ["strip:top", "strip:top", "end_e:foot"]);
  assert.equal(name(P, 0, 0), "fill_a", "north and west are off the map: neither is open");
  assert.equal(name(P, 2, 0), "e_a");
  assert.equal(P.piece(-1, 0), null); assert.equal(P.piece(0, 9), null);
});

test("the floor's shadows: under a face's foot, and on the tile east of rock", () => {
  const P = letters([
    "......",
    ".TT...",
    ".FF...",
    "......",
    "......",
  ]);
  assert.deepEqual(P.shadow(1, 3), { s: true, e: false });
  assert.deepEqual(P.shadow(2, 3), { s: true, e: false });
  assert.deepEqual(P.shadow(3, 1), { s: false, e: true }, "east of a top");
  assert.deepEqual(P.shadow(3, 2), { s: false, e: true }, "east of a face");
  assert.deepEqual(P.shadow(3, 3), { s: false, e: false });
  assert.deepEqual(P.shadow(1, 0), { s: false, e: false }, "north of the rock: none");
  assert.deepEqual(P.shadow(1, 1), { s: false, e: false }, "rock has none");
  assert.deepEqual(P.shadow(0, 2), { s: false, e: true }, "the level's edge is rock");
});

test("the art chat's own test map (preview.py CHECK) comes out piece for piece", () => {
  const CHECK = [
    "..............................",
    ".TTTTTTTTTTTTTTTTTTTT.........",
    ".TTTTTTTTTTTTTTTTTTTT...T.....",
    ".FFFFFFFFFFFFFFFFFFFF...T.....",
    ".FFFFFFFFFFFFFFFFFFFF...F.....",
    ".FFFFFFFFFFFFFFFFFFFF...F.....",
    "..............................",
    "..............................",
    ".TTTTTTTTTTTTT................",
    ".TTTTTTTTTTTTT......TTTTTTTT..",
    ".TTTTTTTTFFFFF......TTTTTTTT..",
    ".TTTTTTTTFFFFF......FFFFTTTT..",
    ".FFFFFFFFFFFFF..........FFFF..",
    ".FFFFFFFF...............FFFF..",
    ".FFFFFFFF.....................",
    "..............................",
  ];
  const P = letters(CHECK), count = {};
  for (let y = 0; y < CHECK.length; y++) for (let x = 0; x < CHECK[0].length; x++) { const p = P.piece(x, y); if (p) count[name(P, x, y).replace(/_[ab]$|_[abcd]$/, "")] = (count[name(P, x, y).replace(/_[ab]$|_[abcd]$/, "")] || 0) + 1; }
  // the long wall: 20 tiles, its two ends, 18 of strip a row
  assert.deepEqual([name(P, 1, 3), name(P, 1, 4), name(P, 1, 5), name(P, 20, 3), name(P, 20, 5)], ["end_w:top", "end_w:mid", "end_w:foot", "end_e:top", "end_e:foot"]);
  assert.deepEqual([count["strip:top"] >= 18, name(P, 10, 4), name(P, 14, 5)], [true, "strip:mid", "strip:foot"]);
  // the pillar: a top two tiles long (nwe, then we) over two of face
  assert.deepEqual([name(P, 24, 2), name(P, 24, 3), name(P, 24, 4), name(P, 24, 5)], ["nwe", "we", "pillar:top", "pillar:foot"]);
  // the inner corner: the back wall's first column stands in the corner all the way down (beside it a top, then the
  // front wall, whose face begins lower); the front wall ends open toward it
  assert.deepEqual([name(P, 9, 10), name(P, 9, 11), name(P, 9, 12), name(P, 8, 12), name(P, 8, 14), name(P, 13, 10), name(P, 13, 12)], ["inner_w:top", "inner_w:mid", "inner_w:foot", "end_e:top", "end_e:foot", "end_e:top", "end_e:foot"]);
  // the low wall and its corner: a face one tile high, standing back beside the one two high in front of it
  assert.deepEqual([name(P, 20, 11), name(P, 21, 11), name(P, 23, 11), name(P, 24, 12), name(P, 24, 13), name(P, 27, 13)], ["end_w:one", "strip:one", "inner_e:one", "end_w:top", "end_w:foot", "end_e:foot"]);
  assert.equal(name(P, 24, 11), "w_b", "the top over the front wall: open to the low face on its west");
  // (the whole map was laid out with the game's picks and with preview.py's, and the two pictures compared pixel for
  // pixel, 2026-12-24: the same. These are its pieces, counted.)
  assert.deepEqual(count, { nw: 3, n: 35, ne: 3, w: 6, fill: 49, e: 6, nwe: 1, we: 1, "end_w:top": 3, "strip:top": 29, "end_e:top": 4, "end_w:mid": 2, "strip:mid": 27, "end_e:mid": 3, "end_w:foot": 3, "strip:foot": 29, "end_e:foot": 4,
    "pillar:top": 1, "pillar:foot": 1, "inner_w:top": 1, "inner_w:mid": 1, "inner_w:foot": 1, "end_w:one": 1, "strip:one": 2, "inner_e:one": 1 });
});

// ---------- the real map ----------

/** What the rules make of a canyon's walls. */
function audit(m) {
  const cols = CN.COLS, rows = CN.ROWS, kind = m.canyon.kind, P = CD.cliffPieces(kind, m.cols, m.rows);
  const k = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows ? KIND.top : kind[y * m.cols + x]);
  const out = { names: new Set(), tall: [], oneWide: [], mixed: [], twoSided: [], bad: [] };
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const p = P.piece(x, y), kd = k(x, y);
    if (kd === KIND.open || kd === KIND.inside) { assert.equal(p, null); continue; }
    if (!p) { out.bad.push([x, y, "no piece"]); continue; }
    out.names.add(p.name);
    if (p.sheet === "top") { if (!(p.tile >= 0 && p.tile <= 13 && p.over.every((o) => o === 14 || o === 15) && CD.TOP_TILE[p.name] === p.tile)) out.bad.push([x, y, p.name]); continue; }
    if (!(p.sheet === "face" ? p.name === "strip" && p.col >= 0 && p.col < CD.FACE_COLS : p.sheet === "ends" && CD.END_COL[p.name] === p.col) || !["top", "mid", "foot", "one"].includes(p.row)) out.bad.push([x, y, p.name]);
    if (p.west !== "same" && p.east !== "same" && p.name !== "pillar") out.twoSided.push([x, y]);
    if (k(x, y + 1) !== KIND.open) continue;
    let h = 1; while (k(x, y - h) === KIND.face) h++;
    if (h > CN.FACE_ROWS) out.tall.push([x, y, h]);
    const foot = (q) => k(q, y) === KIND.face && k(q, y + 1) === KIND.open;
    if (!foot(x - 1)) { let len = 1; const hs = new Set([h]); for (; foot(x + len); len++) { let q = 1; while (k(x + len, y - q) === KIND.face) q++; hs.add(q); } if (len === 1) out.oneWide.push([x, y]); if (hs.size > 1) out.mixed.push([x, y]); }
  }
  return out;
}

test("the whole real map: every rock tile has a piece the sheets hold, no face is over three tiles, a wall is one height", () => {
  const seen = new Set();
  let oneWide = 0, twoSided = 0;
  for (const seed of SEEDS) {
    const m = canyon(seed, seed % 2 === 0), a = audit(m);
    assert.deepEqual(a.bad, [], `seed ${seed}: an unknown piece`);
    assert.deepEqual(a.tall, [], `seed ${seed}: a face over three tiles`);
    assert.deepEqual(a.mixed, [], `seed ${seed}: a wall of two heights along one foot`);
    oneWide += a.oneWide.length; twoSided += a.twoSided.length;
    for (const n of a.names) seen.add(n);
    // what the pictures call rock is what blocks: a top or a face is a wall tile, open ground is not the canyon's rock
    for (let y = 0; y < CN.ROWS; y++) for (let x = 0; x < CN.COLS; x++) {
      const i = y * m.cols + x, kd = m.canyon.kind[i];
      if (kd === KIND.top || kd === KIND.face) { assert.equal(m.advTiles[i], CN.WALL, `seed ${seed}: rock at ${x},${y} blocks`); assert.equal(battlemap.TERRAIN[m.tiles[i]].walk, false); }
      else if (kd === KIND.open) assert.notEqual(m.advTiles[i], CN.WALL, `seed ${seed}: open ground at ${x},${y}`);
    }
  }
  // a foot one tile wide would be drawn as a pillar or a lone corner: the walls are squared so there is none (one may
  // be left on some seed where the plan's own places forbid the change; none on these)
  assert.equal(oneWide, 0, "feet one tile wide");
  assert.equal(twoSided, 0, "face tiles with a corner on both sides");
  // the map uses the whole set but the pillar (it has no rock one tile wide left hanging) and "we" is rare
  for (const n of ["strip", "end_w", "end_e", "inner_w", "inner_e", "fill_a", "fill_b", "fill_c", "fill_d", "n_a", "n_b", "w_a", "w_b", "e_a", "e_b", "nw", "ne"]) assert.ok(seen.has(n), n);
});

test("a cave's mouth sits in a whole face: three tiles of it over the mouth's two tiles, a row of top above", () => {
  for (const seed of SEEDS) {
    const m = canyon(seed), P = CD.cliffPieces(m.canyon.kind, m.cols, m.rows);
    assert.equal(m.canyon.mouths.length, 2);
    for (const mo of m.canyon.mouths) for (const x of [mo.tx, mo.tx + 1]) {
      // (`ty` is the ground before it: the face's foot is the row above)
      assert.deepEqual([1, 2, 3].map((d) => P.piece(x, mo.ty - d).row), ["foot", "mid", "top"], `seed ${seed}: the ${mo.id} mouth at ${x}`);
      assert.equal(P.piece(x, mo.ty - 4).sheet, "top");
      for (const d of [1, 2, 3]) assert.equal(P.piece(x, mo.ty - d).name, "strip", `seed ${seed}: a plain piece of wall behind the ${mo.id} mouth`);
      assert.deepEqual(P.shadow(x, mo.ty), { s: true, e: false });
    }
  }
});

// ---------- squaring the walls ----------

/** `rows` of '#' rock and '.' ground as squareWalls' arrays. */
function grid(rows) {
  const cols = rows[0].length, open = new Uint8Array(rows.length * cols);
  rows.forEach((r, y) => { for (let x = 0; x < cols; x++) open[y * cols + x] = r[x] === "#" ? 0 : 1; });
  return { open, cols, rows: rows.length, keep: new Uint8Array(open.length), show: () => rows.map((_, y) => Array.from({ length: cols }, (_, x) => (open[y * cols + x] ? "." : "#")).join("")) };
}

test("squareWalls: a tooth is opened, a slot is filled, a step joins the step beside it", () => {
  // a tooth one tile wide hanging from the wall
  let g = grid([
    "############",
    "############",
    "############",
    "############",
    "##...#....##",
    "##........##",
    "##........##",
    "##........##",
    "############",
    "############",
  ]);
  let did = CN.squareWalls(g.open, g.cols, g.rows, g.keep);
  assert.deepEqual(did, [[5, 4, 1, "tooth"]]);
  assert.equal(g.show()[4], "##........##");
  // a slot one tile wide cut up into the wall
  g = grid([
    "############",
    "############",
    "############",
    "#####.######",
    "##........##",
    "##........##",
    "##........##",
    "##........##",
    "############",
    "############",
  ]);
  did = CN.squareWalls(g.open, g.cols, g.rows, g.keep);
  assert.deepEqual(did, [[5, 3, 0, "slot"]]);
  // a stair of single tiles: steps two wide after, by a tile opened or filled each
  g = grid([
    "##############",
    "##############",
    "##############",
    "##############",
    "##############",
    "##....########",
    "##.....#######",
    "##......######",
    "##.......#####",
    "##........####",
    "##........####",
    "##........####",
    "##............",
    "##############",
    "##############",
  ]);
  did = CN.squareWalls(g.open, g.cols, g.rows, g.keep);
  assert.ok(did.length >= 1 && did.length <= 4, `a tile or two (${JSON.stringify(did)})`);
  const feet = (g2) => { const runs = []; for (let y = 2; y < g2.rows - 2; y++) for (let x = 2; x < g2.cols - 2; x++) { const f = (q) => !g2.open[y * g2.cols + q] && g2.open[(y + 1) * g2.cols + q] === 1; if (f(x) && !f(x - 1)) { let n = 1; while (f(x + n)) n++; runs.push(n); } } return runs; };
  assert.ok(feet(g).every((n) => n >= 2), `no foot one tile wide is left: ${g.show().join("\n")}`);
});

test("squareWalls: the plan's own places stay, and filling never shuts a way", () => {
  // the slot again, its ground kept: not filled, so the wall beside it is opened to make it two wide
  let g = grid([
    "############",
    "############",
    "############",
    "#####.######",
    "##........##",
    "##........##",
    "##........##",
    "##........##",
    "############",
    "############",
  ]);
  g.keep[3 * 12 + 5] = 1;
  let did = CN.squareWalls(g.open, g.cols, g.rows, g.keep);
  assert.equal(g.open[3 * 12 + 5], 1, "kept ground stays ground");
  assert.deepEqual(did.map((f) => f[3]), ["widen"]);
  // the tooth again, its rock kept: it stays
  g = grid(["############", "############", "############", "############", "##...#....##", "##........##", "##........##", "##........##", "############", "############"]);
  g.keep[4 * 12 + 5] = 2;
  assert.deepEqual(CN.squareWalls(g.open, g.cols, g.rows, g.keep), []);
  // a slot that is a way through (ground at its far end): filling it would shut the way, so it is left open
  g = grid([
    "############",
    "##........##",
    "##........##",
    "#####.######",
    "#####.######",
    "##........##",
    "##........##",
    "##........##",
    "############",
    "############",
  ]);
  CN.squareWalls(g.open, g.cols, g.rows, g.keep);
  const seen = new Uint8Array(g.open.length), q = [[2, 1]]; seen[1 * 12 + 2] = 1;
  while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = (y + dy) * 12 + x + dx; if (g.open[i] && !seen[i]) { seen[i] = 1; q.push([x + dx, y + dy]); } } }
  assert.ok(seen[6 * 12 + 4], "the two halves are still joined");
  // the level's two outer rings are never touched
  g = grid(["######", "#....#", "#....#", "#....#", "######"]);
  assert.deepEqual(CN.squareWalls(g.open, g.cols, g.rows, g.keep), []);
});

test("squaring the real map is a small change: a few dozen tiles of 6,400, none in the plan's own places", () => {
  let most = 0, sum = 0;
  for (const seed of SEEDS) {
    const m = canyon(seed, true), sq = m.canyon.squared, flip = m.canyon.flip, X0 = (x0, w) => (flip ? CN.COLS - x0 - w : x0);
    const tiles = new Map();
    for (const [x, y, v, why] of sq) { assert.ok(["tooth", "slot", "step", "widen", "thin", "thicken"].includes(why)); assert.ok(x >= 2 && y >= 2 && x < CN.COLS - 2 && y < CN.ROWS - 2, "never the level's outer rings"); tiles.set(y * m.cols + x, v); }
    most = Math.max(most, tiles.size); sum += tiles.size;
    // what it said it did is how the map is: an opened tile is open ground, a filled one rock
    for (const [i, v] of tiles) assert.equal(m.canyon.kind[i] === KIND.open, v === 1, `seed ${seed}: tile ${i % m.cols},${Math.floor(i / m.cols)}`);
    // the court, the yard, the rim and the ledge: no tile of theirs filled; the cuts for the mouths and the doors: untouched
    const inRect = (r, x, y) => { const x0 = X0(r.x0, r.w); return x >= x0 && x < x0 + r.w && y >= r.y0 && y < r.y0 + r.h; };
    for (const [i, v] of tiles) {
      const x = i % m.cols, y = Math.floor(i / m.cols);
      if (v === 0) for (const r of [CN.PLAN.court, CN.PLAN.yard, { x0: CN.PLAN.rim.x0 - 1, y0: CN.PLAN.rim.y0, w: CN.PLAN.rim.w + 2, h: CN.PLAN.rim.h + 1 }, { x0: CN.PLAN.ledge.x0 - 1, y0: CN.PLAN.ledge.y0 - 1, w: CN.PLAN.ledge.w + 2, h: CN.PLAN.ledge.h + 2 }]) assert.ok(!inRect(r, x, y), `seed ${seed}: ground filled at ${x},${y}`);
      for (const mo of CN.PLAN.mouths) assert.ok(!inRect({ x0: mo.x - 1, y0: mo.y - 4, w: 4, h: 8 }, x, y), `seed ${seed}: a mouth's cut changed at ${x},${y}`);
      for (const [dx, dy] of CN.PLAN.doors) assert.ok(!inRect({ x0: dx - 1, y0: dy - 6, w: 4, h: 10 }, x, y), `seed ${seed}: a door's cut changed at ${x},${y}`);
    }
    assert.equal(m.canyon.rockDoors.length, CN.PLAN.doors.length, `seed ${seed}: every rock door still has its place`);
  }
  assert.ok(most <= 60, `at most ${most} tiles on a seed`);
  assert.ok(sum / SEEDS.length <= 45, `${(sum / SEEDS.length).toFixed(1)} tiles a seed`);
});

// ---------- the drawer, against a pretend canvas ----------

/** A canvas context that only writes down what it is asked. */
function pretend(log) {
  const store = {};
  return new Proxy(store, {
    get: (t, k) => (k in t ? t[k] : (...args) => { log.push([k, ...args]); return pretend([]); }),
    set: (t, k, v) => { t[k] = v; return true; },
  });
}

test("the rock is drawn from the sheets, once, into kept pictures; the stand-in until every sheet is in, then again", () => {
  const had = globalThis.document, pics = [];
  globalThis.document = { createElement: () => { const p = { width: 0, height: 0, log: [] }; p.getContext = () => pretend(p.log); pics.push(p); return p; } };
  try {
    const m = canyon(3), screen = [], asked = new Set();
    let ready = false;
    const want = (f) => { asked.add(f); return ready ? { name: f } : null; };
    const view = { x: 20 * T, y: 30 * T }; // (the west valley: rock on both sides)
    const ctx = pretend(screen);
    ctx.canvas = { width: 390, height: 390 };
    ctx.getTransform = () => ({ a: 1, d: 1, e: -view.x, f: -view.y });
    const cn = CD.canyonDrawer({ ctx, want });
    const adv = { canyon: { plan: m.canyon, cols: m.cols, rows: m.rows, tiles: m.tiles, drawn: (g) => !!(AR.GROUND[g] && AR.GROUND[g].drawn), pits: [] }, floors: null };
    const sheetDraws = (p) => p.log.filter((c) => c[0] === "drawImage" && c[1] && c[1].name);
    // before the sheets are in: asked for, and the stand-in drawn (shapes, no picture)
    cn.ground(adv, 0);
    for (const f of Object.values(CD.CLIFF_ART)) assert.ok(asked.has(f), `asked for ${f}`);
    const first = pics.length;
    assert.ok(first >= 1 && first <= 9, `${first} chunk pictures for a phone's view`);
    assert.ok(pics.every((p) => p.width === 256 && p.height === 256 && sheetDraws(p).length === 0 && p.log.some((c) => c[0] === "fillRect")), "the stand-in: shapes only");
    cn.ground(adv, 16);
    assert.equal(pics.length, first, "kept: nothing is drawn again the next frame");
    // the sheets arrive: every kept picture is drawn again, from them
    ready = true;
    screen.length = 0;
    cn.ground(adv, 32);
    assert.equal(pics.length, first * 2, "drawn again when the sheets come in");
    const P = CD.cliffPieces(m.canyon.kind, m.cols, m.rows), laid = screen.filter((c) => c[0] === "drawImage");
    assert.equal(laid.length, first);
    let rockTiles = 0;
    for (const [, pic, ox, oy] of laid) {
      const at = new Map(); // "tx,ty" -> the draws on that tile
      for (const [, img, sx, sy, sw, sh, dx, dy, dw, dh] of sheetDraws(pic)) {
        if (img.name === CD.CLIFF_ART.shadowS || img.name === CD.CLIFF_ART.shadowE) { // (drawn whole, at a tile's corner, on open ground only)
          const tx = (ox + sx) / T, ty = (oy + sy) / T, sh2 = P.shadow(tx, ty);
          assert.ok(Number.isInteger(tx) && Number.isInteger(ty) && (img.name === CD.CLIFF_ART.shadowS ? sh2.s : sh2.e), `a shadow at ${tx},${ty}`);
          continue;
        }
        assert.ok(dx % T === 0 && dw === T && sw === T && sh === dh && dy + dh <= Math.ceil((dy + 1) / T) * T, "a piece lies inside its own tile");
        const key = `${(ox + dx) / T},${Math.floor((oy + dy) / T)}`;
        at.set(key, [...(at.get(key) || []), [img.name, sx, sy, sh, dy % T]]);
      }
      for (const [key, draws] of at) {
        const [tx, ty] = key.split(",").map(Number), p = P.piece(tx, ty);
        assert.ok(p, `only rock is drawn from the sheets (${key})`);
        rockTiles++;
        const own = draws.filter((d) => d[0] !== "battle/terrain/red_earth_fill.png");
        if (p.sheet === "top") assert.deepEqual(own, [p.tile, ...p.over].map((t) => [CD.CLIFF_ART.top, (t % 4) * T, Math.floor(t / 4) * T, T, 0]), key);
        else if (p.row === "one") assert.deepEqual(own, [[CD.CLIFF_ART[p.sheet], p.col * T, 0, 10, 0], [CD.CLIFF_ART[p.sheet], p.col * T, 2 * T + 10, 6, 10]], key);
        else assert.deepEqual(own, [[CD.CLIFF_ART[p.sheet], p.col * T, CD.FACE_ROW[p.row] * T, T, 0]], key);
      }
      // and every rock tile of the picture's square was drawn
      for (let ty = oy / T; ty < oy / T + 16; ty++) for (let tx = ox / T; tx < ox / T + 16; tx++) if (P.piece(tx, ty)) assert.ok(at.has(`${tx},${ty}`), `rock at ${tx},${ty} is drawn`);
    }
    assert.ok(rockTiles > 100, `${rockTiles} rock tiles in view`);
    cn.ground(adv, 48);
    assert.equal(pics.length, first * 2, "and kept again");
    // without a loader at all (an old caller): the stand-in, no error
    const plain = CD.canyonDrawer({ ctx });
    plain.ground(adv, 0);
    assert.ok(pics.slice(first * 2).every((p) => sheetDraws(p).length === 0));
  } finally { globalThis.document = had; }
});

test("the screen hands the drawer its picture loader, and Cíbola is still behind its switch", () => {
  const draw = readFileSync(new URL("../../web/js/game/adventure-draw.js", import.meta.url), "utf8");
  assert.match(draw, /canyonDrawer\(\{ ctx, want \}\)/);
  assert.equal(AR.AREAS.wells.flag, "adv_starts");
  assert.equal(AR.AREAS.wells.layout, "canyon");
});

test("three tiles round every way in, outdoors, nothing is scattered: a trail laid toward one has its first place", () => {
  // (the Alicanto's gold flecks begin two tiles out from its cave's mouth, on the line to the start: advminiboss.js placeMini)
  for (const seed of SEEDS) {
    const m = canyon(seed);
    for (const l of m.links) {
      const tx = Math.floor(l.up.x / T), ty = Math.floor(l.up.y / T);
      for (let y = ty - 3; y <= ty + 3; y++) for (let x = tx - 3; x <= tx + 3; x++) {
        if (x < 0 || y < 0 || x >= m.cols || y >= m.rows) continue;
        assert.ok(!m.propTiles[y * m.cols + x], `seed ${seed}: something stands at ${x},${y} by the way in "${l.name}"`);
      }
    }
  }
});
