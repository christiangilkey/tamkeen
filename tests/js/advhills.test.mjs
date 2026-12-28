// Adventure's hills in every level, taller (the owner, 2026-12-24: every level's art and height at once; "real
// verticality"). Still prototype adv_high_ground, hidden. A hill's south side is a face two tiles tall (three in High
// pass, one for a low terrace), its outline stepped, its way up from the south a stair through the whole face; seven
// areas have hills, each its own shapes (advheight.js HIGH_AREAS); and each is drawn from its set's cliff pictures
// (web/game-art/adventure/cliffs/<set>_<name>.png) by one rule for all sets, hillPiece, which is the artists' own
// table (game/art-src/adventure/plans/hills_wild/README.md). The rules of play on a hill: advhigh.test.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import * as HG from "../../web/js/game/advheight.js";
import * as AB from "../../web/js/game/advbattle.js";
import * as CN from "../../web/js/game/advcanyon.js";
import * as DR from "../../web/js/game/adventure-draw.js";
import * as battlemap from "../../web/js/game/battlemap.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";

const DT = 1 / 30, T = battlemap.TILE, W = { type: "grove", species: null };
const AREAS = Object.keys(HG.HIGH_AREAS), SEEDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const area = (seed, { high = true, jump = true, items = {}, foes = null, id = "willow" } = {}) => AB.newArea({ area: id, team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask,
  rand: rng(seed + 1), seed: seed * 977, auto: false, jump, high, foes,
  run: { v: 1, seed, level: 1, area: id, seen: [id], cleared: 0, minutes: 0, letters: 0, items, relic: null, cards: 0, beaten: {}, hp: [], loop: 0 } });
const me = (a) => a.inst.mine[a.inst.me];
const stands = (a, x, y) => [[-6, -4], [5.99, -4], [-6, 3.99], [5.99, 3.99]].every(([dx, dy]) => a.ground.canStand(a.map, x + dx, y + dy, W));
const made = new Map(); // (an area is made once and looked at by several tests)
const areaOf = (id, seed) => { const k = id + ":" + seed; if (!made.has(k)) made.set(k, area(seed, { id })); return made.get(k); };

/** A hill typed as letters (`#` hill, `.` lower ground): each tile's piece, through hillPiece. */
function pieces(rows, tall) {
  const low = (x, y) => y < 0 || y >= rows.length || x < 0 || x >= rows[0].length || rows[y][x] !== "#";
  return rows.map((r, y) => [...r].map((ch, x) => (ch === "#" ? (HG.hillPiece(low, tall, x, y) || { name: "NONE" }) : null)));
}
const names = (rows, tall) => pieces(rows, tall).map((r) => r.map((p) => (p ? p.name : "-")));

test("which picture goes where: a tall hill with a wing each side, as the artists' table has it", () => {
  const got = names([
    "..........",
    "..######..",
    ".########.",
    ".########.",
    ".########.",
    ".########.",
    "...####...",
    "...####...",
    "..........",
  ], 2);
  assert.deepEqual(got[1], ["-", "-", "corner_nw", "rim_n", "rim_n", "rim_n", "rim_n", "corner_ne", "-", "-"]);
  assert.deepEqual(got[2], ["-", "corner_nw", "inner_nw", "top", "top", "top", "top", "inner_ne", "corner_ne", "-"]);
  assert.deepEqual(got[3], ["-", "rim_w", "top", "top", "top", "top", "top", "top", "rim_e", "-"]);
  // the wings' faces stand behind the middle one: their outer ends are open, their inner tiles run on into the hill
  assert.deepEqual(got[4], ["-", "face_top_end_w", "face_top", "inner_sw", "top", "top", "inner_se", "face_top", "face_top_end_e", "-"]);
  assert.deepEqual(got[5], ["-", "face_foot_end_w", "face_foot", "rim_w", "top", "top", "rim_e", "face_foot", "face_foot_end_e", "-"]);
  // the middle face: both its ends are open (lower ground beside it), a run of four
  assert.deepEqual(got[6], ["-", "-", "-", "face_top_end_w", "face_top", "face_top", "face_top_end_e", "-", "-", "-"]);
  assert.deepEqual(got[7], ["-", "-", "-", "face_foot_end_w", "face_foot", "face_foot", "face_foot_end_e", "-", "-", "-"]);
  // three tiles tall: top, mid, foot; the clefts run on down a column (the same variant in every row)
  const tall = pieces(["......", ".####.", ".####.", ".####.", ".####.", ".####.", "......"], 3);
  assert.deepEqual(tall.map((r) => r[2] && r[2].name), [null, "rim_n", "top", "face_top", "face_mid", "face_foot", null]);
  assert.deepEqual(tall.map((r) => r[1] && r[1].name), [null, "corner_nw", "rim_w", "face_top_end_w", "face_mid_end_w", "face_foot_end_w", null]);
  assert.equal(new Set([3, 4, 5].map((y) => tall[y][2].v)).size, 1);
  assert.deepEqual([3, 4, 5].map((y) => tall[y][2].row), [1, 2, 3]);
  // a face in front of another: where a taller step's face runs on south, the one behind ends against it plainly
  const step = names(["........", ".######.", ".######.", ".######.", ".######.", ".###....", ".###....", "........"], 2);
  assert.deepEqual(step[3], ["-", "rim_w", "top", "inner_se", "face_top", "face_top", "face_top_end_e", "-"]);
  assert.deepEqual(step[4], ["-", "rim_w", "top", "rim_e", "face_foot", "face_foot", "face_foot_end_e", "-"]);
  assert.deepEqual(step[5], ["-", "face_top_end_w", "face_top", "face_top_end_e", "-", "-", "-", "-"]);
  // variants: a face's by its column (taken % how many its sheet holds: 4, the rampart's 8), the rims' by twos, the
  // top's spread by the artists' own string
  const low = () => false, edge = (x, y) => y > 20;
  assert.deepEqual([0, 1, 5, 8, 13].map((x) => HG.hillPiece(edge, 2, x, 19).v), [0, 1, 5, 0, 5]);
  assert.deepEqual([[0, 0], [1, 0], [0, 1], [3, 2], [7, 9]].map(([x, y]) => HG.hillPiece(low, 2, x, y).v), [0, 1, 1, 0, 2].map((_, k) => +"0130213102310120"[([[0, 0], [1, 0], [0, 1], [3, 2], [7, 9]][k][0] * 5 + [[0, 0], [1, 0], [0, 1], [3, 2], [7, 9]][k][1] * 7) % 16]));
});

