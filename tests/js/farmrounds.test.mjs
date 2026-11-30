// Farm rounds (prototype "farm_rounds", web/js/game/farmrounds.js; the owner, 2026-11-30, picks R1 B, R2 B, R3 C):
// the plant watered longest ago is watered next, the soil dries over the next cards, empty plots are hoed in passing.
// Only the look: one card, one job, the same growth.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DAMP_AFTER, DRY_AFTER, SOIL_X, newRounds, roundPick, roundsOn, soilLook, tick, untill, watered } from "../../web/js/game/farmrounds.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const src = (f) => readFileSync(new URL(`../../web/${f}`, import.meta.url), "utf8");

test("farm rounds is waiting for the owner (released: false)", () => {
  assert.equal(PROTOTYPES.farm_rounds && PROTOTYPES.farm_rounds.released, false);
});

test("rounds: the plant watered longest ago next, never watered on this visit first, the nearest of those", () => {
  const r = newRounds();
  const dist = { a: 1, b: 2, c: 3 };
  const d = (k) => dist[k];
  assert.equal(roundPick(r, [], d), null);
  const order = [];
  for (let n = 0; n < 7; n++) { tick(r); const k = roundPick(r, ["c", "a", "b"], d); watered(r, k); order.push(k); }
  assert.deepEqual(order, ["a", "b", "c", "a", "b", "c", "a"], "round and round, never the same plant twice running");
  const one = newRounds();
  tick(one); watered(one, "a"); tick(one);
  assert.equal(roundPick(one, ["a"], d), "a", "a single plant is still watered");
});

test("the soil dries over the next cards: dark, damp after 3, light after 9; only a look", () => {
  assert.deepEqual([DAMP_AFTER, DRY_AFTER], [3, 9]);
  assert.deepEqual(SOIL_X, { dry: 0, wet: 16, damp: 32, tilled: 48 });
  const r = newRounds();
  assert.equal(soilLook(r, "a", false), "dry", "not watered today");
  watered(r, "a");
  const looks = [];
  for (let n = 0; n < 10; n++) { looks.push(soilLook(r, "a", true)); tick(r); }
  assert.deepEqual(looks, ["wet", "wet", "wet", "damp", "damp", "damp", "damp", "damp", "damp", "dry"]);
  const before = newRounds();
  assert.equal(soilLook(before, "b", true), "damp", "watered earlier today, before this visit: damp");
  for (let n = 0; n < DRY_AFTER - DAMP_AFTER; n++) tick(before);
  assert.equal(soilLook(before, "b", true), "dry");
  const t = newRounds();
  t.tilled.add("c"); untill(t, "c");
  assert.equal(t.tilled.has("c"), false);
});

test("the farm uses them only with the prototype on, and the new soil tiles were drawn beside the old ones", () => {
  delete globalThis.localStorage;
  if (!PROTOTYPES.farm_rounds.released) assert.equal(roundsOn(), false);
  const page = src("js/game/farmpage.js");
  assert.match(page, /let sx = wet \? SOIL_X\.wet : SOIL_X\.dry;\n\s+if \(roundsOn\(\)\) sx = /, "off: the soil exactly as before");
  assert.match(page, /if \(roundsOn\(\)\) return roundPick\(rounds, /, "off: the plant nearest ripe, as before");
  assert.match(page, /if \(roundsOn\(\) && Math\.hypot\(pet\.tx - pet\.x, pet\.ty - pet\.y\) > 3\)/, "hoed only on the move");
  assert.match(page, /if \(!calm\(\)\) moments\.push\(\{ kind: "till"/, "no flying clods with reduce motion");
  assert.match(page, /async function reviewTend\(luck, topTier = Infinity\) \{\n\s+if \(!alive\) return null;\n\s+tick\(rounds\);/, "a card answered counts");
  // farm/soil.png: 64 x 16 (dry, wet, damp, tilled); its width and height are in the PNG header
  const png = readFileSync(new URL("../../web/game-art/farm/soil.png", import.meta.url));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [64, 16]);
  assert.ok(readFileSync(new URL("../../game/art-src/farm/plans/soil_damp_tilled.txt", import.meta.url), "utf8").includes("SIZE 32 16"), "the hand plan");
});
