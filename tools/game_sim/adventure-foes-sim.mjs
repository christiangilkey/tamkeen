// Adventure foes sim: every area's foes, every foe kind on its own, elites, and every Waystone guardian, played by the
// computer (the owner's rule: battle numbers are tuned by simulation, and every change is simulated again).
//
//   node tools/game_sim/adventure-foes-sim.mjs [areas|foes|elites|guardians|all] [runs = 20] [seconds = 150] [--items 3]
//
// The team carries --items items (rolled as a satchel's) for each area cleared before the one played.
//
//   areas      each area at the fog it is reached with (areas cleared before it): health lost a minute, letters a
//              minute, foes beaten a minute, and the share of runs where the whole team fainted
//   foes       an area of one kind only (all 35): health lost for each one beaten, and seconds to beat each
//   elites     the same areas with every foe crowned (each crown in turn): health lost a minute
//   guardians  the team woken at the Waystone at full health: share of guardians beaten, the hits it took (the owner's
//              measure, 2026-12-12: about 15 for the first), the time it took, team health
//              left and lost a minute (all fights); the Word Collector last. --only archive,shore plays only those.
//
// --break plays with the prototype breakable_props on. --right 0.8 sets the share of cards answered right (95% unless given).
//
// --foes2, --bosses2: the new foes and the new bosses on (prototypes adv_foes_new, adv_bosses_new).
//
// --ideas: the guardians with one idea each (prototype adv_boss_ideas). --fair: the guardians' longer warnings (adv_fair_warnings). --echo: the Echo bat hears card fights (adv_echo_bat).
//
// --real: THE RULES EVERYONE PLAYS (every released switch, read from web/js/prototype.js by real-rules.mjs: today the
// rebalanced moves and the card fights among them). Without it this sim plays the old rules it was first written for
// (and --cards alone adds only the card fights), and says so, so that older results can be made again. Tune nothing
// for players without --real.
//
// The player is the same "fighter" as adventure-sim.mjs: walks to the nearest foe and fights, 95% of cards right.

import * as AB from "../../web/js/game/advbattle.js";
import * as A from "../../web/js/game/adventure.js";
import * as IT from "../../web/js/game/advitems.js";
import { AREA_FOES, FOES, COMMON_FOES, GUARDIANS, AREA_TIER, ELITE_IDS } from "../../web/js/game/advfoes.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { newGenome, rng } from "../../web/js/game/genome.js";
import { startRules, rulesLine, oldRulesNote } from "./real-rules.mjs";

const args = process.argv.slice(2);
const flag = (name, d) => { const i = args.indexOf(name); return i >= 0 ? Number(args.splice(i, 2)[1]) : d; };
const PER_AREA = flag("--items", 3.5); // items carried in for each area cleared before (the plan, 12: 12-18 by the Archive)
const EXPLORE = flag("--explore", 200); // s of exploring an area before the Waystone (about 5 minutes with cards and walking)
const CAMP = flag("--camp", 0.5);       // the share of players who pay the camp fire's 5 cards (a full heal) between areas
const BREAK = (() => { const i = args.indexOf("--break"); if (i < 0) return false; args.splice(i, 1); return true; })(); // (prototype "breakable_props")
const RIGHT = flag("--right", 0.95);       // the share of cards answered right
const GROWTH = flag("--growth", null);     // the team's creatures all this grown (0-1), instead of mixed ages
const THINK = flag("--think", 0);         // s a player takes to answer each card (the game runs on meanwhile); 0: at once
const LATE = flag("--late", 0);           // guardians: minutes more spent in the area before the Waystone (later Haze stages, higher foe levels)
const CROWD = flag("--crowd", 0);         // guardians: this many of the area's own foes left awake beside it (the owner, 2026-12-13: Puffcaps' rings beside the Si'lat)
const CARDS = (() => { const i = args.indexOf("--cards"); if (i < 0) return false; args.splice(i, 1); return true; })(); // (prototype "adv_cards": a move opens a flashcard, lands the same either way, the world stands still while it's open)
const COUNTER = (() => { const i = args.indexOf("--counter"); return i >= 0 ? args.splice(i, 2)[1] : "warning"; })(); // (adv_cards: "warning" or "sure", AB.COUNTER)
AB.COUNTER.mode = COUNTER;
const REAL = (() => { const i = args.indexOf("--real"); if (i < 0) return false; args.splice(i, 1); return true; })(); // (the rules everyone plays: real-rules.mjs)
const NEW = { echoes: (() => { const i = args.indexOf("--echo"); if (i >= 0) args.splice(i, 1); return i >= 0; })(), foesNew: (() => { const i = args.indexOf("--foes2"); if (i >= 0) args.splice(i, 1); return i >= 0; })(), bossesNew: (() => { const i = args.indexOf("--bosses2"); if (i >= 0) args.splice(i, 1); return i >= 0; })(), fairWarn: (() => { const i = args.indexOf("--fair"); if (i >= 0) args.splice(i, 1); return i >= 0; })(), bossIdeas: (() => { const i = args.indexOf("--ideas"); if (i >= 0) args.splice(i, 1); return i >= 0; })() }; // (prototypes adv_foes_new, adv_bosses_new)
const RULES = startRules(REAL, { breakProps: BREAK, cardMode: CARDS, ...NEW }), RULES_RUN = startRules(REAL, { cardMode: CARDS, ...NEW }); // (the whole runs never had --break)
oldRulesNote(REAL);
if (REAL) console.log(`Rules: as everyone plays (${rulesLine(RULES)})`);
const ONLY = (() => { const i = args.indexOf("--only"); return i >= 0 ? args.splice(i, 2)[1].split(",") : null; })(); // (areas and guardians: only these areas)
const MODE = args[0] || "all", RUNS = Number(args[1]) || 20, SECONDS = Number(args[2]) || 150, DT = 1 / 30;
const ORDER = ["shore", "willow", "ember", "storm", "grotto", "mistmere", "dungeon", "fort", "mines", "archive"];
const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const me = (a) => a.inst.mine[a.inst.me];
const pct = (x) => `${(x * 100).toFixed(0)}%`;
const POOLS = JSON.parse(JSON.stringify(AREA_FOES));