test("a one-tile terrace keeps the first table: face, its ends, corner_sw and corner_se where it steps", () => {
  const got = names([
    "........",
    ".####...",
    ".######.",
    ".######.",
    "..####..",
    "........",
  ], 1);
  assert.deepEqual(got[1], ["-", "corner_nw", "rim_n", "rim_n", "corner_ne", "-", "-", "-"]);
  assert.deepEqual(got[2], ["-", "rim_w", "top", "top", "inner_ne", "rim_n", "corner_ne", "-"]);
  assert.deepEqual(got[3], ["-", "corner_sw", "inner_sw", "top", "top", "inner_se", "corner_se", "-"]);
  assert.deepEqual(got[4], ["-", "-", "face_end_w", "face", "face", "face_end_e", "-", "-"]);
});

test("shapes the pictures have no piece for are refused: a face one tile wide, a strip one tile thick, a step one tile wide", () => {
  const bad = (rows, tall) => pieces(rows, tall).flat().some((p) => p && p.name === "NONE");
  assert.ok(bad(["...", ".#.", ".#.", ".#.", "..."], 2), "a column");
  assert.ok(bad([".......", ".#####.", ".#####.", "......."], 2), "two rows: a face with nothing above it");
  assert.ok(!bad([".......", ".#####.", ".#####.", ".#####.", ".#####.", "......."], 2), "four rows: rim, top, face, face");
  // (a wing one tile wide: its foot would stand alone; the maker refuses it, shapeHill's run of two)
  const map = { cols: 30, rows: 30, tiles: new Array(900).fill("grass") };
  const one = HG.layHigh(map, { x: 24, y: 24 }, () => true, [{ parts: [[0, 0, 9, 7], [1, 5, 8, 5]], near: [0.5, 0.5], flip: false }], 16);
  assert.ok(one && one.hills[0].w === 10 && one.hills[0].h === 9, "the one-wide wing is not built: a small hill stands there instead");
});

test("every shape of every area, turned both ways, alone on open ground: whole, with its upper levels and the ways up it asked for", () => {
  let n = 0;
  for (const [id, plan] of Object.entries(HG.HIGH_AREAS)) for (const [k, first] of plan.entries()) for (let e0 = first, v = 0; e0; e0 = e0.or, v++) for (const flip of [false, true]) {
    const e = { name: first.name, face: first.face, ...e0 };
    const Wd = Math.max(...e.parts.map((p) => p[0] + p[2]));
    const mir = (r) => ({ ...r, parts: r.parts.map(([x, y, w, h]) => [Wd - x - w, y, w, h]), ramps: r.ramps && r.ramps.map((q) => ({ ...q, at: 1 - q.at })), tops: r.tops && r.tops.map(mir) });
    const row = { ...(flip ? mir(e) : e), near: [0.5, 0.5], or: null, away: 0, flip: false };
    const cols = 60, rows = 50, map = { cols, rows, tiles: new Array(cols * rows).fill("grass") };
    const g = HG.layHigh(map, { x: 48, y: 48 }, () => true, [row], 16, { walk: (x, y) => map.tiles[y * cols + x] !== HG.CLIFF });
    const tag = `${id}[${k}]${v ? " or " + v : ""}${flip ? " flipped" : ""}`;
    const count = (r) => 1 + (r.tops || []).reduce((s, t) => s + count(t), 0);
    const asked = (r) => [(r.ramps || [0, 0]).length, ...(r.tops || []).flatMap(asked)];
    assert.ok(g, tag);
    assert.equal(g.hills.length, count(e), `${tag}: every level of it`);
    assert.deepEqual(g.hills.map((h) => h.ramps.length), asked(e), `${tag}: its ways up`);
    const P = HG.hillPieces(g), face = Math.max(1, Math.min(3, e.face || 2));
    assert.equal(g.hills[0].face, face);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const p = P.piece(x, y); if (p) assert.ok(p.name, `${tag}: a picture for (${x}, ${y})`); }
    // every step in its outline is two tiles or more: along any row, an edge never moves by one tile from the row above
    for (const h of g.hills) for (let y = h.y0; y < h.y0 + h.h - 1; y++) for (const end of [0, 1]) {
      const at = (yy) => { for (let x = end ? h.x0 + h.w - 1 : h.x0; end ? x >= h.x0 : x < h.x0 + h.w; x += end ? -1 : 1) if (g.owner[yy * cols + x] === h.id || g.level[yy * cols + x] > h.lv) return x; return null; };
      const a = at(y), b = at(y + 1);
      if (a !== null && b !== null) assert.notEqual(Math.abs(a - b), 1, `${tag}: a step one tile wide at row ${y}`);
    }
    // its south face is `face` tiles of rock, and a stair runs through all of them
    for (const h of g.hills) for (const r of h.ramps) assert.equal(r.len, r.dy > 0 ? h.face : 1);
    n++;
  }
  assert.ok(n >= 100, `${n} shapes`);
  // High pass climbs most: three-tile cliffs, and a second and third level on its mountain; Mistmere's banks are two at most
  assert.ok(HG.HIGH_AREAS.pass.some((r) => r.face === 3 && r.tops && r.tops[0].tops));
  const faces = (r) => [r.face || 2, ...(r.or ? faces({ face: r.face, ...r.or }) : []), ...(r.tops || []).flatMap(faces)];
  assert.ok(HG.HIGH_AREAS.mistmere.flatMap(faces).every((f) => f <= 2), "marsh_face_mid is never drawn");
  for (const id of AREAS) assert.ok(HG.CLIFF_SET[id], `${id} has a set`);
});

