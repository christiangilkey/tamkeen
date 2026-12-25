// Adventure mode's foes (prototype "adventure"; game/ADVENTURE-PLAN.md sections 6.3, 6.5 and 6.6). No screen code.
//
// Two families (the owner's pick 14 A): the Collector's makings (made of stolen letters: beaten, they come apart into
// loose letters) and each area's fog-muddled locals (beaten, the fog leaves them and they run home). In places the
// Muffles built, a few locals are "nameless things" (decision 16: an object whose name the fog took; beaten, it falls
// still). Nobody is killed. 6 makings + 29 locals = 35 kinds (decision 15 A).
//
// Every foe has one plain hit and one signature attack, and every attack warns first with a shape on the ground (the
// raids' danger zones), then lands, and there is always a way out (the plan's rule, after Risk of Rain 2). The moves
// are foe-only and live in advfoemoves.js, never in data.js MOVES (tests/js/advfoes.test.mjs checks it).
//
// The foes' behaviours (section 10's new ones among them) are `traits`, written out for people; wireTraits() at the
// bottom turns each into the names advbattle.js looks up in advfoemoves.js (`role` ROLES, `choose` CHOOSE, `beaten`
// BEATEN, `tick` TICK, `hurt` HURT) and the numbers those read (wake, back, sleepPose, burrow, blinkR, pack, hitrun,
// splitInto, frontCut, frontDeg, ring, guard).
//   split    {into, n}   beaten, it splits into n smaller foes of `into` (the Wax seal: 2 small seals, then 4 drips)
//   sleep    {wake, r}   asleep (untouchable, unseen but for its sign: bubbles, a statue) until the creature comes within
//                        `wake` px or something hits it; `back`: it sleeps again once left alone that long (s)
//   turret              it never walks (a wall turret: the Crystal lurker, the Crossbow scarecrow)
//   wall                it is set down against a wall
//   front    {cut, deg} hits from the front (within `deg` of where it faces) take `cut` less (the Shield guard); with
//                        `curl`, only while it is curled for its signature (the Geode beetle)
//   echo                it repeats the creature's last move back at it (the Echo bat)
//   blink    {r, every} hit, it blinks `r` px away (no more often than `every` s; the Static sprite)
//   burrow   {s}        after its signature it hides underground `s` s and comes up elsewhere (the Lampshell)
//   pack     [lo, hi]   it comes in a group of lo-hi (Grate rats, Index mites)
//   flit                it flits about at random as it goes (the Rat Penat, once "Glow bat")
//   hitrun   {s}        after each bite it runs off for `s` s (Index mites)
//   last     move        beaten, it does this move once where it fell (the Cave grub's roof fall)
//   banner   {r, cut}   (the banner itself) foes in its ring take `cut` less damage
//   ring                its signature grows a healing ring (the Puffcap)
// `left`: what its leaving changes in the area (6.6 "When beaten"), done by the foe battle code; `ground`: the area
// hazard it plays with (advhazards.js, the areas team's).

/** The foe-only moves: re-exported, so old importers keep working. */
import { FIRE_ROW } from "./advboss-ifrit.js";
import { GEODE_ROW } from "./advboss-geode.js";
import { HALVES_FOES, HALVES_ROW } from "./advboss-nasnas.js";
import { HEAR_ROW } from "./advboss-mumbler.js";
import { JUNK_ROW } from "./advboss-static.js";
import { TALE_ROW } from "./advboss-collector.js";
import { STORM_ROW } from "./advboss-marid.js";
import { PAGE_ROW } from "./advboss-page.js";
import { TIDE_ROW } from "./advboss-tide.js";
import { SILAT_FOES, SILAT_ROW } from "./advboss-silat.js";
import { ELITE_IDS, ELITE_RULES, ELITES } from "./advfoemoves.js";
import { FOES2 } from "./advfoes2.js";
import { MINI_FOES } from "./advminiboss.js";
import { WITNESS_ROW } from "./advboss-moves.js";
export { FOE_MOVES, foeMove, isFoeMove, FOE_MOVE_IDS } from "./advfoemoves.js";

const R64 = { // a few Resurrect 64 colours for the stand-in shapes and the zones
  ink: "#45293f", violet: "#a884f3", grey: "#625565", pale: "#c7dcd0", bramble: "#4c3e24", olive: "#a2a947", moss: "#165a4c",
  mossHi: "#91db69", teal: "#0b5e65", tealHi: "#8ff8e2", red: "#b33831", gold: "#f9c22b", orange: "#fb6b1d", ash: "#3e3546",
  slate: "#4d65b4", sky: "#8fd3ff", yellow: "#fbff86", stone: "#7f708a", blue: "#323353", cyan: "#4ffaeb", pink: "#f04f78",
  plum: "#6b3e75", brown: "#6e4c30", rust: "#a24b6f", copper: "#cd683d", parchment: "#f9e6cf", wax: "#e83b3b",
};

