// The village gate on Lantern Cove's south side (prototype "adventure"; the owner's pick, 2026-12-12: "gate = A, Bix
// guards"): the path on down to it, its low wall and post block the way, its opening lets the creature out, a tap on
// it means the gate, Bix stands by it only while it is there, and going through starts (or carries on) a run.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { GATE, atGate, coveBlocked, coveMap, tapCove, COVE_WALK } from "../../web/js/game/glyphcove.js";
import { gateFrame, GATE_FRAMES } from "../../web/js/game/covegate-ui.js";
import { FOLK, linesFor } from "../../web/js/game/muffles.js";
import { HABITAT } from "../../web/js/game/data.js";
import { TILE } from "../../web/js/game/battlemap.js";

const [, H] = HABITAT.size;
const src = (p) => readFileSync(new URL(`../../web/js/${p}`, import.meta.url), "utf8");
const key = (p) => `${Math.round(p.x)},${Math.round(p.y)}`;

test("without the gate the cove is as it was; with it, the path runs on down to the bottom edge", () => {
  const plain = coveMap(false), withGate = coveMap(true);
  for (const [x, y] of GATE.path) {
    assert.equal(withGate.tiles[y * withGate.cols + x], "dirt", `path at ${x},${y}`);
    assert.equal(coveMap(false).tiles[y * plain.cols + x], "grass", `no path at ${x},${y} without the gate`);
  }
  assert.equal(coveMap(true).gate, true);
});

test("the wall and the post block the bottom edge; the gate's opening doesn't", () => {
  const plain = coveBlocked(key, new Set(), false), gated = coveBlocked(key, new Set(), true);
  const y = COVE_WALK.y1 - (COVE_WALK.y1 % 2); // (the bottom row of cells)
  for (const [c] of GATE.wall) {
    const x = c * TILE + 8 - ((c * TILE + 8) % 2);
    assert.ok(gated.has(key({ x, y })), `the wall in column ${c} blocks`);
  }
  assert.ok(gated.has(key({ x: GATE.post.x, y })), "the post blocks");
  for (let x = GATE.x0 + 4; x <= GATE.x1 - 4; x += 2) assert.ok(!gated.has(key({ x, y })), `the opening at x ${x} is open`);
  assert.ok(gated.size > plain.size);
  assert.ok(atGate(GATE.spot.x, GATE.spot.y) && !atGate(GATE.spot.x, H - 40) && !atGate(GATE.x0 - 20, H - 4));
  // the spot it walks to, to go out, is where it may stand
  assert.ok(!gated.has(key({ x: GATE.spot.x - (GATE.spot.x % 2), y: GATE.spot.y - (GATE.spot.y % 2) })), "the gate spot is open ground");
});

test("a tap on the leaves, the post or the sign means the gate (only with it)", () => {
  assert.equal(tapCove((GATE.x0 + GATE.x1) / 2, H - 10, true).kind, "gate");
  assert.equal(tapCove(GATE.post.x, H - 20, true).kind, "gate");
  assert.equal(tapCove(GATE.sign.x, GATE.sign.foot - 10, true).kind, "gate");
  assert.equal(tapCove((GATE.x0 + GATE.x1) / 2, H - 10, false).kind, "ground");
  assert.equal(tapCove(300, 60, true).kind, "ground");
});

test("the leaves swing open frame by frame; with reduce motion they are simply open", () => {
  assert.equal(gateFrame(null, 1000), 0);
  assert.equal(gateFrame(1000, 1000), 0);
  assert.equal(gateFrame(1000, 1000 + 10_000), GATE_FRAMES - 1);
  assert.ok(gateFrame(1000, 1250) > 0 && gateFrame(1000, 1250) < GATE_FRAMES - 1);
  assert.equal(gateFrame(1000, 1000, true), GATE_FRAMES - 1);
});

test("Bix stands by the gate in the cove only while it's there, and says the gate's lines", () => {
  const bix = FOLK.find((f) => f.place === "gate");
  assert.ok(bix && bix.id === "diner1" && bix.scene === "cove" && bix.adventure);
  assert.deepEqual([bix.x, bix.y], [GATE.bix.x, GATE.bix.y]);
  assert.ok(linesFor(bix, "en").length >= 3 && linesFor(bix, "ar").length >= 3, "his gate lines");
  assert.match(src("game/habitat.js"), /&& \(!f\.adventure \|\| gateOn\(\)\)/);
});

test("the habitat: the gate is drawn, walked and tapped through only with Adventure on, and going out starts the run", () => {
  const HAB = src("game/habitat.js");
  assert.match(HAB, /const gateOn = \(\) => coveOn\(\) && feature\("adventure"\);/);
  assert.match(HAB, /coveMap\(gateOn\(\)\)/);
  assert.match(HAB, /coveBlocked\(\(p\) => cellKey\(p, COVE_WALK\), undefined, gateOn\(\)(, feature\("cove_life"\))?\)/); // (then whether the cove's fish stall stands: covelife.test.mjs)
  assert.match(HAB, /tapCove\(x, y, gateOn\(\)(, feature\("cove_life"\))?\)/);
  assert.match(HAB, /if \(what === "covegate"\) \{ leaveByGate\(\); return; \}/);
  assert.match(HAB, /adv\.startAdventure\(vocab, \{ resume: !!adv\.savedRun\(game\) \}\)/);
  assert.match(HAB, /window\.addEventListener\("tamkeen-go-gate", onGoGate\)/);
  assert.match(HAB, /window\.removeEventListener\("tamkeen-go-gate", onGoGate\)/);
});

test("the Battle sheet's \"Walk to the gate\" asks the habitat to walk there; with no cove to walk to, the run starts", () => {
  const BU = src("game/battle-ui.js");
  assert.match(BU, /name: "Walk to the gate"/);
  assert.match(BU, /window\.dispatchEvent\(new CustomEvent\("tamkeen-go-gate", \{ detail: ask \}\)\);\s*if \(!ask\.handled\) startAdventure\(vocab, \{ resume: !!savedRun\(\) \}\);/);
  assert.match(src("game/habitat.js"), /e\.detail\.handled = true;/);
});

test("a walk ends the creature's rest (a creature lying down, sent somewhere while resting, used to never get up)", () => {
  assert.match(src("game/habitat.js"), /pet\.after = after;\s*pet\.moodT = Math\.max\(pet\.moodT, 4\);[^\n]*\n\s*if \(pet\.path\.length\) pet\.wait = 0;/);
});

test("the gate's lantern is lit after dark with the lamp posts (nightLights)", () => {
  assert.match(src("game/habitat.js"), /if \(inCove\(\) && gateOn\(\)\) glow\(GATE\.post\.x, GATE\.post\.foot - 24,/);
});

test("an egg sent to the gate stays put and is told to hatch first (it can't walk a run)", () => {
  assert.match(src("game/habitat.js"), /e\.detail\.handled = true;\s*if \(isEgg\(\)\) \{ toast\(t\("Hatch a creature first: it walks the run\."\)\); return; \}\s*if \(!inCove\(\)\) goThrough\("cove"\);/);
});