test("in the game, ten seeds an area: every tile of a hill has its picture, nothing stands in a cliff, everything is still walked to, every hill has a way up and down", () => {
  for (const id of AREAS) {
    let hills = 0, prizes = 0, sat = 0; // (`sat`: satchels more than the area has without hills)
    for (const seed of SEEDS) {
      const a = areaOf(id, seed), g = a.high, m = me(a), tag = `${id} ${seed}`;
      assert.ok(g && g.hills.length, `${tag}: a hill`);
      assert.equal(g.set, HG.CLIFF_SET[id]);
      hills += g.hills.filter((h) => h.lv === 1).length;
      const P = HG.hillPieces(g), tileOf = (p) => Math.floor(p.y / T) * g.cols + Math.floor(p.x / T);
      const reach = (p) => { const path = battlemap.findPath(a.map, { x: m.x, y: m.y }, p, W); return !!path && path.length > 0 && Math.hypot(path[path.length - 1].x - p.x, path[path.length - 1].y - p.y) < 20; };
      // a patch of other ground (a trail, ice) stops a tile short of a hill's rock: along its cliffs, the cliffs of what
      // stands on it and its ramps, and on the ramps, a hill has one ground, so no patch is chopped off square
      const rock = (x, y) => x >= 0 && y >= 0 && x < g.cols && y < g.rows && g.level[y * g.cols + x] > 0 && (a.map.tiles[y * g.cols + x] === HG.CLIFF || g.ramp[y * g.cols + x]);
      const edge = new Map();
      for (let i = 0; i < g.level.length; i++) {
        if (!g.level[i] || a.map.tiles[i] === HG.CLIFF) continue;
        const x = i % g.cols, y = Math.floor(i / g.cols);
        if (!g.ramp[i] && ![[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]].some(([dx, dy]) => rock(x + dx, y + dy))) continue;
        if (!edge.has(g.owner[i])) edge.set(g.owner[i], new Set());
        edge.get(g.owner[i]).add(a.map.tiles[i]);
      }
      for (const [hill, grounds] of edge) assert.equal(grounds.size, 1, `${tag}: hill ${hill} has one ground along its rock, not ${[...grounds]}`);
      for (let i = 0; i < g.level.length; i++) {
        if (!g.level[i]) { assert.notEqual(a.map.tiles[i], g.kind[i] ? "" : "\0"); continue; }
        const p = P.piece(i % g.cols, Math.floor(i / g.cols));
        assert.ok(p && p.name, `${tag}: a picture for tile ${i % g.cols}, ${Math.floor(i / g.cols)}`);
        if (p.name === "top" || g.ramp[i]) assert.notEqual(a.map.tiles[i], HG.CLIFF); else assert.equal(a.map.tiles[i], HG.CLIFF, "everything but a hill's ground and its ramps is rock");
        if (id === "mistmere") assert.notEqual(p.name, "face_mid");
      }
      for (const t of a.things) { assert.notEqual(a.map.tiles[tileOf(t)], HG.CLIFF, `${tag}: the ${t.kind} in a cliff`); assert.ok(reach(t), `${tag}: the ${t.kind} is walked to`); }
      for (const d of a.drops) assert.notEqual(a.map.tiles[tileOf(d)], HG.CLIFF, `${tag}: a find in a cliff`);
      for (const f of a.foes) { assert.notEqual(a.map.tiles[tileOf(f)], HG.CLIFF, `${tag}: a ${f.kind} in a cliff`); if (!f.fly && a.ground.canStand(a.map, f.x, f.y, W)) assert.ok(reach(f), `${tag}: a ${f.kind} is walked to`); }
      for (const h of g.hills) {
        assert.ok(h.ramps.length >= 1, `${tag}: a way up`);
        assert.ok(stands(a, h.x, h.y) || a.map.propTiles[tileOf(h)], `${tag}: room to stand on it`);
        assert.ok(reach({ x: h.x, y: h.y }), `${tag}: the ${h.shape} is walked to`);
        // and back down: from its top to where the team stepped in
        const back = battlemap.findPath(a.map, { x: h.x, y: h.y }, { x: m.x, y: m.y }, W);
        assert.ok(back && back.length, `${tag}: a way down`);
        for (const r of h.ramps) { // the ground at a ramp's foot is open: two tiles out
          const fx = (r.tx + (r.dx ? r.dx * 1 : 0.5) + 0.5) * T, fy = (r.ty + (r.dy > 0 ? r.len : r.dy) + (r.dx ? 0.5 : 0) + 0.5) * T;
          assert.equal(HG.levelAt(g, fx, fy), h.lv - 1, `${tag}: a ramp comes down on the level below`);
          assert.notEqual(a.map.tiles[tileOf({ x: fx, y: fy })], HG.CLIFF);
        }
        if (h.prize) prizes++;
        if (h.prize === "letters" && stands(a, h.x, h.y)) assert.ok(a.drops.some((d) => d.kind === "letters" && Math.hypot(d.x - h.x, d.y - h.y) < 2), `${tag}: letters wait on the ${h.shape}`);
      }
      // a satchel waits on a hill marked for one (one of the area's own: none is added)
      const up = g.hills.filter((h) => h.prize === "satchel");
      if (up.length && stands(a, up[0].x, up[0].y)) assert.ok(a.things.some((t) => (t.kind === "satchel" && Math.hypot(t.x - up[0].x, t.y - up[0].y) < 2) || Math.hypot(t.x - up[0].x, t.y - up[0].y) <= 60), `${tag}: a satchel on the ${up[0].shape} (or what already stood there: the Waystone)`);
      sat += a.things.filter((t) => t.kind === "satchel").length - area(seed, { id, high: false }).things.filter((t) => t.kind === "satchel").length;
      assert.equal(HG.levelAt(g, m.x, m.y), 0, "the team steps in on low ground");
    }
    assert.ok(hills >= 25, `${id}: ${hills} hills over ten seeds`);
    assert.ok(prizes >= 10, `${id}: something worth the climb (${prizes})`);
    assert.ok(sat <= 3, `${id}: a hill's satchel is one of the area's own, none is added (${sat} more over ten seeds: where a satchel found no room without the hill)`);
  }
});

