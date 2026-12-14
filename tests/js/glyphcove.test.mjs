// Lantern Cove (prototype "lantern_cove": game/glyphcove.js, game/glyphcove-ui.js): the Muffles' seaside village down
// the path south, and its lighthouse, lit at the glyph's chapter 2 (The Lantern Tower, 1,000 known words). The owner,
// 2026-11-29: "the boat house should be closer to the actual beach and the boat"; "it should just be sand that goes
// into the water" (no grass rim between the beach and the sea).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { CHAPTERS } from "../../web/js/game/glyph.js";
import { COVE_COLS, COVE_PIECES, COVE_WALK, COVE_IN, LIGHTHOUSE, SOUTH_PATH, SOUTH_BOTTOM, coveBlocked, coveMap, onSouthPath, tapCove } from "../../web/js/game/glyphcove.js";
import { yardMap } from "../../web/js/game/yard.js";
import { MOMENT_MS } from "../../web/js/game/glyphrewards.js";

const root = (f) => new URL(`../../${f}`, import.meta.url);
const read = (f) => readFileSync(root(f), "utf8");
const HAB = read("web/js/game/habitat.js");
const DATA = read("web/js/game/data.js");
const TILE = 16;
const at = (m, x, y) => m.tiles[y * m.cols + x];
const tileOf = (m, px, py) => at(m, Math.floor(px / TILE), Math.floor(py / TILE));

test("a prototype row (released by the owner's flip), and the lighthouse chapter 'soon' until it is on", () => {
  assert.equal(typeof PROTOTYPES.lantern_cove.released, "boolean");
  assert.match(HAB, /const coveOn = \(\) => trailOn\(\) && rewardsOn\(\) && feature\("lantern_cove"\);/);
  assert.match(HAB, /if \(view === "cove" && !coveOn\(\)\) view = "yard";/, "never left in the cove when it is off");
  const ch = CHAPTERS.find((c) => c.id === "lighthouse");
  assert.equal(ch.at, 2000); // (at 1,000 until 2026-12-13: swapped with the North Road)
  assert.equal(typeof Object.getOwnPropertyDescriptor(ch, "soon").get, "function", "read each time, so prototype mode switches it");
  assert.ok(MOMENT_MS.lighthouse > 0);
});

test("the village's path south only with the cove; tapping it walks down", () => {
  const plain = yardMap(true, true, true, false), cove = yardMap(true, true, true, true);
  for (let y = SOUTH_PATH.y0; y <= SOUTH_PATH.y1; y++) {
    assert.equal(at(cove, SOUTH_PATH.x, y), "dirt");
    assert.notEqual(at(plain, SOUTH_PATH.x, y), "dirt", "without the prototype the village is as before");
  }
  assert.ok(onSouthPath(SOUTH_BOTTOM.x, SOUTH_BOTTOM.y));
  assert.ok(!onSouthPath(SOUTH_BOTTOM.x + 60, SOUTH_BOTTOM.y));
  assert.match(HAB, /if \(inYard\(\) && coveOn\(\) && !pressed && onSouthPath\(x, y\)\)/);
});

test("the map: two screens wide, and sand runs straight into the water (no grass between)", () => {
  const m = coveMap();
  assert.equal(m.cols, COVE_COLS);
  assert.equal(m.tiles.length, m.cols * m.rows);
  assert.equal(coveMap(), m, "made once");
  let beside = 0;
  m.tiles.forEach((t, i) => {
    if (t !== "shallows" && t !== "deep_water") return;
    const x = i % m.cols, y = Math.floor(i / m.cols);
    let sand = false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (at(m, x + dx, y + dy) === "sand" && x + dx >= 0 && x + dx < m.cols) sand = true;
    if (!sand) return;
    beside++;
    assert.equal(m.under[i][0], "sand", `water at ${x},${y} beside the beach is drawn on sand, never the grass base`);
  });
  assert.ok(beside > 10, "the beach meets the water");
  let cob = 0;
  m.tiles.forEach((t, i) => {
    const x = i % m.cols, y = Math.floor(i / m.cols);
    const by = (id) => [[0, -1], [1, 0], [0, 1], [-1, 0]].some(([dx, dy]) => x + dx >= 0 && x + dx < m.cols && at(m, x + dx, y + dy) === id);
    if (t === "cobbles" && by("dirt")) { cob++; assert.deepEqual(m.under[i], ["dirt"], `cobbles at ${x},${y} beside the path lie on dirt, no grass line`); }
    if (t === "dirt" && by("sand")) assert.deepEqual(m.under[i], ["sand"], `the path at ${x},${y} runs onto the sand`);
  });
  assert.ok(cob > 3, "the cobbles meet the path");
});

test("the boathouse stands on the beach beside the boat, its slip to the water", () => {
  const m = coveMap();
  const bh = COVE_PIECES.find((p) => p.id === "boathouse"), boat = COVE_PIECES.find((p) => p.id === "boat");
  assert.equal(tileOf(m, bh.x, bh.y), "sand", "its foot on the sand");
  assert.ok(["shallows", "deep_water"].includes(tileOf(m, boat.x, boat.y - 4)), "the boat floats");
  assert.ok(Math.abs(boat.x - bh.x) < 40, "the boat at the boathouse");
  const below = Math.floor(bh.y / TILE) + 1;
  assert.ok(["shallows", "deep_water"].includes(at(m, Math.floor(bh.x / TILE), below)) || ["shallows", "deep_water"].includes(at(m, Math.floor(bh.x / TILE) + 1, below)), "water just below it");
});

