// Adventure run sim: whole runs played by the computer, to tune the items (the owner's rule: battle numbers are tuned by
// simulation, and every change is simulated again). The plan's target (ADVENTURE-PLAN.md section 12): about half of
// first runs reach the Archive (3 areas cleared), and items at most roughly double a creature's damage by then.
//
// A run, as a careful first-time player plays it: in each area, fight the nearest foe; whenever the letters cover a
// satchel, walk to the nearest and open it (1 real card); after EXPLORE seconds of play, walk to the Waystone, answer
// its 5 cards and beat the guardian. Between areas the run carries its items, relic, letters, fog clock and the team's
// health; at camp the player takes the optional camp fire (5 real cards: the team healed) unless --no-camp. Until the
// other areas exist every area is Willow falls, one tier deeper each time (the fog clock's areasCleared).
//
//   node tools/game_sim/adventure-run-sim.mjs [runs = 40] [--explore 240] [--no-items] [--no-camp] [--level 1]
//        [--right 0.9] [--areas 3] [--set id=n,id=n]   (--set: change items' numbers for this run only, e.g. kettle=0.1)
//
// Prints: share of runs that reach the Archive (all areas cleared), where runs end, items by the end, how much the
// items multiply damage and health by then, letters and real cards per run, and minutes of play.

import * as AB from "../../web/js/game/advbattle.js";
import * as IT from "../../web/js/game/advitems.js";
import * as A from "../../web/js/game/adventure.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";

const args = process.argv.slice(2);
const flag = (name, dflt = null) => { const i = args.indexOf(name); if (i < 0) return dflt; const v = args[i + 1]; args.splice(i, 2); return v; };
const bool = (name) => { const i = args.indexOf(name); if (i < 0) return false; args.splice(i, 1); return true; };
const EXPLORE = Number(flag("--explore", 240)), LEVEL = Number(flag("--level", 1)), RIGHT = Number(flag("--right", 0.9));
const AREAS = Number(flag("--areas", 3)), SETS = flag("--set", "");
const NO_ITEMS = bool("--no-items"), NO_CAMP = bool("--no-camp"), QUIET = bool("--quiet");
const RUNS = Number(args[0]) || 40, DT = 1 / 30, MAX_AREA_S = EXPLORE + 300;
for (const kv of SETS.split(",").filter(Boolean)) { const [id, n] = kv.split("="); const it = IT.itemById(id); if (it) it.n = Number(n); }

const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const dist = (p, q) => Math.hypot(q.x - p.x, q.y - p.y);
const me = (a) => a.inst.mine[a.inst.me];

/** Answer a seal of real cards as a player does: one every ~7 s (never under the 1 s rule), right or wrong. */
function answerSeal(a, clock, events) {
  for (let i = 0; i < 40 && a.seal; i++) {
    clock.ms += 7000;
    for (const e of AB.sealAnswer(a, { redo: false, correct: true }, clock.ms)) events.push(e);
    if (a.seal && a.seal.got >= a.seal.need) break;
  }
  AB.closeSeal(a);
}

/** One area played; returns {won, out} and leaves the run's state in `run`. */
function playArea(seed, team, run, clock, stats) {
  const rand = rng(seed);
  const a = AB.newArea({ team, cards: 400, ask, rand, seed, auto: true, level: LEVEL, run });
  const r = rng(seed * 7 + 1);
  let goal = null, t = 0;
  const steps = Math.round(MAX_AREA_S / DT);
  for (let i = 0; i < steps && !a.over; i++) {
    t += DT;
    const m = me(a);
    if (!m) break;
    if (i % 15 === 0) {
      // what to walk to: an affordable satchel, the Waystone once it is time, else the nearest foe
      const near = AB.nearThing(a);
      if (near && near.can && !a.seal && (near.kind === "satchel" || (near.kind === "waystone" && t >= EXPLORE))) {
        if (AB.openSeal(a, near.thing).ok) { const ev = []; answerSeal(a, clock, ev); for (const e of ev) note(e, stats); }
      }
      goal = null;
      const things = (a.things || []).filter((x) => !x.hidden);
      if (a.phase === "explore") {
        const cost = Math.round(A.satchelCost(A.fogOf(a.run.minutes, a.level, a.run.cleared)) * IT.costMult(a.run.items)); // the real price
        const sat = things.filter((x) => x.kind === "satchel" && !x.open).sort((p, q) => dist(p, m) - dist(q, m))[0];
        if (t >= EXPLORE) goal = things.find((x) => x.kind === "waystone" && !x.awake) || null;
        else if (sat && a.run.letters >= cost && (AB.nearThing(a) ? AB.nearThing(a).can : true)) goal = sat;
      }
      const foe = a.foes.filter((x) => !x.leave).sort((p, q) => dist(p, m) - dist(q, m))[0];
      if (!goal && foe) goal = foe;
      if (goal) AB.input(a, { goTo: { x: goal.x, y: goal.y } });
    }
    if (i % 20 === 0 && a.engaged) AB.input(a, { attack: m.moves[0] });
    if (a.inst.quiz) AB.answer(a, r() < RIGHT ? a.inst.quiz.q.answer : (a.inst.quiz.q.answer + 1) % 4);
    if (a.inst.aiming) AB.fire(a);
    if (a.ist && a.ist.relic && IT.relicWait(a.ist, a.inst.time) === 0 && m.hp < m.max * 0.4 && AB.useRelic) AB.useRelic(a);
    for (const e of AB.step(a, DT)) note(e, stats);
  }
  const res = AB.result(a);
  Object.assign(run, { items: res.items, letters: res.letters, minutes: res.minutes, beaten: res.beaten, cards: res.cards,
                       cleared: (run.cleared || 0) + (a.won ? 1 : 0), relic: a.ist ? a.ist.relic : run.relic });
  // the team's health into the next area (a fainted creature comes back at a quarter; the camp fire heals all)
  a.inst.mine.forEach((f, k) => { if (team[k]) team[k].hp = f.fainted ? Math.round(f.max * 0.25) : f.hp; });
  return { won: !!a.won, timedOut: !a.over, a };
}

