// The road the wagon takes after a boss (prototype road_fork; Chris, 2026-12-30: "Climbing into a wagon from an island that's
// landlocked doesn't make any sense"): on every road out it runs on past the wagon to the picture's end, nobody gets past the
// wagon, and one is driven up it. Run: node --test tests/js/wagonroads.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import * as PL from "../../web/js/game/bossplaces.js";
import * as WR from "../../web/js/game/wagonride.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";

const T = 16, AREAS = ["shore", "willow", "wells", "pass", "ember", "storm", "grotto", "mistmere", "dungeon", "fort", "mines", "archive"];
const KINDS = [{ type: "grove" }, { type: "tide" }, { type: "ember" }, { type: "spark" }, { type: "stone" }, { type: "dusk" }];
const make = (area, seed, wagon = true) => AB.newArea({ area, team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask: null, rand: rng(seed), seed, v2: true, places: true, big: true, floors: true, levelArt: true, bossesNew: true, drawn: true, iceStairs: true, jump: true, high: true, wagon, roads: () => [{ area: "willow" }, { area: "shore" }] });

for (const area of AREAS) test(`${area}: the road runs on past the wagon, which nobody passes`, () => {
  for (let seed = 1; seed <= 12; seed++) {
    const a = make(area, seed), p = a.place, map = a.map, cols = map.cols; if (!p) continue; // (the shore without a spot by the sea)
    const at = p.road.forks[0][0], bx = Math.round(at.x / T), wy = p.yr + WR.LANE.row, G = map.advTiles || map.tiles, lane = WR.laneCols(bx), road = G[(p.yr + 12) * cols + bx - 6];
    for (let y = p.yr + WR.LANE.top; y <= wy + 2; y++) for (const x of lane) assert.ok([road, "bridge", "boardwalk"].includes(G[y * cols + x]), `${seed}: ${G[y * cols + x]} on the road at ${x},${y - p.yr}`);
    for (const c of KINDS) for (let y = p.yr + WR.LANE.top; y <= wy; y++) for (const x of lane) for (const [dx, dy] of [[1, 1], [8, 8], [15, 15]]) assert.ok(!a.ground.canStand(map, x * T + dx, y * T + dy, { species: null, ...c }), `${seed}: a ${c.type} creature on the road past the wagon`);
    const stand = (x, y) => a.ground.canStand(map, x * T + 8, y * T + 8, { type: "grove", species: null }), start = [Math.floor(p.road.land.x / T), p.yr + Math.floor(p.road.land.y / T)], seen = new Set([start.join()]), line = [start];
    for (const [x, y] of line) { assert.ok(y > p.yr, `${seed}: one walks out of the picture`); for (const [u, v] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (!seen.has(`${u},${v}`) && stand(u, v)) { seen.add(`${u},${v}`); line.push([u, v]); } }
    assert.ok(seen.has(`${bx},${wy + 1}`) && seen.has(`${bx - 1},${wy + 1}`), `${seed}: the wagon can be walked to`);
    for (const [x, y] of line) assert.ok(y >= wy || Math.abs(x + 0.5 - bx) > 4, `${seed}: beside the wagon at its front, ${x - bx},${y - p.yr}`);
  }
});
test("the Quiet Market: a road lies before Hollin's wagon, all the way to the edge of the map", () => {
  let none = 0;
  for (let seed = 1; seed <= 120; seed++) {
    const a = make("market", seed), w = a.things.find((t) => t.kind === "waystone"), map = a.map, G = map.advTiles || map.tiles, tx = Math.floor(w.x / T), ty = Math.floor((w.y - 6) / T);
    const row = (y) => Array.from({ length: map.cols - tx - 3 }, (_, k) => y * map.cols + tx + 3 + k), clear = [ty - 1, ty, ty + 1].every((y) => row(y).every((i) => G[i] === "cobbles" && !map.propTiles[i]));
    if (!clear) none++;
    assert.ok([0, 1, 2, 3].every((k) => a.ground.canStand(map, (tx + k) * T + 8, (ty + 1) * T + 8, { type: "grove", species: null })), `${seed}: room to climb on`);
  }
  assert.ok(none <= 1, `${none} of 120 without a road`);
});
test("without the wagon the rooms are as they were", () => {
  const a = make("storm", 3, false); assert.ok(!a.place.road.beyond && !a.place.road.shut);
});
test("one is driven up the road, hopping on first; with less motion there is no drive", () => {
  for (const still of [false, true]) {
    const a = { inst: { time: 0, me: 0, mine: [{ x: 100, y: 190 }] }, things: [{ id: 5, x: 96, y: 168 }], stillPicture: still }, s = WR.climbOn(a, a.things[0]);
    for (let t = 0; t < s; t += 1 / 30) WR.drive(a, 1 / 30);
    assert.equal(a.inst.mine[0].x, 96); assert.ok(still ? a.things[0].y === 168 : a.things[0].y < 168 - 140);
  }
});
