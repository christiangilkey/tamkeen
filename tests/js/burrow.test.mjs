// The cottage as a burrow (web/js/game/burrow.js, prototype "burrow"): its places, its door, and what a player has placed.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BURROW, BURROW_ART, BURROW_FIXED, DOOR_ART, FILES, DECOR, FIRE, FLOORS, SIZE, TABLE, caseTrophies, doorStep, knockFrame, mailboxFile, onPiece, settle } from "../../web/js/game/burrow.js";
import { INDOOR, ROOM, blockedCells, cellKey, findPath, roomLayout, tapIn, useBurrow } from "../../web/js/game/room.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const width = (id) => (SIZE[id] ? SIZE[id][0] : 32);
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
    const items = [...roomLayout(decor, spots), { id: "dresser", x: 242, y: 92 }, { id: "tank", x: 184, y: 93 }, { id: "trophy_shelf", ...BURROW_FIXED.trophy_shelf }, TABLE];
    const before = JSON.stringify([items, spots]), out = settle(items, width);
    assert.equal(JSON.stringify([items, spots]), before);
    assert.deepEqual(out.map((d) => d.id), items.map((d) => d.id).filter((id) => id !== "table" || out.some((d) => d.id === id)), "none of the player's lost, same order");
    out.forEach((a, i) => {
      assert.ok(box(a).x0 >= 0 && box(a).x1 <= 320 && a.y >= 100 && a.y <= 141, a.id);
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
  const out = settle([...fixed(), ...Object.entries(BURROW.homes).map(([id, at]) => ({ id, ...at })), ...BURROW.slots.map((s, i) => ({ id: `decor/${i}`, ...s }))], width);
  for (const d of fixed()) assert.deepEqual(out.find((o) => o.id === d.id), d);
  for (const [id, at] of Object.entries(BURROW.homes)) { const d = out.find((o) => o.id === id); assert.deepEqual([d.x, d.y], [at.x, at.y], id); }
  const lone = (s) => settle([...fixed(), { id: "decor/radio", ...s }], () => 24).at(-1); // (each alone with the room's own pieces)
  BURROW.slots.forEach((s, i) => assert.deepEqual([lone(s).x, lone(s).y], [s.x, s.y], `spot ${i}`));
});

test("what a player has out stands apart, and the filling table goes before anything is piled up", () => {
  const ids = ["bed_quilt", "bookshelf_cottage", "chair_heart", "candle_stand"], w = (id) => (DECOR[id] ? DECOR[id].w : width(id)), h = (id) => (DECOR[id] ? DECOR[id].h : SIZE[id] ? SIZE[id][1] : 20);
  const out = settle([...fixed(), TABLE, ...ids.map((id) => ({ id, x: 60, y: 110 }))], w, h), rect = (d) => ({ x0: d.x - w(d.id) / 2, x1: d.x + w(d.id) / 2, y0: d.y + 2 - h(d.id), y1: d.y + 2 }), mine = out.filter((d) => ids.includes(d.id) || d.id === "table");
  mine.forEach((a, i) => mine.slice(i + 1).forEach((b) => assert.ok(!meets(rect(a), rect(b)), `${a.id} and ${b.id}`)));
  assert.ok(settle([...fixed(), TABLE], w, h).some((d) => d.id === "table"));
  for (const id of Object.keys(FLOORS)) assert.match(id, /^floor_(oak|tile|flag)$/);
});

test("the door opens and shuts frame by frame, and only shakes while someone knocks", () => {
  const seen = []; let at = 0;
  for (let i = 0; i < 30; i++) { at = doorStep(at, true, 0.016); seen.push(Math.round(at)); }
  assert.deepEqual([...new Set(seen)], [0, 1, 2, 3, 4, 5]);
  for (let i = 0; i < 30; i++) at = doorStep(at, false, 0.016);
  assert.equal(at, 0); assert.equal(doorStep(0, true, 0.016, true), DOOR_ART.open); assert.equal(doorStep(3, true, 0), 3);
  assert.equal(knockFrame(0, 3600), 0); assert.equal(knockFrame(3000, 3600), 7); assert.equal(knockFrame(3610, 3600), 0);
});