test("each area its own shape of high ground: High pass climbs three levels, the fort's are long and square, the marsh's small and dry", () => {
  const all = (id) => SEEDS.flatMap((seed) => areaOf(id, seed).high.hills.map((h) => ({ ...h, a: areaOf(id, seed) })));
  const pass = all("pass");
  assert.ok(pass.filter((h) => h.lv === 1).every((h) => h.face >= 2) && pass.some((h) => h.face === 3), "three-tile cliffs");
  assert.ok(SEEDS.filter((seed) => areaOf("pass", seed).high.hills.some((h) => h.lv >= 2)).length >= 8, "a second level on most seeds");
  assert.ok(pass.some((h) => h.lv === 3), "and a third on some");
  assert.ok(Math.max(...pass.map((h) => h.lv)) > Math.max(...all("shore").map((h) => h.lv)), "it climbs more than the shore");
  assert.ok(all("fort").some((h) => h.shape === "wall_walk" && h.h >= 16 && h.w <= 6), "a wall walk: long and narrow");
  assert.ok(all("shore").some((h) => h.shape === "bluff" && h.w >= 15) && all("shore").some((h) => h.shape === "dune" && h.face === 1), "long bluffs and low dunes");
  assert.ok(all("ember").some((h) => h.shape === "step" && h.lv === 2), "terraces, one on the other");
  for (const h of all("mistmere")) { // a knoll's top is dry grass in the mud
    assert.ok(h.w <= 13 && h.lv === 1);
    const i = Math.floor(h.y / T) * h.a.map.cols + Math.floor(h.x / T);
    assert.equal(h.a.map.tiles[i], "grass");
  }
  // the shore's hills stand clear of the tide (advhazards.js: it floods sand within 4 tiles of the sea)
  for (const seed of SEEDS) { const a = areaOf("shore", seed), g = a.high; if (a.hazard && a.hazard.parts && a.hazard.parts.tide) for (const i of a.hazard.parts.tide.low) assert.equal(g.level[i], 0, "a hill tile in the tide"); }
});

test("the Waystone keeps clear of the hills, and its guardian fights on open ground: never on a hilltop, never in a cliff", () => {
  for (const id of AREAS) for (const seed of SEEDS) {
    const a = areaOf(id, seed), g = a.high, w = a.things.find((t) => t.kind === "waystone"), tag = `${id} ${seed}`;
    const tx = Math.floor(w.x / T), ty = Math.floor(w.y / T);
    for (let y = ty - 5; y <= ty + 5; y++) for (let x = tx - 6; x <= tx + 6; x++) if (x >= 0 && y >= 0 && x < g.cols && y < g.rows) assert.equal(g.level[y * g.cols + x], 0, `${tag}: no hill within the Waystone's room (${x - tx}, ${y - ty})`);
    assert.ok(Math.hypot(w.x - a.inst.starts.me.x, w.y - a.inst.starts.me.y) >= 300, `${tag}: still far from the start`);
  }
  // the fight itself, five seeds a level (a fresh area each: it is played): the guardian wakes on low ground beside
  // the Waystone, never stands in rock, and gets its attacks in
  for (const id of AREAS) for (const seed of SEEDS.slice(0, 5)) {
    const a = area(seed, { id }), g = a.high, w = a.things.find((t) => t.kind === "waystone"), m = me(a), tag = `${id} ${seed}`;
    a.foes.length = 0; a.points = -1e9;
    Object.assign(m, { x: w.x, y: w.y + 16 });
    AB.openSeal(a, w.id);
    for (let i = 0; i < 40 && a.phase === "explore"; i++) AB.sealAnswer(a, { remembered: i % 2 === 0, ms: 2000, uid: "c" + i }, Date.now() + i * 3000);
    AB.closeSeal(a);
    const f = a.foes.find((x) => x.guardian);
    assert.ok(f, `${tag}: the guardian comes`);
    assert.equal(HG.levelAt(g, f.x, f.y), 0, `${tag}: it wakes on low ground`);
    assert.ok(Math.hypot(f.x - w.x, f.y - w.y) < 120, `${tag}: beside its Waystone`);
    let acts = 0;
    for (let i = 0; i < 15 / DT && !a.over && f.hp > 0; i++) {
      for (const c of a.inst.mine) c.hp = c.max;
      AB.step(a, DT);
      assert.notEqual(a.map.tiles[Math.floor(f.y / T) * g.cols + Math.floor(f.x / T)], HG.CLIFF, `${tag}: never in a cliff`);
      if (f.act || a.zones.some((z) => z.foe === f.id)) acts++;
    }
    assert.ok(acts > 30, `${tag}: it fights (${acts} frames of attack in 15 s)`);
  }
});

