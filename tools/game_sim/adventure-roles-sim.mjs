// Adventure foe roles sim (prototype "adv_foe_roles"; the owner, 2026-12-23: far attackers with low health, close-up
// attackers with a little more: "3 attacks for the ones that are closer, and like 1 attack for the ones that are
// farther away ... at like the beginning of a run"). The owner's rule: battle numbers are tuned by simulation, and
// every change is simulated again.
//
//   node tools/game_sim/adventure-roles-sim.mjs [taps|foes|areas|all] [runs = 12] [--real] [--roles] [--no-roles]
//        [--right 0.9] [--think 0] [--cards 400] [--tier 0] [--elite] [--all-areas]
//
// --real: THE RULES EVERYONE PLAYS (every released switch, read from web/js/prototype.js by real-rules.mjs: today the
// rebalanced moves and the card fights among them). The bands were first tuned without it, by rules nobody played any
// more: one attack was counted as about three times what a tap does, and "about 3 attacks" came out as 8 to 12 in the
// app (found while preparing v0.99.3). Without --real, `foes` and `areas` still play those old rules, and say so, so
// that the first results can be made again: tune nothing for players without --real. `taps` always plays the real rules.
//
//   taps    THE OWNER'S MEASURE, by the real rules: how many normal taps of a line move each kind takes to fall, for
//           a neutral move, a strong one and a resisted one (tap-hits.mjs), as "average (share that took 1, 2, 3 ...)".
//           The first areas' kinds, or with --all-areas all 35. --cards: the cards the player has saved (creatures
//           are x1 with none, x1.4 with 400, x2 with 3000: livebattle.js cardScale). --tier 2: as met in the third
//           area of a run, with the Haze and the items of two areas behind it. --elite: Haze-crowned ones.
//   foes    each of the 35 kinds alone, at the START of a run (no fog yet, no items): the player's hits it takes to
//           fall (the owner's measure), seconds to beat one, the team's health lost for each one beaten, and how far
//           from the creature it was, on average, when its attacks began (its real attack distance)
//   areas   the two first areas (and, with --all-areas, every area at the fog it is reached with): health lost a
//           minute, foes beaten a minute, the share of runs lost in the first 150 s
//
// --roles plays with the bands on (advfoes.js ROLE_TUNE) and --no-roles with them off, whatever the switch says;
// with neither: off by the old rules, and as the switch says with --real and in `taps`.
// The player is the other sims' "fighter": walks to the nearest foe and uses its first move whenever it is ready.

import * as AB from "../../web/js/game/advbattle.js";
import * as A from "../../web/js/game/adventure.js";
import * as IT from "../../web/js/game/advitems.js";
import * as FO from "../../web/js/game/advfoes.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { jumper } from "./jumper.mjs";
import { startRules, realRules, rulesLine, oldRulesNote, answerCard } from "./real-rules.mjs";
import { tapHits, tapLine } from "./tap-hits.mjs";

const { FOES, COMMON_FOES } = FO;
const args = process.argv.slice(2);
const flag = (name, d) => { const i = args.indexOf(name); return i >= 0 ? Number(args.splice(i, 2)[1]) : d; };
const bool = (name) => { const i = args.indexOf(name); if (i < 0) return false; args.splice(i, 1); return true; };
const ROLES = bool("--roles"), ALL_AREAS = bool("--all-areas"), JSON_OUT = bool("--json");
const REAL = bool("--real"), NO_ROLES = bool("--no-roles"), ELITE = bool("--elite"); // (--real: the rules everyone plays, real-rules.mjs)
const SAVED = flag("--cards", 400), TIER_ARG = flag("--tier", 0);
const RIGHT = flag("--right", 0.9), THINK = flag("--think", 0), PER_AREA = flag("--items", 3.5);
const DODGE_ARG = args.includes("--dodge") ? flag("--dodge", 0) : null; // (prototype adv_jump on, and the share of low attacks jumped: jumper.mjs)
const JUMP = DODGE_ARG != null;
IT.forceProto("adv_jump", JUMP);
const HIGH = bool("--high"); // (prototype adv_high_ground: hills; it needs --dodge)
IT.forceProto("adv_high_ground", HIGH);
const HOPS = new WeakMap(); // (each area's made-up jumping player)
/** The switches an area starts with: this sim's flags alone, or with --real everything released and the flags on top. */
const RULES = startRules(REAL, { roles: ROLES, jump: JUMP, high: HIGH }, NO_ROLES ? ["roles"] : []);
const MODE = args[0] || "all", RUNS = Number(args[1]) || 12, DT = 1 / 30;
const ORDER = ["shore", "willow", "ember", "storm", "grotto", "mistmere", "dungeon", "fort", "mines", "archive"];
const TIER = { shore: 0, willow: 0, ember: 1, storm: 1, grotto: 2, mistmere: 2, dungeon: 3, fort: 3, mines: 3, archive: 4 };
const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const me = (a) => a.inst.mine[a.inst.me];
const pct = (x) => `${(x * 100).toFixed(0)}%`;

