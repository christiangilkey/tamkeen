// How much the wider hit radius of the player's own shots (livebattle.js OWN_SHOT) changes who wins: the same battles against wild
// creatures and gym leaders, the computer on both sides, at each radius. The player's
// creatures have their usual moves, as in gym-trials.mjs; "hard wild": the wild ones hit 2.2 times as hard, since ordinary ones are nearly always beaten.
//   node tools/game_sim/own-shot-sim.mjs [battles a row = 400] [radii = 5,7,8]
import * as LB from "../../web/js/game/livebattle.js";
import { LEADERS } from "../../web/js/game/gyms.js";
import * as G from "./gym-trials.mjs";
const N = Number(process.argv[2]) || 400, RADII = (process.argv[3] || "5,7,8").split(",").map(Number);
const leaders = LEADERS.filter((_, i) => i % 3 === 0);
for (const skill of [0.4, 0.7]) for (const [name, one] of [["wild", (s) => G.wildBattle(s, { skill, cards: true })], ["hard wild", (s) => G.wildBattle(s, { skill, cards: true, tune: { foePower: 2.2 } })], ["leaders", (s) => G.gymBattle(leaders[s % leaders.length], s, { skill, cards: true })]]) {
  const row = RADII.map((r) => { LB.OWN_SHOT.r = r; let won = 0, time = 0; for (let k = 1; k <= N; k++) { const q = one(k * 7919); won += q.won; time += q.time; } return `r ${r}: ${((won / N) * 100).toFixed(1)} % won, ${(time / N).toFixed(1)} s`; });
  console.log(`${name}, skill ${skill} (${N} battles): ${row.join(" | ")}`);
}
