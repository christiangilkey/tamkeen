// Adventure run sim: whole runs played by the computer, to tune the items (the owner's rule: battle numbers are tuned by
// simulation, and every change is simulated again). The plan's target (ADVENTURE-PLAN.md section 12): about half of
// first runs reach the Archive, and items at most roughly double a creature's damage by then.
//
// A run, as the game plays it (adventure.js newRun, areaDone, enterArea): an area of tier 1, 2 and 3 (RUN_TIERS; a door
// picks between two, here one at random), then the Archive and the Word Collector. In each area, as a careful first-time
// player: fight the nearest foe; whenever the letters cover a satchel (its real price), walk to it and open it (1 real
// card); after EXPLORE seconds (60 in the Archive), walk to the Waystone, answer its cards and beat the guardian. Between
// areas the run carries its items, relic, letters, fog clock and health exactly as the game does (each creature gets
// back a quarter of its health, adventure.js HEAL_BETWEEN).
//
//   node tools/game_sim/adventure-run-sim.mjs [runs = 40] [--explore 240] [--no-items] [--level 1] [--right 0.9]
//        [--set id=n,id=n]   (--set: change items' numbers for this run only, e.g. kettle=0.1)
//        [--finds]   (prototype adv_finds: guardian items, relics in secrets, the Fog altar, the cracked jar)
//        [--status]  (prototype adv_status: Full stop and Jumbled letters)
//        [--focus]   (prototype pve_focus: the focus shield while a move's card is open)
//        [--think 2] (seconds the player takes over each move's card; 0, the default: answered at once)
//        [--roles]   (prototype adv_foe_roles: far attackers and close-up attackers)
//        [--jump] [--dodge 0.7]  (prototype adv_jump: the jump, its items and test spots; --dodge: the share of a
//                    foe's low attacks the player jumps over, 0 = never jumps; jumper.mjs)
//        [--give id=n,id=n] [--relic id]  (the run begins with these items and this relic: to try one item's weight)
//        [--real]    (THE RULES EVERYONE PLAYS: every switch the game has released, read from web/js/prototype.js by
//                    real-rules.mjs: today the rebalanced moves and the card fights among them. Without it this sim
//                    plays the old rules it was first written for, and says so, so that older results can be made
//                    again. Tune nothing for players without --real. A flag above still switches its own thing on.)
//        [--no-roles] (with --real: far and close-up attackers off, whatever the switch says: the game before them)
//
// Prints: share of runs that reach the Archive and that beat the Word Collector, where runs end, items by the end, how
// much the items multiply damage and health by then, real cards per run, and minutes of play.

import * as AB from "../../web/js/game/advbattle.js";
import * as IT from "../../web/js/game/advitems.js";
import * as CH from "../../web/js/game/advchests.js";
import * as A from "../../web/js/game/adventure.js";
import { AREAS as AREA_ROWS, AREA_IDS } from "../../web/js/game/advareas.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { jumper } from "./jumper.mjs";
import { startRules, rulesLine, oldRulesNote, answerCard } from "./real-rules.mjs";