/**
 * The foes. `size`: the drawn frame in px (32 small, 48 medium, 64 big); stats as a creature's (a wild creature has about
 * 90-105 health, 20 attack and defence); `speed` a share of a creature's walking speed; `reach` how close it comes
 * before it attacks; `keep` a distance it likes to hold (a ranged foe backs off); `moves` [plain hit, signature];
 * `every` seconds between its attacks; `letters` what it drops (before the fog scales it); `look` its stand-in's and
 * zones' colours; `role` how it moves (chase, kite, plant, leap); `tier` the first area tier it walks in (makings).
 * `part`: not one of the 35, only made by another (split halves, a planted banner); the director never picks it.
 */
const foe = (name, family, area, element, size, stats, opts) => ({ name, family, area, element, size, ...stats, role: "chase", reach: 50, keep: 0, every: 3,
  letters: family === "making" ? 12 : 8, traits: {}, left: null, ground: null, tier: 1, ...opts });

export const FOES = {
  // ---- the Collector's makings (every area) ----
  inkling: foe("Inkling", "making", null, "dusk", 32, { hp: 48, atk: 14, def: 12, spd: 22, speed: 0.95 },
    { reach: 46, moves: ["ink_nip", "blot_hop"], every: 2.2, look: { fill: R64.ink, hi: R64.violet }, left: "dry_puddles" }),
  page_wisp: foe("Page wisp", "making", null, "dusk", 32, { hp: 38, atk: 15, def: 10, spd: 20, speed: 0.8 },
    { fly: true, role: "kite", reach: 170, keep: 110, moves: ["paper_cuts", "paper_cuts"], every: 3, look: { fill: R64.grey, hi: R64.pale }, left: "blank_page" }),
  jar_keeper: foe("Jar-keeper", "making", null, "dusk", 48, { hp: 120, atk: 17, def: 20, spd: 12, speed: 0.5 },
    { reach: 220, keep: 90, moves: ["jar_bump", "jar_light"], every: 4, letters: 22, tier: 1, look: { fill: R64.slate, hi: R64.sky }, left: "glow_fades" }),
  hush_moth: foe("Hush moth", "making", null, "dusk", 32, { hp: 40, atk: 12, def: 10, spd: 20, speed: 0.8 },
    { fly: true, role: "kite", reach: 160, keep: 100, moves: ["dust_flick", "hush_dust"], every: 3.6, look: { fill: R64.stone, hi: R64.pale }, left: "signs_return" }),
  wax_seal: foe("Wax seal", "making", null, "ember", 48, { hp: 70, atk: 15, def: 14, spd: 16, speed: 0.65 },
    { reach: 120, moves: ["seal_bump", "stamp"], every: 3, letters: 8, look: { fill: R64.wax, hi: R64.gold }, traits: { split: { into: "wax_seal_small", n: 2 } }, left: "opens_seal" }),
  wax_seal_small: foe("Small wax seal", "making", null, "ember", 32, { hp: 32, atk: 12, def: 12, spd: 18, speed: 0.8 },
    { part: true, reach: 100, moves: ["seal_bump", "stamp"], every: 2.8, letters: 4, look: { fill: R64.wax, hi: R64.gold }, traits: { split: { into: "wax_drip", n: 2 } } }),
  wax_drip: foe("Wax drip", "making", null, "ember", 32, { hp: 14, atk: 9, def: 8, spd: 20, speed: 1 },
    { part: true, reach: 80, moves: ["drip_splat", "drip_splat"], every: 2.4, letters: 3, look: { fill: R64.wax, hi: R64.orange } }),
  quill_knight: foe("Quill knight", "making", null, "dusk", 64, { hp: 150, atk: 21, def: 22, spd: 16, speed: 0.7 },
    { reach: 160, moves: ["nib_jab", "inkline"], every: 3.2, letters: 26, tier: 3, look: { fill: R64.ash, hi: R64.violet }, left: "lines_fade" }),
  collector_jar: foe("Collector's jar", "making", null, "dusk", 32, { hp: 70, atk: 0, def: 10, spd: 0, speed: 0 },
    { part: true, role: "still", rooted: true, beaten: "jar", reach: 0, moves: [], every: 99, letters: 6, look: { fill: R64.slate, hi: R64.gold } }),

  // ---- Lantern bay shore ----
  lampshell: foe("Lampshell", "local", "shore", "tide", 32, { hp: 58, atk: 15, def: 18, spd: 14, speed: 0.6 },
    { role: "kite", reach: 180, keep: 110, moves: ["claw_pinch", "barnacle_lob"], every: 3.4, look: { fill: R64.copper, hi: R64.gold }, traits: { burrow: { s: 1.6 } }, left: "glass_glows" }),
  tide_jelly: foe("Tide jelly", "local", "shore", "tide", 32, { hp: 46, atk: 16, def: 10, spd: 16, speed: 0.55 },
    { fly: true, reach: 56, moves: ["jelly_sting", "tide_pulse"], every: 3.4, look: { fill: R64.pink, hi: R64.tealHi }, ground: "flood", left: "pool_lights" }),
  fog_gull: foe("Fog gull", "local", "shore", "spark", 32, { hp: 44, atk: 15, def: 11, spd: 24, speed: 1.1 },
    { fly: true, role: "kite", reach: 190, keep: 120, moves: ["gull_peck", "gull_dive"], every: 3.2, look: { fill: R64.pale, hi: R64.grey }, left: "buoy_lights" }),

  // ---- Willow falls ----
  thornhog: foe("Thornhog", "local", "willow", "grove", 32, { hp: 70, atk: 16, def: 16, spd: 18, speed: 0.75 },
    { reach: 170, moves: ["bramble_jab", "thorn_roll"], every: 3.2, look: { fill: R64.bramble, hi: R64.olive }, left: "brambles_wither" }),
  puffcap: foe("Puffcap", "local", "willow", "grove", 32, { hp: 60, atk: 13, def: 14, spd: 14, speed: 0.55 },
    { role: "plant", reach: 120, keep: 70, moves: ["spore_puff", "moss_ring"], every: 3.4, look: { fill: R64.moss, hi: R64.mossHi }, traits: { ring: true }, left: "ring_heals_you" }),
  lily_leaper: foe("Lily leaper", "local", "willow", "tide", 32, { hp: 56, atk: 16, def: 13, spd: 22, speed: 0.85 },
    { role: "leap", reach: 150, keep: 50, moves: ["tongue_flick", "lily_leap"], every: 2.8, look: { fill: R64.teal, hi: R64.tealHi }, left: "pads_stay" }),

  // ---- Ember springs ----
  cinder_newt: foe("Cinder newt", "local", "ember", "ember", 32, { hp: 54, atk: 17, def: 12, spd: 18, speed: 0.75 },
    { role: "kite", reach: 180, keep: 110, moves: ["tail_whip", "cinder_spit"], every: 3, look: { fill: R64.red, hi: R64.orange }, left: "lava_cools" }),
  ember_tick: foe("Ember tick", "local", "ember", "ember", 32, { hp: 34, atk: 16, def: 9, spd: 24, speed: 1.05 },
    { role: "leap", reach: 130, moves: ["tick_nip", "tick_pop"], every: 2.6, letters: 6, look: { fill: R64.ash, hi: R64.orange }, left: "coals_cool" }),
  vent_toad: foe("Vent toad", "local", "ember", "ember", 48, { hp: 96, atk: 18, def: 18, spd: 12, speed: 0.45 },
    { role: "kite", reach: 200, keep: 120, moves: ["lava_lob", "vent_burst"], every: 3.6, letters: 12, look: { fill: R64.brown, hi: R64.gold }, ground: "vents", left: "vent_quiet" }),

  // ---- Stormwatch tarn ----
  static_sprite: foe("Static sprite", "local", "storm", "spark", 32, { hp: 40, atk: 16, def: 10, spd: 24, speed: 0.9 },
    { fly: true, role: "kite", reach: 200, keep: 130, moves: ["static_zap", "spark_ball"], every: 3.4, look: { fill: R64.yellow, hi: R64.sky }, traits: { blink: { r: 110, every: 3 } }, ground: "rods", left: "rod_draws" }),
  storm_ram: foe("Storm ram", "local", "storm", "spark", 48, { hp: 100, atk: 18, def: 18, spd: 18, speed: 0.7 },
    { reach: 120, moves: ["headbutt", "thunder_ring"], every: 3.4, letters: 12, look: { fill: R64.pale, hi: R64.yellow }, left: "heather_stands" }),
  tower_rook: foe("Tower rook", "local", "storm", "spark", 32, { hp: 46, atk: 15, def: 11, spd: 22, speed: 0.9 },
    { fly: true, role: "kite", reach: 220, keep: 140, moves: ["rook_peck", "bell_strike"], every: 4, look: { fill: R64.ash, hi: R64.yellow }, ground: "lightning", left: "storm_calms" }),

  // ---- Crystal grotto ----
  geode_beetle: foe("Geode beetle", "local", "grotto", "stone", 48, { hp: 92, atk: 17, def: 24, spd: 16, speed: 0.6 },
    { reach: 170, moves: ["mandible", "geode_roll"], every: 3.4, letters: 12, look: { fill: R64.blue, hi: R64.pink }, traits: { front: { cut: 0.85, deg: 70, curl: true } }, left: "shell_letters" }),
  glow_bat: foe("Rat Penat", "local", "grotto", "dusk", 32, { hp: 36, atk: 14, def: 9, spd: 26, speed: 1.1 },
    { fly: true, reach: 90, moves: ["bat_bite", "shriek"], every: 2.4, letters: 6, look: { fill: R64.plum, hi: R64.cyan }, traits: { flit: true }, ground: "dark", left: "lantern_hangs" }),
  crystal_lurker: foe("Crystal lurker", "local", "grotto", "stone", 48, { hp: 80, atk: 17, def: 22, spd: 10, speed: 0 },
    { role: "plant", reach: 240, moves: ["crystal_spike", "crystal_shard"], every: 3.4, letters: 10, look: { fill: R64.cyan, hi: R64.pale }, traits: { turret: true, wall: true }, left: "cluster_still" }),

  // ---- Mistmere ----
  lure_wisp: foe("Lure wisp", "local", "mistmere", "dusk", 32, { hp: 42, atk: 16, def: 10, spd: 24, speed: 0.95 },
    { fly: true, reach: 150, moves: ["wisp_touch", "double_slash"], every: 3, look: { fill: R64.sky, hi: R64.pale }, ground: "fog", left: "secret_shows" }),
  bog_maw: foe("Bog maw", "local", "mistmere", "tide", 64, { hp: 130, atk: 19, def: 20, spd: 10, speed: 0 },
    { role: "plant", reach: 230, moves: ["maw_chomp", "maw_spit"], every: 3.4, letters: 16, look: { fill: R64.blue, hi: R64.tealHi }, traits: { turret: true, sleep: { wake: 110, r: 26, back: 6, sign: "bubbles" } }, left: "bubbles_stop" }),
  moon_moth: foe("Moon moth", "local", "mistmere", "dusk", 48, { hp: 84, atk: 18, def: 14, spd: 14, speed: 0.45 },
    { fly: true, role: "kite", reach: 170, keep: 90, moves: ["wing_buffet", "twin_orbs"], every: 4.2, letters: 12, look: { fill: R64.pale, hi: R64.violet }, ground: "fog", left: "fog_thins" }),

  // ---- the Sunken dungeon ----
  empty_helm: foe("Empty helm", "local", "dungeon", "stone", 48, { hp: 110, atk: 19, def: 22, spd: 14, speed: 0.55 },
    { nameless: true, reach: 70, moves: ["helm_bash", "chain_sweep"], every: 3.4, letters: 14, look: { fill: R64.stone, hi: R64.violet }, left: "round_quiet" }),
  grate_rats: foe("Grate rats", "local", "dungeon", "dusk", 32, { hp: 26, atk: 13, def: 8, spd: 26, speed: 1.15 },
    { reach: 80, moves: ["rat_nip", "rat_lunge"], every: 1.8, letters: 4, look: { fill: R64.grey, hi: R64.pink }, traits: { pack: [2, 3] }, ground: "gates", left: "gate_holds" }),
  gargoyle: foe("Gargoyle", "local", "dungeon", "stone", 48, { hp: 100, atk: 19, def: 24, spd: 16, speed: 0.6 },
    { nameless: true, role: "leap", reach: 170, moves: ["stone_claw", "gargoyle_slam"], every: 3.6, letters: 14, look: { fill: R64.stone, hi: R64.pale }, traits: { sleep: { wake: 130, back: 0, sign: "statue" } }, left: "water_drains" }),

  // ---- the Old fort ----
  banner_bearer: foe("Banner bearer", "local", "fort", "spark", 32, { hp: 50, atk: 14, def: 12, spd: 22, speed: 0.9 },
    { role: "kite", reach: 150, keep: 110, moves: ["magpie_peck", "plant_banner"], every: 4.5, letters: 10, look: { fill: R64.ash, hi: R64.pale }, left: "hoard_scatters" }),
  banner: foe("The Collector's banner", "making", null, "dusk", 32, { hp: 40, atk: 0, def: 12, spd: 0, speed: 0 },
    { part: true, role: "plant", reach: 0, moves: [], every: 99, letters: 6, look: { fill: R64.plum, hi: R64.violet }, traits: { turret: true, banner: { r: 70, cut: 0.4 } } }),
  crossbow_scarecrow: foe("Crossbow scarecrow", "local", "fort", "grove", 48, { hp: 70, atk: 18, def: 14, spd: 10, speed: 0 },
    { nameless: true, role: "plant", reach: 260, moves: ["straw_swat", "bolt"], every: 3, letters: 10, look: { fill: R64.olive, hi: R64.brown }, traits: { turret: true }, ground: "slits", left: "slit_quiet" }),
  shield_guard: foe("Shield guard", "local", "fort", "stone", 48, { hp: 110, atk: 17, def: 22, spd: 12, speed: 0.5 },
    { reach: 64, moves: ["tortoise_bite", "shield_bash"], every: 3, letters: 12, look: { fill: R64.moss, hi: R64.stone }, traits: { front: { cut: 0.8, deg: 75 } }, left: "pushable" }),

  // ---- the Echo mines ----
  echo_bat: foe("Echo bat", "local", "mines", "dusk", 32, { hp: 44, atk: 15, def: 11, spd: 22, speed: 0.8 },
    { fly: true, role: "kite", reach: 200, keep: 120, moves: ["wing_clip", "echo"], every: 2.6, look: { fill: R64.plum, hi: R64.pale }, traits: { echo: true }, left: "chalk_glows" }),
  cave_grub: foe("Cave grub", "local", "mines", "stone", 48, { hp: 104, atk: 17, def: 18, spd: 10, speed: 0.45 },
    { reach: 160, moves: ["grub_bump", "rock_bombs", "roof_fall"], every: 3.6, letters: 14, look: { fill: R64.parchment, hi: R64.brown }, traits: { last: "roof_fall" }, ground: "roof", left: "roof_settles" }),
  ore_slinger: foe("Ore slinger", "local", "mines", "stone", 48, { hp: 80, atk: 17, def: 16, spd: 14, speed: 0.55 },
    { role: "kite", reach: 210, keep: 130, moves: ["shovel_swipe", "ore_drop"], every: 3.2, letters: 12, look: { fill: R64.brown, hi: R64.copper }, left: "heap_yours" }),

  // ---- the Archive ----
  index_mites: foe("Index mites", "local", "archive", "dusk", 32, { hp: 20, atk: 12, def: 8, spd: 28, speed: 1.2 },
    { reach: 40, moves: ["mite_nibble", "mite_nibble"], every: 1.6, letters: 4, look: { fill: R64.parchment, hi: R64.ink }, traits: { pack: [3, 4], hitrun: { s: 1.2 } }, left: "letters_left" }),
  shelf_golem: foe("Shelf golem", "local", "archive", "stone", 64, { hp: 160, atk: 20, def: 24, spd: 12, speed: 0.45 },
    { reach: 220, moves: ["shelf_slam", "ink_wave"], every: 4.4, letters: 22, look: { fill: R64.brown, hi: R64.violet }, left: "shelf_sits" }),

  ...MINI_FOES, // (prototype adv_minibosses, advminiboss.js: `fresh` too, one to an area, put in by placeMini)
  ...HALVES_FOES, // (prototype adv_boss_ideas: the Nasnas's fog half, only ever put there by the other)
  ...SILAT_FOES, // (prototype adv_boss_ideas: the bush in your shape, only ever put there by the Si'lat)
  ...FOES2, // (prototype adv_foes_new, advfoes2.js: each `fresh`, in no area's pool below; advbattle.js asks nativesOf)
};
export const FOE_IDS = Object.keys(FOES);
/** The 35 kinds the plan lists (not the split halves nor the banner, nor the second set: `fresh`). */
export const COMMON_FOES = FOE_IDS.filter((k) => !FOES[k].part && !FOES[k].fresh);
export const MAKINGS = COMMON_FOES.filter((k) => FOES[k].family === "making");

