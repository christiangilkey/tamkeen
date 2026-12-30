// Up a way that narrows into the picture one gets smaller (web/js/game/way-depth.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { drawnIn, halfAt, LEAST, sizeAt } from "../../web/js/game/way-depth.js";
import * as ST from "../../web/js/game/bossplace-stair.js";
import { EXITS } from "../../web/js/game/bossplace-exits.js";

const W = { x: 100, foot: 400, top: 272, wide: 90, narrow: 60, n: 8 };
test("full size at the foot, as the lane at the top, only ever smaller on the way up, the same all over a step, and back", () => {
  assert.equal(sizeAt(W, 420), 1); assert.equal(sizeAt(W, 400), 1);
  assert.ok(Math.abs(sizeAt(W, 272) - 60 / 90) < 1e-9); assert.equal(sizeAt(W, 200), sizeAt(W, 272));
  const all = []; for (let y = 400; y >= 272; y--) all.push(sizeAt(W, y));
  for (let i = 1; i < all.length; i++) assert.ok(all[i] <= all[i - 1]);
  assert.ok(new Set(all).size <= 9); assert.ok(Math.max(...all.slice(1).map((v, i) => all[i] - v)) < 0.06, "no jump one sees");
});
test("never tiny; a way as wide at its top as at its foot changes nothing", () => {
  assert.equal(sizeAt({ ...W, narrow: 10 }, 272), LEAST);
  for (const y of [420, 400, 330, 272]) assert.equal(sizeAt({ ...W, narrow: 90 }, y), 1);
  for (const look of Object.keys(EXITS)) if (!ST.shapeOf({ look }).narrow) for (const y of [399, 340, 280]) assert.equal(ST.sizeOn({ look, x: 100, y: 400, top: 272, n: 8 }, { x: 100, y }), 1, look);
});
test("it is led in from the edge as the lane narrows, never past the middle, and left alone where it stands well", () => {
  const m = { x: 100 + 31, y: 400 }; assert.equal(drawnIn(W, m, 1 / 30), 0);
  for (; m.y > 272; m.y -= 2) { m.x += drawnIn(W, m, 1 / 30); assert.ok(m.x >= 100 && m.x - 100 <= halfAt(W, m.y) - 14 * sizeAt(W, m.y) + 1.5, `${m.y}`); }
  assert.equal(drawnIn(W, { x: 100, y: 300 }, 1), 0);
});
