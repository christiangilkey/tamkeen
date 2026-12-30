// What moves over a boss place's big pictures (web/js/game/wall-layers.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { drawWall, frameAt, slidAt, wallFiles } from "../../web/js/game/wall-layers.js";

const WATER = { file: "water", at: [10, 40], w: 16, h: 100, n: 8 }, SKY = { file: "sky", at: [80, 8], w: 96, h: 64, wide: 128, slide: 4, under: true };
const WALL = { file: "wall", w: 256, h: 256, layers: [WATER, SKY] };
const paint = (now, how) => { const calls = [], g = { drawImage: (img, ...a) => calls.push([img, ...a]) }; const ok = drawWall(g, WALL, 100, 200, now, (f) => f, how); return { ok, calls }; };

test("the sky goes behind the wall, the water over it", () => {
  assert.deepEqual(paint(0).calls.map((c) => c[0]), ["sky", "wall", "water"]);
  assert.deepEqual(wallFiles(WALL), ["wall", "water", "sky"]);
});
test("eight pictures a second, round and round; the sky slides without a gap and never past the hole", () => {
  assert.deepEqual([0, 124, 126, 999, 1001].map((t) => frameAt(WATER, t)), [0, 0, 1, 7, 0]);
  for (let t = 0; t < 70000; t += 730) {
    const s = paint(t).calls.filter((c) => c[0] === "sky"); let x = 180;
    for (const [, sx, , w, , dx, dy] of s) { assert.equal(dx, x); assert.equal(dy, 208); assert.ok(w > 0 && sx >= 0 && sx + w <= 128); x += w; }
    assert.equal(x, 276);
  }
  assert.equal(slidAt(SKY, 32000), 0);
});
test("less movement: still; out of view: not drawn; no picture yet: nothing at all", () => {
  assert.deepEqual(paint(5555, { still: true }).calls, paint(0).calls);
  assert.equal(paint(0, { view: { x: 900, y: 0, w: 218, h: 173 } }).calls.length, 0);
  assert.equal(drawWall({ drawImage: () => assert.fail() }, WALL, 0, 0, 0, () => null), false);
});