test("off, the areas are as they were: no hills, the same map, the same finds", () => {
  for (const id of AREAS) {
    const off = area(3, { id, high: false }), noJump = area(3, { id, high: true, jump: false });
    assert.equal(off.high, null);
    assert.equal(off.map.high, undefined);
    assert.equal(noJump.high, null, "it needs the jump");
    const on = areaOf(id, 3);
    for (let i = 0; i < on.map.tiles.length; i++) if (on.map.tiles[i] !== off.map.tiles[i]) assert.ok(on.high.level[i] > 0, `${id}: a changed tile is a hill's`);
  }
});

test("the jump clears a tall face: off a three-tile cliff it comes down at the foot, never on the rock; a walking foe drops the same way", () => {
  const steps = (a, n) => { const out = []; for (let i = 0; i < n; i++) out.push(...AB.step(a, DT)); return out; };
  const put = (a, x, y) => { const m = me(a); Object.assign(m, { x, y, vx: 0, vy: 0 }); AB.input(a, { move: null, goTo: null }); };
  let tried = 0;
  for (const seed of [1, 2, 3, 5]) {
    const a = area(seed, { id: "pass", foes: ["thornhog"] }), g = a.high;
    steps(a, 90);
    for (const f of a.foes) { f.x = 40; f.y = 40; f.nextAt = 1e9; f.state = "wander"; }
    const h = g.hills.find((x) => x.lv === 1 && x.face === 3);
    if (!h) continue;
    const ty = h.y0 + h.h - 1;
    let spot = null;
    for (let tx = h.x0 + 2; tx < h.x0 + h.w - 2 && !spot; tx++) {
      const i = ty * g.cols + tx, top = { x: tx * T + 8, y: (ty - 3) * T + 8 }, below = { x: tx * T + 8, y: (ty + 2) * T + 8 };
      if (g.kind[i] === 2 && !g.ramp[i - g.cols] && g.kind[i - 3 * g.cols] === 1 && stands(a, top.x, top.y) && stands(a, below.x, below.y) && stands(a, below.x, below.y - T)) spot = { top, below, foot: ty };
    }
    if (!spot) continue;
    tried++;
    // pushed against the edge with the stick: it hops down, three tiles of rock, and stands at the foot
    put(a, spot.top.x, spot.top.y);
    AB.input(a, { move: { x: 0, y: 1 } });
    const ev = steps(a, Math.round(1.8 / DT));
    AB.input(a, { move: null });
    assert.ok(ev.some((e) => e.kind === "hop-down"), "it hopped");
    assert.ok(!ev.some((e) => e.kind === "jump-back"), "and did not turn back");
    assert.equal(HG.levelAt(g, me(a).x, me(a).y), 0);
    assert.ok(me(a).y > (spot.foot + 1) * T && stands(a, me(a).x, me(a).y), "down past the foot, on its feet");
    // from the foot, a jump at the face is stopped as by a wall
    put(a, spot.below.x, spot.below.y - T);
    steps(a, 20);
    AB.input(a, { jump: { x: 0, y: -1 } });
    steps(a, 40);
    assert.equal(HG.levelAt(g, me(a).x, me(a).y), 0);
    assert.ok(me(a).y > (spot.foot + 1) * T, "it never got onto the rock");
    // a walking foe at the top edge drops to reach the creature below
    put(a, spot.below.x, spot.below.y);
    const f = [...a.foes].reverse().find((x) => x.kind === "thornhog");
    Object.assign(f, { x: spot.top.x, y: spot.top.y, nextAt: 1e9, state: "chase", home: { x: spot.top.x, y: spot.top.y } });
    let dropped = false;
    for (let i = 0; i < 200 && !dropped; i++) { AB.step(a, DT); me(a).hp = me(a).max; dropped = HG.levelAt(g, f.x, f.y) === 0; }
    assert.ok(dropped, "it dropped down");
    assert.notEqual(a.map.tiles[Math.floor(f.y / T) * g.cols + Math.floor(f.x / T)], HG.CLIFF);
  }
  assert.ok(tried >= 2, `${tried} cliffs tried`);
  assert.equal(HG.faceAhead(null, { tiles: [] }, 0, 0, { x: 1, y: 0 }, 1, 44), 0);
});