/** An area as a run reaches it: its tier's areas cleared before it, about 5 minutes of fog clock each, and the items. */
if (ONLY) for (const x of ONLY) if (!ORDER.includes(x)) ORDER.push(x); // (a starting area outside the first ten, named by --only: wells, pass)
const TIER = { wells: 0, pass: 0, shore: 0, willow: 0, ember: 1, storm: 1, grotto: 2, mistmere: 2, dungeon: 3, fort: 3, mines: 3, archive: 4 };
const fogAt = (t) => A.fogOf(5 * t, 1, t);
function newRun(seed, area, cleared, extra = 0) { // (`extra`: minutes already spent in this area)
  const rand = rng(seed);
  const team = GROWTH == null ? wildTeam(rand, 3) : Array.from({ length: 3 }, () => Object.assign(newGenome((rand() * 2 ** 32) >>> 0), { growth: GROWTH }));
  const a = AB.newArea({ area, team: fighters(null, team), cards: 400, ask, rand, seed, auto: true, run: { cleared, minutes: 5 * cleared + extra }, ...RULES });
  const ir = rng(seed ^ 0x17e5);
  for (let i = 0; i < Math.round(PER_AREA * cleared); i++) AB.addItem(a, IT.rollChest("satchel", ir, a.run.items)[0]);
  return a;
}
/** The computer plays `a` for `secs`; `until(a)` stops it early. */
function fight(a, seed, secs, until = () => false) {
  const r = rng(seed * 7 + 1);
  const out = { dmg: 0, letters: 0, beaten: 0, time: 0, lost: false, beatenKinds: {}, ghits: 0, cards: 0 };
  const steps = Math.round(secs / DT);
  for (let i = 0; i < steps && !a.over && !until(a); i++) {
    const m = me(a);
    const f = a.foes.filter((x) => !x.leave).sort((p, q) => (CROWD ? (q.guardian ? 1 : 0) - (p.guardian ? 1 : 0) : 0) || Math.hypot(p.x - m.x, p.y - m.y) - Math.hypot(q.x - m.x, q.y - m.y))[0]; // (--crowd: the player goes for the guardian)
    if (f && i % 30 === 0) AB.input(a, { goTo: { x: f.x, y: f.y } });
    if (i % 20 === 0) AB.input(a, { attack: m.moves[0] });
    if (a.inst.quiz && a.inst.quiz !== out.q) { out.q = a.inst.quiz; out.qAt = i * DT; } // (a new card: the player starts reading)
    if (a.inst.quiz && a.inst.quiz.card) { out.cards++; AB.cardAnswer(a, { remembered: r() < RIGHT, ms: 4000 }); } // (the world stood still while it was open)
    else if (a.inst.quiz && i * DT - out.qAt >= THINK) { out.cards++; AB.answer(a, r() < RIGHT ? a.inst.quiz.q.answer : (a.inst.quiz.q.answer + 1) % 4); }
    if (a.inst.aiming) AB.fire(a);
    for (const e of AB.step(a, DT)) {
      if (e.kind === "foe-hit" && a.foes.some((x) => x.id === e.foe && x.guardian)) out.ghits++; // (hits on the guardian)
      if (e.kind === "foe-down") { out.letters += e.letters || 0; out.beaten++; out.beatenKinds[e.what] = (out.beatenKinds[e.what] || 0) + 1; }
      else if (e.kind === "hit" && e.target === "me") out.dmg += (e.dmg || 0) / Math.max(1, me(a).max) / a.inst.mine.length;
    }
    out.time = a.inst.time;
  }
  out.lost = a.inst.mine.every((c) => c.fainted);
  out.left = a.inst.mine.reduce((s, c) => s + Math.max(0, c.hp) / c.max, 0) / a.inst.mine.length;
  return out;
}
const sum = (runs, k) => runs.reduce((s, r) => s + r[k], 0);

