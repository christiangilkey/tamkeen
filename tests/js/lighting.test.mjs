// The lighting and atmosphere over the outdoor scenes (prototype "hd_lighting": game/lighting.js, drawn by
// game/lighting-ui.js). The owner, 2026-11-29: "Is there any way we can get some daytime effects, lighting effects like
// this?", then picked strong colour, a blue night with warm lamps, Full stepping down on slow phones (decisions 1-8).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AUTO_KEY, GRADE, KEYS, LEVELS, LEVEL_KEY, SLOW_FRAME, STEP_MS, WARM_MS, autoLevel, chosenLevel, dayOf, frameWatch, goldenOf,
  gradeAt, lightingLevel, middayOf, rainyGrade, setLightingLevel, stepDown, STEP_GAP, FIREFLY_SPAN, fireflyShare, firefliesAt } from "../../web/js/game/lighting.js";
import { nightShare } from "../../web/js/game/daylight.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const src = (f) => readFileSync(new URL(`../../web/js/${f}`, import.meta.url), "utf8");
const mem = new Map();
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };

test("a prototype until the owner releases it", () => {
  assert.equal(PROTOTYPES.hd_lighting.released, true);
  const h = src("game/habitat.js");
  assert.match(h, /feature\("hd_lighting"\) \? lightingLevel\(\) : "off"/);
  assert.match(src("components/gameswitch.js"), /if \(feature\("hd_lighting"\)\)/);
});

test("Full unless changed; Settings picks a level; a slow device steps down by itself, one level at a time", () => {
  mem.clear();
  assert.deepEqual(LEVELS, ["full", "simple", "off"]);
  assert.equal(lightingLevel(), "full");
  assert.equal(stepDown(1e6), "simple");
  assert.equal(lightingLevel(), "simple");
  assert.equal(chosenLevel(), "full", "the choice in Settings is kept");
  assert.equal(stepDown(1e6 + 1000), "simple", "two watches seeing the same slow spell (the village under the pond) step once");
  assert.equal(stepDown(1e6 + STEP_GAP + 1), "off");
  assert.equal(stepDown(1e6 + 3 * STEP_GAP), "off", "no lower than off");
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
  assert.match(ui, /const t = now \/ 1000, still = calm \|\| rain \|\| !particles;/, "no dust or fireflies with reduce motion, in the rain or where a scene asks for none");
});

test("fireflies only at night (the owner, 2026-11-30: \"they should only be a nighttime thing\"), coming out as it falls", () => {
  for (const h of [6.9, 9, 12, 15, 17.5, 18.5, 19]) assert.equal(fireflyShare(nightShare(h)), 0, `none at ${h}`);
  for (const h of [20, 22, 0, 3, 5.9]) assert.equal(fireflyShare(nightShare(h)), 1, `all night: ${h}`);
  const dusk = fireflyShare(nightShare(19.8)), dawn = fireflyShare(nightShare(6.3));
  assert.ok(dusk > 0 && dusk < 1 && dawn > 0 && dawn < 1, "faded in at dusk and out at dawn");
});

test("at night always some, but few and far between: 2 to 4 on a phone-width scene, spread out, each glowing a while", () => {
  let total = 0, frames = 0, most = 0, fewest = 99, closest = 999;
  for (let now = 0; now < 600000; now += 700) for (const cam of [0, 133, 400]) {
    const lit = firefliesAt(now, cam, 320, 144).filter((f) => f.a > 0.3);
    total += lit.length; frames++; most = Math.max(most, lit.length); fewest = Math.min(fewest, lit.length);
    for (let i = 0; i < lit.length; i++) for (let j = i + 1; j < lit.length; j++) closest = Math.min(closest, Math.hypot(lit[i].x - lit[j].x, lit[i].y - lit[j].y));
    for (const f of lit) assert.ok(f.y >= 8 && f.y <= 136 && f.a <= 1);
  }
  const mean = total / frames;
  assert.ok(mean >= 2 && mean <= 4, `about 2 to 4 at a time (${mean.toFixed(2)})`);
  assert.ok(most <= 6, `never a swarm (${most})`);
  assert.ok(closest > 18, `no clusters: at least 18 px apart (${closest.toFixed(1)})`);
  assert.equal(FIREFLY_SPAN, 64);
  // each one glows for seconds, not a blink
  const one = (now) => firefliesAt(now, 0, 320, 144).length;
  let changes = 0;
  for (let now = 0; now < 60000; now += 250) if (one(now) !== one(now + 250)) changes++;
  assert.ok(changes < 60, `they come and go slowly (${changes} changes a minute)`);
});

test("the dust by day: faint and few, no glow and no blinking (nothing like a firefly)", () => {
  const ui = src("game/lighting-ui.js");
  const dust = ui.slice(ui.indexOf("// the dust:"), ui.indexOf("// the fireflies:"));
  assert.ok(dust.length > 100 && !/createRadialGradient/.test(dust), "no halo round a speck of dust");
  assert.match(dust, /Math\.round\(10 \* \(1 - Math\.min\(1, share \* 2\)\)\)/, "ten at most, none at night");
});

test("the pond's hooks: a colour per light, its own darkness, no particles, any height", () => {
  const ui = src("game/lighting-ui.js"), dl = src("game/daylight-ui.js");
  assert.match(ui, /for \(const \[x0, y, r, a, gy, rgb\] of lights\)/, "a light's own colour in the light map");
  assert.match(ui, /function pool\(m, x, y, r, s, rgb = null\)/);
  assert.match(ui, /for \(const \[x, y, r, a, , own\] of lights\)/, "and in its halo");
  assert.match(ui, /const g = ambient \? \{ \.\.\.g0, amb: ambient \} : g0;/, "a scene's own darkness");
  assert.match(ui, /particles = true \}\) \{/);
  assert.match(ui, /AH = H \/ px;/, "the scene's own height");
  assert.ok(!/18 \+ sy0 \* 116/.test(ui) && !/const lean = 144 \*/.test(ui), "no 144-row village height left in it");
  assert.match(dl, /lightHook\.collect\.push\(\[l\[0\], l\[1\], l\[2\], l\[3\] \* k, l\[4\], l\[5\] \|\| \(rgb === WARM \? undefined : rgb\)\]\)/,
    "glows passes a light's colour on: the trail's waystones light the ground blue");
});