function newRun(seed, area, cleared, foes = null) {
  const rand = rng(seed);
  const a = AB.newArea({ area, team: fighters(null, wildTeam(rand, 3)), cards: REAL ? SAVED : 400, ask, rand, seed, auto: true, foes, ...RULES, run: { cleared, minutes: 5 * cleared } });
  HOPS.set(a, jumper(Number(DODGE_ARG) || 0, rng(seed * 11 + 5)));
  const ir = rng(seed ^ 0x17e5);
  for (let i = 0; i < Math.round(PER_AREA * cleared); i++) AB.addItem(a, IT.rollChest("satchel", ir, a.run.items)[0]);
  return a;
}
function fight(a, seed, secs) {
  const r = rng(seed * 7 + 1);
  const out = { dmg: 0, beaten: 0, hits: 0, time: 0, lost: false, far: 0, moves: 0, letters: 0, q: null, qAt: 0, cards: 0, read: 0 };
  const steps = Math.round(secs / DT);
  for (let i = 0; i < steps && !a.over; i++) {
    const m = me(a);
    const f = a.foes.filter((x) => !x.leave).sort((p, q) => Math.hypot(p.x - m.x, p.y - m.y) - Math.hypot(q.x - m.x, q.y - m.y))[0];
    if (f && i % 30 === 0) AB.input(a, { goTo: { x: f.x, y: f.y } });
    if (i % 20 === 0) AB.input(a, { attack: m.moves[0] });
    const read = answerCard(AB, a, { right: RIGHT, think: THINK, rand: r }); // (the card fights: the area stands still while a card is read)
    if (read) { out.cards++; out.read += read; }
    if (a.inst.quiz && a.inst.quiz !== out.q) { out.q = a.inst.quiz; out.qAt = i * DT; }
    if (a.inst.quiz && i * DT - out.qAt >= THINK) AB.answer(a, r() < RIGHT ? a.inst.quiz.q.answer : (a.inst.quiz.q.answer + 1) % 4);
    if (a.inst.aiming) AB.fire(a);
    if (HOPS.has(a)) HOPS.get(a).tick(a, (x) => AB.input(x, { jump: true }));
    for (const e of AB.step(a, DT)) {
      if (e.kind === "foe-down") { out.beaten++; out.letters += e.letters || 0; }
      else if (e.kind === "hit" && e.target === "foe") out.hits++;
      else if (e.kind === "hit" && e.target === "me") out.dmg += (e.dmg || 0) / Math.max(1, me(a).max) / a.inst.mine.length;
      else if (e.kind === "foe-move") { const mm = me(a); out.far += Math.hypot(e.x - mm.x, e.y - mm.y); out.moves++; }
    }
    out.time = a.inst.time;
  }
  out.lost = a.inst.mine.every((c) => c.fainted);
  return out;
}
const sum = (runs, k) => runs.reduce((s, r) => s + r[k], 0);

