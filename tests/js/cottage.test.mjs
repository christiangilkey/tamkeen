// Decorating the cottage (prototype "cottage_decor", web/js/game/cottage.js; drawn and edited by cottage-ui.js): what
// can be bought at Dory's, the glyph chapters' gifts, where a piece may stand (not before the fire, not in the doorway,
// not shutting off the room), the limits, old saves, and the sync (the layout lives in state.home, the later one wins).
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { CHAPTER_GIFTS, FIXED, LIMITS, PIECES, STYLES, buy, canPlace, copies, cottageOf, countsOf, fixedAt, footprint, freeSpotFor,
  hasStyle, inTray, place, placeFixed, putAway, roomOpen, setStyle, snap } from "../../web/js/game/cottage.js";
import { normalize } from "../../web/js/game/rules.js";
import { combine } from "../../web/js/game/merge.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const fresh = () => normalize({});

test("a prototype, not yet released", () => {
  assert.ok(PROTOTYPES.cottage_decor);
  assert.equal(PROTOTYPES.cottage_decor.released, true);
});

test("an old save is today's room: honey boards, whitewash, gingham, nothing placed", () => {
  const s = fresh();
  delete s.home;
  const c = cottageOf(s);
  assert.deepEqual([c.floor, c.wall, c.window, c.pieces.length], ["honey", "whitewash", "gingham", 0]);
  const t = fresh();
  t.home = { at: 5, spots: { "decor/bed": { x: 40, y: 100 } } };
  cottageOf(t);
  assert.deepEqual(t.home.spots, { "decor/bed": { x: 40, y: 100 } }, "the old layout is kept");
});

test("buying at Dory's costs coins, and a second chair is its own copy", () => {
  const s = fresh();
  s.coins = 100;
  assert.equal(buy(s, "chair_heart"), "");
  assert.equal(buy(s, "chair_heart"), "");
  assert.deepEqual(copies(s, "chair_heart"), ["cottage/chair_heart", "cottage/chair_heart#2"]);
  assert.equal(s.coins, 40);
  assert.match(buy(s, "bed_quilt"), /more coins/);
  assert.equal(buy(s, "chandelier"), "That isn't for sale.", "a chapter's gift is never sold");
  s.coins = 1000;
  for (let i = 0; i < 4; i++) buy(s, "chair_heart");
  assert.equal(copies(s, "chair_heart").length, 4, "no more than fit");
});

test("the glyph chapters give the chandelier, the bookshelf and the velvet curtains", () => {
  const s = fresh();
  assert.equal(copies(s, "chandelier").length, 0);
  s.glyphReached = 6; // every chapter reached
  for (const id of Object.values(CHAPTER_GIFTS)) assert.equal(copies(s, id).length, 1, id);
  assert.ok(hasStyle(s, "window", "curtains_velvet"));
  assert.equal(s.owned.some((u) => u.startsWith("cottage/")), false, "nothing stored: the chapter is");
});

test("a floor or wall can be chosen once bought; today's always", () => {
  const s = fresh();
  assert.equal(setStyle(s, "floor", "floor_oak"), "You don't have that yet.");
  s.coins = 500;
  assert.equal(buy(s, "floor_oak"), "");
  assert.equal(setStyle(s, "floor", "floor_oak", 7000), "");
  assert.equal(cottageOf(s).floor, "floor_oak");
  assert.equal(s.home.at, 7);
  assert.equal(setStyle(s, "floor", "honey"), "");
});

test("where a piece may stand", () => {
  assert.equal(canPlace("cottage/chair_heart", 40, 96), "fire", "not in front of the fire");
  assert.equal(canPlace("cottage/chair_heart", 280, 100), "door", "not in the doorway");
  assert.equal(canPlace("cottage/chair_heart", 160, 126), "");
  assert.equal(canPlace("cottage/chair_heart", 160, 126, [{ id: "cottage/bed_quilt", x: 160, y: 126 }]), "overlap");
  assert.equal(canPlace("cottage/rug_runner", 160, 126, [{ id: "cottage/table_farm", x: 160, y: 126 }]), "", "a rug goes under things");
  assert.equal(canPlace("cottage/chandelier", 160, 35), "");
  assert.equal(canPlace("cottage/chandelier", 170, 35, [{ id: "cottage/chandelier#2", x: 160, y: 35 }]), "overlap");
  assert.equal(canPlace("cottage/chair_heart", 160, 126, [], { floor: LIMITS.floor }), "full");
});

test("no piece may shut the creature off from the door", () => {
  assert.equal(roomOpen([]), true);
  const wall = { x0: 240, x1: 252, y0: 80, y1: 142 }; // a wall of pieces from the back to the front, beside the door
  assert.equal(roomOpen([wall]), false);
});

test("snapping to the floor's spots; a hanging light keeps to the beam", () => {
  const p = snap("chair_heart", 161, 127);
  assert.equal(p.x % 8, 0);
  assert.equal((p.y - 94) % 8, 0);
  assert.deepEqual(snap("chandelier", 100, 120), { x: 100, y: 35 });
});

test("placing, moving and putting away; the tray holds what is not out", () => {
  const s = fresh();
  s.coins = 500;
  buy(s, "fern_pot"); buy(s, "fern_pot");
  assert.equal(inTray(s).length, 2);
  assert.equal(place(s, "cottage/fern_pot", 120, 118, 1, 9000), "");
  assert.equal(place(s, "cottage/fern_pot", 136, 118, 0, 9500), "", "moving keeps one of it");
  assert.equal(cottageOf(s).pieces.length, 1);
  assert.equal(inTray(s).length, 1);
  assert.equal(countsOf(s, 3).floor, 4, "the old decorations indoors count too");
  putAway(s, "cottage/fern_pot", 10000);
  assert.equal(cottageOf(s).pieces.length, 0);
  assert.equal(place(s, "cottage/bed_quilt", 120, 118), "You don't have that yet.");
  const spot = freeSpotFor("cottage/fern_pot#2", 160, 126, [{ id: "cottage/bed_quilt", x: 160, y: 126 }], {});
  assert.ok(spot && !canPlace("cottage/fern_pot#2", spot.x, spot.y, [{ id: "cottage/bed_quilt", x: 160, y: 126 }]));
});

