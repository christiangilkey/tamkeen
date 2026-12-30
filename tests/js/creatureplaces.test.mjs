// The Creatures page, alive (web/js/game/creatureplaces.js, creatures-lively.js; prototype "creatures_lively"):
// each creature is seen through a window onto its own element's land. With the prototype off the page is as it was;
// nothing here is saved, paid or ranked, and a creature is never cut off by its window.
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { THEMES, TILE, WATERY, tileAt } from "../../web/js/game/battlemap.js";
import { GROWN, STAGES, TYPES } from "../../web/js/game/data.js";
import { rng } from "../../web/js/game/genome.js";
import {
  PLACE, PLACE_LIGHT, PLACE_SIZE, REST_S, ROOM, SHOW_S, SIGNS, WADES, WALK_SPEED, eggCrack, eggLean, feetAt, growShare, hatchShare, mix,
  newActor, openAt, openSpots, order, placeMap, showFits, signScore, signSpots, stepActor, strollTarget, windowOf, zoomOf,
} from "../../web/js/game/creatureplaces.js";
import { PROTOTYPES, feature } from "../../web/js/prototype.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const ELEMENTS = Object.keys(TYPES);
// The two windows the page draws at 390 wide: the one at home (2 screen dots a pixel) and the others (1.5).
const HOME = [167, 100], CARD = [109, 107];
// The window on a creature's own page: phones of 390 and 360 (2.5 screen dots a pixel), and a wide screen (3).
const PAGES = [[147, 106], [135, 106], [206, 107]];
const HATCH_AT = STAGES.find((s) => s.id === "hatchling").from;

test("the prototype is hidden, and every element has a land of its own", () => {
  assert.equal(ON.creatures_lively, true);
  assert.equal(feature("creatures_lively"), false);
  assert.deepEqual(Object.keys(PLACE).sort(), [...ELEMENTS].sort());
  assert.equal(new Set(Object.values(PLACE)).size, ELEMENTS.length, "no two elements share a land");
  for (const type of ELEMENTS) {
    assert.ok(THEMES[PLACE[type]], `${type}: ${PLACE[type]} is an arena theme`);
    const map = placeMap(type);
    assert.equal(map.cols, PLACE_SIZE.cols);
    assert.equal(map.rows, PLACE_SIZE.rows);
    assert.equal(placeMap(type), map, "made once");
    assert.ok(openSpots(map).length >= 40, `${type}: room to stand (${openSpots(map).length} spots)`);
  }
  assert.equal(placeMap("no such element"), placeMap("grove"), "an unknown element: the meadow");
});

test("the one at home comes first, the rest keep their order", () => {
  assert.deepEqual(order({ roster: [1, 2, 3, 4], active: 2 }), [2, 0, 1, 3]);
  assert.deepEqual(order({ roster: [1, 2, 3], active: 0 }), [0, 1, 2]);
  assert.deepEqual(order({ roster: [1, 2, 3], active: 9 }), [0, 1, 2]);
  assert.deepEqual(order({ roster: [1, 2, 3] }), [0, 1, 2]);
  assert.deepEqual(order({ roster: [] }), []);
  assert.deepEqual(order(null), []);
});

test("growing and hatching are shares from 0 to 1", () => {
  assert.equal(hatchShare({ growth: 0 }), 0);
  assert.equal(hatchShare({ growth: HATCH_AT / 2 }), 0.5);
  assert.equal(hatchShare({ growth: 5 }), 1);
  assert.equal(growShare({ growth: GROWN }), 1);
  assert.equal(growShare({ growth: GROWN / 4 }), 0.25);
  assert.equal(growShare({}), 0);
  assert.equal(growShare(null), 0);
});