// ---------- the areas ----------
/** Each area's tier (the plan, section 4): makings with a later `tier` only walk from that tier on. */
export const AREA_TIER = { shore: 1, willow: 1, ember: 2, storm: 2, grotto: 3, mistmere: 3, dungeon: 4, fort: 4, mines: 4, archive: 5, wells: 1, pass: 1 };
/** A starting area made from the places already there (prototype adv_starts, advstarts.js) has no foes of its own
 * yet: it borrows three of the first areas' locals, a mix of its own. Its row here and in AREA_TIER (tier 1) is all it
 * needs; an area taken out again loses both. */
export const BORROWED = { wells: ["lampshell", "thornhog", "fog_gull"], pass: ["thornhog", "tide_jelly", "lampshell"] };
const locals = (area) => BORROWED[area] || COMMON_FOES.filter((k) => FOES[k].area === area);
const makingsAt = (area) => MAKINGS.filter((k) => FOES[k].tier <= (AREA_TIER[area] || 1));
/** Each area's own foe pool: its 3 locals (the Archive's 2) and the makings for its tier. Willow falls keeps phase 1's two
 * makings until the run reaches past it (its satchels and sims are tuned to them). */
export const AREA_FOES = Object.fromEntries(Object.keys(AREA_TIER).map((area) => [area, {
  locals: locals(area), makings: area === "willow" ? ["inkling", "page_wisp"] : makingsAt(area),
}]));
/** The share of makings in the foe director's picks at fog `fog` (1 at the start): a quarter, rising to about half. In
 * the Archive the makings are at home: always half or more. */
