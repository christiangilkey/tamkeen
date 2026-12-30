// The large fighting ground under a boss's wall (web/js/game/bossplace-hall-draw.js `ground`).
import { test } from "node:test";
import assert from "node:assert/strict";
import { FADE, drawHall, hallFiles, litAt } from "../../web/js/game/bossplace-hall-draw.js";
import { RISES, stageAt } from "../../web/js/game/bossplace-stair.js";

const f = (n) => `adventure/things/${n}.png`;
const H = { w: 544, h: 240, at: [272, 236], stages: ["shut", "half", "open"], fade: true, ground: { at: [-296, 4], pieces: [{ name: "left", at: [0, 0], w: 300, h: 320 }, { name: "right", at: [300, 0], w: 292, h: 320 }], open: ["left_open", "right_open"], layers: [{ file: "shine", at: [0, 0], w: 592, h: 320, n: 6 }, { file: "basins", at: [0, 0], w: 592, h: 320, n: 8, gone: true }] } };
const paint = (s, how = {}, now = 0, want = (q) => q) => { const out = [], g = { globalAlpha: 1, drawImage: (img, ...a) => out.push({ img, a, alpha: +g.globalAlpha.toFixed(3) }) }; drawHall(g, H, { x: 500, y: 300 }, s, now, want, how); assert.equal(g.globalAlpha, 1, "left as it was"); return out; };
const last = stageAt(2, 2);

test("shut: the ground first, what moves on it, then the wall; the pieces meet without a gap, under the wall's foot", () => {
  const p = paint(null); assert.deepEqual(p.map((q) => q.img), [f("left"), f("right"), "shine", "basins", f("shut")]); assert.ok(p.every((q) => q.alpha === 1));
  assert.deepEqual(p.slice(0, 2).map((q) => q.a), [[204, 304], [504, 304]]); assert.deepEqual(p[4].a, [228, 64]);
});
test("with the wall's last stage the open light comes in smoothly, and the basins run dry", () => {
  let was = 0; for (let t = last; t <= last + FADE; t += 0.05) { const l = litAt(3, t); assert.ok(l >= was && l - was < 0.06); was = l; }
  const mid = paint({ st: "rises", t: last + FADE / 2 }); assert.equal(mid.find((q) => q.img === f("left")).alpha, 1); assert.equal(mid.find((q) => q.img === f("left_open")).alpha, 0.5); assert.equal(mid.find((q) => q.img === "basins").alpha, 0.5); assert.equal(mid.find((q) => q.img === f("half")).alpha, 1); assert.equal(mid.find((q) => q.img === f("open")).alpha, 0.5);
  assert.deepEqual(paint({ st: "up" }).map((q) => q.img), [f("left_open"), f("right_open"), "shine", f("open")]); assert.ok(last + FADE <= RISES.ends + 1, "done about when one may walk");
});
test("less movement: the layers stand still and the light changes at once; what is out of view is not drawn", () => {
  assert.deepEqual(paint(null, { still: true }, 5555), paint(null)); assert.ok(!paint({ st: "rises", t: last }, { still: true }).some((q) => q.img === f("left") || q.img === "basins"));
  assert.ok(!paint(null, { view: { x: 520, y: 300, w: 200, h: 150 } }).some((q) => q.img === f("left")));
  assert.deepEqual(hallFiles(H).sort(), [f("shut"), f("half"), f("open"), "shine", "basins", f("left"), f("right"), f("left_open"), f("right_open")].sort());
});
test("a room needs neither uprights over its joins nor an apron", () => {
  assert.ok(!H.joins && !H.apron); for (let t = 0; t <= RISES.ends; t += 0.1) assert.ok(paint({ st: "rises", t }).length >= 3);
});
test("a piece that isn't in yet leaves today's ground, never a hole in the open light", () => {
  assert.deepEqual(paint({ st: "up" }, {}, 0, (q) => (/_open/.test(q) ? null : q)).map((q) => q.img), [f("left"), f("right"), "shine", f("open")]);
});
