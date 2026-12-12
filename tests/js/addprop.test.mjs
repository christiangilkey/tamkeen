// battlemap.addProp: a prop from outside (the Adventure areas' own props) joins PROPS, blocks its foot and breaks only
// when the map says so.
import test from "node:test";
import assert from "node:assert/strict";
import { PROPS, PROP_IDS, addProp, breakFamily, propBreaks } from "../../web/js/game/battlemap.js";

test("addProp: the new prop has its art and size, keeps the first one, and leaves the built-in list alone", () => {
  const p = addProp("test_harbour", "Test harbour", 64, 80, 4, { frames: 2, alt: "battle/terrain/prop_test_harbour_b.png" });
  assert.equal(PROPS.test_harbour, p);
  assert.deepEqual([p.size, p.foot, p.frames, p.variants, p.kind, p.walk, p.shots], [[64, 80], 4, 2, 1, "test_harbour", false, false]);
  assert.equal(p.art, "battle/terrain/prop_test_harbour.png");
  assert.equal(p.alt, "battle/terrain/prop_test_harbour_b.png");
  assert.equal(addProp("test_harbour", "Other", 16, 16, 1), p);
  assert.equal(addProp("boulder", "Not a boulder", 8, 8, 1), PROPS.boulder);
  assert.ok(!PROP_IDS.includes("test_harbour"));
});

test("addProp: it breaks only when the map's prop says so", () => {
  addProp("test_post", "Test post", 16, 32, 1);
  assert.equal(breakFamily("test_post"), null);
  assert.equal(propBreaks({ id: "test_post", x: 0, y: 0 }), null);
  assert.equal(propBreaks({ id: "test_post", x: 0, y: 0, breaks: "wood" }), "wood");
  assert.equal(propBreaks({ id: "test_post", x: 0, y: 0, breaks: "wood", landmark: true }), null);
});
