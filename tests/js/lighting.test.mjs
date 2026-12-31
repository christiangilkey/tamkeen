// The lighting and atmosphere over the outdoor scenes (prototype "hd_lighting": game/lighting.js, drawn by
// game/lighting-ui.js). The owner, 2026-11-29: "Is there any way we can get some daytime effects, lighting effects like
// this?", then picked strong colour, a blue night with warm lamps, Full stepping down on slow phones (decisions 1-8).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AUTO_KEY, FRAME_MIN_MS, GRADE, KEYS, LEVELS, LEVEL_KEY, RETRY_MS, ROOMY_SPANS, SLOW_FRAME, ROOMY_FRAME, JUMP, UNEVEN, UNEVEN_FRAME, HELPS, SLOW_SPANS, SPAN_MS, WARM_MS, autoLevel, chosenLevel, dayOf,
  frameWatch, goldenOf, gradeAt, lightingLevel, middayOf, pickedByHand, rainyGrade, resetSteps, setLightingLevel, stepDown, stepUp, upLevel, STEP_GAP,
  FIREFLY_SPAN, fireflyShare, firefliesAt } from "../../web/js/game/lighting.js";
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
  mem.clear(); resetSteps();
  assert.deepEqual(LEVELS, ["full", "simple", "off"]);
  assert.equal(lightingLevel(), "full");
  assert.equal(pickedByHand(), false, "nothing picked: Full, which may step down");
  assert.equal(stepDown(1e6), "simple");
  assert.equal(lightingLevel(), "simple");
  assert.equal(chosenLevel(), "full", "the choice in Settings is kept");
  assert.equal(stepDown(1e6 + 1000), "simple", "two watches seeing the same slow spell step once");
  assert.equal(stepDown(1e6 + STEP_GAP + 1), "off");
  assert.equal(stepDown(1e6 + 3 * STEP_GAP), "off", "no lower than off");
  setLightingLevel("full"); // (picking by hand forgets the step-down)
  assert.equal(autoLevel(), null);
  assert.equal(lightingLevel(), "full");
  setLightingLevel("off");
  assert.equal(lightingLevel(), "off");
  mem.set(AUTO_KEY, JSON.stringify({ v: 2, level: "simple" })); // (a step-down never raises a lower choice)
  assert.equal(lightingLevel(), "off");
  mem.set(LEVEL_KEY, "nonsense");
  assert.equal(chosenLevel(), "full");
});

test("the owner's phone (2026-11-30): a step-down from before is forgotten, Full picked by hand stays, and it steps back up", () => {
  mem.clear(); resetSteps();
  mem.set(AUTO_KEY, "simple"); // (stepped down by the old rule, for good)
  assert.equal(autoLevel(), null);
  assert.equal(lightingLevel(), "full", "judged again under the new rule");
  setLightingLevel("full"); // (Full picked by hand in Settings)
  assert.equal(pickedByHand(), true);
  assert.equal(stepDown(2e6), "full", "a level picked by hand is never lowered");
  assert.equal(autoLevel(), null);
  // not picked by hand: down, then back up once there's room
  mem.clear(); resetSteps();
  assert.equal(stepDown(3e6), "simple");
  assert.equal(stepDown(3e6 + STEP_GAP + 1), "off");
  assert.equal(upLevel(), "simple");
  assert.equal(stepUp(3e6 + 3 * STEP_GAP), "simple");
  assert.equal(stepUp(3e6 + 5 * STEP_GAP), "full");
  assert.equal(autoLevel(), null, "back to the choice: nothing kept");
  assert.equal(upLevel(), null, "nothing to step up to");
  // back up, but it still can't keep up: down again, and not tried again this session
  assert.equal(stepDown(3e6 + 5 * STEP_GAP + RETRY_MS - 1), "simple");
  assert.equal(upLevel(), null, "Full failed again: not tried again until the app is next opened");
  resetSteps();
  assert.equal(upLevel(), "full", "next time it is opened, tried again");
});

