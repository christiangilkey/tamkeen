// A drawn round floor with a passage out of it (the Marid's lamp: Chris, 2026-12-30: "the circle should complete, and then there should
// be like a lamp part that goes out of it"). bossplaces.js inRound, bossplace-stair.js mouthHalf.
import { test } from "node:test";
import assert from "node:assert/strict";
import { EXITS } from "../../web/js/game/bossplace-exits.js";
import { inRound, ROOMS } from "../../web/js/game/bossplaces.js";
import { mouthHalf, takenIn } from "../../web/js/game/bossplace-stair.js";

const T = 16, R = { down: 230, rx: 250, ry: 170, neck: { half: 56 } };
const withRoom = (room, f) => { const was = EXITS.lamp.room; EXITS.lamp.room = room; try { return f(); } finally { EXITS.lamp.room = was; } };
test("the floor is the whole oval and the passage to the steps, and nothing else", () => {
  for (let a = 0; a < 6.28; a += 0.1) { assert.ok(inRound(R, Math.cos(a) * 245, 230 + Math.sin(a) * 166)); if (Math.abs(Math.cos(a) * 255) > 60 || Math.sin(a) > 0) assert.ok(!inRound(R, Math.cos(a) * 255, 230 + Math.sin(a) * 175)); }
  for (const dx of [-55, 0, 55]) for (let dy = 2; dy < 230; dy += 8) assert.ok(inRound(R, dx, dy)); assert.ok(!inRound(R, 80, 20)); assert.ok(!inRound(R, 0, -4));
});
test("with a passage the room is one piece from the round to the steps, he stands in its middle, and the whole width of the passage takes one in", () => withRoom(R, () => {
  const r = ROOMS.lamp_heart(80, 38, () => 0.5, { hall: true }), { p, hall } = r, on = (x, y) => p.at(x, y) !== p.fill, seen = new Set(), go = [[Math.floor(r.boss.x / T), Math.floor(r.boss.y / T)]];
  while (go.length) { const [x, y] = go.pop(), k = `${x},${y}`; if (seen.has(k) || !on(x, y)) continue; seen.add(k); go.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
  assert.equal(seen.size, p.adv.filter((g) => g !== p.fill).length); assert.ok(seen.has(`${Math.floor(hall.x / T)},${hall.y / T}`)); assert.ok(Math.abs(r.boss.y - hall.y - R.down) <= T);
  const s = { look: "lamp", x: hall.x, y: hall.y, top: hall.y - 47, n: 7 }; assert.equal(mouthHalf(s), 56);
  for (const off of [-54, 54]) assert.ok(takenIn(s, { x: s.x + off, y: s.y + 10 }, { x: 0, y: -1 }, 1 / 30) * off < 0, "led to the steps");
}));
