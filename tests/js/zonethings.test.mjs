import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
const { zoneFiles, zoneThing, faceSize, FACE } = await import("../../web/js/game/zonethings.js");
const { PROTOTYPES } = await import("../../web/js/prototype.js");

test("every picture is there, each stands on its own point, and until one is in the stand-in shows", () => {
  const was = PROTOTYPES.zone_things.released;
  PROTOTYPES.zone_things.released = true;
  assert.equal(zoneFiles().length, 19);
  for (const f of zoneFiles()) assert.ok(existsSync(new URL(`../../web/game-art/${f}`, import.meta.url)), f);
  const puts = [], g = { drawImage: (...a) => puts.push(a.slice(1)) };
  assert.equal(zoneThing(g, () => null, "dig_sign", 100, 100), false);
  assert.equal(zoneThing(g, () => ({ width: 39, height: 35 }), "dig_sign", 100, 100), true);
  assert.deepEqual(puts, [[0, 0, 39, 35, 81, 66, 39, 35]]);
  PROTOTYPES.zone_things.released = false;
  assert.deepEqual(zoneFiles(), []);
  PROTOTYPES.zone_things.released = was;
});
test("the sign's word gets smaller to fit its face, never cut off, and never bigger than the face is high", () => {
  for (const w of [5, 20, 29, 45, 80]) { const k = faceSize(w) / FACE.most; assert.ok(w * k <= FACE.w + 0.01 && faceSize(w) <= FACE.most); }
});
test("the small kiln's fire moves slowly in its lit look, and stands still with reduced motion; no other prop has one", async () => {
  const M = await import("../../web/js/game/battlemap.js"); await import("../../web/js/game/adventure.js"); (await import("../../web/js/game/advareas.js")).registerProps?.(M);
  assert.equal(M.PROPS.kiln.lit, 4);
  const lit = [], cold = []; for (let x = 0; x < 30; x++) (M.propVariant({ id: "kiln", x, y: 3 }) ? cold : lit).push({ id: "kiln", x, y: 3 });
  assert.ok(lit.length && cold.length);
  for (const p of lit) { const seen = new Set(); for (let ms = 0; ms < 800; ms += 20) seen.add(M.litCell(p, ms).k); assert.equal(seen.size, 4); assert.equal(M.litCell(p, 500, true), null); }
  for (const p of cold) assert.equal(M.litCell(p, 500), null);
  assert.equal(M.litCell({ id: "crag", x: 1, y: 1 }, 500), null);
});