const args = process.argv.slice(2);
const flag = (name, dflt = null) => { const i = args.indexOf(name); if (i < 0) return dflt; const v = args[i + 1]; args.splice(i, 2); return v; };
const bool = (name) => { const i = args.indexOf(name); if (i < 0) return false; args.splice(i, 1); return true; };
const EXPLORE = Number(flag("--explore", 240)), LEVEL = Number(flag("--level", 1)), RIGHT = Number(flag("--right", 0.9));
const SETS = flag("--set", "");
const GIVE = flag("--give", ""), GIVE_RELIC = flag("--relic", ""); // (the run begins with these: --give thunder_clog=1,skipping_stone=1 --relic wayfarers_whistle)
const NO_ITEMS = bool("--no-items"), QUIET = bool("--quiet");
const SKIP_CHESTS = String(flag("--skip-chest", "")).split(",").filter(Boolean); // (chest kinds the player leaves shut: big, vault, cart, cloaked)
const SATCHELS_ONLY = bool("--satchels-only"); // (the old player: walks to satchels only, never the big chest, vault, cart or a found cloaked chest)
const FINDS = bool("--finds"); // (prototype "adv_finds": every item can be found)
const STATUS = bool("--status"); // (prototype "adv_status": Full stop and Jumbled letters in the pools)
const FOCUS = bool("--focus"); // (prototype "pve_focus")
const ROLES = bool("--roles"); // (prototype "adv_foe_roles": far attackers and close-up attackers)
const REAL = bool("--real"), NO_ROLES = bool("--no-roles"); // (the rules everyone plays: real-rules.mjs)
const DODGE = flag("--dodge", null); // (prototype "adv_jump" on, and the share of low attacks the player jumps: 0 never, 0.7 most; jumper.mjs)
const JUMP = bool("--jump") || DODGE != null;
IT.forceProto("adv_jump", JUMP);
const HIGH = bool("--high"); // (prototype "adv_high_ground": hills in Willow falls and Stormwatch tarn, the Ivy mitts and the Wayfarers' rope; it needs --jump or --dodge)
IT.forceProto("adv_high_ground", HIGH);
const FLOORS = bool("--floors"); // (prototype "adv_floors": Echo mines has a second floor; the player takes the stairs for what lies on the other floor)
const THINK = Number(flag("--think", "0")) || 0;
IT.forceProto("adv_status", STATUS);
const BREAK = bool("--break"); // (prototype "breakable_props": attacks break rocks and trees and fly on)
bool("--no-camp"); // (gone: health between areas is now the game's own rule, adventure.js areaDone)
const DEEP = flag("--deep", ""); // (the long run: after tier 3 one deep area, tier 4, then the Archive: --deep mines)
const TIERS = A.RUN_TIERS + (DEEP ? 1 : 0); // the short run: tiers 1, 2 and 3, then the Archive (stop TIERS + 1)
const inTier = (t) => AREA_IDS.filter((id) => AREA_ROWS[id].tier === t);
const CAP = Number(flag("--cap", 300)); // (seconds past EXPLORE before an area counts as timed out)
const FROM = Number(flag("--from", 0)); // (the first run's number: batches of one long simulation side by side, --from 0, --from 25, ...)
const RUNS = Number(args[0]) || 40, DT = 1 / 30, MAX_AREA_S = EXPLORE + CAP;
for (const kv of SETS.split(",").filter(Boolean)) { const [id, n] = kv.split("="); const it = IT.itemById(id); if (it) it.n = Number(n); }

const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const dist = (p, q) => Math.hypot(q.x - p.x, q.y - p.y);
const me = (a) => a.inst.mine[a.inst.me];
/** Whether a creature stands half inside a prop or a wall (its foot box doesn't fit, so none of its steps can): a sign
 * of a push that didn't check the whole foot box. Counted as "wedged" in the results. */
const picking = (near) => !!near && (near.kind === "cart-pick" || near.kind === "pick"); // (a cart showing its three; "pick" in the areas team's next advbattle)
// (a puzzle chest, `loot: false`: word stones, the lantern chain, costs a card and gives no item or letters; left shut)
const wanted = (kind) => (SATCHELS_ONLY ? kind === "satchel" : CH.isChest({ kind }) && !SKIP_CHESTS.includes(kind) && (CH.CHEST_KINDS[kind] || {}).loot !== false);
const wedged = (a, c) => { const G = a.inst.ground, M = a.inst.map, W = { type: c.type, species: c.species };
  return [[-6, -4], [5.99, -4], [-6, 3.99], [5.99, 3.99]].some(([dx, dy]) => !G.canStand(M, c.x + dx, c.y + dy, W)); };

/** Answer a seal of real cards as a player does: one every ~7 s (never under the 1 s rule), right or wrong. */
function answerSeal(a, clock, events) {
  for (let i = 0; i < 40 && a.seal; i++) {
    clock.ms += 7000;
    for (const e of AB.sealAnswer(a, { redo: false, correct: true }, clock.ms)) events.push(e);
    if (a.seal && a.seal.got >= a.seal.need) break;
  }
  AB.closeSeal(a);
}

/** The switches an area starts with: this sim's flags alone, or with --real everything released and the flags on top. */
const RULES = startRules(REAL, { breakProps: BREAK, finds: FINDS, focus: FOCUS, roles: ROLES, jump: JUMP, high: HIGH, floors: FLOORS }, NO_ROLES ? ["roles"] : []);
oldRulesNote(REAL);

