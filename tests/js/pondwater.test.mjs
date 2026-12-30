// Fishing in Adventure's new look (prototype fish_new_look, pondwater.js; the owner, 2026-12-28: "The water and tiles and
// assets should be reflected in the fishing game as well"): Lantern bay first, only the picture.
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as BM from "../../web/js/game/battlemap.js";
import { dressed, newLookAt, pondLook } from "../../web/js/game/pondwater.js";
import { SPOTS, spotMap } from "../../web/js/game/pondscenes.js";
import { snowSpot, snowSpotMap } from "../../web/js/game/pondsnow.js";
import { softPlan } from "../../web/js/game/softground.js";
import { worldOf } from "../../web/js/game/softwater.js";
import { COLOURS } from "../../web/js/game/newwater.js";
import { artWaits } from "../../web/js/game/artgate.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const src = (f) => fs.readFileSync(new URL(`../../web/js/game/${f}`, import.meta.url), "utf8");
const on = (f) => { const p = PROTOTYPES.fish_new_look, was = p.released; p.released = true; try { return f(); } finally { p.released = was; } };
const pen = () => ({ globalAlpha: 1, fillStyle: "", px: [], fillRect(x, y, w, h) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px.push([x + i, y + j, this.fillStyle, this.globalAlpha]); } });

test("a hidden switch of its own; off, or at another spot, the pond is drawn as it was", () => {
  assert.equal(ON.fish_new_look, true);
  assert.equal(pondLook("tide", spotMap("tide"), SPOTS.tide), null);
  on(() => { assert.ok(newLookAt("tide")); for (const id of Object.keys(SPOTS)) if (id !== "tide") assert.equal(pondLook(id, spotMap(id), SPOTS[id]), null, id); });
  const scene = src("pondscene-ui.js"), pond = src("fishing-ui.js");
  assert.match(scene, /if \(LOOK && LOOK\.ground\(g, img\)\) \{/);
  assert.match(scene, /if \(over\) \{ LOOK\.water\(/);
  assert.match(scene, /get look\(\) \{ return over \? LOOK : null; \}/, "the pond asks for it only once it is really drawn");
  for (const l of pond.split("\n").filter((q) => /scene\.look\./.test(q))) assert.match(l, /if \(scene && scene\.look\) scene\.look\./, l.trim());
  assert.match(pond, /if \(scene && scene\.look && !trip\) scene\.moon\(/);
  assert.match(pond, /if \(NEW\) NEW\.seen\(/);
  for (const f of ["fishing.js", "fishdata.js", "fishspots.js", "pondscenes.js"]) assert.doesNotMatch(src(f), /pondwater|fish_new_look/, `${f}: the rules never hear of it`);
});

test("summer and snow: every picture it asks for is there", () => on(() => {
  for (const [map, spot] of [[spotMap("tide"), SPOTS.tide], [snowSpotMap("tide"), snowSpot(SPOTS.tide)]]) {
    const L = pondLook("tide", map, spot); assert.ok(L.files.includes("battle/surface/sand.png") && L.files.includes("battle/surface/dirt_2.png"));
    for (const f of L.files) assert.ok(fs.existsSync(new URL(`../../web/game-art/${f}`, import.meta.url)), f);
    assert.equal(L.ground({}, {}), false, "no picture in yet: the old ground is drawn");
  }
}));

test("its own switch is enough for its pictures to load, and a changed picture is as large as the one it stands in for", () => {
  const size = (f) => { const b = fs.readFileSync(new URL(`../../web/game-art/${f}`, import.meta.url)); return [b.readUInt32BE(16), b.readUInt32BE(20)].join(); };
  const now = SPOTS.tide.props, then = dressed(SPOTS.tide).props; let n = 0;
  now.forEach((q, i) => { assert.deepEqual({ ...then[i], art: q.art }, q); if (then[i].art !== q.art) { n++; assert.equal(size(then[i].art), size(q.art)); } }); assert.equal(n, 2);
  on(() => { for (const f of [...pondLook("tide", spotMap("tide"), SPOTS.tide).files, ...then.map((q) => q.art)]) assert.ok(!artWaits(f), f); });
});

test("the map is untouched, and wherever a float can land or a fish swims there is water", () => {
  const map = spotMap("tide"), before = JSON.stringify(map), plan = softPlan(map, BM), w = worldOf({ map, BM, plan, tex: {} });
  const x0 = 98, y0 = 118, W = 212, H = 56, c = w.codes(x0, y0 + 8, W, H); // (fishing-ui.js SWIM and its 6 px round, the map lying 8 px higher)
  for (let i = 0; i < c.length; i++) assert.ok(w.kinds[c[i]].water, `${x0 + (i % W)}, ${y0 + Math.floor(i / W)}`);
  assert.equal(JSON.stringify(map), before);
});

test("a fish shadow's rim is one pixel wide, all round and never on the shadow; the float's rings hold still with reduce motion", () => on(() => {
  const L = pondLook("tide", spotMap("tide"), SPOTS.tide), g = pen(), bars = [[10, 20, 4], [11, 19, 6], [12, 20, 4], [12, 22, 5], [13, 23, 3]]; L.seen(bars.slice(0, 3), 0.8); L.seen(bars.slice(3), 0.5); L.rims(g); // (two fish, one over the other: one edge round both)
  const body = new Set(bars.flatMap(([x, y, h]) => Array.from({ length: h }, (_, j) => `${x},${y + j}`))), rim = new Set(g.px.map(([x, y]) => `${x},${y}`));
  assert.equal(rim.size, g.px.length, "one coat"); assert.equal(g.globalAlpha, 1);
  for (const k of rim) assert.ok(!body.has(k)); for (const k of body) { const [x, y] = k.split(",").map(Number); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) assert.ok(body.has(`${x + i},${y + j}`) || rim.has(`${x + i},${y + j}`)); }
  const at = (now, o) => { const q = pen(); L.float(q, 176, 140, now, o); return q.px; };
  assert.deepEqual(at(0, { still: true }), at(1000, { still: true })); assert.notDeepEqual(at(0, {}), at(450, {}));
  for (const [, , c] of [...g.px, ...at(0, {}), ...at(900, {})]) assert.ok(COLOURS.includes(parseInt(c.slice(1), 16)), c);
}));
