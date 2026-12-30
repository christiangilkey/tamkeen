// Adventure's new trees, rocks, bushes and mushrooms (prototype adv_new_props, newprops.js; approved 2026-12-28): only the
// picture changes. And the darker shadow of a pale creature on pale ground (paleshadow.js).
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as AB from "../../web/js/game/advbattle.js";
import * as battlemap from "../../web/js/game/battlemap.js";
import * as NP from "../../web/js/game/newprops.js";
import { isPale } from "../../web/js/game/paleshadow.js";
import { AREAS } from "../../web/js/game/advareas.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const src = (f) => fs.readFileSync(new URL(`../../web/js/game/${f}`, import.meta.url), "utf8");
const area = (id, seed) => AB.newArea({ area: id, team: fighters(null, wildTeam(rng(seed), 3)), cards: 0, ask: () => null, rand: rng(seed + 1), seed, auto: false,
  run: { v: 1, seed, level: 1, area: id, seen: [id], cleared: 0, minutes: 0, letters: 0, items: {}, relic: null, cards: 0, beaten: {}, hp: [], loop: 0 } });
const size = (n) => { const b = fs.readFileSync(new URL(`../../web/game-art/battle/props/${n}.png`, import.meta.url)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

test("a hidden switch of its own, and the rules never hear of it", () => {
  assert.equal(ON.adv_new_props, true);
  assert.match(src("livebattle-ui.js"), /const NEWPROPS = feature\("adv_new_props"\) && \(ADV \|\| feature\("new_ground"\)\) \? propsDrawer\(/);
  for (const line of src("livebattle-ui.js").split("\n").filter((l) => /NEWPROPS\b/.test(l) && !/const NEWPROPS/.test(l))) assert.match(line, /NEWPROPS && NEWPROPS\./, line.trim());
  for (const f of ["advbattle.js", "battlemap.js", "livebattle.js", "advareas.js"]) assert.doesNotMatch(src(f), /newprops|paleshadow/, f);
});

test("every picture is there, no taller than the prop it stands in for", () => {
  for (const f of NP.PICTURES) assert.ok(fs.existsSync(new URL(`../../web/game-art/${f}`, import.meta.url)), f);
  const mine = new Set([...NP.PICTURES, ...NP.PIECE_FILES, "battle/props/brass_lamp.png"]); // (the last: lampPiece, inside the Marid's lamp)
  for (const f of mine) assert.ok(fs.existsSync(new URL(`../../web/game-art/${f}`, import.meta.url)), f);
  assert.equal(mine.size, fs.readdirSync(new URL("../../web/game-art/battle/props/", import.meta.url)).length);
});

test("in every area: the map is untouched, the choice is settled by the place, a wide one only where there is room, a sandy foot only on sand, and sizes are mixed", () => {
  const worn = {};
  for (const id of Object.keys(AREAS)) for (const seed of [4, 9]) {
    const m = area(id, seed).map, before = JSON.stringify([m.props, m.tiles, [...(m.propTiles || [])]]);
    for (const p of m.props) {
      const n = NP.wears(m, p); assert.equal(n, NP.wears(m, { ...p })); if (!NP.WEAR_IDS.includes(p.id)) { assert.equal(n, null); continue; }
      assert.ok(n, p.id); (worn[p.id] = worn[p.id] || {})[n] = (worn[p.id][n] || 0) + 1;
      const [strip, h] = size(n), w = strip / (n === "great_falls" ? 4 : 1), info = battlemap.PROPS[p.id]; assert.ok(h <= Math.max(info.size[1], 32), `${p.id} ${n}`); assert.ok(w <= info.foot * 16 + 32);
      const i = p.y * m.cols + p.x; if (/_c$|^bush_b$|^mushroom_b$/.test(n) && info.foot === 1) assert.ok(!m.propTiles[i - 1] && !m.propTiles[i + 1], `${n} at ${p.x}, ${p.y}`);
      if (n === "rock_big") assert.ok(["sand", "wet_sand", "red_sand"].includes(m.tiles[i]));
    }
    assert.equal(JSON.stringify([m.props, m.tiles, [...(m.propTiles || [])]]), before, id);
  }
  for (const id of ["boulder", "bush", "mushroom", "tree_willow", "palm"]) assert.ok(Object.keys(worn[id]).length >= 2, `${id}: ${JSON.stringify(worn[id])}`);
  for (const id of ["boulder", "bush"]) for (const [n, k] of Object.entries(worn[id])) assert.ok(k / Object.values(worn[id]).reduce((a, b) => a + b) < 0.8, `${id} ${n}`);
});

test("the second set (2026-12-28): round trees mixed evenly, the falls keep today's pace and hold still with reduce motion, the pads keep their strips", () => {
  const n = {}; for (let x = 1; x < 60; x++) for (let y = 1; y < 60; y++) { const k = NP.wears({ cols: 99, rows: 99, tiles: [], propTiles: null }, { id: "tree", x, y, w: 2 }); n[k] = (n[k] || 0) + 1; }
  assert.equal(Object.keys(n).length, 3); for (const k of Object.values(n)) assert.ok(k > 3481 * 0.28 && k < 3481 * 0.39, JSON.stringify(n));
  assert.equal(size("great_falls")[0], 4 * battlemap.PROPS.great_falls.size[0]); assert.equal(size("great_falls")[1], battlemap.PROPS.great_falls.size[1]);
  assert.match(src("newprops.js"), /propFrame\(p, now, calm\(\)\)/); assert.match(src("livebattle-ui.js"), /propsDrawer\(\{ map, want, calm \}\)/);
  for (const [id, some] of [["willow", true], ["mistmere", false]]) { const m = area(id, 4).map, l = m.decals.filter((d) => d.id === "lily_pads"); assert.ok(l.length); if (some) assert.ok(l.every((d) => NP.afloat(m, d)), "Willow falls' pads all float"); else assert.ok(l.some((d) => !NP.afloat(m, d)), "those on the mud keep today's picture"); }
  assert.deepEqual(size("lily_pad"), [16, 16]); assert.deepEqual(size("lily_pad_big"), [24, 16]);
});

test("only a pale creature on pale ground gets the darker shadow", () => { assert.ok(isPale(0.4, 174)); assert.ok(!isPale(0.4, 93)); assert.ok(!isPale(0.04, 174)); assert.ok(!isPale(0.4, -1)); });

test("the hilltop pieces (new_ground, 2026-12-28): cut as they are drawn, standing stones never twins side by side, yellow birches only among autumn trees", () => {
  const was = PROTOTYPES.new_ground.released; PROTOTYPES.new_ground.released = true;
  try {
    for (const [n, k] of [["standing_stone", 2], ["standing_stone_2", 2], ["standing_stone_glow", 6], ["standing_stone_2_glow", 6]]) assert.deepEqual(size(n), [22 * k, 50], n);
    assert.deepEqual(size("word_stone"), [66, 33]); assert.deepEqual(size("word_stone_glow"), [132, 33]);
    const at = (id, x, y, more = {}) => NP.pieceOf(id, false, { x, y, ...more });
    for (let x = 0; x < 20; x++) assert.notEqual(at("standing_stone", x, 3).file, at("standing_stone", x + 1, 3).file);
    assert.notEqual(at("standing_stone", 27, 88).file, at("standing_stone", 57, 88, { flip: true }).file); // (the Nasnas's marsh: the two of a pair)
    assert.equal(at("standing_stone", 1, 1, { alt: true }).look, 1); assert.equal(at("standing_stone", 1, 1).look, 0); assert.equal(at("pine", 1, 1).looks, 1);
    let y = 0; for (let x = 0; x < 400; x++) y += /autumn/.test(at("tree_birch", x, 7, { theme: "forest" }).file); assert.ok(y > 140 && y < 260, String(y));
    for (let x = 0; x < 99; x++) assert.doesNotMatch(at("tree_birch", x, 7, { theme: "meadow" }).file, /autumn/);
    for (const id of ["standing_stone", "tree_birch", "pine", "pine_tall", "pine_snowy"]) for (const f of NP.pieceFiles(id)) assert.ok(NP.PIECE_FILES.includes(f), f);
    const drawn = [], g = { drawImage: (img, sx) => drawn.push(sx) }, want = (f) => ({ file: f, height: 33 }), rune = (o) => NP.drawRune(g, want, NP.RUNES.word, { key: "k", cell: o.lit ? 1 : 0, x: 5, foot: 9, ...o });
    rune({ lit: false, now: 0 }); for (const now of [10, 140, 260, 600, 740]) rune({ lit: true, now }); rune({ lit: true, now: 10, still: true, key: "j" });
    assert.deepEqual(drawn, [0, 0, 22, 44, 88, 22, 22]);
  } finally { PROTOTYPES.new_ground.released = was; }
  assert.equal(NP.pieceOf("pine"), null); assert.equal(NP.drawRune({}, () => null, "x", {}), false);
});

test("the lumpy old trees and the old stalls are gone with new_ground (the owner, 2026-12-29): each has its new picture, and nothing asks for an old one", async () => {
  const { placesArt } = await import("../../web/js/game/artahead.js"), W = await import("../../web/js/game/advworld-draw.js"), { snowMap } = await import("../../web/js/game/snowmap.js"), { yardMap } = await import("../../web/js/game/yard.js"), { coveMap } = await import("../../web/js/game/glyphcove.js"), { trailMap } = await import("../../web/js/game/glyphcave.js"), { SPOTS } = await import("../../web/js/game/pondscenes.js"), { dressed } = await import("../../web/js/game/pondwater.js"), { snowSpot } = await import("../../web/js/game/pondsnow.js");
  const OLD = ["tree", "tree_autumn", "tree_fruit", "tree_tall", "tree_poplar", "tree_round", "tree_twisted", "tree_willow"], STALLS = ["stall", "stall_cloth", "stall_bread"], art = (id) => battlemap.PROPS[id].art, gone = new Set(OLD.map(art));
  for (const id of [...OLD, ...STALLS]) assert.equal(NP.pieceOf(id), null, `${id}: as before with the switch off`);
  const was = PROTOTYPES.new_ground.released; PROTOTYPES.new_ground.released = true;
  try {
    for (const id of [...OLD, ...STALLS]) {
      const files = NP.pieceFiles(id); assert.ok(files.length, id); for (const f of files) { const [w, h] = size(f.slice(13, -4)); assert.ok(h <= battlemap.PROPS[id].size[1] + 5 && w <= battlemap.PROPS[id].size[0] + 14, `${f} ${w}x${h}`); }
      for (let x = 0; x < 30; x++) assert.ok(files.includes(NP.pieceOf(id, false, { x, y: 3 }).file), id);
      assert.deepEqual(NP.nowFor(art(id)), files);
    }
    for (const id of STALLS) { const s = NP.standIn({ id, x: 1, y: 1 }, battlemap.PROPS[id], true); assert.match(s.file, /_snow\.png$/); assert.deepEqual(size(s.file.slice(13, -4)), size(NP.pieceFiles(id)[0].slice(13, -4))); }
    for (const f of placesArt()) assert.ok(!gone.has(f), `fetched ahead: ${f}`);
    for (const f of W.filesNow()) assert.ok(!gone.has(f) && f !== art("stall_cloth"), f);
    for (const spot of Object.values(SPOTS)) { for (const q of dressed(spot).props) assert.ok(!gone.has(q.art), q.art); for (const q of dressed(snowSpot(spot), true).props) assert.ok(!gone.has(q.art) && !(/tree_(oak|leafy|weeping|tall|poplar)|birch|pine_full/.test(q.art) && !/_snow\.png$/.test(q.art)), `a green tree in the snow: ${q.art}`); }
    // (tree_bent does stand in the snow at one fishing spot, as tree_twisted did before it: snowmap.js SNOWY has no winter tree for it)
    for (const m of [yardMap(false, false, true, true), coveMap(true), trailMap()]) for (const p of snowMap(m).props) assert.ok(!OLD.includes(p.id), `a green tree in the snow: ${p.id}`);
    // the drawers ask for the piece first, and for today's only where there is none
    assert.match(src("habitat.js"), /if \(piece\) \{ noteArt\(view, piece\.file\);[^\n]*continue; \}\n\s+const img = yimg\(PROPS\[p\.id\]\.art\);/);
    assert.match(src("livebattle-ui.js"), /if \(PROPS\[p\.id\] && !pieceFiles\(p\.id\)\.length\) \{ want\(PROPS\[p\.id\]\.art\)/); assert.match(src("livebattle-ui.js"), /if \(piece && !hung && !pic\) return;/);
    assert.match(src("gamemenus.js"), /quietFiles\(p\.id\)\.length \? quietFiles\(p\.id\) : \[propArt\(p\)\]/); assert.match(src("bossplace-looks.js"), /want\(willowArt\(\)\)/);
  } finally { PROTOTYPES.new_ground.released = was; }
});

test("where nobody fights the approved rocks stand too, in summer and in snow (2026-12-29: the yard, the trail and the ponds still drew the old ones)", () => {
  const was = PROTOTYPES.new_ground.released; const at = { x: 3, y: 4 }, info = battlemap.PROPS;
  try {
    PROTOTYPES.new_ground.released = true;
    for (const id of ["boulder", "boulder_mossy", "rock_big", "rock_big_cracked", "rock_big_flat", "rock_big_cluster"]) for (const snow of [false, true]) {
      const r = NP.standIn({ id, ...at }, info[id], snow); assert.match(r.file, /^battle\/props\//, id); assert.ok(r.shade[0] > 0); size(r.file.slice(13, -4)); assert.ok(NP.quietFiles(id).includes(r.file));
    }
    assert.match(NP.standIn({ id: "boulder", ...at }, info.boulder, true).cap, /boulder_snow/); assert.equal(NP.standIn({ id: "boulder", ...at }, info.boulder, false).cap, null);
    PROTOTYPES.new_ground.released = false; assert.equal(NP.standIn({ id: "boulder", ...at }, info.boulder), null);
  } finally { PROTOTYPES.new_ground.released = was; }
});

test("under snow the yard, the village, the trail and the ponds wear the approved snowy trees; December's only with new_ground off", async () => {
  const { snowMap, SNOWY } = await import("../../web/js/game/snowmap.js"), was = PROTOTYPES.new_ground.released, { yardMap } = await import("../../web/js/game/yard.js");
  try {
    PROTOTYPES.new_ground.released = true; const map = snowMap(yardMap()), trees = map.props.filter((p) => /tree|pine|snow_ghost|spruce/.test(p.id)); assert.ok(trees.length >= 4);
    for (const p of trees) assert.match(NP.standIn(p, battlemap.PROPS[p.id], true).file, /pine_snowy|_snow\.png$/, `${p.was} keeps its kind`);
    for (const id of Object.keys(SNOWY)) if (/tree|pine/.test(id)) size(NP.winterOf({ was: id, x: 1, y: 1 }).file.slice(13, -4));
    const files = fs.readdirSync(new URL("../../web/game-art/battle/props/", import.meta.url)).filter((f) => /^(tree_(oak|leafy|poplar|tall|weeping|bent)|birch|pine_full).*_snow\.png$/.test(f)).map((f) => f.slice(0, -4)).sort();
    assert.deepEqual([...NP.SNOWY_IN].sort(), files, "each snowy tree that is in is named, and only those");
    PROTOTYPES.new_ground.released = false; assert.equal(NP.standIn(trees[0], battlemap.PROPS[trees[0].id], true), null);
  } finally { PROTOTYPES.new_ground.released = was; }
});
test("the boss rooms' things (arena_things, 2026-12-30): each its own picture, whole frames, the still one last, books of two kinds, moving ones not in step", () => {
  const was = PROTOTYPES.arena_things.released;
  try {
    PROTOTYPES.arena_things.released = false; for (const id of Object.keys(NP.THINGS)) assert.equal(NP.pieceOf(id), null, id);
    PROTOTYPES.arena_things.released = true;
    for (const id of Object.keys(NP.THINGS)) { const q = NP.pieceOf(id, false, { x: 3, y: 4 }); assert.ok(NP.pieceFiles(id).includes(q.file), id); const png = fs.readFileSync(new URL(`../../web/game-art/${q.file}`, import.meta.url)); assert.equal(png.readUInt32BE(16) % q.looks, 0, id); assert.equal(NP.lookNow(q, { x: 3, y: 4 }, 999, true), q.looks - 1); }
    const kinds = new Set(); for (let x = 0; x < 40; x++) kinds.add(NP.pieceOf("book_stack", false, { x, y: 5 }).file); assert.equal(kinds.size, 2);
    const c = NP.pieceOf("drowned_candles", false, { x: 1, y: 1 }); assert.notEqual(NP.lookNow(c, { x: 1, y: 1 }, 0), NP.lookNow(c, { x: 2, y: 1 }, 0));
  } finally { PROTOTYPES.arena_things.released = was; }
});