export const makingShare = (fog, area = null) => Math.min(area === "archive" ? 0.75 : 0.55, (area === "archive" ? 0.5 : 0.25) + 0.12 * Math.max(0, fog - 1));
/** What a foe costs the foe director (RoR2's credit costs): bigger and tougher costs more; a pack costs for each. */
const priceOf = (hp) => 6 + hp / 6;
export const foeCost = (id, elite = false) => {
  const f = FOES[id];
  if (!f) return 99;
  const pack = f.traits.pack ? (f.traits.pack[0] + f.traits.pack[1]) / 2 : 1;
  return Math.round(priceOf(f.hp) * pack * (elite ? ELITE_RULES.cost : 1));
};

// ---------- elites: "Fog-crowned" (the plan, 6.3; their crowns are advfoemoves.js ELITES) ----------
/** Elites appear once the fog reaches "Fog" (the third label, fog 1.66), cost x6 (RoR2), and wear a crown aura of one
 * element: ember leaves fire, tide slows, spark chains, grove heals its friends, stone reflects, dusk fades between hits.
 * They are tougher, hit harder, drop more letters, and sometimes an item. */
export const ELITE = ELITE_RULES;
export { ELITES, ELITE_IDS };
/** Whether the next foe is crowned, and with what: null below "Fog", else a crown at ELITE.chance. Parts never are. */
export function rollElite(rand, fog, kind) {
  if (fog < ELITE.from || !FOES[kind] || FOES[kind].part) return null;
  if (rand() >= ELITE.chance) return null;
  return ELITE_IDS[Math.floor(rand() * ELITE_IDS.length)];
}

