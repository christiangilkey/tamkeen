// The lighting and atmosphere over the outdoor scenes (prototype "hd_lighting": game/lighting.js, drawn by
// game/lighting-ui.js). The owner, 2026-11-29: "Is there any way we can get some daytime effects, lighting effects like
// this?", then picked strong colour, a blue night with warm lamps, Full stepping down on slow phones (decisions 1-8).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AUTO_KEY, GRADE, KEYS, LEVELS, LEVEL_KEY, SLOW_FRAME, STEP_MS, WARM_MS, autoLevel, chosenLevel, dayOf, frameWatch, goldenOf,
  gradeAt, lightingLevel, middayOf, rainyGrade, setLightingLevel, stepDown } from "../../web/js/game/lighting.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const src = (f) => readFileSync(new URL(`../../web/js/${f}`, import.meta.url), "utf8");
const mem = new Map();
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };

test("a prototype until the owner releases it", () => {
  assert.equal(PROTOTYPES.hd_lighting.released, false);
  const h = src("game/habitat.js");
  assert.match(h, /feature\("hd_lighting"\) \? lightingLevel\(\) : "off"/);
  assert.match(src("components/gameswitch.js"), /if \(feature\("hd_lighting"\)\)/);
});

test("Full unless changed; Settings picks a level; a slow device steps down by itself, one level at a time", () => {
  mem.clear();
  assert.deepEqual(LEVELS, ["full", "simple", "off"]);
  assert.equal(lightingLevel(), "full");
  assert.equal(stepDown(), "simple");
  assert.equal(lightingLevel(), "simple");
  assert.equal(chosenLevel(), "full", "the choice in Settings is kept");
  assert.equal(stepDown(), "off");
  assert.equal(stepDown(), "off", "no lower than off");
  setLightingLevel("full"); // (picking by hand forgets the step-down)
  assert.equal(autoLevel(), null);
  assert.equal(lightingLevel(), "full");
  setLightingLevel("off");
  assert.equal(lightingLevel(), "off");
  mem.set(AUTO_KEY, "simple"); // (a step-down never raises a lower choice)
  assert.equal(lightingLevel(), "off");
  mem.set(LEVEL_KEY, "nonsense");
  assert.equal(chosenLevel(), "full");
});

test("the watch: slow and busy for a few seconds steps down; a phone held at 30 a second, drawing quickly, is left alone", () => {
  const run = (frame, work, ms) => { const w = frameWatch(); let hit = -1; for (let t = 0; t < ms; t += frame) if (w.add(frame, work) && hit < 0) hit = t; return hit; };
  assert.equal(run(16.7, 4, 20000), -1, "smooth");
  assert.equal(run(33.3, 4, 20000), -1, "30 a second, but the drawing is quick: not the lighting's fault");
  const hit = run(40, 14, 20000);
  assert.ok(hit >= WARM_MS + STEP_MS - 100 && hit < WARM_MS + STEP_MS + 1000, `steps down after the warm-up and ${STEP_MS} ms slow (${hit})`);
  assert.ok(SLOW_FRAME > 16.7 && SLOW_FRAME < 33.3);
  const w = frameWatch(); // (a hidden window's long gap is not a slow frame)
  for (let t = 0; t < 4000; t += 16) w.add(16, 2);
  assert.equal(w.add(5000, 20), false);
});

test("the colour of the light through the day: rose dawn, clear day, golden afternoon, dusk, a blue night", () => {
  assert.equal(GRADE, 1.45, "the owner's strong colour (1C)");
  const night = gradeAt(23), noon = gradeAt(12), golden = gradeAt(17.3), dusk = gradeAt(19);
  assert.ok(night.amb[2] > night.amb[0] + 40 && night.amb[0] < 90, "night: dark and blue");
  assert.deepEqual(night, gradeAt(23, 1), "the night as picked (2B): the strong strength is for the day's colours");
  assert.ok(night.amb.every((v) => v >= 75), "never nearly black: the scene stays readable at night");
  assert.ok(gradeAt(19.5).amb[0] > night.amb[0] && gradeAt(19.5).amb[0] < dusk.amb[0] + 1, "dusk eases into it");
  assert.ok(noon.amb.every((v) => v > 230), "midday: hardly tinted");
  assert.ok(golden.amb[0] > golden.amb[2] + 40 && golden.wash[3] > noon.wash[3], "golden hour: warm, the sun's side warmer");
  assert.ok(dusk.amb[0] < 230 && dusk.amb[0] > night.amb[0], "dusk between");
  for (const h of [0, 3.3, 6, 8, 12, 15, 17.5, 19.6, 21, 23.99]) {
    const g = gradeAt(h);
    for (const v of g.amb) assert.ok(v >= 0 && v <= 255, `${h}: ${g.amb}`);
    assert.ok(g.wash[3] <= 1 && g.cool[3] <= 1 && g.pop <= 0.6);
  }
  assert.deepEqual(gradeAt(24), gradeAt(0), "a whole day round");
  for (let i = 1; i < KEYS.length; i++) assert.ok(KEYS[i][0] > KEYS[i - 1][0]);
  const near = (a, b) => a.amb.every((v, i) => Math.abs(v - b.amb[i]) < 12); // (eased: no jump from one minute to the next)
  for (let h = 0; h < 24; h += 0.25) assert.ok(near(gradeAt(h), gradeAt(h + 1 / 60)), String(h));
  assert.ok(rainyGrade(noon).amb[0] < noon.amb[0], "rain greyer");
});

test("the daytime-only effects: none at night, most at noon; shafts at golden hour and midday", () => {
  assert.equal(dayOf(gradeAt(23), 1), 0);
  assert.ok(dayOf(gradeAt(12.5), 0) > 0.95);
  assert.ok(goldenOf(17.6) === 1 && goldenOf(12) === 0);
  assert.ok(middayOf(gradeAt(12.5), 0) > 0.8 && middayOf(gradeAt(17.5), 0) === 0);
});

test("drawn into the habitat outside only, after everything standing, with the old shade still there when off", () => {
  const h = src("game/habitat.js");
  const front = h.indexOf("for (const it of yardItems) if (it.y > feet) it.draw();");
  const map = h.indexOf("lightMap(ctx, {"), fin = h.indexOf("lightFinish(ctx, {"), shade = h.indexOf("} else if (dark && outside() && !inCave()) nightShade(");
  assert.ok(front > 0 && map > front && shade > map && fin > shade, "the light map where the shade was, the finish after the lights");
  assert.match(h, /const lv = outside\(\) && !inHall\(\) && !inCave\(\) \? lightLevel\(now\) : "off";/, "not in the hall or the cave");
  assert.ok(h.indexOf("lightHook.collect = null") > 0 && h.indexOf("finally { lightHook.halo = false; }") > 0, "the hooks always switched back");
  const ui = src("game/lighting-ui.js");
  assert.match(ui, /imageSmoothingEnabled = false;\n  ctx\.globalCompositeOperation = "multiply";/, "the light map drawn up crisp: each art pixel lit as one");
  assert.match(ui, /const n = calm \|\| rain \? 0/, "no dust or fireflies with reduce motion");
});
