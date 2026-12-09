// The steam boat (prototype "boat": game/boat.js, game/boat-ui.js, yard.js BOAT_YARD, fishing-ui.js). The owner,
// 2026-11-27: "the pier should be a dock for a small animated steam fishing boat, the creature will use that to take it
// to the other fishing spots"; 2026-11-28: the wooden redraw, the creature at the village's size on it, sailing away.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { PONDS } from "../../web/js/game/fishdata.js";
import { BOAT_DECK, BOAT_H, BOAT_LINE, BOAT_W, HOME_POND, TRIP_IN, TRIP_OUT, boatBob, boatFrame, boatPond, byBoat, tripAt, tripKind } from "../../web/js/game/boat.js";
import { BOAT_COLS, BOAT_YARD, WORLD_COLS, YARD_WALK, boatAt, cameraFor, stationAt, worldW, yardBlocked, yardMap, yardWalk } from "../../web/js/game/yard.js";
import { cellKey } from "../../web/js/game/room.js";

const root = (f) => new URL(`../../${f}`, import.meta.url);
const read = (f) => readFileSync(root(f), "utf8");
const FISH_UI = read("web/js/game/fishing-ui.js");
const HAB = read("web/js/game/habitat.js");

test("released for everyone in v0.79.2; its art four frames of 96 x 76 drawn by hand", () => {
  assert.equal(PROTOTYPES.boat.released, true);
  const png = readFileSync(root("web/game-art/village/boat.png"));
  assert.equal(png.readUInt32BE(16), BOAT_W * 4, "four frames side by side");
  assert.equal(png.readUInt32BE(20), BOAT_H);
  assert.ok(BOAT_LINE < BOAT_H && BOAT_DECK.y < BOAT_LINE && BOAT_DECK.x < BOAT_W);
});

test("the village without the boat is just as it was: 56 columns, the pier ending at column 54", () => {
  const m = yardMap(false);
  assert.equal(m.cols, WORLD_COLS);
  assert.equal(m.width, WORLD_COLS * 16);
  assert.equal(m.tiles.length, WORLD_COLS * 9);
  assert.equal(m.tiles[5 * WORLD_COLS + 55], "deep_water");
  assert.equal(cameraFor(5000), WORLD_COLS * 16 - 320);
  assert.equal(yardWalk(false), YARD_WALK);
});

test("with the boat: the pier one plank longer, four columns of deep water east, the camera and the walk reach them", () => {
  const m = yardMap(false, true);
  const cols = WORLD_COLS + BOAT_COLS;
  assert.equal(m.cols, cols);
  assert.equal(m.width, cols * 16);
  assert.equal(m.tiles.length, cols * 9);
  assert.equal(m.tiles[5 * cols + 55], "bridge");
  assert.equal(m.tiles[6 * cols + 55], "bridge");
  for (let y = 0; y < 9; y++) for (let x = WORLD_COLS; x < cols; x++) assert.equal(m.tiles[y * cols + x], "deep_water");
  // every other tile as it was
  const plain = yardMap(false);
  for (let y = 0; y < 9; y++) for (let x = 0; x < WORLD_COLS; x++) {
    if (x === 55 && (y === 5 || y === 6)) continue;
    assert.equal(m.tiles[y * cols + x], plain.tiles[y * WORLD_COLS + x], `${x},${y}`);
  }
  assert.equal(cameraFor(5000, true), worldW(true) - 320);
  assert.equal(yardWalk(true).x1, worldW(true) - 8);
  // with the trophy deck too
  const both = yardMap(true, true);
  assert.equal(both.tiles[4 * cols + 47], "bridge");
  assert.equal(both.tiles[5 * cols + 55], "bridge");
});

