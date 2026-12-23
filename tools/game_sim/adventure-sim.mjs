// Adventure sim: Willow falls runs played by the computer, to tune the area's numbers (the owner's rule: battle
// numbers are tuned by simulation, and every change is simulated again). Three players:
//
//   fighter   plays as people do: walks to the nearest foe, fights (the computer's brain, 95% of cards right)
//   nests     walks from paper nest to paper nest and stands under each till it falls (no foes about: its best rate)
//   river     no foes; crosses the river again and again at random rows, and walks up it against the current
//
//   node tools/game_sim/adventure-sim.mjs [runs = 30] [seconds = 180] [--nest-letters N] [--log-hit X] [--log-every A,B]
//
// Prints letters a minute (from foes, from nests), health lost a minute (from foes, from logs), the worst 10 s of
// logs, and faints. The overrides change advbattle.js MARKS for this run only.
//
// --real: THE RULES EVERYONE PLAYS (every released switch, read from web/js/prototype.js by real-rules.mjs: today the
// rebalanced moves and the card fights among them). Without it this sim plays the old rules it was first written for,
// and says so, so that older results can be made again. Tune nothing for players without --real.

import * as AB from "../../web/js/game/advbattle.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { startRules, rulesLine, oldRulesNote, answerCard } from "./real-rules.mjs";

const args = process.argv.slice(2);
const flag = (name) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : null; };
const nestLetters = flag("--nest-letters"), logHit = flag("--log-hit"), logEvery = flag("--log-every");
const BREAK = args.includes("--break") && !!args.splice(args.indexOf("--break"), 1); // (prototype "breakable_props": attacks break rocks and trees)
const REAL = args.includes("--real") && !!args.splice(args.indexOf("--real"), 1); // (the rules everyone plays: real-rules.mjs)
const RULES = startRules(REAL, { breakProps: BREAK });
oldRulesNote(REAL);
const RUNS = Number(args[0]) || 30, SECONDS = Number(args[1]) || 180, DT = 1 / 30, RIGHT = 0.95;
const M = AB.MARKS.willow;
if (nestLetters) M.nestLetters = Number(nestLetters);
if (logHit) M.logHit = Number(logHit);
if (logEvery) M.logEvery = logEvery.split(",").map(Number);

const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
function newRun(seed) {
  const rand = rng(seed);
  return AB.newArea({ team: fighters(null, wildTeam(rand, 3)), cards: 400, ask, rand, seed, auto: true, ...RULES });
}
const me = (a) => a.inst.mine[a.inst.me];
const quiet = (a) => { a.foes = []; a.points = -1e12; }; // no foes now, and the director never affords one