// ---------- the guardians (the Waystones' bosses, the plan section 4) ----------
/** The guardian at each area's Waystone, in today's shape (advbattle.js chooseMove: the first three moves, and the fourth
 * as well below half health). `boss` is its art (game-art/boss/<id>: the raids' art, or the new Tide leviathan, Geode
 * warden and Word Collector), its moves raid boss moves (raid.js BOSS_MOVES) or its own foe-only ones (advfoemoves.js).
 * `phases` [{at, moves, open?, say?}]: from the health share `at` down it uses these moves; `open` a move it makes once
 * as the phase begins, `say` a line it says then (advfoemoves.js CHOOSE.guardian).
 * Health (the owner, 2026-12-13: "the boss's health was barely moving at all ... impossible for one player"): about 12
 * hits to beat each one, alone, in 1-1.5 minutes for a player who answers 80% right taking 2.5 s a card (the battle runs
 * on while a card is open); the Word Collector about 1.5 minutes with his jars. Its health grows with the Haze half as
 * fast as other foes' (advbattle.js GUARD_HP_FOG), and foes' moss rings never heal it.
 * (tools/game_sim/adventure-foes-sim.mjs guardians --right 0.8 --think 2.5: "hits to beat", "time (s)".) */
const guard = (boss, name, element, hp, atk, def, three, rage, opts = {}) => ({ boss, name, element, hp, atk, def, spd: 16, speed: 0.6, size: 96, reach: 140,
  moves: [...three, rage], every: 2.6, letters: 60,
  choose: "guardian", phases: [{ at: 1, moves: three }, { at: 0.5, moves: [...three, rage], open: rage }], ...opts });
