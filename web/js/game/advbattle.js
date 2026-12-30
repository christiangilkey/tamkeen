// One Adventure area, played (prototype "adventure"; game/ADVENTURE-PLAN.md sections 3, 6 and 7). No screen code: the
// battle screen draws view(a) through adventure-ui.js's `net`, as it draws a raid through raidlive.js.
//
// How it is built, in plain words (the plan's advbattle.js, "the trick from crowdbattle.js, the other way round"): the
// player's team has an ordinary live battle (livebattle.js, exactly as every other battle), its creature against a
// stand-in. The whole area is that battle's arena. Foes walk about the map on their own; the one nearest the player's
// creature (once it is close) is "engaged": the stand-in is put where it is, and whatever the player's moves take off
// the stand-in comes off that foe. So walking, moves, aiming, held moves and the questions on each move are the tuned
// ones, unchanged. Foes attack only with their own moves (advfoes.js): a danger zone on the ground first, then it lands
// on whoever is still inside, as raid bosses do.
//
// Real flashcards (the plan, section 7): a satchel asks 1 and the Waystone 5. While the cards are open an energy shield
// is up: nothing can hurt the player's creatures, foes hold their attacks and keep off, and the fog clock stops. When the
// cards close the shield pops, and for one second more nothing can hurt them either.
//
//   const a = newArea({ area: "willow", team, cards, ask, rand, seed, level, run })
//   input(a, cmd)  answer(a, choice)  step(a, dt) -> events  view(a)  result(a)
//   nearThing(a)  openSeal(a, thing) -> {ok, why}  sealAnswer(a, answer) -> events  closeSeal(a)  useRelic(a)
//
// The other teams plug in (the contract: adventure-engine-hooks.md in the main chat's notes): items through advitems.js's
// own functions (onHit, onHurt, onWin... returning numbers and "fx" verbs that doFx() carries out here); foes through
// advfoemoves.js (ROLES, CHOOSE, AFTER, BEATEN, ELITES, each given a ctx with `api`); areas through their row in
// advareas.js, SECRET_KINDS in advsecrets.js and the hazard in advhazards.js.

import * as WR from "./wagonride.js";
import * as RF from "./roadfork-run.js"; // (prototype road_fork)
import * as EN from "./advending.js"; // (prototype last_ending)
import * as HM from "./advending-home.js"; // (prototype last_ending: the way home)
import { DOORS as FOG_ROAD } from "./advareas.js";
import * as LB from "./livebattle.js";
import * as battlemap from "./battlemap.js";
import { liveMove, matchup, moveById } from "./data.js";
import { inside, HIT_UP, WAVE_S, SHOW_S, waveOf } from "./crowdbattle.js";
import * as RG from "./advring.js";
import { bossMove } from "./raid.js";
import { AREA_FOES, CROWD, FAR, FOES, GUARDIANS, IDEA_ROWS, ROLE_TUNE, foeCost, foeMove, makingShare, roleRow, rollElite } from "./advfoes.js";
import * as FM from "./advfoemoves.js";
import * as IT from "./advitems.js";
import { AREAS, GROUND, dressMap, ownGrounds, pickVariant } from "./advareas.js";
import * as SX from "./advsecrets.js";
import * as CH from "./advchests.js";
import * as SD from "./advsealed.js";
import * as HZ from "./advhazards.js";
import * as CAP from "./advcapsule.js";
import * as ST from "./advstatus.js";
import * as JP from "./advjump.js";
import * as HG from "./advheight.js";
import * as RT from "./advroute.js";
import * as FL from "./advfloors.js";
import * as SW from "./advstairs.js";
import * as HS from "./advhillstairs.js";
import * as CN from "./advcanyon.js";
import * as PT from "./advpits.js";
import * as MO from "./advmoments.js";
import { startClear, startFor, startOver } from "./bossplace-far.js";
import * as WA from "./wayarrow.js";
import * as WD from "./advworld.js";
import * as S2 from "./advsecrets2.js";
import * as SB from "./advsecretbtn.js";
import * as SHOP from "./advshop.js";
import * as LK from "./advlocks.js";
import * as CB from "./advcombat.js";
import * as CO from "./advcombo.js";
import * as MU from "./advmoveup.js";
import * as CM from "./advcardmoments.js";
import * as A from "./adventure.js";
import * as F2 from "./advfoes2.js";
import * as BM from "./advboss-moves.js";
import { drySide, isleOf } from "./advboss-isle.js";
import { warnOf } from "./advfair.js";
import { inkOf } from "./advboss-page.js";
import { hiddenAt, shownAt } from "./advsight.js";
import { joined } from "./advreach.js";
import * as MB from "./advminiboss.js";
import * as LOST from "./advlost.js";
import * as CW from "./advcrew.js";
import * as CWY from "./advcrewways.js";
import * as PL from "./bossplaces.js";
import * as NR from "./advnear.js";
import * as TK from "./advtrick.js";
import { trickNear, trickUse } from "./advtrickuse.js";
import { tidyFight } from "./advtidy.js";

export const FOE_HIT = 0.42;       // a foe move's power times this, times its attack over the creature's defence (tune by sim)
/** How much harder a run's foes, mini bosses and bosses hit than they were tuned for (Chris, 2026-12-30: "during this entire run,
 * I didn't feel threatened at all. Like maybe attack should do like twice as much damage"): `by` the areas done, milder in the
 * first two for a new player, twice from the third on. That is for one creature. A team stands up again and again, two or three
 * healths for one, so every further creature in it makes foes hit `team` harder still: at twice the damage a team of three never
 * lost a run in the sim. `most`: no single blow takes more than this share of the creature's health, so none ends it from full.
 * `all`: on top of everything, whatever hurts the player's creature in Adventure (blows and their cap, burning, pits, steam, logs,
 * spikes) takes this share of it (Chris, 2026-12-30: "I think now the game's a little bit too hard", then "It should be like 25%
 * less damage"). The one number to turn: 1 is as hard as before that. Healing, shields and the player's blows don't ask it. Tuned by tools/game_sim/adventure-run-sim.mjs (--danger, --team). */
export const DANGER = { by: [1.4, 1.7, 2], team: 0.5, most: 0.4, alone: 1.5, ease: [1.1, 1.2, 2], all: 0.75 }; // (against a single creature: `alone`, the most a guardian's blow is multiplied by; `ease`, in the place of `by`)
export const dangerOf = (run, team = 1, guardian = false) => { const l = team <= 1 ? DANGER.ease : DANGER.by, by = l[Math.min(l.length - 1, Math.max(0, (run && run.cleared) || 0))] * (1 + DANGER.team * (Math.max(1, team) - 1)); return guardian && team <= 1 ? Math.min(DANGER.alone, by) : by; };
const danger = (a, f) => dangerOf(a.run, a.inst.mine.length, !!(f && f.guardian)); // `f`: whose blow it is
export const MAX_FOES = 8;         // foes on the map at once (phones: the plan, 6.2)
export const START_FOES = 7;
export const AGGRO = 170;          // px: a foe notices the player's creature this close
export const LEASH = 430;          // ...and gives up past this
export const ENGAGE = 230;         // px: the nearest foe this close is the one the player's moves aim at
export const PICK_KEEP = 600;      // px: a foe the player tapped stays the one aimed at while it is this near (adventure_target)
const FOLLOW_S = 0.4;              // s: how often the creature's path to a tapped foe is drawn again, as it moves
/** A tap on a foe this large (px) from this near walks to the spot tapped, not to its middle: the bosses, the mini bosses. */
export const BIG_FOE = 64, BIG_NEAR = 90;
export const KEEP_OFF = 64;        // px: while the shield is up, foes keep this far away
export const RIPPLE_S = 0.3;       // a hit landing on the shield: its ripple is drawn this long
export const POP_S = 1;            // after the cards close: this long more with nothing able to hurt
export const AWAY_S = 3;           // after stepping away from a thing's cards (stepAway): this long before any thing's cards open again
export const SLIDE_S = 0.25;       // a rolling or leaping foe is drawn travelling to where its move put it
export const HURT_S = 0.3;         // a hit foe flinches this long (its hurt strip plays across it)
export const LEAVE_S = 1.2;        // a beaten foe's last moment on the map
export const SECRET_NEAR = 70;     // px: coming this close to a closed secret, the player is told who guards it
/** Each area's secrets (ADVENTURE-PLAN 7.1), placed by their kind in advsecrets.js (SECRET_KINDS: the areas team's).
 *   tunnel  a bramble tunnel hiding a satchel; its Thornhogs beaten, the brambles wither and the satchel is there
 *   fairy   a moss ring kept by a Puffcap; once it is beaten the ring heals the player's creature standing in it
 *   falls   the cave behind the great falls (no guards): walking into the curtain finds it and a satchel there
 * Willow falls' are kept here (the engine built that area); the other areas' come from their rows in advareas.js. */
export const SECRETS = {
  willow: [
    { kind: "tunnel", guard: "thornhog", guards: 2, r: 0 },
    { kind: "fairy", guard: "puffcap", guards: 1, r: 22, heal: 0.04 },
    { kind: "falls", guards: 0 },
  ],
};
const secretsOf = (id) => SECRETS[id] || (AREAS[id] && AREAS[id].secrets) || [];
export const PICKUP_R = 18;         // px: letters this close are picked up
export const ROCK_S = 0.6;         // a footbridge rocks this long after something lands by it
export const TIP_S = 0.5;          // ...and a big lily pad tips this long (the current has you again while it does)
/** Crossings (plan 6.6, the Lily leaper's mark on Willow falls): plank footbridges over the river (`bridges`) and over
 * the mill race (`race`), a fallen log, and a row of big lily pads on the current (`pads`). On one the current carries
 * nobody; something landing by it rocks a bridge or tips a pad. */
export const CROSSINGS = { willow: { bridges: 2, logs: 1, race: 1, pads: 1 } };
/** The marks its foes leave (plan 6.6): an Inkling's ink trail leading to one satchel (`trails`); Page wisps' paper
 * nests in the willows (`nests`): stand under one a moment and it shakes down `nestLetters` (fog-scaled); logs floating
 * down the river (one every `logEvery` s, `logsMax` at once) knocking whoever they meet for `logHit` of their health,
 * never through the shield nor on a footbridge.
 * Tuned by tools/game_sim/adventure-sim.mjs (30 runs x 3 min): a nest is worth one local foe (8, as a Thornhog or a
 * Lily leaper), so hunting nests earns 22-30 letters a minute at best against fighting's 90. Logs (again 2026-12-11,
 * once the river left the great falls' pool, so it runs shorter): a knock of 4%, one every 7-11 s, so a creature that
 * never dodges and lives in the river loses 5.3% a minute (fighting: 9-10%), 8.6% at worst in 10 s, never fainting;
 * a fighter loses 0.4% a minute to logs. Simulate again after any change. */
export const MARKS = { willow: { trails: 1, nests: 3, nestLetters: 8, logEvery: [7, 11], logsMax: 3, logHit: 0.04 } };
export const NEST_STILL = 0.6;     // s standing under a nest before it shakes...
export const NEST_SHAKE = 0.6;     // ...and this long shaking before it falls
export const MAGNET_R = 56;        // ...and letters this close drift toward the creature
/** Loose letters from a beaten foe fly to the player from anywhere, over walls and water (the owner, 2026-12-25:
 * "Dropped loose letters from enemies should automatically float to you, even if they're far away"): px a second when
 * they set off, how much faster each second, and at most. Letters lying in the world (a hill's top, a nest) stay put. */
export const LETTER_FLY = { from: 120, more: 520, max: 620 };
export const SEALED_OPEN_S = 1.2;
export const ROAD_ENTER_S = 0.7;     // s a road's door takes to swallow the player before the area ends through it   // s the sealed door takes to swing open before the area ends through it
export const TOUCH_R = 30;         // px: a satchel or the Waystone this close can be used
export const KEEP_REACH = 2;       // once offered, it stays offered till the creature is this many times as far (nearThing)
export const SATCHELS = 4;
export const DIZZY_S = 2;
export const BIG = 1e6;            // the stand-in's health: it never faints; the foes' own health is kept here
const MAX_ZONES = 40;
export const AREA_IDS = Object.keys(AREAS);
export const areaName = (id) => (AREAS[id] || AREAS.willow).name;
/** The guardian's GUARDIANS row for an area: by the area's id, or by the boss its advareas row names. `fresh`: with the
 * new bosses (prototype adv_bosses_new), an area's own new one first. */
