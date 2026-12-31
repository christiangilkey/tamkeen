// The cottage as a burrow (web/js/game/burrow.js, prototype "burrow"): its places, its door, and what a player has placed.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BURROW, BURROW_FIXED, DOOR_ART, doorStep, knockFrame, settle } from "../../web/js/game/burrow.js";
import { INDOOR, ROOM, blockedCells, cellKey, findPath, roomLayout, tapIn, useBurrow } from "../../web/js/game/room.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const width = (id) => ({ dresser: 26, trophy_shelf: 31, tank: 34, "decor/bed": 48 })[id] || 32;
const fixed = () => Object.entries(BURROW_FIXED).map(([id, at]) => ({ id, ...at }));
const box = (d) => { const w = width(d.id); return { x0: d.x - w / 2, x1: d.x + w / 2, y0: d.y - Math.max(6, Math.round(w / 3)), y1: d.y }; };
const meets = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

test("switched off the room is today's, and it can be switched back", () => {
  assert.equal(PROTOTYPES.burrow.released, false);
  const was = structuredClone(ROOM);
  useBurrow(true); assert.deepEqual(ROOM.door, BURROW.door); assert.equal(tapIn(245, 75), "door"); assert.equal(tapIn(280, 60), "wall");
  useBurrow(false); for (const k of Object.keys(was)) assert.deepEqual(ROOM[k], was[k], k); assert.equal(tapIn(280, 60), "door");
});

test("an old furnished cottage: every piece is shown on free floor, clear of the door, and the save is untouched", () => {
  useBurrow(true);
  try {
    const decor = INDOOR.slice(0, 7).map((id) => ({ id: `decor/${id}` }));
    const spots = { "decor/bed": { x: 34, y: 94 }, "decor/bookshelf": { x: 290, y: 95 }, "decor/radio": { x: 280, y: 96 }, "decor/nest": { x: 280, y: 100 }, "decor/toy_ball": { x: 160, y: 138 } };
    const items = [...roomLayout(decor, spots), { id: "dresser", x: 242, y: 92 }, { id: "tank", x: 118, y: 101 }, { id: "trophy_shelf", ...BURROW_FIXED.trophy_shelf }];
    const before = JSON.stringify([items, spots]), out = settle(items, width);
    assert.equal(JSON.stringify([items, spots]), before);
    assert.deepEqual(out.map((d) => d.id), items.map((d) => d.id), "none lost, same order");
    out.forEach((a, i) => {
      assert.ok(box(a).x0 >= 0 && box(a).x1 <= 320 && a.y >= 100 && a.y <= 138, a.id);
      assert.ok(!meets(box(a), { x0: 224, x1: 268, y0: 98, y1: 116 }), `${a.id} before the door`);
      out.slice(i + 1).forEach((b) => assert.ok(!meets(box(a), box(b)), `${a.id} and ${b.id}`));
    });
    assert.deepEqual(settle(items, width), out, "the same every time");
    const blocked = blockedCells(out, width);
    assert.ok(!blocked.has(cellKey(ROOM.doorSpot)));
    for (const d of out) { const end = findPath(ROOM.doorSpot, { x: d.x, y: Math.min(138, d.y + 10) }, blocked).at(-1); assert.ok(Math.hypot(end.x - d.x, end.y - d.y) < 34, `${d.id} can be reached`); }
  } finally { useBurrow(false); }
});

test("its own pieces and the usual spots don't stand in each other", () => {
  const out = settle([...fixed(), ...BURROW.slots.map((s, i) => ({ id: i ? `decor/${i}` : "decor/bed", ...s }))], width);
  for (const d of fixed()) assert.deepEqual(out.find((o) => o.id === d.id), d);
  BURROW.slots.forEach((s, i) => assert.deepEqual([out[i + 3].x, out[i + 3].y], [s.x, s.y], `spot ${i}`));
});

test("the door opens and shuts frame by frame, and only shakes while someone knocks", () => {
  const seen = []; let at = 0;
  for (let i = 0; i < 30; i++) { at = doorStep(at, true, 0.016); seen.push(Math.round(at)); }
  assert.deepEqual([...new Set(seen)], [0, 1, 2, 3, 4, 5]);
  for (let i = 0; i < 30; i++) at = doorStep(at, false, 0.016);
  assert.equal(at, 0); assert.equal(doorStep(0, true, 0.016, true), DOOR_ART.open); assert.equal(doorStep(3, true, 0), 3);
  assert.equal(knockFrame(0, 3600), 0); assert.equal(knockFrame(3000, 3600), 7); assert.equal(knockFrame(3610, 3600), 0);
});

test("every picture it asks for is there, with the size the code cuts it by", () => {
  const size = (f) => { const b = readFileSync(new URL(`../../web/game-art/burrow/${f}.png`, import.meta.url)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
  assert.deepEqual(size("shell"), [320, 144]); assert.deepEqual(size("door_open"), [64 * (DOOR_ART.open + 1), 64]); assert.deepEqual(size("door_knock"), [64 * DOOR_ART.knock, 64]);
});