export const GUARDIANS = {
  shore: guard("tide_leviathan", "The Tide leviathan", "tide", 650, 18, 17, ["tidal_slam", "undertow", "spray_volley"], "whirlpool", { art: "new" }),
  willow: guard("silat", "The Si'lat", "grove", 590, 19, 18, ["thorn_lash", "bramble_snare", "borrowed_voice"], "thicket_ring"),
  ember: guard("ifrit", "The Ifrit", "ember", 560, 23, 19, ["smoke_breath", "ember_spit", "ash_fall"], "flare"),
  storm: guard("marid", "The Marid", "spark", 490, 22, 21, ["crackle", "spilled_words", "stopper_slam"], "bottled_storm", { speed: 0.5 }),
  grotto: guard("geode_warden", "The Geode warden", "stone", 460, 25, 24, ["crystal_rain", "geode_slam", "shard_spray"], "crystal_ring", { art: "new", speed: 0.45 }),
  mistmere: guard("nasnas", "The Nasnas", "dusk", 520, 26, 20, ["hop_crash", "half_shadow", "wisp_chase"], "split_fog"),
  dungeon: guard("mumbler", "The Mumbler", "dusk", 415, 24, 22, ["mumble_wave", "dripping_words", "chain_of_words"], "drown_out"),
  fort: guard("static", "Static", "spark", 505, 30, 21, ["static_burst", "feedback_line", "alarm_cone"], "white_noise"),
  mines: guard("blank_page", "Blank Page", "dusk", 430, 24, 22, ["erase", "margin_lines", "page_fold"], "blank_out"),
  // The Word Collector (decision 8; the plan, section 8): three acts, each begun by setting out his jars. While any jar
  // stands he takes only COLLECTOR.guarded of each hit, so the player breaks the jars first. In act 2 he calls his
  // makings too; in act 3 he adds The Collection. At no health he doesn't fall: he flees, and the run is won.
  archive: guard("word_collector", "The Word Collector", "dusk", 250, 4, 22, ["jar_toss", "quill_storm", "ink_tide"], "the_collection", {
    size: 128, reach: 170, every: 5, letters: 120, art: "new", collector: true, hurt: "collector", guarded: 0.5,
    flee: "Words always find their way home... but I collect faster.",
    phases: [
      { at: 1, moves: ["jar_toss", "quill_storm", "ink_tide"], open: "set_jars", say: "Every word that's lost comes to me in the end." },
      { at: 0.66, moves: ["jar_toss", "quill_storm", "ink_tide", "call_makings"], open: "set_jars", say: "You'd scatter them again? Then I'll gather faster." },
      { at: 0.33, moves: ["quill_storm", "ink_tide", "call_makings", "the_collection"], open: "set_jars", say: "Stay, then. Be one more word on my shelves." },
    ],
  }),
  // (prototype adv_boss_ideas: guardians with one idea each, in place of their area's while it is on, IDEA_ROWS; no area
  // is called by these names)
  silat_you: SILAT_ROW, tide_sand: TIDE_ROW, page_ink: PAGE_ROW, fire_out: FIRE_ROW, storm_rods: STORM_ROW, geode_lights: GEODE_ROW, nasnas_halves: HALVES_ROW, mumbler_hears: HEAR_ROW, static_junk: JUNK_ROW, collector_tale: TALE_ROW,
  witness: WITNESS_ROW, // (El Testigo; prototype adv_bosses_new, advboss-moves.js BOSS_OF: the red canyon's; off, no area has it)
};
/** Prototype adv_boss_ideas: the row that takes a guardian's place while it is on, by the area's own row. */
export const IDEA_ROWS = { willow: "silat_you", shore: "tide_sand", mines: "page_ink", ember: "fire_out", storm: "storm_rods", grotto: "geode_lights", mistmere: "nasnas_halves", dungeon: "mumbler_hears", fort: "static_junk", archive: "collector_tale" };
/** The Word Collector's numbers: while a jar stands he takes only `guarded` of each hit (advfoemoves.js HURT.collector);
 * at the last blow he flees, saying `flee`, and the run is won. */