export function guardianKey(id, fresh = false) {
  if (fresh && BM.BOSS_OF[id]) return BM.BOSS_OF[id];
  if (GUARDIANS[id]) return id;
  const want = AREAS[id] && AREAS[id].guardian;
  if (want && GUARDIANS[want]) return want;
  const by = Object.keys(GUARDIANS).find((k) => GUARDIANS[k].boss === want);
  return by || "willow";
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const rng32 = (seed) => { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
const dist = (p, q) => Math.hypot(q.x - p.x, q.y - p.y);
const unit = (dx, dy) => { const d = Math.hypot(dx, dy); return d > 1e-9 ? { x: dx / d, y: dy / d } : { x: 1, y: 0 }; };
/** Whether a prop at (x, y) breaks rather than stops an attack (prototype "breakable_props"). */
const breaks = (a, x, y) => !!a.inst.breakProps && (a.ground.breakableAt || battlemap.breakableAt)(a.map, x, y);

// ---------- starting ----------
/**
 *   area   the area's id (phase 1: "willow")
 *   team   the player's fighters (battle.js fighters()); cards: their saved cards (creatures grow with known words)
 *   ask    the battle's own question for each move (rules.pickQuestion), as in every live battle
 *   run    what the run carries into this area: {items: {id: copies}, letters, minutes, cleared, beaten: {kind: n}}
 *   level  1 Breeze, 2 Rain, 3 Storm
 */
/** (prototype tide_walk) The shore's sea lies to the south, where the map can go on into it: his island is then part of the area's own sea. */
const seaOf = (info, on) => (on && info.theme === "shore" ? { sea: "south" } : {});
export function newArea({ area = "willow", team = [], cards = 0, v2 = false, ask = null, rand = Math.random, seed = (Math.random() * 2 ** 32) >>> 0,
  level = 1, run = null, ground = battlemap, map = null, auto = false, foes = null, breakProps = false, sealed = null, roads = null, target = false, finds = false, focus = false, cardMode = false, jump = false, roles = false, high = false, floors = false, keep = false, keys = false, hasKey = null, moments = false,
  big = false, secrets2 = false, secretButtons = false, shops = false,
  finish = false, combos = false, moveUps = false, cardMoments = false,
  foesNew = false, bossesNew = false, minibosses = false, crew = false, looks = false, levelArt = false, bossIdeas = false, showings = false, fairWarn = false, echoes = false, places = false, met = [], routesLater = false, drawn = false, walkStairs = false, isle = false, hillStairs = false, iceStairs = false, lavaStairs = false, geodeHall = false, lampHall = false, testigoHall = false, staticHall = false, mumblerHall = false, nasnasHall = false, silatHall = false, tideWalk = false, lost = false, walkIn = false, sign = false, grand = false, wagon = false, fork = null, home = null, near = foesNew } = {}) {
  const info = AREAS[area] || AREAS.willow;
  let arena = map;
  const newArt = levelArt || !!(floors && FL.FLOOR_AREAS[area]); // (the level's own new ground, props and decals)
  // (an area laid out by hand: Cíbola, advcanyon.js. Its map comes whole, with its own levels, insides and ways in.
  // `keys`: the mini bosses' keys exist, prototype adv_minibosses; `hasKey(keyId)`: whether this run holds one)
  if (!arena && info.layout === "canyon") arena = CN.makeCanyon(seed >>> 0, ground, pickVariant ? pickVariant(area, seed, (run && run.loop) || 0, looks) : null, { keys: !!keys });
  const laid = !!(arena && arena.canyon);
  if (!arena) { // the theme's map, dressed as the area (advareas.js dressMap: its ground, props, landmark; not Willow falls)
    arena = ground.generateMap(seed >>> 0, { theme: info.theme, ...WD.sizeOf(area, info, big), ...seaOf(info, tideWalk) }); // (prototype adv_big_areas: some areas about twice the ground, advworld.js)
    if (!info.built && dressMap) arena = dressMap(arena, area, rng32(seed ^ 0x5eed), ground, pickVariant ? pickVariant(area, seed, (run && run.loop) || 0, looks) : null, newArt) || arena; // (prototype adv_level_art: the levels' new ground, props and decals)
  }
  let floorPlan = null;
  if (floors && !map && FL.FLOOR_AREAS[area]) { // (prototype adv_floors: a second floor on the same sheet, under a band of wall; advfloors.js)
    const plan = FL.FLOOR_AREAS[area];
    let lower = plan.layout ? FL.layLower(plan.layout, { cols: arena.cols, rows: plan.rows, seed: (seed ^ 0xf100d5) >>> 0, rand: rng32(Math.imul((seed ^ 0xf1a7) >>> 0, 2654435761) >>> 0), theme: arena.theme, base: arena.base }) // (a floor with a shape of its own: advfloors.js LAYOUTS)
      : ground.generateMap((seed ^ 0xf100d5) >>> 0, { theme: info.theme, cols: info.cols, rows: plan.rows });
    if (!info.built && dressMap) lower = dressMap(lower, area, rng32(seed ^ 0x10e7f), ground, pickVariant ? pickVariant(area, seed, (run && run.loop) || 0, looks) : null, true) || lower;
    const show = (g) => (GROUND[g] && !(ground.TERRAIN && ground.TERRAIN[g]) ? GROUND[g].stand : g);
    FL.finishLower(lower, show, plan.own);
    const sheet = FL.stack(arena, lower, plan, area === "archive" ? { wall: show("shelf_wall") } : {}); // (the wall between is the area's own)
    if (sheet) { arena = sheet; floorPlan = lower.lay ? { ...plan, lay: lower.lay } : plan; }
  }
  const shared = { ...arena, tiles: arena.tiles.slice(), under: Array.isArray(arena.under) ? arena.under.slice() : arena.under };
  const jumpSpots = jump && !laid ? layJumpSpots(shared, ground) : null; // (prototype adv_jump: a fenced plot and an islet, before anything else is placed)
  if (newArt && !laid && !map) ownGrounds(shared, area, ground); // (the plot's fence and the islet's water, in the area's own)
  const hills = high && jump && HG.HIGH_AREAS[area] && !map ? layHills(shared, ground, HG.HIGH_AREAS[area], HG.CLIFF_SET[area], !!hillStairs) : null; // (prototype adv_high_ground: cliffs and hills, in the areas that have them; it needs the jump)
  if (hills) shared.high = hills; // (the screen reads it off the map: the mini-map, the cliffs' stand-in pictures)
  const inst = LB.newLiveBattle({
    mine: team, theirs: [standIn()], map: shared, mode: "adventure", wordMode: "alltime", cards: { me: cards || 0 }, ask, rand, ground,
    remote: true, race: false, walkQuiz: true, aim: true, aimMoment: !auto, v2: !!v2, auto, breakProps, focus: !!focus, cardMode: !!cardMode,
  });
  inst.map = shared;
  inst.harm = DANGER.all; // (livebattle.js harmOf: pits, steam, logs, spikes, the ground)
  // no hint cards in Adventure (the owner, 2026-12-13): letter capsules instead (advcapsule.js)
  inst.nextHint = Infinity;
  const proxy = inst.theirs[0];
  proxy.noGround = true;
  const a = {
    area, name: info.name, map: shared, width: inst.width, height: inst.height, rand, ground, inst, time: 0, level: clamp(Math.floor(level) || 1, 1, 3),
    run: { items: {}, letters: 0, minutes: 0, cleared: 0, beaten: {}, cards: 0, ...(run || {}), portal: null }, // (portal: woken in this area only)
    foes: [], zones: [], drops: [], rings: [], puddles: [], brambles: [], clouds: [], fires: [], things: [], seq: 0, lastMove: null, meBurn: null,
    foePool: Array.isArray(foes) && foes.filter((k) => FOES[k]).length ? foes.filter((k) => FOES[k]) : null, points: 0, fired: [], events: [], // (foePool: tests and the sim, any foes on any map)
    engaged: null, picked: null, target: !!target, seal: null, keepCards: !!keep, popUntil: 0, over: false, won: null, phase: "explore", guardian: null, lastHurt: -99, stillFor: 0,
    shell: null, hazard: null, ist: IT.newItemState(), later: [], patches: [], until: { slow: 0, unseen: 0, reveal: 0, clock: 0 }, clockK: 1,
    freeHeavy: false, cardMode: !!cardMode, stats: [], h: 0, hintAt: inst.nextHint, base: inst.mine.map((f) => ({ atk: f.atk, def: f.def, max: f.max, spd: f.spd })), auto,
  };
  a.routesLater = !!routesLater; // (the ways that jump are looked for just after: readyRoutes)
  a.foesNew = !!foesNew; a.bossesNew = !!bossesNew; a.minibosses = !!minibosses; // (prototypes adv_foes_new, adv_bosses_new: advfoes2.js, advboss-moves.js; set before any foe is placed)
  a.formOf = (id) => { const mv = moveById(id); return mv ? liveMove(mv, { v2: !!v2 }).form || null : null; }; // (how the player's attack goes out: the Si'lat sends it back the same way)
  if (drawn) a.drawn = true; // (prototype adv_boss_art: the leviathan's leap and the Si'lat's turn last as long as their pictures)
  a.isle = !!(isle && bossIdeas && places); // (prototype adv_leviathan_island: the Tide leviathan goes round a small island, advboss-isle.js)
  a.grand = !!grand; // (prototype grand_ways: the willow and the arch)
  a.walkIn = !!walkIn; // (prototype walk_in_ways: an open way in has no button and no sign; one walks in)
  a.tideWalk = !!tideWalk; // (prototype tide_walk: the sea opens a real path to the Tide leviathan's island, bossplace-tide.js)
  a.nasnasHall = !!nasnasHall; // (prototype nasnas_hall)
  a.silatHall = !!silatHall; // (prototype silat_hall)
  a.mumblerHall = !!mumblerHall; // (prototype mumbler_hall)
  a.staticHall = !!staticHall; // (prototype static_hall)
  a.testigoHall = !!testigoHall; // (prototype testigo_hall)
  a.lampHall = !!lampHall; // (prototype lamp_hall)
  a.geodeHall = !!geodeHall; // (prototype geode_hall: his back wall is the way out)
  a.lavaStairs = !!lavaStairs; // (prototype lava_stairs: the same out of the Ifrit's crater, bossplace-exits.js)
  a.iceStairs = !!iceStairs; // (prototype ice_stairs: a staircase rises out of the lake under High pass, bossplace-stair.js)
  a.showings = !!showings && !!bossIdeas; // (prototype boss_hints: the boss shows its trick once as the fight begins, bossshows.js)
  a.bossIdeas = !!bossIdeas; // (prototype adv_boss_ideas: guardians with one idea each, advboss-*.js)
  a.echoes = !!echoes; // (prototype adv_echo_bat: the Echo bat hears the attacks of the card fights too)
  a.fairWarn = !!fairWarn; // (prototype adv_fair_warnings: the guardians' longer warnings and wider ring gaps, advfair.js; the new fights always have them)
  a.met = new Set(met || []); // (the guardians this player has met before, on any run: a first meeting may say a little more)
  a.roles = !!roles; // (prototype adv_foe_roles: far attackers and close-up attackers, advfoes.js ROLE_TUNE; set before any foe is placed)
  a.farAt = -99;
  a.finish = !!finish && !!cardMode; // (prototype adv_finishers: attacks cost no card, a worn-down foe's finishing move does; advcombat.js)
  a.moveUps = !!moveUps; // (prototype adv_move_ups: items that sit on one attack; advmoveup.js)
  a.combos = combos ? CO.newCombos((f, dmg, ev) => hurtFoe(a, f, dmg, ev)) : null; // (prototype adv_combos: one move leaves something on a foe or the ground, another sets it off; advcombo.js)
  a.finishing = null;
  a.chosen = cardMoments && a.finish ? CM.newMoments() : null; // (prototype adv_card_moments: a held attack asks a card and hits harder, only with the finishing moves; advcardmoments.js)
  if (a.finish) inst.cardFor = (id, heavy) => CB.costOf(a, moveById(id).kind, heavy, !!a.chosen && !shutTarget(a, id)); // (one that would bounce off a boss asks no flashcard)
  if (a.finish) inst.finishOpen = (id, version, events) => CB.open(a, id, version, events, statsOf);
  a.jumpOn = !!jump; // (prototype adv_jump: the creature may jump; off, nothing below ever sets a.jump)
  a.jump = null; a.jumpAt = 0; a.downAt = null; a.jumpSpots = jumpSpots || [];
  a.floors = floorPlan ? { plan: floorPlan, links: [], anchor: null, at: 0, dwell: 0, cool: null, fadeT: 0, told: -99 }
    : laid ? { plan: { foes: 0, drops: 0 }, links: shared.links || [], anchor: null, at: 0, dwell: 0, cool: null, fadeT: 0, told: -99 } : null; // (a laid-out area: its ways in and out are its links, as it made them) // (prototype adv_floors: the links are laid once the finds are placed, layFloors)
  if (walkStairs && a.floors && SW.WALK_AREAS.has(area)) a.floors.flights = []; // (prototype walk_stairs: stairs that are part of the building, walked step by step; advstairs.js)
  a.high = hills || (laid && shared.high) || null; a.edgeFor = 0; // (prototype adv_high_ground: the hills, and how long it has pushed against an edge)
  a.hillStairs = hillStairs && hills && HS.stairsOf(hills).length ? HS.stairsOf(hills) : null; if (a.hillStairs) hills.stairs = a.hillStairs; // (prototype hill_stairs: the ways up a snow hill are stone stairs, advhillstairs.js)
  a.jumpHold = false; a.lights = []; a.skid = null; a.bellUntil = 0; // (the jump's items: Jump held, the wick's lights, the shoes' slide, the bell)
  a.park = parkSpot(a);
  a.pits = laid && shared.canyon.pits.length ? PT.newPits(shared.canyon.pits) : null; // (Cíbola's sand pits, advpits.js; before anything is placed: nothing goes in a pit's reach)
  a.world = big && !map && !a.floors ? WD.newWorld(a, { seed, fits: (p) => p.x >= 72 && p.y >= 30 && p.x <= a.width - 72 && p.y <= a.height - 30 && slabFits(a, p) }) : null; // (prototype adv_big_areas: a Waystone to find, and what points to it)
  a.secretButtons = !!secretButtons; // (prototype secret_buttons: advsecretbtn.js)
  a.secretRows = secrets2 && !map ? S2.secretsFor(area, secretsOf(area), seed) : null; // (prototype adv_secrets_new)
  if (minibosses && !map && LK.rowsFor(area).length) a.secretRows = [...LK.rowsFor(area), ...(a.secretRows || secretsOf(area))]; // (prototype adv_minibosses: what a mini boss's key opens)
  placeThings(a);
  placeCrossings(a);
  placeMarks(a);
  a.finds = !!finds; // (prototype adv_finds: guardian items, relics in secrets, the Fog altar and the cracked jar)
  a.roadsFn = typeof roads === "function" ? roads : null; // (the roads on, asked when the guardian falls: they stand in the world, roadsRise; set before the secrets: a fog portal stands only where its road can be, advsecrets.js)
  placeSecrets(a);
  placeChests(a, seed); // (after the secrets: they pick their spots first, so more chests never crowd one out; the chests have their own random draws, so nothing else moves)
  a.hasKey = typeof hasKey === "function" ? hasKey : null;
  if (laid) layCanyon(a, seed); // (its secrets, at the spots its layout gives them)
  a.shop = null;
  if (shops && !map) { const s = SHOP.shopFor(a, seed, spotAt); if (s) a.things.push((a.shop = { id: ++a.seq, ...s })); } // (prototype adv_shops: the shuttered stall)
  a.crewOn = !!crew; // (prototype adv_crew: Muffles who walk with the run, and the ones to find here; advcrew.js)
  a.peaceful = !!lost && LOST.PEACEFUL.has(area); // (prototype hidden_foes: nobody fights in the Quiet Market, so no cage there has guards)
  if (a.crewOn) CW.begin(a, seed, crewApi(a));
  if (a.floors && floorPlan) for (const t of a.things) if (t.kind === "grate") t.pic = true; // (its picture waits for the same switch; advsecrets-draw.js)
  if (a.floors && floorPlan) layFloors(a, floorPlan, seed); // (prototype adv_floors: stairs and drops, and some of the finds carried downstairs; after everything else has its spot)
  if (moments) layMoments(a, seed); // (prototype adv_starts: a first area's moment or two, each over one of the satchels already placed; last, and with their own random numbers, so nothing else moves)
  a.hazard = HZ.newHazard ? HZ.newHazard(area, a.floors && a.floors.plan.hazard === "first" ? FL.firstFloor(shared) : shared, rand) : null; // (prototype adv_floors: some areas' hazard is on floor 1 only)
  if (a.hazard && a.hazard.parts.shelves && flightsOf(a)) a.hazard.parts.shelves.faces = a.hazard.parts.shelves.faces.filter((f) => !SW.inKeep(a.floors.flights, Math.floor(f.x / battlemap.TILE), Math.floor(f.y / battlemap.TILE), 1)); // (no shelf topples over a stairway)
  if (a.hazard && a.hazard.parts.dark && floorPlan && floorPlan.lay) for (const l of floorPlan.lay.lights) a.hazard.lights.push({ x: l.x, y: l.y + shared.floors[1].y0 * battlemap.TILE, r: l.r, until: Infinity, moss: true }); // (the lake's own light in the dark)
  if (a.bossesNew) BM.placeSleeper(a, GUARDIANS[guardianKey(area, true)], (x, y) => ground.canStand(shared, x, y, walker("stone"))); // (a boss that sleeps is there from the start)
  a.calm = !!(info.hidden || info.clockStops || (info.guardian === null && area !== "willow")); // (a hidden place: no foes, the clock stopped, no guardian)
  a.redGround = !!info.redGround; // (its floor is red and orange: marks, loose letters and red foes are drawn with pale edges there, view().adv.redGround)
  a.pace = (info.pace > 0 ? info.pace : 1) * (a.finish ? CB.FIN.spawn : 1); // (prototype adv_finishers: foes come faster, each one is a card) (how fast the foe director earns its points here: 1 everywhere but where an area's row says otherwise)
  a.sealedRoad = sealed && AREAS[sealed.area] && !a.calm ? { area: sealed.area, cards: Math.max(1, Math.round(Number(sealed.cards) || A.FIND_CARDS)), label: sealed.label || null } : null; // (the run's sealed door, due here: advsealed.js)
  a.near = near ? { guards: a.foes.length } : null; // (enemies come in round the player, as many as the run is far on and the player can handle: advnear.js; with the new foes, adv_foes_new)
  if (!a.calm) for (let i = a.foes.length; i < START_FOES; i++) spawn(a, pickFoe(a, true), true); // (the secrets' guards count among the first foes)
  if (a.minibosses && !a.calm) MB.placeMini(a, me(a), { stand: (x, y) => ground.canStand(shared, x, y, walker("grove")) && !(flightsOf(a) && SW.inKeep(a.floors.flights, Math.floor(x / battlemap.TILE), Math.floor(y / battlemap.TILE))) && !(a.hillStairs && HS.nearStair(a.hillStairs, x, y)), joined: (p, q) => joined(a, p, q.x, q.y, (x, y) => ground.canStand(shared, x, y, walker("grove"))), spot: () => spotAt(a, null, { min: 260 }), spawn: (kind, at) => spawn(a, kind, true, at) }); // (over and above the first foes)
  if (a.floors && a.floors.anchor && !a.calm) for (let i = 0; i < floorPlan.foes; i++) { const at = lowSpot(a, 150); if (at) spawn(a, pickFoe(a, true), true, at); } // (floor 2's own first foes, beside floor 1's)

  if (lost && a.calm) LOST.place(a, seed, { me: () => me(a), spawn: (kind, at, elite) => spawn(a, kind, true, at, elite), spotAt: (near, o) => spotAt(a, near, o) }); // (prototype hidden_foes: who waits in a hidden place, a fixed number, advlost.js)

  if (a.run.relic) IT.takeRelic(a.ist, a.run.relic, 0);
  if (a.high) for (const hl of a.high.hills) if (hl.prize === "letters" && feetOk(a, hl.x, hl.y)) a.drops.push({ id: ++a.seq, kind: "letters", n: HILL_LETTERS, x: hl.x, y: hl.y, t: 1, shape: 0 }); // (loose letters on a hill worth the climb: a very top, a far end)
  for (const sp of a.jumpSpots) { // (what the test spots hold: the run's first Skipping stone in the plot, loose letters on the islet)
    if (sp.holds === "item" && !a.run.items.skipping_stone) a.drops.push({ id: ++a.seq, kind: "item", item: "skipping_stone", x: sp.x, y: sp.y, t: 1 });
    if (sp.holds === "letters") a.drops.push({ id: ++a.seq, kind: "letters", n: JP.ISLET_LETTERS, x: sp.x, y: sp.y, t: 1, shape: 0 });
  }
  applyItems(a);
  const hp = run && Array.isArray(run.hp) ? run.hp : null; // (health carried from the area before: a share of each one's)
  if (hp) a.inst.mine.forEach((f, i) => { if (typeof hp[i] === "number") f.hp = Math.max(1, Math.round(f.max * Math.max(0.05, Math.min(1, hp[i])))); });
  a.wagonOn = !!wagon; // (prototype road_fork: after a guardian one wagon waits, and the road is chosen on it)
  if (places && !map && (!laid || bossesNew)) PL.begin(a, a.calm ? null : GUARDIANS[guardianIdOf(a)].boss, { lair: (f) => !!(statsOf(f) || {}).mini }); // (prototype adv_boss_places: this guardian's own way in, room and road out, if he has them, bossplaces.js; last of all, with random numbers of its own, so the area is the same one)
  if (home) { a.jumpOn = false; HM.beginHome(a, home); return a; } // (prototype last_ending: the way home, nothing on it to fight)
  if (a.place && !fork) { // (nobody starts beside the way in: bossplace-far.js)
    const stays = (f) => !nearApi(a).may(f) || !!f.guardian, w = a.things.find((t) => t.kind === "waystone"), old = a.inst.starts.me;
    const to = w && startFor(a, w, Math.floor(a.place.h0 / battlemap.TILE), walker("grove"), (x, y) => !!flightsOf(a) && SW.inKeep(a.floors.flights, x, y), stays, (f) => !!(statsOf(f) || {}).mini);
    if (to) {
      a.inst.starts = { ...a.inst.starts, me: { x: to.x, y: to.y } }; placeApi(a).moveMe(to);
      startOver(a, to, w, { stays, spot: (k) => (a.near ? NR.startSpot(a, k, to, nearApi(a)) : null), back: (k) => a.ground.safeSpotNear(a.map, old.x + 26 * (k % 3) - 26, old.y, walker("grove"), { from: old }) });
    }
    else if (w) startClear(a, w, stays);
    if (w && a.walkIn) { PL.roomRound(a, w); PL.clearFinds(a, w); }
    if (w) WD.relay(a, w, seed || 1);
  }
  if (sign && a.place && !fork) WA.begin(a); // (prototype way_arrow: after a while an arrow leads to the way in)
  if (fork) { a.jumpOn = false; RF.beginFork(a, fork); return a; } // (the choice itself: a small ground of its own, nothing on it)
  if (a.jumpOn && !auto && ground.findPath === battlemap.findPath) routesOn(a);
  return a;
}
/** The guardian this area wakes (a GUARDIANS id): wakeGuardian's, asked before he is up. */
const guardianIdOf = (a) => { const g = guardianKey(a.area, a.bossesNew); return (a.bossIdeas && IDEA_ROWS[g]) || g; };
/** What bossplaces.js asks of the engine. */
const placeApi = (a) => ({
  brighten: HZ.brighten, addItem: (id, events) => addItem(a, id, events), wake: (at) => wakeGuardian(a, at), finish: (events) => { a.phase = "cleared"; end(a, true, events); },
  halt: () => LB.input(a.inst, { goTo: null }, "me"),
  moveMe: (to) => { // (as changeFloor moves it)
    const m = me(a);
    Object.assign(m, { x: to.x, y: to.y, vx: 0, vy: 0 });
    if (m.air && m.air.jump) m.air = null;
    a.jump = null; a.skid = null; a.edgeFor = 0; a.nearKeep = null;
    LB.input(a.inst, { goTo: null }, "me");
    a.park = parkSpot(a, Math.max(0, FL.floorAt(a.map, to.y)), to);
    freeMe(a, m);
  },
});
/** The way out taken, or a rest at the fire (prototype adv_boss_places). */
export const usePlaceThing = (a, thingId) => {
  const near = nearThing(a); if (!near || near.thing !== thingId) return [];
  const to = near.kind === "enter" && a.walkIn ? PL.seaEnd(a) || PL.wantIn(a) : PL.stairWay(a, thingId);
  if (to) { a.picked = null; LB.input(a.inst, { goTo: to }, "me"); return []; } // (prototype walk_in_ways: it walks in by itself; lava_stairs: up the steps and out)
  return PL.use(a, thingId, placeApi(a));
};

// ---------- floors above floors (prototype adv_floors; advfloors.js has the rules and the one-sheet idea) ----------
/** Not before a walked stairway (prototype walk_stairs). */
const offSteps = (fl, s) => !SW.inKeep(fl.flights, Math.floor(s.x / battlemap.TILE), Math.floor(s.y / battlemap.TILE));
/** A spot on floor 2 someone can walk to from its stairs, `far` px clear of the links' lower ends and of every find. */
function lowSpot(a, far = 110, tries = 40) {
  const fl = a.floors, F = a.map.floors[1], T = battlemap.TILE;
  for (let k = 0; k < tries; k++) {
    const p = { x: 24 + a.rand() * (a.width - 48), y: (F.y0 + 1) * T + a.rand() * (F.rows - 2) * T };
    const s = a.ground.safeSpotNear(a.map, p.x, p.y, walker("grove"), { from: fl.anchor });
    if (s && FL.floorAt(a.map, s.y) === 1 && a.things.every((t) => dist(t, s) > far) && fl.links.every((l) => dist(l.down, s) > Math.min(far, 70)) && offSteps(fl, s)) return s;
  }
  return null;
}
/** Where a find carried to floor 2 lies: on a laid-out floor its best place first (`heart`), then its nooks; else, and
 * once those are used, anywhere quiet (lowSpot). */
function findSpot(a, places) {
  const fl = a.floors;
  while (places.length) {
    const p = places.shift(), s = a.ground.safeSpotNear(a.map, p.x, p.y, walker("grove"), { from: fl.anchor });
    if (s && FL.floorAt(a.map, s.y) === 1 && dist(s, p) < 64 && a.things.every((t) => dist(t, s) > 90) && fl.links.every((l) => dist(l.down, s) > 60) && offSteps(fl, s)) return s;
  }
  return lowSpot(a, 110);
}
/** The links between the floors, and what is carried downstairs (advfloors.js FLOOR_AREAS has the numbers). With their
 * own random numbers from the area's seed, as the chests have. Stairs: an upper end the team can walk to and, directly
 * below it or as near as the ground allows, a lower end; the first also fixes which part of floor 2 is "the floor"
 * (everything below is walked to from it). Drops (they need the jump): a hole of three tiles square in open floor with
 * a way round it, and its landing right below. Then some of the area's own finds move down: no more of them than
 * before, only where they lie. */
function layFloors(a, plan, seed) {
  const fl = a.floors, map = a.map, T = battlemap.TILE, F = map.floors, W = walker("grove");
  const own = a.rand;
  a.rand = rng32(Math.imul((seed ^ 0xf1005) >>> 0, 2654435761) >>> 0);
  for (let k = 0; k < 4; k++) a.rand();
  try {
    const feet = (p) => [[-7, -5], [7, -5], [-7, 5], [7, 5]].every(([dx, dy]) => a.ground.canStand(map, p.x + dx, p.y + dy, W));
    const clearUp = (p, far) => a.things.every((t) => dist(t, p) > far) && fl.links.every((l) => dist(l.up, p) > far);
    const clearDown = (p, far) => a.things.every((t) => dist(t, p) > far) && fl.links.every((l) => dist(l.down, p) > far);
    const roomy = (p) => { // most of floor 2 can be walked to from here (not a pocket behind water)
      let n = 0, all = 0;
      for (let gy = 0; gy < 4; gy++) for (let gx = 0; gx < 8; gx++) {
        const q = { x: (gx + 0.5) * (a.width / 8), y: (F[1].y0 + (gy + 0.5) * (F[1].rows / 4)) * T };
        const s = a.ground.safeSpotNear(map, q.x, q.y, W, { from: p });
        all++; if (s && dist(s, q) < 56) n++;
      }
      return n >= all * 0.6;
    };
    const TR = (a.ground && a.ground.TERRAIN) || battlemap.TERRAIN;
    const open = (tx, ty, under = false) => { // plain open floor (`under`: whatever stands on it): walked on, dry, nothing on it, nothing that burns, flows or carries
      const t = TR[map.tiles[ty * map.cols + tx]];
      return !!t && t.walk && !t.fixed && !t.burn && !t.flow && !t.spikes && !t.heal && !battlemap.WATERY.has(t.id) && !(GROUND[t.id] && GROUND[t.id].watery) && !/rail|bridge/.test(t.id) && (under || a.ground.canStand(map, tx * T + 8, ty * T + 8, W));
    };
    const openAt = (p) => open(Math.floor(p.x / T), Math.floor(p.y / T));
    const slab = (p, w = 90, h = 48) => !!lay && a.things.some((t) => t.kind === "waystone" && Math.abs(t.x - p.x) < w && Math.abs(t.y - p.y) < h); // (never on the Waystone's slab, 144 x 49)
    const onSheet = (p) => ({ x: p.x, y: p.y + F[1].y0 * T }), lay = plan.lay || null, heart = lay ? onSheet(lay.heart) : null; // (a laid-out floor's own places)
    /** The lower end of a stairway: the nearest plain dry floor under its upper end (the first tries; then any footing). */
    const lowerEnd = (under, dry) => {
      if (!dry) return a.ground.safeSpotNear(map, under.x, under.y, W, fl.anchor ? { from: fl.anchor } : {});
      const tx = Math.floor(under.x / T), ty = Math.floor(under.y / T);
      let best = null;
      for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) {
        const x = tx + dx, y = ty + dy, p = { x: x * T + 8, y: y * T + 8 };
        if (x < 2 || x >= map.cols - 2 || y < F[1].y0 + 2 || y >= F[1].y0 + F[1].rows - 2 || !open(x, y) || !feet(p) || (heart && dist(p, heart) < 110)) continue; // (never beside its best find)
        if (!best || dist(p, under) < dist(best, under)) best = p;
      }
      if (!best || !fl.anchor) return best;
      const s = a.ground.safeSpotNear(map, best.x, best.y, W, { from: fl.anchor });
      return s && dist(s, best) < 2 ? best : null; // (walked to from the first stairway)
    };
    const veiled = (p, f) => FL.nearTop(map, f, p.y); // (so near a floor's top edge that, on a phone, the line said on arriving would cover the creature)
    const cutHole = (tx, ty, at) => {
      for (const [hx, hy] of FL.holeTiles(tx, ty)) map.tiles[hy * map.cols + hx] = FL.HOLE;
      const half = (FL.HOLE_TILES * T) / 2 + 6;
      if (Array.isArray(map.decals)) map.decals = map.decals.filter((d) => Math.abs(d.x - at.x) > half || Math.abs(d.y - at.y) > half);
    };
    if (fl.flights) walkedStairs(a, plan, { open, heart, onSheet });
    for (let n = fl.links.length ? plan.stairs : 0; n < plan.stairs; n++) for (let k = 0; k < (lay ? 300 : 90); k++) { // (the first 60 tries: dry floor at both ends, the stairways well apart; a laid-out floor, under corridors, tries on, closer together)
      const up = spotAt(a, null, n === 0 ? { min: 120, max: 420 } : { min: k < 60 ? 320 : k < 90 ? 220 : 160 });
      if (!up || !feet(up) || slab(up) || !clearUp(up, 80) || fl.links.some((l) => dist(l.up, up) < (k < 60 ? 360 : k < 90 ? 240 : 170)) || (k < 60 && !openAt(up))) continue;
      const under = FL.below(map, up);
      if (!under) continue;
      const down = lowerEnd(under, k < 60);
      if (!down || FL.floorAt(map, down.y) !== 1 || dist(down, under) > 96 || (lay && k < 45 && veiled(down, 1)) || !feet(down) || !clearDown(down, 70)) continue;
      if (!fl.anchor) { if (!roomy(down)) continue; fl.anchor = down; }
      fl.links.push({ id: fl.links.length + 1, kind: "stairs", up, down });
      break;
    }
    if (!fl.anchor) return; // (no stairway fits: the area stays one floor, and nothing is carried down)
    if (lay) { // (a laid-out floor: its area's rooms and corridors leave few places for a hole, so all of them are looked at, the best kind first)
      const hi = plan.up ? 1 : 0, lo = 1 - hi, end = (l, fl2) => (fl2 ? l.down : l.up); // (the floor the holes are in, and the one they land on)
      const top = hi ? F[1].y0 : F[1].off, start = a.inst.starts.me, fromHi = hi ? fl.anchor : start, fromLo = hi ? start : fl.anchor;
      const stands = (tx, ty) => { const t = TR[map.tiles[ty * map.cols + tx]]; return !(map.high && map.high.kind[ty * map.cols + tx]) && (open(tx, ty) || // (never in a hill, should the area have both)
        (!!t && t.walk && !t.fixed && !t.burn && !t.flow && !t.spikes && a.ground.canStand(map, tx * T + 8, ty * T + 8, W))); }; // (or shallow water)
      const fits = (tx, ty) => { // 2: floor all round the hole; 1: against a wall, but the floor beside it is one unbroken stretch, so whoever passed here still can; 0: no
        if (!FL.holeTiles(tx, ty).every(([x, y]) => stands(x, y))) return 0;
        const ring = FL.ringTiles(tx, ty).map(([x, y]) => stands(x, y)), n = ring.filter(Boolean).length;
        return n === ring.length ? 2 : n >= 8 && ring.filter((on, i) => on && !ring[(i + 1) % ring.length]).length === 1 ? 1 : 0;
      };
      const dry = (tx, ty) => FL.holeTiles(tx, ty).every(([x, y]) => open(x, y));
      const spots = [];
      if (a.jumpOn) for (let ty = Math.max(top + 3, 4); ty < Math.min(top + F[1].rows - 3, F[hi].y0 + F[hi].rows - 4); ty++) for (let tx = 4; tx < map.cols - 4; tx++) {
        const fit = fits(tx, ty);
        if (!fit) continue;
        const hole = { x: tx * T + 8, y: ty * T + 8 }, land = hi ? FL.above(map, hole) : FL.below(map, hole);
        if (land && feet(land) && stands(Math.floor(land.x / T), Math.floor(land.y / T))) spots.push({ tx, ty, hole, land, wet: (dry(tx, ty) ? 0 : 4) + (fit === 2 ? 0 : 2) + (openAt(land) ? 0 : 1) + (veiled(land, lo) ? 0.5 : 0), roll: a.rand() });
      }
      spots.sort((p, q) => p.wet - q.wet || p.roll - q.roll); // (dry at both ends in open floor first; then a wet landing, then beside a wall, then a hole in shallow water)
      const near = (p, q, far) => dist(p, q) <= far;
      const lays = (s, far, off = 140) => { // (`far` from finds and other ways, `off` from where the team steps in)
        if (fl.flights && [s.hole, s.land].some((p) => SW.inKeep(fl.flights, Math.floor(p.x / T), Math.floor(p.y / T), 1))) return false; // (no hole at the foot of a stair)
        if (slab(s.hole, 104, 56) || slab(s.land) || a.things.some((t) => near(t, s.hole, far) || near(t, s.land, Math.min(70, far))) || near(s.hole, start, off) || (heart && near(hi ? s.hole : s.land, heart, 80))) return false;
        if (fl.links.some((l) => near(end(l, hi), s.hole, far) || near(end(l, lo), s.land, Math.min(70, far)))) return false;
        const r = a.ground.safeSpotNear(map, s.hole.x, s.hole.y, W, { from: fromHi }), g = a.ground.safeSpotNear(map, s.land.x, s.land.y, W, { from: fromLo });
        return !!r && dist(r, s.hole) <= 2 && !!g && dist(g, s.land) <= 2; // (the team can walk to the hole, and from the landing on)
      };
      for (let n = 0; n < plan.drops; n++) {
        const s = spots.find((q) => lays(q, 110)) || spots.find((q) => lays(q, 64)) || spots.find((q) => lays(q, 64, 76)) || spots.find((q) => lays(q, 46, 76));
        if (!s) break;
        cutHole(s.tx, s.ty, s.hole);
        fl.links.push({ id: fl.links.length + 1, kind: "drop", ...(hi ? { from: 1 } : {}), up: hi ? s.land : s.hole, down: hi ? s.hole : s.land });
      }
    } else for (let n = 0; a.jumpOn && n < plan.drops; n++) for (let k = 0; k < 420; k++) { // (a tile of floor 1 that floor 2 lies under, tried at random)
      const tx = 4 + Math.floor(a.rand() * (map.cols - 8)), ty = F[1].off + 3 + Math.floor(a.rand() * (F[1].rows - 6)), up = { x: tx * T + 8, y: ty * T + 8 };
      let ok = ty > 3 && ty < F[0].rows - 4 && clearUp(up, 110) && dist(up, a.inst.starts.me) > 140;
      for (let dy = -2; dy <= 2 && ok; dy++) for (let dx = -2; dx <= 2 && ok; dx++) ok = open(tx + dx, ty + dy); // (the hole and a ring of open floor round it: a way round stays)
      const under = ok ? FL.below(map, up) : null;
      if (under && fl.flights && [up, under].some((p) => SW.inKeep(fl.flights, Math.floor(p.x / T), Math.floor(p.y / T), 1))) continue; // (no hole at the foot of a stair)
      if (!under || !feet(under) || !clearDown(under, 70) || (k < 320 && !openAt(under))) continue; // (a dry landing, while one can be found)
      const reach = a.ground.safeSpotNear(map, up.x, up.y, W, { from: a.inst.starts.me }), down = a.ground.safeSpotNear(map, under.x, under.y, W, { from: fl.anchor });
      if (!reach || dist(reach, up) > 2 || !down || dist(down, under) > 2) continue; // (the team can walk to the hole, and from the landing to the stairs)
      cutHole(tx, ty, up);
      fl.links.push({ id: fl.links.length + 1, kind: "drop", up, down: under });
      break;
    }
    const plain = a.things.filter((t) => t.kind === "satchel" && t.in == null && !t.hidden && !t.secret).slice(-plan.move.satchels);
    const chests = plan.move.chests.map((kind) => a.things.find((t) => t.kind === kind)).filter(Boolean);
    if (!lay) { for (const t of [...plain, ...chests]) { const s = lowSpot(a, 110); if (s) { t.x = s.x; t.y = s.y; } } return; }
    const nooks = lay.nooks.map(onSheet); // (laid out by hand: the best chest at its heart, the others in its nooks)
    for (let i = nooks.length - 1; i > 0; i--) { const j = Math.floor(a.rand() * (i + 1)); [nooks[i], nooks[j]] = [nooks[j], nooks[i]]; }
    const places = [heart, ...nooks];
    for (const t of [...chests, ...plain]) { const s = findSpot(a, places); if (s) { t.x = s.x; t.y = s.y; } }
    if (plan.letters) { // (loose letters beside the heart, as on a hill's top)
      const s = a.ground.safeSpotNear(map, heart.x + 26, heart.y + 10, W, { from: fl.anchor });
      if (s) a.drops.push({ id: ++a.seq, kind: "letters", n: plan.letters, x: s.x, y: s.y, t: 1, shape: 0 });
    }
  } finally { a.rand = own; }
}
/** (prototype walk_stairs) The area's walked stairways, dug into its own copy of the map: a hall in a wall of the lower
 * storey and, over it, a well in the floor of the upper one (advstairs.js finds the places). Where only one
 * finds a place there is one; where none does, the flat ones are laid as before. */
function walkedStairs(a, plan, { open, heart, onSheet }) {
  const fl = a.floors, map = a.map, T = battlemap.TILE, F = map.floors, TR = (a.ground && a.ground.TERRAIN) || battlemap.TERRAIN, W = walker("grove"), up = !!plan.up;
  const low = { ...F[up ? 0 : 1], floor: up ? 0 : 1 }, high = { ...F[up ? 1 : 0], floor: up ? 1 : 0 };
  const start = a.inst.starts.me, tile = (p) => ({ tx: Math.floor(p.x / T), ty: Math.floor(p.y / T) });
  const walk = (tx, ty) => a.ground.canStand(map, tx * T + 8, ty * T + 8, W);
  const wall = (tx, ty) => { const i = ty * map.cols + tx, t = TR[map.tiles[i]]; return !!t && !t.walk && !t.shots && (!map.propTiles[i] || may.has(i)) && t.id !== "cracked_wall"; };
  const may = new Set(); // (tiles with a thing on them that may be cleared away)
  for (const p of map.props) if (SW.loose(p)) for (let k = 0; k < (p.w || 1); k++) may.add(p.y * map.cols + p.x + k);
  const floor = (tx, ty) => { const i = ty * map.cols + tx; return open(tx, ty) || (may.has(i) && open(tx, ty, true)); };
  const wet = plan.layout === "hall", cave = !wet && !up; // (the drowned hall: its stairs rise out of the shallow water; the caves have no walls: advstairs.js spurs)
  const land = (tx, ty) => floor(tx, ty) || ((wet ? map.tiles[ty * map.cols + tx] === "flooded_floor" : cave && /^(shallows|still_pool|rock_pool)$/.test(map.tiles[ty * map.cols + tx])) && (walk(tx, ty) || may.has(ty * map.cols + tx)));
  const rock = (tx, ty) => { const i = ty * map.cols + tx, t = TR[map.tiles[i]]; return tx >= 0 && tx < map.cols && !!t && !/rail|bridge/.test(t.id) && t.id !== FL.HOLE && (!map.propTiles[i] || may.has(i)) && !(map.high && map.high.level[i]); };
  const rooms = [...(map.secrets || []), ...(map.roofs || [])].filter((r) => Number.isFinite(r.x0));
  const spots = [...a.things, ...(a.jumpSpots || []), start, ...(heart ? [heart] : []), ...(a.crew || [])];
  const plain = (p) => p.kind === "satchel" && p.in == null && !p.hidden && !p.secret; // (may be put a few steps on, where there is no other place)
  const clear = (tx, ty, w, h, off) => !spots.some((p) => !(off < 0.5 && plain(p)) && p.x > (tx - 1.5 * off) * T && p.x < (tx + w + 1.5 * off) * T && p.y > (ty - off) * T && p.y < (ty + h + 1.5 * off) * T)
    && !rooms.some((r) => tx < r.x0 + r.w && tx + w > r.x0 && ty < r.y0 + r.h && ty + h > r.y0);
  const look = (off, rib = up && !!plan.lay) => SW.placeStairs(map, { n: plan.stairs, low, high, shift: up ? F[1].y0 - F[1].off : F[1].off - F[1].y0, test: { floor, walk, wall, land, rock, bare: (tx, ty) => { const i = ty * map.cols + tx; return !map.propTiles[i] || may.has(i); } }, rand: a.rand, build: cave ? "rock" : rib,
    clear: (tx, ty, w, h) => clear(tx, ty, w, h, off) && !a.things.some((s) => s.kind === "waystone" && Math.abs(s.x - (tx + w / 2) * T) < w * 8 + 72 && Math.abs(s.y - (ty + h / 2) * T) < h * 8 + 24), // (never on the Waystone's slab, 144 x 49)
    start: up ? { low: tile(start), high: null } : { low: null, high: tile(start) } });
  let places = look(1);
  for (const off of [0.6, 0.3]) if (places.length < plan.stairs) { const more = look(off); if (more.length > places.length) places = more; } // (a crowded map: nearer to a find, still never on one)
  if (!cave && !up && places.length < plan.stairs) for (const off of [1, 0.3]) { const more = look(off, true); if (more.length > places.length) places = more; } // (the last ones: a short wall built beside the well)
  const wallHere = map.tiles[(low.y0 + 1) * map.cols + 1];
  for (const p of places) {
    SW.digStairs(map, p, { rail: FL.WALL, wall: cave ? FL.WALL : wallHere, dry: (id) => (cave && battlemap.WATERY.has(id) || /pool/.test(id) ? "cave_floor" : id === "flooded_floor" ? (TR.dungeon_lower_floor ? "dungeon_lower_floor" : "stone_floor") : id) });
    const link = { id: fl.links.length + 1, kind: "stairs", walk: true, up: SW.middle(up ? p.up : p.down), down: SW.middle(up ? p.down : p.up) };
    for (const f of [p.up, p.down]) { f.link = link.id; fl.flights.push(f); }
    map.flights = fl.flights; // (for the air: no drop falls on them)
    fl.links.push(link);
    if (!fl.anchor) fl.anchor = SW.landing(up ? p.down : p.up);
  }
  for (const t of a.things) if (plain(t) && fl.flights.length) { // (such a satchel: to the nearest open spot beside the stairs)
    const { tx, ty } = tile(t);
    if (!SW.inKeep(fl.flights, tx, ty) && a.ground.canStand(map, t.x, t.y, W)) continue;
    let best = null;
    for (let y = ty - 9; y <= ty + 9; y++) for (let x = tx - 9; x <= tx + 9; x++) { const q = { x: x * T + 8, y: y * T + 8 }, d = dist(q, t); if ((!best || d < best.d) && FL.floorAt(map, q.y) === FL.floorAt(map, t.y) && x > 0 && x < map.cols && open(x, y) && !SW.inKeep(fl.flights, x, y) && a.things.every((o) => o === t || dist(o, q) > 40)) { const s = a.ground.safeSpotNear(map, q.x, q.y, W, { from: FL.floorAt(map, q.y) === 0 ? start : fl.anchor }); if (s && dist(s, q) < 2) best = { ...q, d }; } }
    if (best) { t.x = best.x; t.y = best.y; }
  }
  if (places.length) { const lean = SW.leanLadders(map, fl.flights, (tx, ty) => floor(tx, ty)); if (lean.length) fl.ladders = lean; }
}
/** The area's walked flights, if it has any; the flight at the other end of `f`; those on one floor. */
const flightsOf = (a) => (a.floors && a.floors.flights && a.floors.flights.length ? a.floors.flights : null);
const onSteps = (a, p) => !!flightsOf(a) && !!SW.flightAt(a.floors.flights, p);
const otherEnd = (a, f) => a.floors.flights.find((o) => o.link === f.link && o !== f);
/** Which floor someone stands on (0 or 1); an area without floors: 0. */
export const floorOf = (a, p) => (a.floors && p ? Math.max(0, FL.floorAt(a.map, p.y)) : 0);
/** The nearest stairway's end on the floor `p` is on ({x, y}), for something that wants the other floor; null without. */
export function stairsFrom(a, p) {
  if (!a.floors) return null;
  const fl = floorOf(a, p);
  const ends = a.floors.links.filter((l) => l.kind === "stairs").map((l) => { const f = l.walk && a.floors.flights.find((o) => o.link === l.id && o.floor === fl); return f ? SW.tapped([f], { x: (f.x0 + f.x1) / 2, y: f.mouth + SW.through(f) }) : fl === 0 ? l.up : l.down; });
  return ends.sort((x, y) => dist(x, p) - dist(y, p))[0] || null;
}
/** The creature is on another floor now: at `to`. The attacks that were on their way are left behind, whatever it was
 * aiming at is let go, and the screen fades in. By the stairs, the foes that were after it close by come too, a moment
 * later, one after another (never a guardian, a mini boss, nor one that is rooted). */
function changeFloor(a, to, by, events, from = null, walked = null) {
  const fl = a.floors, m = me(a), c = a.inst.ctl && a.inst.ctl.me, held = walked && c && c.move ? { ...c.move } : null; // (`walked`: the flight one comes out on, prototype walk_stairs)
  if (by === "stairs" && from) {
    let k = 0;
    for (const f of a.foes) if (f.state === "chase" && !f.guardian && !(FOES[f.kind] || {}).mini && !f.leave && !f.hidden && !statsOf(f).rooted && dist(f, from) <= FL.FOLLOW_R) f.follow = { at: a.inst.time + FL.FOLLOW_S + 0.35 * k++, x: to.x, y: to.y, ...(walked ? { flight: walked.id } : {}) };
  }
  Object.assign(m, { x: to.x, y: to.y, vx: 0, vy: 0 });
  if (m.air && m.air.jump) m.air = null;
  a.jump = null; a.skid = null; a.edgeFor = 0;
  LB.input(a.inst, { goTo: null }, "me");
  for (let i = a.zones.length - 1; i >= 0; i--) if (!a.zones[i].landed) a.zones.splice(i, 1);
  a.engaged = null; a.picked = null;
  Object.assign(fl, { at: Math.max(0, FL.floorAt(a.map, to.y)), fadeT: FL.FADE_S, dwell: 0, cool: by === "stairs" ? { x: to.x, y: to.y } : null, outTold: true });
  a.park = parkSpot(a, fl.at, to); // (the stand-in rests in a far corner of this floor, as it does in a one-floor area)
  freeMe(a, m);
  const asleep = fl.at > 0 && a.phase === "explore" && a.things.some((t) => t.kind === "waystone" && !t.awake); // (so nobody searches this floor for the Waystone: said the first time, and after a fall)
  events.push({ kind: "floor", by, floor: fl.at, x: m.x, y: m.y, ...(fl.plan.there ? { say: fl.at > 0 ? fl.plan.there : fl.plan.back } : {}), ...(asleep && (by === "drop" || !fl.wayTold) ? { way: fl.plan.up ? "below" : "above" } : {}) });
  if (asleep) fl.wayTold = true;
  if (!walked) return;
  // (still walking: the stick or the keys go on as they are held; after a tap it walks off the stairs by itself. Nothing on
  // this floor begins an attack in the first moment, while the picture is still coming up)
  fl.cool = null; fl.coming = walked.id;
  LB.input(a.inst, held ? { move: held } : { goTo: SW.landing(walked, to.x) }, "me");
  for (const f of a.foes) if (!f.leave && dist(f, to) < 260) f.nextAt = Math.max(f.nextAt, a.inst.time + STAIR_CALM_S);
}
/** Seconds after coming out of a walked stairway before a foe there begins an attack. */
const STAIR_CALM_S = 0.8;
/** (prototype walk_stairs) The creature on a flight: walking on through its far end it is on the other floor, still
 * walking. Only its own steps do that: never a knock, a jump or an attack's dash. While the guardian is up the fog stands
 * half way and turns it back. `dark`: how dark the picture is, 0..1, as it nears the end. */
function flightTick(a, h, events, m) {
  const fl = a.floors, f = SW.flightAt(fl.flights, m), c = a.inst.ctl && a.inst.ctl.me;
  let want = 0;
  if (!f) fl.coming = null;
  if (f) {
    const way = c && c.move ? c.move.y : c && c.dest && c.path && c.path.length ? c.path[0].y - m.y : 0, on = way * SW.through(f) > 0.01, left = SW.leftIn(f, m);
    if (a.phase === "guardian") {
      const most = f.mouth + SW.through(f) * (Math.abs(f.end - f.mouth) * SW.SHUT_AT);
      if ((m.y - most) * SW.through(f) > 0) {
        m.y = most; m.vy = 0;
        if (on && a.inst.time - fl.told > 3) { fl.told = a.inst.time; events.push({ kind: "floor-shut", x: m.x, y: m.y }); }
        if (c && c.dest) LB.input(a.inst, { goTo: null }, "me");
      }
    } else if (on && !m.dash && !m.thrown && !m.air && !m.under && !(m.stun > 0)) {
      if (fl.coming === f.id && left > SW.TURN_AT + SW.DARK_RUN) fl.coming = null;
      want = Math.max(0, Math.min(1, 1 - (left - SW.TURN_AT) / SW.DARK_RUN));
      if (left <= SW.TURN_AT) {
        const to = otherEnd(a, f);
        fl.dark = 0;
        changeFloor(a, SW.comeIn(to, (m.x - f.x0) / (f.x1 - f.x0)), "stairs", events, { x: m.x, y: m.y }, to);
        return;
      }
    }
  }
  fl.dark = want > (fl.dark || 0) ? want : Math.max(want, (fl.dark || 0) - h * 5);
}
/** While the guardian is up the fog holds the links shut on the guardian's own floor; from another floor the way back to it is open. */
export function guardianShuts(a, m) {
  if (a.phase !== "guardian" || PL.waiting(a)) return false;
  const g = a.foes.find((f) => f.id === a.guardian && !f.leave);
  return !g || floorOf(a, g) === floorOf(a, m);
}
/** Whether a point is on a floor the area's hazard doesn't reach (FLOOR_AREAS `hazard`: "first"). */
const hazardFree = (a, p) => !!a.floors && a.floors.plan.hazard === "first" && !!p && FL.floorAt(a.map, p.y) !== 0;
/** Each moment: the fade runs down, the foes that follow by the stairs arrive, and the creature standing on a stairway
 * for a moment is taken to its other end (not in the air, not with cards open, not while the guardian is up: the fog
 * holds the links shut then). The stairs it has just arrived by wait until it has stepped off them. */
function floorsTick(a, h, events) {
  const fl = a.floors, m = me(a);
  if (fl.fadeT > 0) fl.fadeT = Math.max(0, fl.fadeT - h);
  for (const f of a.foes) {
    if (!f.follow || a.inst.time < f.follow.at) continue;
    const to = f.follow;
    f.follow = null;
    const fly = to.flight && SW.comeIn(fl.flights.find((o) => o.id === to.flight), a.rand()); // (up or down the steps after it)
    if (f.leave || !m || m.fainted || FL.floorAt(a.map, m.y) !== FL.floorAt(a.map, to.y)) continue; // (the creature went back: it stays where it is)
    const s = fly || a.ground.safeSpotNear(a.map, to.x + (a.rand() - 0.5) * 36, to.y + (a.rand() - 0.5) * 36, walker(f.type), { from: to });
    if (!s) continue;
    Object.assign(f, { x: s.x, y: s.y, home: fly ? SW.landing(fl.flights.find((o) => o.id === to.flight)) : { x: s.x, y: s.y }, path: null, wanderTo: null, state: "chase" });
    f.nextAt = Math.max(f.nextAt, a.inst.time + 0.8);
    events.push({ kind: "floor-foe", foe: f.id, x: s.x, y: s.y });
  }
  if (!m || m.fainted) return;
  fl.at = Math.max(0, FL.floorAt(a.map, m.y));
  if (a.jump || shielded(a)) { fl.dwell = 0; if (fl.dark) fl.dark = Math.max(0, fl.dark - h * 5); return; }
  if (fl.flights && fl.flights.length) flightTick(a, h, events, m);
  // (told of once as one comes near it, not as one comes in by it)
  const near = FL.outNear(fl.links, fl.at, m);
  if (!near || near.d > FL.OUT_SAY + 24) fl.outTold = false;
  else if (near.d <= FL.OUT_SAY && !fl.outTold) { fl.outTold = true; events.push({ kind: "way-out", x: near.link.down.x, y: near.link.down.y }); }
  // the opening itself: one's own step down into it goes out at once, whatever one came in by; pushed into it, after a moment
  const out = FL.outAt(fl.links, fl.at, m);
  if (out) {
    if (guardianShuts(a, m)) { if (a.inst.time - fl.told > 3) { fl.told = a.inst.time; events.push({ kind: "floor-shut", x: m.x, y: m.y }); } return; }
    const c = a.inst.ctl && a.inst.ctl.me, own = c && (c.move ? c.move.y > 0.01 : !!c.dest) && !m.dash && !m.thrown && !m.air && !(m.stun > 0);
    fl.dwell += h;
    if (own || fl.dwell >= FL.STAIR_S) changeFloor(a, out.to, "stairs", events, out.here);
    return;
  }
  const st = FL.onStairs(fl.links, fl.at, m);
  if (!st) { fl.dwell = 0; if (fl.cool && dist(m, fl.cool) > FL.STAIR_OFF) fl.cool = null; return; }
  if (fl.cool && dist(st.here, fl.cool) < 2) return;
  if (guardianShuts(a, m)) { if (a.inst.time - fl.told > 3) { fl.told = a.inst.time; events.push({ kind: "floor-shut", x: m.x, y: m.y }); } return; }
  fl.dwell += h;
  if (fl.dwell >= FL.STAIR_S) changeFloor(a, st.to, "stairs", events, st.here);
}

// ---------- Cíbola (advcanyon.js): its secrets, its doors, its sand pits ----------
/** The secrets of a laid-out area, at the spots its layout gives them (their rules: advsecrets.js seals, plates, camp,
 * feather_door). Each opens onto a satchel of 1 real card and no letters, as every secret does. The seal stones' order
 * comes from its own random numbers, so nothing else's draws move. */
function layCanyon(a, seed) {
  const C = a.map.canyon, R = C.rooms, api = areaApi(a);
  const rnd = rng32(Math.imul((seed ^ 0x5ea15) >>> 0, 2654435761) >>> 0);
  for (let k = 0; k < 4; k++) rnd();
  const prize = (t, at) => api.addThing({ kind: "satchel", x: at.x, y: at.y, open: false, hidden: true, in: t.id, secret: false, free: true });
  // the seal room: four stones lit in the order the slab shows; the vault's door opens on the plinth
  const order = [1, 2, 3, 4];
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const marks = R.stones.map((p, k) => ({ x: Math.round(p.x), y: Math.round(p.y), n: order[k], lit: false, chimed: -9 }));
  const seals = api.addThing({ kind: "seals", x: R.slab.x, y: R.slab.y + 10, marks, next: 1, ordered: true, mark: "seal", done: false, door: "vault" });
  prize(seals, R.plinth);
  // the plate room: push the block along its lane onto the plate
  const plate = api.addThing({ kind: "plates", look: "temple", x: R.plate.x, y: R.plate.y, crate: { x: R.block.x, y: R.block.y, x0: R.block.x, y0: R.block.y }, stuck: 0, done: false });
  prize(plate, { x: R.plate.x, y: R.plate.y - 22 });
  // the searcher's cold camp, in the west cave
  const camp = api.addThing({ kind: "camp", x: R.camp.x, y: R.camp.y, r: 18 });
  prize(camp, { x: R.camp.x, y: R.camp.y + 12 });
  // the locked room: its door (shown only where the mini bosses' keys exist) and what waits behind it
  const kd = a.map.keyDoor;
  if (kd && kd.shown) {
    const door = api.addThing({ kind: "feather_door", x: kd.x, y: kd.y, keyId: kd.keyId, from: kd.from, door: "key" });
    prize(door, R.keyPrize);
  }
}
/** A first area's moments (advmoments.js): each holds back one of the ordinary satchels already placed outdoors, and
 * stands at its spot as a secret that is nothing until its time comes. The satchel shows when the player walks to the
 * moment, or by itself when the moment ends or the guardian wakes: it is never lost and nothing is added. */
function layMoments(a, seed) {
  const api = areaApi(a), T = battlemap.TILE;
  const foot = a.map.floors ? a.map.floors[0].rows * T : a.height; // (an area with floors: only what lies on the first)
  const held = a.things.filter((t) => t.kind === "satchel" && !t.hidden && !t.in && !t.open && !t.free && t.y < foot);
  for (const mo of MO.rollMoments(a.area, seed, held.length)) {
    const s = held.splice(mo.pick % held.length, 1)[0];
    const t = api.addThing({ kind: mo.id, x: s.x, y: s.y, from: mo.at, until: mo.at + mo.lasts, on: false, late: false, moment: true });
    s.hidden = true; s.in = t.id;
  }
}
/** A door of a laid-out area opens: its posts go, and the way through is walkable (new lists, never a change in
 * place: the ways-through are remembered by the list of what stands). */
export function openDoor(a, id, events = a.fired) {
  const door = a.map.canyon && a.map.canyon.doors[id];
  if (!door || door.open) return false;
  door.open = true;
  a.map.props = a.map.props.filter((p) => p.door !== id);
  a.map.propTiles = a.map.propTiles.slice();
  for (const t of door.tiles) a.map.propTiles[t.ty * a.map.cols + t.tx] = null;
  const mid = door.tiles[1] || door.tiles[0];
  if (mid) events.push({ kind: "door-open", door: id, x: (mid.tx + 0.5) * battlemap.TILE, y: (mid.ty + 0.5) * battlemap.TILE });
  return true;
}
/** Each moment: the sand pits pull whoever walks near on the ground, and swallow whoever stays in one (advpits.js). The
 * player's creature in the air is out of it; a guardian is never pulled. It never takes a creature's last health. */
function pitsTick(a, h, events) {
  if (a.phase === "cleared") return; // (the guardian down: nothing hurts on the way to the doors)
  const m = me(a), who = [];
  if (m && !m.fainted) who.push({ id: "me", x: m.x, y: m.y - HIT_UP, safe: !!a.jump || shielded(a) || m.grace > 0 });
  for (const f of a.foes) if (!f.leave && !f.fly && !f.hidden) who.push({ id: f.id, x: f.x, y: f.y - HIT_UP, safe: !!f.guardian || !!statsOf(f).rooted });
  for (const e of PT.stepPits(a.pits, h, who)) {
    const t = e.id === "me" ? m : a.foes.find((f) => f.id === e.id);
    if (!t) continue;
    if (e.what === "pull") {
      if (t === m) slideMe(a, m, e.dx, e.dy);
      else if (a.ground.canStand(a.map, t.x + e.dx, t.y + e.dy, walker(t.type))) { t.x += e.dx; t.y += e.dy; }
      continue;
    }
    const at = a.ground.safeSpotNear(a.map, e.to.x, e.to.y + HIT_UP, walker(t === m ? "grove" : t.type), { from: { x: t.x, y: t.y } }) || { x: t.x, y: t.y };
    events.push({ kind: "pit", what: "swallow", who: e.id, pit: e.pit, x: t.x, y: t.y, to: at });
    if (t === m) {
      const dmg = Math.min(m.max * e.hurt, Math.max(0, m.hp - 1)); // (a little, and never its last health: a pit ends no run)
      if (dmg > 0) events.push(...LB.hurtFrom(a.inst, "me", dmg, { move: "hazard", dir: unit(at.x - m.x, at.y - m.y) }).map((x) => ({ ...x, hazard: true })));
      Object.assign(m, { x: at.x, y: at.y, vx: 0, vy: 0 });
      LB.input(a.inst, { goTo: null }, "me");
      freeMe(a, m);
    } else { hurtFoe(a, t, Math.min(t.max * e.hurt, Math.max(0, t.hp - 1)), events); Object.assign(t, { x: at.x, y: at.y, path: null }); }
  }
}

/** Loose letters on a hill's top (before the fog scales them), for the climb. */
export const HILL_LETTERS = 18;
const feetOk = (a, x, y) => a.ground.canStand(a.map, x, y, walker("grove"));
/** Ground a hill or a test spot may be built on: plain, dry, walkable, nothing special on it; a bush, a rock or a tree
 * there may go (what a shot would break, never a landmark or a secret's prop). */
function buildable(map, ground, soft = false) {
  const T = battlemap.TILE, TR = (ground && ground.TERRAIN) || battlemap.TERRAIN;
  return (tx, ty) => {
    const t = TR[map.tiles[ty * map.cols + tx]];
    if (!t || !t.walk || t.fixed || (!soft && t.speed < 0.75) || t.burn || t.heal || t.flow || t.spikes || battlemap.WATERY.has(t.id) || /floor|carpet|bridge/.test(t.stands || t.id)) return false; // (by what it stands in for: the fort's scorched floor is burnt earth)
    const x = (tx + 0.5) * T, y = (ty + 0.5) * T;
    return ground.canStand(map, x, y, walker("grove")) || (ground.breakableAt || battlemap.breakableAt)(map, x, y);
  };
}
/** The hills (prototype adv_high_ground; advheight.js layHigh) on the area's own copy of its map. What stood on a
 * tile that became cliff or ramp goes (and the ground just outside a ramp is cleared, to walk up to it); what stands
 * on a hill's top stays, so a hill keeps its trees. `set`: the cliff pictures its hills are drawn with. */
function layHills(map, ground, plan, set = null, steps = false) {
  const st = map.starts && map.starts.me;
  if (!st || !map.cols || !map.tiles) return null;
  const T = battlemap.TILE, TR = (ground && ground.TERRAIN) || battlemap.TERRAIN;
  const before = map.tiles.slice();
  const feet = walker("grove");
  const high = HG.layHigh(map, st, buildable(map, ground), plan, T, {
    soft: buildable(map, ground, true), // (a knoll in the marsh stands in the mud)
    wet: (tx, ty) => { const t = TR[map.tiles[ty * map.cols + tx]]; return !!t && battlemap.WATERY.has(t.id); },
    walk: (tx, ty) => ground.canStand(map, (tx + 0.5) * T, (ty + 0.5) * T, feet), // (a hill never cuts off what could be walked to)
  });
  if (!high) return null;
  if (set) high.set = set;
  const breakIt = ground.breakProp || battlemap.breakProp;
  for (let i = 0; i < high.level.length; i++) {
    if (!high.level[i] || !(map.tiles[i] === HG.CLIFF || high.ramp[i])) continue;
    const tx = i % map.cols, ty = Math.floor(i / map.cols);
    breakIt(map, (tx + 0.5) * T, (ty + 0.5) * T);
    if (high.ramp[i]) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) breakIt(map, (tx + dx + 0.5) * T, (ty + dy + 0.5) * T);
  }
  if (Array.isArray(map.decals)) map.decals = map.decals.filter((d) => { const i = Math.floor(d.y / T) * map.cols + Math.floor(d.x / T); return before[i] === map.tiles[i] && !high.ramp[i]; });
  if (steps) freeSteps(map, HS.stairsOf(high));
  return high;
}
/** (prototype hill_stairs) Nothing stands within two tiles of a stair's foot or head, and nothing tall just before it. */
function freeSteps(map, stairs) {
  const wide = (p) => p.w || 1, tallOne = (p) => { const d = battlemap.PROPS[p.adv] || battlemap.PROPS[p.id]; return !d || d.size[1] > 32; };
  const inWay = (p) => { for (let k = 0; k < wide(p); k++) if (HS.inKeep(stairs, p.x + k, p.y, tallOne(p) ? HS.TALL - HS.CLEAR : 0)) return true; return false; };
  const go = new Set((map.props || []).filter((p) => SW.loose(p) && inWay(p)));
  if (go.size) {
    map.props = map.props.filter((p) => !go.has(p)); map.propTiles = map.propTiles.slice();
    if (Array.isArray(map.advProps)) map.advProps = map.advProps.filter((p) => ![...go].some((q) => q.x === p.x && q.y === p.y));
    for (const p of go) for (let k = 0; k < wide(p); k++) map.propTiles[p.y * map.cols + p.x + k] = null;
  }
  if (Array.isArray(map.decals)) map.decals = map.decals.filter((d) => !HS.nearStair(stairs, d.x, d.y));
}
/** The jump's test spots (prototype adv_jump; advjump.js laySpots) on the area's own copy of its map: only plain, dry
 * ground is built on; a bush, a rock or a tree in the way goes (what a shot would break, never a landmark or a
 * secret's prop), and so do the small ground pictures (decals) on the changed tiles. */