test("walking: the way in is open, houses and water are not; taps go up, to the lighthouse, or to the ground", () => {
  const key = (p) => `${Math.round(p.x / 2)},${Math.round(p.y / 2)}`;
  const blocked = coveBlocked(key);
  assert.ok(!blocked.has(key({ x: COVE_IN.x, y: COVE_WALK.y0 + 2 })));
  const m = coveMap();
  const house = COVE_PIECES.find((p) => p.id === "long_house");
  assert.ok(blocked.has(key({ x: house.x - (house.x % 2), y: house.y - 2 - (house.y % 2) })), "a house's foot");
  const wet = m.tiles.findIndex((t, i) => t === "deep_water" && Math.floor(i / m.cols) >= 2);
  assert.ok(blocked.has(key({ x: (wet % m.cols) * TILE + 8, y: Math.floor(wet / m.cols) * TILE + 8 })), "deep water");
  assert.equal(tapCove(COVE_IN.x, 10).kind, "up");
  assert.equal(tapCove(LIGHTHOUSE.x - 20, LIGHTHOUSE.y - 40).kind, "lighthouse");
  assert.equal(tapCove(300, 120).kind, "ground");
});

test("every piece is hand-drawn at its size, with its Aseprite source, and listed for the app", () => {
  const all = [...COVE_PIECES, { id: "lighthouse", w: LIGHTHOUSE.w, frames: 2, h: LIGHTHOUSE.h }];
  for (const p of all) {
    const f = `web/game-art/cove/${p.id}.png`;
    assert.ok(existsSync(root(f)), f);
    const png = readFileSync(root(f));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [p.w * (p.frames || 1) * (p.sway || 1), p.h], `${p.id}: ${(p.frames || 1) * (p.sway || 1)} frame(s) of ${p.w} x ${p.h}`);
    assert.ok(existsSync(root(`game/art-src/cove/${p.id}.aseprite`)), `${p.id}.aseprite`);
    assert.ok(DATA.includes(`["${p.id}", [${p.w * (p.frames || 1) * (p.sway || 1)}, ${p.h}]]`), `data.js lists cove/${p.id}.png at its size`);
  }
});

test("the cove's four Muffles show in the cove (folkHere), the keeper on the rock in front of the lighthouse", async () => {
  const HAB = readFileSync(new URL("../../web/js/game/habitat.js", import.meta.url), "utf8");
  assert.match(HAB, /const folkHere = \(\) => \(inTrail\(\) \|\| inCave\(\) \|\| inOverlook\(\) \? \[\] : folk\.filter\(\(f\) => \(f\.scene \|\| "yard"\) === \(inCove\(\) \? "cove" :/);
  const { FOLK } = await import("../../web/js/game/muffles.js");
  const cove = FOLK.filter((f) => f.scene === "cove" && !f.adventure && !f.life); // (Bix by the village gate only with the gate: covegate.test.mjs; the new folk only with "cove_life": covelife.test.mjs)
  assert.deepEqual(cove.map((f) => f.id).sort(), ["bellringer", "boatbuilder", "gardener", "lampkeeper"]);
  const keeper = cove.find((f) => f.id === "lampkeeper");
  assert.equal(keeper.glyph, "lighthouse");
  const UI = readFileSync(new URL("../../web/js/game/glyphcove-ui.js", import.meta.url), "utf8");
  const sortY = LIGHTHOUSE.y - Number(UI.match(/out\.push\(\{ y: L\.y - (\d+), draw/)[1]);
  assert.ok(keeper.y > sortY, "drawn after (in front of) the lighthouse");
  assert.ok(keeper.x >= LIGHTHOUSE.x - LIGHTHOUSE.w / 2 && keeper.x <= LIGHTHOUSE.x, "on its rock, left of the door");
});

test("the lighthouse group redrawn to game/ART-STYLE.md (the owner, 2026-11-29: \"lighthouse looks good\"): its hand plan, 30+ shades, one outline colour", () => {
  for (const name of ["cove_lighthouse2", "cove_lighthouse2_lit"]) {
    const plan = readFileSync(root(`game/art-src/glyph/plans/${name}.txt`), "utf8");
    assert.match(plan, /^SIZE 72 120$/m, `${name}: the same size, so the beam, the window glow, Ebb and the wisps line up`);
    const colours = plan.split("\n").filter((l) => /^.=#[0-9a-f]{6,8}$/.test(l)).map((l) => l.slice(2));
    assert.ok(colours.length >= 30, `${name}: ${colours.length} shades`);
    assert.ok(colours.includes("#120c18"), `${name}: the one outline colour`);
  }
});

test("the path south leaves the road at the crossroads with the path north (the owner, 2026-11-29: \"I think the path to the new southern section should be here\")", async () => {
  const { NORTH_PATH } = await import("../../web/js/game/glyphcave.js");
  const { LOGS, onCircle } = await import("../../web/js/game/glyphrewards.js");
  assert.equal(SOUTH_PATH.x, NORTH_PATH.x, "straight on across the road from the path north");
  const m = yardMap(false, false, true, true);
  assert.equal(m.tiles[6 * m.cols + SOUTH_PATH.x], "dirt", "it meets the road");
  assert.notEqual(yardMap(false, false, true, true).tiles[7 * m.cols + 33], "dirt", "the old path below the tavern is gone");
  for (let y = SOUTH_PATH.y0 * 16; y < 144; y += 4) for (let x = SOUTH_PATH.x * 16; x < (SOUTH_PATH.x + 1) * 16; x += 2) {
    assert.ok(!(onCircle(x, y) && onSouthPath(x, y)), `${x},${y}: one tap, one meaning`);
  }
  assert.ok(LOGS.every((l) => l.x - 8 >= (SOUTH_PATH.x + 1) * 16), "the Story Circle's logs stay off the path");
});