test("drawn at 60 a second at most, and the village not drawn under a sheet that hides it", () => {
  assert.ok(FRAME_MIN_MS > 8.4 && FRAME_MIN_MS < 16, "a 120 Hz screen draws every other frame; 60 Hz every one");
  const h = src("game/habitat.js"), f = src("game/fishing-ui.js");
  for (const s of [h, f]) assert.ok(s.includes("if (ts != null) { if (ts - lastTs < FRAME_MIN_MS) return; lastTs = ts; }"), "by the screen's own frame times");
  assert.ok(h.includes(`document.querySelectorAll(".live-wrap")) if (!w.contains(el)) return true;`), "the pond, the farm, a live battle");
  assert.ok(h.includes("if (under && now - last0 < 500) return;"), "twice a second under one");
  assert.ok(h.includes("if (!whole || view !== watchedView) { watchedView = view; lightWatch.rest(); }"), "not judged while a place opens or loads");
});

test("the watch: a steady slow, busy average steps down; one slow moment, a place loading or a phone at 30 a second doesn't", () => {
  mem.clear(); resetSteps();
  const run = (frame, work, ms, w = frameWatch()) => { let hit = -1; for (let t = 0; t < ms; t += frame) if (w.add(frame, work, t) && hit < 0) hit = t; return hit; };
  assert.equal(run(16.7, 4, 30000), -1, "smooth");
  assert.equal(run(33.3, 4, 30000), -1, "30 a second, but the drawing is quick: not the lighting's fault");
  const slowMs = SLOW_SPANS * SPAN_MS, hit = run(40, 14, 30000);
  assert.ok(slowMs >= 5000, "judged on a steady stretch, not 3 seconds");
  assert.ok(hit >= WARM_MS + slowMs - 100 && hit < WARM_MS + slowMs + 1000, `steps down after the warm-up and ${slowMs} ms slow (${hit})`);
  assert.ok(SLOW_FRAME > 16.7 && SLOW_FRAME < 33.3);
  // one slow span (a card flip, a GC, a picture decoded) among smooth ones: left alone
  const w1 = frameWatch(); let down = false;
  for (let t = 0; t < 60000;) { const bad = t % 7000 < SPAN_MS, ms = bad ? 45 : 16.7; down = w1.add(ms, bad ? 20 : 4, t) || down; t += ms; }
  assert.equal(down, false, "a slow moment now and then never steps down");
  // a place loading: the scene says so (rest) and those frames don't count
  const w2 = frameWatch(); let d2 = false;
  for (let t = 0; t < 20000 + WARM_MS + slowMs - 400; t += 40) { if (t < 20000) w2.rest(); d2 = w2.add(40, 14, t) || d2; }
  assert.equal(d2, false, "slow only while loading, then the warm-up: not judged");
  const w = frameWatch(); // (a hidden window's long gap is not a slow frame)
  for (let t = 0; t < 4000; t += 16) w.add(16, 2, t);
  assert.equal(w.add(5000, 20, 4000), false);
});

test("the watch: uneven frames step down too, though the drawing reads quick (Safari draws the canvas after the code)", () => {
  mem.clear(); resetSteps();
  // frames from a list, over and over, with the scene's own code quick (0.6 ms)
  const run = (seq, ms, work = 0.6) => { const w = frameWatch(); let hit = -1; for (let t = 0, i = 0; t < ms; i++) { const f = seq[i % seq.length]; if (w.add(f, work, t) && hit < 0) hit = t; t += f; } return hit; };
  const slowMs = SLOW_SPANS * SPAN_MS;
  const jitter = run([16.7, 33.3], 30000); // (40 a second: the battle on a Mac in software)
  assert.ok(jitter >= WARM_MS + slowMs - 100 && jitter < WARM_MS + slowMs + 1000, `17, 33, 17, 33: steps down (${jitter})`);
  assert.ok(run([50, 66.7, 50, 83.3], 30000) > 0, "a phone far behind (15 to 20 a second, every frame different)");
  assert.ok(run([16.7, 33.3, 33.3], 30000) > 0, "60 and 30 a second by turns (36 a second)");
  assert.ok(run([16.7, 16.7, 33.3], 30000) > 0, "every third frame missed (45 a second: the farm on a slow phone)");
  // left alone
  assert.equal(run([33.3], 30000), -1, "a battery saver's steady 30");
  assert.equal(run([33.3, 33.4, 33.2], 30000), -1, "a steady 30 with the clock's own wobble");
  assert.equal(run([16.7, 16.7, 16.7, 16.7, 16.7, 33.3], 30000), -1, "the odd frame missed: smooth on average");
  assert.equal(run([11.1, 22.2], 30000), -1, "a 90 Hz screen drawing every frame or every other: uneven, but quick");
  assert.equal(run([...Array(14).fill(33.3), 66.7], 30000), -1, "a steady 30 with a hitch now and then");
  assert.ok(JUMP > 0 && JUMP < 0.5 && UNEVEN > 0 && UNEVEN < 0.5);
  assert.equal(UNEVEN_FRAME, ROOMY_FRAME, "stepping down for uneven frames starts where stepping back up stops");
});