function layJumpSpots(map, ground) {
  const st = map.starts && map.starts.me;
  if (!st || !map.cols || !map.tiles) return [];
  const T = battlemap.TILE, TR = (ground && ground.TERRAIN) || battlemap.TERRAIN;
  const before = map.tiles.slice();
  const open = (tx, ty) => {
    const t = TR[map.tiles[ty * map.cols + tx]];
    if (!t || !t.walk || t.fixed || t.speed < 0.75 || t.burn || t.heal || t.flow || t.spikes || battlemap.WATERY.has(t.id) || /floor|carpet|bridge/.test(t.stands || t.id)) return false;
    const x = (tx + 0.5) * T, y = (ty + 0.5) * T;
    return ground.canStand(map, x, y, walker("grove")) || (ground.breakableAt || battlemap.breakableAt)(map, x, y);
  };
  // (with a second floor on the sheet, floor 1's last row is an edge, not the middle of a taller map: else the fenced plot could stand against it and shut a corner off)
  const spots = JP.laySpots(map.floors ? { ...map, rows: map.floors[0].rows } : map, st, open, T);
  const breakIt = ground.breakProp || battlemap.breakProp;
  for (const sp of spots) { const half = (sp.size - 1) / 2 * T; for (let dy = -half; dy <= half; dy += T) for (let dx = -half; dx <= half; dx += T) breakIt(map, sp.x + dx, sp.y + dy); }
  if (spots.length && Array.isArray(map.decals)) map.decals = map.decals.filter((d) => { const i = Math.floor(d.y / T) * map.cols + Math.floor(d.x / T); return before[i] === map.tiles[i]; });
  return spots;
}

/** The stand-in in the player's battle: never moves by itself, never attacks, never faints (its health is huge). */
function standIn() {
  return { name: "", type: "grove", max: BIG, hp: BIG, atk: 16, def: 14, spd: 18, moves: ["tackle"], look: { species: null } };
}
const me = (a) => LB.current(a.inst, "me");
const fog = (a) => A.fogOf(a.run.minutes, a.level, a.run.cleared);
const walker = (type) => ({ type, species: null });
const shielded = (a) => !!a.seal || !!a.picking || a.inst.time < a.popUntil; // (picking: a Muffle cart's three on screen)
// The focus shield (prototype "pve_focus", livebattle.js `focus`): while a move's card is open (its first FOCUS_S) no foe
// starts an attack, so the player can read it; what was already on its way (a danger zone down, a repeat of a move
// begun before) still lands. The foes go on placing themselves, and strike once it drops.
const focused = (a) => LB.focusOn(a.inst);

/** Where the stand-in waits when no foe is near: the corner of the map furthest from the player's start. */
function parkSpot(a, floor = 0, from = a.inst.starts.me) {
  const s = from;
  const F = a.map && a.map.floors ? a.map.floors[floor] : null; // (prototype adv_floors: a corner of the creature's own floor)
  const top = F ? F.y0 * battlemap.TILE : 0, foot = F ? (F.y0 + F.rows) * battlemap.TILE : a.height;
  const corners = [[24, top + 24], [a.width - 24, top + 24], [24, foot - 24], [a.width - 24, foot - 24]].map(([x, y]) => ({ x, y }));
  corners.sort((p, q) => dist(q, s) - dist(p, s));
  return corners[0];
}

/** A spot on the map someone can walk to from the start: `near` it if given, else somewhere at random between `min`
 * and `max` px from the player's start. */
function spotAt(a, near = null, { min = 0, max = 1e9, type = "grove", tries = 30 } = {}) {
  const from = a.inst.starts.me, kept = {};
  for (let k = 0; k < tries; k++) {
    const p = near || { x: 24 + a.rand() * (a.width - 48), y: 24 + a.rand() * ((a.map.canyon ? a.map.floors[0].rows * battlemap.TILE : a.place ? a.place.h0 : a.height) - 48) }; // (a laid-out area: outdoors, never in the band of rock over its insides)
    const s = a.ground.safeSpotNear ? a.ground.safeSpotNear(a.map, p.x, p.y, walker(type), { from, kept }) : p;
    if (!s || (!near && a.pits && PT.inPit(a.pits, s.x, s.y, 8))) continue; // (nothing is put in a sand pit's reach)
    if (!near && a.hillStairs && HS.nearStair(a.hillStairs, s.x, s.y)) continue; // (nor at the foot or the head of a hill's stair)
    const d = dist(s, from);
    if (d >= min && d <= max) return s;
    if (near) return s;
  }
  return null;
}

/** Whether the Waystone's walkable slab (things/waystone_base.png, 144x49, the stone's foot at its 72,24) lies all on
 * ground a creature can stand on, so it never hangs over water or a wall. */
function slabFits(a, p) {
  if (!p || !a.ground.canStand) return true;
  for (let dx = -64; dx <= 64; dx += 8) for (let dy = -18; dy <= 20; dy += 6) if (!a.ground.canStand(a.map, p.x + dx, p.y + dy, walker("grove"))) return false;
  return true;
}
/** The nearest spot to `p` where the slab fits, searched ring by ring out to 480 px (no random draws: nothing else moves). */
function slabNear(a, p) {
  if (!p || slabFits(a, p)) return p;
  const from = a.inst.starts.me;
  for (let r = 24; r <= 480; r += 24) {
    const n = Math.max(8, Math.round((Math.PI * 2 * r) / 24));
    for (let k = 0; k < n; k++) {
      const q = { x: p.x + Math.cos((k / n) * Math.PI * 2) * r, y: p.y + Math.sin((k / n) * Math.PI * 2) * r };
      if (q.x < 72 || q.y < 30 || q.x > a.width - 72 || q.y > a.height - 30) continue;
      const s = a.ground.safeSpotNear ? a.ground.safeSpotNear(a.map, q.x, q.y, walker("grove"), { from }) : q;
      if (s && dist(s, from) >= 300 && slabFits(a, s)) return s;
    }
  }
  return p;
}

/** The room the Waystone keeps from the hills (tiles each way, west-east and north-south; prototype adv_high_ground):
 * its guardian wakes beside it and needs open ground to fight on, never a cliff at its back or a hilltop to be stuck on. */
const WAY_ROOM = [6, 5];
/** Whether no raised ground lies within the Waystone's room of `p`. */
function offHills(a, p) {
  const g = a.high, T = battlemap.TILE, tx = Math.floor(p.x / T), ty = Math.floor(p.y / T);
  for (let y = ty - WAY_ROOM[1]; y <= ty + WAY_ROOM[1]; y++) for (let x = tx - WAY_ROOM[0]; x <= tx + WAY_ROOM[0]; x++) if (x >= 0 && y >= 0 && x < g.cols && y < g.rows && g.level[y * g.cols + x]) return false;
  return true;
}
/** The Waystone's place with hills about: where it would stand anyway if that is clear of them, or the nearest spot
 * that is (its slab fitting, still far from the start), ring by ring; no random draws. On a map that has none, as it was. */
function wayOffHills(a, p) {
  if (!a.high || !a.high.level || offHills(a, p)) return p;
  const from = a.inst.starts.me;
  for (let r = 24; r <= 720; r += 24) {
    const n = Math.max(8, Math.round((Math.PI * 2 * r) / 24));
    for (let k = 0; k < n; k++) {
      const q = { x: p.x + Math.cos((k / n) * Math.PI * 2) * r, y: p.y + Math.sin((k / n) * Math.PI * 2) * r };
      if (q.x < 72 || q.y < 30 || q.x > a.width - 72 || q.y > a.height - 30) continue;
      const s = a.ground.safeSpotNear ? a.ground.safeSpotNear(a.map, q.x, q.y, walker("grove"), { from }) : q;
      if (s && dist(s, from) >= 300 && offHills(a, s) && slabFits(a, s)) return s;
    }
  }
  return p;
}

/** The Waystone (far from the start, on its slab) and the satchels, spread out. */
function placeThings(a) {
  const way = a.world ? a.world.way : wayOffHills(a, slabNear(a, spotAt(a, a.inst.starts.foe) || spotAt(a, null, { min: 600 }) || { x: a.width - 40, y: a.height / 2 }));
  a.things.push({ id: ++a.seq, kind: "waystone", x: way.x, y: way.y, need: A.WAYSTONE_CARDS, got: 0, awake: false });
  const up = a.high ? a.high.hills.filter((hl) => hl.prize === "satchel").slice(0, 2) : []; // (prototype adv_high_ground: something worth the climb: one of the area's own satchels, none added)
  for (let i = 0; i < (a.world ? WD.BIG_AREAS[a.area].satchels : SATCHELS); i++) {
    let s = null;
    if (i < up.length && feetOk(a, up[i].x, up[i].y) && a.things.every((t) => dist(t, up[i]) > 60)) s = { x: up[i].x, y: up[i].y };
    for (let k = 0; k < 12 && !s; k++) {
      const p = spotAt(a, null, { min: 180 });
      if (p && a.things.every((t) => dist(t, p) > 220)) s = p;
    }
    if (s) a.things.push({ id: ++a.seq, kind: "satchel", x: s.x, y: s.y, open: false });
  }
}
/** The areas team's chests (advchests.js): a big chest, a vault, a Muffle cart, a cloaked chest. Placed with their own
 * random numbers from the area's seed, so the area's own (its foes, its spawns) run as they always did. */
function placeChests(a, seed) {
  const own = a.rand;
  a.rand = rng32(Math.imul((seed ^ 0xc4e57) >>> 0, 2654435761) >>> 0);
  for (let k = 0; k < 4; k++) a.rand(); // (mixed, and the first draws thrown away: close seeds start alike)
  try {
    for (const c of CH.chestsFor(a)) {
      let s = null;
      // (placed last, after the secrets: up to 60 spots tried, 160 px from everything else for the first 12, then 110,
      // so even the Sunken dungeon's narrow cells hold every chest rolled)
      for (let k = 0; k < 60 && !s; k++) {
        const p = spotAt(a, null, { min: 180 });
        if (p && a.things.every((t) => dist(t, p) > (k < 12 ? 160 : 110))) s = p;
      }
      if (s) a.things.push({ id: ++a.seq, ...c, x: s.x, y: s.y, open: false });
    }
  } finally { a.rand = own; }
}

/** The footbridges and lily pads (CROSSINGS): bridges across the river's current where it runs in one band, away from
 * the falls pool and the race and from each other; a bridge north to south across the race; a row of pads elsewhere. */
function placeCrossings(a) {
  a.crossings = [];
  const want = CROSSINGS[a.area];
  const { cols, rows, tiles } = a.map;
  if (!want || !cols || !tiles) return;
  const T = battlemap.TILE;
  const at = (x, y) => (x >= 0 && y >= 0 && x < cols && y < rows ? tiles[y * cols + x] : null);
  const rowHas = (y, id) => { for (let x = 0; x < cols; x++) if (at(x, y) === id) return true; return false; };
  const race = []; const pool = [];
  for (let y = 0; y < rows; y++) { if (rowHas(y, "current_e")) race.push(y); if (rowHas(y, "falls_pool")) pool.push(y); }
  const used = [];
  const farFrom = (y, list, d) => list.every((r) => Math.abs(r - y) >= d);
  const band = (y) => { // the river's current in row y, if it runs in one band of 1-3 tiles
    const xs = []; for (let x = 0; x < cols; x++) if (at(x, y) === "current_s") xs.push(x);
    return xs.length && xs.length <= 3 && xs[xs.length - 1] - xs[0] === xs.length - 1 ? xs : null;
  };
  const rowsOk = [];
  for (let y = 1; y < rows - 1; y++) if (band(y) && farFrom(y, race, 3) && farFrom(y, pool, 3)) rowsOk.push(y);
  const pick = (gap) => {
    const free = rowsOk.filter((y) => farFrom(y, used, gap));
    if (!free.length) return null;
    const y = free[Math.floor(a.rand() * free.length)];
    used.push(y);
    return y;
  };
  for (let k = 0; k < want.bridges; k++) {
    const y = pick(8); if (y == null) break;
    const xs = band(y), cx = ((xs[0] + xs[xs.length - 1] + 1) / 2) * T;
    a.crossings.push({ id: ++a.seq, kind: "bridge", x: cx, y: (y + 0.5) * T, w: 48, h: 16, rockUntil: 0 });
  }
  for (let k = 0; k < (want.logs || 0); k++) { // a fallen log across the river (64 px: it reaches further than a footbridge)
    const y = pick(8); if (y == null) break;
    const xs = band(y), cx = ((xs[0] + xs[xs.length - 1] + 1) / 2) * T;
    a.crossings.push({ id: ++a.seq, kind: "log", x: cx, y: (y + 0.5) * T, w: 64, h: 16, rockUntil: 0 });
  }
  for (let k = 0; k < want.pads; k++) {
    const y = pick(5); if (y == null) break;
    for (const x of band(y)) a.crossings.push({ id: ++a.seq, kind: "pad", x: (x + 0.5) * T, y: (y + 0.5) * T, w: 20, h: 14, tipUntil: 0, tip: 0 });
  }
  if (want.race && race.length) {
    const y = race[0], spots = [];
    const river = [];
    for (let yy = Math.max(0, y - 2); yy <= Math.min(rows - 1, y + 2); yy++) for (let x = 0; x < cols; x++) if (battlemap.WATERY.has(at(x, yy)) && at(x, yy) !== "current_e") river.push(x);
    for (let x = 1; x < cols - 1; x++) {
      const land = (yy) => { const t = battlemap.TERRAIN[at(x, yy)]; return t && t.walk && !battlemap.WATERY.has(t.id); };
      const wheel = (a.map.props || []).some((p) => p.id === "water_wheel" && p.y === y && x >= p.x - 3 && x <= p.x + p.w + 2); // (not by the water wheel)
      if (at(x, y) === "current_e" && land(y - 1) && land(y + 1) && !wheel && river.every((r) => Math.abs(r - x) >= 4)) spots.push(x);
    }
    if (spots.length) {
      const x = spots[Math.floor(a.rand() * spots.length)];
      a.crossings.push({ id: ++a.seq, kind: "bridge_v", x: (x + 0.5) * T, y: (y + 0.5) * T, w: 16, h: 48, rockUntil: 0 });
    }
  }
}
/** The foes' marks (MARKS): the ink trail to a satchel, the paper nests in the willows. */
function placeMarks(a) {
  a.trails = []; a.nests = []; a.logs = []; a.nextLog = 0; a.nestTold = false;
  const want = MARKS[a.area];
  if (!want) return;
  const T = battlemap.TILE;
  const land = (x, y) => { const t = a.ground.terrainAt ? a.ground.terrainAt(a.map, x, y) : null; return !t || (t.walk && !battlemap.WATERY.has(t.id)); };
  const satchels = a.things.filter((t) => t.kind === "satchel" && !t.hidden);
  for (let k = 0; k < want.trails && k < satchels.length; k++) {
    const s = satchels[k];
    const drips = (from) => { // every 20 px along a wobbling line to the satchel, only on dry ground
      const out = [], n = Math.floor(dist(from, s) / 20), ux = (s.x - from.x) / dist(from, s), uy = (s.y - from.y) / dist(from, s);
      for (let i = 0; i < n; i++) {
        const k2 = i / n, wob = Math.sin(k2 * Math.PI * 3 + s.id) * 18 * (1 - k2);
        const x = from.x + (s.x - from.x) * k2 - uy * wob, y = from.y + (s.y - from.y) * k2 + ux * wob;
        if (land(x, y)) out.push({ x: Math.round(x), y: Math.round(y), v: Math.floor(a.rand() * 4) });
      }
      return out;
    };
    let best = [];
    for (let i = 0; i < 12; i++) { // the longest dry trail of a few tries (a river would cut it short)
      const ang = a.rand() * Math.PI * 2, r = 260 + a.rand() * 160;
      const p = { x: clamp(s.x + Math.cos(ang) * r, 24, a.width - 24), y: clamp(s.y + Math.sin(ang) * r, 24, a.height - 24) };
      if (!land(p.x, p.y)) continue;
      const d = drips(p);
      if (d.length > best.length) best = d;
    }
    if (!best.length) continue;
    a.trails.push(...best);
    a.trails.push({ x: Math.round(s.x), y: Math.round(s.y) + 2, v: 4, end: s.id }); // (the end blot, under the satchel)
  }
  const from = a.inst.starts.me;
  const trees = (a.map.props || []).filter((p) => { const info = battlemap.PROPS[p.id]; return info && info.kind === "tree" && info.size[0] === 48 && info.size[1] === 64; })
    .map((p) => ({ x: (p.x + p.w / 2) * T, y: (p.y + 1) * T, prop: p }))
    .filter((p) => dist(p, from) > 220);
  for (let k = 0; k < want.nests && trees.length; k++) {
    const i = Math.floor(a.rand() * trees.length), p = trees.splice(i, 1)[0];
    if (a.nests.some((q) => dist(q, p) < 240)) { k--; continue; }
    const pages = Array.from({ length: 1 + Math.floor(a.rand() * 2) }, (_, j) => ({ dx: j ? 3 : -5, dy: j ? -6 : 0, v: Math.floor(a.rand() * 3) }));
    a.nests.push({ id: ++a.seq, x: p.x, y: p.y, state: "still", until: 0, pages });
    p.prop.solid = true; // (a tree with a paper nest in it never breaks: the nest needs its branches)
  }
}
/** The marks over time: a paper nest shakes down under a creature standing still below it; logs float and knock. */
function marksTick(a, h, events) {
  const want = MARKS[a.area];
  if (!want) return;
  const m = me(a), time = a.inst.time;
  for (const n of a.nests) {
    const under = m && !m.fainted && Math.hypot(m.x - n.x, m.y - (n.y + 6)) < 32; // (32: a creature's whole feet must fit, and beside some trunks the nearest spot they do is 26 px off)
    if (n.state === "still" && m && !a.nestTold && Math.hypot(m.x - n.x, m.y - n.y) < 70) { a.nestTold = true; events.push({ kind: "nest-near", nest: n.id }); }
    if (n.state === "still" && under && a.stillFor >= NEST_STILL) { n.state = "shaking"; n.until = time + NEST_SHAKE; }
    else if (n.state === "shaking" && time >= n.until) {
      n.state = "fallen";
      const total = A.lettersFor(want.nestLetters, fog(a)), bits = 3;
      for (let i = 0; i < bits; i++) a.drops.push({ id: ++a.seq, kind: "letters", n: Math.round(total / bits), x: n.x + 10 + (i - 1) * 9, y: n.y + 8 + (i % 2) * 5, t: 0, shape: Math.floor(a.rand() * 6) });
      events.push({ kind: "nest", nest: n.id, x: n.x, y: n.y, letters: total });
    }
  }
  // logs: spawned at the river's first current row, carried by the current until it ends
  if (!a.nextLog) a.nextLog = time + want.logEvery[0] * a.rand();
  if (time >= a.nextLog && a.logs.length < want.logsMax) {
    a.nextLog = time + want.logEvery[0] + a.rand() * (want.logEvery[1] - want.logEvery[0]);
    const { cols, rows, tiles } = a.map;
    for (let y = 0; y < rows && cols; y++) {
      const xs = []; for (let x = 0; x < cols; x++) if (tiles[y * cols + x] === "current_s") xs.push(x);
      if (xs.length) { const x = xs[Math.floor(a.rand() * xs.length)]; a.logs.push({ id: ++a.seq, x: (x + 0.5) * battlemap.TILE, y: (y + 0.5) * battlemap.TILE, hit: [] }); break; }
    }
  }
  for (const g of a.logs) {
    const t = a.ground.terrainAt ? a.ground.terrainAt(a.map, g.x, g.y) : null;
    if (!t || !t.flow) { g.gone = true; continue; }
    g.x += t.flow[0] * h; g.y += t.flow[1] * h;
    const hits = (p) => Math.abs(p.x - g.x) < 18 && Math.abs(p.y - g.y) < 10;
    if (m && !m.fainted && !g.hit.includes("me") && !m.steady && hits(m)) {
      g.hit.push("me");
      if (!shielded(a) && !(m.grace > 0)) events.push(...LB.hurtFrom(a.inst, "me", m.max * want.logHit, { move: "log", dir: { x: m.x < g.x ? -1 : 1, y: 0.4 } }).map((e) => ({ ...e, log: g.id })));
    }
    for (const f of a.foes) if (!f.fly && !f.leave && !f.guardian && !g.hit.includes(f.id) && !steadyAt(a, f.x, f.y) && hits(f)) { g.hit.push(f.id); hurtFoe(a, f, f.max * want.logHit, events); }
  }
  a.logs = a.logs.filter((g) => !g.gone && g.y < a.height + 16);
}

/** Whether feet at (x, y) stand on a crossing that holds them (a bridge; a pad that isn't tipping). */
function steadyAt(a, x, y) {
  for (const c of a.crossings || []) {
    if (c.kind === "pad" && a.inst.time < c.tipUntil) continue;
    if (Math.abs(x - c.x) <= c.w / 2 && Math.abs(y - c.y) <= c.h / 2 + 2) return true;
  }
  return false;
}

/** The area's secrets (its `secrets` row), each placed by its kind (advsecrets.js SECRET_KINDS). */
function placeSecrets(a) {
  for (const s of a.secretRows || secretsOf(a.area)) {
    const K = kindOf(s);
    if (K && K.place) K.place(secretCtx(a, s, null));
  }
}
const kindOf = (t) => SX.SECRET_KINDS[t.kind] || S2.SECRET2_KINDS[t.kind] || LK.LOCK_KINDS[t.kind] || null;
const rowOf = (a, t) => (a.secretRows || secretsOf(a.area)).find((s) => s.kind === t.kind) || {};
/** A secret opens: what it hides shows, its kind's open() runs, the player is told. */
function openSecret(a, t, events) {
  if (t.open) return;
  t.open = true;
  for (const s of a.things) if (s.in === t.id) s.hidden = false;
  const K = kindOf(t);
  if (K && K.open) K.open(secretCtx(a, rowOf(a, t), t));
  if (t.door) openDoor(a, t.door, events); // (Cíbola: the seal stones' vault, the feather door's room)
  events.push({ kind: "secret", what: LK.openLine(t) || t.kind, thing: t.id, x: t.x, y: t.y });
}
/** Beating a secret's last guard opens it. */
function guardDown(a, f, events) {
  const t = a.things.find((x) => x.id === f.guard);
  if (CW.guardsGone(a, t, f, events)) return; // (prototype adv_crew: a caged Muffle's)
  if (!t || t.open || a.foes.some((o) => o.guard === t.id && o !== f && !o.leave)) return;
  openSecret(a, t, events);
}
/** Every step: secrets found by walking, their hint when near, their own ticks; the area's hazards. */
function secretsTick(a, h, events) {
  const m = me(a);
  for (const t of a.things) {
    if (!t.secret) continue;
    const K = kindOf(t);
    if (!K) continue;
    const ctx = secretCtx(a, rowOf(a, t), t);
    if (m && !m.fainted && !t.open) {
      if (!t.told && (dist(t, m) < SECRET_NEAR || (a.secretButtons && (t.marks || t.patches || []).some((p) => dist(p, m) < SB.REACH.look))) && (!K.near || K.near(ctx))) { t.told = true; events.push({ kind: "secret-near", what: t.kind, thing: t.id }); }
      if (K.touch && (!a.secretButtons || SB.byWalking(t)) && K.touch(ctx)) openSecret(a, t, events);
      if (K.guarded && (K.guarded === true || K.guarded(ctx)) && !t.walk && !t.open && dist(t, m) < SECRET_NEAR && !a.foes.some((o) => o.guard === t.id && !o.leave)) openSecret(a, t, events); // (its guards gone some other way: sent off as the area's boss fell, or missing from a saved run)
    }
    if (K.tick) K.tick(ctx, h);
  }
}
/** The area's hazard (advhazards.js): it warns, then acts; what it does to the team's creature and the foes. */
function hazardTick(a, h, events) {
  if (a.hazard) HZ.letting(a.hazard, h); // (prototype adv_boss_ideas: the leviathan's water goes out after it)
  if (!a.hazard || a.phase === "cleared") return; // (the guardian down: nothing hurts on the way to the doors)
  const m = me(a);
  const who = [], away = hazardFree(a, m);
  if (m && !m.fainted && !away) who.push({ id: "me", x: m.x, y: m.y, safe: shielded(a) || m.grace > 0 || !!m.steady || onSteps(a, m) }); // (onSteps: ink and falling shelves stay on the floor)
  for (const f of a.foes) if (!f.leave && !f.fly && !hazardFree(a, f) && !onSteps(a, f)) who.push({ id: f.id, x: f.x, y: f.y, safe: false });
  for (const e of HZ.stepHazard(a.hazard, h, who)) {
    if (e.what !== "hurt") { if (!away) events.push(e); continue; } // (its bell or its rumble on the other floor is not told)
    const target = e.target === "me" ? m : a.foes.find((f) => f.id === e.target);
    if (!target) continue;
    if (e.push) {
      if (target === m) slideMe(a, m, e.push[0], e.push[1]); // (the player: its whole feet, never into a rock)
      else { const x = target.x + e.push[0], y = target.y + e.push[1]; if (a.ground.canStand(a.map, x, y, walker(target.type))) { target.x = x; target.y = y; } }
    }
    if (!(e.hurt > 0)) continue;
    if (target === m) { if (!shielded(a) && !(m.grace > 0)) events.push(...LB.hurtFrom(a.inst, "me", m.max * e.hurt, { move: "hazard", dir: unit(e.push ? e.push[0] : 0, e.push ? e.push[1] : 1) }).map((x) => ({ ...x, hazard: true }))); }
    else if (!target.guardian) hurtFoe(a, target, target.max * e.hurt, events);
  }
}

// ---------- foes ----------
/** The foe director's next pick: the area's locals, and the Collector's makings more often as the fog thickens. */
function pickFoe(a, first = false) {
  if (a.foePool) return a.foePool[Math.floor(a.rand() * a.foePool.length)];
  const pool = AREA_FOES[a.area] || AREA_FOES.willow, own = a.foesNew ? F2.nativesOf(a.area) : null; // (prototype adv_foes_new: the area's own new foes)
  if (own && a.rand() < own.share) return own.kinds[Math.floor(a.rand() * own.kinds.length)];
  const list = a.rand() < (first ? 0.2 : makingShare(fog(a))) ? pool.makings : pool.locals;
  return list[Math.floor(a.rand() * list.length)];
}
function spawn(a, kind, start = false, place = null, elite = null) {
  const info = a.roles ? roleRow(kind) : FOES[kind];
  if (!info) return null;
  const early = start && !place && a.near ? NR.startSpot(a, a.foes.length - a.near.guards, a.inst.starts.me, nearApi(a)) : null; // (enemies nearer the player, advnear.js)
  let at = place || early || (start ? spotAt(a, null, { min: 300, type: info.element }) : outOfView(a, info.element));
  if (!at) return null;
  if (info.byWall && !place) at = F2.wallSpot(at, (x, y) => a.ground.canStand(a.map, x, y, walker(info.element))) || at; // (it sleeps at a cliff's foot)
  let perch = null;
  if (a.high && !place && !info.rooted && farKind(kind) && a.rand() < LEDGE_SHARE) { // (prototype adv_high_ground: a far attacker likes a hill's edge to stand on)
    const m = me(a);
    const led = HG.ledgeNear(a.high, a.map, at, (x, y) => a.ground.canStand(a.map, x, y, walker(info.element)) && (!m || dist({ x, y }, m) > 200) && !a.foes.some((o) => dist(o, { x, y }) < 28));
    if (led) { at = { x: led.x, y: led.y }; perch = led.hill; }
  }
  if (onSteps(a, at)) { const o = SW.flightAt(a.floors.flights, at), p = SW.landing(o, at.x); if (a.ground.canStand(a.map, p.x, p.y, walker(info.element))) at = p; } // (prototype walk_stairs: no new foe on the steps, a narrow way with no other way out)
  const el = elite && FM.ELITES[elite] ? FM.ELITES[elite] : null;
  const k = A.foeScale(fog(a)) * (el ? el.hp || 1 : 1);
  const base = a.cardMode ? CARD_TUNE[COUNTER.mode] || CARD_TUNE.warning : { hp: 1, atk: 1 }; // (prototype adv_cards)
  const tune = a.finish && !CB.isThing(info) ? { hp: base.hp * CB.hpK(), atk: base.atk * CB.FIN.atk } : base; // (prototype adv_finishers: its `hits` bring it to its worn line)
  const f = {
    id: ++a.seq, kind, x: at.x, y: at.y, home: { x: at.x, y: at.y }, max: Math.round(info.hp * k * tune.hp), hp: Math.round(info.hp * k * tune.hp), atk: info.atk * k * tune.atk, def: info.def,
    type: info.element, state: "wander", path: null, replan: 0, wanderTo: null, wanderAt: 0, nextAt: 0.8 + a.rand() * 1.5, act: null, face: -1, hurt: 0,
    dizzy: 0, leave: 0, burn: null, level: A.foeLevel(fog(a)), fly: !!info.fly, elite: el ? elite : null,
  };
  if (a.roles) f.row = info; // (its row with its band's numbers: statsOf)
  if (perch) f.perch = perch; // (it keeps to its hill while the creature is below)
  if (el) f.atk = info.atk * A.foeScale(fog(a)) * (el.atk || 1);
  a.foes.push(f);
  return f;
}
/** Where a new foe comes in: walkable, 260-520 px from the player's creature (off the screen on a phone). */
function outOfView(a, type) {
  const m = me(a);
  for (let k = 0; k < 16; k++) {
    const ang = a.rand() * Math.PI * 2, r = 260 + a.rand() * 260;
    const p = { x: clamp(m.x + Math.cos(ang) * r, 24, a.width - 24), y: clamp(m.y + Math.sin(ang) * r, 24, a.height - 24) };
    const s = a.ground.safeSpotNear ? a.ground.safeSpotNear(a.map, p.x, p.y, walker(type), { from: { x: m.x, y: m.y } }) : p;
    if (s && dist(s, m) > 240) return s;
  }
  return null;
}
const statsOf = (f) => (f.guardian ? GUARDIANS[f.guardian] : f.row || FOES[f.kind]);
// ---------- the hills (prototype adv_high_ground; advheight.js) ----------
/** The share of far attackers that come in on a hill's edge, where one is near. */
const LEDGE_SHARE = 0.6;
const farKind = (kind) => !!ROLE_TUNE[kind] && ROLE_TUNE[kind].band === "far";
const lvOf = (a, p) => HG.levelAt(a.high, p.x, p.y);
/** Whether two standing on the area's ground are on one level (or joined by a ramp one of them is on). */
const levelWith = (a, p, q) => !a.high || HG.reaches(lvOf(a, p), HG.rampAt(a.high, p.x, p.y), lvOf(a, q), HG.rampAt(a.high, q.x, q.y));
/** A walking foe above the creature, at its hill's edge and close: it drops off the edge toward it (one way: it climbs
 * by a ramp). Returns true when it did. */
