// The large fighting ground under a boss's wall (web/js/game/bossplace-hall-draw.js `ground`).
import { test } from "node:test";
import assert from "node:assert/strict";
import { FADE, FLIES, drawHall, hallFiles, litAt, stoneAt } from "../../web/js/game/bossplace-hall-draw.js";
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
const SCENE = { ...H, fade: false, ground: { ...H.ground, light: [["l1", "r1"], ["l2", "r2"]], layers: [] }, veils: [{ file: "fogL", at: [-60, 0], w: 200, h: 240, side: -1, px: 120, from: 0, for: 1 }, { file: "fogR", at: [400, 0], w: 200, h: 240, side: 1, px: 120, from: 0, for: 1 }], stones: [{ name: "stone", w: 20, h: 16, from: [100, 220], to: [220, 90], at: 1 }], planks: { name: "wood", at: [240, 120], w: 60, h: 100, from: 2, for: 0.8, boards: 10 } };
const at = (s, how = {}) => { const out = [], g = { globalAlpha: 1, fillRect: (...a) => { assert.ok(a.every(Number.isInteger), `dot ${a}`); out.push({ img: "dot", a, alpha: g.globalAlpha }); }, drawImage: (img, ...a) => { assert.ok(a.every(Number.isInteger), `${img} ${a}`); out.push({ img, a, alpha: g.globalAlpha }); } }; drawHall(g, SCENE, { x: 500, y: 300 }, s, 0, (q) => q, how); assert.equal(g.globalAlpha, 1); return out; }, named = (l, n) => l.filter((q) => q.img === n);
test("the fog draws off to both sides and is gone; a stone comes up out of the water and ends exactly in its place", () => {
  const x = (l, n) => named(l, n)[0].a[0], shut = at(null), mid = at({ st: "rises", t: 0.6 }); assert.ok(x(mid, "fogL") < x(shut, "fogL") - 40 && x(mid, "fogR") > x(shut, "fogR") + 40); assert.ok(named(mid, "fogL")[0].alpha < 1); assert.equal(named(at({ st: "rises", t: 1.01 }), "fogL").length, 0);
  const q = SCENE.stones[0]; assert.equal(stoneAt(q, 0.99), null); assert.equal(stoneAt(q, 1 + FLIES), null); let last = null; for (let t = 1; t < 1 + FLIES; t += 0.005) { const s = stoneAt(q, t); if (last) assert.ok(Math.hypot(s.x - last.x, s.y - last.y) < 6, "no jump"); last = s; } assert.ok(Math.hypot(last.x - 220, last.y - 90) < 2);
  assert.ok(named(at({ st: "rises", t: 1.1 }), "dot").length > 5, "a ring on the water, dot by dot"); assert.equal(named(at({ st: "up" }), "dot").length, 0);
});
test("the planks come up from the shore outward and stay; the ground's light comes in drawn steps, nothing blended", () => {
  const h = (t) => { const q = named(at({ st: "rises", t }), f("wood"))[0]; return q ? q.a : null; }; assert.equal(h(1.9), null); const a = h(2.4), b = h(2.7); assert.ok(a[3] < b[3]); assert.equal(a[5] + a[7], b[5] + b[7], "the near end stays"); assert.equal(named(at({ st: "up" }), f("wood"))[0].a[3], 100);
  const seen = []; for (let t = last - 0.05; t <= last + FADE + 0.05; t += 0.02) { const l = at({ st: "rises", t }).filter((q) => /left|\/l\d/.test(q.img)); assert.equal(l.length, 1); assert.equal(l[0].alpha, 1); if (seen[seen.length - 1] !== l[0].img) seen.push(l[0].img); } assert.deepEqual(seen, [f("left"), f("l1"), f("l2"), f("left_open")]);
});
test("less movement: one plain fade from shut to open", () => {
  const mid = at({ st: "up", at: 10, now: 10.3 }, { still: true }); assert.ok(named(mid, f("shut"))[0].alpha === 1 && Math.abs(named(mid, f("open"))[0].alpha - 0.5) < 0.01); assert.equal(named(at({ st: "up", at: 10, now: 11 }, { still: true }), f("shut")).length, 0);
});
