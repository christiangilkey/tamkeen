// How long the walk to a stunned boss takes at worst: from the walkable place farthest from him in his own room, round
// whatever stands there, to where the shortest ordinary attack reaches, at the slowest creature's pace. For FIN.wornS.
//   node tools/game_sim/stagger-walk.mjs [maps = 6]
import * as AB from "../../web/js/game/advbattle.js";
import * as LB from "../../web/js/game/livebattle.js";
import * as PL from "../../web/js/game/bossplaces.js";
import { SPECIES } from "../../web/js/game/data.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { newGenome, rng } from "../../web/js/game/genome.js";
import { startRules } from "./real-rules.mjs";
const T = 16, REACH = 60, HOME = { silat: "willow", geode_warden: "grotto", marid: "storm", nasnas: "mistmere", tide_leviathan: "shore", ifrit: "ember", mumbler: "dungeon", static: "fort", blank_page: "mines", word_collector: "archive", stone_witness: "wells" };
const low = Math.min(...Object.keys(SPECIES).flatMap((species) => [0, 1].map((k) => fighters(null, [Object.assign(newGenome(7 + k), { species, growth: 0 })], { wild: true })[0].spd))), N = Number(process.argv[2]) || 6;
const slow = LB.speedOf(low);
console.log(`slowest pace ${slow.toFixed(0)} px a second (speed ${low.toFixed(0)})`);
for (const [id, area] of Object.entries(HOME)) {
  let worst = 0, sum = 0, n = 0;
  for (let seed = 1; seed <= N; seed++) {
    const a = AB.newArea({ area, team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask: null, rand: rng(seed), seed, auto: true, ...startRules(true, {}), places: true, floors: true, levelArt: true, bossesNew: true, bossIdeas: true }), p = a.place;
    if (!p) continue;
    PL.ebb && PL.ebb(a);
    const can = (x, y) => a.ground.canStand(a.map, x * T + 8, y * T + 8, { type: "grove", species: null }), y1 = p.ya + p.arena.p.rows, cols = a.map.cols;
    const b = { x: Math.floor(p.arena.boss.x / T), y: Math.floor(p.arena.boss.y / T) + p.ya }, far = new Map([[b.y * cols + b.x, 0]]), list = [[b.x, b.y]];
    for (let q = 0; q < list.length; q++) { list.sort(() => 0); const [x, y] = list[q], d = far.get(y * cols + x); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const X = x + dx, Y = y + dy, k = Y * cols + X, w = d + T * Math.hypot(dx, dy); if (X < 0 || X >= cols || Y < p.ya || Y >= y1 || !can(X, Y) || (dx && dy && (!can(X, y) || !can(x, Y))) || !(w < (far.get(k) ?? Infinity) - 0.01)) continue; far.set(k, w); list.push([X, Y]); } }
    const all = [...far.values()].map((d) => Math.max(0, d - REACH) / slow).sort((x, y) => x - y); worst = Math.max(worst, all.at(-1)); sum += all[Math.floor(all.length * 0.9)]; n++;
  }
  console.log(id.padEnd(16), n ? `from the farthest corner ${worst.toFixed(1)} s, from 9 places in 10 at most ${(sum / n).toFixed(1)} s` : "no room of his own");
}
