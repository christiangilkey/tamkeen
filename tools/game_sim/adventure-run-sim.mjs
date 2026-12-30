// Adventure run sim: whole runs played by the computer, to tune the items (the owner's rule: battle numbers are tuned by
// simulation, and every change is simulated again). The plan's target (ADVENTURE-PLAN.md section 12): about half of
// first runs reach the Archive, and items at most roughly double a creature's damage by then.
//
// A run, as the game plays it (adventure.js newRun, areaDone, enterArea): an area of tier 1, 2, 3 and 4 (advareas.js RUN_STAGES; a door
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
//        [--foes2] [--bosses2] [--minis]  (prototypes adv_foes_new, adv_bosses_new, adv_minibosses: the new foes, bosses and mini bosses)
//        [--keys]    (with --minis: a player who goes after each area's mini boss, then takes its key to the place it opens)
//        [--looks]   (prototype adv_looks: an area with two looks wears the second one too)
//        [--levelart] (prototype adv_level_art: the levels' own drawn ground and props)
//        [--all]     (every piece of the big update at once: --finishers --combos --ups --foes2 --bosses2 --minis --keys --crew --big --secrets2 --shops)
//        [--ideas]   (prototype adv_boss_ideas: the guardians with one idea each)  [--fair]   (adv_fair_warnings)
//        [--roles]   (prototype adv_foe_roles: far attackers and close-up attackers)
//        [--jump] [--dodge 0.7]  (prototype adv_jump: the jump, its items and test spots; --dodge: the share of a
//                    foe's low attacks the player jumps over, 0 = never jumps; jumper.mjs)
//        [--give id=n,id=n] [--relic id]  (the run begins with these items and this relic: to try one item's weight)
//        [--real]    (THE RULES EVERYONE PLAYS: every switch the game has released, read from web/js/prototype.js by
//                    real-rules.mjs: today the rebalanced moves and the card fights among them. Without it this sim
//                    plays the old rules it was first written for, and says so, so that older results can be made
//                    again. Tune nothing for players without --real. A flag above still switches its own thing on.)
//        [--no-roles] (with --real: far and close-up attackers off, whatever the switch says: the game before them)
//        [--no-places] (with --real: the bosses met at their Waystones, as the player here cannot walk into a boss's own place)
//        [--far]     (enemies strewn over the area and more with the clock, as before advnear.js)
//        [--vitals]  (two more lines: what still tells players apart by the real rules, where nearly every run is won:
//                    the team's health lost a minute, hits taken, how often a creature faints, letters and foes beaten
//                    a minute, low attacks jumped and not; then the same for each area the runs passed through)
//        [--mash]    (prototype adv_jump on, and a player who presses Jump on every step without looking: jumper.mjs)
//        [--clumsy 0.5] (a clumsy player, c from 0 to 1. It reacts late: half of c of its decisions to walk somewhere
//                    are put off half a second (at 0.5, a quarter of them). It takes a wrong turn now and then: a
//                    fifth of c of them are half a second to a second of walking somewhere beside the point. And it
//                    mistimes its jumps: each is pressed up to 0.35 s x c early or late, so some are over before the
//                    attack lands and some come too late (jumper.mjs). The default player does none of this.)
//        [--side-pools] (the jump's and the hills' items in the ordinary item pools, none beside a satchel: the way
//                    they were first tried) [--side 0.15] (the chance of one beside a satchel: advitems.js SIDE)
//        [--big]     (prototype adv_big_areas: a bigger first area. The player doesn't know where the Waystone is: once it
//                    is time, it walks from spot to spot until the stone is in the picture, going by what a player sees:
//                    the road stones, the Muffle's word, the hum, the light. "seconds to find the Waystone")
//        [--secrets2] (prototype adv_secrets_new, placed; the player walks past them, as it does past every secret)
//        [--shops]   (prototype adv_shops: after a guardian the player goes back to the stall and buys what it can pay for)
//        [--unstick] (a player who, no nearer the Waystone after 4 s of heading for it, jumps: toward it first, then
//                    each way round in turn. The default player never jumps to get anywhere, so one that a jump has carried
//                    to a spot no walk leaves, an islet or a fenced corner, stands there until the area's time is
//                    up: "ran out of time". With this a run tells a spot only the sim's player is stuck in from one
//                    nothing leaves.)
//        [--crew] [--crew-give till,biel] [--crew-most 2] (prototype adv_crew: Muffles to find and free, 5 cards each, who help
//                    in the fights; --crew-give: they walk with the run from its start; --crew-most: how many at once;
//                    --crew-set floor=0.4,biel.share=0.05: its numbers for this run only)
//        [--tune jump.tired=0.4,light.rest=3] [--starts] [--first wells] (for this run only, a number of the jump's own rule, advjump.js JUMP, or
//                    of the Lamplighter's wick's light, advitems.js LIGHT: to try a change before making it)
//
//        [--team 1]  (one creature, as a new player has; 3 by default)
//        [--danger 1.4/1.7/2,0.5,0.4] (this run only: how much harder foes hit by the areas done, more for each further creature in the team, and the most one blow may take: advbattle.js DANGER)
//        [--finishers] (prototype adv_finishers: attacks cost no card, a worn-down foe's finishing move does; advcombat.js)
//        [--combos]  (prototype adv_combos: chain effects; with --study, how often each went off)
//        [--fin group=0,breakCards=4] (for this run only, numbers of advcombat.js FIN: to try one option against another)
//        [--fin spawn=2.4,breakCards=3]   (this run only: numbers of advcombat.js FIN)
//        [--held] [--take 0.5]   (prototype adv_card_moments: a held attack asks a card; how often this player answers it: 1 always, 0 always skips)
//        [--study]   (one more line: the cards a run and a minute, by what asked for them, and how long a run takes with
//                    the reading time, --think s a card in a fight and --read s a card at a chest or the Waystone (the
//                    same, unless given); the area stands still for both. The first thing to look at after any change
//                    to the fights: never let it drop without saying so.)
//
// Prints: share of runs that reach the Archive and that beat the Word Collector, where runs end, items by the end, how
// much the items multiply damage and health by then, real cards per run, and minutes of play.

