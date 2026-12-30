// The outer edge of a boss's drawn room is ragged, never a straight cut, and the join of wall and ground is left alone (bossplace-rim.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { EXITS } from "../../web/js/game/bossplace-exits.js";
import { boxesOf, insideBy, RIM, stays } from "../../web/js/game/bossplace-rim.js";

const HALLS = Object.entries(EXITS).filter(([, e]) => e.art.hall).map(([id, e]) => [id, e.art.hall]);
test("nothing is cut further in than the rim, nothing at the join of wall and ground, nor at the way out", () => {
  assert.ok(HALLS.length >= 6);
  for (const [id, H] of HALLS) {
    const B = boxesOf(H), { wall: w, ground: g } = B;
    for (let x = w[0] + RIM.deep; x < w[2] - RIM.deep; x += 3) for (const y of [-2, -1, ...(g ? [g[1], g[1] + 1] : [])]) assert.ok(stays(B, x, y), `${id}: a hole in the join at ${x}, ${y}`);
    for (let x = -50; x <= 50; x += 5) for (let y = w[1] + (H.above ? RIM.deep : 0); y < 0; y += 9) assert.ok(stays(B, x, y), `${id}: the way out`);
    if (g && !H.ground.over) assert.ok(g[0] <= w[0] && g[2] >= w[2], `${id}: the ground is as wide as the wall`);
  }
});
test("no edge of it is a straight line: along every side the cut wanders by several px", () => {
  for (const [id, H] of HALLS) {
    const B = boxesOf(H), b = B.ground || B.wall, y0 = B.ground ? 40 : b[1] + 40, first = (at) => { for (let d = 0; d < 20; d++) if (at(d)) return d; return 20; }, wide = (a) => Math.max(...a) - Math.min(...a), left = [], right = [], foot = [];
    for (let y = y0; y < b[3] - 40; y += 2) { left.push(first((d) => stays(B, b[0] + d, y))); right.push(first((d) => stays(B, b[2] - 1 - d, y))); }
    if (B.ground) for (let x = b[0] + 40; x < b[2] - 40; x += 2) foot.push(first((d) => stays(B, x, b[3] - 1 - d)));
    for (const side of [left, right, ...(foot.length ? [foot] : [])]) assert.ok(wide(side) >= 5, `${id}: ${side.slice(0, 12)}`);
    assert.ok(insideBy(B, 0, -20) > 100);
  }
});