function areas({ elite = null } = {}) {
  for (const area of ORDER.filter((x) => !ONLY || ONLY.includes(x))) {
    const cleared = TIER[area];
    const runs = [];
    for (let k = 0; k < RUNS; k++) {
      const a = newRun(2000 + k, area, cleared);
      if (elite) for (const f of a.foes) crown(a, f, elite);
      runs.push(fight(a, 2000 + k, SECONDS));
    }
    const min = sum(runs, "time") / 60;
    const fog = fogAt(cleared);
    console.log(JSON.stringify({ area, elite, fog: fog.toFixed(2), "health lost/min": pct(sum(runs, "dmg") / min), "letters/min": (sum(runs, "letters") / min).toFixed(0),
      "beaten/min": (sum(runs, "beaten") / min).toFixed(1), "team fainted": pct(runs.filter((r) => r.lost).length / RUNS) }));
  }
}
/** Crowns a foe already on the map as advbattle.js spawn would. */
function crown(a, f, id) {
  if (f.guardian || !FOES[f.kind] || FOES[f.kind].part) return;
  const { ELITES } = FM;
  const el = ELITES[id];
  f.max = Math.round(f.max * el.hp); f.hp = f.max; f.atk *= el.atk; f.elite = id;
}
import * as FM from "../../web/js/game/advfoemoves.js";

function foes() {
  const rows = [];
  for (const kind of COMMON_FOES) {
    const area = FOES[kind].area || "willow";
    const cleared = FOES[kind].area ? TIER[area] : 0;
    AREA_FOES[area] = { locals: [kind], makings: [kind] };
    const runs = [];
    for (let k = 0; k < Math.max(4, Math.round(RUNS / 2)); k++) runs.push(fight(newRun(3000 + k, area, cleared), 3000 + k, 90));
    AREA_FOES[area] = POOLS[area];
    const beaten = runs.reduce((s, r) => s + (r.beatenKinds[kind] || 0), 0);
    rows.push({ kind, area, "health a foe": beaten ? sum(runs, "dmg") / beaten : 9, "s a foe": beaten ? sum(runs, "time") / beaten : 999, beaten });
  }
  rows.sort((p, q) => q["health a foe"] - p["health a foe"]);
  for (const r of rows) console.log(JSON.stringify({ ...r, "health a foe": pct(r["health a foe"]), "s a foe": r["s a foe"].toFixed(1) }));
}

function guardians() {
  for (const area of ORDER.filter((x) => !ONLY || ONLY.includes(x))) {
    const cleared = TIER[area];
    const runs = [];
    for (let k = 0; k < RUNS; k++) {
      const a = newRun(4000 + k, area, cleared, 5 + LATE); // (woken after the area's 5 minutes, or later)
      const crowd = a.foes.filter((x) => !x.leave && !x.fly).sort((p, q) => ((FOES[q.kind].traits || {}).ring ? 1 : 0) - ((FOES[p.kind].traits || {}).ring ? 1 : 0)).slice(0, CROWD); // (a ring-grower first: the worst case) // (--crowd: some of the area's foes stay, by the guardian)
      a.foes = crowd; a.points = -1e12; // (no other foes: the guardian alone, or with its crowd)
      const m = me(a), way = a.things.find((t) => t.kind === "waystone");
      Object.assign(m, { x: way.x, y: way.y });
      AB.openSeal(a, way.id);
      for (let c = 1; c <= A.WAYSTONE_CARDS; c++) AB.sealAnswer(a, { remembered: true }, Date.now() + 10000 + 3000 * c);
      AB.closeSeal(a);
      const g = a.foes.find((x) => x.guardian);
      if (g) crowd.forEach((x, i) => { const ang = (i / Math.max(1, crowd.length)) * Math.PI * 2; x.x = g.x + Math.cos(ang) * 40; x.y = g.y + Math.sin(ang) * 30; x.home = { x: x.x, y: x.y }; x.state = "chase"; });
      const r = fight(a, 4000 + k, 300);
      r.won = a.won === true;
      if (r.won) r.ghits++; // (the last blow)
      runs.push(r);
    }
    const won = runs.filter((r) => r.won);
    console.log(JSON.stringify({ area, guardian: (GUARDIANS[AB.guardianKey(area, NEW.bossesNew)] || {}).name, fog: A.fogOf(5 * cleared + 5 + LATE, 1, cleared).toFixed(2), level: A.foeLevel(A.fogOf(5 * cleared + 5 + LATE, 1, cleared)), beaten: pct(won.length / RUNS),
      "hits to beat": won.length ? (sum(won, "ghits") / won.length).toFixed(1) : "-", "cards": won.length ? (sum(won, "cards") / won.length).toFixed(1) : "-", "time (s)": won.length ? (sum(won, "time") / won.length).toFixed(0) : "-", "health left": won.length ? pct(sum(won, "left") / won.length) : "-",
      "health lost a minute": pct(sum(runs, "dmg") / Math.max(1e-9, sum(runs, "time") / 60)), "fight (s), all": (sum(runs, "time") / RUNS).toFixed(0) }));
  }
}