import { PLAN, READY } from "./plans.mjs";
import * as AB from "../../web/js/game/advbattle.js";
import * as IT from "../../web/js/game/advitems.js";
import * as CH from "../../web/js/game/advchests.js";
import * as A from "../../web/js/game/adventure.js";
import { FIN } from "../../web/js/game/advcombat.js";
import { AREAS as AREA_ROWS, AREA_IDS } from "../../web/js/game/advareas.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { moveById } from "../../web/js/game/data.js";
import { JUMP as JUMP_RULE } from "../../web/js/game/advjump.js";
import * as CW from "../../web/js/game/advcrew.js";
import { FOES } from "../../web/js/game/advfoes.js";
import { hasKey } from "../../web/js/game/advminiboss.js";
import { LOCK_LINES } from "../../web/js/game/advlocks.js";
import { jumper } from "./jumper.mjs";
import { seeker } from "./seeker.mjs";
import { startRules, rulesLine, oldRulesNote, answerCard } from "./real-rules.mjs";

const args = process.argv.slice(2);
const flag = (name, dflt = null) => { const i = args.indexOf(name); if (i < 0) return dflt; const v = args[i + 1]; args.splice(i, 2); return v; };
if (args.includes("--all")) args.splice(args.indexOf("--all"), 1, "--finishers", "--combos", "--ups", "--foes2", "--bosses2", "--minis", "--keys", "--crew", "--big", "--secrets2", "--shops", "--held");
const bool = (name) => { const i = args.indexOf(name); if (i < 0) return false; args.splice(i, 1); return true; };
const EXPLORE = Number(flag("--explore", 240)), LEVEL = Number(flag("--level", 1)), RIGHT = Number(flag("--right", 0.9));
const SETS = flag("--set", "");
const GIVE = flag("--give", ""), GIVE_RELIC = flag("--relic", ""); // (the run begins with these: --give thunder_clog=1,skipping_stone=1 --relic wayfarers_whistle)
{ const ease = String(flag("--ease", "") || ""); if (ease) AB.DANGER.ease = ease.split("/").map(Number); } // (--ease 1.1/1.2/2: the same for a creature alone)
{ const all = Number(flag("--harm", "")); if (all > 0) AB.DANGER.all = all; } // (--harm 0.75: the share of all damage the player takes, DANGER.all)
{ const [by, team, most] = String(flag("--danger", "")).split(","); if (by) Object.assign(AB.DANGER, { by: by.split("/").map(Number) }, team ? { team: Number(team) } : {}, most ? { most: Number(most) } : {}); } // (this run only: --danger 1,0,9 is the game before 2026-12-30)
const TEAM = Math.max(1, Math.min(3, Number(flag("--team", 3)) || 3)); // (how many creatures walk the run: a new player has one)
const NO_ITEMS = bool("--no-items"), QUIET = bool("--quiet");
const SKIP_CHESTS = String(flag("--skip-chest", "")).split(",").filter(Boolean); // (chest kinds the player leaves shut: big, vault, cart, cloaked)
const SATCHELS_ONLY = bool("--satchels-only"); // (the old player: walks to satchels only, never the big chest, vault, cart or a found cloaked chest)
const FINDS = bool("--finds"); // (prototype "adv_finds": every item can be found)
const HELD = bool("--held"), TAKE = Math.max(0, Math.min(1, Number(flag("--take", "1")))); // (prototype "adv_card_moments": a held attack asks a card)
const STATUS = bool("--status"); // (prototype "adv_status": Full stop and Jumbled letters in the pools)
const FOCUS = bool("--focus"); // (prototype "pve_focus")
const ROLES = bool("--roles"); // (prototype "adv_foe_roles": far attackers and close-up attackers)
const REAL = bool("--real"), NO_ROLES = bool("--no-roles"); // (the rules everyone plays: real-rules.mjs)
const DODGE = flag("--dodge", null); // (prototype "adv_jump" on, and the share of low attacks the player jumps: 0 never, 0.7 most; jumper.mjs)
const TRICKS_ON = !bool("--no-tricks"), MASH = bool("--mash"), CLUMSY = Math.max(0, Math.min(1, Number(flag("--clumsy", "0")) || 0)), VITALS = bool("--vitals");
const SIDE_POOLS = bool("--side-pools"), SIDE_CHANCE = flag("--side", null), UNSTICK = bool("--unstick");
const JUMP = bool("--jump") || DODGE != null || MASH;
IT.forceProto("adv_jump", JUMP);
const HIGH = bool("--high"); // (prototype "adv_high_ground": hills in Willow falls and Stormwatch tarn, the Ivy mitts and the Wayfarers' rope; it needs --jump or --dodge)
IT.forceProto("adv_high_ground", HIGH);
if (SIDE_POOLS) { for (const it of IT.ITEMS) if (it.side) it.side = false; } // (this run only: found as any other item of their tier)
if (SIDE_CHANCE != null) IT.SIDE.chance = Number(SIDE_CHANCE) || 0;
for (const kv of String(flag("--tune", "")).split(",").filter(Boolean)) { // (this run only)
  const [key, val] = kv.split("="), [what, k] = key.split("."), row = what === "jump" ? JUMP_RULE : what === "light" ? IT.LIGHT : null;
  if (!row || !(k in row) || !Number.isFinite(Number(val))) throw new Error(`--tune: no such number: ${kv}`);
  row[k] = Number(val);
}
const FLOORS = bool("--floors"); // (prototype "adv_floors": Echo mines has a second floor; the player takes the stairs for what lies on the other floor)
const LEVEL_ART = bool("--levelart"); // (prototype "adv_level_art": the levels' own drawn ground and props, whose footing is their own)
const BIG = bool("--big"), SECRETS2 = bool("--secrets2"), SHOPS = bool("--shops"); // (prototypes "adv_big_areas", "adv_secrets_new", "adv_shops")
IT.forceProto("adv_shops", SHOPS);
const THINK = Number(flag("--think", "0")) || 0;
const CREW_GIVE = CW.cleanCrew(String(flag("--crew-give", "")).split(","), 9), CREW_ON = bool("--crew") || CREW_GIVE.length > 0; // (prototype "adv_crew")
CW.CREW.most = Number(flag("--crew-most", CW.CREW.most));
for (const kv of String(flag("--crew-set", "")).split(",").filter(Boolean)) { // (this run only)
  const [key, val] = kv.split("="), [who, k] = key.includes(".") ? key.split(".") : [null, key], row = who ? CW.KINDS[who] : CW.CREW;
  if (!row || !(k in row) || !Number.isFinite(Number(val))) throw new Error(`--crew-set: no such number: ${kv}`);
  row[k] = Number(val);
}
IT.forceProto("adv_status", STATUS);
const UPS = bool("--ups"); // (prototype "adv_move_ups": the four upgrades in the pools, on the attack used last)
const COMBOS = bool("--combos"); // (prototype "adv_combos"; read once: reading a flag takes it off the list, and it was read twice, so the chain effects never came on here)
IT.forceProto("adv_move_ups", UPS); IT.forceProto("adv_combos", COMBOS);
for (const kv of String(flag("--fin", "")).split(",").filter(Boolean)) { // (this run only: --fin spawn=2.4)
  const [k, val] = kv.split("=");
  if (!(k in FIN) || !Number.isFinite(Number(val))) throw new Error(`--fin: no such number: ${kv}`);
  FIN[k] = Number(val);
}
const FINISH = bool("--finishers"), STUDY = bool("--study"), READ = Number(flag("--read", THINK)) || THINK; // (prototype "adv_finishers")
for (const kv of String(flag("--fin", "")).split(",").filter(Boolean)) { // (this run only)
  const [k, val] = kv.split("=");
  if (!(k in FIN)) throw new Error(`--fin: no such number: ${kv}`);
  FIN[k] = typeof FIN[k] === "boolean" ? val === "true" || val === "1" : Array.isArray(FIN[k]) ? val.split("/").map(Number) : Number(val);
}
const BREAK = bool("--break"); // (prototype "breakable_props": attacks break rocks and trees and fly on)
bool("--no-camp"); // (gone: health between areas is now the game's own rule, adventure.js areaDone)
const TIERS = Math.max(2, Number(flag("--stages", A.RUN_STAGES)) || A.RUN_STAGES) - 1; // (the zones before the Archive; --stages 4: the run as it was before 2026-12-30)
const STARTS = bool("--starts"); // (prototype "adv_starts": the new first areas can start a run too; without it they are left out, as in the game with the switch off)
const FIRST = flag("--first", ""); // (every run starts in this area: --starts --first wells, to measure one first area)
const inTier = (t) => AREA_IDS.filter((id) => AREA_ROWS[id].tier === t && (STARTS || AREA_ROWS[id].flag !== "adv_starts"));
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
const NEW_FOES = bool("--foes2"), NEW_BOSSES = bool("--bosses2"), MINIS = bool("--minis"), KEYS = bool("--keys"); // (prototypes adv_foes_new, adv_bosses_new, adv_minibosses)
const RULES = startRules(REAL, { breakProps: BREAK, finds: FINDS, focus: FOCUS, roles: ROLES, jump: JUMP, high: HIGH, floors: FLOORS, levelArt: LEVEL_ART, big: BIG, secrets2: SECRETS2, shops: SHOPS, finish: FINISH, combos: COMBOS, moveUps: UPS, cardMoments: HELD, foesNew: NEW_FOES, bossesNew: NEW_BOSSES, minibosses: MINIS, keys: MINIS, crew: CREW_ON, looks: bool("--looks"), bossIdeas: bool("--ideas"), fairWarn: bool("--fair"), moments: STARTS && !bool("--no-moments") }, [...(NO_ROLES ? ["roles"] : []), ...(bool("--no-places") ? ["places", "isle"] : [])]);
if (bool("--far")) RULES.near = false;
oldRulesNote(REAL);