/** One run: plays `policy` for SECONDS; returns what it earned and lost. */
function play(seed, policy) {
  const a = newRun(seed);
  const r = rng(seed * 7 + 1);
  const out = { foeLetters: 0, nestLetters: 0, foeDmg: 0, logDmg: 0, faints: 0, nests: 0, logHits: 0, worstLog10: 0, time: 0 };
  const logTimes = []; // [time, dmg]
  if (policy !== "fighter") { quiet(a); a.inst.ai.me = null; }
  let target = null, nest = 0, side = 1;
  const steps = Math.round(SECONDS / DT);
  for (let i = 0; i < steps && !a.over; i++) {
    const m = me(a);
    if (policy === "fighter") {
      const f = a.foes.filter((x) => !x.leave).sort((p, q) => Math.hypot(p.x - m.x, p.y - m.y) - Math.hypot(q.x - m.x, q.y - m.y))[0];
      if (f && i % 30 === 0) AB.input(a, { goTo: { x: f.x, y: f.y } });
      if (i % 20 === 0) AB.input(a, { attack: m.moves[0] });
    } else if (policy === "nests") {
      quiet(a);
      const n = a.nests[nest];
      if (!n) break;
      if (n.state === "fallen") { nest++; target = null; }
      else if (Math.hypot(m.x - n.x, m.y - (n.y + 6)) > 6) { if (!target || i % 30 === 0) { target = { x: n.x, y: n.y + 6 }; AB.input(a, { goTo: target }); } }
      else if (target) { target = null; AB.input(a, { goTo: null }); }
    } else if (policy === "river") {
      quiet(a);
      if (!target || Math.hypot(m.x - target.x, m.y - target.y) < 10 || i % 300 === 0) {
        const { cols, rows, tiles } = a.map;
        if (r() < 0.3) { // up the river, against the current (the worst way to meet a log)
          const ys = []; for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (tiles[y * cols + x] === "current_s") { ys.push([x, y]); break; }
          const [x, y] = ys[Math.floor(r() * Math.min(4, ys.length))] || [0, 0];
          target = { x: (x + 0.5) * 16, y: (y + 0.5) * 16 };
        } else { // across, at a random row
          const y = Math.floor(r() * rows), xs = [];
          for (let x = 0; x < cols; x++) if (tiles[y * cols + x] === "current_s") xs.push(x);
          if (xs.length) { side = -side; target = { x: ((xs[0] + xs[xs.length - 1]) / 2 + 0.5 + side * 4) * 16, y: (y + 0.5) * 16 }; }
        }
        if (target) AB.input(a, { goTo: target });
      }
    }
    if (answerCard(AB, a, { right: RIGHT, rand: r })) { /* (a card fight's card: the area stood still while it was read) */ }
    else if (a.inst.quiz) AB.answer(a, r() < RIGHT ? a.inst.quiz.q.answer : (a.inst.quiz.q.answer + 1) % 4);
    if (a.inst.aiming) AB.fire(a);
    for (const e of AB.step(a, DT)) {
      if (e.kind === "foe-down") out.foeLetters += e.letters || 0;
      else if (e.kind === "nest") { out.nestLetters += e.letters || 0; out.nests++; }
      else if (e.kind === "hit" && e.target === "me") {
        const frac = (e.dmg || 0) / Math.max(1, me(a).max);
        if (e.log) { out.logDmg += frac; out.logHits++; logTimes.push([a.inst.time, frac]); } else out.foeDmg += frac;
      } else if (e.kind === "faint" && e.side === "me") out.faints++;
    }
    out.time = a.inst.time;
  }
  out.over = a.over; out.won = a.won; out.alive = a.inst.mine.filter((c) => !c.fainted).length;
  for (const [t0] of logTimes) out.worstLog10 = Math.max(out.worstLog10, logTimes.filter(([t]) => t >= t0 && t < t0 + 10).reduce((s, [, d]) => s + d, 0));
  return out;
}

const pct = (x) => `${(x * 100).toFixed(1)}%`;
console.log(`Willow falls, ${RUNS} runs x ${SECONDS} s each; nestLetters ${M.nestLetters}, logHit ${M.logHit}, logEvery ${M.logEvery}`);
for (const policy of ["fighter", "nests", "river"]) {
  const runs = Array.from({ length: RUNS }, (_, k) => play(1000 + k, policy));
  const sum = (k) => runs.reduce((s, r) => s + r[k], 0);
  const minutes = sum("time") / 60;
  const line = { policy, minutes: minutes.toFixed(1) };
  if (policy === "nests") {
    line["letters/min from nests"] = (sum("nestLetters") / minutes).toFixed(1);
    line["letters a nest"] = (sum("nestLetters") / Math.max(1, sum("nests"))).toFixed(1);
    line["nests"] = sum("nests");
  } else {
    line["letters/min from foes"] = (sum("foeLetters") / minutes).toFixed(1);
    line["health lost/min: foes"] = pct(sum("foeDmg") / minutes);
    line["logs"] = pct(sum("logDmg") / minutes);
    line["log hits/min"] = (sum("logHits") / minutes).toFixed(2);
    line["worst 10 s of logs"] = pct(Math.max(...runs.map((r) => r.worstLog10)));
    line["faints"] = sum("faints");
  }
  console.log(JSON.stringify(line));
}