test("uneven frames: a step all the way down to Off that doesn't help is put back, and not tried again this session", () => {
  // a scene: frames come from `speed(level)`, the watch steps down as the scenes do (stepDown on true)
  const play = (speed, ms, t0) => { const w = frameWatch(); let t = t0; const seen = [];
    for (let i = 0; t < t0 + ms; i++) { const s = speed(lightingLevel()), f = s[i % s.length];
      if (w.add(f, 0.6, t)) stepDown(t); t += f; if (seen.at(-1) !== lightingLevel()) seen.push(lightingLevel()); }
    return seen; };
  // the lighting was the cause (the battle on a phone): off is smooth, and it stays off
  mem.clear(); resetSteps();
  assert.deepEqual(play((lv) => (lv === "off" ? [16.7] : [50, 66.7]), 90000, 1e7), ["full", "simple", "off", "simple", "off"],
    "off it stays (Simple tried once again with room to spare, as ever, then not this session)");
  // it wasn't (the farm on a slow phone: as uneven with the lighting off): back to Full, and left there
  mem.clear(); resetSteps();
  const farm = play((lv) => (lv === "off" ? [16.7, 33.3, 33.3] : [16.7, 33.3, 33.3, 33.3]), 90000, 2e7);
  assert.deepEqual(farm, ["full", "simple", "off", "full"], "tried, put back, then left alone");
  assert.equal(autoLevel(), null, "nothing kept: Full as chosen");
  // just over the mark (20.9 ms) and Off smooth: helped, though not a fifth quicker (60 a second is as quick as it goes)
  mem.clear(); resetSteps();
  assert.ok(17 / ((16.7 * 3 + 33.3) / 4) > HELPS);
  assert.equal(play((lv) => (lv === "off" ? [17] : [16.7, 16.7, 16.7, 33.3]), 40000, 4e7).at(-1), "off");
  // a level picked by hand is never touched
  mem.clear(); resetSteps(); setLightingLevel("full");
  assert.deepEqual(play(() => [50, 66.7], 30000, 3e7), ["full"]);
  assert.ok(HELPS > 0.5 && HELPS < 1);
  mem.clear(); resetSteps();
});