/** --keys: where to go for the area's mini boss, then for the place its key opens; null when there is neither (or two
 * minutes of trying didn't do it). Another floor: the way in that leads there. */
function keyGoal(a, m, here, stats) {
  const foe = a.foes.find((f) => (FOES[f.kind] || {}).mini && !f.leave), place = a.things.find((x) => !x.open && !x.hidden && (x.keyId || (x.key && x.secret)) && hasKey(a.run, x.keyId || x.key));
  const x = place || foe;
  if (!x || (x.sought = (x.sought || 0) + 0.5) > 120) return null;
  stats.keyS = (stats.keyS || 0) + 0.5; // (looked at every half second)
  if (here(x)) return place ? { x: x.x, y: x.y + 14 } : x;
  const up = AB.floorOf(a, m) === 0, to = up ? x : m, end = (l) => dist(l.down, to), l = a.floors.links.filter((q) => q.kind === "stairs").sort((p, q) => end(p) - end(q))[0];
  return l ? (up ? l.up : l.down) : null;
}

/** One area played (the run's own area, its own seed); the run moves on as the game's does (adventure.js areaDone). */
function playArea(team, run, clock, stats) {
  const seed = A.areaSeed(run), rand = rng(seed);
  const explore = run.area === "archive" ? 60 : EXPLORE;
  const a = AB.newArea({ area: run.area, team, cards: 400, ask, rand, seed, auto: true, level: LEVEL, run: JSON.parse(JSON.stringify(run)), ...RULES, ...(SHOPS ? { roads: () => [{ area: "ember" }] } : {}) }); // (--shops: roads rise as in the game, so the area stays open after the guardian)
  const r = rng(seed * 7 + 1);
  const hops = jumper(Number(DODGE) || 0, rng(seed * 11 + 5), { mash: MASH, clumsy: CLUMSY });
  const cl = CLUMSY ? rng(seed * 13 + 3) : null; // (--clumsy: its own dice, so the default player's are untouched)
  const v = VITALS ? vitalsOf(stats, run.area) : null, lows = new Set();
  const dice = rng(seed * 19 + 21); // (--take: its own, so nothing else about a run changes)
  let goal = null, t = 0, ownAi = null, lastGoal = null, sentAt = -9, astray = 0, still = null, gAt = null;
  const steps = Math.round(MAX_AREA_S / DT);
  const hunt = a.world ? seeker(a, rng(seed * 17 + 9)) : null; // (--big)
  for (let i = 0; i < steps && !a.over; i++) {
    t += DT;
    const m = me(a);
    if (!m) break;
    if (i % 15 === 0) {
      // what to walk to: an affordable chest (any kind the player can see), the Waystone once it is time, else the
      // nearest foe; a cart opened shows three and the player takes the first (they're of one tier)
      const near = AB.nearThing(a);
      if (near && near.kind === "secret" && !near.info && !a.seal) for (const e of AB.pressSecret(a, near.key)) note(e, stats); // (prototype secret_buttons)
      else if (picking(near)) for (const e of AB.pickCart(a, near.thing, near.choices[0])) note(e, stats);
      else if (near && near.can && !a.seal && (wanted(near.kind) || near.kind === "crew" || (near.kind === "waystone" && t >= explore))) {
        if (AB.openSeal(a, near.thing).ok) {
          const ev = []; answerSeal(a, clock, ev); for (const e of ev) note(e, stats);
          const cart = ev.find((e) => e.kind === "cart" || e.kind === "offer"); // ("offer" in the areas team's next advbattle)
          if (cart) for (const e of AB.pickCart(a, cart.thing, cart.choices[0])) note(e, stats);
        }
      }
      goal = null;
      let kg = null;
      const myFloor = AB.floorOf(a, m), here = (x) => !a.floors || AB.floorOf(a, x) === myFloor; // (prototype adv_floors: what is on the creature's own floor)
      const allThings = (a.things || []).filter((x) => !x.hidden), things = allThings.filter(here);
      if (a.phase === "explore") {
        const fog = A.fogOf(a.run.minutes, a.level, a.run.cleared), mult = IT.costMult(a.run.items); // the real prices
        const open = (x) => CH.choosing(x) || (!x.open && wanted(x.kind) && CH.seen(x) && a.run.letters >= CH.priceOf(x, fog, mult).letters);
        const chest = things.filter(open).sort((p, q) => dist(p, m) - dist(q, m))[0];
        const away = a.floors ? allThings.filter((x) => !here(x) && open(x))[0] : null; // (a chest it can pay for on the other floor)
        if (t >= explore && hunt && !a.world.seen) goal = hunt.next(m);
        else if (t >= explore) goal = things.find((x) => x.kind === "waystone" && !x.awake) || (a.floors && myFloor !== 0 ? AB.stairsFrom(a, m) : null);
        else if (!chest && away) goal = AB.stairsFrom(a, m);
        else if (KEYS && (kg = keyGoal(a, m, here, stats))) goal = kg;
        else if (CREW_ON && things.some((x) => CW.isCrew(x) && !x.done && !(x.sought > 60) && a.crew.length < CW.CREW.most)) { // (--crew: a Muffle to free: its guards first, else stand by it)
          const x = things.filter((q) => CW.isCrew(q) && !q.done && !(q.sought > 60)).sort((p, q) => dist(p, m) - dist(q, m))[0];
          goal = a.foes.find((f) => f.guard === x.id && !f.leave) || x;
          stats.seekS = (stats.seekS || 0) + 0.5; // (looked at every half second)
          x.sought = (x.sought || 0) + 0.5; // (a minute of trying, and the player lets it be)
        } else if (chest && (AB.nearThing(a) ? AB.nearThing(a).can || picking(AB.nearThing(a)) : true)) goal = chest;
      }
      if (SHOPS && !a.shop && a.phase === "cleared" && !a.over) { AB.quit(a); break; }
      if (SHOPS && a.shop && a.phase === "cleared" && !a.endAt) { // (back to the stall, then on by the nearest door)
        const buy = (near && near.kind === "stall" ? near.wares : []).find((w) => !w.sold && w.letters <= a.run.letters && (w.id !== "soup" || a.inst.mine.some((x) => x.hp < x.max * 0.7)));
        if (buy && !a.seal && AB.openWare(a, near.thing, buy.id).ok) { const ev = []; answerSeal(a, clock, ev); for (const e of ev) { note(e, stats); if (e.kind === "shop-sold") { stats.bought = (stats.bought || 0) + 1; stats.soldIds = [...(stats.soldIds || []), e.ware]; } } }
        const atStall = near && near.kind === "stall";
        if (atStall && !buy) a.leftShop = true;
        goal = a.leftShop || !a.shop.up || t > MAX_AREA_S - 60 ? null : a.shop;
        if (a.leftShop || !goal) AB.quit(a); // (a door is taken: the area ends won)
      }
      // the nearest foe, but not one hovering where the creature can't stand (a flier over a wall: nothing reaches it) while
      // another can be fought
      const foes = a.foes.filter((x) => !x.leave && here(x)).sort((p, q) => dist(p, m) - dist(q, m));
      const foe = foes.find((x) => a.inst.ground.canStand(a.inst.map, x.x, x.y, { type: m.type, species: m.species })) || foes[0];
      if (!goal && foe) goal = foe;
      // a new goal goes at once; the same one again once a second (sent every 0.25 s, each new route reset the game's own
      // stuck count, and in a river current the creature turned back and forth on the spot)
      const late = !!cl && cl() < 0.5 * CLUMSY; // (--clumsy: this decision is put off to the next, half a second on)
      if (goal && astray <= 0 && !late && (goal !== lastGoal || !a.inst.ctl.me.dest || t - sentAt >= 1)) { AB.input(a, { goTo: { x: goal.x, y: goal.y } }); sentAt = t; }
      if (!late) lastGoal = goal;
      if (UNSTICK && a.jumpOn && goal && goal.kind === "waystone" && !a.seal) { // (--unstick: no nearer after 4 s: a jump, each way in turn)
        const d = dist(m, goal);
        if (!still || d < still.d - 16) still = { d, t, k: still ? still.k : 0 };
        else if (t - still.t >= 4) { still.way = Math.atan2(goal.y - m.y, goal.x - m.x) + (still.k++ * Math.PI) / 4; still.until = t + 1.2; still.t = t - 2.5; stats.unstuck = (stats.unstuck || 0) + 1; }
      }
      if (cl && astray <= 0 && !a.seal && cl() < 0.2 * CLUMSY) { // (--clumsy: a wrong turn, 0.5 to 1 s of it)
        astray = 15 + Math.floor(cl() * 15);
        const ang = cl() * Math.PI * 2, far = 50 + cl() * 70;
        AB.input(a, { goTo: { x: m.x + Math.cos(ang) * far, y: m.y + Math.sin(ang) * far } });
        lastGoal = null;
      }
    }
    if (astray > 0) astray--;
    // Heading for the Waystone, the player walks there: the computer's own play for the player's creature (auto, livebattle
    // ai.me) chases its foe, and one it can't reach (across lava or water) held it short of the Waystone for good. Back on
    // for the guardian.
    if (hunt && t < explore && a.world.seen && !stats.metEarly) stats.metEarly = 1;
    // (a guardian's trick: the player knows it from the arrow on, 13 s into the fight, and goes where it is; --no-tricks: only hits)
    const g = a.phase === "guardian" && TRICKS_ON ? a.foes.find((x) => x.guardian && !x.leave) : null;
    if (g && gAt == null) gAt = a.inst.time;
    let trick = null;
    if (g && !g.hidden && !g.worn && !a.inst.quiz && !a.seal && a.inst.time - gAt >= 13) {
      const st = run.area === "wells" ? a.things.find((q) => q.of === g.id && q.kind === "stone" && !q.secret && !q.lit) : null;
      trick = st ? { x: st.x, y: st.y + (st.chest ? 14 : 6) } : PLAN[run.area] ? PLAN[run.area](a, g, m) : null;
      if (st && dist(st, m) < 40 && AB.openSeal(a, st.id).ok) { const ev = []; answerSeal(a, clock, ev); for (const e of ev) note(e, stats); }
      if (trick) {
        if (i % 5 === 0 && Math.hypot(trick.x - m.x, trick.y - m.y) > 5) AB.input(a, { goTo: { x: trick.x, y: trick.y } });
        lastGoal = null; const can = m.moves.filter((id) => moveById(id).kind === "attack");
        if (i % 8 === 0 && can.length && dist(g, m) < 110 && (!READY[run.area] || READY[run.area](a, g, m))) AB.input(a, { attack: can[(i / 8) % can.length | 0] });
      }
    }
    const digging = CREW_ON && goal && goal.kind === "crew_buried" && !goal.ready && dist(goal, m) < 60; // (it stands still on a buried one)
    const toStone = (a.phase === "explore" && t >= explore) || (SHOPS && a.shop && a.phase === "cleared") || astray > 0 || digging || !!trick; // (and on a wrong turn the feet are the player's own)
    if (toStone && a.inst.ai.me) { ownAi = a.inst.ai.me; a.inst.ai.me = null; } else if (!toStone && ownAi && !a.inst.ai.me) a.inst.ai.me = ownAi;
    if (i % 20 === 0 && a.engaged) AB.input(a, { attack: m.moves[0] });
    const qz = STUDY && a.inst.quiz && a.inst.quiz.card ? a.inst.quiz : null, boss = a.phase === "guardian";
    if (a.chosen && a.inst.quiz && a.inst.quiz.card && a.inst.quiz.finish == null && a.inst.quiz.version && moveById(a.inst.quiz.move).kind === "attack" && dice() >= TAKE) for (const e of AB.cardCancel(a)) note(e, stats);
    const qm = a.inst.quiz && a.inst.quiz.card ? a.inst.quiz : null;
    const read = answerCard(AB, a, { right: RIGHT, think: THINK, rand: r }); // (the card fights: the area stands still while a card is read)
    if (read) { stats.readS = (stats.readS || 0) + read; stats.fightCards = (stats.fightCards || 0) + 1; }
    if (read && qm && a.chosen) { if (qm.finish == null && qm.version && moveById(qm.move).kind === "attack") stats.heldCards++; }
    if (read && qz) { const k = boss ? "boss" : qz.finish != null ? "finish" : moveById(qz.move).kind === "attack" ? "attack" : "support"; stats.by[k] = (stats.by[k] || 0) + 1; }
    else if (a.inst.quiz && a.inst.quiz.total - a.inst.quiz.timeLeft >= THINK - 1e-9) AB.answer(a, r() < RIGHT ? a.inst.quiz.q.answer : (a.inst.quiz.q.answer + 1) % 4);
    if (a.inst.aiming) AB.fire(a);
    if (a.ist && a.ist.relic && IT.relicWait(a.ist, a.inst.time) === 0 && m.hp < m.max * 0.4 && AB.useRelic) AB.useRelic(a);
    const was = !m.fainted && !a.jump && wedged(a, m); // (in the air it is over the fence or the rock it passes, not wedged in it)
    if (still && t < still.until) AB.input(a, { jump: { x: Math.cos(still.way), y: Math.sin(still.way) } }); // (--unstick: its own jumps, that way, for a moment)
    else hops.tick(a, (x) => AB.input(x, { jump: true }));
    for (const e of AB.step(a, DT)) { note(e, stats); if (v) vital(e, v, a); }
    if (v) { // (a low attack that caught the creature: the ones a jump could have cleared; a zone says so itself, adv_jump)
      for (const z of a.zones) if (z.high === false && z.hit && !z.dodged && !lows.has(z.id)) { lows.add(z.id); v.lowHit++; }
      if (lows.size > 400) for (const id of lows) { if (!a.zones.some((z) => z.id === id)) lows.delete(id); }
    }
    if (!was && !m.fainted && !a.jump && wedged(a, m)) stats.wedged = (stats.wedged || 0) + 1;
  }
  if (v) { v.s += a.inst.time; v.n++; }
  if (hunt) { (stats.found = stats.found || []).push(hunt.s()); (stats.helps = stats.helps || []).push(a.world.stage); }
  A.areaDone(run, AB.result(a)); // (items, letters, relic, cards, foes, the clock; health: each gets back a quarter)
  return { won: !!a.won, timedOut: !a.over, a };
}