function dropDown(a, f, m, d) {
  if (f.fly || f.perch || f.guardian || statsOf(f).rooted || d > 150 || a.inst.time < (f.dropAt || 0) || lvOf(a, f) <= lvOf(a, m)) return false;
  const u = unit(m.x - f.x, m.y - f.y);
  if (HG.edgeAhead(a.high, a.map, f.x, f.y, u, 14) < 0) return false;
  for (const far of [40, 48, 56, 64, 72, 80, 88]) { // (a tall face is up to three tiles of cliff to clear)
    const x = f.x + u.x * far, y = f.y + u.y * far;
    if (lvOf(a, { x, y }) < lvOf(a, f) && a.ground.canStand(a.map, x, y, walker(f.type))) {
      f.slide = { x0: f.x, y0: f.y, t: 0 }; f.x = x; f.y = y; f.path = null; f.dropAt = a.inst.time + 1.5; f.nextAt = Math.max(f.nextAt, a.inst.time + 0.5);
      return true;
    }
  }
  return false;
}
/** Far attackers never pile up (prototype adv_foe_roles): FAR.atOnce of them have an attack on its way at a time, and
 * they begin FAR.gap s apart, so on a phone there is always a way out of what is coming. */
function farHeld(a, f) {
  if (!a.roles) return false;
  const row = statsOf(f);
  if (!row || row.band !== "far") return false;
  if (a.inst.time < a.farAt + FAR.gap) return true;
  const busy = new Set();
  for (const z of a.zones) {
    if (z.landed || z.foe === f.id || busy.has(z.foe)) continue;
    const o = a.foes.find((x) => x.id === z.foe);
    if (o && (statsOf(o) || {}).band === "far") busy.add(o.id);
  }
  return busy.size >= FAR.atOnce;
}
const moveOf = (id) => foeMove(id) || bossMove(id);

/** A foe walks toward a point at its own pace, sliding along what stops it (fliers float over everything). */
/** A step toward `to`. `settle`: the foe is backing off or idling, not going somewhere: a flier then only stops where a
 * walker could stand, so it never parks over a wall or deep water where nothing can reach it (the items team's run
 * sim, 2026-12-12: a hush moth sat over the Archive's wall for 7 minutes). Crossing over a wall on the way is fine. */
function walkTo(a, f, to, h, share = 1, settle = false) {
  const info = statsOf(f);
  if (f.rootUntil > a.inst.time) return false; // (rooted by an item: it can't move)
  const ground = a.hazard && HZ.hazardAt && !hazardFree(a, f) ? HZ.hazardAt(a.hazard, f.x, f.y) : null;
  const top = LB.speedOf(info.spd) * (info.speed ?? 0.7) * share * h * (!f.fly && flightsOf(a) && SW.flightAt(a.floors.flights, f) ? SW.PACE : 1) * (f.slowUntil > a.inst.time ? f.slowK : 1) * (ground && ground.speed ? ground.speed : 1);
  const d = dist(f, to);
  if (d < 1) return true;
  const u = unit(to.x - f.x, to.y - f.y), s = Math.min(top, d);
  const walkerAt = (x, y) => a.ground.canStand(a.map, x, y, walker(f.type)) && !(a.hazard && HZ.blocks && HZ.blocks(a.hazard, x, y));
  const over = f.fly && settle && !walkerAt(f.x, f.y); // (already over a wall: any step may take it off)
  const tryAt = (x, y) => f.fly ? x > 8 && y > 8 && x < a.width - 8 && y < a.height - 8 && (!settle || over || walkerAt(x, y)) : walkerAt(x, y);
  if (tryAt(f.x + u.x * s, f.y + u.y * s)) { f.x += u.x * s; f.y += u.y * s; }
  else if (tryAt(f.x + u.x * s, f.y)) f.x += u.x * s;
  else if (tryAt(f.x, f.y + u.y * s)) f.y += u.y * s;
  if (Math.abs(u.x) > 0.2) f.face = u.x < 0 ? -1 : 1;
  return d <= top;
}
function followPath(a, f, goal, h, share = 1) {
  f.replan -= h;
  if (f.fly) return walkTo(a, f, goal, h, share);
  if (f.replan <= 0 || !f.path) {
    f.replan = 0.8 + a.rand() * 0.4;
    f.path = a.ground.findPath ? a.ground.findPath(a.map, { x: f.x, y: f.y }, goal, walker(f.type)) : [goal];
  }
  if (!f.path || !f.path.length) return walkTo(a, f, goal, h, share);
  if (walkTo(a, f, f.path[0], h, share)) f.path.shift();
  return false;
}

/** A river current under a foe carries it as it carries the team (battlemap.js TERRAIN `flow`, livebattle.js flowFor):
 * Tide foes half as far, flyers not at all, and only onto ground it can stand on. */
function carry(a, f, h) {
  if (f.fly || !a.ground.terrainAt || steadyAt(a, f.x, f.y)) return;
  const t = a.ground.terrainAt(a.map, f.x, f.y);
  if (!t || !t.flow) return;
  const k = f.type === "tide" ? 0.5 : 1;
  const x = f.x + t.flow[0] * k * h, y = f.y + t.flow[1] * k * h;
  if (a.ground.canStand(a.map, x, y, walker(f.type))) { f.x = x; f.y = y; }
}

/** The foe's own hooks in advfoemoves.js, by its row's field or else its id (a guardian's by its guardian id), and
 * its elite's (ELITES[name][hook]). */
function hookOf(f, table, field) {
  const row = statsOf(f) || {};
  const own = FM[table] && FM[table][row[field] || f.guardian || f.kind];
  const el = f.elite && FM.ELITES[f.elite] && FM.ELITES[f.elite][field];
  return own && el ? (ctx, h) => { const r = own(ctx, h); el(ctx, h); return r; } : own || el || null;
}
function foeThink(a, f, h, events) {
  const info = statsOf(f);
  if (f.hurt > 0) f.hurt = Math.max(0, f.hurt - h);
  if (f.repeat && !f.leave && a.inst.time >= f.repeat.at) { // a move made again, aimed again (`repeat` {n, gap})
    const r = f.repeat;
    r.left--;
    r.at = r.left > 0 ? a.inst.time + r.gap : Infinity;
    if (r.left <= 0) f.repeat = null;
    if (!shielded(a)) events.push(...attack(a, f, r.move, { again: true }));
  }
  if (f.slide && (f.slide.t += h) >= SLIDE_S) f.slide = null;
  if (f.burn) { // the Tinder pouch's fire
    if (a.inst.time >= f.burn.until) f.burn = null;
    else hurtFoe(a, f, f.burn.dps * h, events, { burn: true });
  }
  if (f.leave > 0) { // beaten: a local runs home, a making comes apart
    f.leave += h;
    const m = me(a);
    if (!f.rests && (!FOES[f.kind] || FOES[f.kind].family !== "making")) walkTo(a, f, { x: f.x + (f.x - m.x), y: f.y + (f.y - m.y) }, h, 1.2);
    return;
  }
  if (f.worn && CB.wornTick(a, f, statsOf(f), events)) { // (prototype adv_finishers: worn down, it does nothing)
    if ((statsOf(f) || {}).wornTick) FM.TICK[statsOf(f).tick](foeCtx(a, f), h); // (but El Testigo goes down on the limb that gave way: advboss-moves.js)
    else if (f.show) MB.sag(f, true); // (one built from parts: down on the ground, never frozen half way through a leap)
    f.sagged = !!f.show;
    return;
  }
  if (f.sagged) { f.sagged = false; if (!(statsOf(f) || {}).wornTick) MB.sag(f, false); }
  if (f.upAt != null) { if (a.inst.time >= f.upAt) f.upAt = null; else if (!(statsOf(f) || {}).wornTick) return; } // (getting up: advstun.js)
  const tick = hookOf(f, "TICK", "tick"); // (every moment, chasing or not: sleep, auras; true = it does nothing else now)
  if (tick && tick(foeCtx(a, f), h) === true) return;
  if (f.hidden) return; // (hidden: burrowed, asleep as a statue; its own tick brings it back)
  carry(a, f, h); // (whatever it is doing: lure one into the river and it drifts off while it aims)
  if (f.act) { // an attack being made: it stands still until it lands
    f.act.t += h;
    if (f.act.t >= f.act.dur) f.act = null;
    return;
  }
  if (f.dizzy > 0) { f.dizzy = Math.max(0, f.dizzy - h); return; }
  if (f.confused) { if (ST.confusedNow(f, a.inst.time)) { confusedThink(a, f, h, events); return; } f.confused = null; } // (prototype adv_status)
  const m = me(a);
  const d = m && !m.fainted ? dist(f, m) : 1e9;
  if (a.inst.time < a.until.unseen && !f.guardian && f.state === "chase") { f.state = "wander"; f.path = null; } // (an item hid the creature)
  if (f.state === "wander") {
    if (d < (f.guardian ? 600 : AGGRO) && a.inst.time >= a.until.unseen) { f.state = "chase"; f.path = null; return; }
    if (d > 900) return; // (far off: it waits, and costs nothing)
    const idle = FM.ROLES[info.role] && FM.ROLES[info.role].idle; // (a role's own way of waiting: asleep, a statue)
    if (idle && idle(foeCtx(a, f, { d }), h) === true) return;
    if (info.rooted) return; // (it never walks: a turret, a maw)
    if (!f.wanderTo || a.inst.time >= f.wanderAt) {
      f.wanderAt = a.inst.time + 3 + a.rand() * 3;
      const r = 20 + a.rand() * 60, ang = a.rand() * Math.PI * 2;
      f.wanderTo = { x: clamp(f.home.x + Math.cos(ang) * r, 16, a.width - 16), y: clamp(f.home.y + Math.sin(ang) * r, 16, a.height - 16) };
    }
    walkTo(a, f, f.wanderTo, h, 0.4, true);
    return;
  }
  // chasing
  if (d > LEASH && !f.guardian) { f.state = "wander"; f.path = null; return; }
  if (shielded(a)) { // the shield is up: it keeps off and holds its attack
    if (d < KEEP_OFF) walkTo(a, f, { x: f.x + (f.x - m.x), y: f.y + (f.y - m.y) }, h, 0.6, true);
    f.nextAt = Math.max(f.nextAt, a.inst.time + 0.8);
    return;
  }
  // (prototype adv_high_ground) the creature on another level: a far attacker on its hill holds its ledge and shoots
  // down with what crosses; a walker above it at its hill's edge drops off toward it; one below goes round by a ramp
  const apart = !!a.high && !levelWith(a, f, m);
  const crossing = apart ? (f.guardian ? GUARDIANS[f.guardian].moves : info.moves).find((x) => moveOf(x) && moveOf(x).power && FM.attackCrosses(moveOf(x)) && !(IT.hushed(a.run.items) && x !== info.moves[0])) || null : null;
  const ready = () => a.inst.time >= f.nextAt && !focused(a) && !a.zones.some((z) => z.foe === f.id && !z.landed) && !farHeld(a, f);
  if (apart && f.perch && lvOf(a, f) > lvOf(a, m)) {
    if (Math.abs(m.x - f.x) > 2) f.face = m.x < f.x ? -1 : 1;
    if (crossing && d <= Math.max(info.reach || 60, PERCH_REACH) && ready()) events.push(...attack(a, f, crossing));
    return;
  }
  if (apart && dropDown(a, f, m, d)) return;
  const role = FM.ROLES[info.role]; // (a guardian's row may have a role too)
  if (role && role.think) { role.think(foeCtx(a, f, { d }), h); return; }
  const reach = info.reach || 60, keep = info.keep || 0;
  if (keep && d < keep * 0.8 && !apart) walkTo(a, f, { x: f.x + (f.x - m.x), y: f.y + (f.y - m.y) }, h, 0.7, true); // (it backs off to its range)
  else if (d > reach * 0.85 || (apart && !crossing)) followPath(a, f, { x: m.x, y: m.y }, h); // (nothing of its reaches the other level: it comes round)
  else if (f.fly && !a.ground.canStand(a.map, f.x, f.y, walker(f.type)) && a.ground.safeSpotNear) { // in range, but over a wall: it drifts to open ground
    const s = a.ground.safeSpotNear(a.map, f.x, f.y, walker(f.type));
    if (s) walkTo(a, f, s, h, 0.5);
  }
  if (Math.abs(m.x - f.x) > 2) f.face = m.x < f.x ? -1 : 1;
  if (d <= reach && ready()) {
    const id = apart ? crossing : chooseMove(a, f, d); // (an attack that stays on its own level would be wasted)
    if (id) events.push(...attack(a, f, id));
  }
}
/** From its ledge a far attacker shoots this far at a creature below (px), whatever its own reach on the flat. */
const PERCH_REACH = 150;

/** A muddled foe (Jumbled letters, prototype adv_status; advstatus.js): it stumbles about, or goes for the nearest
 * other foe with its plain hit, a circle on that foe that lands on foes only, never on the player. */
function confusedThink(a, f, h, events) {
  const c = f.confused;
  const rooted = !!(f.rooted || statsOf(f).rooted); // (a turret, a maw: it never walks, muddled or not; it only hits a foe already in reach)
  const o = c.mode === "attack" ? ST.confusedTarget(f, a.foes) : null;
  if (!o) {
    if (rooted) return;
    if (!c.to || a.inst.time >= c.at) { c.at = a.inst.time + 0.8; c.to = ST.wanderPoint(f, a.rand, a.width, a.height); }
    walkTo(a, f, c.to, h, 0.5, true);
    return;
  }
  if (Math.abs(o.x - f.x) > 2) f.face = o.x < f.x ? -1 : 1;
  if (dist(f, o) > ST.CONFUSE_HIT) { if (!rooted) walkTo(a, f, { x: o.x, y: o.y }, h, 0.8); return; }
  if (a.inst.time < f.nextAt || a.zones.some((z) => z.foe === f.id && !z.landed)) return;
  const id = f.guardian ? GUARDIANS[f.guardian].moves[0] : FOES[f.kind].moves[0];
  const mv = moveOf(id);
  if (!mv) return;
  f.nextAt = a.inst.time + (statsOf(f).every || 3) * 0.8;
  const look = FOES[f.kind] ? FOES[f.kind].look : null;
  a.zones.push({ id: ++a.seq, kind: "circle", x: o.x, y: o.y - HIT_UP, r: 18, move: mv.id, element: mv.element, foe: f.id, t: 0, warn: 0.6,
    landed: false, hit: false, look, after: null, vs: true });
  f.act = { kind: "attack", t: 0, dur: 0.85, warn: 0.6, move: mv.id };
  events.push({ kind: "foe-move", foe: f.id, move: mv.id, x: f.x, y: f.y, confused: true });
}

/** Which of its moves a foe uses now: its signature where it fits, else its plain hit. */
function chooseMove(a, f, d) {
  if (f.guardian) {
    const g = GUARDIANS[f.guardian];
    const own = FM.CHOOSE[g.choose || f.guardian];
    if (own) { const id = own(foeCtx(a, f, { d, rage: f.hp <= f.max * 0.5, moves: g.moves })); if (id) return id; }
    const rage = f.hp <= f.max * 0.5;
    const list = rage ? g.moves : g.moves.slice(0, 3);
    return list[Math.floor(a.rand() * list.length)];
  }
  const info = f.row || FOES[f.kind];
  const [plain, sig] = info.moves;
  if (IT.hushed(a.run.items)) return plain; // (the Hush stone: no signature attacks)
  const pick = FM.CHOOSE[info.choose || f.kind]; // (a row's `choose`, else the entry named after the foe)
  if (pick) {
    const ctx = foeCtx(a, f, { d, plain, sig });
    ctx.friendsNear = (r) => a.foes.some((o) => o !== f && !o.leave && dist(o, f) < r);
    const id = pick(ctx);
    if (id) return id;
  }
  const sm = foeMove(sig);
  if (sm && sm.zone.at === "front") return sig;
  const close = d < 56;
  if (plain === sig) return sig;
  if (close && foeMove(plain).zone.at === "front") return a.rand() < 0.6 ? plain : sig;
  return sig;
}

// ---------- the danger zones ----------
/** A foe's move: its zones go down now and land after their warning. */
function attack(a, f, moveId, { again = false } = {}) {
  const mv = moveOf(moveId);
  const m = me(a);
  if (!mv || !m) return [];
  const info = statsOf(f), fair = !!f.guardian && (a.fairWarn || !!info.fair), warnS = warnOf(mv, fair); // (prototype adv_fair_warnings: a guardian's attack warns long enough to walk out of, advfair.js)
  if (!again) f.nextAt = a.inst.time + (info.every || 3) * (0.85 + a.rand() * 0.3) + warnS + (mv.repeat ? (mv.repeat.n - 1) * (mv.repeat.gap || 0.6) : 0);
  const z = a.roles && info && info.zones && info.zones[mv.id] ? { ...mv.zone, ...info.zones[mv.id] } : mv.zone; // (a close-up foe's shorter shape)
  if (a.roles && !again && info && info.band === "far") a.farAt = a.inst.time;
  if (!again && a.crewOn && CWY.blinds(a, f, mv.id)) f.dazed = true; // (prototype muffle_ways: Siraj's light, a boss's small attack)
  if (!again) { // (the Lamplighter's wick: dazzled, this whole attack misses, every wave of it; then a rest before a light dazzles it again)
    f.missing = !!f.dazed;
    if (f.dazed) { f.dazed = false; f.dazeRest = a.inst.time + IT.LIGHT.rest; }
  }
  const look = FOES[f.kind] ? FOES[f.kind].look : null;
  const base = { move: mv.id, element: mv.element, foe: f.id, t: 0, warn: warnS * (a.cardMode ? IT.warnMult(a.run.items) : 1), landed: false, // (the card fights: the Collector's jar's price)
                hit: false, look, after: mv.after || null,
                 ...(mv.track ? { track: true } : {}),
                 ...(f.missing ? { miss: true } : {}),
                 ...(a.jumpOn ? { high: FM.attackHigh(mv, z) } : {}), // (prototype adv_jump: a low attack passes under a creature in the air)
                 ...(a.high ? { lv: lvOf(a, f), onRamp: HG.rampAt(a.high, f.x, f.y), cross: FM.attackCrosses(mv, z) } : {}) }; // (prototype adv_high_ground: the level it is made on, and whether it reaches another)
  const out = [];
  const put = (o) => { const zz = { ...base, id: ++a.seq, ...o }; out.push(zz); return zz; };
  const dir = unit(m.x - f.x, m.y - f.y);
  // A line from the foe, cut short where a wall or a tree stops it. With breakable props (prototype "breakable_props")
  // a shot's line goes on through the rocks and trees (they break as it lands); a foe rolling its own body along it
  // still stops at the first one, and breaks it (dizzy: lure a Thornhog into a tree).
  const roll = mv.after === "roll";
  const lineTo = (dx, dy, len) => {
    let l = 0;
    const bound = !!a.high && !FM.attackCrosses(mv, z), lv0 = bound ? lvOf(a, f) : 0; // (a ground-bound line ends where the ground changes level)
    const stop = (x, y) => (a.ground.blocksShot(a.map, x, y) && (roll || !breaks(a, x, y))) || (bound && lvOf(a, { x, y: y + HIT_UP }) !== lv0 && !HG.rampAt(a.high, x, y + HIT_UP));
    while (l < len && !stop(f.x + dx * (l + 8), f.y - HIT_UP + dy * (l + 8))) l += 8;
    return { len: Math.max(16, l), blocked: l < len };
  };
  switch (z.kind) {
    case "circle": {
      if (z.at === "sides") { // two circles either side of the creature, across the foe's line to it
        const off = z.off || z.r * 1.4;
        for (const k of [-1, 1]) put({ kind: "circle", x: m.x - dir.y * off * k, y: m.y - HIT_UP + dir.x * off * k, r: z.r });
        break;
      }
      const at = z.at === "self" ? { x: f.x, y: f.y - HIT_UP } : z.at === "front" ? { x: f.x + dir.x * 20, y: f.y - HIT_UP + dir.y * 20 } : { x: m.x, y: m.y - HIT_UP };
      put({ kind: "circle", x: at.x, y: at.y, r: z.r });
      break;
    }
    case "row": { // circles laid from the foe toward the creature, each landing `step` s after the one before (a wave snakes sideways)
      const n = z.n || 4, d = Math.max(z.r * 2, dist(f, m)), gap = d / n;
      for (let i = 1; i <= n; i++) {
        const side = z.wave ? Math.sin(i * 1.3) * z.wave : 0;
        put({ kind: "circle", x: clamp(f.x + dir.x * gap * i - dir.y * side, 8, a.width - 8), y: clamp(f.y - HIT_UP + dir.y * gap * i + dir.x * side, 8, a.height - 8), r: z.r, warn: base.warn + (i - 1) * (z.step || 0.2) });
      }
      break;
    }
    case "orb": // a slow ball that follows the creature after its warning, until it touches or its life runs out
      put({ kind: "orb", x: f.x + dir.x * 12, y: f.y - HIT_UP + dir.y * 12, r: z.r || 8, speed: z.speed || 60, life: z.life || 4 });
      break;
    case "safe": { // everywhere is struck but one clear spot (crowdbattle.js `safe`): near the creature, never on it
      const at = clearSpot(a, m, z.r || 40, a.rand() * Math.PI * 2, (z.r || 40) * (1 + a.rand()));
      put({ kind: "safe", x: at.x, y: at.y - HIT_UP, r: z.r || 40 });
      break;
    }
    case "circles": {
      put({ kind: "circle", x: m.x, y: m.y - HIT_UP, r: z.r });
      for (let i = 1; i < (z.n || 3); i++) { const ang = a.rand() * Math.PI * 2, r = 50 + a.rand() * 70; put({ kind: "circle", x: clamp(m.x + Math.cos(ang) * r, 8, a.width - 8), y: clamp(m.y + Math.sin(ang) * r, 8, a.height - 8), r: z.r }); }
      break;
    }
    case "line": {
      const angles = mv.after === "fan" ? [-0.2, 0, 0.2] : [0];
      for (const da of angles) {
        const c = Math.cos(da), s = Math.sin(da), dx = dir.x * c - dir.y * s, dy = dir.x * s + dir.y * c;
        const l = lineTo(dx, dy, z.len);
        put({ kind: "line", x: f.x, y: f.y - HIT_UP, dx, dy, w: z.w, len: l.len, blocked: l.blocked });
      }
      break;
    }
    case "cone": put({ kind: "cone", x: f.x, y: f.y - HIT_UP, dx: dir.x, dy: dir.y, half: ((z.deg || 50) * Math.PI) / 360, r: z.r }); break;
    case "ring": { // (a wave to jump, or one with a wide bite out of it: advring.js)
      const gap = z.gap > 0 && !(a.jumpOn && RG.WAVES.has(mv.id)) ? RG.biteOf(z) : 0;
      put({ kind: "ring", x: f.x, y: f.y - HIT_UP, r0: z.r0, r1: z.r1, roll: RG.rollOf(z), gap, first: (f.rung = (f.rung || 0) + 1) === 1, // (the first of a fight)
           
            gapAt: RG.biteAt(z, gap, { ang: Math.atan2(dir.y, dir.x), d: dist(f, m) }, a.rand, { ok: (x, y) => feetFit(a, m, f.x + x, f.y + y) }) });
      break;
    }
    default: put({ kind: "circle", x: m.x, y: m.y - HIT_UP, r: 20 });
  }
  if (mv.after === "heal") for (const zz of out) zz.heal = true;
  a.zones.push(...out);
  if (a.zones.length > MAX_ZONES) a.zones.splice(0, a.zones.length - MAX_ZONES);
  const longest = Math.max(...out.map((zz) => zz.warn));
  if (again && f.act) f.act.dur = Math.max(f.act.dur, f.act.t + longest + 0.25);
  else f.act = { kind: "attack", t: 0, dur: longest + 0.25, warn: longest, move: mv.id };
  if (!again && mv.repeat && (mv.repeat.n || 1) > 1) f.repeat = { move: mv.id, left: mv.repeat.n - 1, gap: mv.repeat.gap || 0.6, at: a.inst.time + (mv.repeat.gap || 0.6) };
  if (mv.selfHurt && !again) hurtFoe(a, f, f.max * mv.selfHurt, a.fired, { self: true }); // (the Ember tick burns itself)
  f.path = null;
  return [{ kind: "foe-move", foe: f.id, move: mv.id, x: f.x, y: f.y }];
}

/** Where the one clear spot goes (Drown Out, Blank Out, The Collection): `dist` px from the creature, `ang` turned until
 * it is ground the creature can stand on with nothing in the way (it could lie inside a wall or across water, and there
 * was no way out). Nowhere like that: round the creature itself. */
function clearSpot(a, m, r, ang, dist) {
  const ok = (x, y) => feetFit(a, m, x, y), spot = (k, d) => ({ x: clamp(m.x + Math.cos(ang + k) * d, r, a.width - r), y: clamp(m.y + Math.sin(ang + k) * d, r, a.height - r) });
  for (const d of [dist, dist * 0.75, dist * 0.5]) for (let i = 0; i < 16; i++) {
    const p = spot((i * Math.PI) / 8, d), n = Math.ceil(Math.hypot(p.x - m.x, p.y - m.y) / 6);
    let open = ok(p.x, p.y);
    for (let j = 1; j < n && open; j++) open = ok(m.x + ((p.x - m.x) * j) / n, m.y + ((p.y - m.y) * j) / n);
    if (open) return p;
  }
  return { x: clamp(m.x, r, a.width - r), y: clamp(m.y, r, a.height - r) };
}

/** Up out of a foe's reach: in the air on a move of its own (a sky dive, a leap). A jump (prototype adv_jump) is not:
 * it is over a LOW attack in the middle of its arc and a HIGH one still lands (zonesTick below; advjump.js clear). */
const upOut = (m) => !!m.air && !m.air.jump;
function zonesTick(a, h, events) {
  const m = me(a);
  for (const z of a.zones) {
    z.t += h;
    if (!z.near && z.kind === "ring" && a.jumpOn && z.high === false && !z.shows && !z.hit && m && !m.fainted) { const s = RG.arrives(z, Math.hypot(m.x - z.x, m.y - HIT_UP - z.y), waveOf(z)); if (s != null && s <= RG.timesOf(z).near) { z.near = a.inst.time; events.push({ kind: "ring-near", move: z.move, first: !!z.first, foe: z.foe, wave: !z.gap }); } } // (Jump lights up, while it still warns if one stands close: ringcue.js)
    if (z.track && m && z.t < z.warn * 0.75 && z.kind === "line") { const u = unit(m.x - z.x, m.y - HIT_UP - z.y); z.dx = u.x; z.dy = u.y; } // (it follows the creature, then sets)
    if (z.t < z.warn) continue;
    const f = a.foes.find((o) => o.id === z.foe);
    if (z.vs) { // (a muddled foe's hit, prototype adv_status: it lands on the other foes in it, never on the player)
      if (!z.landed) {
        z.landed = true;
        events.push({ kind: "zone", id: z.id, move: z.move, x: z.x, y: z.y });
        const mv = moveOf(z.move);
        if (f && mv) for (const o of a.foes) {
          if (o === f || o.leave || o.hidden || Math.hypot(o.x - z.x, o.y - HIT_UP - z.y) > z.r + 10) continue;
          hurtFoe(a, o, Math.max(1, (mv.power || 10) * FOE_HIT * (f.atk / Math.max(1, o.def)) * matchup(mv.element, o.type)), events, { from: { x: f.x, y: f.y } });
        }
      }
      continue;
    }
    if (z.kind === "orb") { // the ball drifts after the creature; it strikes on touch
      if (!z.landed) { z.landed = true; events.push({ kind: "zone", id: z.id, move: z.move, x: z.x, y: z.y }); }
      if (z.hit || !m || m.fainted) continue;
      const u = unit(m.x - z.x, m.y - HIT_UP - z.y);
      z.x += u.x * z.speed * h; z.y += u.y * z.speed * h;
      if (Math.hypot(m.x - z.x, m.y - HIT_UP - z.y) < z.r + 8 && !upOut(m) && !m.under) {
        z.hit = true;
        if (z.miss) events.push({ kind: "dazzle-miss", move: z.move, x: m.x, y: m.y }); // (the wick: it flies wide)
        else if (f) events.push(...hitMe(a, f, z));
      }
      continue;
    }
    if (!z.landed) {
      z.landed = true;
      events.push({ kind: "zone", id: z.id, move: z.move, x: z.x, y: z.y });
      if (z.kind === "line" && a.inst.breakProps) { // the rocks and trees along a line break as it lands; a roll breaks the one it met
        const by = { side: "foe", move: z.move, element: z.element };
        if (z.after === "roll") { if (z.blocked) LB.smashLine(a.inst, z.x + z.dx * z.len, z.y + z.dy * z.len, z.dx, z.dy, 14, by, events); }
        else LB.smashLine(a.inst, z.x, z.y, z.dx, z.dy, z.len, by, events);
      }
      if (f && !f.leave) landed(a, f, z, events);
    }
    const waves = z.kind === "ring" || z.kind === "sweep";
    const over = z.kind === "ring" && a.jumpOn && z.high === false; // (a ring to jump: early or a little late will do)
    if (over && !z.shows && !z.hit && m && !m.fainted && !upOut(m) && !m.under) {
      const j = a.jump && a.jump.who === m && !a.jump.dash ? a.jump : null, on = z.t <= z.warn + waveOf(z) && inside(z, m, a) && !(a.high && z.cross === false && !HG.reaches(z.lv, z.onRamp, lvOf(a, m), HG.rampAt(a.high, m.x, m.y)));
      const got = RG.meets(z, a.inst.time, { touch: on, up: !!j, down: a.downAt && a.downAt.who === m ? a.inst.time - a.downAt.at : Infinity });
      if (got === "over" && !z.dodged) { z.dodged = true; events.push({ kind: "jump-dodge", move: z.move, x: m.x, y: m.y }); }
      if (got === "hit") { z.hit = true; if (z.miss) events.push({ kind: "dazzle-miss", move: z.move, x: m.x, y: m.y }); else if (f) events.push(...hitMe(a, f, z)); }
      continue;
    }
    if (z.heal || z.shows || z.hit || z.t > z.warn + (waves ? waveOf(z) : 0.05)) continue; // (`shows`: a showing hurts nobody, bossshows.js)
    if (!m || m.fainted || upOut(m) || m.under) continue;
    if (!inside(z, m, a)) continue;
    if (a.high && z.cross === false && !HG.reaches(z.lv, z.onRamp, lvOf(a, m), HG.rampAt(a.high, m.x, m.y))) continue; // (prototype adv_high_ground: a ground-bound attack on another level doesn't reach it)
    if (z.high === false && a.jump && a.jump.who === m && JP.clear(a.jump)) { // (prototype adv_jump: it is over a low attack)
      if (!z.dodged) { z.dodged = true; events.push({ kind: "jump-dodge", move: z.move, x: m.x, y: m.y }); }
      continue;
    }
    z.hit = true;
    const zm = moveOf(z.move);
    if (zm && zm.power === 0) continue; // (a move of no power: a ring, a banner planted, a call; it never taps)
    if (z.miss) events.push({ kind: "dazzle-miss", move: z.move, x: m.x, y: m.y }); // (the wick: dazzled, it missed)
    else if (f) events.push(...hitMe(a, f, z));
  }
  a.zones = a.zones.filter((z) => (z.kind === "orb" ? !z.hit && z.t < z.warn + z.life : z.t < z.warn + (z.kind === "ring" || z.kind === "sweep" ? waveOf(z) : 0) + SHOW_S));
}
/** What follows a move as it lands: the foe hops onto the spot, rolls along its line, grows its ring, blinks. */
function landed(a, f, z, events) {
  const mv = moveOf(z.move);
  if (!mv) return;
  const from = { x: f.x, y: f.y };
  if (mv.after === "hop" || mv.blink) {
    if (f.fly || a.ground.canStand(a.map, z.x, z.y + HIT_UP, walker(f.type))) { f.x = z.x; f.y = z.y + HIT_UP; }
    if (mv.puddle) a.puddles.push({ id: ++a.seq, x: z.x, y: z.y, r: 16, at: a.inst.time, until: a.inst.time + mv.puddle });
    for (const c of a.crossings) { // the landing rocks a footbridge near it and tips a pad it lands on (to the side it lands)
      const d = Math.hypot(c.x - f.x, c.y - f.y);
      if (c.kind !== "pad" && c.kind !== "log" && d < 48) c.rockUntil = a.inst.time + ROCK_S; // (a log doesn't rock)
      if (c.kind === "pad" && d < 20) { c.tipUntil = a.inst.time + TIP_S; c.tip = f.x < c.x ? -1 : 1; }
    }
  }
  if (mv.after === "roll" && z.kind === "line") {
    const x1 = z.x + z.dx * z.len, y1 = z.y + z.dy * z.len + HIT_UP;
    a.brambles.push({ id: ++a.seq, foe: f.id, x0: f.x, y0: f.y, x1, y1, at: a.inst.time, until: a.inst.time + 25, marks: brambleMarks(a, f.x, f.y, x1, y1) });
    if (a.brambles.length > 24) a.brambles.shift();
    f.x = x1; f.y = y1;
    if (!f.fly && !a.ground.canStand(a.map, f.x, f.y, walker(f.type))) { const s = a.ground.safeSpotNear(a.map, f.x, f.y, walker(f.type)); if (s) { f.x = s.x; f.y = s.y; } }
    if (z.blocked) { f.dizzy = DIZZY_S; events.push({ kind: "dizzy", foe: f.id, x: f.x, y: f.y }); } // (it met a tree)
  }
  // The move puts it at the far end at once; the screen draws it travelling there (a roll, a leap), never a blink.
  if ((mv.after === "hop" || mv.after === "roll") && (f.x !== from.x || f.y !== from.y)) f.slide = { x0: from.x, y0: from.y, t: 0 };
  if (mv.after === "heal") a.rings.push({ id: ++a.seq, foe: f.id, x: z.x, y: z.y, r: z.r, until: a.inst.time + 8, heal: mv.heal || 8, mine: false });
  const more = mv.after && FM.AFTER[mv.after];
  if (more && more.landed) more.landed(foeCtx(a, f, { z, mv }));
}
/** A foe's move catches the player's creature (not under the shield, not just stepped in). */
function hitMe(a, f, z) {
  const m = me(a);
  if (shielded(a) || m.grace > 0) {
    if (a.seal || a.picking) a.ripple = { at: a.inst.time, right: z.x > m.x }; // (the shield shows where it was struck)
    return [{ kind: "shielded", x: m.x, y: m.y }];
  }
  const mv = moveOf(z.move);
  const cap = m.max * DANGER.most * DANGER.all, raw = Math.min(cap, DANGER.all * Math.max(1, mv.power * FOE_HIT * danger(a, f) * (f.atk / Math.max(1, m.def)) * matchup(mv.element, m.type)));
  const r = IT.onHurt(a.ist, a.run.items, { dmg: raw, hp: m.hp, max: m.max, time: a.inst.time, rand: a.rand });
  const out = doFx(a, r.fx, f);
  if (r.dodged) return [...out, { kind: "dodged", x: m.x, y: m.y }];
  let dmg = Math.min(cap, Math.max(0, r.dmg)); // (an item that makes blows harder doesn't lift the most one may take)
  a.lastHurt = a.inst.time;
  if (dmg <= 0) return [...out, { kind: r.shrugged ? "shrugged" : "shielded", x: m.x, y: m.y }];
  if (a.shell && a.inst.time < a.shell.until && a.shell.hp > 0) { // the Tide shell's shield takes it first
    const took = Math.min(a.shell.hp, dmg);
    a.shell.hp -= took;
    dmg -= took;
    if (dmg <= 0) return [{ kind: "shielded", x: m.x, y: m.y, shell: true }];
  }
  const dir = unit(m.x - z.x, m.y - z.y); // (as tuned: the knock-back's direction)
  const then = mv.then === "burn" ? null : mv.then || null;
  const out2 = LB.hurtFrom(a.inst, "me", dmg, { then, move: mv.id, element: mv.element, dir, whole: true }).map((e) => ({ ...e, foe: f.id }));
  if (mv.push) pushMe(a, dir, mv.push); // (`push` px: thrown back along the blow)
  if (mv.then === "burn" || mv.burn) a.meBurn = { until: a.inst.time + (mv.burn && mv.burn.s || 3), dps: (mv.burn && mv.burn.dps * danger(a, f)) || Math.max(1, (dmg / DANGER.all) * 0.15) };
  return out2;
}
/** The player's creature thrown `px` along `dir`, as far as it can stand. */
/** Whether the player's creature's whole foot box fits at x, y (as its own steps check it, livebattle.js fits): a push
 * checked at the centre alone could leave its feet half inside a rock, and from there no step fits, so it never moved
 * again (the items team's run sim, 2026-12-11: most runs that "ran out of time"). */
