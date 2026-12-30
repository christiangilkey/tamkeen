// The way to the first Adventure (prototype "lantern_path", web/js/game/lanternpath.js), and the word stones at the roads.
import "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PROTOTYPES } from "../../web/js/prototype.js";
import * as L from "../../web/js/game/lanternpath.js";
import * as NP from "../../web/js/game/newprops.js";
import { yardMap, SHRINE } from "../../web/js/game/yard.js";
import { coveMap, GATE } from "../../web/js/game/glyphcove.js";
import { LOGS } from "../../web/js/game/glyphrewards.js";

const on = (id, fn) => { const was = PROTOTYPES[id].released; PROTOTYPES[id].released = true; try { fn(); } finally { PROTOTYPES[id].released = was; } };

test("only a player who has never been on a run sees the way, and only with the switch and the gate", () => {
  const at = { place: "yard", gate: true, egg: false };
  assert.equal(L.pathOn({}, at), false, "the switch is off");
  on("lantern_path", () => {
    assert.equal(L.pathOn({}, at), true); assert.equal(L.pathOn({}, { ...at, place: "cove" }), true);
    assert.equal(L.pathOn({ adventure: { runs: 1 } }, at), false, "one run behind them"); assert.equal(L.pathOn({ advRun: { at: 1 } }, at), false, "a run under way, or ended");
    assert.equal(L.pathOn({}, { ...at, gate: false }), false); assert.equal(L.pathOn({}, { ...at, egg: true }), false); assert.equal(L.pathOn({}, { ...at, place: "" }), false);
  });
});

test("the lanterns stand on free grass, beside the road, clear of the shrine and the Story Circle's logs", () => {
  const maps = { yard: yardMap(false, false, true, true), cove: coveMap(true) };
  for (const place of ["yard", "cove"]) for (const l of [...L.lanternsOf(place), ...L.lanternsOf(place, true)]) {
    const m = maps[place], i = l.y * m.cols + l.x;
    assert.ok(["grass", "flowers", "tall_grass", "dirt"].includes(m.tiles[i]), `${place} ${l.x},${l.y}: ${m.tiles[i]}`); assert.equal(m.propTiles[i], null, `${place} ${l.x},${l.y}`);
  }
  for (const l of L.lanternsOf("yard", true)) { const x = l.x * 16 + 8, y = (l.y + 1) * 16; assert.ok(Math.abs(x - SHRINE.x) >= 30 || Math.abs(y - SHRINE.y) > 30); for (const g of LOGS) assert.ok(Math.abs(g.x - x) > 18 || Math.abs(g.y - y) > 20); }
});

test("the light floats ahead of the creature toward the gate, waits at the end, and holds still with reduce motion", () => {
  const w = L.newWisp(); let p = w.at("yard", { x: 60, y: 88 }, 0, false); assert.ok(p.x > 90 && p.x < 120, `${p.x}`);
  for (let t = 16; t < 9000; t += 16) { const q = w.at("yard", { x: 60 + t / 60, y: 90 }, t, false); assert.ok(Math.hypot(q.x - p.x, q.foot - p.foot) < 8, "no jumps"); p = q; }
  assert.ok(p.x > 205, "on toward the path south"); for (let t = 9000; t < 14000; t += 16) p = w.at("yard", { x: 216, y: 138 }, t, false); assert.deepEqual([p.x, Math.round(p.foot)], [216, 138]);
  const from = L.newWisp(); p = from.at("yard", { x: 600, y: 92 }, 0, false); assert.ok(p.x < 600 && p.x > 520, "from the village: back along the road");
  const c = L.newWisp(); for (let t = 0; t < 5000; t += 16) p = c.at("cove", { x: 80, y: 130 }, t, false); assert.ok(p.x >= GATE.x0 && p.x <= GATE.x1, "at the gate");
  const s = [0, 500, 3000].map((t) => L.newWisp().at("yard", { x: 60 + t / 10, y: 88 }, t, true)); assert.deepEqual(s[0], s[1]); assert.deepEqual(s[1], s[2]);
});

test("the light is the owner's pick (option B): six frames, its tail behind it both ways, before everything; out while the rug lies there", () => {
  const png = readFileSync(new URL(`../../web/game-art/${L.WISP.file}`, import.meta.url)); assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [L.WISP.w * L.WISP.frames, L.WISP.h]);
  const w = L.newWisp(), f = new Set(); for (let t = 0; t < 1000; t += 60) f.add(w.at("yard", { x: 60, y: 88 }, t, false).f); assert.equal(f.size, 6);
  assert.equal(L.newWisp().at("yard", { x: 60, y: 88 }, 0, false).left, false, "to the right, from the cottage"); assert.equal(L.newWisp().at("yard", { x: 600, y: 92 }, 0, false).left, true, "to the left, from the village");
  const t = L.newWisp(); let p = t.at("yard", { x: 100, y: 88 }, 0, false); for (let n = 16; n < 3000; n += 16) p = t.at("yard", { x: 100, y: 88 }, n, false); const x = p.x; for (let n = 3000; n < 9000; n += 16) p = t.at("yard", { x: 100, y: 88 }, n, false); assert.equal(p.x, x, "it waits for the creature");
  const scene = (wisp, shown) => { const out = [], did = []; L.pathScene(out, { ctx: { globalAlpha: 1, save() {}, restore() {}, translate() {}, scale: (sx) => did.push(sx), drawImage() { did.push("drawn"); } }, img: () => ({}), lamp: null, place: "yard", wisp, shown }); out.forEach((o) => o.draw()); return [out, did]; };
  const at = { x: 100, y: 80, foot: 90, f: 2 }; assert.deepEqual(scene({ ...at, left: true }, 1)[1], [-1, "drawn"]); assert.deepEqual(scene({ ...at, left: false }, 1)[1], ["drawn"]);
  assert.ok(scene(at, 1)[0][0].y > 300, "never behind a house"); assert.equal(scene(at, 0)[0].length, 0, "the rug is out");
});

test("the stones at the roads: the new word stone, dark or lit; today's with the switch off", () => {
  const drawn = [], g = { drawImage: (img, sx, sy, w, h, x, y) => drawn.push([img.file, sx, x, y + h]) }, img = (f) => ({ file: f, height: f.includes("waystone") ? 32 : 33 });
  NP.signStone(g, img, { lit: true, x: 100, foot: 80 }); NP.signStone(g, img, { lit: false, x: 100, foot: 80 });
  on("new_ground", () => { NP.signStone(g, img, { lit: true, x: 100, foot: 80 }); NP.signStone(g, img, { lit: false, x: 100, foot: 80 }); });
  assert.deepEqual(drawn, [["cave/waystone.png", 0, 92, 80], ["cave/waystone.png", 16, 92, 80], [NP.RUNES.word, 22, 89, 82], [NP.RUNES.word, 0, 89, 82]]);
  for (const f of ["glyphcave-ui.js", "glyphrewards-ui.js"]) assert.doesNotMatch(readFileSync(new URL(`../../web/js/game/${f}`, import.meta.url), "utf8"), /img\("cave\/waystone\.png"\)/);
});
