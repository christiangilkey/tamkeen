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

test("rain comes as showers, rarely (the owner, 2026-11-30: \"It also seems like it rains far too much in the game\")", async () => {
  const { rainSpell, SHOWER_DAYS, STORM_DAYS } = await import("../../web/js/game/daylight.js");
  let hours = 0, all = 0, wetDays = 0, storms = 0;
  for (let i = 0; i < 730; i++) {
    const day = new Date(2026, 0, 1 + i), s = rainSpell(day);
    if (s) { wetDays++; if (s.storm) storms++; assert.ok(s.end > s.start && s.end <= 24 && s.end - s.start <= 6, "one spell, at most six hours"); }
    let spells = 0, prev = false;
    for (let m = 0; m < 1440; m += 15) { const r = rainyOn(new Date(2026, 0, 1 + i, 0, m)); all++; if (r) hours++; if (r && !prev) spells++; prev = r; }
    assert.ok(spells <= 1, "never more than one spell a day");
  }
  assert.ok(hours / all < 0.07, `rarely: ${(100 * hours / all).toFixed(1)} % of the hours (it was a quarter)`);
  assert.ok(wetDays / 730 > 0.2 && wetDays / 730 < 0.45, "a shower on some days, most days dry");
  assert.ok(storms > 0 && storms / 730 < 0.12, "a storm now and then");
  assert.ok(SHOWER_DAYS + STORM_DAYS < 0.4);
  const d = new Date(2026, 10, 28, 15, 30);
  assert.equal(rainyOn(d), rainyOn(new Date(d.getTime())), "the same for everyone at the same time");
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
  const night = farm.indexOf("nightShade(ctx, 0, 0, SW, SH, dark)"); // (SW, SH: the scene's size, once a frame)
  assert.ok(night > 0);
  for (const cue of ["s.thirsty && !m", "s.ripe && !m", "rgba(255,255,255,.5)", "flash.key === key"]) assert.ok(farm.indexOf(cue) > night, cue);
  assert.ok(farm.indexOf("rainDrops(") > night);
  // the pond: the backdrop by the hour, the fish shadows and the line after the shading, the rain last
  assert.match(fish, /drawBackdrop\(ctx, HABITAT\.layers\.map/);
  assert.ok(fish.indexOf("for (const s of sc.shadows) drawShadow(s, now);") > fish.indexOf("rainShade(ctx, 0, 0, W, H)"), "the rain's grey under the fish");
  assert.ok(fish.indexOf("drawLine(tip, [") > fish.indexOf("nightShade(fctx"), "the line and the bobber stay clear");
  assert.ok(fish.lastIndexOf("rainDrops(ctx, art.rain") > fish.lastIndexOf("drawLine(tip, ["));
});

// The rain, drawn on a stand-in canvas that keeps what is drawn (the owner, 2026-11-30: "I feel like the old rain looks
// bad": a neon tile read as static).
const fakeCtx = () => {
  const rects = [];
  const ctx = { fillStyle: "", globalCompositeOperation: "source-over", save() {}, restore() {}, fillRect(x, y, w, h) { rects.push({ x, y, w, h, style: ctx.fillStyle }); } };
  return { ctx, rects };
};
const rainAt = async (now, opts = {}, reduce = false) => {
  globalThis.matchMedia = () => ({ matches: reduce });
  const { rainDrops } = await import("../../web/js/game/daylight-ui.js");
  const { ctx, rects } = fakeCtx();
  rainDrops(ctx, null, 0, 0, 320, 144, now, opts);
  delete globalThis.matchMedia;
  return rects;
};
const rgbaOf = (s) => (s.match(/[\d.]+/g) || []).map(Number);

test("reduce motion: the rain hangs still, and nothing splashes", async () => {
  assert.match(src("daylight-ui.js"), /prefers-reduced-motion: reduce/);
  const a = await rainAt(1000, {}, true), b = await rainAt(5000, {}, true);
  assert.deepEqual(a, b);
  assert.ok(a.length > 50, "the streaks are still there");
  const moving = await rainAt(1000), later = await rainAt(1300);
  assert.notDeepEqual(moving, later, "it falls otherwise");
});

test("the rain: pale blue-grey streaks at two depths in whole pixels, splashes on the ground, rings on water, no neon", async () => {
  const rects = await rainAt(123456);
  for (const r of rects) {
    assert.ok(Number.isInteger(r.x) && Number.isInteger(r.y) && Number.isInteger(r.w) && Number.isInteger(r.h), "whole art pixels: crisp");
    const [R, G, B, A] = rgbaOf(r.style);
    assert.ok(B >= G && G >= R - 10 && B - R <= 60, `blue-grey, not cyan or purple: ${r.style}`);
    assert.ok(A <= 0.9);
  }
  const alphas = new Set(rects.filter((r) => r.h > 1).map((r) => rgbaOf(r.style)[3]));
  assert.ok(alphas.size >= 2, "two depths: the far ones fainter");
  assert.ok(rects.length < 600, "fewer than the old tile's evenly spread dashes");
  const water = await rainAt(123456, { surface: () => "water" }), none = await rainAt(123456, { surface: () => null });
  assert.ok(water.length > none.length, "rings where drops hit the water");
  const warm = await rainAt(123456, { lights: [[160, 72, 400, 1]] });
  assert.ok(warm.some((r) => rgbaOf(r.style)[0] > rgbaOf(r.style)[2]), "drops near a lit lamp catch its warm light");
  const dry = await rainAt(123456, { splash: false });
  assert.ok(dry.length < rects.length, "no splashes through the cottage's window");
});

const h0 = () => src("habitat.js");
test("a rainy sky: cooler and a little darker, not a flat grey sheet", () => {
  const ui = src("daylight-ui.js");
  assert.match(ui, /globalCompositeOperation = "source-atop";\n  ctx\.fillStyle = RAIN_TINT;/, "only over what is drawn: a layer of its own (the pond's front) stays see-through");
  assert.match(h0(), /if \(rainy\(\)\) return;\n    ctx\.globalAlpha = 1 - nightShare/, "no leaves or petals drifting over the rain");
  const h = src("habitat.js"), fish = src("fishing-ui.js");
  assert.match(h, /rainDrops\(ctx, art\.rain, cam\(\), 0, W, H, now, \{ surface: rainSurface, lights, dark: nightShare\(hour\) \}\)/);
  assert.match(fish, /rainDrops\(ctx, art\.rain, 0, 0, W, H, now, \{ surface: \(x, y\) => \(y >= WATER_Y \? "water" : null\)/);
});