test("a creature's window is its own, the same every time, inside its land, with the creature whole in it", () => {
  for (const type of ELEMENTS) {
    const map = placeMap(type), wade = WADES.has(type);
    for (const [w, h] of [HOME, CARD, ...PAGES]) {
      const seen = new Set();
      for (let seed = 1; seed <= 60; seed++) {
        const win = windowOf(map, seed * 7919, w, h, type, wade);
        assert.deepEqual(windowOf(map, seed * 7919, w, h, type, wade), win, "the same window for the same creature");
        assert.ok(win.x0 >= 0 && win.y0 >= 0 && win.x0 + w <= map.width && win.y0 + h <= map.height, `${type}: inside the land`);
        assert.ok(openAt(map, win.spot.x, win.spot.y, wade), `${type}: it stands on open ground`);
        // whole in view where it starts: the default room each side of its middle, and its head under the top
        assert.ok(win.spot.x - win.x0 >= ROOM.side && win.x0 + w - win.spot.x >= ROOM.side, `${type} ${w}x${h}: not cut off at a side (${win.spot.x - win.x0})`);
        assert.ok(win.spot.y - win.y0 >= feetAt(h) && win.spot.y <= win.y0 + h - 5, `${type} ${w}x${h}: its head and its feet are in view (${win.spot.y - win.y0} of ${h})`);
        seen.add(`${win.x0},${win.y0}`);
      }
      assert.ok(seen.size >= 5, `${type} ${w}x${h}: creatures of one element are in different parts of its land (${seen.size})`);
    }
  }
});

test("each window says its element at a glance: Tide has water in it, Ember lava or coals, Spark crystals", () => {
  const share = (map, type, win) => {
    let own = 0, all = 0;
    for (let ty = Math.floor(win.y0 / TILE); ty * TILE < win.y0 + win.h; ty++) for (let tx = Math.floor(win.x0 / TILE); tx * TILE < win.x0 + win.w; tx++) { all++; if (SIGNS[type].tiles.includes(tileAt(map, tx, ty))) own++; }
    return own / all;
  };
  for (const type of ELEMENTS) {
    assert.ok(SIGNS[type] && SIGNS[type].tiles.length && SIGNS[type].props.length, `${type}: what says it`);
    const map = placeMap(type), wade = WADES.has(type);
    for (const [w, h] of [HOME, CARD, ...PAGES]) {
      const all = openSpots(map, wade), kept = signSpots(map, type, w, h, wade);
      assert.ok(kept.length >= 6 && kept.length <= Math.max(6, Math.ceil(all.length / 5)), `${type}: the best of its spots (${kept.length} of ${all.length})`);
      for (let seed = 1; seed <= 40; seed++) {
        const win = windowOf(map, seed * 104729, w, h, type, wade);
        const score = signScore(map, type, win.x0, win.y0, w, h);
        assert.ok(score >= 0.3, `${type} ${w}x${h} seed ${seed}: something of its own in view (${score.toFixed(2)})`);
        if (["tide", "ember", "spark"].includes(type)) assert.ok(share(map, type, win) >= 0.05, `${type} ${w}x${h} seed ${seed}: its own ground in view (${share(map, type, win).toFixed(2)})`);
      }
    }
  }
  assert.equal(signScore(placeMap("grove"), "nothing", 0, 0, 100, 100), 0);
  assert.deepEqual(Object.keys(PLACE_LIGHT), ["dusk"], "Dusk's land alone is under a night light");
});

test("Tide creatures wade in the shallows; nobody stands in deep water, and an egg stays dry", () => {
  assert.deepEqual([...WADES], ["tide"]);
  const map = placeMap("tide");
  const wet = openSpots(map, true).filter((s) => tileAt(map, Math.floor(s.x / TILE), Math.floor(s.y / TILE)) === "shallows");
  assert.ok(wet.length > 0, "the shore has shallows to stand in");
  assert.ok(openSpots(map, true).length > openSpots(map).length);
  for (const s of openSpots(map, true)) assert.notEqual(tileAt(map, Math.floor(s.x / TILE), Math.floor(s.y / TILE)), "deep_water");
  for (const s of openSpots(map)) assert.ok(!WATERY.has(tileAt(map, Math.floor(s.x / TILE), Math.floor(s.y / TILE))));
  for (let seed = 1; seed <= 40; seed++) { // (an egg: no wading)
    const win = windowOf(map, seed * 31, ...CARD, "tide", false);
    assert.ok(!WATERY.has(tileAt(map, Math.floor(win.spot.x / TILE), Math.floor(win.spot.y / TILE))), "an egg is on dry ground");
  }
});

