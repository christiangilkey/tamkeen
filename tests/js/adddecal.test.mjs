// battlemap.addDecal: a decal from outside (the Adventure areas' own) joins DECALS, flat and blocking nothing.
import test from "node:test";
import assert from "node:assert/strict";
import { DECALS, addDecal } from "../../web/js/game/battlemap.js";

test("addDecal: the new decal has its art and grounds, and the first one stays", () => {
  const d = addDecal("test_glass", ["sand"], { variants: 2 });
  assert.equal(DECALS.test_glass, d);
  assert.deepEqual([d.on, d.variants, d.size, d.water, d.art], [["sand"], 2, [16, 16], false, "battle/terrain/decal_test_glass.png"]);
  assert.equal(addDecal("test_glass", ["grass"]), d);
  assert.equal(addDecal("rubble", ["grass"]), DECALS.rubble);
});
