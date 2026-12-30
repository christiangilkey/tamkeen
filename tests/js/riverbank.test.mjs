// What one comes out of after the Mumbler stands in a bank of earth on dry land, and its water runs to the river (Chris, 2026-12-30:
// "half in the water, and it also just doesn't match the world around it at all"). bossplaces.js road `bank`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ROOMS } from "../../web/js/game/bossplaces.js";
import { rng } from "../../web/js/game/genome.js";

const T = 16;
test("on every map: earth behind and beside the drain, no river under it, open ground before it, a brook from it to the river, nothing it is wanted for covered", () => {
  for (const on of [false, true]) for (let seed = 1; seed <= 200; seed++) {
    const r = ROOMS.river_road(80, 24, rng(seed), on), { p } = r, hx = Math.floor(r.hole.x / T), foot = Math.ceil(r.hole.y / T), water = (g) => /water|shallows/.test(g || "");
    for (let x = hx - 3; x <= hx + 3; x++) for (let y = foot - 3; y < foot; y++) assert.equal(p.at(x, y), "dungeon_wall", `${seed}: earth at ${x - hx}, ${y - foot}`);
    for (let x = hx - 1; x <= hx + 2; x++) for (const y of [foot + 1, foot + 2]) { assert.ok(!water(p.at(x, y)) && p.at(x, y) !== "dungeon_wall", `${seed}: open ground`); assert.ok(p.free(x, y)); }
    let x = hx; while (p.at(x, foot) === "river_stones") x--; assert.ok(water(p.at(x, foot)) && x < hx - 4, `${seed}: the brook reaches the river`);
    assert.equal(Math.floor(r.land.x / T), hx); assert.ok(p.at(hx, foot - 6) === "grass" || water(p.at(hx, foot - 6)));
    for (const q of [r.fire, r.shop, ...r.chests, ...r.forks.flat()]) { const g = p.at(Math.floor(q.x / T), Math.floor(q.y / T)); assert.ok(g !== "dungeon_wall" && g !== "river_stones", `${seed}: ${JSON.stringify(q)} ${g}`); }
  }
});
test("on every map the Marid's lamp stands whole on land: heather or path under all of its foot, nothing before its spout, no chest behind it", () => {
  for (const on of [false, true]) for (let seed = 1; seed <= 200; seed++) {
    const r = ROOMS.tarn_road(80, 24, rng(seed), on), { p } = r, hx = Math.floor(r.hole.x / T), y = Math.floor(r.hole.y / T);
    for (let x = hx - 2; x <= hx + 2; x++) for (const d of [-1, 0, 1]) assert.ok(!/water|shallows/.test(p.at(x, y + d)), `${seed}: dry at ${x - hx}, ${d}`);
    for (let x = hx + 1; x <= hx + 5; x++) for (const d of [0, 1]) assert.ok(p.free(x, y + d), `${seed}: open before it`);
    for (const q of [r.fire, r.shop, ...r.chests]) assert.ok(Math.abs(q.x - r.hole.x) > 48 || q.y > r.hole.y, `${seed}: nothing behind it`);
  }
});