/** A PNG's width and height, from its header. */
const pngSize = (file) => { const b = readFileSync(file); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
const ART = new URL("../../web/game-art/", import.meta.url);

test("the sets switched on have every picture they name, each the size the game cuts it at", () => {
  const sizes = { ...HG.CLIFF_PIECES, ...HG.CLIFF_EXTRAS };
  assert.deepEqual(Object.keys(HG.CLIFF_READY).filter((k) => ["snow", "volcanic", "rampart", "marsh"].includes(k)).length, 4);
  for (const [set, list] of Object.entries(HG.CLIFF_READY)) {
    assert.ok(list.length && new Set(list).size === list.length);
    for (const name of list) {
      assert.ok(sizes[name], `${set}: ${name} is a piece the game knows`);
      const file = new URL(HG.cliffFile(set, name), ART);
      assert.ok(existsSync(file), `${HG.cliffFile(set, name)} is in the game`);
      const [w, h] = pngSize(file), [W0, H0] = sizes[name];
      assert.equal(h, H0, `${set}_${name}: ${h} px tall`);
      if (/^(face|face_top|face_mid|face_foot)$/.test(name)) assert.ok(w >= 64 && w % 16 === 0, `${set}_${name}: ${w} px wide (so many variants of 16)`); else assert.equal(w, W0, `${set}_${name}: ${w} px wide`);
    }
  }
  for (const set of ["snow", "volcanic", "rampart", "marsh"]) for (const name of Object.keys(HG.CLIFF_PIECES)) assert.ok(HG.CLIFF_READY[set].includes(name), `${set} is whole: ${name}`);
  assert.equal(pngSize(new URL(HG.cliffFile("rampart", "face_top"), ART))[0], 128, "the rampart's faces hold eight variants");
  // the areas whose set is not in the game yet keep the stand-in, and nothing of theirs is asked for
  assert.equal(HG.cliffSetOf({ set: "meadow" }, { id: 1 }), "meadow");
  assert.equal(HG.cliffSetOf({ set: "snow" }, { id: 1, name: "temple_top" }), "temple", "Cíbola's terraces: their own set");
  assert.equal(HG.cliffSetOf({}, { id: 1, name: "ledge" }), "canyon");
});

/** A canvas context that only writes down what it is asked. */
function pretend(log) {
  const store = {};
  return new Proxy(store, {
    get: (t, k) => (k in t ? t[k] : (...args) => { log.push([k, ...args]); return pretend([]); }),
    set: (t, k, v) => { t[k] = v; return true; },
  });
}
/** The hills of an area drawn on a pretend screen: {pics (each hill's own picture, its calls), asked, frame()}. */
function drawn(a, widths = {}, also = null) {
  const pics = [], asked = new Set(), state = { ready: false };
  globalThis.document = { createElement: () => { const p = { width: 0, height: 0, log: [] }; p.getContext = () => pretend(p.log); pics.push(p); return p; } };
  const want = (f) => { asked.add(f); return state.ready && (/adventure\/cliffs\//.test(f) || (also && also.test(f))) ? { name: f, width: widths[f.split("/").pop()] || 64, height: 16 } : null; };
  const ctx = pretend([]);
  ctx.canvas = { width: 390, height: 390 };
  const d = DR.advDrawer({ ctx, want });
  const v = { adv: { high: { grid: a.high, lv: 0 }, things: [], drops: [], foes: [], zones: [], marks: [] }, me: null };
  return { pics, asked, state, frame: () => { try { d.ground(v, 0); } catch (e) { if (!pics.length) throw e; } } };
}
const cliffAsked = (s) => [...s.asked].filter((f) => /adventure\/cliffs\//.test(f));

test("a hill is drawn from its set's pictures: the stand-in while they are on their way, then once from the pictures, and no more", () => {
  const had = globalThis.document;
  try {
    const a = areaOf("pass", 2), s = drawn(a);
    s.frame();
    const hills = a.high.hills.length;
    assert.equal(s.pics.length, hills, "each hill into its own picture");
    assert.ok(cliffAsked(s).length > 15 && cliffAsked(s).every((f) => /cliffs\/snow_/.test(f)), "High pass asks for the snow set");
    assert.ok(cliffAsked(s).some((f) => /snow_face_mid\.png$/.test(f)) && cliffAsked(s).some((f) => /snow_ramp_s_mid\.png$/.test(f)), "three tiles tall: the middle row too");
    assert.ok(s.pics.every((p) => !p.log.some((c) => c[0] === "drawImage")), "nothing has come: the stand-in, shapes only");
    assert.ok(s.pics[0].log.filter((c) => c[0] === "fillRect").length > 100);
    s.frame();
    assert.equal(s.pics.length, hills, "still waiting: not drawn again");
    s.state.ready = true;
    s.frame();
    assert.equal(s.pics.length, hills * 2, "the pictures came: each hill once more");
    const fresh = s.pics.slice(hills);
    for (const p of fresh) assert.ok(p.log.filter((c) => c[0] === "drawImage").length > 20 && !p.log.some((c) => c[0] === "fillRect"), "all of it from the pictures, no stand-in left");
    // each piece is cut from its own file at its own place: a tile, 16 x 16
    for (const c of fresh[0].log.filter((x) => x[0] === "drawImage" && x.length === 10)) { assert.equal(c[4], 16); assert.equal(c[5], 16); assert.ok(c[2] % 16 === 0 && c[2] < 64 && c[3] % 16 === 0); }
    // a hill's own top runs on under the level that stands on it, so the upper level comes out a step lighter
    const up = a.high.hills.find((h) => h.lv === 2), T = 16, tile = (h) => [Math.floor(h.x / T), Math.floor(h.y / T)];
    const par = a.high.hills.find((h) => h.lv === 1 && tile(up)[0] >= h.x0 && tile(up)[0] < h.x0 + h.w && tile(up)[1] >= h.y0 && tile(up)[1] < h.y0 + h.h);
    const parPic = fresh.find((p) => p.width === (par.w + 1) * T && p.height === (par.h + 1) * T);
    const at = [(tile(up)[0] - par.x0) * T, (tile(up)[1] - par.y0) * T];
    assert.ok(parPic.log.some((c) => c[0] === "drawImage" && /snow_top(_tint)?\.png$/.test(c[1].name) && c[c.length - 4] === at[0] && c[c.length - 3] === at[1]), "the lower hill's top under the upper one");
    s.frame(); s.frame();
    assert.equal(s.pics.length, hills * 2, "and kept");
  } finally { globalThis.document = had; }
});

test("a set not in the game is never asked for; the rampart's eight face variants are all used; Mistmere never asks for a middle row", () => {
  const had = globalThis.document;
  try {
    const storm = drawn({ high: { ...areaOf("storm", 1).high, set: "basalt" } }); // (a set nobody has drawn)
    storm.state.ready = true;
    storm.frame();
    assert.ok(!HG.CLIFF_READY.basalt && !HG.CLIFF_READY.canyon, "no such set; and the canyon's low set is its own drawer's (advcanyon-draw.js ledgePieces), not a row here");
    assert.equal(cliffAsked(storm).length, 0, "nothing asked for");
    assert.ok(storm.pics.length && storm.pics.every((p) => p.log.some((c) => c[0] === "fillRect") && !p.log.some((c) => c[0] === "drawImage")), "the stand-in");
    const fort = drawn(areaOf("fort", 4), { "rampart_face_top.png": 128, "rampart_face_foot.png": 128, "rampart_face_mid.png": 128, "rampart_face.png": 128 });
    fort.state.ready = true;
    fort.frame();
    const cuts = new Set(fort.pics.flatMap((p) => p.log.filter((c) => c[0] === "drawImage" && /rampart_face_(top|foot)\.png$/.test(c[1].name)).map((c) => c[2])));
    assert.ok([...cuts].some((x) => x >= 64) && [...cuts].every((x) => x < 128 && x % 16 === 0), `the rampart's faces: cut at ${[...cuts].sort((p, q) => p - q).join(", ")}`);
    for (const seed of SEEDS.slice(0, 5)) { const m = drawn(areaOf("mistmere", seed)); m.state.ready = true; m.frame(); assert.ok(cliffAsked(m).length > 10 && !cliffAsked(m).some((f) => /face_mid|ramp_s_mid/.test(f)), "marsh: no middle row"); }
    // the green sets' middle row was laid out for an older willow only: none of their levels has a face over two tiles
    for (const id of ["willow", "storm", "shore"]) for (const seed of SEEDS.slice(0, 5)) {
      const a = areaOf(id, seed), m = drawn(a); m.state.ready = true; m.frame();
      assert.ok(a.high.hills.every((h) => h.face <= 2), `${id} ${seed}: no face over two tiles`);
      assert.ok(cliffAsked(m).length > 10 && cliffAsked(m).every((f) => new RegExp(`cliffs/${HG.CLIFF_SET[id]}_`).test(f)) && !cliffAsked(m).some((f) => /face_mid|ramp_s_mid/.test(f)), `${id} ${seed}: its own set, no middle row`);
    }
  } finally { globalThis.document = had; }
});

test("Cíbola's terraces go through the same maker and the same loader: a wall may be two or three tiles tall, a stair four wide runs through it", () => {
  // as it stands: the temple's lower wall three tiles tall and its upper one two, the rim and the ledge one tile
  const m = CN.makeCanyon(3, battlemap), g = m.high;
  assert.deepEqual(g.hills.map((h) => [h.name, h.face]), [["temple", 3], ["rim", 1], ["ledge", 1], ["temple_top", 2], ["rim_top", 1]]);
  assert.ok(g.tall && g.owner);
  assert.deepEqual(g.hills.map((h) => HG.cliffSetOf(g, h)), ["temple", "canyon", "canyon", "temple", "canyon"]);
  { // every tile of the two terraces has a picture in the temple's own set (it has no one-tile face and no narrow south stair)
    const P = HG.hillPieces(g), names = new Set();
    for (let i = 0; i < g.level.length; i++) { const h = g.hills.find((q) => q.id === g.owner[i]); if (!h || !/^temple/.test(h.name) || !g.kind[i]) continue; const p = P.piece(i % g.cols, Math.floor(i / g.cols)); assert.ok(p && p.name, `tile ${i % g.cols}, ${Math.floor(i / g.cols)}`); names.add(p.wide ? p.wide.name : p.name); }
    for (const n of names) assert.ok(HG.CLIFF_READY.temple.includes(n), `the temple's set has ${n}`);
    for (const n of ["face_top", "face_mid", "face_foot", "stair_s_top", "stair_s_mid", "stair_s_foot", "ramp_w", "ramp_e", "rim_n", "top"]) assert.ok(names.has(n), `${n} is used`);
  }
  // a terrace laid by hand with a wall three tiles tall and a stair four tiles wide through it
  const cols = 40, rows = 30, map = { cols, rows, tiles: new Array(cols * rows).fill("court_flags") };
  const h = HG.layFixed(map, [
    { name: "temple", x0: 8, y0: 3, w: 23, h: 16, lv: 1, cut: 0, face: 3, ramps: [{ side: "s", at: 9, wide: 4 }, { side: "w", at: 4, wide: 2 }] },
    { name: "temple_top", x0: 12, y0: 5, w: 15, h: 9, lv: 2, cut: 0, face: 2, ramps: [{ side: "s", at: 5, wide: 4 }] },
  ], 16);
  const P = HG.hillPieces(h), at = (x, y) => y * cols + x;
  for (const y of [16, 17, 18]) for (let x = 8; x < 31; x++) { // all three rows of the lower wall block the way, but for the stair
    const stair = x >= 17 && x <= 20;
    assert.equal(map.tiles[at(x, y)] === HG.CLIFF, !stair, `(${x}, ${y})`);
    assert.equal(!!h.ramp[at(x, y)], stair);
    assert.equal(h.level[at(x, y)], 1);
  }
  assert.deepEqual([17, 18, 19, 20].map((x) => P.piece(x, 16).wide), [0, 1, 2, 3].map((part) => ({ name: "stair_s_top", part })));
  assert.deepEqual([17, 18, 19, 20].map((x) => P.piece(x, 17).wide.name + P.piece(x, 17).wide.part), ["stair_s_mid0", "stair_s_mid1", "stair_s_mid2", "stair_s_mid3"]);
  assert.deepEqual([17, 18, 19, 20].map((x) => P.piece(x, 18).wide.name), new Array(4).fill("stair_s_foot"));
  assert.deepEqual([8, 9, 16, 30].map((x) => P.piece(x, 16).name), ["face_top_end_w", "face_top", "face_top", "face_top_end_e"]);
  assert.deepEqual([12, 13, 26].map((x) => P.piece(x, 12).name + "/" + P.piece(x, 13).name), ["face_top_end_w/face_foot_end_w", "face_top/face_foot", "face_top_end_e/face_foot_end_e"]);
  assert.deepEqual(h.hills.map((x) => x.ramps.map((r) => r.len)), [[3, 3, 1], [2, 2]]);
  assert.equal(h.hills[1].on, h.hills[0].id);
  assert.ok(h.hills[1].prize === "letters");
  // the level's rules read it as any hill: the rock is level 1 (a shot from below stops at its foot), the stair joins the two
  assert.equal(HG.levelAt(h, 18 * 16 + 8, 17 * 16 + 8), 1);
  assert.ok(HG.rampAt(h, 18 * 16 + 8, 17 * 16 + 8));
  assert.equal(HG.edgeAhead(h, map, 10 * 16 + 8, 15 * 16 + 8, { x: 0, y: 1 }), 0, "from the terrace's edge: three tiles of wall, then the court");
  assert.ok(HG.faceAhead(h, map, 10 * 16 + 8, 15 * 16 + 8, { x: 0, y: 1 }, 1, 44) >= 56, "a jump off it is made long enough to clear the wall");
});

test("Cíbola's ledge and rim are drawn from the canyon's low set: the stand-in until its sheets are in, then every tile from them", () => {
  const had = globalThis.document;
  try {
    const a = areaOf("wells", 3), low = a.high.hills.filter((h) => h.name && !/^temple/.test(h.name));
    assert.equal(low.length, 3, "the ledge, the rim and the rim's top");
    const s = drawn(a, {}, /red_earth(_fill)?\.png$/);
    s.frame();
    const n = a.high.hills.length, mine = (pics) => pics.filter((p, k) => low.includes(a.high.hills[k]));
    assert.equal(s.pics.length, n);
    for (const f of ["canyon_face.png", "canyon_face_ends.png", "canyon_ramps.png", "canyon_shadow_s.png", "canyon_shadow_e.png", "canyon_tall_top.png"]) assert.ok(cliffAsked(s).some((q) => q.endsWith("/" + f)), `${f} is asked for`);
    assert.ok(!cliffAsked(s).some((q) => /cliffs\/canyon_(rim|corner|inner|top)/.test(q)), "no piece the low set does not have");
    assert.ok(mine(s.pics).every((p) => p.log.some((c) => c[0] === "fillRect") && !p.log.some((c) => c[0] === "drawImage")), "the stand-in while they are on their way");
    s.state.ready = true;
    s.frame();
    const big = () => s.pics.filter((p) => p.width > 16); // (but the one-tile scratch picture the soft inner edge is made on)
    const fresh = mine(big().slice(n, 2 * n));
    assert.equal(fresh.length, 3, "each drawn once more");
    for (const p of fresh) {
      const from = (re) => p.log.filter((c) => c[0] === "drawImage" && c[1].name && re.test(c[1].name));
      assert.ok(!p.log.some((c) => c[0] === "fillRect"), "no stand-in left");
      assert.ok(from(/canyon_face(_ends)?\.png$/).length >= 5 && from(/canyon_tall_top\.png$/).length >= 10, "faces and the ring");
      const ramps = from(/canyon_ramps\.png$/).filter((c) => !(c[2] === 32 && c[3] === 16)); // (but the wash: the tile at 32, 16)
      assert.ok(ramps.length >= 1 && ramps.every((c) => (c[4] === 32 && c[5] === 16) || (c[4] === 16 && c[5] === 32)), "a ramp is pasted whole: two tiles");
      assert.ok(from(/canyon_ramps\.png$/).length - ramps.length >= 9, "the wash on the top");
    }
    s.frame();
    assert.equal(big().length, 2 * n, "and no more");
  } finally { globalThis.document = had; }
});

test("the mini-map's marks for the ways up: one a stair in every level with hills, over the stair's own tiles and a tile beyond each end; none without hills", () => {
  assert.deepEqual(HG.stepMarks(null), []);
  assert.deepEqual(HG.stepMarks({ cols: 10, rows: 10, hills: [] }), []);
  for (const id of [...Object.keys(HG.HIGH_AREAS), "wells"]) for (const seed of SEEDS.slice(0, 4)) {
    const a = areaOf(id, seed), g = a.high, marks = HG.stepMarks(g), ramps = g.hills.flatMap((h) => h.ramps);
    assert.ok(ramps.length >= 1 && marks.length === ramps.length, `${id} ${seed}: ${marks.length} marks for ${ramps.length} stairs`);
    const marked = new Set();
    for (const m of marks) { assert.ok(m.w * m.h >= 6 && m.w * m.h <= 10, `${id} ${seed}: a mark of ${m.w} x ${m.h} tiles`); for (let y = m.y; y < m.y + m.h; y++) for (let x = m.x; x < m.x + m.w; x++) marked.add(y * g.cols + x); }
    for (let i = 0; i < g.kind.length; i++) if (g.kind[i] === 4) assert.ok(marked.has(i), `${id} ${seed}: the stair's tile ${i % g.cols},${Math.floor(i / g.cols)} is marked`);
    // each mark reaches the lower ground at one end and the hill's top at the other: it crosses the cliff's line
    for (const m of marks) { const lv = new Set(); for (let y = m.y; y < m.y + m.h; y++) for (let x = m.x; x < m.x + m.w; x++) lv.add(g.level[y * g.cols + x]); assert.ok(lv.size >= 2, `${id} ${seed}: from one level to the next`); }
  }
  // the screen draws them only where the map has hills (the switch on): the mini-map's own lines are untouched otherwise
  const ui = readFileSync(new URL("../../web/js/game/livebattle-ui.js", import.meta.url), "utf8");
  assert.match(ui, /if \(map\.high && ADVDRAW && ADVDRAW\.mapSteps\)/);
  assert.equal(areaOf("shore", 1).high && area(1, { id: "shore", high: false }).high, null, "hills off: the map carries none");
});