function feetFit(a, m, x, y) {
  const c = { type: m.type, species: m.species }, cs = a.ground.canStand, F = LB.FEET; // (as livebattle.js who(): a floater may stand on shallows; without its species it was pulled off water every step, the items team found)
  return cs(a.map, x - F.rx, y - F.ry, c) && cs(a.map, x + F.rx - 0.01, y - F.ry, c) && cs(a.map, x - F.rx, y + F.ry - 0.01, c) && cs(a.map, x + F.rx - 0.01, y + F.ry - 0.01, c);
}
/** Push the player's creature `px` along `dir`, a few pixels at a time, stopping where its feet would no longer fit
 * (so never into a rock, nor through a thin wall). */
export function pushMe(a, dir, px) {
  const m = me(a);
  if (!m) return;
  slideMe(a, m, dir.x * px, dir.y * px);
}
/** If the player's creature's feet don't fit where it stands (wedged by anything the checks above missed), move it to
 * the nearest spot within 32 px where they do. */
function freeMe(a, m) {
  if (feetFit(a, m, m.x, m.y)) return;
  for (let r = 2; r <= 32; r += 2) for (let k = 0; k < 16; k++) {
    const x = clamp(m.x + Math.cos((k * Math.PI) / 8) * r, 8, a.width - 8), y = clamp(m.y + Math.sin((k * Math.PI) / 8) * r, 8, a.height - 8);
    if (feetFit(a, m, x, y)) { m.x = x; m.y = y; return; }
  }
}
function slideMe(a, m, dx, dy) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 3));
  for (let i = 1; i <= n; i++) {
    const x = clamp(m.x + dx / n, 8, a.width - 8), y = clamp(m.y + dy / n, 8, a.height - 8);
    if (!feetFit(a, m, x, y)) return;
    m.x = x; m.y = y;
  }
}
/** Damage straight to the player's creature (a foe's hook: Stone crown's reflect, fire on the ground, burning), never
 * through the shield or a fresh step-in. */
function hurtMe(a, dmg, { element = "plain", foe = null, move = "foe" } = {}) {
  const m = me(a);
  if (!m || m.fainted || shielded(a) || m.grace > 0 || !(dmg > 0)) return [];
  a.meAcc = (a.meAcc || 0) + Math.min(m.max * DANGER.most, dmg) * DANGER.all; // (the most one blow may take holds here too: a Stone-crowned foe threw a fifth of a very hard hit back, up to 55 % of the health) // (small amounts each moment add up to whole points)
  if (a.meAcc < 1) return [];
  const n = Math.floor(a.meAcc);
  a.meAcc -= n;
  return LB.hurtFrom(a.inst, "me", n, { move, element, whole: true }).map((e) => ({ ...e, foe }));
}

// ---------- the foes being hit ----------
/** Is the foe aimed at a boss that a blow would bounce off now? */
function shutTarget(a, move = null) { const f = a.foes.find((o) => o.id === a.engaged && !o.leave); return !!f && TK.stops(a, f, statsOf(f), me(a), move); }
/** A foe takes `dmg` (beaten at 0 health: letters, what it leaves, a secret it guards opened). Exported for the tests. */
export function hurtFoe(a, f, dmg, events, extra = {}) {
  if (f.leave || dmg <= 0 || ((f.hidden || f.under) && !extra.self) || f.worn) return; // (worn: prototype adv_finishers, nothing more hurts it)
  const row = statsOf(f), stops = TK.stops(a, f, row, me(a)), shut = stops && !!a.finish && f.hp <= CB.lineOf(f, row) + 1; // (a boss struck without its trick: advtrick.js)
  const hook = !extra.self && hookOf(f, "HURT", "hurt"); // (advfoemoves.js HURT: a front shield, a banner's cut; ctx.dmg may be changed)
  if (hook) {
    const m = me(a);
    const ctx = foeCtx(a, f, { dmg, from: extra.from || (m ? { x: m.x, y: m.y } : null), burn: !!extra.burn });
    hook(ctx);
    dmg = Math.max(0, Number(ctx.dmg) || 0);
    if (ctx.glance && dmg > 0 && !extra.burn && !extra.crew && !shut) events.push({ kind: "glance", foe: f.id, boss: row.boss || f.kind, dmg: Math.max(1, Math.round(dmg)), x: f.x, y: f.y }); // (its hide took most of it: trickhit-ui.js)
    if (dmg <= 0) { if (!extra.burn) events.push({ kind: "foe-block", foe: f.id, x: f.x, y: f.y }); return; }
  }
  if (stops && !extra.burn && !extra.crew && (shut || TK.softNow(a, f, row, me(a)))) events.push({ kind: "foe-weak", foe: f.id, boss: row.boss || f.kind, mark: shut, x: f.x, y: f.y });
  if (shut && f.adv) f.adv.atMark ??= a.inst.time; // (some bosses then offer their trick more readily)
  if (a.finish && CB.take(a, f, statsOf(f), dmg, events, { quiet: !!extra.burn, hurtS: HURT_S, weak: stops && !extra.self })) { if (f.worn) TK.newMark(f, row); return; } // (prototype adv_finishers: no foe falls to this, it is worn down)
  f.hp = Math.max(0, f.hp - dmg);
  f.hurt = HURT_S;
  if (f.hp <= 0) beaten(a, f, events);
  else if (!extra.burn) events.push({ kind: "foe-hit", foe: f.id, dmg: Math.round(dmg), x: f.x, y: f.y });
}
function beaten(a, f, events) {
  f.leave = 1e-6;
  f.act = null;
  if (f.show && f.guardian) BM.restSleeper(a, f); // (the Stone witness: a pillar again)
  f.rests = !!f.guardian && a.things.some((t) => /^(boss_rest|sleeping_boss)$/.test(t.kind) && t.at === a.inst.time && t.from > t.at); // (what is left of it lies where it fell: it doesn't run off, else it is there twice)
  a.zones = a.zones.filter((z) => z.foe !== f.id || z.landed);
  const info = statsOf(f), gone = hookOf(f, "GONE", "hurt"); if (gone) gone(foeCtx(a, f)); // (what it brought along goes with it)
  const making = FOES[f.kind] && FOES[f.kind].family === "making";
  a.run.beaten[f.kind] = (a.run.beaten[f.kind] || 0) + 1; // (the guardian by its own name: "silat")
  const el = f.elite ? FM.ELITES[f.elite] : null;
  const n = Math.max(1, Math.round(A.lettersFor(info.letters || 8, fog(a)) * A.TUNE.foeLetters * (el ? el.letters || 1 : 1) * (a.near && !f.guardian ? NR.LETTERS : 1)));
  const free = a.finish && CB.isThing(info); // (prototype adv_finishers: a thing broken by free attacks pays nothing)
  const bits = free ? 0 : Math.min(6, Math.max(2, Math.round(n / 4)));
  for (let i = 0; i < bits; i++) {
    const ang = a.rand() * Math.PI * 2, r = 6 + a.rand() * 18;
    a.drops.push({ id: ++a.seq, kind: "letters", n: Math.round(n / bits), x: f.x + Math.cos(ang) * r, y: f.y + Math.sin(ang) * r, t: 0, shape: Math.floor(a.rand() * 6), fly: true });
  }
  if (!free && !f.guardian && a.rand() < IT.dropChance(a.run.items)) dropAt(a, "item", IT.rollChest("drop", a.rand, a.run.items)[0], { x: f.x, y: f.y + 4 });
  if (!free) events.push(...doFx(a, IT.onWin(a.ist, a.run.items, { time: a.inst.time, left: a.foes.filter((o) => !o.leave).length }), null));
  // when beaten, each one leaves something in its place (the plan, 6.6 "When beaten"; advfoemoves.js BEATEN)
  const left = FOES[f.kind] && FM.BEATEN[FOES[f.kind].beaten || f.kind]; // (a row's `beaten`, else the entry named after the foe)
  if (left) left(foeCtx(a, f));
  if (f.guardian || f.adv) tidyFight(a, f); // (nothing a boss's fight laid out outlasts it)
  if (f.guard) guardDown(a, f, events);
  if (a.engaged === f.id) a.engaged = null;
  events.push({ kind: "foe-down", foe: f.id, what: f.guardian || f.kind, making, x: f.x, y: f.y, letters: free ? 0 : n, guardian: !!f.guardian });
  if (f.guardian && a.finds) { // (prototype adv_finds: its own Guardian item now and then, else an Uncommon, straight into the bag)
    const g = GUARDIANS[f.guardian];
    if (g && !g.collector) {
      const id = IT.guardianDrop(g.boss, a.rand);
      events.push({ kind: "guardian-item", item: id, boss: g.boss, x: f.x, y: f.y });
      addItem(a, id, events);
    }
  }
  if (f.guardian) { a.phase = "cleared"; if (EN.ends(a, f)) { EN.begin(a, f, events, { spots: hallJars(a, f), still: !!a.stillPicture, stand: (x, y) => a.ground.canStand(a.map, x, y, { type: "stone" }) }); return; } if (!roadsRise(a, f, events)) end(a, true, events); } // (prototype last_ending: the run's ending first)
}
/** (prototype last_ending) The shelves and jars standing in the hall round `f`, nearest first: they burst too. */
function hallJars(a, f) {
  return (a.map.props || []).filter((p) => /^(study_shelf|word_jar|jar_shelf)$/.test(p.id)).map((p) => ({ x: (p.x + (p.w || 1) / 2) * 16, y: (p.y + 1) * 16 })).filter((p) => Math.abs(p.x - f.x) < 280 && Math.abs(p.y - f.y) < 200).sort((p, q) => dist(p, f) - dist(q, f)).slice(0, 9);
}
/** (prototype last_ending) It is over, or skipped: the area ends, and with it the run (no road goes on from the Archive: advareas.js doorsFor). */
function endingOver(a, events) {
  const f = a.foes.find((o) => o.id === a.ending.foe) || { x: a.ending.x, y: a.ending.y }; a.ending = null; a.endingSeen = true; f.leave = LEAVE_S * 0.99;
  end(a, true, events);
}
/** (prototype last_ending) A tap, or (`all`) a held press: on to its next part, or to its end. */
export function endingOn(a, all = false) { if (a.home && !a.over) { if (all || HM.homeNext(a, a.fired)) end(a, true, a.fired); return; } if (!a.ending || a.over) return; if (all || EN.next(a, a.fired)) endingOver(a, a.fired); }
/** The guardian down with the run's sealed door due: the door rises near it, on ground the player can walk to
 * (advsealed.js), the other foes go, and the area stays open: break the seals, or walk on (walkOn). False: no room
 * for it anywhere reachable, and the area ends as before (the door screen shows it instead, adventure-ui.js). */
function sealedDoor(a, f, events) {
  if (!a.sealedRoad || a.calm) return false;
  const m = me(a), way = a.things.find((t) => t.kind === "waystone");
  const stand = (x, y) => a.ground.canStand(a.map, x, y, walker("grove")) && !(a.hazard && HZ.blocks && HZ.blocks(a.hazard, x, y));
  const at = SD.doorSpot({ cols: a.map.cols, rows: a.map.rows, tile: battlemap.TILE, stand, starts: [m, f, way], near: f, things: a.things, avoid: m });
  if (!at) { a.sealedLeft = a.sealedRoad; return false; }
  for (const o of a.foes) if (!o.leave) { o.leave = 1e-6; o.act = null; } // (the guardian's fall sends the rest away)
  a.zones = a.zones.filter((z) => z.landed);
  a.things.push({ id: ++a.seq, kind: "sealed_door", x: at.x, y: at.y, need: a.sealedRoad.cards, got: 0, open: false, road: a.sealedRoad.area });
  a.sealedShown = true;
  events.push({ kind: "sealed-door", area: a.sealedRoad.area, x: at.x, y: at.y });
  return true;
}
/** The guardian down: every road on rises near it as a door in the world (the owner's decision 15 B, 2026-12-12), the
 * arches of the next areas, a road under fog, a fog portal's road, and the run's sealed door when due, each on ground
 * the player can walk to and DOOR_GAP apart (advsealed.js doorSpots); the other foes go, and the player walks into
 * the one they want (takeRoad). False: no road on (the run's last area), or no room for them all, and the area ends
 * as before, the door screen showing the same roads (roadsLeft). Without `roads` only the sealed door stands. */
function roadsRise(a, f, events) {
  if (!a.roadsFn && !a.place) return sealedDoor(a, f, events);
  if (a.calm) return false;
  let doors = [];
  if (a.roadsFn) try { doors = (a.roadsFn({ portal: a.run.portal || null }) || []).filter((d) => d && AREAS[d.area]); } catch { doors = []; }
  const sealed = a.sealedRoad;
  if (!doors.length && !sealed) return false;
  if (a.place) return PL.won(a, doors, sealed, f, events); // (prototype adv_boss_places: they stand on the road outside)
  const m = me(a), way = a.things.find((t) => t.kind === "waystone");
  const stand = (x, y) => a.ground.canStand(a.map, x, y, walker("grove")) && !(a.hazard && HZ.blocks && HZ.blocks(a.hazard, x, y));
  const count = a.wagonOn ? 1 : doors.length + (sealed ? 1 : 0); // (one wagon for them all: prototype road_fork)
  const at = SD.doorSpots({ count, cols: a.map.cols, rows: a.map.rows, tile: battlemap.TILE, stand, starts: [m, f, way], near: f, things: a.things, avoid: m });
  a.roadsStanding = { doors, sealed: sealed ? { area: sealed.area, cards: sealed.cards, word: null } : null };
  if (!at) { a.roadsLeft = a.roadsStanding; return false; }
  for (const o of a.foes) if (!o.leave) { o.leave = 1e-6; o.act = null; } // (the guardian's fall sends the rest away)
  a.zones = a.zones.filter((z) => z.landed);
  if (a.wagonOn) a.things.push({ id: ++a.seq, kind: "road", wagon: true, x: at[0].x, y: at[0].y, door: { area: (doors[0] || sealed).area }, label: null, open: false });
  else doors.forEach((d, i) => a.things.push({ id: ++a.seq, kind: "road", x: at[i].x, y: at[i].y, door: { ...d }, label: d.label || null, open: false }));
  if (sealed && a.wagonOn) a.sealedShown = true;
  else if (sealed) {
    const p = at[doors.length];
    a.things.push({ id: ++a.seq, kind: "sealed_door", x: p.x, y: p.y, need: sealed.cards, got: 0, open: false, road: sealed.area, label: sealed.label });
    a.sealedShown = true;
  }
  a.roadsUp = true;
  events.push({ kind: "roads", count, sealed: !!sealed, x: f.x, y: f.y });
  return true;
}
/** Into the road at thing `thingId` (a door standing in the world): it opens, and the area ends through it. */
export function takeRoad(a, thingId) {
  const near = nearThing(a);
  if (!near || near.thing !== thingId || near.kind !== "road") return [];
  const t = a.things.find((x) => x.id === thingId);
  t.open = true;
  if (t.wagon) { a.wagonTaken = true; a.roadsLeft = a.roadsStanding; a.endAt = a.inst.time + (a.place && a.place.road.beyond ? WR.climbOn(a, t) : ROAD_ENTER_S); return [{ kind: "road-taken", wagon: true, thing: t.id, x: t.x, y: t.y }]; } // (prototype road_fork: onto the wagon, and the choice comes on the way)
  a.roadTaken = { area: t.door.area, portal: !!t.door.portal, fogged: !!t.door.fogged };
  a.endAt = a.inst.time + ROAD_ENTER_S;
  return [{ kind: "road-taken", area: t.door.area, thing: t.id, x: t.x, y: t.y }];
}
/** "Find the Waystone" tapped: the guiding light comes at once (prototype adv_big_areas). */
export const callLight = (a) => WD.callLight(a.world);
/** Past the sealed door: on to the doors, as when a guardian falls with no door due. */
export function walkOn(a) {
  if (a.over || a.phase !== "cleared" || !a.sealedShown || a.endAt) return [];
  const ev = [];
  end(a, true, ev);
  return ev;
}

/** The foe the player's moves aim at: the one the player tapped (prototype adventure_target) while it stands and the
 * player hasn't walked off; else the one already engaged while it stays near, else the nearest within ENGAGE. */
function engage(a) {
  const m = me(a);
  const alive = a.foes.filter((f) => !f.leave && !f.hidden && !f.rising && !f.under); // (`under`: the leviathan on its way round its island) (`rising`: a boss still getting up, advboss-moves.js: no card is spent on it yet)
  const mine = a.picked != null ? alive.find((f) => f.id === a.picked) : null;
  if (mine && m && dist(mine, m) < PICK_KEEP) { a.engaged = mine.id; return mine; }
  a.picked = null;
  const cur = alive.find((f) => f.id === a.engaged);
  if (cur && m && dist(cur, m) < ENGAGE * 1.3) return cur;
  let best = null, bd = ENGAGE;
  for (const f of alive) { const d = m ? dist(f, m) : 1e9; if (d < bd) { bd = d; best = f; } }
  a.engaged = best ? best.id : null;
  return best;
}

// ---------- the player's items (advitems.js, the items team's: numbers and "fx" verbs, carried out here) ----------
/** Letters or an item on the ground at `at` (an item: `what` its id, or null for a Common). */
function dropAt(a, kind, what, at) {
  const p = at || me(a);
  if (!p) return;
  if (kind === "letters") a.drops.push({ id: ++a.seq, kind: "letters", n: Math.max(1, Math.round(Number(what) || 1)), x: p.x, y: p.y, t: 0, shape: Math.floor(a.rand() * 6) });
  else if (kind === "item") { const id = what && (IT.itemById(what) || IT.relicById(what)) ? what : IT.rollItem(a.rand); a.drops.push({ id: ++a.seq, kind: "item", item: id, x: p.x, y: p.y, t: 0 }); }
}
/** The run's items on the player's creatures: each one's numbers from its own at the area's start (advitems
 * applyItems), and this moment's (liveStats) on the one out. Moves' cooldowns and the battle questions' time too. */
function applyItems(a) {
  const it = a.run.items;
  a.inst.mine.forEach((f, i) => {
    const b0 = a.base[i];
    if (!b0) return;
    const st = IT.applyItems(b0, it, { cards: a.run.cards, beaten: a.run.beaten });
    a.stats[i] = st;
    if (st.max > f.max) f.hp = Math.min(st.max, f.hp + (st.max - f.max));
    f.max = st.max;
    if (f.hp > f.max) f.hp = f.max;
    Object.assign(f, { atk: st.atk, def: st.def, spd: st.spd });
  });
  a.inst.quizS = Math.max(2, Math.min(10, IT.quizSeconds(it, LB.QUIZ_S)));
}
/** An item picked up (or given): counted (an Echo takes its partner's copies: advitems addItem), its numbers on at once.
 * A relic is held one at a time: a new one takes the old one's place (decision 10). */
export function addItem(a, id, events = []) {
  if (IT.relicById && IT.relicById(id)) {
    const old = IT.takeRelic(a.ist, id, a.inst.time);
    a.run.relic = id;
    events.push({ kind: "relic", item: id, old: old || null });
    return events;
  }
  if (!IT.itemById(id)) return events;
  const took = IT.addItem(a.run.items, id) || id;
  applyItems(a);
  events.push({ kind: "item", item: took, copies: a.run.items[took] || 0, ...(MU.found(a, me(a), took) ? { place: true } : {}) }); // (`place`: the screen asks which attack it goes on)
  return events;
}
/** (prototype adv_move_ups) The player's pick: upgrade `id` onto this attack of the creature out. */
export const putUp = (a, id, move) => MU.put(a, me(a), id, move);
/** The relic's button: its fx when ready. */
export function useRelic(a) {
  const m = me(a);
  if (a.over || !m || m.fainted || PL.holding(a)) return [];
  if (a.ist.relic === "wayfarers_whistle" && !canDash(a)) return []; // (no dash could begin: the whistle keeps its breath)
  const fx = IT.useRelic(a.ist, a.inst.time, { atk: m.atk });
  if (!fx.length) return [];
  return [{ kind: "relic-used", item: a.ist.relic }, ...doFx(a, fx, null)];
}
const nearestFoe = (a, p, r = 1e9, not = null) => {
  let best = null, bd = r;
  for (const f of a.foes) if (!f.leave && f !== not) { const d = dist(f, p); if (d < bd) { bd = d; best = f; } }
  return best;
};
/** Carry out the items' fx verbs (advitems.js's header lists them). `foe`: the foe the hook was about (hit, or the one
 * that hit). Returns events for the screen. */
function doFx(a, list, foe) {
  const events = [];
  const m = me(a), now = a.inst.time;
  for (const x of list || []) {
    if (!x || typeof x !== "object") continue;
    const ev = { kind: "item-proc", do: x.do, x: (foe || m || {}).x, y: (foe || m || {}).y };
    switch (x.do) {
      case "burn": if (foe && !foe.leave) foe.burn = { until: now + (x.s || 3), dps: x.dps || 1 }; CO.coatFoe(a, foe, "fire", events); break;
      case "ring": case "copy": if (foe) a.later.push({ at: now + (x.after || 0.3), foe: foe.id, dmg: x.dmg || 0, what: x.do }); break;
      case "bolt": { const t = x.nearest || !foe || foe.leave ? m && nearestFoe(a, m, 320) : foe; if (t) { hurtFoe(a, t, x.dmg || 0, events); ev.x = t.x; ev.y = t.y; CO.coatFoe(a, t, "charge", events); } break; }
      case "arc": { const t = foe && nearestFoe(a, foe, x.r || 110, foe); if (t) { hurtFoe(a, t, x.dmg || 0, events); ev.x = t.x; ev.y = t.y; ev.from = { x: foe.x, y: foe.y }; } break; }
      case "root": if (foe && !foe.leave) foe.rootUntil = Math.max(foe.rootUntil || 0, now + (x.s || 1) * (foe.guardian ? 0.5 : 1)); break;
      case "stun": if (foe && !foe.leave) foe.dizzy = Math.max(foe.dizzy || 0, (x.s || 1) * (foe.guardian ? 0.5 : 1)); break;
      case "confuse": if (foe && !foe.leave) foe.confused = ST.confuse(foe, x.s || 2.5, a.rand, now); break; // (prototype adv_status)
      case "patch": if (foe) { a.patches.push({ id: ++a.seq, x: foe.x, y: foe.y, r: x.r || 22, dps: x.dps || 1, until: now + (x.s || 4) }); if (a.patches.length > 12) a.patches.shift(); } break;
      case "reflect": if (foe && !foe.leave) hurtFoe(a, foe, x.dmg || 0, events); break;
      case "revive": if (m) { m.hp = Math.max(1, Math.round(m.max * (x.hp || 0.4))); ev.x = m.x; ev.y = m.y; } break;
      case "slow_time": a.until.slow = Math.max(a.until.slow, now + (x.s || 3)); break;
      case "unseen": a.until.unseen = Math.max(a.until.unseen, now + (x.s || 2)); break;
      case "shield": if (m) { const hp = Math.max(0, x.hp || 0); a.shell = a.shell && now < a.shell.until && a.shell.hp > 0 ? { hp: a.shell.hp + hp, until: Math.max(a.shell.until, now + (x.s || 4)) } : { hp, until: now + (x.s || 4) }; } break;
      case "wave": if (m) for (const f of a.foes) {
        if (f.leave || dist(f, m) > (x.r || 60)) continue;
        const u = unit(f.x - m.x, f.y - m.y), push = f.guardian ? (x.push || 60) / 3 : x.push || 60;
        const nx = f.x + u.x * push, ny = f.y + u.y * push;
        if (f.fly || a.ground.canStand(a.map, nx, ny, walker(f.type))) { f.slide = { x0: f.x, y0: f.y, t: 0 }; f.x = nx; f.y = ny; }
        f.slowUntil = now + (x.slow || 2); f.slowK = 0.5;
      } break;
      case "heal": if (m && !m.fainted) m.hp = Math.min(m.max, m.hp + m.max * Math.max(0, x.frac || 0)); break;
      case "buff": break; // (liveStats reads the buff from the items' state)
      case "capsule": CAP.drop(a, events); break; // (a letter capsule turns up now: Wanderer's lantern, the Muffle whistle)
      case "heavy": a.freeHeavy = true; break;
      // (prototype adv_jump, the jump's items) a light left where it landed; the foes near shoved back a step and the
      // rocks and crates round it broken, with no damage; the whistle's dash
      case "light": if (m) { a.lights.push({ id: ++a.seq, x: m.x, y: m.y, r: x.r || IT.LIGHT.r, at: now, until: now + (x.s || 4) }); if (a.lights.length > IT.LIGHT.most) a.lights.shift(); } break;
      case "shove": if (m) {
        for (const f of a.foes) {
          if (f.leave || f.hidden || dist(f, m) > (x.r || 40)) continue;
          const u = unit(f.x - m.x, f.y - m.y), push = f.guardian ? (x.push || 20) / 3 : x.push || 20;
          const nx = f.x + u.x * push, ny = f.y + u.y * push;
          if (f.fly || a.ground.canStand(a.map, nx, ny, walker(f.type))) { f.slide = { x0: f.x, y0: f.y, t: 0 }; f.x = nx; f.y = ny; }
        }
        if (a.inst.breakProps) for (let k = 0; k < 8; k++) LB.smashLine(a.inst, m.x, m.y - 4, Math.cos((k * Math.PI) / 4), Math.sin((k * Math.PI) / 4), x.r || 40, { side: "me", move: "thunder_clog", element: "plain" }, events);
        ev.r = x.r || 40;
      } break;
      case "dash": { const d = dash(a, x.len); if (!d.length) continue; events.push(...d); break; }
      case "reveal": a.until.reveal = Math.max(a.until.reveal, now + (x.s || 20)); break;
      case "clock": a.until.clock = now + (x.s || 20); a.clockK = Math.max(0, x.mult == null ? 1 : x.mult); break;
      case "flee": if (m) { for (const f of a.foes) if (!f.leave && !f.guardian && dist(f, m) < 300) { f.state = "wander"; f.path = null; f.nextAt = Math.max(f.nextAt, now + 2); } a.engaged = null; } break;
      default: continue;
    }
    events.push(ev);
  }
  return events;
}
/** The items' ongoing work each step: second hits (Echo bell, Twin shadow), fire patches, healing over time. */
function itemsTick(a, h, foe, events) {
  const now = a.inst.time, items = a.run.items;
  if (a.later.length) {
    const due = a.later.filter((l) => now >= l.at);
    a.later = a.later.filter((l) => now < l.at);
    for (const l of due) { const f = a.foes.find((o) => o.id === l.foe); if (f && !f.leave) hurtFoe(a, f, l.dmg, events, { echo: l.what }); }
  }
  for (const p of a.patches) for (const f of a.foes) if (!f.leave && Math.hypot(f.x - p.x, f.y - p.y) < p.r) hurtFoe(a, f, p.dps * h, events, { burn: true });
  a.patches = a.patches.filter((p) => now < p.until);
  if (a.lights.length) { // (prototype adv_jump, the Lamplighter's wick: a foe standing in a light is dazzled and misses its next attack; once a foe a light, never a guardian)
    a.lights = a.lights.filter((l) => now < l.until);
    for (const l of a.lights) for (const f of a.foes) {
      if (f.leave || f.guardian || f.dazed || now < (f.dazeRest || 0) || dist(f, l) >= l.r || (f.dazedBy && f.dazedBy.includes(l.id))) continue;
      f.dazed = true;
      (f.dazedBy ||= []).push(l.id);
      if (f.dazedBy.length > IT.LIGHT.most) f.dazedBy.shift();
      events.push({ kind: "dazzled", foe: f.id, x: f.x, y: f.y });
    }
  }
  const m = me(a);
  const heal = IT.tickHeal(items, { dt: h, fighting: !!foe });
  if (heal > 0 && m && !m.fainted) m.hp = Math.min(m.max, m.hp + m.max * heal);
}