test("the watch steps back up by itself when there is room to spare", () => {
  mem.clear(); resetSteps();
  stepDown(5e6); // (stepped down earlier)
  assert.equal(lightingLevel(), "simple");
  const w = frameWatch();
  let t = 5e6 + 1;
  for (; t < 5e6 + WARM_MS + (ROOMY_SPANS - 1) * SPAN_MS; t += 16.7) w.add(16.7, 3, t);
  assert.equal(lightingLevel(), "simple", "not on a moment's evidence");
  for (; t < 5e6 + WARM_MS + (ROOMY_SPANS + 2) * SPAN_MS; t += 16.7) w.add(16.7, 3, t);
  assert.equal(lightingLevel(), "full", `after ${ROOMY_SPANS} smooth spans`);
  mem.clear(); resetSteps();
  setLightingLevel("simple"); // (picked by hand: never raised)
  const w3 = frameWatch();
  for (let u = 0; u < 60000; u += 16.7) w3.add(16.7, 3, u);
  assert.equal(lightingLevel(), "simple");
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
  const front = h.indexOf("for (const it of yardItems) if (it.y > feet && !(rugOpen && under(it))) it.draw();");
  const map = h.indexOf("lightMap(ctx, {"), fin = h.indexOf("lightFinish(ctx, {"), shade = h.indexOf("else if (dark && outside() && !inCave()) nightShade(");
  assert.ok(front > 0 && map > front && shade > map && fin > shade, "the light map where the shade was, the finish after the lights");
  assert.match(h, /const lv = outside\(\) && !inHall\(\) && !inCave\(\) && !underSheet \? lightLevel\(now\) : "off";/, "not in the hall or the cave, nor under a sheet");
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
  assert.match(ui, /particles = true[,}]/);
  assert.match(ui, /AH = H \/ px;/, "the scene's own height");
  assert.ok(!/18 \+ sy0 \* 116/.test(ui) && !/const lean = 144 \*/.test(ui), "no 144-row village height left in it");
  assert.match(dl, /lightHook\.collect\.push\(\[l\[0\], l\[1\], l\[2\], l\[3\] \* k, l\[4\], l\[5\] \|\| \(rgb === WARM \? undefined : rgb\)\]\)/,
    "glows passes a light's colour on: the trail's waystones light the ground blue");
});

// Battles and the mini-games (the owner, 2026-11-30: "All the weather and lighting upgrades should be shown during
// battles too"; "Also all the lighting effects should be present during the mini games, like fishing, farming, and battles").
test("an arena's sky follows its theme; a battle between two people looks the same on both screens", async () => {
  const { battleSky, arenaLights, SHARED_HOURS } = await import("../../web/js/game/lighting.js");
  const map = (theme, light, seedNum = 7) => ({ theme, light, seedNum, cols: 4, rows: 4, tiles: [], props: [], ornaments: [] });
  const dungeon = battleSky(map("dungeon", "dim"), { hour: 13, rain: true });
  assert.ok(dungeon.indoor && !dungeon.rain && dungeon.ambient, "the dungeon: indoors, its own darkness, no weather");
  assert.ok(battleSky(map("cave", "dim")).indoor, "the crystal cave too");
  assert.equal(battleSky(map("night", "night"), { hour: 12 }).hour, 22, "the Night arena is always night");
  for (const t of ["desert", "snow"]) assert.equal(battleSky(map(t, "day"), { rain: true }).rain, false, `no rain in the ${t}`);
  assert.equal(battleSky(map("volcanic", "warm"), { rain: true }).rain, false, "nor on the volcano");
  const solo = battleSky(map("meadow", "day"), { hour: 8.5, rain: true });
  assert.ok(!solo.indoor && solo.hour === 8.5 && solo.rain, "on this device: its own clock and weather, as the village");
  // two devices, different clocks: the same sky from the arena's seed
  for (let seed = 1; seed < 40; seed++) {
    const a = battleSky(map("meadow", "day", seed), { shared: true, hour: 3, rain: false });
    const b = battleSky(map("meadow", "day", seed), { shared: true, hour: 15, rain: true });
    assert.deepEqual(a, b, `seed ${seed}`);
    assert.ok(SHARED_HOURS.includes(a.hour));
  }
  // what gives light: braziers, lamp posts, torches, crystals, lava (one glow to a patch)
  const lit = arenaLights({ cols: 6, rows: 3, tiles: ["lava", "lava", "grass", "grass", "grass", "grass", "lava", "lava", "grass", "grass", "grass", "grass", "grass", "grass", "grass", "grass", "grass", "grass"],
    props: [{ id: "brazier", x: 2, y: 1 }, { id: "lamp_post", x: 4, y: 2 }, { id: "crystal", x: 5, y: 1 }, { id: "tree", x: 0, y: 2 }],
    ornaments: [{ id: "torch", x: 32, y: 0 }, { id: "chains", x: 48, y: 0 }] }, 16);
  assert.equal(lit.length, 5, "brazier, lamp post, crystal, torch, one lava glow (no tree, no chains)");
  assert.deepEqual(lit.find((l) => l[5] && l[5][2] === 255 && l[5][0] === 150).slice(0, 2), [88, 14], "the crystal's blue, at its pillar");
});