export const COLLECTOR = { guarded: GUARDIANS.archive.guarded, jar: { r: 90 }, makings: 6, flee: GUARDIANS.archive.flee };
export const isGuardianArt = (id) => Object.values(GUARDIANS).some((g) => g.boss === id);

// ---------- the traits, turned into the names advbattle.js reads (advfoemoves.js ROLES, CHOOSE, BEATEN) ----------
function wireTraits() {
  for (const [id, f] of Object.entries(FOES)) {
    const t = f.traits || {};
    if (t.turret) { f.role = "turret"; f.rooted = true; }
    if (t.sleep) { f.tick = "sleeper"; f.hurt = "sleeper"; f.wake = t.sleep.wake; f.back = t.sleep.back || 0; f.sleepPose = t.sleep.sign === "statue" ? "statue" : "sleeping"; }
    if (t.burrow) { f.tick = "burrower"; f.burrow = t.burrow.s; }
    if (t.blink) { f.role = "blink"; f.blinkR = t.blink.r; f.blinkEvery = t.blink.every; }
    if (t.flit) f.role = "flit";
    if (t.pack) { f.role = "pack"; f.pack = t.pack; }
    if (t.hitrun) f.hitrun = t.hitrun.s;
    if (t.split) { f.beaten = "split"; f.splitInto = t.split.into; }
    if (t.banner) { f.role = "banner"; f.tick = "banner"; f.beaten = "banner"; f.rooted = true; f.ring = t.banner.r; f.guard = 1 / (1 - t.banner.cut); }
    if (t.front) { f.frontCut = t.front.cut; f.frontDeg = t.front.deg; }
  }
}
wireTraits();

// ---------- far attackers and close-up attackers (prototype "adv_foe_roles") ----------
// The owner, 2026-12-23: "most enemies have sort of the same attack distance ... some enemies that attack you from like a
// longer distance, and they tend to have low health ... other enemies that come closer ... they can only attack while
// they're close by and in a small area ... and they tend to have slightly more health. So maybe like 3 attacks for the
// ones that are closer, and like 1 attack for the ones that are farther away, generally speaking, at like the beginning
// of a run."
//
// As the game is without the bands, by the rules everyone plays (tools/game_sim/adventure-roles-sim.mjs taps, at the
// start of a run, 400 cards saved): the first areas' kinds take 1 to 3 taps whichever way they fight (a far Lampshell
// 2-3, a close-up Tide jelly 1-2), and 24 of the 35 kinds begin their attacks from 110-150 px away, hog and wisp alike
// (a chasing foe stops at 85% of its `reach`, and most reaches are 120-220). With the bands on, each kind has one:
//   far    it keeps `keep` px off and shoots from `reach` (160 px at most for one that walks: on an upright phone the
//          picture is 360 px wide, so it is on the screen when it aims). About 1 attack to fall; a big one about 2.
//   close  it walks (leaps, rolls) right up, `reach` 40-90 px, and strikes a small area by itself. About 3 attacks to
//          fall; a big one about 4; one of a pack, 1 each.
// `hits` is the band's measure, in the player's ordinary attacks at the start of a run: its health is worked out from
// it and its defence (hpFor), so the fog's scaling and the items keep the shape later in a run. `zones` shortens a
// move's shape for a close-up foe (a Thornhog's roll is a short charge). A foe's attacks, their strength, their
// warnings and the way out of each are unchanged. The engine keeps far attackers from piling up: FAR.atOnce of them
// aim at a time, FAR.gap s apart (advbattle.js farHeld). Parts (a split seal's halves, a planted banner, the
// Collector's jars) are unchanged.
//
// ROLE_HIT is one ordinary attack, as health x defence, BY THE RULES EVERYONE PLAYS (tools/game_sim/real-rules.mjs):
// a normal tap (not a held one) of a line move (Tackle, or the creature's own element's first move: power 39 with the
// rebalanced moves), by an ordinary creature (attack 20) of a player with 400 cards saved (creatures are x1 with no
// cards, x1.4 with 400, x2 with 3000: livebattle.js cardScale; 400 is the player every Adventure number is tuned for,
// and the middle of that range), in a card fight (foes' health x0.85, advbattle.js CARD_TUNE):
//     39 x 0.6 x 0.6 (livebattle.js DAMAGE, V2_DAMAGE) x 20 x 1.396 / 0.85 = 461
// It was 1250 at first: measured by sims that started an area with the old moves and the multiple-choice fights,
// which nobody had any more, so that "3 attacks" took 8 to 12 taps in the app. tests/js/advfoeroles.test.mjs now works
// this number out from the engine's own and counts the taps by the real rules: change a move's strength, V2_DAMAGE or
// the card fights' numbers and it says to tune this again (adventure-roles-sim.mjs taps --real).
// With `hits` - 0.45 attacks of health, a neutral tap fells a far attacker in 1 for every player (a new one with a
// resisted move: sometimes 2), and a close-up one in 3 with 400 cards: 4 for a player with no cards yet (3 with a
// strong move), 2 with 3000 or more.
export const ROLE_HIT = 460;
export const FAR = { reach: 160, keep: 110, atOnce: 2, gap: 0.6 };
export const hpFor = (hits, def) => Math.round(((hits - 0.45) * ROLE_HIT) / def);
const far = (hits = 1, o = {}) => ({ band: "far", hits, reach: FAR.reach, keep: FAR.keep, ...o });
const close = (hits = 3, o = {}) => ({ band: "close", hits, reach: 56, keep: 0, ...o });
/** A band changes a kind's health, so what the director pays for it and the letters it leaves follow, by the director's
 * own rule (foeCost: 6 + health / 6): a far attacker with a third of its old health costs about half, so about twice as
 * many come, each leaving about half the letters; a close-up one with more health comes less often and leaves more.
 * Letters a minute and the health the team loses then stay near the game without the bands, in the first areas for a
 * new player, the sims' 400-card one and one with 3000 alike (adventure-roles-sim.mjs areas --real --cards N), and
 * letters a minute in every later area; there the foes fall a little sooner than before (a big one took 5 to 7 taps),
 * so the team loses about a quarter less health a minute between Waystones.
 * The first tuning had four other numbers here, settled by the old rules: close-up blows half as hard, 60% more
 * letters, a dearer close-up foe (30% for each attack past the first) and 6 foes awake instead of 8. By the real rules
 * they made the first areas easier and richer than before (half the health lost, a fifth more letters), so the blows
 * are as they were, 8 are awake as ever (CROWD), and the price and the letters follow the health instead. */