// ---------- the helpers the foes' and the areas' hooks get ----------
/** ctx for advfoemoves.js: the foe, what it knows, and safe helpers acting for it. */
function foeCtx(a, f, extra = {}) {
  const m = me(a), stands = (x, y) => a.ground.canStand(a.map, x, y, walker(f.type));
  const api = {
    walkTo: (pt, share = 1) => walkTo(a, f, pt, a.h, share),
    follow: (pt, share = 1) => followPath(a, f, pt, a.h, share),
    route: (pt) => (a.ground.findPath ? a.ground.findPath(a.map, { x: f.x, y: f.y }, pt, walker(f.type)) : [{ x: pt.x, y: pt.y }]), // (the way there round what stands between, corner by corner, for one that runs by its own rules; null: none)
    backOff: (share = 0.7) => (m ? walkTo(a, f, { x: f.x + (f.x - m.x), y: f.y + (f.y - m.y) }, a.h, share) : false),
    hold() {},
    canAttack: () => !shielded(a) && !focused(a) && !f.act && a.inst.time >= f.nextAt && !a.zones.some((z) => z.foe === f.id && !z.landed) && !farHeld(a, f),
    attack: (id) => { if (api.canAttack() && moveOf(id)) a.fired.push(...attack(a, f, id)); },
    puddle: (x, y, r, s) => a.puddles.push({ id: ++a.seq, foe: f.id, x, y, r, at: a.inst.time, until: a.inst.time + s }),
    ring: (x, y, r, s, heal) => a.rings.push({ id: ++a.seq, foe: f.id, x, y, r, until: a.inst.time + s, heal, mine: false }),
    bramble: (x0, y0, x1, y1, s) => { a.brambles.push({ id: ++a.seq, foe: f.id, x0, y0, x1, y1, at: a.inst.time, until: a.inst.time + s, marks: brambleMarks(a, x0, y0, x1, y1) }); if (a.brambles.length > 24) a.brambles.shift(); },
    moveTo: (x, y, { slide = true } = {}) => { if (slide) f.slide = { x0: f.x, y0: f.y, t: 0 }; f.x = clamp(x, 8, a.width - 8); f.y = clamp(y, 8, a.height - 8); },
    dizzy: (s) => { f.dizzy = Math.max(f.dizzy || 0, s); },
    spawn: (kind, at, { n = 1, elite = null } = {}) => {
      const out = [];
      for (let i = 0; i < n && a.foes.filter((o) => !o.leave).length < MAX_FOES; i++) {
        const p = spotAt(a, at ? { x: at.x + (a.rand() - 0.5) * 30, y: at.y + (a.rand() - 0.5) * 30 } : null, { type: FOES[kind] ? FOES[kind].element : "grove" });
        const o = p && spawn(a, kind, false, p, elite);
        if (o) { o.state = "chase"; out.push(o); }
      }
      return out;
    },
    foes: () => a.foes.filter((o) => !o.leave),
    own: (kind) => (Array.isArray(a[kind]) ? a[kind].filter((o) => o.foe === f.id) : []),
    clear: (kind) => { if (Array.isArray(a[kind])) a[kind] = a[kind].filter((o) => o.foe !== f.id); },
    shielded: () => shielded(a),
    blocked: (x0, y0, x1, y1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 8); for (let i = 1; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n; if (a.ground.blocksShot(a.map, x, y) && !breaks(a, x, y)) return true; } return false; }, // (a rock or a tree that breaks is no cover)
    canStand: (f.guardian && (a.bossIdeas || a.bossesNew)) || statsOf(f).mini ? (x, y) => stands(x, y) && joined(a, f, x, y, stands) : stands, // (prototypes adv_boss_ideas, adv_bosses_new, adv_minibosses: nor up on a cliff or behind a wall, advreach.js)
    treads: (x, y) => a.ground.canStand(a.map, x, y, walker("grove")), // (whether any creature can: an Ifrit walks on coals, the player's may not)
    fromMe: (x, y) => { const m = me(a), any = (px, py) => a.ground.canStand(a.map, px, py, walker("grove")); return any(x, y) && joined(a, Object.assign(a.meAt || (a.meAt = {}), { x: m.x, y: m.y }), x, y, any); }, // (whether the player can walk there from where they stand: for one that leaps over rocks and hills)
    rand: () => a.rand(),
    clearAt: (x, y) => !hiddenAt(a, x, y) && shownAt(a, x, y), // (nothing stands in front of it, and the screen shows it: advsight.js)
    get time() { return a.inst.time; },
    event: (e) => { if (e && typeof e === "object") a.fired.push({ ...e, foe: f.id }); },
    hide: (on = true) => { f.hidden = !!on; if (on) { if (a.engaged === f.id) a.engaged = null; f.act = null; } },
    teleport: (x, y) => { f.slide = null; f.x = clamp(x, 8, a.width - 8); f.y = clamp(y, 8, a.height - 8); f.path = null; },
    cloud: (x, y, r, s, { cdSlow = 0.5 } = {}) => { a.clouds.push({ id: ++a.seq, foe: f.id, x, y, r, until: a.inst.time + s, cdSlow }); if (a.clouds.length > 12) a.clouds.shift(); },
    fire: (x, y, r, s, dps) => { a.fires.push({ id: ++a.seq, foe: f.id, x, y, r, until: a.inst.time + s, dps }); if (a.fires.length > 16) a.fires.shift(); },
    hurtMe: (dmg, opts = {}) => a.fired.push(...hurtMe(a, dmg, { ...opts, foe: f.id })),
    pass: (o, dmg, quiet = false) => { const was = o.hp; hurtFoe(a, o, dmg, a.fired, { self: true }); if (!quiet && was - o.hp >= 1) a.fired.push({ kind: "trick-hit", foe: o.id, dmg: Math.round(was - o.hp), from: was / o.max, to: o.hp / o.max, aimed: o.id === a.engaged, x: o.x, y: o.y }); }, // (what its own trick does to it is shown as big as it is, trickhit-ui.js; `quiet`: it has its own number, or none)
    // (a blow on one of its parts is felt by the other: the Si'lat's bush)
    heal: (n) => { f.hp = Math.min(f.max, f.hp + Math.max(0, n)); },
    mark: (tag) => { f.mark = typeof tag === "string" ? tag.slice(0, 16) : null; }, // (drawn: "sleeping", "shield", "banner"...)
    get lastMove() { return a.lastMove ? { ...a.lastMove } : null; },
    get hazard() { return a.hazard; },
    hz: HZ,
  };
  return { a, f, info: statsOf(f), fog: fog(a), me: m, d: m ? dist(f, m) : 1e9, api, ...extra };
}
/** The safe helpers for advsecrets.js (secrets and hazards). */
function areaApi(a) {
  if (a.areaApi) return a.areaApi;
  const T = battlemap.TILE;
  a.areaApi = {
    tile: T, hitUp: HIT_UP,
    spotAt({ near = null, min = 0, max = 1e9, type = "grove", quiet = false, apart = 0 } = {}) {
      const calm = (p) => { const t = a.ground.terrainAt ? a.ground.terrainAt(a.map, p.x, p.y) : null; return !t || !battlemap.WATERY.has(t.id); };
      for (let k = 0; k < 16; k++) {
        const p = spotAt(a, near, { min, max, type });
        const slab = p && a.things.some((t) => t.kind === "waystone" && Math.abs(t.x - p.x) < 88 && Math.abs(t.y - p.y) < 40); // (never on the Waystone's slab)
        if (p && !slab && (!quiet || calm(p)) && (!apart || a.things.every((t) => dist(t, p) > apart))) return p;
        if (near) return p;
      }
      return null;
    },
    addThing(t) {
      const o = { open: false, told: false, secret: true, ...t, id: ++a.seq };
      // (prototype adv_finds: a secret's prize satchel holds a relic now and then, the plan's "inside: a relic")
      if (a.finds && o.free && o.kind === "satchel" && !o.holds && a.rand() < IT.SECRET_RELIC) o.holds = [IT.rollRelic(a.rand, a.run && a.run.relic)];
      a.things.push(o);
      return o;
    },
    hideThing(t) { t.hidden = true; },
    showThing(t) { t.hidden = false; },
    guards(t, kind, n = 1) {
      const out = [];
      for (let g = 0; g < n; g++) {
        const ang = (g / n) * Math.PI * 2 + a.rand(), d = 34 + a.rand() * 16;
        const p = spotAt(a, { x: t.x + Math.cos(ang) * d, y: t.y + Math.sin(ang) * d }, { type: FOES[kind] ? FOES[kind].element : "grove" });
        const f = p && spawn(a, kind, true, p);
        if (f) { f.guard = t.id; out.push(f); }
      }
      return out;
    },
    props: (id) => (a.map.props || []).filter((p) => p.id === id),
    // (a mini boss's key: advminiboss.js. Asked of the run as it is in this area, not of the screen's saved copy, which changes only at a Waystone: a key won here opens its door here)
    hasKey: (keyId) => (a.hasKey ? !!a.hasKey(keyId) : MB.hasKey(a.run, keyId)),
    setProp(p, patch) { if (p && patch && typeof patch === "object") Object.assign(p, patch); },
    heal(frac) { const m = me(a); if (m && !m.fainted) m.hp = Math.min(m.max, m.hp + m.max * Math.max(0, frac)); },
    hurtMe(frac, { from = null } = {}) {
      const m = me(a);
      if (!m || m.fainted || shielded(a) || m.grace > 0 || m.steady) return false;
      a.fired.push(...LB.hurtFrom(a.inst, "me", m.max * frac, { move: from, dir: { x: 0, y: 0.4 } }));
      return true;
    },
    hurtFoe(f, frac) { if (f && !f.guardian) hurtFoe(a, f, f.max * frac, a.fired); },
    drop(kind, what, at) { dropAt(a, kind, what, at); },
    terrainAt: (x, y) => (a.ground.terrainAt ? a.ground.terrainAt(a.map, x, y) : null),
    canStand: (x, y) => a.ground.canStand(a.map, x, y, walker("grove")),
    nearMe(r, p) { const m = me(a); return !!m && !m.fainted && dist(m, p) < r; },
    foes: () => a.foes.filter((o) => !o.leave),
    get me() { return me(a); },
    rand: () => a.rand(),
    get time() { return a.inst.time; },
    get fog() { return fog(a); },
    event(e) { if (e && typeof e === "object") a.fired.push({ ...e }); },
    word: () => (a.inst.ask ? a.inst.ask("adv_puzzle", a.inst) : null), // (a game word for a puzzle: q.prompt, q.options, q.answer)
  };
  return a.areaApi;
}
/** What advcrew.js needs of the engine (prototype adv_crew). A Muffle's blow goes through hurtFoe like any other. */
function crewApi(a) {
  return (a.crewApi ||= {
    area: areaApi(a), me: () => me(a), shielded: () => shielded(a), focused: () => focused(a),
    hurt: (f, dmg, events, extra) => hurtFoe(a, f, dmg, events, extra),
    stand: (x, y) => feetOk(a, x, y), level: (p, q) => levelWith(a, p, q), rooted: (f) => !!(statsOf(f) || {}).rooted,
    blocked: (x0, y0, x1, y1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 8); for (let i = 1; i < n; i++) if (a.ground.blocksShot(a.map, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n)) return true; return false; },
    letters: (n) => A.lettersFor(n, fog(a)), chest: (t) => CH.isChest(t) && !CH.lights(t) && CH.seen(t),
  });
}
const secretCtx = (a, s, t) => ({ a, s, t, api: areaApi(a) });

// ---------- the player's controls ----------
export function input(a, cmd = {}) {
  if (a.over || a.ending || a.home) return;
  if (a.fork) { RF.hurry(a); if (cmd.goTo) { const i = RF.roadAt(a.fork, cmd.goTo); if (i >= 0) RF.pickRoad(a, i); } return; } // (prototype road_fork: a tap on a road takes it)
  if (PL.holding(a)) cmd = { ...("move" in cmd ? { move: cmd.move } : {}), ...(cmd.jumpHold === false ? { jumpHold: false } : {}) }; // (prototype adv_boss_places: the world stands still; only which way the keys are held is kept)
  const m = me(a);
  // a tap on a foe (prototype adventure_target): it is the one aimed at, and the creature walks over to it; any other
  // walking (a tap or drag elsewhere, the keys, the stick) lets it go again
  if (cmd.goTo || (cmd.move && (cmd.move.x || cmd.move.y))) a.picked = null;
  if (cmd.goTo && cmd.focus == null && flightsOf(a)) { const to = SW.tapped(a.floors.flights, cmd.goTo); if (to && !(SW.flightAt(a.floors.flights, m) && a.floors.coming)) cmd = { ...cmd, goTo: to }; } // (prototype walk_stairs: a tap on a stairway walks through it)
  if (a.place) { const to = PL.tapThing(a, cmd.focus == null ? cmd : { ...cmd, goTo: null }); if (to) cmd = { ...cmd, goTo: to }; } // (a tap on the shut way in: over to it, and its flashcards)
  if (a.place) { const to = PL.tapWay(a, cmd.focus == null ? cmd : { ...cmd, goTo: null }); if (to) cmd = { ...cmd, goTo: to }; } // (prototype walk_in_ways: a tap on an open way in, anywhere on it)
  if (cmd.goTo && cmd.focus == null && a.place) { const to = PL.tapStair(a, cmd.goTo); if (to) cmd = { ...cmd, goTo: to }; } // (prototype ice_stairs)
  if (cmd.goTo && cmd.focus == null && a.floors && m) { const to = FL.tappedOut(a.floors.links, FL.floorAt(a.map, m.y), m, cmd.goTo); if (to) cmd = { ...cmd, goTo: to }; } // (a tap on the light of a way out, or under it, walks out)
  const tapped = cmd.focus != null && a.target ? a.foes.find((f) => f.id === cmd.focus && !f.leave && !f.hidden) : null;
  if (tapped) { a.picked = tapped.id; a.engaged = tapped.id; const big = (statsOf(tapped).size || 32) >= BIG_FOE && m && dist(m, tapped) <= BIG_NEAR; a.followAt = big ? Infinity : -1; if (!big) cmd = { ...cmd, goTo: { x: tapped.x, y: tapped.y } }; } // (a big one fills half the picture: from close by the walk goes to the very spot tapped, from far off to it as ever. Walking to its middle, every tap round it left the creature where it stood: Chris's freeze in El Testigo's fight, 2026-12-30)
  // (prototype adv_floors: just arrived by a stairway, the creature stands on it until it has stepped off. A tap on that
  // stairway, a walk asked to where it stands, is the player asking for it: it takes them back without the step away)
  if (a.floors && a.floors.cool && cmd.goTo && m && dist(cmd.goTo, a.floors.cool) <= FL.STAIR_R + 8 && dist(m, a.floors.cool) <= FL.STAIR_R) { a.floors.cool = null; a.floors.dwell = 0; }
  if (cmd.attack && (!m || m.fainted || (!a.engaged && moveById(cmd.attack).kind === "attack"))) cmd = { ...cmd, attack: null }; // (nothing near to aim at; a guard, a heal or a boost needs nobody)
  if (cmd.attack && a.freeHeavy) { cmd = { ...cmd, heavy: true }; a.freeHeavy = false; } // (Glyph chalk: this one goes off held)
  LB.input(a.inst, cmd, "me");
  if (cmd.fire === true && a.inst.aiming) a.fired.push(...LB.fire(a.inst));
  if (cmd.jumpHold != null && a.jumpOn) a.jumpHold = !!cmd.jumpHold; // (Jump kept down: the Thistledown cloak drifts)
  if (cmd.jump && a.jumpOn) a.fired.push(...jump(a, typeof cmd.jump === "object" ? cmd.jump : null));
}

// ---------- the jump (prototype adv_jump; advjump.js has its rules) ----------
/** Which way the creature is trying to go: the stick or the drag, else along its path to a tapped spot, else the way it
 * is moving; null when it stands still (a hop on the spot). */
function heading(a, m) {
  const c = a.inst.ctl && a.inst.ctl.me;
  if (c && c.move) return c.move;
  if (c && c.dest && c.path && c.path.length) { const p = c.path[0]; if (p.jump && dist(m, p) < TAKE_OFF) return p.jump; if (dist(m, p) > 2) return unit(p.x - m.x, p.y - m.y); }
  return Math.hypot(m.vx || 0, m.vy || 0) > 5 ? unit(m.vx, m.vy) : null;
}
/** Its walk × this (the jump's items): the Landing bell for a moment after a landing, the Tailwind ribbon while no foe
 * is after it (none engaged, none chasing it close by). */
function walkMult(a, m) {
  const items = a.run.items;
  let k = 1;
  if (a.inst.time < a.bellUntil) k += IT.BELL_WALK;
  const wind = IT.tailwind(items);
  if (wind > 0 && a.engaged == null && !a.foes.some((f) => !f.leave && f.state === "chase" && dist(f, m) < 260)) k += wind;
  return k;
}
/** Seconds of pushing against a hill's edge before it hops down by itself. */
export const EDGE_S = 0.22;
/** How many jumps it may make before landing: one, and one more for each Skipping stone. */
export const jumpsOf = (a) => (a.jumpOn ? 1 + IT.extraJumps(a.run.items) : 0);
/** Whether a jump would begin now (the button's state). */
export function canJump(a) {
  const m = me(a);
  if (!a.jumpOn || a.over || !m || m.fainted || a.seal || a.picking || a.inst.aiming || PL.holding(a)) return false;
  if (a.inst.quiz && (a.inst.quiz.card || (a.inst.focus && a.inst.quiz.side === "me"))) return false; // (a card open: it stands still)
  if (a.jump) return a.jump.who === m && a.jump.n < jumpsOf(a) && JP.mayAgain(a.jump);
  return !(m.air || m.under || m.thrown || m.dash || m.charging || m.stun > 0) && a.inst.time >= a.jumpAt;
}
/** The creature jumps: the way `dir` points ({x, y}; none: the way it is going). Returns its events. */
export function jump(a, dir = null) {
  if (a.jumpOn && a.jump && !a.jump.back && a.jump.n < jumpsOf(a) && !JP.mayAgain(a.jump)) { // (pressed early in the air: the next jump begins at the top of this one)
    a.jump.want = { dir: dir && (dir.x || dir.y) ? dir : null };
    return [];
  }
  if (!canJump(a)) return [];
  const m = me(a), j = a.jump;
  const from = j ? JP.at(j) : { x: m.x, y: m.y };
  const want = dir && (dir.x || dir.y) ? dir : heading(a, m);
  const lv = j ? j.lv : lvOf(a, m); // (prototype adv_high_ground: the level it left; a jump never goes up from it, without the Ivy mitts)
  const next = jumpFrom(a, from, want, lv, j ? j.n + 1 : 1, j ? j.home : from);
  next.lv = lv;
  if (j && want && next.len <= 0) return []; // (in the air against a wall: the jump it is on goes on; standing still, a second hop on the spot is a jump like any other)
  a.jump = { ...next, who: m };
  if (want && Math.abs(want.x) > 0.2) m.face = want.x < 0 ? -1 : 1;
  m.air = jumpAir(a.jump);
  return [{ kind: "jump", n: a.jump.n, x: from.x, y: from.y }];
}
/** The jump that begins at `from` the way `want` points, on level `lv` (the player's own, and the ones a route tries out). */
const jumpFrom = (a, from, want, lv, n = 1, home = from) => {
  const reach = JP.JUMP.len * IT.jumpLenMult(a.run.items);
  const over = a.high && want ? HG.faceAhead(a.high, a.map, from.x, from.y, want, lv, reach, IT.climbLevels(a.run.items)) : 0; // (prototype adv_high_ground: off a hill's tall face it comes down at the foot, never on the rock; the Ivy mitts take it up one the same way)
  return JP.start(from, want, jumpBlocked(a, lv), n, home, { len: Math.max(reach, over) });
};
/** What stops a jump: the map's edge, what stops a shot (a wall, a tree, a rock), and (prototype adv_high_ground) a
 * cliff up from the level `lv` it left, unless the Ivy mitts climb it. */
const jumpBlocked = (a, lv = 0) => {
  const climb = a.high ? IT.climbLevels(a.run.items) : 0;
  return (x, y) => x < 8 || y < 8 || x > a.width - 8 || y > a.height - 8 || a.ground.blocksShot(a.map, x, y) || (!!a.high && HG.jumpStops(a.high, x, y, lv, climb));
};
// ---------- a tapped walk that jumps (prototype adv_jump; advroute.js finds the way) ----------
/** How near its take-off a jump of the way may begin (px: on the run, if it lands right from there); how long it waits
 * there for a jump that can't begin before it looks for another way (s); how far from the planned landing it may land. */
const TAKE_OFF = 10, TAKE_OFF_WAIT = 1, LAND_OFF = 14;
/** After a foe that moves: a jump must save this much (s), and none begins within REST s of the last one. On any other
 * walk, a new way within SOON s of a jump jumps again only for this much: no hopping back and forth under a finger. */
const HOP_FOE = { save: 1.2, rest: 4 }, HOP_SOON = { save: 1.5, s: 1.5 };
/** Where the creature `m` would land, jumping from `from` along `dir`: {x, y}, or null (it would turn back, it hardly
 * leaves the spot, or it comes down a shaft to the floor below). The engine's own jump, footing and levels, with the
 * items that make a jump longer, climb or land farther. `slack` px are kept in hand for a take-off a little off. One
 * jump at a time: the Skipping stone's further ones, the cloak's drift and the bottle's float stay the player's own. */
function landing(a, m, from, dir, slack = 0) {
  const lv = lvOf(a, from), j = jumpFrom(a, from, dir, lv);
  if (j.len < 16 || (a.floors && FL.dropAt(a.floors.links, j.to, battlemap.TILE, Math.max(0, FL.floorAt(a.map, j.to.y))))) return null;
  const to = JP.footing(j.to, (x, y) => feetFit(a, m, x, y), Math.max(JP.FOOT_R, a.high ? IT.ropeReach(a.run.items) : 0) - slack);
  return to && a.high && lvOf(a, to) > lv + IT.climbLevels(a.run.items) ? null : to; // (nor up a level by the last step to its footing)
}
/** Whether (x, y) is no place to land `later` s from now: still on fire, in what a foe or the area still warns of, in a
 * sand pit's pull, in a shut gate. (What is over by the time a far take-off is reached sends nobody the long way round:
 * at the take-off it looks again.) */
function landingBad(a, x, y, later = 0) {
  const at = { x, y }, t = a.inst.time + later, up = { x, y: y - HIT_UP };
  if (a.fires.some((f) => t < f.until && Math.hypot(x - f.x, y - HIT_UP - f.y) < f.r + 8)) return true;
  if (a.zones.some((z) => !z.vs && !z.heal && (z.kind === "ring" ? z.t + later < z.warn + waveOf(z) && dist(z, up) < z.r1 + 12
    : z.kind === "sweep" ? z.t + later < z.warn + WAVE_S && dist(z, up) < z.len + 12 : z.kind === "orb" ? later < 1 && dist(z, up) < z.r + 30 : !z.landed && z.t + later < z.warn && inside(z, at, a)))) return true;
  if (a.pits && PT.inPit(a.pits, x, y - HIT_UP)) return true;
  return !!a.hazard && ((HZ.blocks && HZ.blocks(a.hazard, x, y)) || (a.hazard.cues || []).some((c) => c.t + later < c.warn + c.lasts && HZ.inShape(c.shape, x, y)));
}
/** The links of the map for this creature and its items (kept: they change only with the map). */
function routesFor(a, m) {
  const items = a.run.items, key = [m.type, m.species, IT.jumpLenMult(items), IT.climbLevels(items), IT.ropeReach(items)].join("|");
  let r = a.routes.get(key);
  if (!r) a.routes.set(key, (r = RT.newRoutes({ map: a.map, who: { type: m.type, species: m.species }, leap: (from, dir) => landing(a, m, from, dir, 2), fits: (x, y) => feetFit(a, m, x, y) })));
  return r;
}
/** The tapped foe it is walking to, if any; and how near to it (px) no jump begins any more: it fights from there. */
const after = (a) => (a.picked != null ? a.foes.find((f) => f.id === a.picked && !f.leave) || null : null);
const NEAR_FOE = ENGAGE * 0.5;
/** The player's own walks (a tapped spot, a foe, a chest) may jump: the battle asks this for each way (livebattle.js
 * setDest). A creature played by the computer walks as before. */
function routesOn(a) {
  a.routes = new Map();
  a.hop = null; a.hopAt = -99; a.hopWait = 0; a.hopBar = null; // (the way's own jump in the air, when it last made one, how long it has waited at a take-off, a take-off that didn't work)
  a.inst.route = (m, goal) => {
    const walk = (from) => a.ground.findPath(a.map, from, goal, { type: m.type, species: m.species });
    const from = a.jump && a.jump.who === m ? landsAt(a, m) : { x: m.x, y: m.y }; // (in the air: on from where it comes down)
    a.hop = null;
    const now = a.inst.time, foe = after(a);
    if (a.over || m.fainted || (foe && (now - a.hopAt < HOP_FOE.rest || dist(foe, m) <= NEAR_FOE))) return walk(from);
    const save = foe ? HOP_FOE.save : now - a.hopAt < HOP_SOON.s ? HOP_SOON.save : RT.SAVE_S;
    const speed = LB.speedOf(m.spd);
    return RT.planRoute(routesFor(a, m), from, goal, { speed, save, bar: a.hopBar && now < a.hopBar.until ? a.hopBar : null,
      danger: (x, y, l) => landingBad(a, x, y, dist(l, from) / speed) }).path;
  };
  if (!a.routesLater) RT.linksOf(routesFor(a, me(a))); // (worked out while the area loads, not at the first tap)
}
/** The links, for whoever made the area with `routesLater`: right after it, in short turns of their own (adventure-ui.js;
 * all at once they stopped a slow phone for a quarter of a second). `again(f)`: does `f` a moment later; none: all now. */
export function readyRoutes(a, again = null) {
  if (!a.routes || a.over) return; const r = routesFor(a, me(a));
  if (again && !RT.linksAhead(r)) { again(() => readyRoutes(a, again)); return; }
  RT.linksOf(r);
}
/** Makes the maps newArea is about to ask for, each in a turn of its own (`turn()`: waits for one), before it is called with the same words. */
export async function warmArea({ area = "willow", seed = 0, big = false, floors = false, tideWalk = false } = {}, turn = () => new Promise((r) => setTimeout(r, 0))) {
  const info = AREAS[area] || AREAS.willow, plan = floors ? FL.FLOOR_AREAS[area] : null; if (info.layout === "canyon") return;
  await turn(); battlemap.warmMap(seed >>> 0, { theme: info.theme, ...WD.sizeOf(area, info, big), ...seaOf(info, tideWalk) }); await turn();
  if (plan && !plan.layout) { battlemap.warmMap((seed ^ 0xf100d5) >>> 0, { theme: info.theme, cols: info.cols, rows: plan.rows }); await turn(); }
}
/** Where the jump it is on comes down. */
function landsAt(a, m) {
  const j = a.jump, foot = j.back ? j.to : JP.footing(j.to, (x, y) => feetFit(a, m, x, y));
  return foot || { x: j.home.x, y: j.home.y };
}
/** No jump of the way begins now: a card or a question is open, a move is being held, aimed, wound up or is just over. */
/** In a boss's own place the next creature steps in where the last one stood, never outside it: with the boss over deep water no
 * way led from it to anywhere, and the creature came in at the start of the area, shut out of the fight for good. */
function cameIn(a, m, stood, e) {
  const o = isleOf(a), off = o ? Math.hypot((m.x - o.x) / o.rx, (m.y - o.y) / o.ry) > 1.3 : dist(m, stood) > 260; if (!off) return;
  const f = o && a.foes.find((q) => q.id === a.guardian), to = o ? drySide(f && f.adv) || o : stood, s = a.ground.safeSpotNear ? a.ground.safeSpotNear(a.map, to.x, to.y, { type: m.type, species: m.species }, { from: to }) : null, p = s && dist(s, to) < 80 ? s : to;
  Object.assign(m, { x: p.x, y: p.y, vx: 0, vy: 0 }); Object.assign(e, { x: p.x, y: p.y });
}
const handsFull = (a, m) => !!a.inst.quiz || !!a.inst.aiming || !!m.hold || !!m.charging || m.recover > 0 || m.stun > 0 || !!m.dash || !!a.inst.ctl.me.attack || shielded(a);
/** The way's own jumps: at a take-off it jumps by itself, the way planned, once a jump may begin and lands well. Can it
 * not, it waits a moment, then goes another way. */
function wayTick(a, h, events) {
  const c = a.inst.ctl.me, m = me(a), p = c && !c.move && c.dest && c.path && c.path[0];
  if (!p || !p.jump || !m || m.fainted || a.jump) { a.hopWait = 0; return; }
  const d = dist(m, p);
  if (d > TAKE_OFF) { a.hopWait = 0; return; }
  if (handsFull(a, m)) return;
  const foe = after(a);
  if (foe && dist(foe, m) <= NEAR_FOE) { LB.wayAgain(a.inst); return; } // (it came near by itself)
  if (canJump(a) && !landingBad(a, p.jump.to.x, p.jump.to.y)) {
    for (const dir of [p.jump, unit(p.jump.to.x - m.x, p.jump.to.y - m.y)]) {
      const to = landing(a, m, m, dir);
      if (!to || dist(to, p.jump.to) > LAND_OFF || (dist(to, p.jump.to) > 1 && !LB.walkable(a.inst, m, to.x, to.y, p.jump.to.x, p.jump.to.y))) continue;
      const ev = jump(a, dir);
      if (!ev.length) continue;
      events.push(...ev);
      c.path.shift();
      a.hop = c.path; a.hopAt = a.inst.time; a.hopWait = 0;
      return;
    }
  }
  if ((a.hopWait += h) < TAKE_OFF_WAIT) return;
  a.hopWait = 0;
  a.hopBar = { x: p.x, y: p.y, until: a.inst.time + 5 };
  LB.wayAgain(a.inst);
}
/** It has landed, and is on its way somewhere: on along the way when that was the way's own jump and it came down where
 * planned, else a new way from here. */
function wayLanded(a, m, back) {
  const c = a.inst.ctl.me, planned = a.hop && a.hop === c.path && !back && c.path.length && dist(m, c.path[0]) <= LAND_OFF + 2;
  a.hop = null;
  if (a.inst.route && c.dest && !planned) LB.wayAgain(a.inst);
}
/** Whether the Wayfarer's whistle's dash could begin now: as a jump, but it needs no jump left and no wait on the
 * ground, and it may begin in the air (not on the arc back from a gap). */
export function canDash(a) {
  const m = me(a);
  if (!a.jumpOn || a.over || !m || m.fainted || a.seal || a.picking || a.inst.aiming || PL.holding(a)) return false;
  if (a.inst.quiz && (a.inst.quiz.card || (a.inst.focus && a.inst.quiz.side === "me"))) return false;
  if (a.jump) return a.jump.who === m && !a.jump.back;
  return !(m.air || m.under || m.thrown || m.dash || m.charging || m.stun > 0);
}
/** The dash (the Wayfarer's whistle): `len` px the way it is going (standing still: the way it faces), quick and low,
 * over a gap as a jump goes and back from one too wide; it is not clear of any attack (advjump.js clear). */
function dash(a, len = IT.DASH_LEN) {
  if (!canDash(a)) return [];
  const m = me(a), j = a.jump;
  const from = j ? JP.at(j) : { x: m.x, y: m.y };
  const want = heading(a, m) || (j && j.dir) || { x: m.face < 0 ? -1 : 1, y: 0 };
  const lv = j ? j.lv : lvOf(a, m);
  const next = JP.start(from, want, jumpBlocked(a, lv), j ? j.n : 1, j ? j.home : from, { len, dash: true });
  if (next.len <= 0) return [];
  next.lv = lv;
  a.jump = { ...next, who: m };
  if (Math.abs(want.x) > 0.2) m.face = want.x < 0 ? -1 : 1;
  m.air = jumpAir(a.jump);
  return [{ kind: "jump", n: a.jump.n, dash: true, x: from.x, y: from.y }];
}
/** The jump as the battle knows a creature in the air (livebattle.js `air`, a hop: it walks nowhere, no move begins,
 * the ground does nothing to it), marked `jump` (a foe's attack reaches it unless it is clear of it: zonesTick). A
 * float is drawn at one low height: the top of a small arc, held. */
const jumpAir = (j) => ({ jump: true, hop: true, thrown: true, orb: null, shot: null, move: null, r: 0, t: j.float ? j.total / 2 : j.t, total: j.total, rise: j.total / 2,
  from: { x: j.from.x, y: j.from.y }, to: { x: j.to.x, y: j.to.y }, h: jumpLift(j) });
const jumpLift = (j) => (j.float ? JP.FLOAT.lift : Math.round((j.dash ? JP.DASH.lift : JP.JUMP.lift) * (j.back ? 0.6 : 1)));
/** The jump goes on (after the battle's own step, which holds the creature still while it is in the air). */
function jumpTick(a, h, events) {
  if (a.jump.want && JP.mayAgain(a.jump)) { const w = a.jump.want; a.jump.want = null; events.push(...jump(a, w.dir)); }
  const j = a.jump, m = me(a);
  if (!m || m.fainted || j.who !== m) { if (j.who && j.who.air && j.who.air.jump) j.who.air = null; a.jump = null; return; } // (it fainted, or another stepped in)
  const items = a.run.items, c = a.inst.ctl && a.inst.ctl.me;
  const fits = (x, y) => feetFit(a, m, x, y);
  // (prototype adv_floors) a jump that comes down in a drop's hole falls to the floor below; not while the guardian is up
  const drop = a.floors && (a.phase !== "guardian" || PL.waiting(a)) && !j.back && !j.float ? FL.dropAt(a.floors.links, j.to, battlemap.TILE, FL.floorAt(a.map, j.to.y)) : null;
  const now = JP.tick(j, h, fits, { // (the jump's items: the cloak's drift while Jump is held, the bottle's float)
    drift: a.jumpHold ? IT.driftMore(items) : 0, float: drop ? 0 : IT.floatSeconds(items), blocked: jumpBlocked(a, j.lv || 0), foot: a.high ? IT.ropeReach(items) : 0,
    move: c && c.move ? c.move : null, speed: LB.speedOf(m.spd) * JP.FLOAT.pace,
    nearest: (p) => { const s = a.ground.safeSpotNear(a.map, p.x, p.y, { type: m.type, species: m.species }); return s && fits(s.x, s.y) ? s : null; },
  });
  if (drop && (now === "back" || now === "landed")) { // (no footing in the hole, or a floater's feet on it: down it goes)
    a.jumpAt = a.inst.time + JP.JUMP.wait;
    changeFloor(a, drop.from ? drop.up : drop.down, "drop", events);
    events.push({ kind: "jump-land", x: m.x, y: m.y, back: false, drop: true });
    return;
  }
  if (now === "landed") {
    m.x = j.to.x; m.y = j.to.y; m.vx = 0; m.vy = 0;
    if (m.air && m.air.jump) m.air = null;
    a.jump = null; a.downAt = { who: m, at: a.inst.time };
    a.jumpAt = a.inst.time + JP.JUMP.wait + JP.JUMP.tired * Math.max(0, j.n - 1);
    freeMe(a, m);
    wayLanded(a, m, !!j.back);
    events.push({ kind: "jump-land", x: m.x, y: m.y, back: !!j.back });
    if (!j.back) { // (the items a landing sets off; the turn back from a gap too wide is no landing)
      const bell = IT.bellSeconds(items), slide = IT.landSlide(items);
      if (bell > 0) a.bellUntil = a.inst.time + bell;
      if (slide > 0 && j.dir && j.len > 0) a.skid = { dir: j.dir, left: slide };
      events.push(...doFx(a, IT.onLand(items, { n: j.n, back: false, dash: !!j.dash }), null));
    }
    return;
  }
  if (now === "float") events.push({ kind: "jump-float", x: j.to.x, y: j.to.y });
  if (now === "back") events.push({ kind: "jump-back", x: j.from.x, y: j.from.y }); // (no footing there: it turns back)
  const p = JP.at(j);
  m.x = p.x; m.y = p.y;
  m.air = jumpAir(j);
}
/** A battle question answered (the game's own words): Glyph chalk counts. */
/** The attacks of the player's as they go out, however that came about (a card answered, the aim let go, the clock): what
 * the Si'lat of prototype adv_boss_ideas goes by. (`lastMove`, the Echo bat's, only sees the clock's: in the card fights
 * an attack goes out as its card is answered, so it stayed empty there and the bat never echoed; prototype adv_echo_bat.) */
function noted(a, events) {
  if (a.echoes) for (const e of events) if (e.kind === "attack" && e.side === "me") a.lastMove = { id: e.move, power: e.power, element: e.element, at: { x: e.x, y: e.y }, time: a.inst.time };
  if (a.bossIdeas) for (const e of events) if (e.kind === "attack" && e.side === "me" && moveById(e.move).kind === "attack") a.myLast = { id: e.move, n: ((a.myLast && a.myLast.n) || 0) + 1 };
  return events;
}
/** The word of the card just answered (prototype adv_boss_ideas: Blank Page is written on), right or wrong the same. */
const wrote = (a, word) => { a.myWord = { text: inkOf(word), n: ((a.myWord && a.myWord.n) || 0) + 1 }; };
export function answer(a, choice) {
  if (a.over) return [];
  const q = a.bossIdeas && a.inst.quiz && a.inst.quiz.q; // (the word asked, for Blank Page: whatever is answered, prototype adv_boss_ideas)
  if (q) EN.learned(a, q.word); if (q) wrote(a, q.word || (q.reverse ? (q.options || [])[q.answer] : q.prompt));
  const ev = noted(a, LB.answer(a.inst, choice));
  const got = ev.find((e) => e.kind === "answer" && e.side === "me" && !e.dodge);
  if (got) ev.push(...doFx(a, IT.onAnswer(a.ist, a.run.items, { right: !!got.correct }), null));
  return ev;
}
export const fire = (a) => (a.over ? [] : noted(a, LB.fire(a.inst)));

/** The card fights (prototype "adv_cards", the owner 2026-12-18): what the foe does once a card is graded. Two answers
 * are still open with the owner (plan question 3), so it is one switch:
 *   "warning"  the move lands, then the foe's own warning shows at once, with the usual time to step out (A)
 *   "sure"     the foe always lands one hit per card (B)
 * (Any other value: no answer from the foe at all. CARD_TUNE below holds each mode's foe health and hits.) */
export const COUNTER = { mode: "warning" };
/** Card fights' foes, per COUNTER mode (a card can come every second, and each brings the foe's answer): their health
 * and hits against the multiple-choice fights', set by tools/game_sim/adventure-foes-sim.mjs --cards [--counter sure]
 * to match its whole runs. */
export const CARD_TUNE = { warning: { hp: 0.85, atk: 0.6, guardHp: 0.8, guardAtk: 0.6 }, sure: { hp: 0.5, atk: 0.3, guardHp: 0.4, guardAtk: 0.22 } };
/** One real card answered in a card fight ({remembered, ms} from the reviewer): the move lands at full strength either
 * way (the grade only goes to the card scheduler), Glyph chalk draws for every card, then the foe answers (COUNTER).
 * Every answer counts, however quick. */
export function cardAnswer(a, ans = {}) {
  if (a.over || !a.inst.quiz || !a.inst.quiz.card) return [];
  if (a.inst.quiz.finish != null) return finishAnswer(a, ans); // (prototype adv_finishers)
  const held = a.chosen && a.inst.quiz.version && moveById(a.inst.quiz.move).kind === "attack" ? a.inst.quiz.move : null;
  EN.learned(a, ans.word);
  if (a.bossIdeas) wrote(a, ans.word); // (before the attack goes off: it carries the word)
  const ev = noted(a, LB.cardAnswer(a.inst, ans));
  if (!ev.some((e) => e.kind === "card-answer")) return ev;
  ev.push(...doFx(a, IT.onAnswer(a.ist, a.run.items, { any: true }), null));
  if (held) { a.paid = { foe: a.engaged, till: a.inst.time + 1.6 }; CM.power(a, held); return ev; } // (a held attack the player paid for: no foe answers it)
  const f = a.foes.find((x) => x.id === a.engaged && !x.leave && x.hp > 0);
  if (f && !a.over) {
    if (COUNTER.mode === "sure") {
      const m = me(a), id = m && chooseMove(a, f, dist(f, m));
      if (id) ev.push(...hitMe(a, f, { move: id, x: f.x, y: f.y }));
    } else if (COUNTER.mode === "warning" && !f.act) f.nextAt = Math.min(f.nextAt, a.inst.time);
  }
  return ev;
}
/** A finishing move's card answered (prototype adv_finishers; advcombat.js): counted as any fight's card is, right or wrong
 * the same; the last one asked sets the blow off. */
function finishAnswer(a, { remembered = false, word = null } = {}) {
  EN.learned(a, word);
  const qz = a.inst.quiz, m = me(a), f = a.foes.find((x) => x.id === qz.finish);
  a.inst.answers.cards++;
  const ev = [{ kind: "card-answer", side: "me", move: qz.move, remembered: !!remembered, x: m.x, y: m.y, finish: true }];
  a.fired.push(...CB.answered(a, statsOf)); // (told with the next step, which the arena draws, a card still open or not)
  ev.push(...doFx(a, IT.onAnswer(a.ist, a.run.items, { any: true }), null));
  return ev;
}
/** The finishing move seen: the creature's own move goes off at the foe as it always does, off its cooldowns (it is
 * always ready, and it costs none). In the air it only lands. */