test("in a battle the light goes under everything a player reads; the farm and the old ponds lit too", () => {
  const lb = src("game/livebattle-ui.js"), farm = src("game/farmpage.js"), fish = src("game/fishing-ui.js"), ui = src("game/lighting-ui.js");
  // battles: props and creatures, then the light, then the marks on the ground, then the effects and the numbers
  const body = lb.slice(lb.indexOf("  function draw(now, dt) {"), lb.indexOf("  /** The marks on the ground"));
  const things = body.indexOf("drawThings(now, ox, oy, seen);"), light = body.indexOf("if (litNow) lightArena("), marks = body.indexOf("if (litNow) drawMarks(now);"), fx = body.indexOf("drawEffects(now, dt);");
  assert.ok(things > 0 && light > things && marks > light && fx > marks, "the warnings, the aim and the hits stay clear of the dark");
  assert.match(lb, /if \(!litNow\) drawMarks\(now\);/, "with the lighting off, as before");
  assert.match(lb, /lens: false/, "no fringe or soft edge over a creature at the edge of the view");
  assert.match(lb, /battleSky\(map, \{ shared: !!NET/, "a ranked battle's sky from its seed");
  assert.match(lb, /\[Math\.round\(v\[sd\]\.x\), Math\.round\(v\[sd\]\.y\) - 12, 34, 0\.5 \* share/, "each creature's own soft light at night");
  assert.match(ui, /const bloomK = full && glow \?/);
  // the farm page: the light under the field's marks
  const lit = farm.indexOf("lightMap(ctx, { w: SW, h: SH");
  assert.ok(lit > 0);
  for (const cue of ["s.thirsty && !m", "s.ripe && !m", "flash.key === key"]) assert.ok(farm.indexOf(cue) > lit, cue);
  assert.match(farm, /lens: false/);
  // the pond: the old backdrops lit as well as the reworked spots
  assert.match(fish, /const lv = lightLevelNow\(now\), lit = lv !== "off";/);
  assert.match(fish, /if \(!lit\) glows\(ctx, \(SCENE_LIGHTS\[pond\.scene\]/, "their lamps in the light map once lit, not twice");
  for (const f of [lb, farm]) assert.match(f, /FRAME_MIN_MS/, "60 a second at most");
  for (const f of [lb, farm]) assert.match(f, /lightWatch\.add\(/, "the fair step-down watching them");
});

test("Settings: Auto (the default, everyone who never picked) or a level picked by hand, never changed by the game", async () => {
  const L = await import("../../web/js/game/lighting.js");
  assert.deepEqual(L.CHOICES, ["auto", "full", "simple", "off"]);
  mem.clear(); L.resetSteps();
  assert.equal(L.chosenSetting(), "auto", "never picked: Auto");
  assert.equal(L.lightingLevel(), "full", "Auto starts at Full");
  assert.equal(L.stepDown(9e6), "simple", "Auto steps down");
  assert.equal(L.stepUp(9e6 + L.STEP_GAP + 1), "full", "and back up");
  L.setLightingLevel("simple");
  assert.equal(L.chosenSetting(), "simple");
  assert.equal(L.stepDown(9e6 + 3 * L.STEP_GAP), "simple", "picked by hand: never lowered");
  assert.equal(L.stepUp(9e6 + 5 * L.STEP_GAP), "simple", "nor raised");
  L.setLightingLevel("auto");
  assert.equal(L.chosenSetting(), "auto");
  assert.equal(L.autoLevel(), null, "Auto again judges this device afresh");
  mem.set(L.LEVEL_KEY, "full"); // (Full picked by hand before Auto existed: kept, as picked)
  assert.equal(L.chosenSetting(), "full");
  assert.equal(L.pickedByHand(), true);
  const gs = src("components/gameswitch.js");
  assert.match(gs, /\$\{CHOICES\.map\(\(v\) => `/, "the four choices in Settings");
  assert.match(gs, /t\("Auto is using \{0\} on this device now\.", t\(names\[lightingLevel\(\)\]\)\)/, "on Auto, the level it is using now");
});
