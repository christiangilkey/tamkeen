// battlemap.addGround: a terrain from outside (the Adventure areas' grounds) joins TERRAIN and SHEETS and is drawn in
// its place in a cell (just above its stand-in; never over a wall).
import test from "node:test";
import assert from "node:assert/strict";
import { SHEETS, TERRAIN, TERRAIN_IDS, addGround, drawCorners } from "../../web/js/game/battlemap.js";

test("addGround: the new ground has its sheets, keeps the first one, and leaves the built-in list alone", () => {
  const t = addGround("test_pool", "Test pool", "A test.", { walk: false, anim: true }, "shallows");
  assert.equal(TERRAIN.test_pool, t);
  assert.equal(t.walk, false);
  assert.deepEqual(SHEETS.test_pool, { edges: "battle/terrain/test_pool.png", fill: "battle/terrain/test_pool_fill.png", anim: true });
  assert.equal(addGround("test_pool", "Other", "Other."), t);
  assert.equal(addGround("grass", "Not grass", "No."), TERRAIN.grass);
  assert.ok(!TERRAIN_IDS.includes("test_pool"));
});

const order = (a, b) => {
  const map = { cols: 2, rows: 1, base: "grass", tiles: [a, b], under: [null, null] };
  return drawCorners(map, 1, 0).map((l) => l.terrain).filter((id) => id === a || id === b);
};

test("addGround: drawn just above its stand-in, under what draws above that; with none, under the walls", () => {
  addGround("test_shore", "Test shore", "A test.", {}, "shallows");
  assert.deepEqual(order("test_shore", "shallows"), ["shallows", "test_shore"]);
  assert.deepEqual(order("test_shore", "deep_water"), ["test_shore", "deep_water"]);
  addGround("test_plain", "Test plain", "A test.");
  assert.deepEqual(order("test_plain", "wall"), ["test_plain", "wall"]);
  assert.deepEqual(order("test_plain", "bridge"), ["test_plain", "bridge"]);
});