/** --vitals: a run's tallies and, beside them, the same for the area being played. */
const VITAL_KEYS = ["dmg", "hits", "faints", "letters", "beaten", "dodged", "lowHit", "pressed", "missed", "s", "n"];
const blank = () => Object.fromEntries(VITAL_KEYS.map((k) => [k, 0]));
function vitalsOf(stats, area) {
  stats.v = stats.v || { all: blank(), areas: {} };
  const here = (stats.v.areas[area] = stats.v.areas[area] || blank());
  return new Proxy({}, { get: (_, k) => here[k], set: (_, k, x) => { const d = x - here[k]; here[k] = x; stats.v.all[k] += d; return true; } });
}
const BLOWS = []; // (every blow the creature took, as a share of its health)
function vital(e, v, a) {
  if (e.kind === "hit" && e.target === "me") { v.dmg += (e.dmg || 0) / Math.max(1, me(a).max) / a.inst.mine.length; v.hits++; BLOWS.push((e.dmg || 0) / Math.max(1, me(a).max)); } // (as adventure-foes-sim.mjs counts it: a share of the team's health)
  else if (e.kind === "faint" && e.side === "me") v.faints++;
  else if (e.kind === "foe-down") { v.letters += e.letters || 0; v.beaten++; }
  else if (e.kind === "jump-dodge") v.dodged++;
  else if (e.kind === "dazzle-miss") v.missed++;
  else if (e.kind === "jump") v.pressed++;
}
function note(e, stats) {
  if (e.kind === "item") { stats.pickups++; const it = IT.itemById(e.item); if (it && stats.tiers) stats.tiers[it.tier] = (stats.tiers[it.tier] || 0) + 1; }
  if (e.kind === "guardian-item") stats.guardianItems++;
  if (e.kind === "relic") stats.relics++;
  if (e.kind === "card") stats.cards++;
  if ((e.kind === "satchel" || e.kind === "offer" || e.kind === "cart") && e.chest) { stats.opened = stats.opened || {}; stats.opened[e.chest] = (stats.opened[e.chest] || 0) + 1; }
  if (e.kind === "foe-down") stats.downs = (stats.downs || 0) + 1;
  if (e.kind === "key") stats.keys = (stats.keys || 0) + 1;
  if ((e.kind === "secret" && LOCK_LINES[e.what] && e.what !== "drum_ring") || (e.kind === "door-open" && e.door === "key")) stats.places = (stats.places || 0) + 1;
  if (e.kind === "chain") stats.chains[e.chain] = (stats.chains[e.chain] || 0) + 1;
  if (e.kind === "foe-worn") stats.worn = (stats.worn || 0) + 1;
  if (e.kind === "foe-breath") stats.breath = (stats.breath || 0) + 1;
  if (e.kind === "crew-joined") stats.joined = (stats.joined || 0) + 1;
  if (e.kind === "crew-winded") stats.winded = (stats.winded || 0) + 1;
  if (e.kind === "capsule") { stats.capsules++; stats.capLetters += e.n || 0; } // (letter capsules, advcapsule.js)
  if (e.kind === "floor") { stats.floorChanges = (stats.floorChanges || 0) + 1; if (e.by === "drop") stats.drops = (stats.drops || 0) + 1; } // (prototype adv_floors)
}