test("its moorings: the boat on deep water off the pier's end, its boarding spot on the pier and walkable", () => {
  const m = yardMap(false, true);
  const cols = m.cols;
  const tileAt = (x, y) => m.tiles[Math.floor(y / 16) * cols + Math.floor(x / 16)];
  assert.equal(tileAt(BOAT_YARD.x + BOAT_W / 2, BOAT_YARD.water - 4), "deep_water", "its hull is afloat");
  assert.ok(BOAT_YARD.x + BOAT_W <= worldW(true), "it fits on the field");
  assert.equal(tileAt(BOAT_YARD.front.x, BOAT_YARD.front.y), "bridge", "you board it from the pier");
  const walk = yardWalk(true);
  const blocked = yardBlocked((p) => cellKey(p, walk), new Set(), false, true);
  assert.ok(!blocked.has(cellKey(BOAT_YARD.front, walk)), "the boarding spot can be walked to");
  assert.ok(blocked.has(cellKey({ x: 930, y: 130 }, walk)), "the water under the boat can't");
  // a tap on it finds it, and never the chair's station; a tap on the chair still finds the pier
  assert.ok(boatAt(890, 125));
  assert.equal(stationAt(890, 125), null);
  assert.ok(!boatAt(840, 80));
  assert.equal(stationAt(840, 80).id, "pier");
});

test("Lantern bay is fished from the pier; every other pond is reached by boat", () => {
  assert.equal(HOME_POND, PONDS[0].id);
  assert.equal(byBoat(HOME_POND), false);
  for (const p of PONDS.slice(1)) assert.equal(byBoat(p.id), true, p.id);
  assert.equal(tripKind("tide", "grove"), "arrive");
  assert.equal(tripKind("grove", "tide"), "leave");
  assert.equal(tripKind("grove", "ember"), "steam");
  assert.equal(tripKind("tide", "tide"), "");
});

test("aboard from the village: the pond last fished by boat while open, else the first one open by boat", () => {
  const open = new Set(["tide", "grove"]);
  const isOpen = (id) => open.has(id);
  assert.equal(boatPond("tide", isOpen, PONDS), "grove");
  assert.equal(boatPond("grove", isOpen, PONDS), "grove");
  assert.equal(boatPond("ember", isOpen, PONDS), "grove", "a closed one is skipped");
  open.add("spark");
  assert.equal(boatPond("spark", isOpen, PONDS), "spark");
  assert.equal(boatPond(null, () => false, PONDS), null);
});

test("a trip: off to the right past the edge, then in from beyond the left edge to where it rests", () => {
  const W = 320, rest = 8;
  const out = { phase: "out", t0: 0 };
  assert.equal(tripAt(out, 0, rest, W).x, rest);
  assert.equal(tripAt(out, 0, rest, W).done, false);
  assert.ok(tripAt(out, TRIP_OUT, rest, W).x > W, "out of sight");
  assert.equal(tripAt(out, TRIP_OUT, rest, W).done, true);
  const into = { phase: "in", t0: 1000 };
  assert.ok(tripAt(into, 1000, rest, W).x + BOAT_W < 0, "starts out of sight");
  assert.equal(tripAt(into, 1000 + TRIP_IN, rest, W).x, rest);
  assert.equal(tripAt(into, 1000 + TRIP_IN, rest, W).done, true);
  let last = -Infinity; // (it only ever moves on)
  for (let t = 1000; t <= 1000 + TRIP_IN; t += 50) { const x = tripAt(into, t, rest, W).x; assert.ok(x >= last); last = x; }
  // frames: four, quicker under way; the bob one pixel
  const seen = new Set();
  for (let t = 0; t < 2000; t += 30) { seen.add(boatFrame(t)); assert.ok([0, 1].includes(boatBob(t))); }
  assert.deepEqual([...seen].sort(), [0, 1, 2, 3]);
  assert.ok(boatFrame(240, true) !== boatFrame(0, true));
});

