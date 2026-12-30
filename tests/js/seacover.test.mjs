// The sea over the path to the Tide leviathan's island (prototype tide_walk; seacover.js): how its edge runs, and that nothing is seen half made.
import { test } from "node:test";
import assert from "node:assert/strict";
import { SEA, passes, seaCover } from "../../web/js/game/seacover.js";
import { measure, onLine } from "../../web/js/game/bossplace-tide.js";

const T = 16, LINE = [{ x: 160, y: 40 }, { x: 160, y: 500 }], COLS = 24, ROWS = 40, VIEW = { x0: 0, y0: 0, x1: COLS * T, y1: ROWS * T };
const PATH = []; for (let y = 3; y < 31; y++) for (let x = 7; x < 13; x++) PATH.push([y * COLS + x, "deep_water"]);
globalThis.ImageData = globalThis.ImageData || class { constructor(w, h) { this.width = w; this.height = h; this.data = new Uint8ClampedArray(w * h * 4); } };
const paper = () => { const g = { drawImage() {}, putImageData() {}, clearRect() {}, fillRect() {}, setTransform() {} }; return { getContext: () => g }; };
/** A cover with water that is made one step at a time. `calm`: less movement. */
function cover({ calm = false, stuck = () => false } = {}) {
  const made = [];
  const c = seaCover({ map: { cols: COLS, rows: ROWS }, canvas: paper, calm: () => calm, world: () => made, show: { draw: (ctx, wet) => wet.forEach((p) => ctx.drawImage(p, 0, 0, 8, 8, p.x0, p.y0)), glow() {} },
    *make(q) { q.world = {}; yield true; }, *bake(w, x0, y0, W, H) { while (stuck()) yield false; made.push([x0, y0]); return { x0, y0, w: W, h: H }; },
    dry: (x0, y0, w, h, of) => new Uint8Array(w * h).fill(of === undefined ? 1 : 0) });
  const ctx = { n: 0, drawImage() { this.n++; }, fillRect() {} };
  return { c, ctx, made, draw: (w, now, laid = () => true) => c.draw(ctx, { line: LINE, path: PATH, bare: true, open: null, shut: null, gone: false, ...w }, now, VIEW, null, laid) };
}

test("coming in the sea passes the sides first and the middle last, drawing back the middle first, and always from the bell to the island", () => {
  const m = measure(LINE); let n = 0;
  for (let y = 80; y < 460; y += 7) {
    const at = (x, yy = y) => passes(onLine(LINE, m, { x, y: yy }), x, yy), mid = at(160), left = at(160 - 40), right = at(160 + 40);
    assert.ok(left.shut < mid.shut && right.shut < mid.shut, `${y}`); assert.ok(left.open > mid.open && right.open > mid.open, `${y}`); n++;
    if (y > 160) assert.ok(at(160).shut > at(160, y - 80).shut && at(160).open > at(160, y - 80).open);
  }
  assert.ok(n > 50);
});

test("the edge waits for water that isn't ready, never goes back, and never runs into ground that isn't laid", () => {
  let hold = true, ready = false; const k = cover({ stuck: () => hold }); let was = null, now = 1000;
  for (let i = 0; i < 20; i++) { was = k.draw({ open: 200 }, (now += 16)); } assert.ok(was.open < 0, "nothing bare while its water isn't there");
  hold = false; for (let i = 0; i < 40; i++) k.draw({ open: 200 }, (now += 16), () => ready); assert.ok(k.c.q.ready); assert.ok(k.c.q.open < 40, "nor while the ground isn't laid");
  ready = true; let last = k.c.q.open; for (let i = 0; i < 120; i++) { const e = k.draw({ open: 200 }, (now += 16)); assert.ok(e.open >= last && e.open - last <= SEA.pace * 0.017 + 1e-6); last = e.open; } assert.equal(last, 200);
  for (let i = 0; i < 80; i++) last = k.draw({ open: Infinity }, (now += 16)).open; assert.equal(last, Infinity);
});

test("the sea lies there till the ground under it is water for good, then it goes, once", () => {
  const k = cover(); let now = 1000, e; for (let i = 0; i < 60; i++) e = k.draw({ open: Infinity }, (now += 16)); assert.equal(e.open, Infinity);
  let last = -Infinity; for (let s = 0; s <= 400; s += 5) { e = k.draw({ open: Infinity, shut: s }, (now += 16)); assert.ok(e.shut >= last && e.shut <= Math.max(s, last)); last = e.shut; }
  for (let i = 0; i < 80; i++) { e = k.draw({ open: Infinity, shut: Infinity }, (now += 16)); assert.ok(e.shut - last <= SEA.last * 0.017 + 1e-6); last = e.shut; } assert.ok(last > 460, "the middle too, up to the island");
  k.ctx.n = 0; e = k.draw({ open: Infinity, shut: Infinity, gone: true }, (now += 16), () => false); assert.ok(k.ctx.n > 0 && e.shut !== Infinity, "still drawn: the ground isn't laid");
  e = k.draw({ open: Infinity, shut: Infinity, gone: true }, (now += 16)); assert.equal(e.shut, Infinity); k.ctx.n = 0; k.draw({ open: Infinity, shut: Infinity, gone: true }, (now += 16)); assert.equal(k.ctx.n, 0, "nothing left over");
});

test("with less movement the path is simply there, and simply gone", () => {
  const k = cover({ calm: true }); let now = 1000, e; for (let i = 0; i < 60; i++) { e = k.draw({ open: 100 }, (now += 16)); assert.ok(e.open < 0); } e = k.draw({ open: Infinity }, (now += 16)); assert.equal(e.open, Infinity);
  e = k.draw({ open: Infinity, shut: 100 }, (now += 16)); assert.ok(e.shut < 0); e = k.draw({ open: Infinity, shut: Infinity }, (now += 16)); assert.ok(e.shut > 460);
});