test("a creature strolls, rests and shows off, and stays whole inside its window the whole time", () => {
  for (const type of ELEMENTS) {
    const map = placeMap(type), wade = WADES.has(type);
    for (const [w, h] of [HOME, CARD, ...PAGES]) {
      for (const seed of [3, 77, 4242]) {
        const win = windowOf(map, seed, w, h, type, wade), a = newActor(win, seed), rand = rng(seed + 5);
        const room = { side: 30, head: 60 }; // (a creature of middling size, as the page measures it from its picture)
        let walked = 0, shows = 0, rests = 0, was = null;
        for (let i = 0; i < 60 * 240; i++) { // (four minutes at 60 frames a second)
          stepActor(a, 1 / 60, map, win, rand, false, { room, wade });
          assert.ok(a.x - win.x0 >= room.side - 1 && win.x0 + w - a.x >= room.side - 1, `${type} ${w}x${h}: never cut off at a side (x ${(a.x - win.x0).toFixed(1)} of ${w})`);
          assert.ok(a.y - win.y0 >= room.head - 1 && a.y <= win.y0 + h, `${type} ${w}x${h}: head and feet in view (y ${(a.y - win.y0).toFixed(1)} of ${h})`);
          if (a.moving) walked++;
          const now = a.show != null ? "show" : a.moving ? "walk" : "rest";
          if (now !== was) { if (now === "show") shows++; if (now === "rest") rests++; was = now; }
          if (!a.moving && a.show == null && !a.to) assert.ok(openAt(map, a.x, a.y, wade), `${type}: it rests on open ground`);
          assert.ok(a.dir === 1 || a.dir === -1);
        }
        assert.ok(rests >= 10, `${type}: it rests between things (${rests})`);
        assert.ok(shows >= 1, `${type}: now and then it shows off (${shows})`);
        if (w === HOME[0]) assert.ok(walked > 60, `${type}: it walks about its big window (${walked} frames)`);
      }
    }
  }
});

test("a show-off lasts as long as it is told, a step is never a jump, and a walk is a stroll", () => {
  const map = placeMap("grove"), win = windowOf(map, 9, ...HOME, "grove");
  const a = newActor(win, 9);
  a.rest = 0;
  stepActor(a, 0.016, map, win, () => 0, false); // (rand 0: under SHOW_SHARE, so it shows off)
  assert.equal(a.show, 0);
  for (let i = 0; i < 20; i++) stepActor(a, 0.05, map, win, () => 0.5, false, { showS: 1 });
  assert.equal(a.show, null, "over after its second");
  assert.ok(a.rest >= REST_S[0] && a.rest <= REST_S[1]);
  assert.ok(SHOW_S > 0.3 && SHOW_S < 1.5);
  const b = newActor(win, 9);
  b.rest = 0;
  b.to = { x: b.x + 40, y: b.y };
  stepActor(b, 5, map, win, () => 0.9, false); // (a stalled frame of five seconds counts as a tenth)
  assert.ok(Math.abs(b.x - win.spot.x - WALK_SPEED * 0.1) < 0.01, "at most a tenth of a second's walk a step");
  assert.equal(b.moving, true);
  assert.equal(b.dir, 1);
  b.to = { x: b.x - 40, y: b.y };
  stepActor(b, 0.016, map, win, () => 0.9, false);
  assert.equal(b.dir, -1, "it faces the way it walks");
});

test("with less movement asked for, nothing moves", () => {
  const map = placeMap("spark"), win = windowOf(map, 5, ...CARD, "spark");
  const a = newActor(win, 5);
  a.rest = 0;
  a.to = { x: a.x + 10, y: a.y };
  const at = [a.x, a.y];
  for (let i = 0; i < 600; i++) stepActor(a, 1 / 60, map, win, Math.random, true);
  assert.deepEqual([a.x, a.y], at);
  assert.equal(a.moving, false);
  assert.equal(a.show, null);
  assert.equal(a.to, null);
});

