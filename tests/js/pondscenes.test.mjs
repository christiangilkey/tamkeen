// The fishing spots redrawn as places (prototype "pond_rework": web/js/game/pondscenes.js, pondscene-ui.js).
// Run: node --test tests/js/

import { test } from "node:test";
import { rainSpell, rainyOn } from "../../web/js/game/daylight.js";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { TERRAIN, drawCorners } from "../../web/js/game/battlemap.js";
import { FISH, PONDS, RODS } from "../../web/js/game/fishdata.js";
import {
  FISH_NAMES, ROD_NAMES, SPOTS, SPOT_COLS, SPOT_NAMES, SPOT_ROWS, SPOT_TILES, applyPondRework, isWater, spotArt, spotMap, spotOf, spotWeather, tintPixel,
} from "../../web/js/game/pondscenes.js";

const root = (f) => new URL(`../../${f}`, import.meta.url);
const read = (f) => readFileSync(root(f), "utf8");
const pngSize = (f) => { const b = readFileSync(root(f)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
/** The new hand-made pieces: [name, width, height] (game/art-src/fish/pond/plans/pond_props.py). */
const PIECES = [["shroom_bluecap", 16, 26], ["shroom_amber", 20, 18], ["shroom_parasol", 22, 22], ["shroom_bells", 20, 24], ["shroom_puff", 20, 14],
  ["shroom_shelf", 22, 22], ["shroom_toadstool", 34, 40], ["basalt", 30, 34], ["vent", 20, 14], ["lava_cracks", 72, 14], ["watchtower", 48, 80],
  ["lily_pads", 48, 12], ["reeds", 18, 28], ["mooring_post", 12, 22], ["lobster_pot", 20, 15], ["crystal_spire", 34, 50], ["crystal_spire_pink", 28, 38],
  ["geode", 34, 24], ["stalactites", 96, 26], ["crag", 160, 56], ["stone_landing", 64, 20]];

test("off for everyone until the owner releases it; released, every pond is its spot under its new name", () => {
  // (holds on both sides of the release, so flipping `released` in prototype.js needs no change here; no window in
  // these tests, so prototype mode is off and only `released` decides)
  const out = PROTOTYPES.pond_rework.released === true;
  assert.equal(typeof PROTOTYPES.pond_rework.released, "boolean");
  for (const p of PONDS) assert.equal(spotOf(p.id), out ? SPOTS[p.id] : null, out ? `${p.id}: its spot` : `${p.id}: the old backdrop`);
  assert.equal(applyPondRework(false), false);
  assert.equal(PONDS.find((p) => p.id === "grove").name, out ? "Willow falls" : "Lily pond");
  assert.equal(PONDS.find((p) => p.id === "ember").water[0], out ? SPOTS.ember.water[0] : "#2a0d18");
});

test("all six spots are built, each a 20 x 13 map of known ground with the water where it always was", () => {
  assert.deepEqual(Object.keys(SPOTS).sort(), ["dusk", "ember", "grove", "spark", "stone", "tide"]);
  assert.deepEqual(Object.keys(SPOTS).sort(), PONDS.map((p) => p.id).sort(), "every pond has its spot");
  for (const [id, spot] of Object.entries(SPOTS)) {
    assert.ok(PONDS.some((p) => p.id === id), `${id} is a pond`);
    assert.equal(spot.rows.length, SPOT_ROWS);
    for (const [y, row] of spot.rows.entries()) {
      assert.equal(row.length, SPOT_COLS, `${id} row ${y}`);
      for (const ch of row) assert.ok(TERRAIN[SPOT_TILES[ch]], `${id}: "${ch}" is a terrain`);
      if (y >= 8) assert.match(row, /^[ws]+$/, `${id} row ${y}: open water where the fish swim`);
      if (y < 7) assert.doesNotMatch(row, /w/, `${id} row ${y}: the bank`);
    }
    const map = spotMap(id);
    assert.equal(map.tiles.length, SPOT_COLS * SPOT_ROWS);
    assert.equal(map.base, spot.base);
    for (let cy = 0; cy <= SPOT_ROWS; cy++) for (let cx = 0; cx <= SPOT_COLS; cx++) assert.ok(drawCorners(map, cx, cy).length >= 1);
    assert.equal(spot.water.length, 4, "deep, mid, light and glint colours, as every pond has");
  }
});

test("every picture a spot uses is in the app, and nothing stands on the dock or in the swim", () => {
  for (const [id, spot] of Object.entries(SPOTS)) {
    for (const file of spotArt(spot)) assert.ok(existsSync(root(`web/game-art/${file}`)), `${id}: ${file}`);
    for (const q of spot.props) {
      // the dock's picture is at (0, 76) to (78, 128); the fish swim from x 104, y 124
      assert.ok(!(q.x < 84 && q.y > 100 && q.x > 8), `${id}: ${q.art} at ${q.x},${q.y} is clear of the dock`);
      assert.ok(q.y <= 114 || q.art === "cove/lighthouse.png", `${id}: ${q.art} is not out in the water`);
    }
  }
});

test("each new piece: drawn at its size from its plan, with its Aseprite source, listed for the app", () => {
  const data = read("web/js/game/data.js");
  for (const [name, w, h] of PIECES) {
    assert.deepEqual(pngSize(`web/game-art/fish/pond/${name}.png`), [w, h], name);
    assert.ok(existsSync(root(`game/art-src/fish/pond/${name}.aseprite`)), `${name}.aseprite`);
    const plan = read(`game/art-src/fish/pond/plans/${name}.txt`);
    assert.ok(!plan.includes("\r"), `${name}.txt is LF`);
    assert.match(plan, new RegExp(`^# ${name} \\(planned by hand[^\\n]*\\nSIZE ${w} ${h}\\n`));
    assert.ok(data.includes(`["${name}", [${w}, ${h}]]`), `${name} listed in data.js`);
  }
  assert.ok(!existsSync(root("web/game-art/fish/pond/volcano.png")), "the volcano the owner turned down is gone");
});

test("new names, display only: every pond, fish and rod keeps its id", () => {
  const before = { ponds: PONDS.map((p) => p.id), fish: FISH.map((f) => f.id), rods: RODS.map((r) => r.id) };
  const names = { ponds: PONDS.map((p) => p.name), fish: FISH.map((f) => f.name), rods: RODS.map((r) => r.name), water: PONDS.map((p) => p.water) };
  try {
    assert.equal(applyPondRework(true), true);
    assert.deepEqual({ ponds: PONDS.map((p) => p.id), fish: FISH.map((f) => f.id), rods: RODS.map((r) => r.id) }, before);
    assert.deepEqual(PONDS.map((p) => p.name).slice(1), ["Willow falls", "Ember springs", "Stormwatch tarn", "Crystal grotto", "Mistmere"]);
    assert.equal(FISH.find((f) => f.id === "angelfish").name, "Storm angelfish");
    assert.equal(FISH.find((f) => f.id === "plasma_lionfish").name, "Thunder lionfish");
    assert.equal(FISH.find((f) => f.id === "static_shrimp").name, "Spark shrimp");
    assert.equal(RODS.find((r) => r.id === "neon").name, "Lantern rod");
    // (Lantern bay's own three, "Neon lagoon", "Neon clownfish" and "Neon seahorse", are renamed by boat.js, released)
    for (const x of [...PONDS, ...FISH, ...RODS]) if (!["tide", "clownfish", "seahorse"].includes(x.id)) assert.doesNotMatch(x.name, /Neon|Plasma|Static/);
  } finally {
    PONDS.forEach((p, k) => { p.name = names.ponds[k]; p.water = names.water[k]; });
    FISH.forEach((f, k) => { f.name = names.fish[k]; });
    RODS.forEach((r, k) => { r.name = names.rods[k]; });
  }
});

test("the nine new names are in all 16 languages", () => {
  const codes = ["ar", "ca", "ceb", "de", "es", "fa", "fr", "hi", "it", "ja", "ko", "pt", "ru", "th", "tl", "zh"];
  const all = [...Object.values(SPOT_NAMES), ...Object.values(FISH_NAMES), ...Object.values(ROD_NAMES)];
  assert.equal(all.length, 9);
  for (const code of codes) {
    const dict = JSON.parse(read(`web/i18n/${code}.json`));
    const flat = JSON.stringify(dict);
    for (const name of all) assert.ok(flat.includes(JSON.stringify(name)), `${code}: ${name}`);
    const tr = read(`tools/i18n/tr/${code}/pond-rework.txt`);
    assert.ok(!tr.includes("\r"));
    assert.equal(tr.split("\n").filter((l) => /^[0-9a-f]{8}\t\S/.test(l)).length, 9, code);
  }
});

test("each spot's own water colour: only the water's blues change", () => {
  assert.equal(isWater(20, 60, 140), true);
  assert.equal(isWater(90, 140, 70), false, "grass");
  assert.equal(isWater(120, 100, 110), false, "stone");
  const [r, g, b] = tintPixel(20, 60, 140, SPOTS.dusk.tint);
  assert.ok(r > 20 && b > g, "Mistmere's water leans violet");
  const grey = tintPixel(20, 60, 140, SPOTS.spark.tint);
  assert.ok(grey[2] < 140 && grey[2] - grey[0] < 120, "the tarn's is greyer and darker");
  assert.equal(SPOTS.tide.tint, undefined, "Lantern bay's is the village sea as it is");
  // Ember springs (the owner, round 3: "A, the dark green-teal mineral spring"): green over blue over red, dark; its glints pale
  const deep = tintPixel(10, 29, 64, SPOTS.ember.tint), glint = tintPixel(162, 206, 230, SPOTS.ember.tint);
  assert.ok(deep[1] > deep[2] && deep[2] > deep[0] && deep[1] < 90, `dark green-teal: ${deep}`);
  assert.ok(glint.every((c) => c > 200), `pale glints: ${glint}`);
  assert.deepEqual(tintPixel(32, 91, 150, SPOTS.ember.tint), [48, 130, 117], "as the picture he chose (pond_scenes.py ember_teal)");
});

test("weather: the village's rain, more of it at the tarn, never in the grotto; lightning only in rain after dark", () => {
  // (daylight.js rainSpell: showers by the date and the hour; find a moment in the village's shower, a dry moment, and a
  // moment of the tarn's own shower on a day the village stays dry)
  const at = (test) => { for (let i = 0; i < 400; i++) for (let h = 0; h < 24; h += 0.5) { const d = new Date(2026, 0, 1 + i, Math.floor(h), (h % 1) * 60); if (test(d)) return d; } return null; };
  const rainy = at((d) => rainyOn(d)), dry = at((d) => !rainyOn(d) && !rainyOn(d, 1)), own = at((d) => !rainSpell(d) && rainyOn(d, 1));
  assert.ok(rainy && dry && own);
  assert.equal(spotWeather(SPOTS.tide, rainy).rain, true);
  assert.equal(spotWeather(SPOTS.tide, dry).rain, false);
  assert.equal(spotWeather(SPOTS.spark, own).rain, true, "Stormwatch tarn: a shower of its own on a day the village stays dry");
  assert.equal(spotWeather(SPOTS.tide, own).rain, false);
  assert.equal(spotWeather(SPOTS.spark, dry).rain, false);
  assert.equal(spotWeather(SPOTS.stone, rainy).rain, false, "a cave");
  assert.ok(SPOTS.stone.dark && spotWeather(SPOTS.stone, dry).drips.length >= 3);
  assert.equal(spotWeather(SPOTS.spark, rainy, 0.5).lightning, true);
  assert.equal(spotWeather(SPOTS.spark, rainy, 0).lightning, false, "not by day");
  assert.equal(spotWeather(SPOTS.spark, dry, 0.5).lightning, false, "not without rain");
  assert.equal(spotWeather(SPOTS.spark, dry).mist, true);
  assert.equal(spotWeather(SPOTS.dusk, dry).fog, true);
  assert.equal(spotWeather(SPOTS.ember, rainy).rain, true, "Ember springs: the village's rain");
  assert.equal(spotWeather(SPOTS.tide, dry).steam, null);
});

test("Mistmere: seven new kinds of mushroom, and only the blue caps glow (the owner, 2026-11-30)", () => {
  const kinds = new Set(SPOTS.dusk.props.map((q) => q.art).filter((a) => a.includes("shroom_")));
  assert.equal(kinds.size, 7);
  const caps = SPOTS.dusk.props.filter((q) => q.art.endsWith("shroom_bluecap.png"));
  const violet = SPOTS.dusk.glows.filter((g) => g[4].join() === "150,130,255");
  assert.equal(violet.length, caps.length, "one soft glow for each blue cap");
  for (const g of violet) assert.ok(caps.some((q) => Math.abs(q.x - g[0]) <= 2 && g[1] < q.y && q.y - g[1] <= 16), "over a blue cap");
  assert.ok(SPOTS.dusk.glows.length <= 5 && SPOTS.dusk.glows.every((g) => g[3] <= 0.45), "nothing else but the waystone and the crystal, all soft");
});

test("the pond draws a built spot with the lighting and its weather; the old backdrops lit too", () => {
  const pond = read("web/js/game/fishing-ui.js");
  assert.match(pond, /const spot = spotOf\(pondId\), at = pondId;\n {4}scene = spot \? makeScene\(at, spot, \(\) => closed \|\| pondId !== at, snowy\(\) && snowLies\(spot\)\) : null;\n {4}if \(scene\) return;/);
  assert.match(pond, /const lv = lightLevelNow\(now\), lit = lv !== "off";/, "the old backdrops lit too (the owner, 2026-11-30: \"all the lighting effects should be present during the mini games\")");
  assert.match(pond, /const old = scene \? null : gradeAt\(hour\)\.amb\.map/, "an old backdrop's night, painted dark already, not darkened twice");
  assert.match(pond, /if \(!lit && gloom > 0\) nightShade\(ctx, 0, 0, W, H, gloom\);/, "lighting off on this device: the village's flat night");
  assert.match(pond, /lightMap\(ctx, \{ w: W, h: H, cam: 0, hour: cave \? 22\.5 : hour,/, "the grotto is always dark");
  assert.match(pond, /\.\.\.\(spot\.glows \|\| \[\]\)\.map\(\(\[x, y, r, a, rgb\]\) => \[x, y, r, a, undefined, rgb\]\)/, "the crystals and blue caps are coloured lights (lighting-ui.js)");
  assert.match(pond, /\.\.\.\(spot\.ambient \? \{ ambient: spot\.ambient \} : old \? \{ ambient: old \} : \{\}\)/, "the grotto's own darkness");
  assert.match(pond, /const cave = !!\(scene && scene\.spot\.dark\);/);
  assert.match(pond, /\.\.\.\(cave \? \{ particles: false \} : \{\}\)/, "no dust or fireflies in a cave");
  assert.equal(SPOTS.stone.ambient.length, 3);
  assert.match(pond, /if \(scene\) scene\.weather\(ctx, now, wx, still\);/);
  assert.ok(pond.indexOf("if (lit) lightFinish(") > pond.indexOf("if (scene) scene.weather(ctx, now, wx, still);"), "the finish over the spot's weather");
  assert.match(pond, /still = calm\(\)/, "reduce motion");
  const ui = read("web/js/game/pondscene-ui.js");
  assert.match(ui, /if \(w\.lightning && !calm\)/);
  assert.match(ui, /if \(w\.drips && !calm\)/);
  assert.match(ui, /calm \? 0 : Math\.floor\(now \/ q\.anim\.ms\) % q\.anim\.frames/, "the waterfall holds still");
});

test("the dock and the boat cannot go missing under the creature (the owner's phone, 2026-11-30: \"standing on the water\")", () => {
  const pond = read("web/js/game/fishing-ui.js");
  // whichever it stands on, something is drawn: the picture, or plain planks or a plain hull until it loads (or if it never does)
  assert.match(pond, /if \(art\.boat\) drawBoat\(ctx, art\.boat, bx, top, now, going\);\n {6}else \{/);
  assert.match(pond, /\} else if \(art\.dock\) ctx\.drawImage\(art\.dock, DOCK\[0\], DOCK\[1\]\);\n {4}else \{ ctx\.fillStyle = "#5a3d2e";/);
  // the rain and the weather are drawn after the dock, the boat and the creature, never between them and the scene
  const draw = pond.slice(pond.indexOf("  function draw(now) {"), pond.indexOf("  // ----- casting -----"));
  const at = (s) => { const k = draw.indexOf(s); assert.ok(k >= 0, s); return k; };
  assert.ok(at("scene.draw(ctx, now,") < at("drawBoat(ctx, art.boat"), "the scene first");
  assert.ok(at("drawBoat(ctx, art.boat") < at("drawLiving(ctx, frame, look, now)"), "then what it stands on, then the creature");
  assert.ok(at("drawLiving(ctx, frame, look, now)") < at("if (lit) lightScene("), "then the light over all of it");
  assert.ok(at("if (lit) lightScene(") < at("rainDrops(ctx, art.rain"), "then the rain");
  assert.ok(at("rainDrops(ctx, art.rain") < at("scene.weather(ctx, now, wx, still)"), "then the spot's weather and the finish");
  // nothing in the scene's own drawing clears or cuts into what is already on the canvas
  const ui = read("web/js/game/pondscene-ui.js");
  const perFrame = ui.slice(ui.indexOf("  function draw(ctx, now,"), ui.indexOf("  /** Where a drip lands"));
  assert.doesNotMatch(perFrame, /clearRect|destination-out|"copy"|source-in/);
});

test("a slow device steps the lighting down at the pond too, one level at a time", () => {
  const pond = read("web/js/game/fishing-ui.js");
  assert.match(pond, /const t0 = performance\.now\(\);\n {4}draw\(now\);\n {4}if \(litNow && framePrev && lightWatch\.add\(now - framePrev, performance\.now\(\) - t0\)\) \{ stepDown\(\); lightLvAt = -1e9; \}\n {4}framePrev = now;/);
  assert.match(pond, /litNow = lit;/, "only while the scene is lit");
});

test("Ember springs as the owner asked: a crag and no volcano, steam where lava meets water, no lava by the dock or the boat", () => {
  const spot = SPOTS.ember, ui = read("web/js/game/pondscene-ui.js");
  assert.ok(spot.props.some((q) => q.art === "fish/pond/crag.png"), "a crag of rocks as the background");
  assert.ok(!JSON.stringify(spot).includes("volcano"));
  // "lava shouldn't be touching the wood on the dock": no lava tile in the left half (the dock and the boat stand at
  // x 0-110), flat stone on the near shore, and the lava's cracks only on the far side
  for (const [y, row] of spot.rows.entries()) assert.ok(row.indexOf("l") === -1 || row.indexOf("l") >= 10, `row ${y}: lava only on the far side`);
  assert.equal(spot.flat.filter((q) => q.art === "fish/pond/stone_landing.png").length, 2);
  for (const q of spot.flat) if (q.art === "fish/pond/lava_cracks.png") assert.ok(q.x >= 160, "cracks far from the dock");
  // "steam coming off from where the lava touches the water": every plume's foot is on a lava tile at the waterline
  const steam = spotWeather(spot, new Date(2026, 0, 1)).steam;
  assert.ok(steam.length >= 4);
  for (const [x, y] of steam) {
    const near = [-8, 0, 8].some((d) => spot.rows[7][Math.floor((x + d) / 16)] === "l");
    assert.ok(near && y >= 104 && y <= 112, `a plume at ${x},${y} rises from where lava meets water`);
  }
  assert.match(ui, /if \(w\.steam\) \{/);
  assert.match(ui, /\(calm \? 0 : now \/ \(5200 \+ hash\(i \+ px, 53\) \* 2600\)\)/, "the steam holds still with reduce motion");
  // the lava's light is a coloured light like the crystals' (fishing-ui.js lightScene), in one colour, never on the near shore
  for (const [x, , , , rgb] of spot.glows) { assert.deepEqual(rgb, [255, 132, 48]); assert.ok(x >= 60); }
  assert.equal(spot.lights.length, 0);
});

test("each counter above the water opens something when tapped (the owner, 2026-11-30: \"The fish icon doesn't seem to do anything here\")", () => {
  const pond = read("web/js/game/fishing-ui.js");
  for (const c of ["fish-due", "fish-luck", "fish-pearls"]) assert.match(pond, new RegExp(`<button type="button" class="fish-chip ${c}"`), `${c} is a button`);
  assert.match(pond, /\$\("\.fish-due"\)\.onclick = dueBox;/);
  assert.match(pond, /\$\("\.fish-luck"\)\.onclick = luckBox;/);
  assert.match(pond, /class="fish-chip fish-pearls" data-cur="pearls" data-cur-own title=/, "the pearls' box is the currencies' own, opened by the pond itself");
  assert.match(pond, /\$\("\.fish-pearls"\)\.onclick = \(\) => import\("\.\/info\.js"\)\.then\(\(m\) => m\.openCurrency\("pearls", game,/, "also when the Games screen was never shown");
  assert.match(pond, /\(info\.practice \? 0 : info\.due\)\.toLocaleString\(\)/, "the whole number, not 99+");
});

test("with the lighting off, a spot's lamps still glow after dark (seen 2026-11-30: Lantern bay's lamps and lighthouse were dark)", () => {
  const ui = read("web/js/game/fishing-ui.js");
  const at = ui.indexOf("if (!lit) glows(ctx, scene.spot.lights.map(([x, y, r, a]) => [x, y, r, a]), gloom);");
  assert.ok(at > 0, "the plain warm glow, as bright as the night is far on");
  assert.ok(at > ui.indexOf("if (!lit && gloom > 0) nightShade(ctx, 0, 0, W, H, gloom);"), "over the night's shade, so they shine through it");
  assert.ok(at < ui.indexOf("if (!lit) scene.glow(ctx,"), "then the spot's coloured glows");
  assert.ok(SPOTS.tide.lights.length >= 5, "Lantern bay has its lamps");
  for (const spot of Object.values(SPOTS)) assert.ok(Array.isArray(spot.lights));
});