/** One area played (the run's own area, its own seed); the run moves on as the game's does (adventure.js areaDone). */
function playArea(team, run, clock, stats) {
  const seed = A.areaSeed(run), rand = rng(seed);
  const explore = run.area === "archive" ? 60 : EXPLORE;
  const a = AB.newArea({ area: run.area, team, cards: 400, ask, rand, seed, auto: true, level: LEVEL, run: JSON.parse(JSON.stringify(run)), ...RULES });
  const r = rng(seed * 7 + 1);
  const hops = jumper(Number(DODGE) || 0, rng(seed * 11 + 5));
  let goal = null, t = 0, ownAi = null, lastGoal = null, sentAt = -9;
  const steps = Math.round(MAX_AREA_S / DT);
  for (let i = 0; i < steps && !a.over; i++) {
    t += DT;
    const m = me(a);
    if (!m) break;
    if (i % 15 === 0) {
      // what to walk to: an affordable chest (any kind the player can see), the Waystone once it is time, else the
      // nearest foe; a cart opened shows three and the player takes the first (they're of one tier)
      const near = AB.nearThing(a);
      if (picking(near)) for (const e of AB.pickCart(a, near.thing, near.choices[0])) note(e, stats);
      else if (near && near.can && !a.seal && (wanted(near.kind) || (near.kind === "waystone" && t >= explore))) {
        if (AB.openSeal(a, near.thing).ok) {
          const ev = []; answerSeal(a, clock, ev); for (const e of ev) note(e, stats);
          const cart = ev.find((e) => e.kind === "cart" || e.kind === "offer"); // ("offer" in the areas team's next advbattle)
          if (cart) for (const e of AB.pickCart(a, cart.thing, cart.choices[0])) note(e, stats);
        }
      }
      goal = null;
      const myFloor = AB.floorOf(a, m), here = (x) => !a.floors || AB.floorOf(a, x) === myFloor; // (prototype adv_floors: what is on the creature's own floor)
      const allThings = (a.things || []).filter((x) => !x.hidden), things = allThings.filter(here);
      if (a.phase === "explore") {
        const fog = A.fogOf(a.run.minutes, a.level, a.run.cleared), mult = IT.costMult(a.run.items); // the real prices
        const open = (x) => CH.choosing(x) || (!x.open && wanted(x.kind) && CH.seen(x) && a.run.letters >= CH.priceOf(x, fog, mult).letters);
        const chest = things.filter(open).sort((p, q) => dist(p, m) - dist(q, m))[0];
        const away = a.floors ? allThings.filter((x) => !here(x) && open(x))[0] : null; // (a chest it can pay for on the other floor)
        if (t >= explore) goal = things.find((x) => x.kind === "waystone" && !x.awake) || (a.floors && myFloor !== 0 ? AB.stairsFrom(a, m) : null);
        else if (!chest && away) goal = AB.stairsFrom(a, m);
        else if (chest && (AB.nearThing(a) ? AB.nearThing(a).can || picking(AB.nearThing(a)) : true)) goal = chest;
      }
      // the nearest foe, but not one hovering where the creature can't stand (a flier over a wall: nothing reaches it) while
      // another can be fought
      const foes = a.foes.filter((x) => !x.leave && here(x)).sort((p, q) => dist(p, m) - dist(q, m));
      const foe = foes.find((x) => a.inst.ground.canStand(a.inst.map, x.x, x.y, { type: m.type, species: m.species })) || foes[0];
      if (!goal && foe) goal = foe;
      // a new goal goes at once; the same one again once a second (sent every 0.25 s, each new route reset the game's own
      // stuck count, and in a river current the creature turned back and forth on the spot)
      if (goal && (goal !== lastGoal || !a.inst.ctl.me.dest || t - sentAt >= 1)) { AB.input(a, { goTo: { x: goal.x, y: goal.y } }); sentAt = t; }
      lastGoal = goal;
    }
    // Heading for the Waystone, the player walks there: the computer's own play for the player's creature (auto, livebattle
    // ai.me) chases its foe, and one it can't reach (across lava or water) held it short of the Waystone for good. Back on
    // for the guardian.
    const toStone = a.phase === "explore" && t >= explore;
    if (toStone && a.inst.ai.me) { ownAi = a.inst.ai.me; a.inst.ai.me = null; } else if (!toStone && ownAi && !a.inst.ai.me) a.inst.ai.me = ownAi;
    if (i % 20 === 0 && a.engaged) AB.input(a, { attack: m.moves[0] });
    const read = answerCard(AB, a, { right: RIGHT, think: THINK, rand: r }); // (the card fights: the area stands still while a card is read)
    if (read) stats.readS = (stats.readS || 0) + read;
    else if (a.inst.quiz && a.inst.quiz.total - a.inst.quiz.timeLeft >= THINK - 1e-9) AB.answer(a, r() < RIGHT ? a.inst.quiz.q.answer : (a.inst.quiz.q.answer + 1) % 4);
    if (a.inst.aiming) AB.fire(a);
    if (a.ist && a.ist.relic && IT.relicWait(a.ist, a.inst.time) === 0 && m.hp < m.max * 0.4 && AB.useRelic) AB.useRelic(a);
    const was = !m.fainted && !a.jump && wedged(a, m); // (in the air it is over the fence or the rock it passes, not wedged in it)
    hops.tick(a, (x) => AB.input(x, { jump: true }));
    for (const e of AB.step(a, DT)) note(e, stats);
    if (!was && !m.fainted && !a.jump && wedged(a, m)) stats.wedged = (stats.wedged || 0) + 1;
  }
  A.areaDone(run, AB.result(a)); // (items, letters, relic, cards, foes, the clock; health: each gets back a quarter)
  return { won: !!a.won, timedOut: !a.over, a };
}