function showMove(a, move, version) {
  const m = me(a);
  if (a.jump || !m || m.fainted) return [];
  const keep = { cd: { ...m.cd }, cdOf: { ...m.cdOf }, boost: m.boost, boostLeft: m.boostLeft }, aim = a.inst.ctl.me.aim;
  Object.assign(m, { recover: 0, stun: 0, cd: {} });
  a.inst.ctl.me.aim = null;
  const ev = LB.useNow(a.inst, "me", move, 1, version).filter((e) => e.kind !== "refused");
  Object.assign(m, keep);
  a.inst.ctl.me.aim = aim;
  return ev;
}
/** The open card put away unanswered (the dock closed): no move, nothing else happens. `drop` (prototype cancel_card, on
 * while `a.cancelCards`): the player cancelled the attack, so a held one doesn't go off either, and no attack opens a card
 * for a moment (LB.CANCEL_WAIT_S). */
export function cardCancel(a, { drop = !!a.cancelCards } = {}) {
  const qz = a.inst.quiz;
  const ev = LB.cardCancel(a.inst);
  if (drop) { if (ev.length) LB.cancelWait(a.inst); return ev; }
  if (a.chosen && qz && qz.card && qz.finish == null && qz.version && moveById(qz.move).kind === "attack")
    a.fired.push(...LB.useNow(a.inst, "me", qz.move, 1, qz.version)); // (prototype adv_card_moments: skipped, it goes off as an ordinary held attack; told with the next step, which the arena draws)
  return ev;
}

// ---------- satchels, the Waystone, and the real cards ----------
/** The satchel or Waystone the player's creature stands at, with what it costs now: {thing, letters, cards, can, why}. */
/** The kinds of foe this area can send (its pool, or the test's own), and any on the map now: the drawing asks for these
 * pictures before the arena shows (adventure-draw.js). */
export function foeKinds(a) {
  const pool = a.foePool || [...(AREA_FOES[a.area] || AREA_FOES.willow).makings, ...(AREA_FOES[a.area] || AREA_FOES.willow).locals];
  return [...new Set([...pool, ...a.foes.map((f) => f.kind)])].filter((k) => FOES[k] && !FOES[k].rig); // (one built from parts has no strips to ask for)
}
const bossIdOf = (f) => statsOf(f).boss || f.kind;
/** The button at something of a boss's fight, pressed. */
export const useTrick = (a) => trickUse(a, me(a), bossIdOf);
export function nearThing(a) {
  const m = me(a);
  if (!m || m.fainted || a.over || PL.holding(a)) { if (a) a.nearKeep = null; return null; }
  if (a.fork) { const d = a.fork.st === "seal" && a.things[0]; return d && !d.open ? { thing: d.id, kind: "sealed", letters: 0, cards: Math.max(1, d.need - d.got), can: true, why: null } : null; } // (prototype road_fork: at the sealed road's door)
  const usable = (t) => !(t.secret || t.hidden) // (a secret is opened by beating its guards or finding it; what it hides waits)
    && !(CH.isChest(t) && (!CH.seen(t) || (t.open && !CH.choosing(t)))) // (a cloaked chest once found; a cart or shrine until chosen from)
    && !(CH.isPlace(t) && !CH.placeReady(t)) // (a brazier, a Fog altar: inert until their effects are built)
    && !(t.kind === "waystone" && t.awake && !PL.offersIn(a)) // (prototype adv_boss_places: open, one goes in there)
    && !(t.kind === "stall" && !SHOP.open(t)) // (prototype adv_shops: shut, or nothing left on the counter)
    && !(CW.isCrew(t) && !CW.usable(t)) // (prototype adv_crew: still guarded, still buried, or already helped)
    && !((t.kind === "sealed_door" || t.kind === "road") && t.open)
    && !(PL.isOurs(t) && !PL.usable(a, t)); // (prototype adv_boss_places)
  const reach = (t) => (t.way ? TOUCH_R + (t.wide || 26) : t.kind === "sealed_door" || t.kind === "road" || PL.isOurs(t) ? TOUCH_R + (a.walkIn && (t.wagon || t.kind === "way_out") ? 34 : 14) : TOUCH_R); // (a door is wide; a boss's way in wider still)
  const far = (t) => { const r = PL.reachOf(a, t, m); return r === null ? dist(t, m) : r + 14; }, close = (t, k = 1) => { const r = PL.reachOf(a, t, m); return r === null ? dist(t, m) < reach(t) * k : r < PL.buttonAt(a, m) * (k > 1 ? PL.REACH.keep : 1); }; // (a way in: from its solid edge, all along its front and sides; a chest right beside one still wins)
  let best = null;
  for (const t of a.things) if (usable(t) && close(t) && (!best || far(t) < far(best))) best = t;
  // Once offered, a thing stays offered till the creature is clearly away (KEEP_REACH times its reach): in a busy fight
  // it is nudged about, and the button blinked out from under the thumb, the tap walking the creature off instead (the
  // owner, v0.94.0: "3 out of 5 times it just won't work at all ... it'll just move the character or do nothing").
  const secret = a.secretButtons && !a.endAt ? secretNear(a, m, best && usable(best) ? best : null, best ? (PL.reachOf(a, best, m) ?? far(best)) : 0) : null; // (prototype secret_buttons: the nearest thing wins)
  if (secret) { a.nearKeep = secret.key; return { thing: secret.thing, kind: "secret", act: secret.act, key: secret.key, ...(secret.info ? { info: secret.info } : {}), ...(secret.mark !== undefined ? { mark: secret.mark } : {}), ...(secret.patch !== undefined ? { patch: secret.patch } : {}), letters: 0, cards: 0, can: true, why: null }; }
  const kept = !best && a.nearKeep != null ? a.things.find((t) => t.id === a.nearKeep) : null;
  if (kept && usable(kept) && close(kept, KEEP_REACH)) best = kept;
  a.nearKeep = best ? best.id : null;
  const hand = best ? null : trickNear(a, m, bossIdOf); if (hand) return hand; // (something of a boss's fight to be used: advtrickuse.js)
  const cleared = a.phase === "cleared" && a.sealedShown && !a.roadsUp && !a.endAt; // (only the sealed door stands: walk on from anywhere else)
  if (!best) return cleared ? { thing: 0, kind: "walkon", letters: 0, cards: 0, can: true, why: null } : null;
  if (best.kind === "sealed_door") return a.endAt ? null : { thing: best.id, kind: "sealed", letters: 0, cards: Math.max(1, best.need - best.got), can: true, why: null, label: best.label || null };
  if (best.kind === "road") return a.endAt ? null : { thing: best.id, kind: "road", ...(best.wagon ? { wagon: true } : {}), road: best.door.portal ? "portal" : best.door.fogged ? "fog" : "arch",
    title: (best.label && best.label.title) || null, label: best.label || null, letters: 0, cards: 0, can: true, why: null }; // (takeRoad)
  if (PL.isOurs(best) || (best.way && best.awake)) return a.endAt ? null : PL.nearOf(a, best);
  if (best.kind === "stall") return a.endAt ? null : { thing: best.id, kind: "stall", ...(best.mat ? { mat: true } : {}), letters: 0, cards: 0, can: true, why: null, wares: best.wares.map((w) => ({ ...w, ...SHOP.priceOf(w, fog(a), IT.costMult(a.run.items)) })) }; // (openWare)
  if (CH.choosing(best)) return { thing: best.id, kind: "pick", chest: best.kind, letters: 0, cards: 0, can: true, why: null, choices: best.choices };
  if (CW.isCrew(best)) return CW.offer(best);
  if (CH.isPlace(best)) return { thing: best.id, kind: "use", place: best.kind, letters: 0, cards: 0, can: true, why: null }; // (usePlace)
  if (CH.isChest(best)) { // (advchests.js: a secret's prize costs a real card and no letters)
    const price = CH.priceOf(best, fog(a), IT.costMult(a.run.items)), letters = price.letters;
    // (prototype adv_progress, the owner 2026-12-23: a thing left before its last card keeps the cards answered, closeSeal;
    // what it asks now is the rest, never fewer than one. `of`: its whole price, `kept`: the cards already in it)
    const kept = a.keepCards ? Math.min(price.cards - 1, Math.max(0, Math.floor(best.kept) || 0)) : 0, cards = price.cards - kept;
    if (IT.seesInside(a.run.items) && !best.holds && !CH.isOffer(best) && !CH.lights(best) && !CH.givesLetters(best)) best.holds = CH.roll(best, a.rand, a.run.items); // (the Fog lantern sees inside)
    return { thing: best.id, kind: best.kind, ...(best.look ? { look: best.look } : {}), ...(best.chest ? { last: true } : {}), letters, cards, can: a.run.letters >= letters, why: a.run.letters >= letters ? null : "letters", holds: best.holds || null, cart: best.cart || null,
             ...(kept ? { kept, of: price.cards } : {}) };
  }
  return { thing: best.id, kind: "waystone", letters: 0, cards: Math.max(1, best.need - best.got), can: true, why: null };
}
/** The secret's button for a creature at `m`, or null. `best`: the other thing it stands at (a chest, a door): the nearer of the two has the
 * button, and one that only explains never takes it from a thing that does something. */
function secretNear(a, m, best, away = 0) {
  const feet = { x: m.x, y: m.y - HIT_UP }, all = [];
  for (const t of a.things) {
    if (!t.secret || t.hidden || (Math.abs(t.x - m.x) > 320 && !t.marks && !t.patches && !t.crate)) continue;
    const K = kindOf(t); if (K) all.push(...SB.offersOf(t, { ready: () => (K.why ? K.why(secretCtx(a, rowOf(a, t), t)) : ""), ebb: t.kind === "stair" && !!t.dry }));
  }
  const cleared = a.phase === "cleared", s = SB.nearest(cleared ? all.filter((o) => !o.info) : all, feet, typeof a.nearKeep === "string" ? a.nearKeep : null);
  if (!s || (best && (s.info || (best.kind === "waystone" ? away : dist(best, feet)) <= s.d))) return null;
  const old = !best && typeof a.nearKeep === "number" ? a.things.find((t) => t.id === a.nearKeep) : null; // (a chest just offered isn't pushed away by a mere explanation)
  return s.info && old && !old.open && dist(old, m) < TOUCH_R * KEEP_REACH && !old.secret ? null : s;
}
/** The secret's button pressed (`key`: the offer's, so that a press meant for another does nothing). */
export function pressSecret(a, key) {
  const near = nearThing(a), events = [];
  if (!near || near.kind !== "secret" || near.key !== key || a.seal || a.over) return events;
  const t = a.things.find((x) => x.id === near.thing), K = t && kindOf(t);
  if (!K) return events;
  if (near.info) return [{ kind: "secret-look", what: t.kind, say: near.info, thing: t.id }];
  const ctx = secretCtx(a, rowOf(a, t), t), told = a.fired.length;
  if (near.mark !== undefined) K.mark(ctx, t.marks[near.mark]);
  else if (near.patch !== undefined) K.dig(ctx, near.patch);
  else openSecret(a, t, events);
  events.push(...a.fired.splice(told)); // (what the marker or the patch said)
  return events;
}
/** The real cards open for a satchel or the Waystone: the shield goes up and the clock stops. */
export function openSeal(a, thingId) {
  const near = nearThing(a);
  if (!near || near.thing !== thingId) return { ok: false, why: "far" };
  if (!near.can || near.kind === "enter") return { ok: false, why: near.why };
  if (near.kind === "pick" || near.kind === "use" || near.kind === "walkon" || near.kind === "road" || near.kind === "stall" || near.kind === "climb" || near.kind === "rest" || near.kind === "secret" || near.kind === "trick") return { ok: false, why: near.kind }; // (no cards: pickOffer, usePlace, walkOn, takeRoad)
  if (a.inst.time < (a.awayUntil || 0)) return { ok: false, why: "away" }; // (just stepped away, stepAway: not again yet)
  const t = a.things.find((x) => x.id === thingId);
  a.seal = { thing: t.id, kind: t.kind, letters: near.letters, ...A.newSeal(near.cards) };
  if (near.kept) { a.seal.need = near.of; a.seal.got = near.kept; } // (the cards answered on an earlier visit are in it already)
  return { ok: true };
}
/** The stall's ware `wareId` chosen: its real cards open, as a chest's do (prototype adv_shops, advshop.js). */
export function openWare(a, thingId, wareId) {
  const near = nearThing(a);
  if (!near || near.thing !== thingId || near.kind !== "stall") return { ok: false, why: "far" };
  const w = near.wares.find((x) => x.id === wareId && !x.sold);
  if (!w) return { ok: false, why: "sold" };
  if (a.run.letters < w.letters) return { ok: false, why: "letters" };
  if (a.inst.time < (a.awayUntil || 0)) return { ok: false, why: "away" };
  a.seal = { thing: thingId, kind: "stall", ware: w.id, letters: w.letters, ...A.newSeal(w.cards) };
  return { ok: true, cards: w.cards };
}
/** One real card answered (review.js's onAnswer payload): returns the events (the satchel opened, the Waystone awake). */
export function sealAnswer(a, ans, now = Date.now()) {
  const s = a.seal;
  if (!s || a.over) return [];
  const t = a.things.find((x) => x.id === s.thing);
  const before = s.got;
  const full = A.sealAnswer(s, ans, now);
  const events = [];
  if (s.got > before) { a.run.cards++; EN.learned(a, ans && ans.word); if (t && (t.kind === "waystone" || t.kind === "sealed_door")) t.got = Math.min(t.need, t.got + 1); events.push({ kind: "card", got: s.got, need: s.need }); }
  if (CW.isCrew(t)) { if (s.got > before) events.push(...CW.remembered(a, t, s.got, full, crewApi(a))); return events; } // (prototype adv_crew)
  if (!full || !t) return events;
  if (t.kind === "sealed_door") { // (the seals broken: the door swings open, and the area ends through it)
    t.open = true;
    a.sealedTaken = t.road;
    a.endAt = a.inst.time + SEALED_OPEN_S;
    events.push({ kind: "sealed-open", area: t.road, thing: t.id, x: t.x, y: t.y });
    return events;
  }
  if (t.kind === "stall") { // (prototype adv_shops: the ware is paid for)
    if (a.run.letters < s.letters) { events.push({ kind: "card-short" }); return events; }
    a.run.letters -= s.letters;
    events.push(...SHOP.sold(a, t, s.ware, {
      heal: (k) => { for (const m of a.inst.mine) m.hp = m.fainted ? m.hp : Math.min(m.max, m.hp + m.max * k); },
      item: (id) => { const ev = []; addItem(a, id, ev); return ev; },
      take: (id) => { const n = (a.run.items[id] || 0) - 1; if (n > 0) a.run.items[id] = n; else delete a.run.items[id]; }, // (given in a swap; the item that comes puts the numbers on)
    }));
    return events;
  }
  if (CH.isChest(t)) {
    if (a.run.letters < s.letters) { events.push({ kind: "card-short" }); return events; }
    a.run.letters -= s.letters;
    t.open = true;
    if (CH.givesLetters(t)) { // (a letter capsule: its letters, then it's gone; Wanderer's lantern heals)
      const n = CAP.lettersFor(a);
      a.run.letters += n;
      t.openAt = a.inst.time;
      events.push({ kind: "capsule", thing: t.id, n, total: a.run.letters, x: t.x, y: t.y });
      events.push(...doFx(a, IT.onCapsule(a.run.items), null));
      return events;
    }
    if (CH.lights(t)) { // (a puzzle's stone or lantern: lit, nothing rolled; advsecrets.js opens the puzzle once all are)
      t.lit = true; t.said = inkOf(ans && ans.word); // (`said`: El Testigo's stones keep the word read there, prototype adv_bosses_new)
      const g = t.group ? a.things.filter((x) => x.group === t.group) : [t];
      events.push({ kind: "lit", chest: t.kind, ...(t.look ? { look: t.look } : {}), ...(t.chest ? { last: true } : {}), thing: t.id, got: g.filter((x) => x.lit).length, need: g.length, x: t.x, y: t.y });
      return events;
    }
    let ids = t.holds || CH.roll(t, a.rand, a.run.items);
    if (a.finds && ids.length === 1 && IT.relicById(ids[0]) && a.run.relic) { // (a relic while one is held: never a silent swap)
      if (ids[0] === a.run.relic) ids = CH.roll({ kind: "satchel" }, a.rand, a.run.items); // (the same one again: an item instead)
      else { t.swap = true; ids = [ids[0], a.run.relic]; } // (both shown: keep one, pickOffer)
    }
    if (CH.isOffer(t)) { t.choices = ids; events.push({ kind: "offer", chest: t.kind, thing: t.id, choices: ids, x: t.x, y: t.y }); return events; } // (pickOffer)
    events.push({ kind: "satchel", chest: t.kind, thing: t.id, item: ids[0], items: ids, x: t.x, y: t.y });
    for (const id of ids) addItem(a, id, events);
  } else {
    t.awake = true;
    a.phase = "guardian";
    events.push({ kind: "waystone", thing: t.id, x: t.x, y: t.y });
    events.push(...(a.place ? PL.arm(a) : wakeGuardian(a, t))); // (prototype adv_boss_places: he is met in his own place, once the cards are off the screen)
  }
  return events;
}
/** The item taken from an opened Muffle cart or word shrine: one of its three (advchests.js); the other two are gone. */
export function pickOffer(a, thingId, itemId) {
  const t = a.things.find((x) => x.id === thingId);
  if (!CH.choosing(t) || !t.choices.includes(itemId) || a.over) return [];
  t.picked = itemId;
  const events = [{ kind: "satchel", chest: t.kind, thing: t.id, item: itemId, items: [itemId], x: t.x, y: t.y }];
  if (!(t.swap && itemId === a.run.relic)) addItem(a, itemId, events); // (the relic kept: nothing changes, its wait neither)
  events.push(...closeOffer(a));
  return events;
}
// (the cart's own names before the word shrine shared them; kept for callers not yet moved over)
export { pickOffer as pickCart, holdOffer as holdCart, closeOffer as closeCart };
/** A brazier or Fog altar used (advchests.js PLACES: the engine fills `use` in; until then nearThing never offers one). */
export function usePlace(a, thingId) {
  const t = a.things.find((x) => x.id === thingId);
  if (!CH.placeReady(t) || a.over) return [];
  return CH.PLACES[t.kind].use(a, t) || [];
}
/** The cards closed (done, or the player closed them early): the shield pops; a Waystone keeps the cards answered. */
export function closeSeal(a) {
  if (!a.seal) return [];
  const t = a.things.find((x) => x.id === a.seal.thing);
  // (prototype adv_progress: closed before it opened, a chest keeps the cards answered, for this visit to the area. Each
  // card is counted once, when it is answered; the thing pays once, when it opens. One short of its price at most, so
  // the last card is always answered at it: a chest whose letters ran short at the last card asks one more)
  if (a.keepCards && t && CH.isChest(t) && !t.open && !t.lit && a.seal.need > 1 && !a.over) t.kept = Math.max(0, Math.min(a.seal.need - 1, a.seal.got));
  a.seal = null;
  if (CH.choosing(t) && !a.over) { a.picking = t.id; return []; } // (the shield stays up while the three are chosen from)
  a.popUntil = a.inst.time + POP_S;
  return [{ kind: "shield-pop" }];
}
/**
 * Step away from a thing's cards before they are all answered (prototype adv_progress; the owner, 2026-12-23). The
 * cards close as closeSeal closes them, so a chest keeps the ones answered. But the shield is down at once, with no
 * second of cover after it, and no thing's cards open again for AWAY_S: pressing it over and over gains nothing, and
 * the shield is never a free way out of a fight. Nothing to step away from: nothing happens.
 */
export function stepAway(a) {
  if (!a.seal || a.over) return [];
  closeSeal(a);
  if (a.picking) return []; // (three to choose from came up instead: closeSeal's own case, the shield stays for them)
  a.popUntil = 0;
  a.awayUntil = a.inst.time + AWAY_S;
  return [{ kind: "stepped-away" }];
}
/** Back at a cart or shrine still to be chosen from: the shield goes up again while its three are on screen (closeOffer
 * drops it). */
export function holdOffer(a, thingId) {
  const near = nearThing(a);
  if (!near || near.kind !== "pick" || near.thing !== thingId || a.seal) return false;
  a.picking = thingId;
  return true;
}
/** The pick sheet gone (an item taken, or closed to choose later): the shield pops as after the cards. */
export function closeOffer(a) {
  if (!a.picking) return [];
  a.picking = null;
  a.popUntil = a.inst.time + POP_S;
  return [{ kind: "shield-pop" }];
}
/** How much of the Haze's extra foe health a guardian takes (1: all, as other foes). */
export const GUARD_HP_FOG = 0.5;
function wakeGuardian(a, t) {
  if (a.calm) { const ev = []; a.phase = "cleared"; end(a, true, ev); return ev; } // (a hidden place: its Waystone opens the road on)
  const gid0 = guardianKey(a.area, a.bossesNew), gid = (a.bossIdeas && IDEA_ROWS[gid0]) || gid0; // (prototype adv_boss_ideas)
  const g = GUARDIANS[gid], up = g.asleep ? BM.wakeSleeper(a) : null; // (its statue gets up where it stands)
  const base = a.cardMode ? CARD_TUNE[COUNTER.mode] || CARD_TUNE.warning : { guardHp: 1, guardAtk: 1 }; // (prototype adv_cards)
  const tune = a.finish ? { guardHp: base.guardHp * CB.FIN.guardHp, guardAtk: base.guardAtk * CB.FIN.guardAtk } : base;
  const k = A.foeScale(fog(a)) * tune.guardAtk, kHp = (1 + (A.foeScale(fog(a)) - 1) * GUARD_HP_FOG) * tune.guardHp * (a.run.fogged ? FOG_ROAD.fogGuardian : 1); // (its health grows with the Haze more slowly than its hits: a solo fight stays 1-2 minutes)
  const at = up || (a.ground.safeSpotNear ? a.ground.safeSpotNear(a.map, t.x + 60, t.y - 30, walker(g.element), { from: { x: t.x, y: t.y } }) : null);
  const f = {
    id: ++a.seq, kind: g.boss, guardian: gid, boss: g.boss, x: at ? at.x : t.x, y: at ? at.y : t.y - 40, home: { x: t.x, y: t.y }, max: Math.round(g.hp * kHp), hp: Math.round(g.hp * kHp),
    atk: g.atk * k, def: g.def, type: g.element, state: "chase", path: null, replan: 0, nextAt: a.inst.time + 2.5, act: null, face: -1, hurt: 0, dizzy: 0, leave: 0, burn: null,
    level: A.foeLevel(fog(a)), fly: false,
  };
  a.foes.push(f);
  a.guardian = f.id;
  return [{ kind: "guardian", foe: f.id, boss: g.boss, x: f.x, y: f.y }];
}

// ---------- the clock ----------
export function step(a, dt) {
  const h = clamp(Number(dt) || 0, 0, 0.25);
  const events = a.fired.splice(0);
  const inst = a.inst;
  if (a.over) { for (const f of a.foes) if (f.fell && f.leave) f.leave += h; LB.step(inst, h); return events; } // (what a finishing blow threw falls to its end)
  if (a.fork) { // (prototype road_fork: only the wagon moves)
    a.endAt = 0; LB.step(inst, h); a.time += h;
    const r = RF.forkTick(a, h, events); if (r) { a.forkTaken = r; end(a, true, events); }
    return events;
  }
  if (a.endAt && inst.time >= a.endAt) { a.seal = null; end(a, true, events); LB.step(inst, h); return events; } // (through the sealed door)
  if (a.home) { a.endAt = 0; a.time += h; LB.step(inst, h); if (HM.homeTick(a, h, events)) end(a, true, events); return events; } // (prototype last_ending)
  if (a.ending) { a.time += h; LB.step(inst, h); if (EN.tick(a, h, events, { leaveS: LEAVE_S, line: "Words always find their way home... but I collect faster.", brighten: (o) => { if (a.hazard) HZ.brighten(a.hazard, o); } })) endingOver(a, events); return events; } // (prototype last_ending: the world stands still for it)
  if (a.ride) { LB.step(inst, h); WR.drive(a, h); return events; } // (prototype road_fork: up the road on the wagon, nothing else moves)
  if (a.sign) WA.tick(a, h, events, !!fightOn(a)); // (before the cards: its clock runs on while one is open)
  if (inst.quiz && inst.quiz.card) return events; // (the card fights: while a card is open the clock, foes, hazards and marks all stand still)
  if (a.place && PL.tick(a, h, events, placeApi(a))) return events; // (prototype adv_boss_places: on the way in, or climbing out, the world stands still)
  a.time += h;
  a.h = h;
  if (a.place && a.place.asks != null && PL.answersTap(a, nearThing(a))) events.push({ kind: "way-press" });
  if (a.inst.time >= a.until.clock) a.clockK = 1;
  if (!shielded(a) && !a.calm && !PL.calm(a)) a.run.minutes += (h / 60) * IT.clockMult(a.run.items) * a.clockK; // (the clock stops for real cards, as the plan says, and in a hidden place)
  const fh = inst.time < a.until.slow ? h / 2 : h; // (the Moon halo: foes at half speed)
  a.h = fh;
  for (const f of a.foes) foeThink(a, f, fh, events);
  a.h = h;
  zonesTick(a, fh, events);
  hazardTick(a, h, events);
  marksTick(a, h, events);
  if (a.floors) floorsTick(a, h, events);
  if (a.pits) pitsTick(a, h, events);
  // the stand-in: where the engaged foe is, with its numbers (the stand-in's own health never runs out)
  const s = inst.theirs[0];
  const was = a.engaged;
  const foe = engage(a);
  if (foe && foe.id !== was) events.push(...doFx(a, IT.newFight(a.ist, a.run.items), foe));
  if (foe && foe.id === a.picked && a.inst.time - (a.followAt ?? -1) >= FOLLOW_S) { // (the tapped foe moves: keep walking to it, till near)
    a.followAt = a.inst.time;
    const m1 = me(a);
    if (m1 && !m1.fainted && dist(foe, m1) > ENGAGE * 0.5) LB.input(inst, { goTo: { x: foe.x, y: foe.y } }, "me");
  }
  const at = foe || a.park;
  Object.assign(s, { x: at.x, y: at.y, vx: 0, vy: 0, hp: BIG, max: BIG, fainted: false, face: foe ? foe.face : -1 });
  if (foe) { s.def = foe.def * (foe.dizzy > 0 ? 0.8 : 1); s.type = foe.type; s.name = foe.guardian ? GUARDIANS[foe.guardian].name : FOES[foe.kind].name; }
  if (s.act && s.act.kind === "faint") s.act = null;
  const m0 = me(a);
  const cdBefore = m0 ? { ...m0.cd } : null;
  if (m0) m0.steady = steadyAt(a, m0.x, m0.y); // (on a footbridge the current doesn't carry it: livebattle.js)
  if (m0 && !m0.fainted && !a.jump) freeMe(a, m0); // (a creature with its feet in a rock can't take a step: out to the nearest spot that fits)
  if (a.high && m0 && !m0.fainted && !a.jump) { // (prototype adv_high_ground: pushed against its hill's edge for a moment with the stick or the keys, it hops down)
    const c = inst.ctl && inst.ctl.me, dir = c && c.move && (c.move.x || c.move.y) ? c.move : null;
    if (dir && HG.edgeAhead(a.high, a.map, m0.x, m0.y, dir) >= 0) {
      a.edgeFor += h;
      if (a.edgeFor >= EDGE_S && canJump(a)) { a.edgeFor = 0; const ev = jump(a, dir); if (ev.length) events.push(...ev, { kind: "hop-down", x: m0.x, y: m0.y }); }
    } else a.edgeFor = 0;
  }
  if (inst.route) wayTick(a, h, events);
  if (a.jump && m0 && a.jump.who === m0) m0.air = jumpAir(a.jump); // (prototype adv_jump: in the air, over water too; the battle holds it there)
  const stood = m0 && a.place && a.place.crossed && a.place.state === "arena" ? { x: m0.x, y: m0.y } : null;
  const ev = noted(a, LB.step(inst, h)).filter((e) => !(a.jump && e.kind === "step" && e.side === "me")); // (its landing is said by jumpTick)
  if (a.jump) jumpTick(a, h, events);
  const taken = BIG - s.hp;
  s.hp = BIG;
  let extra = 0; // (what the items add to the moves' damage: Ink drop's `dealt`, onHit hooks)
  for (const e of ev) {
    if (e.kind === "end") continue;
    if (e.kind === "hit" && e.target === "foe") {
      if (!foe) continue;
      if (foe.worn) { CB.strike(a, foe.id); continue; } // (prototype adv_finishers: the finishing blow has landed; nothing else touches a worn-down foe)
      const m1 = me(a);
      const r = IT.onHit(a.ist, a.run.items, { dmg: e.dmg, heavy: !!e.heavy, atk: m1 ? m1.atk : 10, time: inst.time, rand: a.rand });
      const strong = a.chosen ? CM.hitMult(a, e, foe) : 1;
      const dmg = Math.max(0, r.dmg) * (a.moveUps ? MU.dmgMult(a, m1, e.move) : 1) * strong;
      extra += dmg - e.dmg;
      events.push({ ...e, dmg: Math.round(dmg), x: foe.x, y: foe.y, ...(strong > 1 ? { strong: true } : {}) });
      events.push(...doFx(a, r.fx, foe));
      const coat = a.moveUps ? MU.coatFor(a, m1, e.move) : null; // (the Lamp oil: oil instead of the creature's own)
      if (coat) CO.coatFoe(a, foe, coat, events);
      else if (a.combos) CO.onHit(a, foe, e.element, events);
      if (a.moveUps) MU.afterHit(a, m1, e.move, foe, { stand: (o, x, y) => a.ground.canStand(a.map, x, y, walker(o.type)) }, events);
      continue;
    }
    if (e.kind === "attack" && e.side === "me") a.lastMove = { id: e.move, power: e.power, element: e.element, at: { x: e.x, y: e.y }, time: inst.time }; // (the Echo bat's)
    if (a.combos && e.kind === "prop-break") CO.onBreak(a, e, events);
    if (e.kind === "swap" && e.side === "me") { const m1 = me(a); if (m1 && stood) cameIn(a, m1, stood, e); events.push(...doFx(a, IT.onSwap(a.ist, a.run.items, { max: m1 ? m1.max : 1 }), null)); }
    if (e.kind === "faint" && e.side === "me") IT.onFaint(a.ist, a.run.items);
    events.push(e);
  }
  if (foe && taken + extra > 0) hurtFoe(a, foe, Math.max(0, taken + extra), events);
  if (a.finishing) CB.finishTick(a, statsOf, { beaten: (f, evs) => beaten(a, f, evs), show: (move, version) => showMove(a, move, version) }, events); // (prototype adv_finishers)
  const m = me(a);
  // items that work every moment (onTick: Root boots standing still), and moves ready sooner (the Cooling leaf)
  if (m && !m.fainted) {
    a.stillFor = (m.speed || 0) < 5 ? a.stillFor + h : 0;
    const st = a.stats[inst.me];
    if (st) { const ls = IT.liveStats(a.ist, a.run.items, st, { time: inst.time, still: a.stillFor }); m.atk = ls.atk; m.def = ls.def; m.spd = ls.spd; }
    if (a.jumpOn && st) { // (prototype adv_jump: the Landing bell and the Tailwind ribbon quicken its walk; in a live fight its speed is its walk and nothing else)
      const k = walkMult(a, m);
      if (k !== 1) m.spd = ((60 + 2.5 * m.spd) * k - 60) / 2.5; // (livebattle.js speedOf, turned round: the walk itself × k)
      if (a.skid) { const d = Math.min(a.skid.left, 110 * h); pushMe(a, a.skid.dir, d); a.skid.left -= d; if (a.skid.left <= 0.01) a.skid = null; } // (the Unmoored shoes: it slides on a tile)
    }
    if (flightsOf(a) && !a.jump && SW.flightAt(a.floors.flights, m)) m.spd = ((60 + 2.5 * m.spd) * SW.PACE - 60) / 2.5; // (prototype walk_stairs: a little slower on steps; livebattle.js speedOf turned round, as above)
    if (PL.walksUp(a) && !a.jump) { const k = PL.stairSize(a, m); if (k < 1) m.spd = ((60 + 2.5 * m.spd) * k - 60) / 2.5; } // (prototype grand_ways: up the volcano, slower as it looks smaller)
    if (a.place && a.place.stair && !a.jump && PL.onStair(a, m)) m.spd = ((60 + 2.5 * m.spd) * SW.PACE * PL.stairSize(a, m) - 60) / 2.5; // (prototype ice_stairs: the same)
    if (a.hazard && HZ.hazardAt && !hazardFree(a, m)) { const g = HZ.hazardAt(a.hazard, m.x, m.y); if (g && g.speed && g.speed < 1) m.slow = Math.max(m.slow || 0, 0.3); }
    const leaf = IT.cdMult(a.run.items);
    if (leaf < 1 && cdBefore) for (const id of Object.keys(m.cd)) if (m.cd[id] > 0 && m.cd[id] < (cdBefore[id] ?? Infinity)) m.cd[id] = Math.max(0, m.cd[id] - h * (1 / leaf - 1));
    if (a.moveUps && cdBefore) for (const id of Object.keys(m.cd)) { const k = MU.waitMult(a, m, id); if (k < 1 && m.cd[id] > 0 && m.cd[id] < (cdBefore[id] ?? Infinity)) m.cd[id] = Math.max(0, m.cd[id] - h * (1 / k - 1)); } // (the Coiled spring)
    const up = !!a.jump; // (prototype adv_jump: over what lies on the ground, an ink puddle or a patch of fire)
    for (const p of a.puddles) if (!up && inst.time < p.until && Math.hypot(m.x - p.x, m.y - HIT_UP - p.y) < p.r + 4) m.slow = Math.max(m.slow || 0, 0.3);
    // a foe's cloud slows the moves' cooldowns; its fire on the ground, and a burn from a hit, hurt a little each moment
    const cloud = a.clouds.find((c) => inst.time < c.until && Math.hypot(m.x - c.x, m.y - HIT_UP - c.y) < c.r);
    if (cloud && cdBefore) for (const id of Object.keys(m.cd)) if (m.cd[id] > 0) m.cd[id] = Math.min(cdBefore[id] ?? m.cd[id], m.cd[id] + h * (1 - cloud.cdSlow));
    for (const fi of a.fires) if (!up && inst.time < fi.until && Math.hypot(m.x - fi.x, m.y - HIT_UP - fi.y) < fi.r) events.push(...hurtMe(a, fi.dps * danger(a, a.foes.find((f) => f.id === fi.foe)) * h, { element: "ember", foe: fi.foe, move: "fire" }));
    if (a.meBurn) { if (inst.time >= a.meBurn.until) a.meBurn = null; else events.push(...hurtMe(a, a.meBurn.dps * h, { element: "ember", move: "burn" })); }
    for (const r of a.rings) if (r.mine && Math.hypot(m.x - r.x, m.y - HIT_UP - r.y) < r.r) m.hp = Math.min(m.max, m.hp + m.max * 0.03 * h * IT.healMult(a.run.items, "ground"));
  }
  secretsTick(a, h, events);
  if (a.lost) LOST.tick(a, events);
  if (a.world) WD.tick(a, h, events, shielded(a) || a.phase !== "explore");
  if (a.shop) SHOP.tick(a, events);
  if (a.crewOn) CW.tick(a, h, events, crewApi(a)); // (prototype adv_crew)
  events.push(...CH.reveal(a.things, me(a))); // (a cloaked chest shows itself up close)
  itemsTick(a, h, foe, events);
  if (a.combos) CO.tick(a, h, events); // (prototype adv_combos)
  CAP.tick(a, h, events); // letter capsules now and then (advcapsule.js)
  // moss rings heal the foes in them
  for (const r of a.rings) {
    if (r.mine || inst.time >= r.until) continue;
    // (never a guardian: a Puffcap's ring beside the Si'lat put back 8% of its health a second, the owner, 2026-12-13:
    // "the boss's health was barely moving at all")
    for (const f of a.foes) if (!f.leave && !f.guardian && !f.worn && f.hp < f.max && Math.hypot(f.x - r.x, f.y - HIT_UP - r.y) < r.r) f.hp = Math.min(f.max, f.hp + f.max * (r.heal / 100) * h);
  }
  a.rings = a.rings.filter((r) => inst.time < r.until);
  a.puddles = a.puddles.filter((p) => inst.time < p.until);
  a.brambles = a.brambles.filter((b) => inst.time < b.until);
  a.clouds = a.clouds.filter((c) => inst.time < c.until);
  a.fires = a.fires.filter((c) => inst.time < c.until);
  pickUp(a, h, events);
  a.foes = a.foes.filter((f) => !(f.leave && f.leave > CB.leaveS(f, LEAVE_S)));
  director(a, h);
  if (inst.over && !inst.won && !a.over) end(a, false, events);
  if (flightsOf(a)) for (let k = events.length - 1; k >= 0; k--) if (events[k] && events[k].kind === "step") { const f = SW.flightAt(a.floors.flights, events[k]); if (f && f.dir === "down" && SW.deepIn(f, events[k]) > 0.4) events.splice(k, 1); } // (no dust before the rail of one who is behind it)
  if (flightsOf(a)) for (const e of events) if (e && Number.isFinite(e.x) && Number.isFinite(e.y)) e.y -= SW.heightAt(a.floors.flights, e); // (prototype walk_stairs: dust, hits and numbers show on the step they happen on, as stairsView)
  return events;
}