// ---------- whole runs (the plan, 12: about half of first runs reach the Archive; about 1 in 4 beat the Collector) ----------
const TIERS = [["shore", "willow"], ["ember", "storm"], ["grotto", "mistmere"], ["dungeon", "fort", "mines"], ["archive"]];
function oneRun(seed) {
  const rand = rng(seed), team = fighters(null, wildTeam(rand, 3)), ir = rng(seed ^ 0xa11);
  const run = { items: {}, letters: 0, minutes: 0, cleared: 0, beaten: {}, cards: 0 };
  let hp = null;
  for (let tier = 0; tier < TIERS.length; tier++) {
    const list = TIERS[tier], area = list[Math.floor(rand() * list.length)];
    const a = AB.newArea({ area, team, cards: 400, ask, rand: rng(seed * 31 + tier), seed: seed * 31 + tier, auto: true, run, ...RULES_RUN });
    if (hp) a.inst.mine.forEach((c, i) => { c.hp = Math.max(1, c.max * hp[i]); if (hp[i] <= 0) { c.hp = 0; c.fainted = true; } });
    fight(a, seed + tier, tier === 4 ? 60 : EXPLORE);
    if (!a.inst.mine.every((c) => c.fainted)) {
      const m = me(a), way = a.things.find((t) => t.kind === "waystone");
      Object.assign(m, { x: way.x, y: way.y });
      AB.openSeal(a, way.id);
      for (let c = 1; c <= A.WAYSTONE_CARDS; c++) AB.sealAnswer(a, { remembered: true }, Date.now() + 10000 + 3000 * c);
      AB.closeSeal(a);
      fight(a, seed + tier + 99, 400, () => a.over);
    }
    if (a.won !== true) return { reached: tier, won: false, where: a.foes.some((f) => f.guardian) ? "guardian" : "area" };
    Object.assign(run, a.run, { cleared: run.cleared + 1 });
    for (let i = 0; i < Math.round(PER_AREA * (tier + 1)) - Math.round(PER_AREA * tier); i++) AB.addItem(a, IT.rollChest("satchel", ir, a.run.items)[0]); // (the area's satchels and shrines, not opened by the sim's fighter)
    run.items = a.run.items;
    const camp = rand() < CAMP;
    hp = a.inst.mine.map((c) => (c.fainted ? (camp ? 1 : 0.3) : Math.min(1, camp ? 1 : c.hp / c.max + 0.25)));
  }
  return { reached: 5, won: true };
}
function runs() {
  const out = Array.from({ length: RUNS }, (_, k) => oneRun(7000 + k));
  const at = (t) => out.filter((r) => r.reached >= t).length / RUNS;
  const lost = out.filter((r) => !r.won), where = (w) => lost.filter((r) => r.where === w).length;
  console.log(JSON.stringify({ runs: RUNS, "lost in an area": where("area"), "lost to a guardian": where("guardian"), "tier 2": pct(at(1)), "tier 3": pct(at(2)), "tier 4": pct(at(3)), "reached the Archive": pct(at(4)), "beat the Collector": pct(at(5)) }));
}

if (MODE === "runs" || MODE === "all") { console.log(`-- whole runs: ${RUNS}, ${EXPLORE} s an area, ${PER_AREA} items an area, camp fire ${pct(CAMP)}`); runs(); }
if (MODE === "areas" || MODE === "all") { console.log(`-- areas: ${RUNS} runs x ${SECONDS} s`); areas(); }
if (MODE === "elites" || MODE === "all") { console.log("-- elites: every foe crowned"); for (const e of ELITE_IDS) areas({ elite: e }); }
if (MODE === "foes" || MODE === "all") { console.log("-- foes: one kind at a time, most dangerous first"); foes(); }
if (MODE === "guardians" || MODE === "all") { console.log(`-- guardians: ${RUNS} fights`); guardians(); }