function note(e, stats) {
  if (e.kind === "item") { stats.pickups++; const it = IT.itemById(e.item); if (it && stats.tiers) stats.tiers[it.tier] = (stats.tiers[it.tier] || 0) + 1; }
  if (e.kind === "guardian-item") stats.guardianItems++;
  if (e.kind === "relic") stats.relics++;
  if (e.kind === "card") stats.cards++;
  if (e.kind === "capsule") { stats.capsules++; stats.capLetters += e.n || 0; } // (letter capsules, advcapsule.js)
  if (e.kind === "floor") { stats.floorChanges = (stats.floorChanges || 0) + 1; if (e.by === "drop") stats.drops = (stats.drops || 0) + 1; } // (prototype adv_floors)
}

/** One whole run, as the game plays it: an area of each tier (a door picks between two; here one at random), then the
 *  Archive and the Word Collector. endedAt: the stop the run ended at (0-2 the tiers, 3 the Archive, 4 = won). */
function playRun(k) {
  const rand = rng(5000 + k);
  const team = fighters(null, wildTeam(rand, 3));
  const base = team.map((f) => ({ max: f.max, atk: f.atk, def: f.def, spd: f.spd }));
  const pick = (t) => { const ids = inTier(t); return ids[Math.floor(rand() * ids.length)]; };
  const run = A.newRun({ seed: 5000 + k, level: LEVEL, first: pick(1) });
  const clock = { ms: 1e12 };
  const stats = { pickups: 0, guardianItems: 0, relics: 0, tiers: {}, cards: 0, capsules: 0, capLetters: 0, endedAt: TIERS + 1, timedOut: 0, wedged: 0, hpIn: [] };
  for (let n = 0; n <= TIERS; n++) {
    if (n > 0) A.enterArea(run, n < TIERS ? (DEEP && n === TIERS - 1 ? DEEP : pick(n + 1)) : "archive");
    if (NO_ITEMS) { run.items = {}; run.relic = null; }
    if (n === 0) { for (const kv of String(GIVE).split(",").filter(Boolean)) { const [id, c] = kv.split("="); if (IT.itemById(id)) run.items[id] = Number(c) || 1; } if (GIVE_RELIC && IT.relicById(GIVE_RELIC)) run.relic = GIVE_RELIC; }
    stats.hpIn.push(run.hp.length ? run.hp.reduce((x, y) => x + y, 0) / run.hp.length : 1);
    const { won, timedOut, a: last } = playArea(team, run, clock, stats);
    if (!won) { stats.endedAt = n; stats.timedOut += timedOut ? 1 : 0; if (timedOut) stats.stuckIn = `run ${k}: ${run.area} (${last.phase}${last.things.some((x) => x.kind === "waystone" && x.awake) ? ", stone awake" : ""}, ${Math.round(dist(me(last), last.things.find((x) => x.kind === "waystone")))} px off)`; break; }
  }
  const s0 = base[0], s1 = IT.applyItems(s0, run.items, run);
  return { ...stats, reached: stats.endedAt >= TIERS, won: stats.endedAt > TIERS, items: IT.itemCount(run.items), minutes: run.minutes,
           letters: run.letters, atkX: s1.atk / s0.atk, hpX: s1.max / s0.max, held: run.items };
}

