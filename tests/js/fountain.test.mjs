// The market square's fountain in place of its well (the owner, 2026-11-29: "there should only really be 1 well per
// village. The well that's by all the houses in the bottom part is good, but the one on top, maybe we should make it a
// fountain"): the village keeps Lantern Cove's well among its houses; the market square gets the battle villages' fountain.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ORNAMENTS, TERRAIN } from "../../web/js/game/battlemap.js";
import { cellKey, findPath } from "../../web/js/game/room.js";
import { FOUNTAIN, STATIONS, YARD_WALK, yardBlocked, yardMap } from "../../web/js/game/yard.js";
import { coveMap } from "../../web/js/game/glyphcove.js";

const key = (p) => cellKey(p, YARD_WALK);

test("one well: the cove's among its houses; the market square has a fountain instead", () => {
  for (const m of [yardMap(), yardMap(true, true, true, true)]) {
    assert.ok(!m.props.some((p) => p.id === "well"), "no well in the market square");
    for (let y = FOUNTAIN.y0; y < FOUNTAIN.y0 + FOUNTAIN.h; y++) for (let x = FOUNTAIN.x0; x < FOUNTAIN.x0 + FOUNTAIN.w; x++) {
      assert.equal(m.tiles[y * m.cols + x], "fountain", `${x},${y}`);
      assert.deepEqual(m.under[y * m.cols + x], ["cobbles"], "in the cobbles, no grass rim");
    }
    const o = m.ornaments.find((q) => q.id === "fountain");
    assert.ok(o && ORNAMENTS.fountain.stand, "its spout stands in the middle");
    assert.equal(o.x + ORNAMENTS.fountain.size[0] / 2, (FOUNTAIN.x0 + 1) * 16);
  }
  assert.equal(coveMap().props.filter((p) => p.id === "well").length, 1, "the cove keeps its well");
});

test("its water is not walked on; the stalls and the flower cart are still reached round it", () => {
  assert.equal(TERRAIN.fountain.walk, false);
  const blocked = yardBlocked(key);
  assert.ok(blocked.has(key({ x: (FOUNTAIN.x0 + 1) * 16, y: (FOUNTAIN.y0 + 1) * 16 })), "not in the fountain");
  const from = { x: 300, y: 100 };
  for (const s of STATIONS.filter((q) => ["fruit", "cloth", "bread", "flowers"].includes(q.id))) {
    assert.ok(!blocked.has(key(s)), `${s.id}: its spot is free`);
    assert.ok(findPath(from, { x: s.x, y: s.y }, blocked, YARD_WALK).length > 0, `${s.id}: reached`);
  }
});

test("the habitat draws standing ornaments in depth order, still with reduce motion", () => {
  const h = readFileSync(new URL("../../web/js/game/habitat.js", import.meta.url), "utf8");
  assert.match(h, /for \(const o of m\.ornaments \|\| \[\]\)/);
  assert.match(h, /calm\(\) \|\| info\.frames < 2 \? 0 :/);
});

test("no Muffle stands or wanders in its water (the dancers and the musician round it, villager1 in front)", async () => {
  const { FOLK } = await import("../../web/js/game/muffles.js");
  const [x0, y0, x1, y1] = [FOUNTAIN.x0 * 16, FOUNTAIN.y0 * 16, (FOUNTAIN.x0 + FOUNTAIN.w) * 16, (FOUNTAIN.y0 + FOUNTAIN.h) * 16];
  const inWater = (x, y) => x > x0 && x < x1 && y > y0 && y < y1;
  for (const f of FOLK.filter((q) => !q.scene || q.scene === "yard")) {
    assert.ok(!inWater(f.x, f.y), `${f.id} at ${f.x},${f.y}`);
    if (f.walk) assert.ok(f.walk[2] <= x0 || f.walk[0] >= x1 || f.walk[3] <= y0 || f.walk[1] >= y1, `${f.id}: its wander box clears the fountain`);
  }
});