test("a window too small for the creature: it stays where it is", () => {
  const map = placeMap("grove"), win = windowOf(map, 4, 60, 60, "grove");
  assert.equal(strollTarget(map, win, rng(1), { side: 40, head: 50 }), null);
  const a = newActor(win, 4);
  a.rest = 0;
  for (let i = 0; i < 2000; i++) stepActor(a, 1 / 60, map, win, () => 0.9, false, { room: { side: 40, head: 50 } });
  assert.deepEqual([a.x, a.y], [win.spot.x, win.spot.y]);
});

test("an egg rocks harder and more often the nearer it is to hatching, and shows the habitat's cracks", () => {
  const swing = (share) => { let most = 0, rocking = 0; for (let i = 0; i < 6000; i++) { const v = Math.abs(eggLean(share, i / 100, 12)); most = Math.max(most, v); if (v > 0.001) rocking++; } return { most, rocking }; };
  const young = swing(0.05), mid = swing(0.5), near = swing(0.95);
  assert.ok(young.most > 0.02 && young.most < mid.most && mid.most < near.most, `harder: ${young.most.toFixed(3)} < ${mid.most.toFixed(3)} < ${near.most.toFixed(3)}`);
  assert.ok(young.rocking < mid.rocking && mid.rocking < near.rocking, "more of the time");
  assert.ok(near.most <= 0.26, "never past a gentle tilt");
  assert.ok(young.rocking < 6000 * 0.4, "a new egg is mostly at rest");
  assert.equal(eggLean(0.5, 3.21, 7), eggLean(0.5, 3.21, 7));
  assert.deepEqual([0, 0.2, 0.25, 0.49, 0.5, 0.74, 0.75, 1, 3].map(eggCrack), [0, 0, 1, 1, 2, 2, 3, 3, 3]);
  assert.equal(eggCrack(undefined), 0);
});

test("pixels stay square: each of the art's is a whole number of the device's own dots", () => {
  for (const dpr of [1, 1.25, 1.5, 2, 2.625, 2.75, 3, 3.5]) {
    for (const target of [1.5, 2]) {
      const z = zoomOf(target, dpr);
      assert.ok(Math.abs(z * dpr - Math.round(z * dpr)) < 1e-9, `${target} at ${dpr}: ${z}`);
      assert.ok(z >= 1 / dpr && Math.abs(z - target) <= 0.5 / dpr + 1e-9, `${target} at ${dpr}: near what was asked (${z})`);
    }
  }
  assert.equal(zoomOf(2, 2), 2);
  assert.equal(zoomOf(1.5, 2), 1.5);
  assert.equal(zoomOf(1.5, 3), 4 / 3);
  assert.equal(zoomOf(2, NaN), 2);
  assert.equal(mix(5, 1), mix(5, 1));
  assert.notEqual(mix(5, 1), mix(5, 2));
});