function note(e, stats) {
  if (e.kind === "item") stats.pickups++;
  if (e.kind === "card") stats.cards++;
}

/** One whole run. */
function playRun(k) {
  const rand = rng(5000 + k);
  const team = fighters(null, wildTeam(rand, 3));
  const base = team.map((f) => ({ max: f.max, atk: f.atk, def: f.def, spd: f.spd }));
  const run = { items: {}, letters: 0, minutes: 0, cleared: 0, beaten: {}, cards: 0 };
  const clock = { ms: 1e12 };
  const stats = { pickups: 0, cards: 0, endedAt: AREAS, timedOut: 0 };
  for (let n = 0; n < AREAS; n++) {
    if (NO_ITEMS) run.items = {};
    if (n > 0 && !NO_CAMP) { team.forEach((f, i) => { f.hp = base[i].max; }); stats.cards += 5; }
    const { won, timedOut } = playArea(9000 + k * 31 + n, team, run, clock, stats);
    if (!won) { stats.endedAt = n; stats.timedOut += timedOut ? 1 : 0; break; }
  }
  const s0 = base[0], s1 = IT.applyItems(s0, run.items, run);
  return { ...stats, reached: stats.endedAt >= AREAS, items: IT.itemCount(run.items), minutes: run.minutes, letters: run.letters,
           atkX: s1.atk / s0.atk, hpX: s1.max / s0.max, held: run.items };
}

const runs = Array.from({ length: RUNS }, (_, k) => playRun(k));
const avg = (f) => runs.reduce((s, r) => s + f(r), 0) / runs.length;
const pct = (x) => `${Math.round(x * 100)}%`;
const ends = Array.from({ length: AREAS + 1 }, (_, n) => runs.filter((r) => r.endedAt === n).length);
console.log(`Adventure run sim: ${RUNS} runs, ${AREAS} areas, level ${LEVEL}, explore ${EXPLORE} s, right ${RIGHT}${NO_ITEMS ? ", NO ITEMS" : ""}${NO_CAMP ? ", no camp fire" : ""}${SETS ? `, set ${SETS}` : ""}`);
console.log(JSON.stringify({
  "reach the Archive": pct(avg((r) => (r.reached ? 1 : 0))),
  "runs ending in area 1, 2, 3 (or reaching)": ends.join(" / "),
  "ran out of time": runs.reduce((s, r) => s + r.timedOut, 0),
  "items by the end": avg((r) => r.items).toFixed(1),
  "attack x": avg((r) => r.atkX).toFixed(2),
  "health x": avg((r) => r.hpX).toFixed(2),
  "real cards a run": avg((r) => r.cards).toFixed(0),
  "minutes played": avg((r) => r.minutes).toFixed(1),
}));
if (!QUIET) {
  const tally = {};
  for (const r of runs) for (const [id, n] of Object.entries(r.held)) tally[id] = (tally[id] || 0) + n;
  console.log("items held at the end, all runs:", Object.entries(tally).sort((p, q) => q[1] - p[1]).map(([id, n]) => `${id} ${n}`).join(", "));
}