export const priceK = (baseHp, hp) => priceOf(hp) / priceOf(baseHp);
/** The most foes awake at once with the bands on: the same 8 as without (advbattle.js MAX_FOES). */
export const CROWD = { awake: 8 };
export const ROLE_TUNE = {
  // the Collector's makings
  inkling: close(3, { reach: 46 }),
  page_wisp: far(1),
  jar_keeper: far(2, { reach: 180, keep: 100 }),
  hush_moth: far(1),
  wax_seal: close(1, { reach: 60 }), // (its toughness is its splitting: 2 small seals, then 4 drips)
  quill_knight: close(4, { reach: 70 }),
  // Lantern bay shore
  lampshell: far(1),
  tide_jelly: close(3),
  fog_gull: far(1),
  // Willow falls
  thornhog: close(3, { reach: 60, zones: { thorn_roll: { len: 96 } } }),
  puffcap: far(1, { reach: 150, keep: 100 }),
  lily_leaper: close(3, { reach: 90 }),
  // Ember springs
  cinder_newt: far(1),
  ember_tick: close(2, { reach: 80 }), // (its pop costs it half its own health)
  vent_toad: far(2, { reach: 180, keep: 120 }),
  // Stormwatch tarn
  static_sprite: far(1, { keep: 120 }),
  storm_ram: close(4, { reach: 64, zones: { thunder_ring: { r1: 120 } } }),
  tower_rook: far(1, { reach: 170, keep: 120 }),
  // Crystal grotto
  geode_beetle: close(4, { reach: 64, zones: { geode_roll: { len: 96 } } }),
  glow_bat: close(2, { reach: 70, zones: { shriek: { r: 70 } } }),
  crystal_lurker: far(2, { reach: 190, keep: 0 }),
  // Mistmere
  lure_wisp: close(3, { reach: 70 }),
  bog_maw: far(2, { reach: 190, keep: 0 }),
  moon_moth: far(2, { reach: 160, keep: 100 }),
  // the Sunken dungeon
  empty_helm: close(4, { reach: 70 }),
  grate_rats: close(1, { reach: 50 }),
  gargoyle: close(4, { reach: 90 }),
  // the Old fort
  banner_bearer: far(1, { reach: 150, keep: 110 }),
  crossbow_scarecrow: far(2, { reach: 190, keep: 0 }),
  shield_guard: close(4, { reach: 64, hp: 110 }), // (its shield is its toughness: its numbers stay)
  // the Echo mines
  echo_bat: far(1),
  cave_grub: close(4, { reach: 70 }),
  ore_slinger: far(2, { reach: 170, keep: 120 }),
  // the Archive
  index_mites: close(1, { reach: 40 }),
  shelf_golem: far(3, { reach: 170, keep: 100 }),
};
const ROLE_ROWS = new Map();
/** A foe kind's row with the bands on: its FOES row with its band's reach, keep and health (a far attacker's health is
 * never raised), and its price to the director (`costK`) and its letters following that health (priceK). A kind whose
 * health is set by hand (the Shield guard) keeps its price and letters. A part, or a kind with no band: its FOES row. */
export function roleRow(kind) {
  if (ROLE_ROWS.has(kind)) return ROLE_ROWS.get(kind);
  const base = FOES[kind], t = ROLE_TUNE[kind];
  let row = base || null;
  if (base && t) {
    const want = hpFor(t.hits, base.def);
    const hp = t.hp != null ? t.hp : t.hits <= 1 || t.band === "far" ? Math.min(base.hp, want) : want; // (a far attacker, and any foe that takes one attack: never more health than without the bands)
    const k = t.hp != null ? 1 : priceK(base.hp, hp);
    row = { ...base, ...t, hp, letters: Math.max(1, Math.round(base.letters * k)), costK: k };
  }
  ROLE_ROWS.set(kind, row);
  return row;
}