/** What a bramble line leaves on the ground it crosses, one mark every 7 px as adventure-draw.js lays its pieces (the
 *  owner, 2026-12-13: "streaks of like grass coming out of the water"): "b" a bramble on soil, "w" a ripple on water,
 *  "s" a scuff on stone, floors, sand and snow, "-" nothing (lava, coals, walls, props). */
const BRAMBLE_SOIL = new Set(["grass", "dirt", "tall_grass", "flowers", "forest_floor", "mud", "moss_grass", "roots", "farmland", "wheat"]);
export function brambleMarks(a, x0, y0, x1, y1) {
  const n = Math.max(1, Math.floor(Math.hypot(x1 - x0, y1 - y0) / 7));
  let out = "";
  for (let i = 0; i <= n; i++) {
    const x = x0 + (x1 - x0) * (i / n), y = y0 + (y1 - y0) * (i / n);
    const t = a.map && a.ground.terrainAt ? a.ground.terrainAt(a.map, x, y) : null;
    const { tx, ty } = battlemap.tileOf(x, y);
    const prop = a.map && a.map.propTiles ? battlemap.propAt(a.map, tx, ty) : null;
    const g = t && GROUND[t.id], base = g ? g.like || g.stand : t && t.id; // (an area's own ground: as the ground it is like)
    const wet = t && (battlemap.WATERY.has(base) || (g && g.watery) || t.status === "wet");
    out += !t ? "b" : prop || t.burn || base === "lava" || (t.walk === false && !wet) ? "-" : BRAMBLE_SOIL.has(base) ? "b" : wet ? "w" : "s";
  }
  return out;
}
/** Letters and items on the ground: letters drawn toward the creature when close (a beaten foe's from anywhere:
 * LETTER_FLY), picked up on touch. */
function pickUp(a, h, events) {
  const m = me(a);
  if (!m || m.fainted) return;
  for (const d of a.drops) {
    d.t += h;
    if (d.t < 0.4) continue; // (they scatter first)
    if (a.jump && !d.fly && !d.fetch) continue; // (prototype adv_jump: in the air it picks nothing up, and letters don't drift up to it; a beaten foe's come all the same)
    const r = Math.hypot(m.x - d.x, m.y - d.y);
    if ((d.kind === "letters" && (d.fly || r < MAGNET_R)) || d.fetch) { // (`fetch`: knocked over by Biel, advcrewways.js)
      const pace = d.fetch ? 260 : d.fly ? Math.max(r < MAGNET_R ? 160 : 0, Math.min(LETTER_FLY.max, LETTER_FLY.from + LETTER_FLY.more * (d.t - 0.4))) : 160;
      const u = unit(m.x - d.x, m.y - d.y), s = Math.min(r, pace * h);
      d.x += u.x * s; d.y += u.y * s;
    }
    if (r < PICKUP_R) {
      d.gone = true;
      if (d.kind === "letters") {
        a.run.letters += d.n;
        events.push(...doFx(a, IT.onLetters(a.run.items), null));
        events.push({ kind: "letters", n: d.n, x: d.x, y: d.y, total: a.run.letters });
      } else if (d.kind === "item") addItem(a, d.item, events);
    }
  }
  a.drops = a.drops.filter((d) => !d.gone);
}

/** On a hill's ramp or stair, or a tile from one: a narrow way, nobody comes in there. */
const onRamp = (a, p) => [[0, 0], [16, 0], [-16, 0], [0, 16], [0, -16]].some(([x, y]) => HG.rampAt(a.high, p.x + x, p.y + y));
/** What advnear.js asks of the engine. */
const nearApi = (a) => ({
  most: MAX_FOES, floor: (p) => (a.floors ? floorOf(a, p) : 0),
  stand: (x, y) => a.ground.canStand(a.map, x, y, walker("grove")),
  room: (p) => p.x > 24 && p.y > 24 && p.x < a.width - 24 && p.y < (a.place ? a.place.h0 : a.height) - 24 && !(a.map.canyon && p.y > a.map.floors[0].rows * battlemap.TILE) && !(a.pits && PT.inPit(a.pits, p.x, p.y, 8)) && !onSteps(a, p)
    && !(a.high && (!levelWith(a, me(a) || a.inst.starts.me, p) || onRamp(a, p))) && !(a.hazard && HZ.blocks && HZ.blocks(a.hazard, p.x, p.y)),
  may: (f) => { const i = statsOf(f) || {}, ro = FM.ROLES[i.role]; return !f.guard && !f.perch && !f.hidden && !f.of && !f.elite && !f.show && !i.rooted && !i.mini && !i.part && !i.byWall && !(ro && ro.idle) && f.id !== a.engaged && f.id !== a.picked; },
});
/** Who comes in round the player (advnear.js), paid from the director's points where it is a new one. The points come by
 * how far the run is and what the player can handle, never by the clock (Chris, 2026-12-29). */
function nearer(a, h) {
  const m = me(a);
  if (!m || m.fainted) return;
  a.points = Math.min(40, a.points + h * NR.POINTS * NR.rateOf(a) * a.pace);
  const c = NR.comeIn(a, m, h, nearApi(a));
  a.run.hand = NR.handOf(a); // (it goes on into the next area)
  if (!c) return;
  let f = c.move;
  if (!f) {
    if (!a.nextKind) { a.nextKind = pickFoe(a); a.nextElite = rollElite ? rollElite(a.rand, fog(a), a.nextKind) : null; } // (a Fog crown now and then, once the fog is thick)
    const cost = foeCost(a.nextKind, !!a.nextElite) * ((a.roles && (roleRow(a.nextKind) || {}).costK) || 1);
    if (!c.late && a.points < Math.min(cost, 40) - NR.NEAR.debt) return; // (a dear one is paid for afterwards: saving up for it, nobody else could come; and nobody is left alone for long over it)
    f = spawn(a, a.nextKind, false, c.at, a.nextElite || null);
    if (!f) return;
    a.points = Math.max(-NR.NEAR.debt * 2, a.points - cost); a.nextKind = null; a.nextElite = null;
  }
  if ((statsOf(f) || {}).rooted) { f.x = c.at.x; f.y = c.at.y; f.home = { ...c.at }; } else NR.amble(f, c.at, m, a.inst.time);
  f.cameAt = a.inst.time; c.came();
}
/** The foe director (RoR2's): points every second, more as the fog thickens, spent on new foes while there is room. */
function director(a, h) {
  if (shielded(a) || a.calm || !(a.phase === "explore" || (a.near && a.phase === "guardian" && a.place && a.place.state === "open"))) return; // (the boss waits in his own place: a few still come where the player walks)
  const mf = a.floors ? floorOf(a, me(a)) : 0;
  if (a.map.canyon && mf !== 0) return; // (Cíbola's caves and the inside of its temple: nothing comes in after you but what followed you in)
  if (a.near) { nearer(a, h); return; }
  const awake = a.world ? WD.crowd(a, me(a)) : a.foes.filter((f) => !f.leave && (!a.floors || floorOf(a, f) === mf)).length; // (prototype adv_floors: the foes of the creature's own floor; waves only come in there)
  a.points += h * 0.9 * (1 + 0.4 * fog(a)) * (awake < 4 ? 2 : 1) * a.pace; // (a quiet map fills up sooner; `pace`: the area's own, advareas.js, and the finishing moves')
  if (awake >= (a.roles ? Math.min(MAX_FOES, CROWD.awake) : MAX_FOES)) { a.points = Math.min(a.points, 40); return; }
  if (!a.nextKind) { a.nextKind = pickFoe(a); a.nextElite = rollElite ? rollElite(a.rand, fog(a), a.nextKind) : null; } // (a Fog crown now and then, once the fog is thick)
  const kind = a.nextKind, elite = a.nextElite || null;
  const cost = foeCost(kind, !!elite) * ((a.roles && (roleRow(kind) || {}).costK) || 1); // (prototype adv_foe_roles: a kind's price follows the health its band gives it, advfoes.js priceK)
  if (a.points < cost) return;
  if (spawn(a, kind, false, null, elite)) { a.points -= cost; a.nextKind = null; a.nextElite = null; }
}

function end(a, won, events) {
  if (a.over) return;
  a.over = true;
  a.won = won;
  // (letters still on their way from a beaten foe are the player's: the guardian's own, above all, fall as the area ends)
  if (won) for (const d of a.drops) if (d.fly && !d.gone) { d.gone = true; a.run.letters += d.n; }
  a.seal = null;
  a.picking = null;
  const inst = a.inst;
  inst.quiz = null;
  inst.aiming = null;
  inst.over = true;
  inst.won = won;
  a.zones = a.zones.filter((z) => z.landed);
  if (won) a.run.cleared++;
  events.push({ kind: "end", won });
}
/** The player gives up the run (the X, and "Leave the run"). */
export function quit(a) {
  const ev = [];
  if (a.phase === "cleared" && !a.over) { // (the guardian is down: leaving keeps the area won, the roads still to pick on the door screen)
    if (!a.endAt && a.roadsStanding) a.roadsLeft = a.roadsStanding;
    end(a, true, ev);
    return ev;
  }
  end(a, false, ev);
  return ev;
}

// ---------- what the screen draws ----------
/** Where the great falls pour into their pool (the middle of the foam, world px), for its spray; null without one. */
function fallsFoot(a) {
  if (a.fallsAt === undefined) { const p = (a.map.props || []).find((q) => q.id === "great_falls"); a.fallsAt = p ? { x: (p.x + 3) * battlemap.TILE, y: p.y * battlemap.TILE + 8 } : null; }
  return a.fallsAt;
}
/** Where fireflies drift (drawing only): round the falls pool, and in the shade under every fourth willow. */
function glowSpots(a) {
  if (a.glowAt === undefined) {
    const T = battlemap.TILE, f = fallsFoot(a), out = [];
    if (f) out.push({ x: f.x - 40, y: f.y + 30 }, { x: f.x + 30, y: f.y + 50 }, { x: f.x - 10, y: f.y + 70 });
    (a.map.props || []).filter((p) => p.id === "tree_willow").forEach((p, i) => { if (i % 4 === 0) out.push({ x: (p.x + p.w / 2) * T, y: p.y * T - 6 }); });
    a.glowAt = out;
  }
  return a.glowAt;
}
const zoneView = (z) => ({ ...z, hit: undefined, warnT: clamp(z.t / z.warn, 0, 1), waiting: z.t < 0, landed: z.t >= z.warn });
function foeView(a, f) {
  const g = f.guardian ? GUARDIANS[f.guardian] : null;
  const info = g || FOES[f.kind];
  const k = f.slide ? clamp(f.slide.t / SLIDE_S, 0, 1) : 1, e = k * (2 - k); // eased: fast, then settling
  const x = f.slide ? f.slide.x0 + (f.x - f.slide.x0) * e : f.x, y = f.slide ? f.slide.y0 + (f.y - f.slide.y0) * e : f.y;
  const row0 = statsOf(f), w = CB.wornView(a, f, row0); if (w && f.id === a.engaged && TK.shutNow(a, f, row0, me(a), CB.lineOf(f, row0))) w.shut = true; // (prototype adv_finishers)
  const coat = a.combos ? CO.coatNow(a, f) : null; // (prototype adv_combos)
  const act = f.act ? { kind: f.act.kind, t: clamp(f.act.t / f.act.dur, 0, 1), warnEnd: f.act.warn ? f.act.warn / f.act.dur : 0.8, move: f.act.move } : null; if (act && a.drawn) act.durS = f.act.dur;
  const out = { id: f.id, kind: f.kind, boss: g ? g.boss : null, stage: Number.isInteger(f.stage) ? f.stage : -1, name: info.name, size: info.size, x, y, hop: f.slide && moveOf(f.act && f.act.move)?.after === "hop" ? Math.round(Math.sin(k * Math.PI) * 10) : 0, face: f.face, hp: f.hp, max: f.max,
           level: f.level, elite: f.elite || null, tint: f.elite && FM.ELITES[f.elite] && FM.ELITES[f.elite].look ? FM.ELITES[f.elite].look.tint || null : null,
           hidden: !!f.hidden, mark: f.mark || null, pose: f.pose || null, engaged: f.id === a.engaged, fly: !!f.fly, dizzy: f.dizzy > 0, confused: ST.confusedNow(f, a.inst.time), burning: !!f.burn, hurt: f.hurt > 0, leaving: f.leave > 0, hurtT: f.hurt > 0 ? clamp(1 - f.hurt / HURT_S, 0, 1) : 0,
           leaveT: f.leave > 0 ? clamp(f.leave / CB.leaveS(f, LEAVE_S), 0, 1) : 0, making: !!(FOES[f.kind] && FOES[f.kind].family === "making"),
           moving: !f.act && !f.leave && !f.worn && f.upAt == null && f.state === "chase", act };
  if (w) out.fin = w; if (coat) { out.coat = coat; out.coatLeft = clamp((f.coat.until - a.inst.time) / CO.COAT_S, 0, 1); } if (f.dazed || (f.missing && a.zones.some((z) => z.foe === f.id && z.miss && !z.landed))) out.dazed = true; if (f.under) out.under = true; if (f.fell && f.leave) out.fell = f.fell; if (f.show) { out.show = f.show; out.tall = info.tall || 0; } // (`show`: one built from parts, what its joints are doing, advboss-draw.js) (set one by one: made for every foe in each picture)
  return out;
}
export function view(a) {
  const v = LB.view(a.inst);
  const foe = a.foes.find((f) => f.id === a.engaged && !f.leave);
  v.foe = foe ? { ...v.foe, hp: foe.hp, max: foe.max, x: foe.x, y: foe.y, face: foe.face, type: foe.type, fainted: false } : { ...v.foe, hp: 0, max: 1, none: true };
  v.teams.foe = foe ? [{ hp: foe.hp, max: foe.max, fainted: false }] : [];
  v.zones = a.zones.map(zoneView);
  v.allies = [];
  v.stones = [];
  const f0 = fog(a);
  const near = nearThing(a);
  const sealT = a.seal && a.things.find((t) => t.id === a.seal.thing);
  v.adv = {
    area: a.area, name: a.name, phase: a.phase, letters: a.run.letters, items: { ...a.run.items }, fog: f0, label: A.fogLabel(f0), level: A.foeLevel(f0),
    minutes: a.run.minutes, shield: !!a.seal || !!a.picking, focus: focused(a) ? v.focus : 0, time: a.inst.time, falls: fallsFoot(a), glow: glowSpots(a),
    ripple: (a.seal || a.picking) && a.ripple && a.inst.time - a.ripple.at < RIPPLE_S ? { t: clamp((a.inst.time - a.ripple.at) / RIPPLE_S, 0, 1), right: a.ripple.right } : null,
    pop: !a.seal && !a.picking && a.inst.time < a.popUntil ? clamp((a.popUntil - a.inst.time) / POP_S, 0, 1) : 0,
    shell: a.shell && a.inst.time < a.shell.until && a.shell.hp > 0,
    foes: a.foes.map((f) => foeView(a, f)), engaged: foe ? foe.id : null, target: a.target, picked: a.picked,
    things: a.things.map((t) => ({ ...t })), drops: a.drops.map((d) => ({ ...d })), rings: a.rings.map((r) => ({ ...r })), puddles: a.puddles.map((p) => ({ ...p })),
    brambles: a.brambles.map((b) => ({ ...b })), near, ...(a.lost ? { lost: LOST.view(a) } : {}),
    trails: a.trails || [], nests: (a.nests || []).map((n) => ({ id: n.id, x: n.x, y: n.y, state: n.state, pages: n.pages })),
    logs: (a.logs || []).map((g) => ({ id: g.id, x: g.x, y: g.y })),
    crossings: (a.crossings || []).map((c) => ({ id: c.id, kind: c.kind, x: c.x, y: c.y, rock: a.inst.time < (c.rockUntil || 0), tip: a.inst.time < (c.tipUntil || 0) ? c.tip : 0 })), seal: a.seal ? { kind: a.seal.kind, got: a.seal.got, need: a.seal.need, x: sealT ? sealT.x : 0, y: sealT ? sealT.y : 0 } : null,
    map: a.inst.time < a.until.reveal ? 3 : IT.mapLevel(a.run.items), inside: IT.seesInside(a.run.items), holdK: IT.holdMult(a.run.items), guardian: a.guardian,
    relic: a.ist.relic || null, relicWait: IT.relicWait(a.ist, a.inst.time), glyphs: IT.glyphs(a.ist, a.run.items), shellHp: a.shell && a.inst.time < a.shell.until ? a.shell.hp : 0,
    patches: a.patches.map((p) => ({ ...p })), slowTime: a.inst.time < a.until.slow, unseen: a.inst.time < a.until.unseen,
    hazard: a.hazard && HZ.hazardView && !hazardFree(a, me(a)) ? HZ.hazardView(a.hazard) : null,
    ...(a.sign ? { sign: WA.view(a) } : {}), // (prototype way_arrow)
    ...(a.world ? { world: WD.view(a, a.inst.time < a.until.reveal ? 3 : IT.mapLevel(a.run.items)) } : {}), // (prototype adv_big_areas)
    clouds: a.clouds.map((c) => ({ ...c })), fires: a.fires.map((c) => ({ ...c })), burning: !!a.meBurn,
  };
  if (a.moveUps) { const m = me(a); v.moves = v.moves.map((x) => { const ups = MU.upsOn(a, m, x.id); return ups.length ? { ...x, ups } : x; }); } // (prototype adv_move_ups: the small pictures on its button)
  if (a.chosen && !shutTarget(a)) v.adv.chosen = CM.view(); // (prototype adv_card_moments)
  if (a.combos) v.adv.combos = CO.comboView(a); // (prototype adv_combos: what lies on the ground, the steam)
  if (a.finish) { // (prototype adv_finishers: every attack button is the finishing move while the foe aimed at is worn down, whatever its cooldown)
    const w = CB.target(a);
    v.adv.blows = w ? { foe: w.id, got: Math.max(w.worn.got, w.kept || 0), need: CB.cardsOf(w, statsOf(w)), ...(CB.moreOf(w, statsOf(w)) ? { more: true } : {}) } : null; // (`more`: a guardian's, and not its last. The marks at its bar, while a blow is on its way too)
    v.adv.finish = a.finishing ? null : v.adv.blows;
    if (w) v.moves = v.moves.map((x) => (x.kind === "attack" ? { ...x, finish: true, ready: !v.quiz, why: v.quiz ? "busy" : null, left: 0, inRange: true } : x));
  }
  if (a.jumpOn) { // (prototype adv_jump: the button's state, the jumps left, the test spots)
    const of = jumpsOf(a);
    v.adv.jump = { can: canJump(a) || !!(a.jump && !a.jump.back && !a.jump.want && a.jump.n < of), up: !!a.jump, n: a.jump ? a.jump.n : 0, of, back: !!(a.jump && a.jump.back), spots: a.jumpSpots.map((s) => ({ ...s })),
                   way: ((a.inst.ctl.me.dest && a.inst.ctl.me.path) || []).filter((p) => p.jump).map((p) => ({ x: p.x, y: p.y, to: { ...p.jump.to } })), // (the jumps ahead on the way it is walking)
                   float: !!(a.jump && a.jump.float), drift: !!(a.jump && a.jump.drifting), dash: !!(a.jump && a.jump.dash), cloak: IT.driftMore(a.run.items) > 0 };
    if (a.high) { const m = me(a); v.adv.high = { grid: a.high, lv: m ? lvOf(a, m) : 0 }; } // (prototype adv_high_ground: the hills, and the level the creature stands on)
    v.adv.lights = a.lights.map((l) => ({ id: l.id, x: l.x, y: l.y, r: l.r, k: clamp((l.until - a.inst.time) / 0.6, 0, 1) * clamp((a.inst.time - l.at) / 0.2, 0, 1) })); // (the wick's lights: fading in, fading out)
    if (a.jump && v.me && v.me.air) v.me.air = { ...v.me.air, h: jumpLift(a.jump) }; // (drawn this high, not a sky dive's height)
  }
  if (a.place) v.adv.place = PL.view(a); // (prototype adv_boss_places)
  if (a.forms && v.me) { const f = a.foes.find((o) => o.boss === "word_collector" && !o.leave && o.show && o.show.tale === "opens" && o.show.act > 0); if (f) v.adv.formEye = { x: f.x + (v.me.x - f.x) * 0.3, y: f.y - 34 + (v.me.y - f.y + 34) * 0.3 }; } // (prototype collector_forms: the picture turns to him while his shape changes)
  if (a.study) v.adv.study = a.study; // (prototype last_ending: the jars and the window of his study)
  if (a.home) { v.adv.home = HM.homeView(a); if (v.foe) v.foe = { ...v.foe, none: true, fainted: true }; const up = HM.gladAt(a.home); if (up && v.me) { v.me.sortY = v.me.y; v.me.y -= up; } } // (prototype last_ending)
  if (a.ending) { v.adv.ending = EN.view(a); const up = EN.gladAt(a.ending); if (up && v.me) { v.me.sortY = v.me.y; v.me.y -= up; } if (v.foe) v.foe = { ...v.foe, none: true, fainted: true }; } // (prototype last_ending)
  if (a.ride) v.adv.ride = { ...a.ride }; // (prototype road_fork)
  if (a.fork) { v.adv.fork = { ...a.fork, now: a.inst.time }; if (v.foe) v.foe = { ...v.foe, none: true, fainted: true }; } // (prototype road_fork)
  if (a.floors && !PL.away(a)) v.adv.floors = { at: a.floors.at, n: a.place ? a.place.floor0 : a.map.floors.length, fade: a.floors.fadeT / FL.FADE_S, shut: a.phase === "guardian" && !PL.waiting(a), links: a.floors.links, // (prototype adv_floors; with or without the jump: the stairs are there either way)
    ...(a.floors.plan.up ? { up: true } : {}), ...(a.floors.plan.art ? { art: a.floors.plan.art } : {}), ...(a.floors.plan.name ? { name: a.floors.at > 0 ? a.floors.plan.name : a.name } : {}) };
  if (flightsOf(a) && !PL.away(a)) stairsView(a, v);
  if (a.hillStairs && !PL.away(a)) hillStairsView(a, v);
  if (PL.walksUp(a) && v.me) for (const o of [v.me, ...((v.adv.crew && v.adv.crew.list) || [])]) { const k = PL.stairSize(a, o); if (k < 1) o.shrink = { k: k * (o.shrink ? o.shrink.k : 1), a: o.shrink ? o.shrink.a : 1 }; } // (prototype grand_ways)
  if (a.place && a.place.stair && v.me && !a.jump) { for (const o of [v.me, ...((v.adv.crew && v.adv.crew.list) || [])]) { const k = PL.stairSize(a, o); if (k < 1) o.shrink = { k: k * (o.shrink ? o.shrink.k : 1), a: o.shrink ? o.shrink.a : 1 }; } const up = PL.stairLift(a, v.me); if (up) { v.me.sortY = v.me.y; v.me.y -= up; } for (const o of (v.adv.crew && v.adv.crew.list) || []) { const q = PL.stairLift(a, o); if (q) { o.sortY = o.y; o.y -= q; } } } // (prototype ice_stairs: the Muffles that follow too)
  if (a.map.canyon) { // (a laid-out area: its levels and ways in are part of the place, whatever the jump's switch says)
    const m = me(a);
    if (a.high && !v.adv.high) v.adv.high = { grid: a.high, lv: m ? lvOf(a, m) : 0 };
    v.adv.canyon = { plan: a.map.canyon, cols: a.map.cols, rows: a.map.rows, pits: PT.pitsView(a.pits), keyDoor: a.map.keyDoor, rockDoors: a.map.rockDoors,
      tiles: a.map.advTiles, drawn: (g) => !!(a.ground.TERRAIN && a.ground.TERRAIN[g]) }; // (its own grounds, and which of them have their picture: the stand-ins get a wash of colour)
  }
  if (a.redGround && v.adv) v.adv.redGround = { rims: a.map.light !== "night" }; // (`rims`: by day and at dusk; at night each has its own small light)
  if (a.crewOn) v.adv.guarded = near || a.seal || a.over || PL.holding(a) ? null : CW.watched(a, me(a), TOUCH_R * KEEP_REACH);
  if (a.crewOn) { v.adv.crew = CW.view(a); if (a.ways) CWY.viewWays(a, v); } // (prototype adv_crew)
  v.over = a.over;
  v.won = a.won;
  return v;
}
/** (prototype hill_stairs) Whoever is on a hill's stair is shown on its step (`sortY`: where it is in the world). A
 * warning stays on the ground it was laid on: its place is where it hurts, and one is lifted three px at most. */
function hillStairsView(a, v) {
  const S = a.hillStairs, lift = (o) => { const up = o && Number.isFinite(o.x) ? HS.heightAt(S, o) : 0; if (up) { if (o.sortY === undefined) o.sortY = o.y; o.y -= up; } };
  if (!a.jump) lift(v.me);
  if (v.foe && !v.foe.none) lift(v.foe);
  for (const list of [v.adv.foes, v.adv.drops, v.adv.crew && v.adv.crew.list]) for (const o of list || []) lift(o);
}
/** How high a warning's picture lies, as it was when it was first seen (kept beside the zones, never in the save). */
const zoneLift = new WeakMap();
/** (prototype walk_stairs) Whoever and whatever is on a stairway is SHOWN as high or low as its step: the picture's `y`
 * moves, the world's stays (`sortY`: where it is in the world, for what is drawn before what; `cut`: under this line the
 * floor's edge hides it, in a well; `under`: at or behind the doorway, so its arch is drawn over it). An attack aimed at
 * the creature up there is shown at the creature's own height, all of it, from its first moment: so its mark lies round
 * the feet it will hit. */
function stairsView(a, v) {
  const S = a.floors.flights, m = me(a);
  const lift = (o) => {
    if (!o || !Number.isFinite(o.x)) return;
    const f = SW.flightAt(S, o);
    if (!f) return;
    o.sortY = o.y;
    if (f.dir === "down") o.cut = f.end;
    o.y -= SW.heightAt(S, o);
  };
  lift(v.me);
  if (v.foe && !v.foe.none) lift(v.foe);
  for (const list of [v.adv.foes, v.adv.drops, v.fx, v.adv.crew && v.adv.crew.list]) for (const o of list || []) lift(o);
  const h = m && !a.jump ? SW.heightAt(S, m) : 0;
  for (const z of a.zones) if (!zoneLift.has(z)) zoneLift.set(z, h);
  v.zones.forEach((z, i) => { const d = zoneLift.get(a.zones[i]); if (d) z.y -= d; });
  Object.assign(v.adv.floors, { flights: S.filter((f) => f.floor === a.floors.at), dark: a.floors.dark || 0, ladders: a.floors.ladders || [] });
}
/** For rules.finishBattle once the run is over: mode "adventure" (no rating), won = the guardian beaten. */
export function result(a) {
  const ans = a.inst.answers || { right: 0, wrong: 0 };
  return { mode: "adventure", won: !!a.won, flawless: false, comeback: false, rival: null, right: ans.right || 0, wrong: ans.wrong || 0,
           letters: a.run.letters, items: { ...a.run.items }, beaten: { ...a.run.beaten }, cards: a.run.cards, fightCards: ans.cards || 0, // (fightCards: the card fights' own)
           minutes: a.run.minutes, areas: a.won ? 1 : 0,
           ...(a.moveUps && a.run.ups ? { ups: { ...a.run.ups } } : {}), // (prototype adv_move_ups)
           ...(a.ends ? { words: EN.cleanWords(a.run.words) } : {}), // (prototype last_ending: the words answered on this run)
           area: a.area, relic: a.ist.relic || null, portal: a.run.portal || null,
           sealed: a.won && a.sealedTaken ? a.sealedTaken : null, sealedShown: !!a.sealedShown, sealedLeft: a.sealedLeft || null, // (the sealed door: taken, seen, or no room for it)
           ...(a.won && a.wagonTaken ? { wagon: true } : {}), // (prototype road_fork)
           road: a.won && a.roadTaken ? a.roadTaken : null, roadsLeft: a.won && !a.roadTaken && !a.sealedTaken ? a.roadsLeft || null : null, // (the road walked into; or the roads for the door screen)
           ...(a.crewOn ? { crew: a.run.crew.slice(), crewHome: a.run.crewHome.slice() } : {}), // (prototype adv_crew)
           hp: a.inst.mine.map((f, i) => (f.fainted ? 0 : Math.max(0, Math.min(1, PL.hpOf(a, i) / Math.max(1, f.max))))) };
}

/** (prototype adv_resume) An area just put back from its save (advresume.js) made ready to play: the team's numbers worked
 * out from its items again, each one's health at the share it had (`hp`); cards that were open are closed as closeSeal
 * closes them (the answered ones stay in the chest or the Waystone); a jump under way ends on the ground it left; and for
 * `quiet` seconds the shield is up, so nothing attacks before the player has looked round. */
export function settle(a, { hp = [], quiet = 3 } = {}) {
  const m = me(a), left = m && { x: m.x, y: m.y };
  applyItems(a);
  a.inst.mine.forEach((f, i) => { if (typeof hp[i] === "number") f.hp = f.fainted ? 0 : Math.max(0.001, Math.min(f.max, Math.round(f.max * hp[i] * 1000) / 1000)); });
  for (const f of a.foes) { f.path = null; if (a.roles && !f.guardian) f.row = roleRow(f.kind); }
  if (a.seal) {
    if (a.seal.got > 0 && !a.keepCards && CH.isChest(a.things.find((t) => t.id === a.seal.thing))) a.keepCards = true;
    closeSeal(a);
  }
  a.picking = null; // (three to choose from: they wait at the chest)
  a.fired = [];
  if (a.jump) { Object.assign(m, a.jump.home); a.jump = null; }
  if (a.routes) { a.hop = null; a.hopWait = 0; a.hopBar = null; } // (the walk it was on is over, a planned jump with it)
  if (m && !m.fainted) {
    freeMe(a, m);
    if (!feetFit(a, m, m.x, m.y) && a.ground.safeSpotNear) { const s = a.ground.safeSpotNear(a.map, left.x, left.y, walker("grove")); if (s) { m.x = s.x; m.y = s.y; freeMe(a, m); } }
  }
  PL.settled(a); // (prototype ice_stairs)
  a.popUntil = a.inst.time + quiet;
  a.quietUntil = a.popUntil;
}
/** (prototype adv_resume) The fight that is on, for the save: the guardian met ({ boss: its GUARDIANS id }), or a mini boss awake
 * ({ mini: its kind }), with `foe`, its id; null: none. In a place of his own he is met once the entrance is over. */
export function fightOn(a) {
  if (a.over) return null;
  if (a.phase === "guardian" && (!a.place || a.place.state === "arena")) { const g = a.foes.find((f) => f.id === a.guardian && !f.leave); return g ? { boss: g.guardian, foe: g.id } : null; }
  const f = a.minibosses ? a.foes.find((o) => !o.leave && (FOES[o.kind] || {}).mini && o.adv && o.adv.mode && o.adv.mode !== "rest") : null;
  return f ? { mini: f.kind, foe: f.id } : null;
}
/** (prototype adv_resume) Back at the beginning of a fight: he is whole, and gives the player the quiet seconds and a moment more. */
export function fightAgain(a) {
  const on = fightOn(a), f = on && a.foes.find((o) => o.id === on.foe);
  if (!f) return;
  f.hp = f.max; f.act = null; f.hurt = 0;
  f.nextAt = Math.max(f.nextAt || 0, a.popUntil + 0.8);
}
/** (prototype adv_resume) An area made afresh, because the saved one couldn't be put back, taken straight to where the run was
 * left: this area's boss at the beginning of his fight (`mini`: right before that mini boss; `door`: beside his way in, standing
 * open). `hp`: each creature's share of health. False: no such boss here, and the area is at its start. */
export function toBoss(a, { hp = [], quiet = 3, door = false, mini = null } = {}) {
  const m = me(a), t = a.things.find((x) => x.kind === "waystone"), share = hp.map((v) => (v > 0 ? v : undefined));
  const beside = (p, r0) => { for (let r = r0; r < 170; r += 8) for (let k = 0; k < 16; k++) { const q = { x: p.x + Math.cos(Math.PI / 2 + k * 0.3927) * r, y: p.y + Math.sin(Math.PI / 2 + k * 0.3927) * r }; if (a.ground.canStand(a.map, q.x, q.y, walker("grove")) && joined(a, p, q.x, q.y, (x, y) => a.ground.canStand(a.map, x, y, walker("grove")))) return q; } return a.ground.safeSpotNear ? a.ground.safeSpotNear(a.map, p.x, p.y + r0, walker("grove")) : null; };
  if (!m || (a.calm && !(door && a.place))) return false; // (a hidden place has no boss, but may have a way on standing open)
  if (mini) {
    const f = a.foes.find((o) => o.kind === mini && !o.leave), at = f && beside(f, 128);
    if (!at) return false;
    placeApi(a).moveMe(at);
    settle(a, { hp: share, quiet });
    return true;
  }
  const at = t && beside(t, a.place ? 72 : 44);
  if (!at) return false;
  placeApi(a).moveMe(at);
  a.foes = a.foes.filter((f) => dist(f, at) > 300 || f.guard || (FOES[f.kind] || {}).mini);
  t.got = t.need; t.awake = true; a.phase = "guardian";
  if (a.world) a.world.seen = true;
  const ev = [];
  if (!a.place) ev.push(...wakeGuardian(a, t));
  else {
    const p = a.place, seen = p.seen, done = () => (door ? p.state === "open" && p.ready : p.state === "arena");
    PL.arm(a);
    p.seen = true;
    for (let k = 0; k < 200 && !done(); k++) { PL.skip(a); if (!door && p.ready && p.state === "open") PL.stepIn(a, ev); PL.tick(a, 1 / 30, ev, placeApi(a)); }
    p.seen = seen; p.skip = false;
    if (!done()) { if (!(door && p.state === "arena")) return false; } // (one of the two that come for the player: no door to stand before)
  }
  if (door && a.place && a.place.guide) { const b = a.place.breach, q = beside(b ? { x: b.edge - b.side * 44, y: a.place.mouth.y } : { x: a.place.mouth.x, y: a.place.mouth.y + 30 }, 0); if (q) placeApi(a).moveMe(q); } // (it walked off: beside where it went)
  settle(a, { hp: share, quiet });
  fightAgain(a);
  a.fired = ev.filter((e) => ["guardian", "place-fight", "place-ready"].includes(e.kind));
  return true;
}
/** (prototype adv_resume) An area made afresh whose boss was beaten already: it ends as won, and the roads on come next. */
export function alreadyWon(a) { a.phase = "cleared"; a.endAt = a.inst.time + 1; a.foes = []; a.zones = []; a.popUntil = a.inst.time + 2; }
/** The player strikes first: the quiet after coming back is over (leaving is never a free shield to fight from). */
export function endQuiet(a) {
  if (a.quietUntil && a.inst.time < a.quietUntil && !a.seal && a.popUntil === a.quietUntil) a.popUntil = a.inst.time;
  a.quietUntil = 0;
}