test("the fishing screen: only with the prototype does it change, and then the creature is two thirds and crisp", () => {
  assert.match(FISH_UI, /const boat = boatOn\(\);/);
  assert.match(FISH_UI, /const S = boat \? 3 : 1;/, "the canvas: 3 pixels a scene pixel with the boat, as before without");
  assert.match(FISH_UI, /const K = boat \? 2 \/ 3 : 1;/, "the village's size");
  assert.match(FISH_UI, /<canvas width="\$\{W \* S\}" height="\$\{H \* S\}"/);
  assert.match(FISH_UI, /ctx\.setTransform\(S, 0, 0, S, 0, 0\);/);
  assert.match(FISH_UI, /if \(boat\) ctx\.scale\(K, K\);\n\s+drawLiving\(/, "the creature drawn at its size");
  assert.match(FISH_UI, /const kind = boat \? tripKind\(pondId, id\) : "";\n\s+if \(!kind\) \{ arrivePond\(id\); return; \}/, "no boat: changing pond as before");
  // a trip never loses a card's catch beside the pond: it waits for the boat to come in
  assert.match(FISH_UI, /async function reviewCatch\(luck, topTier = Infinity, last = false\) \{\n\s+if \(trip && tripDone\) await tripDone\.p;/);
  assert.match(FISH_UI, /if \(busy \|\| closed \|\| trip \|\| sc\.mode !== "idle" \|\| !info\.shadows\.length\) return;/, "no casting under way");
});

test("the village: the boat drawn, lit and tapped only with the prototype; the chair is Lantern bay's", () => {
  assert.match(HAB, /yardMap\(trophyOn\(\), boatOn\(\)(, trailOn\(\)(, coveOn\(\))?)?\)/); // (and the path north, prototype "glyph_cave"; south, "lantern_cove")
  assert.match(HAB, /if \(boatOn\(\)\) boatScene\(out, \{ ctx, img: yimg, now \}\);/);
  assert.match(HAB, /if \(inYard\(\) && boatOn\(\)\) for \(const \[x, y, r, a\] of boatGlows\(/);
  assert.match(HAB, /else if \(inYard\(\) && boatOn\(\) && boatAt\(x, y\)\)/);
  assert.match(HAB, /openPond\(\{ \.\.\.\(boatOn\(\) \? \{ pond: HOME_POND \} : \{\}\)/);
  assert.match(HAB, /cameraFor\(pet\.x, boatOn\(\)\)/);
});

test("Lantern bay: with the boat the starting pond is renamed, redrawn by hand and its two fish named plainly", async () => {
  const { FISH, LANTERN_BAY, pondById } = await import("../../web/js/game/fishdata.js");
  const { applyLanternBay } = await import("../../web/js/game/boat.js");
  const { HABITAT } = await import("../../web/js/game/data.js");
  const fish = (id) => FISH.find((f) => f.id === id);
  const keep = { pond: { ...pondById("tide") }, clown: { ...fish("clownfish") }, horse: { ...fish("seahorse") } };
  // Released (v0.79.2): loading boat.js has already put Lantern bay in place; off, it changes nothing.
  assert.equal(pondById("tide").name, "Lantern bay");
  assert.equal(applyLanternBay(false), false);
  assert.equal(fish("clownfish").name, "Clownfish");
  try {
    assert.equal(applyLanternBay(true), true);
    const p = pondById("tide");
    assert.equal(p.name, "Lantern bay");
    assert.equal(p.scene, "harbour");
    assert.deepEqual(p.water, LANTERN_BAY.pond.water);
    assert.equal(p.open, keep.pond.open, "it opens just as before");
    assert.equal(fish("clownfish").name, "Clownfish");
    assert.equal(fish("seahorse").name, "Seahorse");
    assert.deepEqual([fish("clownfish").pond, fish("clownfish").cm], [keep.clown.pond, keep.clown.cm], "the fish themselves are unchanged");
  } finally {
    Object.assign(pondById("tide"), keep.pond);
    Object.assign(fish("clownfish"), keep.clown);
    Object.assign(fish("seahorse"), keep.horse);
  }
  // Fishing loads boat.js, so the swap is in place wherever a pond or fish is named.
  assert.match(read("web/js/game/fishing.js"), /^import "\.\/boat\.js";/m);
  // Its backdrop: the habitat's four layers at the habitat's size; far, mid and ground drawn in Aseprite from plans.
  for (const layer of HABITAT.layers) {
    const png = readFileSync(root(`web/game-art/habitat/harbour/${layer}.png`));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], HABITAT.size, layer);
  }
  for (const layer of ["far", "mid", "ground"]) {
    assert.ok(readFileSync(root(`game/art-src/habitat/harbour/${layer}.aseprite`)).length > 100, layer);
    assert.ok(read(`game/art-src/habitat/harbour/plans/${layer}.txt`).length > 1000, layer);
  }
  assert.match(read("web/js/game/data.js"), /add\(`habitat\/harbour\/\$\{layer\}\.png`/);
});