test("the trophy cabinet, the dresser and the aquarium can be moved, by the same rules, but never put away", () => {
  const all = Object.entries(FIXED).map(([id, f]) => ({ id, x: f.x, y: f.y }));
  for (const o of all) assert.equal(canPlace(`fixed/${o.id}`, o.x, o.y, all.filter((p) => p.id !== o.id)), "", `${o.id} where it always stood`);
  assert.equal(canPlace("fixed/dresser", 280, 100), "door");
  assert.equal(canPlace("fixed/tank", 40, 96), "fire");
  assert.equal(canPlace("fixed/dresser", 184, 93, [{ id: "tank", x: 184, y: 93 }]), "overlap");
  assert.equal(canPlace("fixed/tank", 160, 126, [], { floor: LIMITS.floor }), "", "not counted with the pieces");
  assert.deepEqual(snap("fixed/trophy_shelf", FIXED.trophy_shelf.x, FIXED.trophy_shelf.y), { x: FIXED.trophy_shelf.x, y: FIXED.trophy_shelf.y });
  const s = fresh();
  assert.deepEqual(fixedAt(s, "dresser"), { x: 242, y: 92 }, "an old save: where it always stood");
  assert.equal(placeFixed(s, "dresser", 160, 124, 5000), "");
  assert.deepEqual(fixedAt(s, "dresser"), { x: 160, y: 124 });
  assert.equal(s.home.at, 5);
  assert.equal(placeFixed(s, "bed", 1, 1), "That can't be moved.");
  assert.equal(inTray(s).some((u) => /dresser|tank|trophy/.test(u)), false, "never in the tray");
  s.home.cottage.fixed = { dresser: { x: "x" }, spaceship: { x: 1, y: 1 } };
  assert.deepEqual(cottageOf(s).fixed, {}, "nonsense is dropped");
});

test("pieces that aren't owned, or unknown, are dropped when the game loads", () => {
  const s = fresh();
  s.home = { at: 1, spots: {}, cottage: { floor: "floor_flag", wall: "nonsense", pieces: [{ u: "cottage/bed_quilt", x: 50, y: 120 }, { u: "cottage/spaceship", x: 1, y: 1 }] } };
  const c = cottageOf(s);
  assert.equal(c.floor, "honey", "not bought: today's");
  assert.equal(c.wall, "whitewash");
  assert.equal(c.pieces.length, 0);
});

test("sync: what is owned is joined, and the arrangement changed later wins whole", () => {
  const a = fresh(), b = fresh();
  a.coins = b.coins = 500;
  buy(a, "chair_heart"); buy(b, "bed_quilt");
  place(a, "cottage/chair_heart", 120, 118, 0, 100000);
  place(b, "cottage/bed_quilt", 200, 130, 0, 200000);
  a.xp = 90; b.xp = 30;
  const m = combine(a, b);
  assert.ok(m.owned.includes("cottage/chair_heart") && m.owned.includes("cottage/bed_quilt"));
  assert.deepEqual(m.home.cottage.pieces.map((p) => p.u), ["cottage/bed_quilt"], "the later arrangement, even from the copy with less XP");
});

test("Dory's stall only with the prototype, kept by the boatbuilder", () => {
  const src = readFileSync(new URL("../../web/js/game/market.js", import.meta.url), "utf8"); // (market.js needs a page)
  assert.match(src, /id: "carpenter", job: "boatbuilder".*cottage: true/);
  assert.match(src, /!s\.cottage \|\| \(feature\("cottage_decor"\) && !DECORATE_HIDDEN\)/);
});

test("every piece's and style's picture is there, the size the rules say", () => {
  const size = (f) => { const b = readFileSync(new URL(`../../web/game-art/cottage/${f}`, import.meta.url)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
  for (const p of PIECES) assert.deepEqual(size(`${p.id}.png`), [p.w, p.h], p.id);
  for (const part of Object.keys(STYLES)) for (const s of STYLES[part]) if (s.file) assert.ok(existsSync(new URL(`../../web/game-art/cottage/${s.file}`, import.meta.url)), s.file);
  for (const f of ["room_shell", "room_wall", "room_floor"]) assert.deepEqual(size(`${f}.png`), [320, 144], f);
  assert.equal(footprint("rug_runner", 100, 120).y1, 120);
});

test("Decorating is put away for now: no button, no stall, no cottage prizes, but what is placed stays (the owner, 2026-12-28)", async () => {
  const { DECORATE_HIDDEN } = await import("../../web/js/game/cottage.js");
  const read = (f) => readFileSync(new URL(`../../web/js/game/${f}`, import.meta.url), "utf8");
  assert.equal(DECORATE_HIDDEN, true);
  assert.match(read("cottage-ui.js"), /const show = !DECORATE_HIDDEN && decorOn\(\)/);
  assert.match(read("market.js"), /feature\("cottage_decor"\) && !DECORATE_HIDDEN/);
  assert.match(read("stamps-ui.js"), /cottageOn = \(\) => feature\("cottage_decor"\) && !DECORATE_HIDDEN/);
  assert.match(read("cottage-ui.js"), /export const decorOn = \(\) => feature\("cottage_decor"\) && feature\("habitat_room"\);/); // (the room still shows what is placed)
});