function foes() {
  const rows = [];
  for (const kind of COMMON_FOES) {
    const runs = [];
    for (let k = 0; k < Math.max(4, RUNS); k++) runs.push(fight(newRun(3000 + k, FOES[kind].area && FOES[kind].area !== "archive" ? FOES[kind].area : "willow", 0, [kind]), 3000 + k, 90));
    const beaten = sum(runs, "beaten");
    const row = FO.roleRow && RULES.roles ? FO.roleRow(kind) : FOES[kind];
    rows.push({ kind, role: row.band || "-", hp: row.hp, reach: row.reach, keep: row.keep || 0, "hits to fall": beaten ? (sum(runs, "hits") / beaten).toFixed(1) : "-",
      "s a foe": beaten ? (sum(runs, "time") / beaten).toFixed(1) : "-", "health a foe": beaten ? pct(sum(runs, "dmg") / beaten) : "-",
      "attacks from (px)": sum(runs, "moves") ? Math.round(sum(runs, "far") / sum(runs, "moves")) : "-", lost: runs.filter((r) => r.lost).length });
  }
  for (const r of rows) console.log(JSON_OUT ? JSON.stringify(r) : Object.entries(r).map(([k, v]) => `${k}: ${v}`).join("  "));
}
function areas() {
  for (const area of ORDER.filter((x) => ALL_AREAS || TIER[x] === 0)) {
    const runs = [];
    for (let k = 0; k < Math.max(RUNS, 20); k++) runs.push(fight(newRun(2000 + k, area, TIER[area]), 2000 + k, 150));
    const min = sum(runs, "time") / 60;
    console.log(JSON.stringify({ area, fog: A.fogOf(5 * TIER[area], 1, TIER[area]).toFixed(2), "health lost/min": pct(sum(runs, "dmg") / min), "beaten/min": (sum(runs, "beaten") / min).toFixed(1), "letters/min": (sum(runs, "letters") / min).toFixed(0),
      "hits a foe": (sum(runs, "hits") / Math.max(1, sum(runs, "beaten"))).toFixed(1), "team fainted in 150 s": pct(runs.filter((r) => r.lost).length / runs.length),
      // (the card fights: the area stands still while a card is read, so a slow reader's minute holds less of all of these)
      ...(REAL ? { "cards/min": (sum(runs, "cards") / min).toFixed(1), "with the reading time, letters/min": (sum(runs, "letters") / (min + sum(runs, "read") / 60)).toFixed(0),
        "with the reading time, health lost/min": pct(sum(runs, "dmg") / (min + sum(runs, "read") / 60)) } : {}) }));
  }
}
/** The owner's measure, by the real rules: normal taps to fell each kind (tap-hits.mjs). */
function taps() {
  const first = ORDER.filter((x) => TIER[x] === 0);
  const kinds = COMMON_FOES.filter((k) => ALL_AREAS || first.includes(FOES[k].area) || first.some((ar) => FO.AREA_FOES[ar].makings.includes(k)));
  const rules = realRules({ ...(ROLES ? { roles: true } : {}), ...(NO_ROLES ? { roles: false } : {}) });
  const o = { rules, seeds: Math.max(1, Math.round(RUNS / 6)), cards: SAVED, cleared: TIER_ARG, items: PER_AREA * TIER_ARG, elite: ELITE ? "ember" : null };
  console.log(`-- taps to fall: bands ${rules.roles ? "ON" : "off"}, ${SAVED} cards saved, ${TIER_ARG ? `after ${TIER_ARG} areas` : "at the start of a run"}${ELITE ? ", Haze-crowned" : ""}; rules: ${rulesLine(rules)}`);
  for (const kind of kinds) {
    const t = FO.ROLE_TUNE[kind] || {}, n = tapHits(kind, "neutral", o), st = tapHits(kind, "strong", o), re = tapHits(kind, "resisted", o);
    const row = { kind, area: FOES[kind].area || "making", band: rules.roles ? t.band || "-" : "-", "meant to take": rules.roles ? t.hits || "-" : "-", health: n ? n.health.join("/") : "-",
      neutral: tapLine(n), strong: tapLine(st), resisted: tapLine(re), "most (neutral)": n ? n.most : "-", foes: n ? n.n : 0 };
    console.log(JSON_OUT ? JSON.stringify(row) : Object.entries(row).map(([k, v]) => `${k}: ${v}`).join("  "));
  }
}
if (MODE !== "taps") oldRulesNote(REAL);
if (REAL && MODE !== "taps") console.log(`Rules: as everyone plays (${rulesLine(RULES)})`);
if (MODE === "taps") taps();
else console.log(`Adventure foe roles sim: ${RULES.roles ? "prototype adv_foe_roles ON" : "as the game is today"}, right ${RIGHT}, think ${THINK} s${JUMP ? `, prototype adv_jump ON, jumps ${DODGE_ARG} of the low attacks` : ""}`);
if (MODE === "foes" || MODE === "all") { console.log("-- foes: each kind alone, at the start of a run"); foes(); }
if (MODE === "areas" || MODE === "all") { console.log("-- areas"); areas(); }
