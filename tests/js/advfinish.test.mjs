// How the finishing move looks (web/js/game/advfinish-draw.js, prototype "adv_finishers"): the skull over a worn-down foe,
// and the blow, with and without movement.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { blowSize, finishDrawer, SKULL_PX } from "../../web/js/game/advfinish-draw.js";

/** A canvas that only writes down what is asked of it. */
function fake() {
  const calls = [];
  const c = { calls, filter: "none" };
  for (const k of ["save", "restore", "translate", "rotate", "scale", "fillRect", "drawImage"]) c[k] = (...a) => calls.push([k, ...a, ...(k === "fillRect" ? [c.fillStyle] : [])]);
  return c;
}
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => fake() }) };
const ART = { width: 32, height: 16, id: "skull" };
const drawer = ({ still = false, art = ART } = {}) => {
  const ctx = fake();
  const F = finishDrawer({ ctx, want: (f) => (f === "adventure/ui/finish_skull.png" ? art : null), colours: { ember: "#fb6b1d", plain: "#ffffff" }, still: () => still });
  return { ctx, F, of: (k) => ctx.calls.filter((c) => c[0] === k) };
};
const foe = (o = {}) => ({ id: 3, face: 1, making: true, fin: { worn: 0.8 }, leaveT: 0, fell: { dir: { x: 1, y: 0 } }, ...o });

test("the skull's picture is there: two frames of 16 by 16", () => {
  const f = "web/game-art/adventure/ui/finish_skull.png";
  assert.ok(existsSync(f));
  const b = readFileSync(f);
  assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20)], [SKULL_PX * 2, SKULL_PX]);
});

test("the skull stands in the gold ring of its time, 500 ms a frame, faster near the end; less movement: the first frame, still", () => {
  const frames = (d, f, times) => times.map((now) => { d.ctx.calls.length = 0; d.F.skull(100, 60, f, now); assert.equal(d.ctx.calls.length, 0, "it waits for the light to be drawn"); d.F.top(0); const i = d.of("drawImage")[0]; return [i[2] / SKULL_PX, i[7]]; });
  const d = drawer();
  assert.deepEqual(frames(d, foe(), [0, 499, 500, 1000]).map((x) => x[0]), [0, 0, 1, 0]);
  assert.deepEqual(frames(d, foe({ fin: { worn: 0.2 } }), [0, 170, 330]).map((x) => x[0]), [0, 1, 0]);
  const still = frames(drawer({ still: true }), foe({ fin: { worn: 0.2 } }), [0, 170, 500, 900]);
  assert.ok(still.every((x) => x[0] === 0 && x[1] === still[0][1]));
  assert.ok(d.F.skull(100, 60, foe(), 0) > SKULL_PX + 5, "what stands over it is told how high it is");
  const lit = (worn) => { const q = drawer(); q.F.skull(100, 60, foe({ fin: { worn } }), 0); q.F.top(0); return q.of("fillRect").filter((c) => c[5] === "#f9c22b").length; };
  assert.ok(lit(1) > lit(0.8) && lit(0.8) > lit(0.3) && lit(0.3) > 0, "the gold ring runs out");
  const later = drawer({ art: null });
  later.F.skull(100, 60, foe(), 0); later.F.top(0);
  assert.equal(later.of("drawImage").length, 1, "while the picture loads, one drawn by code");
});

test("a crown and the aim arrow go over the skull, and over the light with it", () => {
  const d = drawer(), order = [];
  d.F.late(() => order.push("first"));
  d.F.skull(100, 60, foe(), 0);
  d.F.late(() => order.push(d.of("drawImage").length));
  assert.equal(d.ctx.calls.length + order.length, 0);
  d.F.top(0);
  assert.deepEqual(order, ["first", 1], "in the order asked for");
  d.ctx.calls.length = 0; d.F.top(0);
  assert.equal(d.ctx.calls.length, 0, "once a frame");
});

test("a group's blows build, and a guardian's last is the biggest of all", () => {
  const sizes = [{ k: 0 }, { k: 1 }, { k: 2 }, { k: 3 }].map(blowSize), open = blowSize({ guardian: true, more: true }), fall = blowSize({ guardian: true });
  for (let i = 1; i < 4; i++) assert.ok(sizes[i] > sizes[i - 1]);
  assert.ok(open > sizes[0] && fall > open && fall > blowSize({ k: 9 }) && fall > blowSize({ mini: true }));
});

test("the burst and the cracked skull show, then are gone within half a second", () => {
  const d = drawer();
  d.F.skull(100, 60, foe(), 0); d.F.top(9);
  d.F.hit({ foe: 3, x: 100, y: 90, dir: { x: 1, y: 0 }, k: 0 }, "ember", 10);
  d.ctx.calls.length = 0; d.F.top(10.1);
  assert.equal(d.of("drawImage").length, 2, "the skull's two halves");
  assert.ok(d.of("fillRect").length > 40);
  d.ctx.calls.length = 0; d.F.top(10.55);
  assert.equal(d.ctx.calls.length, 0);
});

test("a finished foe is struck white, then thrown; with less movement it only fades where it stands", () => {
  const art = { img: {}, n: 2, size: 32 }, at = (d, t, o = {}) => { d.ctx.calls.length = 0; d.F.thrown(foe({ leaveT: t, ...o }), art, 100, 100); return d; };
  const d = drawer();
  assert.equal(at(d, 0.05).of("drawImage").length, 1, "whole, and white");
  assert.equal(at(d, 0.6).of("drawImage").length, 9, "a making breaks into pieces");
  assert.equal(at(d, 0.6, { id: 4, making: false }).of("drawImage").length, 10, "a local is thrown whole, the fog shattering off it");
  const s = drawer({ still: true }), a = at(s, 0.1).of("translate").map(String), b = at(s, 0.7).of("translate").map(String);
  assert.deepEqual(a, b);
  assert.equal(s.of("rotate").length, 0);
  s.ctx.calls.length = 0; s.ctx.filter = "none";
  s.F.around(foe({ leaveT: 0.02 }), 10, 10, () => {});
  assert.equal(s.ctx.filter, "none", "no white flash");
  assert.equal(s.of("translate").length, 0);
});