const ONLY = flag("--only", ""); // (one run by its number, as "ran out of time in" names it)
const runs = ONLY !== "" ? [playRun(Number(ONLY))] : Array.from({ length: RUNS }, (_, k) => playRun(FROM + k));
const avg = (f) => runs.reduce((s, r) => s + f(r), 0) / runs.length;
const pct = (x) => `${Math.round(x * 100)}%`;
const ends = Array.from({ length: TIERS + 2 }, (_, n) => runs.filter((r) => r.endedAt === n).length);
if (REAL) console.log(`Rules: as everyone plays (${rulesLine(RULES)}), think ${THINK} s a card`);
console.log(`Adventure run sim: ${RUNS} runs, tiers 1-${TIERS} then the Archive, level ${LEVEL}, explore ${EXPLORE} s, right ${RIGHT}${GIVE ? `, given ${GIVE}` : ""}${GIVE_RELIC ? `, relic ${GIVE_RELIC}` : ""}${JUMP ? `, prototype adv_jump ON, jumps ${Number(DODGE) || 0} of the low attacks` : ""}${NO_ITEMS ? ", NO ITEMS" : ""}${SETS ? `, set ${SETS}` : ""}`);
console.log(JSON.stringify({
  "reach the Archive": pct(avg((r) => (r.reached ? 1 : 0))),
  "beat the Word Collector": pct(avg((r) => (r.won ? 1 : 0))),
  "runs ending in tier 1, 2, 3, the Archive (or won)": ends.join(" / "),
  "ran out of time": runs.reduce((s, r) => s + r.timedOut, 0),
  "wedged (pushed half into a prop)": runs.reduce((s, r) => s + r.wedged, 0),
  "items by the end": avg((r) => r.items).toFixed(1),
  "attack x": avg((r) => r.atkX).toFixed(2),
  "health x": avg((r) => r.hpX).toFixed(2),
  "real cards a run": avg((r) => r.cards).toFixed(0),
  "letter capsules opened a run": avg((r) => r.capsules).toFixed(1),
  "letters from capsules a run": avg((r) => r.capLetters).toFixed(0),
  "minutes played": avg((r) => r.minutes).toFixed(1),
  ...(REAL ? { "minutes with the cards' reading time": avg((r) => r.minutes + (r.readS || 0) / 60).toFixed(1) } : {}), // (the card fights: the area stands still while a card is read)
  ...(FLOORS ? { "changes of floor a run": avg((r) => r.floorChanges || 0).toFixed(1) } : {}),
  ...(FINDS ? { "guardian items a run": avg((r) => r.guardianItems).toFixed(2), "relics found a run": avg((r) => r.relics).toFixed(2),
    "Guardian / Fog-touched / Echo items a run": ["guardian", "fog", "echo"].map((t) => avg((r) => r.tiers[t] || 0).toFixed(2)).join(" / ") } : {}),
}));
if (runs.some((r) => r.stuckIn)) console.log("ran out of time in:", runs.filter((r) => r.stuckIn).map((r) => r.stuckIn).join(", "));
if (!QUIET) {
  const tally = {};
  for (const r of runs) for (const [id, n] of Object.entries(r.held)) tally[id] = (tally[id] || 0) + n;
  console.log("items held at the end, all runs:", Object.entries(tally).sort((p, q) => q[1] - p[1]).map(([id, n]) => `${id} ${n}`).join(", "));
}
