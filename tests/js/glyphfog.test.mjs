// The Forgetting's last wisps (prototype "fog_wisps": game/glyphfog.js, game/glyphfog-ui.js): faint plum mist over the
// places not opened yet, fewer and fainter as the learner gets close, gone when the chapter opens (the owner,
// 2026-11-29: "those are good").
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { CHAPTERS } from "../../web/js/game/glyph.js";
import { FOG_PLACES, fogPlace, fogStrength, wispAlpha, wispCount } from "../../web/js/game/glyphfog.js";
import { LIGHTHOUSE } from "../../web/js/game/glyphcove.js";
import { STEPS } from "../../web/js/game/glyphrewards.js";

const root = (f) => new URL(`../../${f}`, import.meta.url);
const read = (f) => readFileSync(root(f), "utf8");
const HAB = read("web/js/game/habitat.js");

test("a prototype row (released by the owner's flip), drawn last in its view, only where the chapter isn't reached", () => {
  assert.equal(typeof PROTOTYPES.fog_wisps.released, "boolean");
  assert.match(HAB, /const fogOn = \(\) => rewardsOn\(\) && feature\("fog_wisps"\);/);
  assert.match(HAB, /fogStrength\(glyphHere\(\)\.known, p\.at, hasChapter\(game, p\.chapter\)\)/);
  assert.match(HAB, /if \(fogOn\(\)\) \{ const fp = fogPlace\(view\);/);
  assert.doesNotMatch(read("web/js/game/glyphfog-ui.js"), /pointer|click|blocked/i, "only drawn: taps go through");
});

test("the three places: the North Road steps, the cave's corners, the dark lighthouse, at their chapters' word counts", () => {
  const at = Object.fromEntries(CHAPTERS.map((c) => [c.id, c.at]));
  assert.deepEqual(FOG_PLACES.map((p) => [p.view, p.chapter]), [["trail", "north"], ["cave", "awaken"], ["cove", "lighthouse"]]);
  for (const p of FOG_PLACES) {
    assert.equal(p.at, at[p.chapter], `${p.view}: the chapter's own count`);
    assert.ok(p.wisps.length >= 3);
    for (const w of p.wisps) assert.ok([0, 1, 2].includes(w.shape) && w.phase >= 0 && w.phase < 1);
  }
  for (const w of fogPlace("trail").wisps) assert.ok(Math.abs(w.x - STEPS.x) <= 30, "over the hidden steps");
  for (const w of fogPlace("cove").wisps) assert.ok(Math.abs(w.x - LIGHTHOUSE.x) <= 50, "round the lighthouse");
  for (const w of fogPlace("cave").wisps) assert.ok(w.x < 100 || w.x > 220, "in the corners, never over the glyph");
  assert.equal(fogPlace("yard"), null);
});

test("thinning: thick far off (or before the count is in), fewer and fainter close by, gone once reached", () => {
  assert.equal(fogStrength(0, 1000, false), 1);
  assert.equal(fogStrength(undefined, 1000, false), 1);
  assert.equal(fogStrength(500, 1000, false), 0.5);
  assert.equal(fogStrength(1200, 1000, false), 0);
  assert.equal(fogStrength(10, 1000, true), 0, "the chapter reached: no fog at all");
  assert.equal(wispCount(5, 1), 5);
  assert.ok(wispCount(5, 0.1) < 5 && wispCount(5, 0.1) >= 1);
  assert.equal(wispCount(5, 0), 0);
  assert.ok(wispAlpha(0.1) < wispAlpha(1));
  assert.equal(wispAlpha(0), 0);
});

test("the art: hand-drawn (its Aseprite source and plan kept), 3 shapes x 3 frames of 48 x 16, listed for the app", () => {
  const png = readFileSync(root("web/game-art/glyph/fog_wisps.png"));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [144, 48]);
  assert.ok(existsSync(root("game/art-src/glyph/fog_wisps.aseprite")));
  assert.match(read("game/art-src/glyph/plans/fog_wisps.txt"), /^SIZE 144 48$/m);
  assert.ok(read("web/js/game/data.js").includes('extra("glyph/fog_wisps.png", [144, 48]);'));
});
