// How long does it take to find the Waystone in a big area (prototype adv_big_areas)? Many areas, a player who looks for it
// from the first step and knows only what a player sees (seeker.mjs), and foes about as in the game.
//
//   node tools/game_sim/adventure-find-sim.mjs [areas = 60] [--area shore] [--size 116x70] [--real] [--blind] [--no-foes]
//        --real     the rules everyone plays (real-rules.mjs); tune nothing for players without it
//        --blind    the clues and the help are not used: what the area would be like without them
//        --no-foes  nobody gets in the way: walking time only
// Prints the seconds to the moment the stone comes into the picture, and which help had come by then.
import * as AB from "../../web/js/game/advbattle.js";
import * as WD from "../../web/js/game/advworld.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { seeker } from "./seeker.mjs";
import { startRules, oldRulesNote, answerCard } from "./real-rules.mjs";

const args = process.argv.slice(2);
const flag = (name, d) => { const i = args.indexOf(name); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v; };
const bool = (name) => { const i = args.indexOf(name); if (i < 0) return false; args.splice(i, 1); return true; };
const AREA = flag("--area", "shore"), SIZE = flag("--size", ""), REAL = bool("--real"), BLIND = bool("--blind"), QUIET = bool("--no-foes"), N = Number(args[0]) || 60, DT = 1 / 30, CAP = 600;
if (SIZE) { const [cols, rows] = SIZE.split("x").map(Number); WD.BIG_AREAS[AREA] = { satchels: 5, ...WD.BIG_AREAS[AREA], cols, rows }; }
const RULES = startRules(REAL, { big: true });
oldRulesNote(REAL);
const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const out = [], helps = [0, 0, 0, 0], walks = [], mapS = [];
let lost = 0;
for (let k = 0; k < N; k++) {
  const seed = 9001 + k * 131, rand = rng(seed), t0 = performance.now();
  const a = AB.newArea({ area: AREA, team: fighters(null, wildTeam(rand, 3)), cards: 400, ask, rand, seed, auto: true, ...RULES });
  mapS.push(performance.now() - t0);
  if (!a.world) { console.log("no world", k); continue; }
  a.inst.ai.me = null; // (the feet are the player's own)
  walks.push(a.world.walk);
  const look = seeker(a, rng(seed + 5), { clues: !BLIND });
  let last = null, sent = -9;
  for (let i = 0; i < CAP / DT && !a.over && !a.world.seen; i++) {
    const m = a.inst.mine[a.inst.me];
    if (QUIET) { a.foes.length = 0; a.points = 0; }
    for (const f of a.inst.mine) if (f.hp < f.max * 0.5) f.hp = f.max; // (this is about finding, not about living)
    if (i % 15 === 0) { const g = look.next(m); if (g !== last || i * DT - sent >= 1) { AB.input(a, { goTo: { x: g.x, y: g.y } }); sent = i * DT; last = g; } }
    if (i % 20 === 0 && a.engaged) AB.input(a, { attack: m.moves[0] });
    answerCard(AB, a, {});
    if (a.inst.aiming) AB.fire(a);
    AB.step(a, DT);
  }
  if (a.world.seen) { out.push(a.inst.time); helps[a.world.stage]++; } else lost++;
}
const q = (x, p) => { x = x.slice().sort((u, v) => u - v); return x.length ? Math.round(x[Math.min(x.length - 1, Math.floor(x.length * p))]) : null; };
console.log(JSON.stringify({ area: AREA, size: `${WD.BIG_AREAS[AREA].cols}x${WD.BIG_AREAS[AREA].rows}`, areas: N, clues: !BLIND, foes: !QUIET, "walk px if you knew (1 in 10, middle, 9 in 10)": [0.1, 0.5, 0.9].map((p) => q(walks, p)).join(" / "),
  "seconds to find it (1 in 4, middle, 3 in 4, 9 in 10, longest)": [0.25, 0.5, 0.75, 0.9, 1].map((p) => q(out, p)).join(" / "), "found with no help / louder hum / light / map": helps.join(" / "), [`not found in ${CAP} s`]: lost, "ms to make the area (middle, worst)": `${q(mapS, 0.5)} / ${q(mapS, 1)}` }));
