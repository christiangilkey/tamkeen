// The bosses' own rooms on the soft ground (softrooms.js): only the look; every colour on the palette.
import { ON } from "./fixtures/before-new-year.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { lampOver, lampRoom, marshOver, marshRoom, roomAt } from "../../web/js/game/softrooms.js";

const pal = new Set(fs.readFileSync(new URL("../../game/palette-resurrect64.gpl", import.meta.url), "utf8").split(/\r?\n/).map((l) => l.match(/^\s*(\d+)\s+(\d+)\s+(\d+)/)).filter(Boolean).map((m) => (+m[1] << 16) | (+m[2] << 8) | +m[3]));
const flat = (c) => ({ width: 4, height: 4, data: Uint8ClampedArray.from({ length: 64 }, (_, i) => [c >> 16, (c >> 8) & 255, c & 255, 255][i % 4]) });
test("inside the lamp every pixel is brass from the palette, floor and wall, wherever a piece is cut", () => {
  const cols = 20, y0 = 3, rows = 14, low = new Uint8Array(cols * 20); for (let y = y0; y < y0 + rows; y++) for (let x = 0; x < cols; x++) low[y * cols + x] = Math.hypot((x - 9.5) / 7, (y - y0 - 6.5) / 5) < 1 ? 1 : 2;
  const plan = { cols, ids: [null, "lamp_floor", "lamp_wall"], low }, room = { id: "lamp_heart", y0, y1: y0 + rows }, L = lampRoom(plan, room), at = (cx, cy, w, h) => { const out = new Map(); lampOver(L, cx, cy, w, h, { floorTex: flat(0x855341), bandTex: flat(0x4c3e24), mine: () => true, put: (x, y, c) => out.set(`${x},${y}`, c) }); return out; };
  const whole = at(64, 64, 96, 64), half = at(112, 64, 48, 64); assert.equal(whole.size, 96 * 64);
  for (const c of whole.values()) assert.ok(pal.has(c), String(c)); // (a room without its own top row was black)
  for (const [k, c] of half) assert.equal(whole.get(k), c, k); assert.ok([...whole.values()].includes(0x855341));
});
test("the marsh changes only its own moss, on the palette; its reeds stand beside the water", () => {
  const cols = 50, room = { id: "marsh_twice", y0: 0, y1: 30 }, low = new Uint8Array(cols * 40).fill(1), M = marshRoom({ cols, seed: 7, low, ids: [null, "marsh_moss"] }, room);
  assert.equal(marshOver(M, 400, 200, 0x123456), 0x123456);
  for (let y = 0; y < 480; y += 5) for (let x = 0; x < 800; x += 7) assert.ok(pal.has(marshOver(M, x, y, 0x165a4c)));
});
test("a row belongs to the nearest room, and to none far from all", () => {
  const map = { rooms: [{ id: "lamp_heart", y0: 40, y1: 60 }, { id: "marsh_road", y0: 90, y1: 110 }] };
  assert.equal(roomAt(map, 50).id, "lamp_heart"); assert.equal(roomAt(map, 88).id, "marsh_road"); assert.equal(roomAt(map, 5), null); assert.equal(roomAt({}, 5), null);
  assert.equal(ON.adv_ground_calm, true);
});