test("with the prototype off the page is as it was: the list asks the switch first, and the old grid is untouched", () => {
  const page = read("web/js/game/creatures.js");
  assert.match(page, /function list\([^)]*\) \{\n(?:\s+\/\/[^\n]*\n)?\s+if \(feature\("creatures_lively"\)\) \{ body\.append\(livelyList\(game, \{ title: titleOf, (?:named: isNamed, )?stage: [^\n]+ return; \}/, "the first thing the list does");
  assert.equal(page.split("livelyList").length - 1, 2, "imported, and used in that one place");
  assert.match(page, /class="cr-grid"/, "the grid of today is still there");
  assert.match(page, /open: \(g\) => \{ creaturesPanel\(body, game, changed, g\.seed\);/, "a tap opens the creature's page, as a tile's does");
});

test("the new page saves nothing, pays nothing, ranks nothing, and takes names from the one place they live", () => {
  const ui = read("web/js/game/creatures-lively.js"), pure = read("web/js/game/creatureplaces.js");
  const imports = (src) => [...src.matchAll(/^import [^\n]* from "([^"]+)";$/gm)].map((m) => m[1]);
  assert.deepEqual(imports(pure).sort(), ["./battlemap.js", "./darkrim.js", "./data.js"], "the places are worked out without the screen");
  for (const banned of ["rules.js", "store", "save", "profile", "shop.js", "beasts.js"]) assert.ok(!imports(ui).some((f) => f.includes(banned)), `no ${banned}`);
  assert.ok(!/beastById|BEASTS/.test(ui), "a creature's name comes from the page (title), never worked out here");
  assert.equal(ui.split(".name").length - 1, 1, "the one look at a name: whether its owner gave it one (so it is never translated)");
  assert.ok(!/\b(coins|gems|xp|rank|stars?|power|level)\b/i.test(ui.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, "")), "no marks that set one creature above another");
  assert.match(ui, /const still = calm\(\);/, "it asks whether less movement is wanted");
  assert.match(ui, /IntersectionObserver/, "only the windows on screen are drawn");
  assert.match(ui, /if \(it\.seen\)/);
  assert.match(ui, /if \(still && !it\.dirty\) return;/, "still: drawn again only when a picture arrives");
  assert.match(ui, /else if \(shown \|\| now - born > 5000\) \{ if \(io\) io\.disconnect\(\); return; \}/, "the drawing stops when the page is closed");
  for (const word of ["In the habitat", "Hatching", "Growth", "Fully grown"]) assert.ok(ui.includes(`t("${word}")`), `${word}: said in the learner's language`);
  assert.ok(!/gull_nest/.test(ui), "an egg's bed is straw (no other creature's nest)");
});

test("it shows off only where the whole of it stays in the window", () => {
  const box = [[-20, 0], [20, 0], [-20, -50], [20, -50]], at = { x: 50, y: 80 };
  const still = { dx: 0, fwd: 0, lift: 0, turn: 0, flip: 1, sx: 1, sy: 1 };
  assert.equal(showFits(box, [still, null], at, 1, 100, 90, 22), true);
  assert.equal(showFits(box, [{ ...still, lift: 40 }], at, 1, 100, 90, 22), false, "its head over the top");
  assert.equal(showFits(box, [{ ...still, dx: 35 }], at, 1, 100, 90, 22), false, "out at the side");
  assert.equal(showFits(box, [{ ...still, dx: 35 }], { x: 60, y: 80 }, -1, 100, 90, 22), true, "facing the other way it has the room");
  assert.equal(showFits(box, [{ ...still, turn: Math.PI }], { x: 50, y: 86 }, 1, 100, 90, 22), false, "on its head it would reach under the bottom");
  assert.equal(showFits(box, [{ ...still, turn: Math.PI }], { x: 50, y: 60 }, 1, 100, 90, 22), true);
});

test("a creature's own page has the same window, bigger, only with the prototype on", () => {
  const page = read("web/js/game/creatures.js"), ui = read("web/js/game/creatures-lively.js"), css = read("web/css/app.css");
  assert.match(page, /if \(feature\("creatures_lively"\)\) \{\n\s+block\.classList\.remove\("tl-card"[^\n]+\n\s+block\.classList\.add\("cr-live"\);\n\s+block\.querySelector\("\.cr-stage"\)\.replaceWith\(livingPlace\(g\)\);/);
  assert.match(page, /if \(!feature\("creatures_lively"\)\) block\.querySelector\("\.cr-stage"\)\.replaceChildren\(livingStage\(g\)\);/, "off: the card as it was");
  assert.match(ui, /export function livingPlace\(g\) \{\n[^\n]+\n\s+const live = stage\(el\);/, "drawn by the list's own drawing, which stops when it leaves the page");
  assert.match(css, /\.cr-live \.tl-panel \{[^}]*background: none;/, "what is under it is on the page's own surface");
});
