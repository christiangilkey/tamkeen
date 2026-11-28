// The village's day, night and weather in one place (game/daylight.js, drawn by game/daylight-ui.js), shared by the
// village, the full-screen farm and the fishing pond. The owner, 2026-11-28: "The farming and the fishing mini game
// windows should follow the day night cycle."
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { GLASS, NIGHT_DARK, SCENE_LIGHTS, darkAt, hourOf, isNight, litPixel, lookMix, nightShare, rainyOn, relightHex, relightPixel, relightPixels } from "../../web/js/game/daylight.js";
import { HABITAT } from "../../web/js/game/data.js";

const src = (f) => readFileSync(new URL(`../../web/js/game/${f}`, import.meta.url), "utf8");

test("the clock: dark at night, light by day, a dusk and a dawn between (the village's own numbers)", () => {
  assert.equal(hourOf(new Date(2026, 10, 28, 9, 30)), 9.5);
  for (const h of [0, 3, 5.9, 20, 23.5]) { assert.ok(isNight(h)); assert.equal(darkAt(h), NIGHT_DARK); }
  for (const h of [7.5, 9, 12, 17.9, 18]) assert.equal(darkAt(h), 0, String(h));
  // (as habitat.js had it: (hour - 18) * 0.22 in the evening, (7.5 - hour) * 0.3 in the morning)
  assert.ok(Math.abs(darkAt(19) - 0.22) < 1e-9);
  assert.ok(Math.abs(darkAt(7) - 0.15) < 1e-9);
  assert.equal(nightShare(23), 1);
  assert.equal(nightShare(12), 0);
  assert.ok(nightShare(19) > 0.3 && nightShare(19) < 0.5);
});

test("rain on about one day in four, the same days for everyone", () => {
  let n = 0;
  for (let d = 0; d < 365; d++) if (rainyOn(new Date(2026, 0, 1 + d))) n++;
  assert.ok(n > 70 && n < 110, String(n));
  assert.equal(rainyOn(new Date(2026, 10, 28, 1)), rainyOn(new Date(2026, 10, 28, 23)), "all day long");
});

test("a moment's look: day, then dusk, then the night as drawn, each fading into the next", () => {
  assert.deepEqual(lookMix(0), { from: "day", to: "dusk", t: 0 });
  assert.deepEqual(lookMix(0.25), { from: "day", to: "dusk", t: 0.5 });
  assert.deepEqual(lookMix(0.5), { from: "day", to: "dusk", t: 1 });
  assert.deepEqual(lookMix(0.75), { from: "dusk", to: "night", t: 0.5 });
  assert.deepEqual(lookMix(1), { from: "dusk", to: "night", t: 1 });
  assert.deepEqual(lookMix(7), lookMix(1));
});

test("relighting a backdrop drawn by night: lit windows go dark glass by day and stay lit at dusk; the rest gets lighter", () => {
  for (const lit of [[255, 224, 138], [240, 160, 64], [255, 200, 96]]) {
    assert.ok(litPixel(...lit), String(lit));
    assert.deepEqual(relightPixel(...lit, "day"), GLASS);
    assert.deepEqual(relightPixel(...lit, "dusk"), lit);
  }
  for (const dark of [[42, 32, 80], [26, 31, 58], [19, 57, 110], [255, 42, 138], [92, 225, 255]]) assert.ok(!litPixel(...dark), String(dark));
  const night = [42, 32, 80], day = relightPixel(...night, "day"), dusk = relightPixel(...night, "dusk");
  assert.ok(day.every((v, i) => v > night[i]), "lighter by day");
  assert.ok(dusk[0] === day[0] && dusk[1] < day[1] && dusk[2] < day[2], "a warmer light at dusk");
  assert.ok(relightPixel(250, 250, 250, "day").every((v) => v <= 255));
  const px = new Uint8ClampedArray([42, 32, 80, 255, 42, 32, 80, 0]);
  relightPixels(px, "day");
  assert.deepEqual([...px.slice(0, 4)], [...day, 255]);
  assert.deepEqual([...px.slice(4)], [42, 32, 80, 0], "see-through pixels untouched");
  assert.equal(relightHex("#0e2b58", "night"), "#0e2b58");
  assert.match(relightHex("#0e2b58", "day"), /^#[0-9a-f]{6}$/);
  assert.notEqual(relightHex("#0e2b58", "day"), "#0e2b58");
});

test("the lights that glow after dark sit inside their backdrops", () => {
  const [w, h] = HABITAT.size;
  for (const [scene, lights] of Object.entries(SCENE_LIGHTS)) {
    assert.ok([...HABITAT.themes, "harbour"].includes(scene), scene);
    for (const [x, y, r, a] of lights) assert.ok(x >= 0 && x < w && y >= 0 && y < h && r > 0 && a > 0 && a <= 1, `${scene} ${x},${y}`);
  }
});

test("one clock for all three: the village, the farm page and the pond draw from daylight.js", () => {
  const hab = src("habitat.js"), farm = src("farmpage.js"), fish = src("fishing-ui.js");
  for (const f of [hab, farm, fish]) {
    assert.match(f, /from "\.\/daylight\.js"/);
    assert.match(f, /from "\.\/daylight-ui\.js"/);
    assert.match(f, /hourOf\(\)/);
    assert.doesNotMatch(f, /getDate\(\) \* 7/, "no weather of its own");
    assert.doesNotMatch(f, /rgba\(20, 12, 48/, "no night shade of its own");
  }
  assert.doesNotMatch(hab, /hour > 18 \? \(hour - 18\)/, "the village's formula lives in daylight.js now");
  // the farm page: the night over the field, then what each plot needs on top, then the rain
  const night = farm.indexOf("nightShade(ctx, 0, 0, sceneW(), sceneH(), dark)");
  assert.ok(night > 0);
  for (const cue of ["s.thirsty && !m", "s.ripe && !m", "rgba(255,255,255,.5)", "flash.key === key"]) assert.ok(farm.indexOf(cue) > night, cue);
  assert.ok(farm.indexOf("rainDrops(") > night);
  // the pond: the backdrop by the hour, the fish shadows and the line after the shading, the rain last
  assert.match(fish, /drawBackdrop\(ctx, HABITAT\.layers\.map/);
  assert.ok(fish.indexOf("for (const s of sc.shadows) drawShadow(s, now);") > fish.indexOf("rainShade(ctx, 0, 0, W, H)"), "the rain's grey under the fish");
  assert.ok(fish.indexOf("drawLine(tip, [") > fish.indexOf("nightShade(fctx"), "the line and the bobber stay clear");
  assert.ok(fish.lastIndexOf("rainDrops(ctx, art.rain") > fish.lastIndexOf("drawLine(tip, ["));
});

test("reduce motion: the rain hangs still", () => {
  const ui = src("daylight-ui.js");
  assert.match(ui, /prefers-reduced-motion: reduce/);
  assert.match(ui, /const fall = calm\(\) \? 0 :/);
});