test("nothing covers what is tapped: the door, and most of every piece", () => {
  const all = [...fixed(), ...Object.entries(BURROW.homes).map(([id, at]) => ({ id, ...at }))], rect = (d) => ({ x0: d.x - SIZE[d.id][0] / 2, x1: d.x + SIZE[d.id][0] / 2, y0: d.y + 2 - SIZE[d.id][1], y1: d.y + 2 });
  const over = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
  const door = { x0: 230, x1: 261, y0: 53, y1: 97 }, glass = { x0: 118, x1: 187, y0: 17, y1: 86 }, stove = { x0: 192, x1: 215, y0: 70, y1: 100 };
  for (const d of all) { for (const f of [door, glass, stove]) assert.equal(over(rect(d), f), 0, d.id); for (const e of all) if (e.y > d.y) assert.ok(over(rect(d), rect(e)) < 0.08 * SIZE[d.id][0] * SIZE[d.id][1], `${e.id} over ${d.id}`); }
  assert.ok(onPiece("dresser", BURROW_FIXED.dresser, 21, 80)); assert.ok(!onPiece("dresser", BURROW_FIXED.dresser, 80, 80));
  const got = caseTrophies(Array.from({ length: 11 }, (_, i) => ({ id: i }))); assert.deepEqual(got.map((x) => x.id), [3, 4, 5, 6, 7, 8, 9, 10]); assert.equal(got[0].y, 56);
});

test("every picture it asks for is there, with the size the code cuts it by", () => {
  const size = (f) => { const b = readFileSync(new URL(`../../web/game-art/burrow/${f}.png`, import.meta.url)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
  for (const f of [...Object.values(FILES), ...Object.values(BURROW_ART), ...Object.values(DECOR).map((d) => d.file), ...Object.values(FLOORS), ...[0, 1].flatMap((a) => [0, 1].map((b) => mailboxFile(a, b)))]) assert.ok(size(f.slice(7, -4)), f);
  for (const [f, id] of [["trophy_case", "trophy_shelf"], ["aquarium", "tank"], ["dresser", "dresser"], ["table", "table"], ["bed", "decor/bed"], ["bookshelf", "decor/bookshelf"]]) assert.deepEqual(size(f), SIZE[id], f);
  assert.deepEqual(size("stove_fire"), [FIRE.w * FIRE.n, FIRE.w]);
  assert.deepEqual(size("shell"), [320, 144]); assert.deepEqual(size("door_open"), [64 * (DOOR_ART.open + 1), 64]); assert.deepEqual(size("door_knock"), [64 * DOOR_ART.knock, 64]);
});

test("the window: the sun keeps left of the bar and under the crown, the rain falls a whole tile round, the sky changes smoothly", async () => {
  const V = await import("../../web/js/game/burrowview.js");
  for (let a = 0; a <= 1; a += 0.05) { const [x, y] = V.orbAt(a); assert.ok(x >= 126 && x + 12 <= 152 && y >= 34 && y <= 54, `${a}: ${x},${y}`); }
  for (const kind of ["rain", "snow"]) for (let t = 0; t < 9000; t += 37) for (const v of V.fallAt(t, kind)) assert.ok(Number.isInteger(v) && v >= 0 && v < 48);
  for (let h = 0; h < 24; h += 0.05) { const p = V.skyAt(h), q = V.skyAt(h + 0.05); p.forEach((c, i) => c.forEach((v, n) => assert.ok(Math.abs(v - q[i][n]) < 14, `${h}`))); }
  for (const f of Object.values(V.VIEW_FILES)) readFileSync(new URL(`../../web/game-art/${f}`, import.meta.url));
});