/** One whole run, as the game plays it: an area of each tier (a door picks between two; here one at random), then the
 *  Archive and the Word Collector. endedAt: the stop the run ended at (0-2 the tiers, 3 the Archive, 4 = won). */
function playRun(k) {
  const rand = rng(5000 + k);
  const team = fighters(null, wildTeam(rand, TEAM));
  const base = team.map((f) => ({ max: f.max, atk: f.atk, def: f.def, spd: f.spd }));
  const pick = (t, seen = []) => { const ids = inTier(t).filter((id) => !seen.includes(id)); return ids[Math.floor(rand() * ids.length)]; };
  const start = pick(1); // (rolled either way, so --first changes nothing else about a run)
  const run = A.newRun({ seed: 5000 + k, level: LEVEL, first: FIRST && AREA_ROWS[FIRST] ? FIRST : start });
  if (CREW_GIVE.length) run.crew = CREW_GIVE.slice();
  const clock = { ms: 1e12 };
  const stats = { by: {}, heldCards: 0, chains: {}, pickups: 0, guardianItems: 0, relics: 0, tiers: {}, cards: 0, capsules: 0, capLetters: 0, endedAt: TIERS + 1, timedOut: 0, wedged: 0, hpIn: [] };
  for (let n = 0; n <= TIERS; n++) {
    if (n > 0) A.enterArea(run, n < TIERS ? pick(Math.min(4, n + 1), run.seen) : "archive");
    if (NO_ITEMS) { run.items = {}; run.relic = null; }
    if (n === 0) { for (const kv of String(GIVE).split(",").filter(Boolean)) { const [id, c] = kv.split("="); if (IT.itemById(id)) run.items[id] = Number(c) || 1; } if (GIVE_RELIC && IT.relicById(GIVE_RELIC)) run.relic = GIVE_RELIC; }
    stats.hpIn.push(run.hp.length ? run.hp.reduce((x, y) => x + y, 0) / run.hp.length : 1);
    const { won, timedOut, a: last } = playArea(team, run, clock, stats);
    { const x = IT.applyItems(base[0], run.items, run); (stats.after = stats.after || [])[n] = { items: IT.itemCount(run.items), atk: x.atk / base[0].atk, hp: x.max / base[0].max, cards: stats.cards + (stats.fightCards || 0) }; }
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
  ...(BIG ? (() => { const f = runs.flatMap((x) => x.found || []).sort((p, q) => p - q), h = runs.flatMap((x) => x.helps || []); return f.length ? { "seconds to find the Waystone (middle, 3 in 4, 9 in 10, longest)": [0.5, 0.75, 0.9, 1].map((q) => Math.round(f[Math.min(f.length - 1, Math.floor(f.length * q))])).join(" / "),
    "no help / louder hum / light / map": [0, 1, 2, 3].map((k) => h.filter((x) => x === k).length).join(" / "), "seen before it was looked for": runs.filter((x) => x.metEarly).length } : {}; })() : {}),
  ...(SHOPS ? { "bought at the stall a run": avg((r) => r.bought || 0).toFixed(2), "sold": ["soup", "cup", "shown"].map((id) => `${id} ${runs.flatMap((x) => x.soldIds || []).filter((x) => x === id).length}`).join(", ") } : {}),
  ...(REAL ? { "fight cards a run": avg((r) => r.fightCards || 0).toFixed(0), "fight cards a foe": (runs.reduce((s, r) => s + (r.fightCards || 0), 0) / Math.max(1, runs.reduce((s, r) => s + (r.downs || 0), 0))).toFixed(2),
    "all cards a minute (play and reading)": (runs.reduce((s, r) => s + r.cards + (r.fightCards || 0), 0) / runs.reduce((s, r) => s + r.minutes + (r.readS || 0) / 60 + (r.cards * 7) / 60, 0)).toFixed(2) } : {}), // (a chest's card: 7 s, as answerSeal counts it)
  ...(MINIS ? { "keys won a run": avg((r) => r.keys || 0).toFixed(2), "places they opened a run": avg((r) => r.places || 0).toFixed(2), "seconds a run on that": avg((r) => r.keyS || 0).toFixed(0) } : {}),
  ...(CREW_ON ? { "Muffles freed a run": avg((r) => r.joined || 0).toFixed(2), "times winded a run": avg((r) => r.winded || 0).toFixed(1), "seconds a run going to them": avg((r) => r.seekS || 0).toFixed(0) } : {}),
  ...(FLOORS ? { "changes of floor a run": avg((r) => r.floorChanges || 0).toFixed(1) } : {}),
  ...(FINDS ? { "guardian items a run": avg((r) => r.guardianItems).toFixed(2), "relics found a run": avg((r) => r.relics).toFixed(2),
    "Guardian / Fog-touched / Echo items a run": ["guardian", "fog", "echo"].map((t) => avg((r) => r.tiers[t] || 0).toFixed(2)).join(" / ") } : {}),
}));
if (VITALS) {
  const line = (x, read = 0) => { const min = Math.max(1e-9, x.s / 60); return {
    "health lost a minute": `${(100 * x.dmg / min).toFixed(1)}%`, ...(read ? { "with reading time": `${(100 * x.dmg / (min + read / 60)).toFixed(1)}%` } : {}),
    "hits taken a minute": (x.hits / min).toFixed(2), "creature faints": (x.faints / Math.max(1, x.n)).toFixed(2), "letters a minute": (x.letters / min).toFixed(0), "foes beaten a minute": (x.beaten / min).toFixed(1),
    ...(JUMP ? { "low attacks jumped / caught by": `${x.dodged} / ${x.lowHit}`, "jumps a minute": (x.pressed / min).toFixed(1) } : {}),
    ...(x.missed ? { "attacks missed in a light a minute": (x.missed / min).toFixed(2) } : {}), "minutes": (min / Math.max(1, x.n)).toFixed(1) }; };
  const all = blank(), areas = {};
  for (const r of runs) { if (!r.v) continue; for (const k of VITAL_KEYS) all[k] += r.v.all[k]; for (const [id, x] of Object.entries(r.v.areas)) { areas[id] = areas[id] || blank(); for (const k of VITAL_KEYS) areas[id][k] += x[k]; } }
  const runsN = Math.max(1, runs.length);
  // ("creature faints" and "minutes": for each run in the first line, for each visit to the area in the second)
  console.log("vitals:", JSON.stringify(line({ ...all, n: runsN }, runs.reduce((s, r) => s + (r.readS || 0), 0))));
  BLOWS.sort((p, q) => p - q);
  console.log("a blow takes (middle, 9 in 10, 99 in 100, hardest):", [0.5, 0.9, 0.99, 1].map((q) => `${Math.round(100 * (BLOWS[Math.min(BLOWS.length - 1, Math.floor(BLOWS.length * q))] || 0))}%`).join(" / "));
  if (UNSTICK) console.log("jumps made to get unstuck, a run:", (runs.reduce((s, r) => s + (r.unstuck || 0), 0) / runsN).toFixed(1));
  console.log("vitals by area:", JSON.stringify(Object.fromEntries(Object.entries(areas).map(([id, x]) => [`${id} x${x.n}`, line(x)]))));
}
if (STUDY) {
  const fight = avg((r) => Object.values(r.by).reduce((s, n) => s + n, 0)), chest = avg((r) => r.cards), played = avg((r) => r.minutes);
  const mins = played + (fight * THINK + chest * READ) / 60, one = (k) => avg((r) => r.by[k] || 0).toFixed(0);
  console.log("study:", JSON.stringify({ "cards a run": (fight + chest).toFixed(0), "in fights": fight.toFixed(0), "at chests and Waystones": chest.toFixed(0),
    "fight cards: an attack / a finish / a guardian / a guard, heal or power-up": [one("attack"), one("finish"), one("boss"), one("support")].join(" / "),
    "minutes a run with the reading": mins.toFixed(1), "cards a minute": ((fight + chest) / mins).toFixed(2), "fight cards a minute of fighting (chests' reading left out)": (fight / (played + (fight * THINK) / 60)).toFixed(2),
    "foes beaten a run": avg((r) => r.downs || 0).toFixed(0), "played minutes": played.toFixed(1), ...(FINISH ? { "worn down": avg((r) => r.worn || 0).toFixed(0), "got its breath back": avg((r) => r.breath || 0).toFixed(1) } : {}),
    ...(HELD ? { "held attacks' cards a run": avg((r) => r.heldCards).toFixed(0) } : {}),
    ...(COMBOS ? { "chain effects a run": Object.fromEntries(["splash", "blaze", "shock", "steam"].map((k) => [k, avg((r) => r.chains[k] || 0).toFixed(1)])) } : {}) }));
}
if (runs.some((r) => r.stuckIn)) console.log("ran out of time in:", runs.filter((r) => r.stuckIn).map((r) => r.stuckIn).join(", "));
if (!QUIET) {
  const tally = {};
  for (const r of runs) for (const [id, n] of Object.entries(r.held)) tally[id] = (tally[id] || 0) + n;
  console.log("items held at the end, all runs:", Object.entries(tally).sort((p, q) => q[1] - p[1]).map(([id, n]) => `${id} ${n}`).join(", "));
}
if (STUDY) { // (what the team is worth after each area, and the chests opened a run by kind)
  const kinds = {};
  for (const r of runs) for (const [k, n] of Object.entries(r.opened || {})) kinds[k] = (kinds[k] || 0) + n / runs.length;
  console.log("after each area (runs, items, attack x, health x, all cards so far):", Array.from({ length: TIERS + 1 }, (_, n) => { const l = runs.map((r) => (r.after || [])[n]).filter(Boolean), m = (k, d = 1) => (l.reduce((t, x) => t + x[k], 0) / Math.max(1, l.length)).toFixed(d); return `${n + 1}: ${l.length}, ${m("items")}, ${m("atk", 2)}, ${m("hp", 2)}, ${m("cards", 0)}`; }).join(" | "));
  console.log("chests opened a run:", Object.entries(kinds).map(([k, n]) => `${k} ${n.toFixed(1)}`).join(", "));
}
