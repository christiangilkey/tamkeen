// Adventure: a boss reached through a real way in, fought in a place of his own, and left by a road (prototype
// "adv_boss_places"; the owner: "I feel like the teleporter is a little bit of a cop-out"). No screen code: the drawing is
// bossplace-draw.js, the words and presses bossplace-ui.js. Off, or for a guardian without a row in PLACES, every area is
// played exactly as before.
//
// In plain words. Where the Waystone would stand is the boss's own way in (`way`), opened by the same real cards behind
// the same shield. Once they are answered and the cards have closed, the way in takes the player to the boss (`enter`,
// about 3 seconds, the world standing still). They fight in the boss's own room (`arena`). Beaten, he leaves a way out
// (`out`), and that comes out on a short road (`road`): a place to rest, a place kept for a small shop, and a fork where
// the roads on stand as signposts. The roads, their rules and what they pay are the engine's own (advbattle.js roadsRise,
// takeRoad, openSeal); this file only says where they stand.
//
// NOBODY IS TAKEN IN WITHOUT STEPPING IN (the owner, 2026-12-29: "you fall into it even if you're not standing over it, which
// shouldn't be the case"). Seven ways in open with a short scene and then stand open (state "open", STEPS): the player has the
// creature back, and goes in by walking into the opening, or with the button beside it. A walk tapped to somewhere else goes
// round it. Two bosses come for the player instead, seen by all: the Marid's hand (GRAB) and the Nasnas's fog (CATCH).
//
// ONE SHEET, as advfloors.js: the room and the road are two more bands under the area's own map, a wide band of wall
// between, so nothing above can see, chase or hit anything below, and the camera and the small map follow by themselves.
// They are laid when everything else of the area has its spot, with random numbers of their own: the area above is the
// same one, tile for tile.
//
// NOTHING EARNED IS LOST by going in: what foes dropped and is still lying about comes along, a chest with cards already
// answered in it (or opened and not yet chosen from) waits at the road's rest spot, and the shuttered stall stands on the
// road. What was never earned stays behind: closed chests, loose letters the map itself lays out.
//
// A NEW BOSS: one row in PLACES, and a room in ROOMS if none there suits. Its way in and out are drawn by name in
// bossplace-draw.js (WAY, ENTER, OUT).
//
//   begin(a, boss, api)      the bands laid, the way in made; a.place set (or left unset: no row for this boss)
//   arm(a) -> events         the last card answered     tick(a, h, events, api) -> true while the world stands still
//   won(a, doors, sealed, f, events, api) -> bool       the boss beaten: the way out opens
//   openNow(a), stepIn(a)    the way in stands open and waits for the player (STEPS); the player goes in
//   nearOf(a, thing), use(a, id, api) -> events         the way out, the fire
//   holding(a), skip(a), calm(a), view(a), hpOf(a, i)
//
// THE ENTRANCES (`enter`), three sorts, all inside ENTER's times: taken somewhere else in the dark ("fall", "lamp"); the
// same place turned strange round the player ("fog": the room is a copy of the ground one stood on); and the map itself
// changing ("ebb": the room lies in the area's own sea, past the map's old edge, under water until the tide draws back; one
// runs down to it in plain sight, and the sea closes behind). "crater", "stair" and "gate" are walked in plain sight too
// (`line`), then the dark, then the room.
import { FARAWAY, walks } from "./bossplace-far.js";
import * as WR from "./wagonride.js";
import { registerGround, registerProps, AREA_PROPS, GROUND } from "./advareas.js";
import { inKeep } from "./advstairs.js";
import { BAND, WALL } from "./advfloors.js";
import { reachable } from "./advsealed.js";
import { WATERY } from "./battlemap.js";
import * as WAYS from "./bossplace-ways.js"; // (what of each opening is seen and can be tapped; the Lost Steps' arch)
import * as GR from "./bossplace-grand.js"; // (prototype grand_ways)
import { sizeAt } from "./way-depth.js";
import * as ICE from "./bossplace-stair.js"; // (prototype ice_stairs)
import { EXITS, exitOn } from "./bossplace-exits.js"; // (which way out rises where: ice_stairs, lava_stairs)
import { COOL, coolsAt, hotTiles } from "./bossplace-cool.js"; // (prototype lava_stairs)
import * as SEA from "./bossplace-tide.js"; // (prototype tide_walk)
import * as CW from "./advcrew.js";
import { KIND } from "./advcanyon.js";
import * as BR from "./bossplace-breach.js";

const T = 16;
/** The entrance, in seconds: when each part begins. `drop`: the creature is in the boss's room from here on. */
export const ENTER = { crack: 0, fall: 1.1, drop: 1.6, land: 2.0, end: 3.0 };
/** When the entrance is over. Before a back wall that is the way out it takes a little longer: once the dark has lifted, the picture
 * goes up to the wall, shut, and comes back (bossplace-stair.js hallEye). */
const enterEnd = (a, p) => ENTER.end + (p.arena.hall && !a.stillPicture ? ICE.HALL_LOOK : 0);
/** Going down the Mumbler's stair: when the names are heard again, each time louder (s). */
export const MURMURS = [0.3, 0.75, 1.15];
/** Climbing out: the picture goes dark, the creature is on the road at `mid`, and it comes back. */
export const CLIMB = { mid: 0.6, end: 1.15 };
/** The run down to a seabed: when it begins, and how much later than `drop` one is there (s). */
export const SLIDE = { from: 0.4, cut: 1.25, more: 0.3 };
/** The Tide leviathan shows itself: the water trembles, its shadow crosses, its head comes up beside you, and it goes under
 * again as the fight begins (s from the entrance's start; its own fight then hides it, as ever). */
export const RISE = { stirs: 1.95, crosses: 2.08, up: 2.42, dives: 3.5, gone: 4.05 };
/** The stone figure of Cíbola gets up, and walks away (s from its opening): when each begins and ends. */
export const LEAVES = { wake: 0.2, up: 1.5, off: 3.6 };
/** The ways in one steps into, by `enter`. s: how long the world stands still while it opens; go: where the entrance's own clock
 * goes on from as one steps in; free: tiles of the way in's foot ([dx, dy] from its own) that open with it. */
export const STEPS = {
  fall: { s: 1.1, go: 0.72 }, // (go: the hop to the hole's middle, then ENTER.fall)
  ebb: { s: 1.9, go: 0.35 },
  crater: { s: 0.5, go: 0.35 },
  stair: { s: 0.6, go: 0.25 },
  gate: { s: 0.7, go: 0.35, free: [[-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0]] },
  voice: { s: 0.7, go: 0.3, free: [[-1, 0], [0, 0], [1, 0]] },
  volcano: { s: 0.5, go: 0.35 },
  keep: { s: 0.9, go: 0.3, free: [[-1, 0], [0, 0], [1, 0]] },
  willow: { s: 0.9, go: 0.3, free: [[-1, 0], [0, 0], [1, 0]] }, // (prototype grand_ways: bossplace-grand.js)
  archway: { s: 0.9, go: 0.3, free: [[-1, 0], [0, 0], [1, 0]] },
  sunken: { s: 0.9, go: 0.3, free: [0, -1, -2, -3, -4].flatMap((dy) => [-1, 0, 1].map((dx) => [dx, dy])) },
  cart: { s: 0.6, go: 0.3, free: [[0, 0]] },
  follow: { s: LEAVES.off, go: 0.35, free: [[-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0]] },
  upsteps: { s: 1.2, go: 0.3, free: [[-1, 0], [0, 0]] },
  ride: { s: 0.7, go: 0.3, free: [[1, 0], [2, 0]] },
  icefall: { s: 1.1, go: 0.35, free: [[-1, 0], [0, 0], [1, 0]] },
  shelf: { s: 1.5, go: 0.35, free: [[-1, 0], [0, 0], [1, 0]] },
};
/** The hole in the geode's floor, from the way in's own spot: where the drawn opening is (floor_break.png, its last picture). */
export const HOLE = { x: -1, y: 32, r: 20 };
/** Someone stands where the floor is about to go: it only cracks, and holds this long for them to step off (s). */
export const GRACE = 1.6;
/** px round the open way in where nothing attacks: the area's ordinary foes slink off, its weather holds. */
export const CALM_R = 130;
/** What resting at the fire puts back: the share every run gets back between two areas anyway (adventure.js
 * HEAL_BETWEEN), given here where it can be seen and not a second time (hpOf). */
export const REST = 0.25;
/** Rows of the band round a room that belong to its picture, so that a tall window never sees past it. */
const PAD = 10;
/** px round the way in where the player is told, once, that there is no way back up. */
export const TELL_R = 130;

/**
 * Each boss with a place of his own, by the guardian's `boss` id (advfoes.js GUARDIANS).
 *   area    where he is
 *   way     { look: how it is drawn, solid: tiles of it nobody walks through, light: how far it shines in a dark level (px),
 *             clear: the area's own landmark taken away (it is the way in now), and its words (English, for t()) }
 *   enter   how one gets there: which entrance is drawn
 *   hail    when in the entrance his name is called out (s): as he is seen, not before (without it: at once)
 *   wakes   in his drawn pictures (prototype adv_boss_art, `place.art`) the entrance ends on his lamp, his heap or his halves in
 *             the marsh; he gets up as the fight starts, and his name is called out then
 *   arena   { room: ROOMS id, rows, name, see, veil }   see, veil: a dark level's dark in there before the fight has its own
 *             light: the look's light in there; air: false, none of the area's weather; calm: none of its dangers;
 *             closes: at these shares of his health the sea takes another ring of the floor (shallow water, never deep);
 *             still: how his own fight draws him before its first step; stir(show, k, foe, spots): the same as he wakes, k 0 to 1 }
 *   out     { look, say, button, dark: the colour the picture closes to }
 *   road    { room, rows, from: what one came out of, hour: the light out there }
 * way.at: "sea": the way in stands by the open sea instead of on the Waystone's spot; "lava": before a lake of lava with the
 * crater in it. `wide`: how much further than a
 * thing it can be used from (px). way.solid: how many tiles across its foot, or the tiles themselves ([dx, dy] from its own).
 */
export const PLACES = {
  geode_warden: {
    area: "grotto",
    way: {
      look: "geode", solid: [[-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0]], light: 104, clear: "geode_chamber",
      title: "Cracking the great geode", away: "The great geode is on the floor above.",
      wake: "Crack the great geode · {0} cards", wake1: "Crack the great geode · 1 card", shield: "The shield is up: answer {0} flashcards to crack the geode.", shield1: "The shield is up: answer a flashcard to crack the geode.", count: "The geode: {0} of {1} flashcards",
      line: "The geode {0}/{1}", open: "The geode is cracked.", find: "Find the great geode",
      tell: "The floor is thin here. Once you fall, there is no way back up.", tellChests: "The floor is thin here. Once you fall, there is no way back up: open your chests first.",
      ready: "Jump in when you're ready.", go: "Jump in",
      woke: "The floor is breaking!",
    },
    enter: "fall",
    arena: { room: "geode_heart", rows: 26, name: "The heart of the geode", see: 124, veil: 0.6,
      still: { geode: "stands", t: 0, lights: [], left: 9, r: 37 } }, // (how his own fight, advboss-geode.js, draws him before its first step)
    out: { look: "crystal_steps", say: "His shell has broken open a way up. Climb out.", button: "Climb out" },
    hall: { arena: { rows: 40, look: "geode_hall" }, out: { exit: "geode", stair: "His shell has broken open a way up. Climb out.", climb: "Climb out", dark: "#c7dcd0" }, road: { room: "cleft_road", from: "hill" } }, // (prototype geode_hall: the same floor, fourteen rows more over it for the wall that opens)
    road: { room: "hill_road", rows: 24, from: "hole", name: "The hill road", hour: 17.5, say: "Fresh air. Two ways on.", sayOne: "Fresh air. The road goes on." },
  },
  // Somewhere new: inside the lamp. A round brass floor in smoke, four pillars that stop a bolt, and the spout, stopped up
  // with smoke till he is beaten: the way out.
  marid: {
    area: "storm",
    way: {
      look: "lamp", solid: [[-1, 0], [0, 0], [1, 0]], light: 0,
      title: "Lighting the great lamp", away: "The great lamp is on the floor above.",
      wake: "Light the great lamp · {0} cards", wake1: "Light the great lamp · 1 card", shield: "The shield is up: answer {0} flashcards to light the lamp.", shield1: "The shield is up: answer a flashcard to light the lamp.", count: "The lamp: {0} of {1} flashcards",
      line: "The lamp {0}/{1}", open: "The lamp is lit.", find: "Find the great lamp",
      tell: "The lamp pulls in whoever lights it. It won't let you out the way you came.", tellChests: "The lamp pulls in whoever lights it. It won't let you out the way you came: open your chests first.",
      woke: "The smoke has hold of you!",
    },
    enter: "lamp", hail: 2.25, wakes: true,
    arena: { room: "lamp_heart", rows: 26, name: "Inside the lamp", plinth: true, light: "dim", air: false, calm: true, still: { storm: "well", rods: [], back: null } },
    out: { look: "spout_light", say: "The smoke is gone from the spout. Out with you!", button: "Out through the spout", dark: "#4c3e24", into: [0, -8] },
    hall: { arena: { rows: 40, look: "lamp_hall" }, out: { exit: "lamp", stair: "The smoke is gone from the spout. Out with you!", climb: "Out through the spout" } }, // (prototype lamp_hall: the same floor, six rows more over it; the spout in the back wall, none at the side)
    road: { room: "tarn_road", rows: 24, from: "lamp", name: "The tarn road", hour: 6.6, say: "The storm is over. Two ways on.", sayOne: "The storm is over. The road goes on." },
  },
  // An ambush: no door at all. The fog closes in, and when it thins one stands on the same ground, and on its mirror image.
  nasnas: {
    area: "mistmere",
    way: {
      look: "half_arch", wide: 34, solid: [[-3, 0], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [3, 0]], light: 0,
      title: "Calling into the fog", away: "The half arch is on the floor above.",
      wake: "Call into the fog · {0} cards", wake1: "Call into the fog · 1 card", shield: "The shield is up: answer {0} flashcards to call into the fog.", shield1: "The shield is up: answer a flashcard to call into the fog.", count: "The half arch: {0} of {1} flashcards",
      line: "The half arch {0}/{1}", open: "Something has answered.", find: "Find the half arch",
      tell: "The fog is listening here. If it answers, it closes behind you.", tellChests: "The fog is listening here. If it answers, it closes behind you: open your chests first.",
      woke: "The fog is closing in!",
    },
    enter: "fog", hail: 2, wakes: true,
    arena: { room: "marsh_twice", rows: 30, name: "The marsh, twice over", air: false, still: { halves: "splits", t: 0 } },
    out: { look: "whole_arch", solid: [[-3, 0], [3, 0]], say: "The arch has found its other half. Walk through.", button: "Walk through the arch", dark: "#45293f" },
    hall: { arena: { rows: 42, look: "marsh_shore" }, out: { exit: "marsh", solid: null, stair: "The arch has found its other half. Walk through.", climb: "Walk through the arch", dark: "#fdcbb0" }, road: { room: "marsh_gate_road", from: "gate_arch", hole: null, solid: [[-3, 0], [-2, 0], [2, 0], [3, 0]] } }, // (prototype nasnas_hall: the same island, twelve rows more over it for the far shore)
    road: { room: "marsh_road", rows: 24, from: "arch", hole: [2, -1], solid: [[-3, 0], [3, 0]], name: "The causeway", hour: 9, say: "The fog lifts. Two ways on.", sayOne: "The fog lifts. The causeway goes on." },
  },
  // The map itself changes: the tide draws back past the map's old edge and one runs down onto the bare seabed. It comes
  // back: behind the player at once, then with his own fight, and at the floor's edge as he weakens.
  tide_leviathan: {
    area: "shore",
    way: {
      look: "tide_bell", wide: 42, solid: [[-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0]], light: 0, at: "sea",
      title: "Ringing the tide bell", away: "The tide bell is on the floor above.",
      wake: "Ring the tide bell · {0} cards", wake1: "Ring the tide bell · 1 card", shield: "The shield is up: answer {0} flashcards to ring the bell.", shield1: "The shield is up: answer a flashcard to ring the bell.", count: "The tide bell: {0} of {1} flashcards",
      line: "The tide bell {0}/{1}", open: "The sea has heard the bell.", find: "Find the tide bell",
      tell: "The bell sends the sea away, but not for long. It comes back behind you.", tellChests: "The bell sends the sea away, but not for long. It comes back behind you: open your chests first.",
      ready: "Run down when you're ready.", go: "Run down",
      woke: "The sea is pulling back. Run!",
    },
    enter: "ebb", hail: RISE.up,
    arena: { room: "seabed", rows: 26, join: true, name: "The bare seabed", closes: [0.75, 0.25], still: { tide: "gone", t: 0 } },
    isle: { room: "isle", rows: 26, join: true, name: "The last of the sand", still: { tide: "gone", t: 0 } }, // (prototype adv_leviathan_island: this instead)
    out: { look: "raft", say: "The tide has brought a raft. Get on!", button: "Sail out", dark: "#0b3a5e" },
    road: { room: "spit_road", rows: 24, from: "raft", name: "The long spit", hour: 15.6, say: "Land again. Two ways on.", sayOne: "Land again. The road goes on." },
  },
};
Object.assign(PLACES, {
  // The way in is made while the cards are answered: the lava before the crater cools into a bridge, a row at a time. Inside
  // he has burnt down low, and flares up as one lands. Once his fire is out the moat round the floor cools as well.
  ifrit: {
    area: "ember",
    way: {
      look: "crater", solid: 0, light: 90, at: "lava",
      title: "Cooling the lava", away: "The crater is on the floor above.",
      wake: "Cool the lava · {0} cards", wake1: "Cool the lava · 1 card", shield: "The shield is up: answer {0} flashcards to cool the lava.", shield1: "The shield is up: answer a flashcard to cool the lava.", count: "The bridge: {0} of {1} flashcards",
      line: "The bridge {0}/{1}", open: "The bridge will hold.", find: "Find the crater",
      tell: "A bridge of cooled lava bears you once. It melts again behind you.", tellChests: "A bridge of cooled lava bears you once. It melts again behind you: open your chests first.",
      ready: "Walk over the bridge when you're ready.", go: "Walk over",
      woke: "Over the bridge, before it melts!",
    },
    enter: "crater", hail: 2.5,
    arena: { room: "crater_heart", rows: 30, name: "Inside the crater", see: 130, veil: 0.55, still: { fire: "flares", t: 0, vents: [] }, stir: (s, k) => { s.t = Math.min(0.99, k); } },
    out: { look: "cooled_way", say: "His fire is out, and the lava has gone hard. Walk out over it.", button: "Walk out of the crater", dark: "#45293f", exit: "lava", stair: "His fire has gone out of the ground. Up the steps, out of the crater!", climb: "Climb out of the crater" },
    road: { room: "ash_road", rows: 24, from: "crater", name: "The ash slope", hour: 17, say: "Cool air. Two ways on.", sayOne: "Cool air. The road goes on." },
  },
  // Down a stair in the dark, and the hall's names said over and over, more of them and louder with every step. Below: nothing.
  // Dry stone to walk on, and four basins of flood to splash in: he hears.
  mumbler: {
    area: "dungeon",
    way: {
      look: "stair", room: [3, 4], solid: [[-3, 0], [3, 0], [-3, -1], [-2, -1], [-1, -1], [0, -1], [1, -1], [2, -1], [3, -1], [-3, -2], [-2, -2], [-1, -2], [0, -2], [1, -2], [2, -2], [3, -2], [-3, -3], [-2, -3], [-1, -3], [0, -3], [1, -3], [2, -3], [3, -3], [-3, -4], [-2, -4], [-1, -4], [0, -4], [1, -4], [2, -4], [3, -4]], light: 70,
      title: "Listening at the stair", away: "The whispering stair is on the floor above.",
      wake: "Listen at the stair · {0} cards", wake1: "Listen at the stair · 1 card", shield: "The shield is up: answer {0} flashcards to hear what is down there.", shield1: "The shield is up: answer a flashcard to hear what is down there.", count: "The stair: {0} of {1} flashcards",
      line: "The stair {0}/{1}", open: "The whispers know you now.", find: "Find the whispering stair",
      tell: "The whispers say: come down. They don't say anything about coming back up.", tellChests: "The whispers say: come down. They don't say anything about coming back up: open your chests first.",
      ready: "Go down when you're ready.", go: "Go down",
      woke: "Down the stair. Quietly!",
    },
    enter: "stair", hail: 2.5, wakes: true,
    arena: { room: "flooded_hall", rows: 28, name: "The hall of names", light: "dim", see: 130, veil: 0.55, still: { hears: "listens", ear: null, chains: [], streak: 0 } },
    out: { look: "drain", say: "The names are quiet, and the water is running out. Follow it.", button: "Follow the water out", dark: "#313638" },
    hall: { arena: { rows: 38, look: "names_hall" }, out: { exit: "names", stair: "The names are quiet, and the grate is open. Up the steps!", climb: "Climb out", dark: "#c7dcd0" }, road: { room: "drain_road", from: "river_drain" } }, // (prototype mumbler_hall: the same hall, ten rows more over it for the wall with the grate)
    road: { room: "river_road", rows: 24, from: "drain", name: "The river bank", hour: 12, say: "Daylight. Two ways on.", sayOne: "Daylight. The road goes on." },
  },
  // A gate that opens by itself and drops behind whoever runs in. In the yard the junk gets up and builds itself into him.
  static: {
    area: "fort",
    way: {
      look: "fort_gate", room: [4, 2], solid: [[-4, 0], [-3, 0], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], light: 60,
      title: "Winding up the gate", away: "The yard gate is on the floor above.",
      wake: "Wind up the gate · {0} cards", wake1: "Wind up the gate · 1 card", shield: "The shield is up: answer {0} flashcards to wind up the gate.", shield1: "The shield is up: answer a flashcard to wind up the gate.", count: "The gate: {0} of {1} flashcards",
      line: "The gate {0}/{1}", open: "The gate is up.", find: "Find the yard gate",
      tell: "The rope on this gate is worn through. Once it drops, it stays down.", tellChests: "The rope on this gate is worn through. Once it drops, it stays down: open your chests first.",
      ready: "Go through when you're ready.", go: "Go through",
      woke: "The gate is slipping. Run!",
    },
    enter: "gate", hail: 2.7,
    arena: { room: "junkyard", rows: 28, name: "The junkyard", still: { junk: "whole", now: 0, t: 0, on: [], lying: [], off: 0 }, stir: builds },
    out: { look: "breach", say: "The junk is down, and a piece of the wall with it. Climb through.", button: "Climb through the wall", dark: "#3e3546", into: [0, -22] },
    hall: { arena: { rows: 38, look: "yard_hall" }, out: { exit: "yard", stair: "The junk is down, and a piece of the wall with it. Climb through.", climb: "Climb through the wall", dark: "#c7dcd0" }, road: { room: "ruin_road", from: "ruin" } }, // (prototype static_hall: the same yard, ten rows more over it for the wall that breaks)
    road: { room: "signal_road", rows: 24, from: "breach", name: "The signal road", hour: 15, say: "Quiet at last. Two ways on.", sayOne: "Quiet at last. The road goes on." },
  },
});
Object.assign(PLACES, {
  // Her voice is your own. It calls from between two willows, and the clearing behind them is the one the level began in, the
  // wrong way round and at the wrong hour. You stand there already; then her face slips. Beaten, the wood opens a real path.
  silat: {
    area: "willow",
    way: {
      look: "calling_trees", room: [4, 2], solid: [[-3, 0], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [3, 0]], light: 0,
      title: "Following the voice", away: "The voice is on the floor above.",
      wake: "Follow the voice · {0} cards", wake1: "Follow the voice · 1 card", shield: "The shield is up: answer {0} flashcards to follow the voice.", shield1: "The shield is up: answer a flashcard to follow the voice.", count: "The voice: {0} of {1} flashcards",
      line: "The voice {0}/{1}", open: "The voice is close now.", find: "Find where the voice comes from",
      tell: "Someone calls you from between the willows, and it sounds like you. The wood closes behind whoever follows.", tellChests: "Someone calls you from between the willows, and it sounds like you. The wood closes behind whoever follows: open your chests first.",
      ready: "Follow it when you're ready.", go: "Follow the voice",
      woke: "This way! Come on!",
    },
    enter: "voice", hail: 2.6,
    arena: { room: "wrong_clearing", rows: 44, name: "The wrong clearing", hour: 6.6, air: false, still: { silat: "you", t: 0, now: 0, steps: [], knows: false, burst: null }, stir: unmasks },
    out: { look: "true_path", say: "The wood lets go. This is the real way out.", button: "Walk out of the wood", dark: "#165a4c" },
    hall: { arena: { look: "silat_wood" }, out: { exit: "wood", solid: null, stair: "The wood lets go. This is the real way out.", climb: "Walk out of the wood", dark: "#d5e04b" }, road: { room: "willow_road", from: "willow_gate" } }, // (prototype silat_hall: her clearing as one drawn place, the ring of roots in its far side)
    road: { room: "brook_road", rows: 24, from: "willows", solid: [[-2, -2], [-1, -2], [1, -2], [2, -2]], name: "The brook path", hour: 10.5, say: "The real wood again. Two ways on.", sayOne: "The real wood again. The path goes on." },
  },
  // The mines' own map book, and the room it is rubbing out: at first the middle is bare paper, then more of it goes (`rubs`:
  // at these shares of its health). Beaten, everything is drawn in again, and a line out with it.
  blank_page: {
    area: "mines",
    way: {
      look: "mine_tunnel", room: [3, 4], solid: [[0, 0], [-3, -1], [-2, -1], [-1, -1], [0, -1], [1, -1], [2, -1], [3, -1]], light: 90,
      title: "Loosening the brake", away: "The old mine cart is on the floor above.",
      wake: "Loosen the brake · {0} cards", wake1: "Loosen the brake · 1 card", shield: "The shield is up: answer {0} flashcards to loosen the brake.", shield1: "The shield is up: answer a flashcard to loosen the brake.", count: "The brake: {0} of {1} flashcards",
      line: "The brake {0}/{1}", open: "The brake is off.", find: "Find the old mine cart",
      tell: "This cart runs one way only, to a room that is gone from every map.", tellChests: "This cart runs one way only, to a room that is gone from every map: open your chests first.",
      ready: "Climb in when you're ready.", go: "Climb in",
      woke: "Hold on tight!",
    },
    enter: "cart", hail: 2.6,
    arena: { room: "white_room", rows: 30, name: "The rubbed-out room", light: "dim", air: false, calm: true, rubs: [0.7, 0.35], still: { page: "falls", t: 1, now: 0, words: [], gaps: [], floor: [], fold: null, fresh: null }, stir: (s, k) => { s.page = k < 1 ? "falls" : "stands"; s.t = 1 - k; } },
    out: { look: "cart_out", say: "The room is drawn in again, and the rails with it. All aboard!", button: "Ride out", dark: "#313638" },
    road: { room: "tip_road", rows: 24, from: "adit", name: "The spoil bank", hour: 13, say: "Out in the open. Two ways on.", sayOne: "Out in the open. The road goes on." },
  },
});
Object.assign(PLACES, {
  // The Word Collector's secret door (the owner, 2026-12-29: "I think A is better"): the great shelf of jars. Every card gives a
  // jar its light back; with the last one the shelf slides apart. Behind it is the room nobody was to see: his desk, and on it
  // the jar with his own name. His fight, its strength and the run's end after it are as ever; the way out and the road are
  // only for a run with a sealed road still to come.
  word_collector: {
    area: "archive",
    way: {
      look: "jar_shelf", room: [4, 2], solid: [[-4, 0], [-3, 0], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], light: 90, clear: "reading_hall",
      title: "Lighting the jars", away: "The great jar shelf is on the floor above.",
      wake: "Light the jars · {0} cards", wake1: "Light the jars · 1 card", shield: "The shield is up: answer {0} flashcards to light the jars.", shield1: "The shield is up: answer a flashcard to light the jars.", count: "The jars: {0} of {1} flashcards",
      line: "The jars {0}/{1}", open: "Every jar is lit, and the shelf is moving.", find: "Find the great jar shelf",
      tell: "A draught comes through between these jars. There's a room behind them, and it shuts behind whoever goes in.", tellChests: "A draught comes through between these jars. There's a room behind them, and it shuts behind whoever goes in: open your chests first.",
      ready: "Walk in when you're ready.", go: "Walk in",
      woke: "His secret study!",
    },
    enter: "shelf", hail: 2.5,
    arena: { room: "secret_study", rows: 28, name: "The secret study", light: "dim", see: 150, veil: 0.4, still: { tale: "stands", act: 0, jars: [], trick: null, home: [] } },
    out: { look: "breach", say: "The jars have burst, and the back wall with them. Climb through.", button: "Climb through the wall", dark: "#3e3546", into: [0, -22] },
    road: { room: "hill_road", rows: 24, from: "breach", name: "Behind the library", hour: 17.5, say: "Fresh air. Two ways on.", sayOne: "Fresh air. The road goes on." },
  },
});
Object.assign(PLACES, {
  // El Testigo, carved in stone at the temple's door, there from the start of the area. Every card opens one of its eyes; with the
  // last it gets up, walks round the temple, and one follows it into a court of its own, as large as the one before the temple.
  // There it stands with its four stones as ever: its fight begins as it always did, with its waking.
  stone_witness: {
    area: "wells",
    way: {
      look: "stone_eyes", at: "statue", wide: 40, solid: [[-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0]], light: 0,
      title: "Opening the stone eyes", away: "The stone figure is on the floor above.",
      wake: "Open the eyes · {0} cards", wake1: "Open the eyes · 1 card", shield: "The shield is up: answer {0} flashcards to open the stone eyes.", shield1: "The shield is up: answer a flashcard to open the stone eyes.", count: "The eyes: {0} of {1} flashcards",
      line: "The eyes {0}/{1}", open: "Every eye is open. The figure gets up and walks away.", find: "Find the stone figure",
      tell: "Its carved eyes are shut. It will go home to its court behind the temple, and there is no way back from there.", tellChests: "Its carved eyes are shut. It will go home to its court behind the temple, and there is no way back from there: open your chests first.",
      ready: "Follow it when you're ready!", go: "Follow it",
      woke: "Into its court!",
    },
    enter: "follow", hail: 2.5,
    arena: { room: "witness_court", rows: 30, name: "The court behind the temple", still: { rig: "witness", pose: "statue", limb: null, still: [], stuck: null, heard: null, disc: true, now: 0 } },
    out: { look: "court_door", say: "It stands still again, and the court's old door is open. Go through.", button: "Go through the door", dark: "#2e222f", into: [0, -26] },
    hall: { arena: { rows: 36, look: "court_hall" }, out: { exit: "court", stair: "It stands still again, and the court's old door is open. Go through.", climb: "Go through the door" }, road: { room: "outcrop_road", from: "outcrop" } }, // (prototype testigo_hall: his court on one drawn ground, the wall with the great door over it)
    road: { room: "canyon_road", rows: 24, from: "court_door", name: "The canyon road", hour: 15, say: "Fresh air. Two ways on.", sayOne: "Fresh air. The road goes on." },
  },
});
Object.assign(PLACES, {
  // High pass has no boss of its own yet: the Tide leviathan, borrowed, comes here too. A frozen waterfall stands where one
  // searches; every card cracks it further, and behind it lies a lake under the ice.
  pass_leviathan: {
    area: "pass", boss: "tide_leviathan",
    way: {
      look: "ice_fall", room: [3, 5], solid: [[-3, 0], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [3, 0]], light: 0, clear: "pass_marker",
      title: "Cracking the frozen waterfall", away: "The frozen waterfall is on the floor above.",
      wake: "Crack the ice · {0} cards", wake1: "Crack the ice · 1 card", shield: "The shield is up: answer {0} flashcards to crack the ice.", shield1: "The shield is up: answer a flashcard to crack the ice.", count: "The ice: {0} of {1} flashcards",
      line: "The ice {0}/{1}", open: "The ice has broken. There's a way in behind it.", find: "Find the frozen waterfall",
      tell: "Something swims behind this ice. Whoever goes in can't come back the same way.", tellChests: "Something swims behind this ice. Whoever goes in can't come back the same way: open your chests first.",
      ready: "Walk in when you're ready.", go: "Walk in",
      woke: "Under the ice!",
    },
    enter: "icefall", hail: RISE.up,
    arena: { room: "ice_lake", rows: 30, name: "The lake under the ice", light: "dim", ambient: [150, 172, 205], air: false, still: { tide: "gone", t: 0 } },
    out: { look: "roof_hole", say: "The roof has broken in. Climb the snow, up into the daylight.", button: "Climb the snow", dark: "#c7dcd0", exit: "ice", stair: "Climb the stairs into the daylight." },
    road: { risen: { room: "ice_road", from: "ice_cleft" }, room: "pass_road", rows: 24, from: "snow_hole", name: "Over the pass", hour: 13, say: "Daylight. Two ways on.", sayOne: "Daylight. The road goes on." },
  },
});
/** She is seen as you, leaves whirl up, and she stands there as herself. */
function unmasks(s, k) { s.silat = k < 0.5 ? "you" : k < 1 ? "turn" : "self"; s.t = k < 0.5 ? 0 : 1 - (k - 0.5) / 0.5; }
/** The yard's junk comes together round the spark: a piece after the other slides out of its heap and onto him. */
function builds(s, k, f, heaps) {
  s.on = []; s.lying = [];
  ["door", "barrel", "shield", "horn"].forEach((id, i) => {
    const u = clamp01((k - i * 0.13) / 0.5), from = heaps[i % heaps.length], q = u * u;
    if (u >= 1) { s.on.push({ id, k: 1, at: 0 }); return; }
    const x = from.x + (f.x - from.x) * q, y = from.y + (f.y - from.y) * q;
    s.lying.push({ id, x, y, at: -9, from: { x, y } });
  });
}
/** The row for a guardian in an area, or null. */
export const placeFor = (boss, area) => { const id = placeIdFor(boss, area); return id ? PLACES[id] : null; };
/** The hidden places without a boss (the owner, 2026-12-28: "Yeah, the other ideas are cool"): what stands there instead of the
 * Waystone, by area. Rows as in PLACES, but there is nobody to meet: whoever steps in is on the way on, and the area ends as it
 * always did there. `ends`: how long that takes (s). */
export const CALM = {
  // The caravan's own wagon: a lantern lights with every card, and with the last one Hollin drives you out of the fog.
  market: {
    area: "market", ends: 2.7, enter: "ride", arena: {}, road: {}, out: { dark: "#c7dcd0" },
    way: {
      look: "hollin_wagon", room: [3, 3], solid: [[-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0]], clear: "hollin_wagon",
      title: "Lighting Hollin's lanterns", wake: "Light the lanterns · {0} cards", wake1: "Light the lanterns · 1 card", shield: "The shield is up: answer {0} flashcards to light the lanterns.", shield1: "The shield is up: answer a flashcard to light the lanterns.", count: "The lanterns: {0} of {1} flashcards",
      line: "The lanterns {0}/{1}", open: "The lanterns are lit. Hollin is ready to go.", find: "Find Hollin's wagon",
      tell: "Hollin's wagon knows the way out of the fog. Light its lanterns and ride along.", tellChests: "Hollin's wagon knows the way out of the fog. Light its lanterns and ride along.",
      ready: "Climb on when you're ready.", go: "Climb on",
    },
  },
  // The view over the mountains, lost in fog, and the last steps up to it: the fog thins with every card.
  steps: {
    area: "steps", ends: 2.6, enter: "upsteps", climbs: 34, walks: 1.5, arena: {}, road: {}, out: { dark: "#ffffff" },
    way: {
      look: "last_steps", room: [6, 4], solid: WAYS.ARCH.solid, sort: WAYS.ARCH.sort, clear: "fog_view",
      title: "Lifting the fog", wake: "Lift the fog · {0} cards", wake1: "Lift the fog · 1 card", shield: "The shield is up: answer {0} flashcards to lift the fog.", shield1: "The shield is up: answer a flashcard to lift the fog.", count: "The fog: {0} of {1} flashcards",
      line: "The fog {0}/{1}", open: "The fog has lifted off the last steps.", find: "Find the last steps",
      tell: "The last steps lie deep in fog. Your words lift it.", tellChests: "The last steps lie deep in fog. Your words lift it.",
      ready: "Climb up when you're ready.", go: "Climb the steps",
    },
  },
};
/** Whatever stands in an area in the Waystone's place, by the area; and by the name it is saved under. */
export const rowIn = (area) => Object.values(PLACES).find((r) => r.area === area) || (Object.hasOwn(CALM, area || "") ? CALM[area] : null);
/** The same for a saved run's line. `grand`: grand_ways is on; `plain`: that map kept its old way in (advkeep.js writes it down). */
export function rowSaid(area, { grand = false, plain = false } = {}) { const r = rowIn(area); return r && grand && !plain ? GR.grand(r, Object.keys(PLACES).find((k) => PLACES[k] === r)) : r; }
export const rowOf = (id) => (Object.hasOwn(PLACES, id || "") ? PLACES[id] : Object.hasOwn(CALM, id || "") ? CALM[id] : null);
/** Its row's own name: the boss's, but for one a second area borrows (`boss` in the row says whose it is). */
export const placeIdFor = (boss, area) => (boss && Object.keys(PLACES).find((id) => (PLACES[id].boss || id) === boss && PLACES[id].area === area)) || null;

// ---------- the rooms ----------
function seeded(n) { let s = n >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** A sheet of paper to lay a room on: grounds by the areas' own names, props, and what lies under a ground. */
function paper(cols, rows, fill) {
  const p = { cols, rows, fill, adv: new Array(cols * rows).fill(fill), under: new Array(cols * rows).fill(null), props: [], taken: new Set(), lights: [] };
  p.in = (x, y) => x >= 0 && y >= 0 && x < cols && y < rows;
  p.at = (x, y) => (p.in(x, y) ? p.adv[y * cols + x] : null);
  p.set = (x, y, g, under = null) => { if (p.in(x, y)) { p.adv[y * cols + x] = g; p.under[y * cols + x] = under; } };
  p.free = (x, y) => p.in(x, y) && !p.taken.has(y * cols + x);
  /** A prop, its foot's left end on (x, y). `solid`: nothing breaks it. */
  p.put = (id, x, y, { solid = false, flip = false } = {}) => {
    const w = footOf(id); // (the battle maps' own props too: a pillar, a barrel, a crate)
    for (let k = 0; k < w; k++) if (!p.free(x + k, y)) return false;
    for (let k = 0; k < w; k++) p.taken.add(y * cols + x + k);
    p.props.push({ id, x, y, w, solid, flip });
    return true;
  };
  return p;
}
/** How wide the battle maps' own larger props stand (the areas' own say it themselves). */
const FOOT = { tree_willow: 2, tree_twisted: 2, tree_round: 2, bramble_hedge: 2, log_mossy: 2 };
const footOf = (id) => (AREA_PROPS[id] ? AREA_PROPS[id].foot : FOOT[id] || 1);
const px = (x, y) => ({ x: x * T + T / 2, y: y * T + T / 2 });
/** Where the raft comes in: the sea reaches up to it, a bay of shallow water in the sand round (x, y), open to the south. */
function inlet(p, x, y) {
  const out = [];
  for (let dy = -1; dy <= 6; dy++) for (let dx = -5; dx <= 5; dx++) if (Math.abs(dx) <= [2, 3, 3, 4, 4, 5, 5, 5][dy + 1] && /sand|shingle/.test(p.at(x + dx, y + dy) || "") && p.free(x + dx, y + dy)) out.push([x + dx, y + dy, "shallows"]);
  return out;
}
/** Ground nobody can walk to from (x, y) becomes what lies round the room: never a pocket behind a tree. */
function close(p, x, y) {
  const open = (i) => p.adv[i] !== p.fill && !p.taken.has(i), seen = new Set([y * p.cols + x]);
  for (const i of seen) for (const d of [1, -1, p.cols, -p.cols]) if (!seen.has(i + d) && open(i + d)) seen.add(i + d); // (the rooms never touch the paper's edge)
  for (let i = 0; i < p.adv.length; i++) if (open(i) && !seen.has(i)) p.set(i % p.cols, Math.floor(i / p.cols), p.fill, p.adv[i] === "grass" ? ["grass"] : null);
}
/** The rooms, each laid in the middle of the sheet's width. Spots are in the room's own px: `land` where one arrives, `boss`
 * where the boss stands, `out` his way out; on a road `fire`, `shop`, `chests` (where a chest brought along waits) and `forks`:
 * where the roads stand, for one, two, three or four of them. */
/** (prototype geode_hall) The Geode warden's cave as it is drawn: one large ground (640 x 320, from 20 tiles left of the way
 * out), so its edge is always the same. Each row's first and last tile of floor, from the middle: the crystals begin there. */
const GEODE_ROWS = [[-4, 7], [-7, 10], [-10, 11], [-12, 12], [-14, 13], [-14, 14], [-15, 14], [-16, 15], [-16, 15], [-16, 16], [-16, 16], [-16, 16], [-16, 16], [-16, 15], [-15, 14], [-14, 14], [-13, 13], [-11, 12], [-9, 10], [-6, 9]];
function drawnGeode(cols, rows) {
  const p = paper(cols, rows, WALL), cx = Math.floor(cols / 2), top = 18, cy = top + 10;
  GEODE_ROWS.forEach(([a, b], y) => { for (let x = a; x <= b; x++) p.set(cx + x, top + y, "cave_floor"); });
  for (const [dx, dy] of [[-9, -4], [7, -4], [-9, 5], [7, 5]]) for (const up of [0, 1]) p.put("geode", cx + dx, cy + dy - up, { solid: true, flip: dx > 0 !== up > 0 });
  for (const [dx, dy] of [[-9, -4], [7, -4], [-9, 5], [7, 5]]) p.lights.push({ ...px(cx + dx + 0.5, cy + dy - 1), r: 46 });
  for (let k = 0; k < 18; k++) { const th = (k / 18) * 6.2832; p.lights.push({ ...px(cx + Math.cos(th) * 15.7, cy + Math.sin(th) * 10), r: 50 }); }
  for (const dx of [-13, -7, 0, 7, 13]) for (const dy of [3, 9]) p.lights.push({ ...px(cx + dx, top - dy), r: 62 }); // (the crystals in the wall shine)
  close(p, cx, cy + 4);
  return { p, hall: { x: cx * T + T, y: top * T }, mid: px(cx, cy), land: px(cx, cy + 4), boss: px(cx, cy - 2), out: px(cx, top + 1) };
}
/** The floor of a room whose ground is drawn round: every tile whose middle lies in the oval (`rx`, `ry` px, its centre `down` px
 * below the foot of the steps), and a passage of `neck.half` px to each side from the foot of the steps down into it. */
export const inRound = ({ down, rx, ry, neck }, dx, dy) => Math.hypot(dx / rx, (dy - down) / ry) < 1 || (!!neck && Math.abs(dx) < neck.half && dy > 0 && dy < down);
/** (prototype lamp_hall) The Marid's lamp with its mouth in the back wall: a round floor (EXITS.lamp `room`), all else set out from its middle. */
function drawnLamp(cols, rows) {
  const R = EXITS.lamp.room, p = paper(cols, rows, "temple_wall"), cx = Math.floor(cols / 2) - 3, foot = rows - 2 - Math.ceil((R.down + R.ry) / T), cy = foot + Math.floor(R.down / T);
  for (let y = foot; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) { const dx = (x - cx) * T, dy = (y - foot) * T + 8, d = Math.hypot(dx / R.rx, (dy - R.down) / R.ry); if (inRound(R, dx, dy)) p.set(x, y, d > 0.8 && d < 0.92 ? "court_flags" : "temple_floor"); }
  for (const [dx, dy] of [[-10, -4], [9, -4], [-10, 5], [9, 5]]) { p.put("carved_post", cx + dx, cy + dy, { solid: true }); p.put("temple_brazier", cx + dx + 1, cy + dy, { solid: true }); p.lights.push({ ...px(cx + dx + 0.5, cy + dy - 1), r: 54 }); }
  close(p, cx - 3, cy + 2);
  return { p, gate: [], hall: { x: cx * T + 8, y: foot * T }, land: px(cx - 3, cy + 2), boss: px(cx + 2, cy), out: px(cx, foot + 1), mid: px(cx, cy), half: { x: R.rx, y: R.ry } };
}
/** (prototype silat_hall) The Si'lat's clearing as it is drawn: the round floor inside its undergrowth, open where the path comes in. */
function drawnClearing(cols, rows) {
  const R = EXITS.wood.room, p = paper(cols, rows, "dungeon_wall"), cx = Math.floor(cols / 2), foot = 18, cy = foot + Math.floor(R.down / T);
  for (let y = foot; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) if (inRound(R, (x - cx) * T, (y - foot) * T + 8)) p.set(x, y, "moss_grass");
  close(p, cx - 3, cy + 2);
  return { p, gate: [], hall: { x: cx * T + 8, y: foot * T }, land: px(cx - 3, cy + 2), boss: px(cx + 2, cy), out: px(cx, foot + 1), mid: px(cx, cy), half: { x: R.rx, y: R.ry } };
}
/** (prototype testigo_hall) El Testigo's court as it is drawn: the rocks at the wall's foot leave the first row open only before the
 * steps; he stands on the worn ring, further down than in his old court, so that his statue never hides who walks to the door. */
function drawnCourt(cols, rows) {
  const p = paper(cols, rows, "dungeon_wall"), cx = Math.floor(cols / 2), top = 15;
  for (let y = 0; y < 15; y++) for (let x = -16; x <= 15; x++) if (y > 0 || (x >= -5 && x <= 4)) p.set(cx + x, top + y, "court_flags");
  for (const y of [2, 7, 13]) for (const x of [-15, 14]) p.put("carved_post", cx + x, top + y, { solid: true });
  close(p, cx, top + 11);
  const he = { x: cx * T + 8, y: top * T + 155 };
  return { p, gate: [], door: null, hall: { x: cx * T, y: top * T }, land: px(cx + 4, top + 13), boss: he, out: px(cx, top + 1), mid: he, half: { x: 16 * T, y: 7.5 * T } };
}
export const ROOMS = {
  /** The Geode warden's cave: an oval floor, plain and open in the middle, a ring of crystal round its edge that shines, so
   * the edge is always seen, and four great geodes standing in it. His crystals sprout in a straight line and stop at a
   * geode: that is the cover. They stand far enough apart for him, his marks and the lights he sheds between them. */
  geode_heart(cols, rows, rand, from) {
    if (from && from.hall) return drawnGeode(cols, rows);
    const p = paper(cols, rows, WALL), cx = Math.floor(cols / 2), cy = Math.floor(rows / 2) + 1, rx = 16.5, ry = rows / 2 - 2.4;
    const a1 = rand() * 6.28, a2 = rand() * 6.28;
    const edge = (x, y) => { const th = Math.atan2((y - cy) / ry, (x - cx) / rx); return Math.hypot((x - cx) / rx, (y - cy) / ry) / (1 + 0.035 * Math.sin(3 * th + a1) + 0.025 * Math.sin(5 * th + a2)); }; // (1: the wall)
    for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) {
      const d = edge(x, y);
      if (d < 1) p.set(x, y, d > 0.84 ? "crystal_floor" : "cave_floor");
    }
    for (let k = 0; k < 5; k++) { // moss here and there on the ring
      const th = rand() * 6.28, mx = cx + Math.cos(th) * rx * 0.92, my = cy + Math.sin(th) * ry * 0.92;
      for (let y = Math.floor(my - 2); y <= my + 2; y++) for (let x = Math.floor(mx - 2); x <= mx + 2; x++) if (p.at(x, y) === "crystal_floor" && Math.hypot(x - mx, y - my) < 1.9) p.set(x, y, "glow_moss");
    }
    for (const [dx, dy] of [[-9, -4], [7, -4], [-9, 5], [7, 5]]) { // the four geodes, two rows deep each
      p.put("geode", cx + dx, cy + dy, { solid: true, flip: dx > 0 });
      p.put("geode", cx + dx, cy + dy - 1, { solid: true, flip: dx < 0 });
      p.lights.push({ ...px(cx + dx + 0.5, cy + dy - 1), r: 46 });
    }
    const grown = [];
    for (let x = 2; x < cols - 2; x++) for (let y = 1; y < rows - 2; y++) { // what grows on the wall over the floor: on the wall's own tiles, so it takes no ground
      if (p.at(x, y) !== WALL || p.at(x, y + 1) === WALL || Math.abs(x - cx) < 3) continue;
      const r = rand();
      if (r >= 0.62) continue;
      if (grown.some(([gx, gy]) => Math.abs(gx - x) < 3 && Math.abs(gy - y) < 3)) continue; grown.push([x, y]); // (the new ones are wider than their tile: never one in another)
      p.put(r < 0.24 ? "stalactite" : r < 0.46 ? "glow_thread" : "singing_crystal", x, y, { solid: true });
    }
    for (let k = 0; k < 18; k++) { const th = (k / 18) * 6.2832; p.lights.push({ ...px(cx + Math.cos(th) * rx * 0.95, cy + Math.sin(th) * ry * 0.95), r: 50 }); }
    close(p, cx, cy + 4);
    let top = 1;
    while (top < rows && p.at(cx, top) === WALL) top++;
    return { p, land: px(cx, cy + 4), boss: px(cx, cy - 2), out: px(cx, top + 1) };
  },
  /** The Marid's lamp from inside: a round floor, plain in the middle where his rods come up; four pillars, each with its
   * fire, that stop a bolt; and the spout, up and away to the right, stopped with smoke (`gate`) till he is beaten. */
  lamp_heart(cols, rows, rand, from) {
    if (from && from.hall) return drawnLamp(cols, rows);
    const p = paper(cols, rows, "temple_wall"), cx = Math.floor(cols / 2) - 3, cy = Math.floor(rows / 2) + 1, rx = 15.6, ry = 10.6, gate = [];
    const d = (x, y) => Math.hypot((x - cx) / rx, (y - cy) / ry);
    for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) if (d(x, y) < 1) p.set(x, y, d(x, y) > 0.8 && d(x, y) < 0.92 ? "court_flags" : "temple_floor");
    for (let k = 0; k <= 11; k++) for (let h = 0; h < 4; h++) { // the spout: four tiles high, rising as it goes
      const x = cx + 12 + k, y = cy - 4 - Math.floor(k * 0.55) + h;
      if (p.at(x, y) !== p.fill) continue;
      p.set(x, y, "temple_floor"); gate.push([x, y]);
    }
    for (const [dx, dy] of [[-10, -4], [9, -4], [-10, 5], [9, 5]]) {
      p.put("carved_post", cx + dx, cy + dy, { solid: true }); p.put("temple_brazier", cx + dx + 1, cy + dy, { solid: true });
      p.lights.push({ ...px(cx + dx + 0.5, cy + dy - 1), r: 54 });
    }
    close(p, cx - 3, cy + 2); // (side by side as they meet: a phone shows all of him, his head too)
    return { p, gate, land: px(cx - 3, cy + 2), boss: px(cx + 2, cy), out: px(cx + 19, cy - 5), mid: px(cx, cy), half: { x: rx * T, y: ry * T } };
  },
  /** The Nasnas's marsh: the ground west of the half arch, as it is up there, and beside it the same ground again the other
   * way round, on an island in black water. `from`: {map, x, y} the tile the player stood on. The middle is cleared of
   * water and stones, so that both halves have room to leap. */
  marsh_twice(cols, rows, rand, from) {
    const up = from.hall ? 12 : 0, p = paper(cols, rows, "black_water"), cx = Math.floor(cols / 2), cy = Math.floor((rows - up) / 2) + 1 + up, rx = 20, ry = 13, m = from.map, G = m.advTiles || m.tiles;
    const KEEP = new Set(["grass", "marsh", "flowers", "reed_bed", "mud", "tall_grass"]);
    const SLOW = { marsh: "grass", mud: "dirt", shadow: "dirt", reed_bed: "grass", tall_grass: "grass" }; // (what slows one down, or hides whoever stands in it, is only at the edge: every leap and drop can be walked out of; and nothing in there looks like water but the water)
    for (let y = 1; y < rows - 1; y++) for (let dx = 0; dx <= rx; dx++) {
      const d = Math.hypot(dx / rx, (y - cy) / ry); if (d >= 1) continue;
      const sx = from.x - dx, sy = from.y + y - (cy + 4), g = sx >= 0 && sy >= 0 && sy < from.rows ? G[sy * m.cols + sx] : null;
      const id = d > 0.95 ? "black_shallows" : KEEP.has(g) && (d > 0.88 || !SLOW[g]) ? g : SLOW[g] || "grass";
      p.set(cx - dx, y, id); p.set(cx + dx, y, id);
    }
    const pairs = [["standing_stone", 15, -6], ["standing_stone", 15, 6], ["blue_caps", 10, -9], ["blue_caps", 17, 1], ["blue_caps", 9, 10]];
    for (const [id, dx, dy] of pairs) for (const side of [-1, 1]) p.put(id, cx + side * dx, cy + dy, { solid: id === "standing_stone", flip: side > 0 });
    close(p, cx - 3, cy + 2); // (side by side as they meet: a phone shows all of him, his head too)
    return { p, ...(up ? { hall: { x: cx * T + 8, y: (cy - 12) * T } } : {}), land: px(cx - 3, cy + 2), boss: px(cx + 2, cy), out: up ? px(cx, cy - 11) : px(cx, cy + 5), mid: px(cx, cy), half: { x: rx * T, y: ry * T } };
  },
  /** The Tide leviathan's seabed: bare sand with four black rocks to stand behind, deep water all round. `rings`: the floor's
   * edge, the outermost first, for the sea to take back. */
  seabed(cols, rows, rand, from) {
    const p = paper(cols, rows, "deep_water"), rx = 18.4, ry = 11.9, cx = Math.max(20, Math.min(cols - 21, from.x)), cy = Math.floor(rows / 2), rings = [[], []], dir = from.dir || 1;
    const a1 = rand() * 6.28;
    for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) {
      const th = Math.atan2((y - cy) / ry, (x - cx) / rx), d = Math.hypot((x - cx) / rx, (y - cy) / ry) / (1 + 0.03 * Math.sin(3 * th + a1));
      if (d >= 1) continue;
      p.set(x, y, d > 0.86 ? "wet_sand" : "sand");
      if (d > 0.93) rings[0].push([x, y]); else if (d > 0.86) rings[1].push([x, y]);
    }
    for (let k = 0; k < 4; k++) { // shingle here and there, off the middle
      const th = rand() * 6.28, mx = cx + Math.cos(th) * rx * 0.7, my = cy + Math.sin(th) * ry * 0.7;
      for (let y = Math.floor(my - 2); y <= my + 2; y++) for (let x = Math.floor(mx - 3); x <= mx + 3; x++) if (p.at(x, y) === "sand" && Math.hypot((x - mx) / 1.5, y - my) < 1.7) p.set(x, y, "shingle");
    }
    for (const [dx, dy] of [[-13, -4], [12, -4], [-13, 5], [12, 5]]) p.put("wreck_rock", cx + dx, cy + dy, { solid: true, flip: dx > 0 });
    close(p, cx, cy);
    const shore = (x) => { let y = dir > 0 ? 0 : rows - 1; while (p.at(x, y) === p.fill) y += dir; return y; }; // (the edge one ran in over: the sea shuts there, and there it shows itself)
    return { p, rings, dry: inlet(p, cx, cy + 10), mids: [cx, cy], land: px(cx, shore(cx) + 4 * dir), rise: px(cx + 3, shore(cx + 3) - (dir > 0 ? 1 : -2)), boss: px(cx, cy - 3 * dir), out: px(cx, cy + 10), mid: px(cx, cy), half: { x: rx * T, y: ry * T } };
  },
  /** The last of the sand (prototype adv_leviathan_island): a small island, uneven all round, a tile or two of water to wade in
   * and then the deep on every side. `isle`: its middle and how far the dry sand reaches (px), for its fight (advboss-isle.js). */
  isle(cols, rows, rand, from) {
    const p = paper(cols, rows, "deep_water"), rx = 5.3, ry = 3.9, cx = Math.max(20, Math.min(cols - 21, from.x)), cy = Math.floor(rows / 2), dir = from.dir || 1, a1 = rand() * 6.28, a2 = rand() * 6.28;
    for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) {
      const th = Math.atan2((y - cy) / ry, (x - cx) / rx), d = Math.hypot((x - cx) / rx, (y - cy) / ry) / (1 + 0.06 * Math.sin(2 * th + a1) + 0.05 * Math.sin(3 * th + a2));
      if (d < 1.2) p.set(x, y, d < 0.8 ? "sand" : d < 1.02 ? "wet_sand" : "shallows");
    }
    const at = (g, d) => [cx + Math.cos(g) * rx * d, cy + Math.sin(g) * ry * d];
    for (const [id, g, d, flip] of [["wreck_rock", 2.2, 1.12, false], ["wreck_rock", 0.75, 1.14, true], ["driftwood_arch", 3.75, 1.02, false]]) { const [x, y] = at(g, d); p.put(id, Math.round(x) - 1, Math.round(y), { solid: true, flip }); } // (at the water's edge, clear of the way in and of where it comes up)
    const litter = []; ["shells", "pebbles", "seaweed", "sea_glass", "shells", "seaweed", "pebbles", "shells"].forEach((id, i) => { const [x, y] = at(a1 + i * 0.785 + rand() * 0.4, 0.62 + 0.3 * rand()); if (/sand/.test(p.at(Math.round(x), Math.round(y)) || "") && p.free(Math.round(x), Math.round(y))) litter.push({ id: `flat:${id}`, v: Math.floor(rand() * 4), ...px(Math.round(x), Math.round(y)) }); });
    close(p, cx, cy);
    return { p, litter, rings: [[], []], dry: inlet(p, cx, cy + 4), mids: [cx, cy], isle: { ...px(cx, cy), rx: rx * T, ry: ry * T }, land: px(cx, cy - dir), rise: px(cx + 2, cy - 7 * dir), boss: px(cx, cy), out: px(cx, cy + 4), mid: px(cx, cy), half: { x: (rx + 9) * T, y: (ry + 6) * T } };
  },
  /** Inside the crater: a floor of ash, a rim of hard crust, lava all round it, and four old kilns to stand behind. `dry`: what
   * the lava turns to once he is beaten: the way out, off to the right. */
  crater_heart(cols, rows, rand, from) {
    const p = paper(cols, rows, "red_cave_wall"), cx = Math.floor(cols / 2) - 2, cy = Math.floor(rows / 2), rx = 20, ry = 13.6, a1 = rand() * 6.28, a2 = rand() * 6.28, dry = [];
    const d = (x, y) => { const th = Math.atan2((y - cy) / ry, (x - cx) / rx); return Math.hypot((x - cx) / rx, (y - cy) / ry) / (1 + 0.03 * Math.sin(3 * th + a1) + 0.02 * Math.sin(5 * th + a2)); };
    for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) { const q = d(x, y); if (q < 1) p.set(x, y, q > 0.87 ? "lava" : q > 0.76 ? "cooled_crust" : "ash"); }
    for (let k = 0; k < 7; k++) { // plates of old lava lying in the ash, off the middle
      const th = (k + 0.2 + rand() * 0.6) * 0.8976, mx = cx + Math.cos(th) * rx * 0.62, my = cy + Math.sin(th) * ry * 0.62, r = 1.3 + rand() * 0.9;
      for (let y = Math.floor(my - 3); y <= my + 3; y++) for (let x = Math.floor(mx - 4); x <= mx + 4; x++) if (p.at(x, y) === "ash" && Math.hypot((x - mx) / 1.5, y - my) < r) p.set(x, y, "cooled_crust");
    }
    for (const [dx, dy] of [[-12, -6], [11, -6], [-12, 7], [11, 7]]) { p.put("kiln", cx + dx, cy + dy, { solid: true, flip: dx > 0 }); p.lights.push({ ...px(cx + dx + 0.5, cy + dy - 1), r: 52 }); }
    for (let k = 0; k < 20; k++) { const th = (k / 20) * 6.2832; p.lights.push({ ...px(cx + Math.cos(th) * rx * 0.94, cy + Math.sin(th) * ry * 0.94), r: 56 }); }
    close(p, cx - 3, cy + 2);
    const whole = !!(from && from.exit); // (prototype lava_stairs: no notch, the way out rises; it is dug only where no steps fit)
    for (let x = cx + 12; x <= cx + 25; x++) for (let y = cy - 1; y <= cy + 1; y++) { // the notch in the wall, lava lying in it
      if (x > cx + 23 && y !== cy) continue;
      if (p.at(x, y) === p.fill) { if (whole) { dry.push([x, y, "cooled_crust"]); continue; } p.set(x, y, "lava"); }
      if (p.at(x, y) === "lava") dry.push([x, y, "cooled_crust"]);
    }
    if (!whole) p.lights.push({ ...px(cx + 22, cy), r: 60 });
    return { p, dry, land: px(cx, cy + 3), boss: px(cx - 1, cy - 1), out: px(cx + 23, cy), mid: px(cx, cy), half: { x: rx * T, y: ry * T } };
  },
  /** The Mumbler's hall: walls, pillars two and two (his rush stops at them), dry flagstones to go quietly on, and four basins
   * of flood that splash. In its back wall the wall of names, and the sluice: shut till he is beaten, then all of it drains. */
  flooded_hall(cols, rows, rand, from) {
    const up = from && from.hall ? 10 : 0, p = paper(cols, rows, "dungeon_wall"), cx = Math.floor(cols / 2), cy = Math.floor((rows - up) / 2) + 2 + up, dry = [], gate = [], top = cy - 10;
    for (let y = top; y <= cy + 9; y++) for (let x = cx - 18; x <= cx + 18; x++) {
      const u = Math.abs(x - cx), v = Math.abs(y - cy), wet = u >= 11 && u <= 16 && v >= 3 && v <= 6 && !(u === 11 && v === 3) && !(u === 16 && v === 6);
      p.set(x, y, wet ? "flooded_floor" : "dungeon_lower_floor"); if (wet) dry.push([x, y, "dungeon_lower_floor"]);
    }
    for (const [dx, dy] of [[-8, -5], [7, -5], [-8, 6], [7, 6]]) for (const k of [0, 1]) p.put(up ? `mossy_column_${1 + ((dx > 0 ? 2 : 0) + (dy > 0 ? 1 : 0) + k * 2) % 3}` : "pillar", cx + dx + k, cy + dy, { solid: true, flip: up && dx > 0 }); // (broken columns with his wall; the same tiles)
    if (!up) p.put("name_wall", cx - 3, top - 1, { solid: true }); // (else it is drawn whole: nothing stands before it)
    if (!up) for (const dx of [-16, -10, 6, 16]) { p.put("gargoyle_spout", cx + dx, top - 1, { solid: true }); }
    for (const dx of [-13, -6, 5]) { p.put("drowned_candles", cx + dx, top, { solid: true }); p.lights.push({ ...px(cx + dx, top), r: 50 }); }
    for (const [dx, dy] of [[-18, -3], [18, -3], [-18, 4], [18, 4], [-9, 9], [9, 9]]) { p.put("drowned_candles", cx + dx, cy + dy, { solid: true }); p.lights.push({ ...px(cx + dx, cy + dy), r: 56 }); }
    close(p, cx - 3, cy + 2);
    if (!up) for (let y = top - 1; y >= top - 5; y--) for (let x = cx + 9; x <= cx + 13; x++) { p.set(x, y, "flooded_floor"); dry.push([x, y, "dungeon_lower_floor"]); gate.push([x, y]); }
    return { p, dry, gate, ...(up ? { hall: { x: cx * T + 8, y: top * T } } : { bars: { x: (cx + 11) * T + 8, y: top * T - 2 } }), land: px(cx - 3, cy + 2), boss: px(cx + 2, cy), out: up ? px(cx, top + 1) : px(cx + 11, top - 3), mid: px(cx, cy), half: { x: 18 * T, y: 10 * T } };
  },
  /** Static's yard: old flags inside the fort's wall, four heaps of junk to stand behind (what he is built from), the gate one
   * came in by in the back wall. `dry`: the piece of the wall that comes down with him. */
  junkyard(cols, rows, rand, from) {
    const up = from && from.hall ? 10 : 0, p = paper(cols, rows, "fort_wall"), cx = Math.floor(cols / 2) - 2, cy = Math.floor((rows - up) / 2) + 1 + up, dry = [], top = cy - 10;
    for (let y = top; y <= cy + 10; y++) for (let x = cx - 17; x <= cx + 17; x++) {
      const u = Math.abs(x - cx), v = Math.abs(y - cy); if (up ? y > cy && u + v > (x < cx ? 19 : 22) : u + v > 22) continue; // (a yard with its corners cut; before the drawn wall it is as wide as its drawn floor, only the heaps in the lower corners are cut off)
      p.set(x, y, u + v > 19 || rand() < 0.04 ? "scorched_floor" : "broken_flags");
    }
    for (let k = 0; k < 4; k++) { const mx = cx + (k % 2 ? 1 : -1) * (12 + rand() * 3), my = cy + (k < 2 ? -1 : 1) * (4 + rand() * 3); for (let y = Math.floor(my - 2); y <= my + 2; y++) for (let x = Math.floor(mx - 3); x <= mx + 3; x++) if (p.at(x, y) !== p.fill && Math.hypot((x - mx) / 1.4, y - my) < 1.8) p.set(x, y, "rubble"); }
    const HEAPS = [[-12, -4, ["jar_cart", "barrel"]], [9, -4, ["signal_horn", "crate"]], [-12, 5, ["crate", "signal_horn"]], [9, 5, ["barrel", "jar_cart"]]], heaps = [];
    for (const [dx, dy, what] of HEAPS) { let x = cx + dx; for (const id of what) { p.put(id, x, cy + dy, { solid: true, flip: dx > 0 }); x += id === "barrel" || id === "crate" ? 1 : 2; } p.put("crate", cx + dx + 1, cy + dy - 1, { solid: true }); heaps.push(px(cx + dx + 1, cy + dy)); }
    for (const [dx, dy, a, b] of [[-7, 1, "crate", "barrel"], [6, 5, "barrel", "crate"], [-1, 7, "crate", "crate"]]) { p.put(a, cx + dx, cy + dy, { solid: true }); p.put(b, cx + dx + 1, cy + dy, { solid: true, flip: true }); } // (three more, further in: something to get behind)
    if (!up) for (const dx of [-14, -8, 8, 14]) p.put("collector_banner", cx + dx, top - 1 + Math.max(0, Math.abs(dx) - 12), { solid: true });
    close(p, cx - 2, cy - 4);
    if (!up) for (let x = cx + 17; x <= cx + 24; x++) for (let y = cy - 1; y <= cy + 2; y++) if (p.at(x, y) === p.fill && !(x > cx + 21 && (y === cy - 1 || y === cy + 2))) dry.push([x, y, "rubble"]);
    return { p, dry, heaps, ...(up ? { hall: { x: cx * T, y: top * T } } : { door: { x: (cx - 2) * T + 8, y: top * T + 4 } }), land: px(cx - 2, cy - 5), boss: px(cx + 3, cy - 1), out: up ? px(cx, top + 1) : px(cx + 22, cy + 1), mid: px(cx, cy + 1), half: { x: 17 * T, y: 10 * T } };
  },
  /** The Si'lat's clearing: the ground round the level's own start (`from.start`), the wrong way round, inside a wood nobody gets
   * through. `gate`: brambles over the real path till she is beaten. The middle is kept plain: her thorns are seen on it. */
  wrong_clearing(cols, rows, rand, from) {
    if (from && from.hall) return drawnClearing(cols, rows);
    const p = paper(cols, rows, "forest_floor"), cx = Math.floor(cols / 2) - 2, cy = Math.floor(rows / 2), rx = 16.4, ry = 11, m = from.map, G = m.advTiles || m.tiles, s = from.start, gate = [], posts = [];
    const a1 = rand() * 6.28, d = (x, y) => { const th = Math.atan2((y - cy) / ry, (x - cx) / rx); return Math.hypot((x - cx) / rx, (y - cy) / ry) / (1 + 0.04 * Math.sin(3 * th + a1)); }, KEEP = new Set(["grass", "moss_grass", "flowers", "dirt"]);
    for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) {
      if (d(x, y) >= 1) continue;
      const sx = s.x - (x - cx + 3), sy = s.y + y - (cy + 2), g = sx >= 0 && sx < cols && sy >= 0 && sy < from.rows ? G[sy * cols + sx] : null;
      p.set(x, y, KEEP.has(g) ? g : "moss_grass");
    }
    const SMALL = /^(bush|bush_flower|stump|stump_mossy|mushroom|boulder|boulder_mossy)$/; let n = 0;
    for (const q of m.props || []) { // what stands round the start stands here too, on its other side
      const x = cx - 3 - (q.x - s.x), y = cy + 2 + q.y - s.y, u = d(x, y);
      if (n < 9 && SMALL.test(q.id) && !q.adv && u > 0.56 && u < 0.92 && p.put(q.id, x, y, { solid: true, flip: !q.flip })) n++;
    }
    for (let k = 0; k < 30 && n < 6; k++) { const th = rand() * 6.28, x = Math.round(cx + Math.cos(th) * rx * 0.78), y = Math.round(cy + Math.sin(th) * ry * 0.78); if (p.put(k % 3 ? "bush" : "stump_mossy", x, y, { solid: true })) n++; }
    close(p, cx - 3, cy + 2);
    for (let x = cx + 12; x <= cx + 25; x++) for (let y = cy - 1; y <= cy + 1; y++) if (p.at(x, y) === p.fill) { p.set(x, y, "dirt"); gate.push([x, y]); }
    const free = (x, y) => p.at(x, y) === p.fill && p.at(x + 1, y) === p.fill && (y < cy || [1, 2, 3].every((k) => p.at(x, y - k) === p.fill && p.at(x + 1, y - k) === p.fill)); // (no crown hangs over the clearing from below)
    for (let y = 1; y < rows - 1; y++) for (let x = 2 + (y % 2) * 2; x < cols - 3; x += 3) if (d(x, y) < 2.5 && rand() < 0.8 && free(x, y)) p.put(rand() < 0.62 ? "tree_willow" : rand() < 0.6 ? "tree_twisted" : "tree_round", x, y, { solid: true, flip: rand() < 0.5 });
    for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) if (p.at(x, y) === p.fill && p.free(x, y) && y > cy && [p.at(x, y - 1), p.at(x, y - 2)].some((g) => g !== p.fill) && rand() < 0.75) p.put("bush", x, y, { solid: true }); // (its lower edge: bushes, no higher)
    const litter = [], far = (x, y) => litter.every((q) => Math.hypot(q.x - x, q.y - y) > (q.id === "ring" ? 46 : 27)); // (low things toward the rim, out of the middle where most of the fight is; none on the path)
    for (let k = 0; k < 700 && litter.length < 46; k++) {
      const th = rand() * 6.28, u = 0.6 + rand() * 0.35, x = (cx + 0.5 + Math.cos(th) * rx * u) * T, y = (cy + 0.5 + Math.sin(th) * ry * u) * T, tx = Math.floor(x / T), ty = Math.floor(y / T), n = litter.length;
      if (!/grass/.test(p.at(tx, ty)) || !p.free(tx, ty) || !far(x, y)) continue;
      litter.push({ id: n < 2 ? "ring" : ["fern", "mushrooms", "roots", "fern", "leaf"][n % 5], v: Math.floor(rand() * 12), x, y });
    }
    p.adv.forEach((g, i) => { if (g === p.fill) posts.push([i % cols, Math.floor(i / cols)]); });
    return { p, gate, posts, litter, land: px(cx - 3, cy + 2), boss: px(cx + 2, cy), out: px(cx + 23, cy), mid: px(cx, cy), half: { x: rx * T, y: ry * T } };
  },
  /** The Blank Page's room: a mine like the one above, drawn whole here. What is rubbed out is only the look of it (`rubs`: three
   * rings of floor, the middle first) and what stood there; the wall stays drawn, so the edge is always seen. */
  white_room(cols, rows, rand) {
    const p = paper(cols, rows, WALL), cx = Math.floor(cols / 2) - 2, cy = Math.floor(rows / 2), rx = 18, ry = 11, rubs = [[], [], []], dry = [], a1 = rand() * 6.28;
    const d = (x, y) => { const th = Math.atan2((y - cy) / ry, (x - cx) / rx); return Math.hypot((x - cx) / rx, (y - cy) / ry) / (1 + 0.03 * Math.sin(3 * th + a1)); }, ringOf = (x, y) => { const q = d(x, y); return q < 0.6 ? 0 : q < 0.8 ? 1 : 2; };
    for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) if (d(x, y) < 1) {
      const boards = (x > cx + 8 && x < cx + 14 && y < cy - 2) || (x < cx - 8 && x > cx - 15 && y > cy + 4);
      p.set(x, y, y === cy + 2 ? "rails" : boards ? "timber_floor" : "cave_floor"); rubs[ringOf(x, y)].push([x, y]);
    }
    for (const [id, dx, dy] of [["timber_prop", -12, -3], ["ore_heap", 11, -4], ["ore_heap", -11, 5], ["timber_prop", 11, 6], ["hook_lantern", -8, -8], ["winch", 6, -9], ["hook_lantern", 15, -3], ["timber_prop", -15, -2], ["mine_cart", -9, 8], ["hook_lantern", 8, 8]]) p.put(id, cx + dx, cy + dy, { solid: true, flip: dx > 0 });
    for (const [dx, dy] of [[-8, -8], [15, -3], [8, 8]]) p.lights.push({ ...px(cx + dx, cy + dy - 1), r: 60 });
    close(p, cx - 4, cy + 2);
    // the way out: the line runs on into a loading bay, boards beside it, and all that belongs to a cart about to leave
    for (let x = cx + 14; x <= cx + 25; x++) for (let y = cy + (x < cx + 17 ? 1 : -1); y <= cy + (x < cx + 17 ? 3 : 4); y++) if (p.at(x, y) === p.fill) dry.push([x, y, y === cy + 2 ? "rails" : y <= cy + 1 && x > cx + 18 ? "timber_floor" : "cave_floor"]);
    const bay = paper(cols, rows, p.fill); bay.shut = [];
    for (let x = cx + 26; x < Math.min(cols - 1, cx + 36); x++) { dry.push([x, cy + 2, "rails"]); bay.shut.push([x, cy + 2]); } // (the line goes on into the rock: the cart's, nobody walks there)
    for (const [id, dx, dy] of [["hook_lantern", 20, -1], ["winch", 21, -1], ["crate", 24, -1], ["hook_lantern", 25, -1], ["ore_heap", 19, 4], ["barrel", 22, 4], ["ore_heap", 24, 4]]) bay.put(id, cx + dx, cy + dy, { solid: true, flip: dx > 22 });
    return { p, dry, bay, rubs, ringOf, land: px(cx - 4, cy + 2), boss: px(cx + 2, cy), out: px(cx + 23, cy + 2), mid: px(cx, cy), half: { x: rx * T, y: ry * T } };
  },
  /** The Word Collector's study: boards, a great carpet of old pages, shelves for walls. The middle is bare (his jars stand round him
   * there); four stacks to stand behind; at the back wall the desk. `dry`: the piece of wall that bursts with his jars. */
  secret_study(cols, rows) {
    const p = paper(cols, rows, "shelf_wall"), cx = Math.floor(cols / 2) - 2, cy = Math.floor(rows / 2), top = cy - 8, dry = [];
    for (let y = top; y <= cy + 11; y++) for (let x = cx - 17; x <= cx + 17; x++) {
      const u = Math.abs(x - cx), v = Math.abs(y - cy - 2); if (u > 15 && (y < top + 2 || y > cy + 9)) continue; // (its corners cut)
      p.set(x, y, u <= 11 && v <= 6 ? "parchment_floor" : "ink_boards");
    }
    for (const [dx, dy, a, b] of [[-11, -2, "tall_clock", "book_stack"], [10, -2, "book_stack", "giant_quill"], [-11, 7, "book_stack", "word_jar"], [10, 7, "word_jar", "book_stack"]]) { p.put(a, cx + dx, cy + dy, { solid: true }); p.put(b, cx + dx + 1, cy + dy, { solid: true }); }
    p.put("study_desk", cx - 7, top + 2, { solid: true }); for (const dx of [-9, -2]) p.put("study_candles", cx + dx, top + 2, { solid: true });
    for (const dx of [-14, -1, 3, 7, 11]) p.put("study_shelf", cx + dx, top, { solid: true });
    for (const [dx, dy] of [[-16, -3], [16, -4], [-16, 4], [16, 5]]) p.put(dx * dy > 0 ? "study_candles" : "word_jar", cx + dx, cy + dy, { solid: true });
    for (const dx of [-9, -3, 3, 9]) p.put("book_stack", cx + dx, cy + 11, { solid: true });
    p.lights.push({ ...px(cx - 5, top + 1), r: 84 });
    for (const [dx, dy] of [[14, -7], [4, -7], [-16, -3], [16, -4], [-16, 4], [16, 5], [-10, 7], [10, 7], [-6, 10], [6, 10]]) p.lights.push({ ...px(cx + dx, cy + dy), r: 56 });
    close(p, cx - 3, cy);
    for (let x = cx + 18; x <= cx + 25; x++) for (let y = cy - 1; y <= cy + 2; y++) if (p.at(x, y) === p.fill && !(x > cx + 22 && (y === cy - 1 || y === cy + 2))) dry.push([x, y, "ink_boards"]);
    return { p, dry, land: px(cx - 3, cy), boss: px(cx + 2, cy + 1), out: px(cx + 23, cy + 1), mid: px(cx, cy + 1), half: { x: 17 * T, y: 9 * T } };
  },
  /** El Testigo's court: paving as wide as the court before the temple, cut into the canyon's rock, bare but for its corners. In the
   * back wall the old door, shut till it is beaten (`gate`). */
  witness_court(cols, rows, rand, from) {
    if (from && from.hall) return drawnCourt(cols, rows);
    const p = paper(cols, rows, "dungeon_wall"), cx = Math.floor(cols / 2), cy = Math.floor(rows / 2) + 2, top = cy - 8, gate = [];
    for (let y = top; y <= cy + 8; y++) for (let x = cx - 16; x <= cx + 15; x++) p.set(x, y, "court_flags");
    for (const [dx, dy] of [[-15, -7], [14, -7], [-15, 0], [14, 0], [-15, 7], [14, 7]]) p.put("carved_post", cx + dx, cy + dy, { solid: true });
    close(p, cx, cy + 4);
    for (let y = top - 3; y < top; y++) for (let x = cx - 1; x <= cx + 1; x++) { p.set(x, y, "court_flags"); gate.push([x, y]); }
    return { p, gate, door: null, courtDoor: { x: cx * T + 8, y: top * T }, land: px(cx + 4, cy + 4), boss: px(cx, cy), out: px(cx, top - 1), mid: px(cx, cy), half: { x: 16 * T, y: 8.5 * T } };
  },
  /** The lake under High pass: a shore of snow in a cave, the dark water along its back, four pillars of ice to stand behind. */
  ice_lake(cols, rows, rand) {
    const p = paper(cols, rows, WALL), cx = Math.floor(cols / 2), cy = Math.floor(rows / 2) + 1, rx = 19, ry = 12.6, a1 = rand() * 6.28, a2 = rand() * 6.28;
    const shore = (x) => cy - 7 + Math.round(Math.sin(x * 0.42 + a1) * 0.8 + ((x - cx) / 13) ** 2 * -2);
    for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) {
      const th = Math.atan2((y - cy) / ry, (x - cx) / rx), d = Math.hypot((x - cx) / rx, (y - cy) / ry) / (1 + 0.03 * Math.sin(3 * th + a1) + 0.02 * Math.sin(5 * th + a2)); if (d >= 1) continue;
      const s = shore(x); p.set(x, y, y < s - 1 ? "deep_water" : y < s ? "shallows" : "snow");
    }
    for (let k = 0; k < 6; k++) { // bare ground here and there, off the middle
      const th = 0.3 + rand() * 2.5, mx = cx + Math.cos(th) * rx * 0.66, my = cy + Math.sin(th) * ry * 0.66;
      for (let y = Math.floor(my - 2); y <= my + 2; y++) for (let x = Math.floor(mx - 3); x <= mx + 3; x++) if (p.at(x, y) === "snow" && Math.hypot((x - mx) / 1.5, y - my) < 1.7) p.set(x, y, "bare_ground");
    }
    for (const [dx, dy] of [[-10, -3], [9, -3], [-11, 6], [9, 6]]) p.put("ice_pillar", cx + dx, cy + dy, { solid: true, flip: dx > 0 });
    for (const [dx, dy] of [[-15, 2], [15, 2], [-5, 10], [6, 10]]) p.put("snow_boulder", cx + dx, cy + dy, { solid: true });
    close(p, cx, cy + 2);
    for (let y = 1; y < rows; y++) for (let x = 1; x < cols; x++) if (/water|shallows/.test(p.at(x, y) || "")) p.lights.push(...((x + y * 3) % 23 ? [] : [{ ...px(x, y), r: 56 }]));
    return { p, land: px(cx - 3, shore(cx - 3) + 4), rise: px(cx + 1, shore(cx + 1) - 1), boss: px(cx, cy - 1), out: px(cx + 13, cy + 2), mid: px(cx, cy + 2), half: { x: rx * T, y: ry * T } };
  },
  /** Over the top: snow between frosted trees. */
  pass_road: (cols, rows, rand, on) => road(cols, rows, rand, { on, fill: WALL, ground: "snow", path: "bare_ground", under: null, stands: ["snow_rock", "frost_sapling", "snow_cairn", "frost_pine", "snow_boulder", "frost_brush", "pass_post"], most: 14 }),
  /** The same, up out of the cleft in the ice. */
  ice_road: (cols, rows, rand, on) => road(cols, rows, rand, { on, fill: WALL, ground: "snow", path: "bare_ground", under: null, hill: HILLS.cleft, stands: ["snow_rock", "frost_sapling", "snow_cairn", "frost_pine", "snow_boulder", "frost_brush", "pass_post"], most: 14 }),
  /** The canyon beyond: red earth between its walls. */
  canyon_road: (cols, rows, rand, on) => road(cols, rows, rand, { on, fill: "dungeon_wall", ground: "red_earth", path: "court_flags", under: null, stands: ["red_boulder", "sage_brush", "hoodoo", "red_rock_low", "dry_brush", "carved_post", "red_rock_big"], most: 10, even: 4 }),
  /** The same, out of the carved door in the red rock. */
  outcrop_road: (cols, rows, rand, on) => road(cols, rows, rand, { on, fill: "dungeon_wall", ground: "red_earth", path: "court_flags", under: null, hill: HILLS.outcrop, stands: ["red_boulder", "sage_brush", "hoodoo", "red_rock_low", "dry_brush", "carved_post", "red_rock_big"], most: 10, even: 4 }),
  /** Along the brook under the falls: moss and willows, water on every side. */
  brook_road: (cols, rows, rand, on) => road(cols, rows, rand, { on, fill: "deep_water", rim: "shallows", ground: "moss_grass", path: "dirt", under: null, stands: ["tree_willow", "stump_mossy", "bush_flower", "tree_round", "boulder_mossy", "bush", "tree_willow"], most: 14 }),
  /** The same, out of the ring of roots between two willows. */
  willow_road: (cols, rows, rand, on) => road(cols, rows, rand, { on, fill: "deep_water", rim: "shallows", ground: "moss_grass", path: "dirt", under: null, hill: HILLS.willow, stands: ["tree_willow", "stump_mossy", "bush_flower", "tree_round", "boulder_mossy", "bush", "tree_willow"], most: 14 }),
  /** Outside the mine: the bank its carts are tipped on. */
  tip_road: (cols, rows, rand, on) => road(cols, rows, rand, { on, fill: WALL, ground: "grass", path: "timber_floor", under: ["grass"], stands: ["ore_heap", "mine_cart", "crag", "winch", "ore_heap", "hook_lantern", "bent_pine"], most: 16 }),
  /** Down the crater's outside in the evening: ash between black rocks. */
  ash_road: (cols, rows, rand, on) => road(cols, rows, rand, { on, fill: WALL, ground: "ash", path: "cooled_crust", under: ["ash"], stands: ["crag", "charred_shrub", "basin_rim", "jar_stack", "charred_shrub", "crag", "kiln"], most: 18 }),
  /** Where the drain comes out: a green bank with the river on every side. */
  river_road: (cols, rows, rand, on) => road(cols, rows, rand, { on, fill: "deep_water", rim: "shallows", ground: "grass", path: "cobbles", under: ["grass"], bank: { brook: "river_stones" }, stands: ["bent_pine", "crag", "cairn", "bent_pine", "blue_caps"], most: 14 }),
  /** The same, out of the drain with the moss over it. */
  drain_road: (cols, rows, rand, on) => road(cols, rows, rand, { on, fill: "deep_water", rim: "shallows", ground: "grass", path: "cobbles", under: ["grass"], hill: HILLS.drain, stands: ["bent_pine", "crag", "cairn", "bent_pine", "blue_caps"], most: 14 }),
  /** Behind the fort: what is left of its outer yard, the wall on both sides. */
  signal_road: (cols, rows, rand, on) => road(cols, rows, rand, { on, fill: "fort_wall", ground: "grass", path: "broken_flags", under: null, stands: ["collector_banner", "straw_target", "signal_horn", "jar_cart", "broken_gate", "straw_target"], most: 14 }),
  /** The same, out of the ruined wall with his things in its rubble. */
  ruin_road: (cols, rows, rand, on) => road(cols, rows, rand, { on, fill: "fort_wall", ground: "grass", path: "broken_flags", under: null, hill: HILLS.ruin, stands: ["collector_banner", "straw_target", "signal_horn", "jar_cart", "broken_gate", "straw_target"], most: 14 }),
  /** The road over the hill: a green shelf between rocks, out of a hole in the ground. */
  /** The same, out of a hillside full of crystals: one drawing, nothing heaped out of tiles. */
  cleft_road: (cols, rows, rand, on) => road(cols, rows, rand, { on, fill: WALL, ground: "grass", path: "dirt", under: ["grass"], hill: HILLS.geode, stands: ["crag", "bent_pine", "blue_caps", "bent_pine", "cairn", "crag", "blue_caps"] }),
  hill_road: (cols, rows, rand, on) => road(cols, rows, rand, { on, fill: WALL, ground: "grass", path: "dirt", under: ["grass"], stands: ["crag", "bent_pine", "blue_caps", "bent_pine", "cairn", "crag", "blue_caps"] }),
  /** Round the tarn after the storm: heather, cairns and bent pines, the water on every side. */
  tarn_road: (cols, rows, rand, on) => road(cols, rows, rand, { on, fill: "deep_water", rim: "tarn_shallows", ground: "heather", path: "dirt", under: ["heather"], inland: 3, stands: ["cairn", "bent_pine", "watchtower_ruin", "bent_pine", "cairn", "crag"], most: 14 }),
  /** The causeway out of the marsh: boards over wet ground, black water on every side. */
  marsh_road: (cols, rows, rand, on) => road(cols, rows, rand, { on, fill: "black_water", rim: "black_shallows", ground: "marsh", path: "boardwalk", under: null, stands: ["blue_caps", "standing_stone", "blue_caps", "broken_arch", "blue_caps", "standing_stone"], most: 14 }),
  /** The same behind the island as it is drawn: the arch stands in the shallows of a bay, its planks run on into the causeway. */
  marsh_gate_road: (cols, rows, rand, on) => road(cols, rows, rand, { on, fill: "black_water", rim: "black_shallows", ground: "marsh", path: "boardwalk", under: null, inland: 5, bay: true, stands: ["blue_caps", "standing_stone", "blue_caps", "broken_arch", "blue_caps", "standing_stone"], most: 14 }),
  /** The long spit: sand between two seas, what the tide left lying on it. */
  spit_road: (cols, rows, rand, on) => road(cols, rows, rand, { on, fill: "deep_water", rim: "shallows", ground: "sand", path: "shingle", under: ["sand"], stands: ["driftwood_arch", "wreck_rock", "mooring_post", "rowboat", "net_pole", "gull_nest", "lobster_pot"], most: 14 }),
};
/** The outsides that are one drawing each (adventure/things/): `up`: how many rows over the road its mouth lies, `land`: how many rows
 * under the mouth one arrives, `solid`: where its stone stands, [row from its mouth, first and last tile from its middle]. The rows over
 * the first are free: whoever walks there is behind it. */
export const HILLS = {
  geode: { up: 3, land: 1, solid: [[-5, -4, 4], [-4, -5, 5], [-3, -6, 6], [-2, -6, 7], [-1, -6, 7], [0, -6, 8], [1, -4, -3], [1, 2, 7], [2, 2, 4]] },
  ruin: { up: 5, land: 2, solid: [[-3, -4, 4], [-2, -5, 4], [-1, -6, 5], [0, -6, 6], [1, -5, -2], [1, 2, 6], [2, -4, -3], [2, 3, 4]] }, // (one comes out over its rubble)
  outcrop: { up: 4, land: 2, solid: [[-4, -4, 5], [-3, -4, 5], [-2, -5, 6], [-1, -5, 7], [0, -5, 7], [1, -4, -3], [1, 2, 6], [2, 2, 6], [3, 4, 4]] }, // (before both leaves of its door, never through one)
  drain: { up: 5, land: 2, solid: [[-4, -4, 3], [-3, -5, 5], [-2, -6, 5], [-1, -5, 6], [0, -5, 7], [1, -4, -3], [1, 2, 8], [2, 2, 8], [3, 5, 7]] },
  willow: { up: 5, land: 2, solid: [[-4, -4, 5], [-3, -5, 5], [-2, -5, 5], [-1, -4, 4], [0, -4, 4], [1, -5, -2], [1, 2, 4], [2, -5, -2], [2, 2, 5], [3, -4, -2], [3, 2, 3]] }, // (the path runs in between its roots)
  cleft: { up: 3, land: 1, solid: [[-5, -3, 4], [-4, -5, 5], [-3, -5, 6], [-2, -5, 8], [-1, -4, 8], [0, -4, 7]] },
};
/** A road out: a shelf of `ground` in the middle of `fill`, a way of `path` from where one arrives, past a fire and a flat place
 * kept for a shop, to a fork. `rim`: the ground's outermost tiles; `stands`: what stands about on it, `most` of them. */
function road(cols, rows, rand, { fill, rim = null, ground, path, under, stands, most = 20, even = 1, on = false, bank = null, inland = 0, bay = false, hill = null }) { // (`even`: its edges run straight for so many tiles)
  const p = paper(cols, rows, fill), cx = Math.floor(cols / 2), my = 12, x0 = cx - 20, x1 = cx + (on ? 19 : 22), bx = cx + WR.LANE.col; // (`on`: one wagon waits, and the road goes on past it: wagonride.js)
  const w1 = rand() * 6.28, w2 = rand() * 6.28;
  for (let x1st = x0; x1st <= x1; x1st++) {
    const x = x0 + Math.floor((x1st - x0) / even) * even, wide = Math.min(1, (x - x0 + 1) / 5, (x1 - x + 1) / 4), up = my - Math.round((9.4 + Math.sin(x * 0.45 + w1)) * Math.sqrt(wide)), down = my + Math.round((8.6 + Math.sin(x * 0.4 + w2)) * Math.sqrt(wide));
    for (let y = Math.max(1, up, on ? WR.shoreAt(x1st, bx) : 0); y <= Math.min(rows - 2, down); y++) p.set(x1st, y, ground);
  }
  const spots = { one: [[cx + 16, my]], two: [[cx + 14, 6], [cx + 14, 17]], three: [[cx + 11, 5], [cx + 11, 18], [cx + 18, my]], four: [[cx + 11, 5], [cx + 11, 18], [cx + 18, my], [cx, 19]] };
  if (on) spots.one = [[bx - 0.5, WR.LANE.row]];
  const ways = on ? [[x0 + 2, my, bx - 0.5, my], [bx - 0.5, my, bx - 0.5, WR.LANE.row]] : [[x0 + 2, my, cx + 5, my], [cx + 5, my, cx + 18, my], [cx + 5, my, cx + 14, 6], [cx + 5, my, cx + 14, 17]];
  const near = (x, y, list) => Math.min(...list.map(([ax, ay, bx, by]) => { const L = (bx - ax) ** 2 + (by - ay) ** 2, k = L ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L)) : 0; return Math.hypot(x - ax - k * (bx - ax), y - ay - k * (by - ay)); }));
  const deck = fill === "deep_water" ? "bridge" : fill === "black_water" ? "boardwalk" : null; // (over water the road is planks)
  const hx = x0 + (bank ? 6 : hill ? 9 : 2 + inland); // (`bank`: one comes out of a bank of earth, well on land, not at the strip's very end; `inland`: so many tiles from it)
  if (inland) ways[0][0] = hx + 1;
  if (hill) { ways[0][0] = hx; for (const [dy, l, r] of hill.solid) for (let x = hx + l; x <= hx + r; x++) p.taken.add((my - hill.up + dy) * cols + x); }
  if (bay) for (let y = 1; y <= my - 4; y++) for (let x = x0 - 1; x <= hx + 6 - (y > my - 5 ? 1 : 0); x++) p.set(x, y, fill); // (`bay`: open water behind what one comes out of)
  if (bank) { ways[0][0] = bank.brook ? hx + 2 : hx; [[-1, 2], [-3, 3], [-4, 4], [-4, 5], [-3, 5]].forEach(([l, r], k) => { for (let x = hx + l; x <= hx + r; x++) p.set(x, my - 6 + k, WALL, under); }); if (bank.brook) for (let x = x0 - 1; x <= hx; x++) p.set(x, my - 1, bank.brook, under); }
  const fire = hill ? [cx - 1, my - 4] : bank ? [cx - 7, my - 4] : bay ? [cx - 6, my - 4] : [cx - 9, my - 4], shop = [hill ? cx + 5 : cx - 1, my - 4], chests = [[cx - 14, my + 4], [cx - 11, my + 5], [cx - 8, my + 4], [cx - 5, my + 5], bank || inland || hill ? [cx - 2, my + 4] : [cx - 14, my - 4]];
  p.ways = ways;
  p.road = (forks) => { // (laid once it is known how many roads there are)
    const lines = on ? [ways[0]] : [ways[0], ...forks.map(([fx, fy]) => [cx + 5, my, fx, fy])]; if (bay || hill) lines.push([hx, my - (hill ? hill.up : 2), hx, my]); // (its planks run on into the road)
    for (let y = 1; y < rows - 1; y++) for (let x = x0; x <= x1; x++) if (p.at(x, y) !== fill && near(x, y, lines) < 1.35 && !(bay && y === my - 2 && x !== hx) && !(bay && x <= hx && y !== my - 2 && y !== my - 1 && !(x === hx && y === my)) && !(bay && y < my - 2 && x < hx + 5)) p.set(x, y, path, under); // (`bay`: its end goes back in steps, or its outermost planks would lie across)
    if (on) for (const x of WR.laneCols(bx)) for (let y = 0; y <= my; y++) p.set(x, y, deck && y <= WR.LANE.mouth ? deck : path, deck && y <= WR.LANE.mouth ? null : under);
  };
  if (fill === WALL) for (let i = 0; i < p.adv.length; i++) if (p.adv[i] === fill) p.under[i] = under; // (the ground runs on under the rocks' ragged edge)
  const keep = [...spots.four, ...spots.two, ...spots.one, fire, shop, ...chests];
  const signs = [...spots.four, ...spots.two, ...spots.one]; // (nothing stands where a road's word is written, over its signpost)
  const clear = (x, y, w) => { if (hill && x + w >= hx - 9 && x <= hx + 10 && y <= my + 2) return false; for (let k = -1; k <= w; k++) { if (near(x + k, y, ways) < 3.2 || p.at(x + k, y) !== ground || p.at(x + k, y + 1) !== ground) return false; if (keep.some(([kx, ky]) => Math.abs(kx - x - k) < 4 && Math.abs(ky - y) < 3) || signs.some(([kx, ky]) => Math.abs(kx - x - k) < 5 && y > ky - 8 && y < ky + 3)) return false; } return true; };
  const stood = inland ? [[hx, my - 1], [hx, my - 4]] : [];
  if (inland) for (const [id, x, y] of bay ? [["reeds", hx - 5, my - 2], ["reeds", hx + 5, my - 2], ["reeds", hx - 4, my], ["blue_caps", hx - 3, my + 2]] : [["blue_caps", hx - 3, my + 1], ["crag", hx - 3, my - 2]]) if (p.at(x, y) === ground && p.put(id, x, y, { solid: true })) stood.push([x, y]); // (it lies among things)
  if (bank) for (const [id, x, y, flip] of [["bush", hx - 3, my - 6], ["bush", hx + 4, my - 6, true], ["boulder_mossy", hx + 6, my - 2], ["boulder_mossy", hx - 4, my - 2, true], ["reeds", x0, my + 1], ["reeds", x0 + 1, my - 3, true], ["reeds", x0 + 2, my + 3]]) if (p.at(x, y) !== fill && p.put(id, x, y, { solid: true, flip: !!flip })) stood.push([x, y]); // (what grows and lies about it hides where it begins)
  for (let k = 0, tries = 0; k < most && tries < 260; tries++) {
    const id = stands[k % stands.length], x = x0 + 1 + Math.floor(rand() * (x1 - x0 - 2)), y = 3 + Math.floor(rand() * (rows - 6)), w = footOf(id);
    if (!clear(x, y, w) || stood.some(([sx, sy]) => Math.abs(sx - x) < 3 && Math.abs(sy - y) < 3)) continue; // (never two so close that a pocket forms between them)
    if (p.put(id, x, y, { flip: rand() < 0.5 })) { stood.push([x, y]); k++; }
  }
  close(p, hx + 3, my);
  if (rim) for (const i of p.adv.map((g, k) => (g === ground && [1, -1, cols, -cols].some((d) => p.adv[k + d] === fill) ? k : -1)).filter((k) => k >= 0)) if (!p.taken.has(i)) p.adv[i] = rim;
  const P = ([x, y]) => px(x, y);
  return { p, ...(on ? { beyond: WR.beyond({ bx, cols, ground, path, under, deck, rim }), shut: WR.tilesOf(bx) } : {}), land: bank ? px(hx, my) : hill ? px(hx, my - hill.up + hill.land) : bay ? px(hx + 1, my - 1) : px(hx + 3, my), /* (on the arch's own planks: all of it is seen) */ fire: P(fire), shop: P(shop), chests: chests.map(P), ...(hill ? { solid: hill.solid } : {}), hole: bank || hill ? { x: hx * T + 8, y: (my - (hill ? hill.up - 1 : 1)) * T - 5 } : px(hx, bay ? my - 2 : my),
    forks: [spots.one, spots.two, spots.three, spots.four].map((l) => l.map(P)), lay: (n) => p.road(n === 4 ? spots.four : n === 3 ? spots.three : n === 2 ? spots.two : spots.one) };
}

/** Cíbola's rock has levels and tall faces of its own (advcanyon.js KIND): the rows under it get theirs. */
function canyonRows(a, from) {
  const map = a.map, C = map.canyon, cols = map.cols, G = map.advTiles, n = cols * map.rows; if (!C) return;
  const kind = new Uint8Array(n).fill(KIND.top), open = (i) => i < n && G[i] !== "dungeon_wall" && G[i] !== WALL;
  kind.set(C.kind.subarray ? C.kind.subarray(0, from * cols) : C.kind.slice(0, from * cols));
  for (let i = from * cols; i < n; i++) kind[i] = open(i) ? KIND.open : [1, 2, 3].some((k) => open(i + k * cols)) ? KIND.face : KIND.top;
  map.canyon = { ...C, kind };
  if (a.high && a.high.level && a.high.level.length < n) { const lv = new a.high.level.constructor(n); if (Array.isArray(lv)) lv.fill(0); a.high.level.forEach((v, i) => { lv[i] = v; }); a.high.level = lv; }
}
/** One room put under the sheet `map`: every list with one entry a tile grows (new lists, never the old ones changed).
 * Returns its first row. Between it and what was last a band of wall, whose rows next to the room look like what lies round
 * it (PAD). `join`: no band: the room is the last map going on, past its old edge. `hidden`: laid as what lies round it, for
 * now (ebb). `ground`: battlemap.js. */
function lay(map, room, ground, { join = false, hidden = false, foot = 0, above = WALL } = {}) {
  const { p } = room, cols = map.cols, n = cols * map.rows, head = join ? 0 : BAND, y0 = map.rows + head, more = cols * (p.rows + foot);
  const known = (g) => !!(ground.TERRAIN && ground.TERRAIN[g]), show = (g) => (known(g) || !GROUND[g] ? g : GROUND[g].stand);
  const fit = (list) => [...list, ...new Array(cols * foot).fill(null)], band = Array.from({ length: cols * head }, (_, i) => (i < cols * PAD ? above : i >= cols * (head - PAD) ? p.fill : WALL));
  const blank = new Array(more).fill(p.fill), adv = hidden ? blank : [...p.adv, ...new Array(cols * foot).fill(p.fill)];
  const { propTiles, props } = propsOf(room, cols, y0, ground);
  const parts = { tiles: adv.map(show), advTiles: adv, ...(hidden ? {} : { propTiles: fit(propTiles), under: fit(p.under) }) };
  for (const key of Object.keys(map)) { // (`tiles` first of all; any other list with one entry a tile gets nothing in the new rows)
    const list = map[key];
    if (!Array.isArray(list) || list.length !== n || key === "props" || key === "decals" || key === "advProps") continue;
    map[key] = [...list, ...(key === "tiles" ? band.map(show) : key === "advTiles" ? band : new Array(cols * head).fill(null)), ...(parts[key] || new Array(more).fill(null))];
  }
  if (!hidden) stand(map, props);
  const floors = map.floors || [{ y0: 0, rows: map.rows }];
  map.floors = join ? [...floors.slice(0, -1), { ...floors[floors.length - 1], rows: floors[floors.length - 1].rows + p.rows + foot }] : [...floors, { y0: y0 - PAD, rows: p.rows + 2 * PAD }];
  map.rows = y0 + p.rows + foot;
  map.height = map.rows * T;
  return y0;
}
function propsOf(room, cols, y0, ground) {
  const { p } = room, propTiles = new Array(cols * p.rows).fill(null), props = [];
  for (const q of p.props) {
    const real = !!(ground.PROPS && ground.PROPS[q.id]), id = real || !AREA_PROPS[q.id] ? q.id : AREA_PROPS[q.id].stand;
    for (let k = 0; k < q.w; k++) propTiles[q.y * cols + q.x + k] = id;
    props.push({ id, x: q.x, y: q.y + y0, w: q.w, flip: q.flip, ...(AREA_PROPS[q.id] ? { adv: q.id } : {}), ...(q.solid ? { solid: true } : AREA_PROPS[q.id] && AREA_PROPS[q.id].breaks ? { breaks: AREA_PROPS[q.id].breaks } : {}) });
  }
  for (const [x, y] of [...(room.gate || []), ...(room.posts || [])]) propTiles[y * cols + x] = "pillar"; // (nothing is drawn for it but the smoke, bossplace-draw.js)
  return { propTiles, props };
}
function stand(map, props) { map.props = [...(map.props || []), ...props]; if (Array.isArray(map.advProps)) map.advProps = [...map.advProps, ...props]; }
/** Tiles changed for good: [[index, ground]]. Nobody else's list is touched; the ways across are worked out anew. */
function change(a, list) {
  const map = a.map, G = a.ground, show = (g) => ((G.TERRAIN && G.TERRAIN[g]) || !GROUND[g] ? g : GROUND[g].stand);
  for (const [i, g] of list) { map.tiles[i] = show(g); if (map.advTiles) map.advTiles[i] = g; if (Array.isArray(map.under)) map.under[i] = null; }
  map.propTiles = (map.propTiles || new Array(map.tiles.length).fill(null)).slice(); // (battlemap.js regionsOf keeps what it worked out by this list)
}
/** The screen keeps the ground as one picture: painted again. */
const repaint = (at) => ({ kind: "terrain-change", tiles: [], terrain: null, x: at.x, y: at.y });

/** The road's dirt, once it is known how many roads there are: the same tiles painted again. */
function pave(map, room, y0, n, ground) {
  room.lay(n);
  const show = (g) => ((ground.TERRAIN && ground.TERRAIN[g]) || !GROUND[g] ? g : GROUND[g].stand), at = y0 * map.cols;
  room.p.adv.forEach((g, i) => { map.tiles[at + i] = show(g); if (map.advTiles) map.advTiles[at + i] = g; if (Array.isArray(map.under)) map.under[at + i] = room.p.under[i]; });
  if (!room.beyond) return;
  for (const [x, y, g, u] of room.beyond) { const i = (y0 + y) * map.cols + x; map.tiles[i] = show(g); if (map.advTiles) map.advTiles[i] = g; if (Array.isArray(map.under)) map.under[i] = u; }
  map.propTiles = map.propTiles.slice(); for (const [x, y] of [...room.shut, ...room.beyond]) map.propTiles[(y0 + y) * map.cols + x] = "pillar"; // (the wagon stands in it, and nobody swims to the other shore: nothing is drawn for these)
}
/** What stops the way out is gone: smoke or bars out of the way (`gate`), and ground that turned into other ground (`dry`). */
export function openGate(a) {
  const p = a.place, g = p.arena.gate || [], dry = p.arena.dry || [];
  if (!(g.length + dry.length) || p.gateOpen) return false;
  p.gateOpen = true;
  if (dry.length) change(a, dry.map(([x, y, to]) => [(y + p.ya) * a.map.cols + x, to]));
  a.map.propTiles = a.map.propTiles.slice();
  for (const [x, y] of g) a.map.propTiles[(y + p.ya) * a.map.cols + x] = null;
  if (p.arena.bay) { // (what stands round the way out, never on anybody or on what lies there)
    const cols = a.map.cols, near = [...a.inst.mine, ...a.drops.filter((d) => !d.gone), ...a.things.filter((t) => t.kind !== "way_out")];
    const free = p.arena.bay.props.filter((q) => !near.some((o) => Math.abs(o.x - (q.x + q.w / 2) * T) < q.w * 8 + 20 && Math.abs(o.y - (q.y + p.ya) * T - 8) < 26));
    const { propTiles, props } = propsOf({ p: { ...p.arena.bay, props: free } }, cols, p.ya, a.ground);
    propTiles.forEach((id, i) => { if (id) a.map.propTiles[p.ya * cols + i] = id; });
    for (const [x, y] of p.arena.bay.shut) a.map.propTiles[(y + p.ya) * cols + x] = "pillar"; // (nothing is drawn for it)
    stand(a.map, props);
  }
  return true;
}
/** The tide draws back: the seabed and the way down to it lie bare. */
export function ebb(a) {
  const p = a.place, map = a.map, cols = map.cols, at = p.ya * cols, floor = p.arena.p;
  if (!p.arena.rings || p.ebbed) return false;
  p.ebbed = true;
  const list = [];
  if (p.joined) floor.adv.forEach((g, i) => { if (g !== floor.fill) list.push([at + i, g]); });
  for (const i of p.path) list.push([i, p.walks && SEA.onLine(p.line, p.sea, { x: (i % cols) * T + 8, y: Math.floor(i / cols) * T + 8 }).off < 24 ? "sand" : "wet_sand"]); // (one walks it oneself: its middle is bright, dry sand)
  change(a, list);
  if (!p.joined) return true; // (its room lay ready)
  const { propTiles, props } = propsOf(p.arena, cols, p.ya, a.ground);
  propTiles.forEach((id, i) => { if (id) map.propTiles[at + i] = id; });
  stand(map, props);
  return true;
}
/** The sea comes back behind the player: the way down is as it was. */
/** Is the sea over this spot of the island now (its second half)? What lies there isn't seen then. */
const drowned = (a, q) => { const t = a.hazard && a.hazard.parts.tide; return !!(t && t.state === "flood" && t.low.has(Math.floor(q.y / T) * a.map.cols + Math.floor(q.x / T))); };
function closeBehind(a) { const p = a.place; if (!p.path || p.shutBehind) return false; p.shutBehind = true; change(a, p.path.map((i, k) => [i, p.was[k]])); return true; }
/** Its way in stands on dry sand from where the open sea runs straight out to the map's edge, to the south or the north (the
 * shore's sea lies on one side or the other): {x, y, tx, ty, dir}, the nearest such spot to where the Waystone was; null, none. */
function bySea(a, way, sol = null) {
  const map = a.map, cols = map.cols, G = map.advTiles || map.tiles, dry = /^(sand|wet_sand|shingle)$/, sea = /^(deep_water|shallows|kelp_bed|rock_pool|wet_sand|sand|shingle|mud)$/, end = floorEnd(map);
  const got = reachable(cols, map.rows, T, (x, y) => a.ground.canStand(map, x, y, walker), a.inst.starts.me), prop = (i) => !!(map.propTiles && map.propTiles[i]);
  const tight = (tx, ty) => { let n = 0; for (let y = ty + 1; y <= ty + ROOM; y++) for (let x = tx - 3; x <= tx + 3; x++) if (!got[y * cols + x] && !prop(y * cols + x)) n++; return a.walkIn ? n : 0; }; // (room before it: ROOM)
  const all = [];
  for (const dir of [1, -1]) for (let ty = 4; ty < end - 5; ty++) for (let tx = 4; tx < cols - 4; tx++) {
    let ok = true;
    for (let y = ty - 1; y <= ty + 1 && ok; y++) for (let x = tx - (y === ty ? 2 : 1); x <= tx + (y === ty ? 2 : 1) && ok; x++) { const i = y * cols + x; ok = !!got[i] && !prop(i) && ((y - ty) * dir > 0 || dry.test(G[i])); }
    if (!ok) continue;
    let deep = 0, wet = 0;
    for (let k = 2, y = ty + dir * 2; y >= 0 && y < end && ok; k++, y += dir) {
      const g = G[y * cols + tx]; if (g === "deep_water") deep++; if (!wet && /water|shallows/.test(g)) wet = k;
      for (let x = tx - 1; x <= tx + 1 && ok; x++) ok = sea.test(G[y * cols + x]) && !prop(y * cols + x);
    }
    const q = { x: tx * T + 8, y: ty * T + 12 };
    if (!ok || deep < 4 || wet > 6 || dist(q, a.inst.starts.me) < 200 || a.things.some((t) => t !== way && dist(t, q) < 40)) continue;
    const d = dist(q, way) + (dir < 0 ? 400 : 0) + tight(tx, ty) * 12 + (a.things.some((t) => t !== way && !t.open && dist(t, q) < 130) ? 200 : 0); // (to the south the seabed can be the map itself going on; and with nothing beside it, whose own line would talk over its warning)
    all.push({ ...q, tx, ty, dir, d });
  }
  all.sort((m, n) => m.d - n.d); if (!a.walkIn || !Array.isArray(sol)) return all[0] || null;
  return all.slice(0, 40).filter((q, k) => k % 4 === 0).find((q) => !narrows(a, sol, q.tx, q.ty)) || all[0] || null; // (nor in the widest creature's way)
}
const floorEnd = (map) => (map.floors ? map.floors[0].y0 + map.floors[0].rows : map.rows);
/** The bare way: its tiles, and the line one runs down. Joined to the seabed (`p.joined`) it is one line, `line`. Else it runs
 * `RUN` tiles out from the bell, and goes on in the seabed's own room (`line2`) from the side one came from: the spray hides
 * the step between (bossplace-draw.js). */
const RUN = 11;
function pathDown(a, spot) {
  const p = a.place, cols = a.map.cols, G = a.map.advTiles || a.map.tiles, [cx, cy] = p.arena.mids, land = down(p.arena.land, p.ya), out = new Set();
  const fromTop = spot.dir > 0, gate = { x: cx * T + 8, y: (p.ya + (fromTop ? cy - 9 : cy + 9)) * T + 8 };
  const at = (q) => {
    for (let y = Math.floor((q.y - 34) / T); y <= (q.y + 34) / T; y++) for (let x = Math.floor((q.x - 41) / T); x <= (q.x + 41) / T; x++) {
      const i = y * cols + x, room = y >= p.ya && y < p.ya + p.arena.p.rows;
      if (x < 0 || x >= cols || y < 0 || y >= p.yr - 1 || Math.hypot((x * T + 8 - q.x) / 1.2, y * T + 8 - q.y) > 34) continue;
      if (!room && y < p.h0 / T && (y - spot.ty) * spot.dir <= 1) continue; // (the beach stays as it is)
      const own = room ? p.arena.p.adv[i - p.ya * cols] : null; if (/water|shallows|kelp|pool/.test(G[i] || "") && (!room || own === p.arena.p.fill || (p.walks && p.joined && /water|shallows/.test(own)))) out.add(i); // (walked: over the island's own shallows too)
    }
  };
  const lay2 = (u, v) => { const n = Math.ceil(dist(u, v) / 8); for (let q = 0; q <= n; q++) at({ x: u.x + ((v.x - u.x) * q) / n, y: u.y + ((v.y - u.y) * q) / n }); };
  const side = { x: spot.x + (cx * T > spot.x ? 50 : -50), y: spot.y + spot.dir * 14 }; // (past the bell, not through it)
  if (p.joined) {
    const edge = { x: spot.x, y: (p.ya - 1) * T };
    p.line = [side, edge, gate, land]; lay2(side, edge); lay2(edge, gate); if (p.walks) lay2(gate, land); // (prototype tide_walk: all the way to the island's own sand)
  } else {
    const far = { x: spot.x, y: Math.max(20, Math.min(p.h0 - 20, spot.y + spot.dir * RUN * T)) }, rim = { x: gate.x, y: (fromTop ? p.ya + 1 : p.ya + p.arena.p.rows - 2) * T + 8 };
    p.line = [side, far]; p.line2 = [rim, gate, land]; lay2(side, far); lay2(rim, gate);
  }
  p.path = [...out]; p.was = p.path.map((i) => { const own = p.joined && i >= p.ya * cols ? p.arena.p.adv[i - p.ya * cols] : null; return own && own !== p.arena.p.fill ? own : G[i]; });
  const all = new Map(p.path.map((i, k) => [i, p.was[k]])); // (the sea as it is drawn while it goes and comes, bossplace-looks.js tide: the bare way, and the water beside it, where the sand's ragged edge would show)
  for (const i of p.path) for (const d of [1, -1, cols, -cols, cols + 1, cols - 1, 1 - cols, -1 - cols]) if (!all.has(i + d) && /water|shallows/.test(G[i + d] || "") && (i + d < p.ya * cols || p.arena.p.adv[i + d - p.ya * cols] === p.arena.p.fill)) all.set(i + d, G[i + d]);
  p.cover = [...all];
  if (!p.joined) change(a, p.path.filter((i) => i >= p.ya * cols).map((i) => [i, "wet_sand"])); // (in its own room, which nobody sees yet, the way lies bare from the start: that ground is then laid well ahead, softground.js step)
}
/** The crater stands in a lake of lava, the way in at the lake's south shore: laid over open ground near where the Waystone was, the
 * props on it gone, never over a thing, a landmark, another height, or the only way to somewhere. `p.lake`: {x, foot} px where the
 * crater stands, `rows`: the bridge's tiles, the nearest first. No such place: the crater stands right behind the way in, dry. */
const LAKE = { rx: 5.6, ry: 4.6, mid: 5, reach: 16, tries: 14 };
function lake(a, way) {
  const p = a.place, map = a.map, cols = map.cols, end = p.h0 / T, G = map.advTiles || map.tiles, x0 = Math.floor(way.x / T), y0 = Math.floor((way.y - 6) / T);
  const rockbed = new Set(["ash", "coals", "dirt", "cooled_crust", "mineral_pool", "lava", "grass", "sand", "stone_floor", "cobbles"]), hz = a.hazard && a.hazard.parts && a.hazard.parts.vents, high = a.high && a.high.level;
  const others = [...a.things.filter((t) => t !== way), ...a.foes, a.inst.starts.me], marks = (map.props || []).filter((q) => q.landmark || (q.adv && AREA_PROPS[q.adv] && AREA_PROPS[q.adv].landmark));
  const shape = (tx, ty) => { const cy = ty - LAKE.mid, out = { lava: [], rim: [] }; for (let y = cy - 7; y <= cy + 6; y++) for (let x = tx - 8; x <= tx + 8; x++) { const d = Math.hypot((x - tx) / LAKE.rx, (y - cy) / LAKE.ry); if (d < 1) out.lava.push([x, y]); else if (d < 1.24) out.rim.push([x, y]); } return out; };
  const fits = (tx, ty) => {
    const cy = ty - LAKE.mid; if (tx < 9 || tx > cols - 10 || cy < 7 || ty > end - 4) return null;
    if (others.some((q) => Math.hypot((q.x / T - tx) / (LAKE.rx + 2.4), (q.y / T - cy) / (LAKE.ry + 2.2)) < 1) || marks.some((q) => q.x < tx + 8 && q.x + q.w > tx - 8 && Math.abs(q.y - 2 - cy) < 8)) return null;
    const s = shape(tx, ty), lv = high ? high[ty * cols + tx] : 0;
    if (![...s.lava, ...s.rim].every(([x, y]) => rockbed.has(G[y * cols + x]) && (!high || high[y * cols + x] === lv))) return null;
    for (let y = ty; y <= ty + 2; y++) for (let x = tx - 1; x <= tx + 1; x++) if (map.propTiles && map.propTiles[y * cols + x] || !a.ground.canStand(map, x * T + 8, y * T + 8, walker)) return null; // (room to stand before it)
    return s;
  };
  const start = a.inst.starts.me, flood = () => reachable(cols, end, T, (x, y) => a.ground.canStand(map, x, y, walker), start), count = (r) => r.reduce((k, v) => k + v, 0), was = { tiles: map.tiles.slice(), adv: map.advTiles && map.advTiles.slice(), under: map.under, propTiles: map.propTiles, props: map.props, advProps: map.advProps };
  const spots = [];
  for (let r = 0; r <= LAKE.reach; r++) for (let y = y0 - r; y <= y0 + r; y++) for (let x = x0 - r; x <= x0 + r; x++) if (Math.max(Math.abs(x - x0), Math.abs(y - y0)) === r) spots.push([x, y]);
  const before = count(flood());
  let tries = 0;
  for (const [x, y] of spots) {
    const s = fits(x, y); if (!s) continue;
    if (++tries > LAKE.tries) break;
    const all = [...s.lava, ...s.rim], on = new Set(all.map(([u, v]) => v * cols + u)), gone = (map.props || []).filter((q) => Array.from({ length: q.w || 1 }, (_, k) => q.y * cols + q.x + k).some((i) => on.has(i)));
    if (Array.isArray(map.under)) map.under = map.under.slice();
    change(a, [...s.lava.map(([u, v]) => [v * cols + u, "lava"]), ...s.rim.map(([u, v]) => [v * cols + u, "cooled_crust"])]);
    for (const q of gone) for (let k = 0; k < (q.w || 1); k++) map.propTiles[q.y * cols + q.x + k] = null;
    map.props = (map.props || []).filter((q) => !gone.includes(q)); if (Array.isArray(map.advProps)) map.advProps = map.advProps.filter((q) => !gone.includes(q));
    const r = flood(), ok = before - count(r) <= s.lava.length + 10 && r[(y + 1) * cols + x];
    if (!ok) { for (let i = 0; i < map.tiles.length; i++) { map.tiles[i] = was.tiles[i]; if (was.adv) map.advTiles[i] = was.adv[i]; } Object.assign(map, { under: was.under, propTiles: was.propTiles, props: was.props }); if (was.advProps) map.advProps = was.advProps; continue; }
    if (hz && hz.list) hz.list = hz.list.filter((v) => Math.hypot((v.x / T - x) / (LAKE.rx + 1.5), (v.y / T - y + LAKE.mid) / (LAKE.ry + 1.5)) > 1); // (no steam vent under lava)
    Object.assign(way, { x: x * T + 8, y: y * T + 12 });
    const foot = (y - 4) * T + 4;
    p.lake = { x: way.x, foot, rows: [1, 2, 3, 4].map((k) => [-1, 0, 1].map((dx) => (y - k) * cols + x + dx)) }; p.cooled = 0;
    break;
  }
  if (!p.lake) { p.lake = { x: way.x, foot: way.y - 10, rows: [] }; block(a, way, [[-2, -1], [-1, -1], [0, -1], [1, -1], [2, -1]]); }
  p.line = [{ x: way.x, y: way.y - 6 }, { x: way.x, y: p.lake.foot }, { x: way.x, y: p.lake.foot - 40 }];
}
/** (prototype grand_ways) The volcano, lava before its foot, and the stair up it that one walks: on ground far from the start where it cuts
 * nothing off and stands on nothing one could want. No such place: false, and the small crater as ever. */
function volcano(a, way, lair = () => false) {
  const p = a.place, V = GR.VOLCANO, map = a.map, cols = map.cols, end = p.h0 / T, G = map.advTiles || map.tiles, tall = V.solid.length, high = a.high && a.high.level, hz = a.hazard && a.hazard.parts && a.hazard.parts.vents;
  const loose = (q) => (q.kind ? q.kind === "satchel" : !(q.guard || q.guardian || q.show || q.of || q.hidden)), light = [...a.things.filter((t) => t !== way && loose(t)), ...a.foes.filter(loose)]; // (a satchel, an ordinary foe: moved beside it)
  const others = [...a.things.filter((t) => t !== way && !loose(t)), ...a.things.flatMap((t) => [...(t.marks || []), ...(t.patches || [])]), ...a.foes.filter((f) => !loose(f)), a.inst.starts.me], marks = (map.props || []).filter((q) => q.landmark || (q.adv && AREA_PROPS[q.adv] && AREA_PROPS[q.adv].landmark));
  const start = a.inst.starts.me, flood = () => reachable(cols, end, T, (x, y) => a.ground.canStand(map, x, y, walker), start), count = (r) => r.reduce((k, v) => k + v, 0), before = flood(), all = count(before);
  const F = walks(a, end, walker), spots = [];
  for (let y = tall + V.bridge; y < end - 4; y++) for (let x = V.pool + 2; x < cols - V.pool - 2; x++) if (before[(y + 1) * cols + x] && F.far(x, y + 1) < Infinity) spots.push([x, y, F.far(x, y + 1)]);
  const most = Math.max(0, ...spots.map((s) => s[2])), good = (d) => (d >= 0.55 * most ? 1 : 0), near = (s) => Math.hypot(s[0] * T - way.x, s[1] * T - way.y); spots.sort((s, t) => good(t[2]) - good(s[2]) || near(s) - near(t));
  const pool = (tx, ty) => { const lava = [], rim = []; for (let y = ty - V.bridge; y <= ty; y++) for (let x = tx - V.pool; x <= tx + V.pool; x++) { const d = Math.hypot((x - tx) / (V.pool - 0.6), (y - ty + 3.2) / 3); if (d < 1 && y < ty) lava.push([x, y]); else if (d < 1.3) rim.push([x, y]); } return { lava, rim }; };
  const fixed = a.things.filter((t) => t !== way && rooted(t)), lairs = a.foes.filter(lair); let tries = 0;
  for (const [x, y, , last] of [...spots, ...spots.map((q) => [q[0], q[1], q[2], true])]) { // (in the end near a mini boss's lair too)
    if (last && !p.again) { p.again = true; tries = 0; }
    if (!last && fixed.some((q) => q.x > (x - V.pool) * T - FREE && q.x < (x + V.pool + 1) * T + FREE && q.y > (y - V.bridge - tall) * T && q.y < (y + 1) * T + FREE)) continue;
    if (!last && lairs.some((q) => Math.hypot(q.x - x * T - 8, q.y - (y + 1) * T) < LAIR || Math.hypot(q.x - x * T - 8, q.y - (y - 8) * T) < LAIR - 60)) continue;
    const top = y - V.bridge - tall, x0 = x - V.pool - 1, x1 = x + V.pool + 1, box = (q, m = 0) => { const v = Math.floor(q.y / T), k = y - V.bridge - 1 - v; if (v < top - m || v > y + m) return false; const [l, r] = k < 0 ? [-V.pool, V.pool] : V.solid[Math.max(0, Math.min(tall - 1, k - 1))]; return q.x > (x + l - m) * T && q.x < (x + r + 1 + m) * T; };
    if (others.some((q) => box(q, 1)) || marks.some((q) => q.y <= y + 5 && Array.from({ length: q.w || 1 }, (_, k) => k).some((k) => box({ x: (q.x + k) * T + 8, y: Math.min(q.y, y) * T + 8 }, 0.5)))) continue;
    let ok = true; const lv = high ? high[y * cols + x] : 0;
    for (let v = y; v <= y + 3 && ok; v++) for (let u = x - 2; u <= x + 2; u++) if (/water|shallows|pool|lava/.test(G[v * cols + u]) || (high && high[v * cols + u] !== lv) || !(a.ground.canStand(map, u * T + 8, v * T + 8, walker) || map.propTiles[v * cols + u])) { ok = false; break; }
    if (!ok) continue;
    const s = pool(x, y), hill = V.solid.flatMap(([l, r], k) => Array.from({ length: r - l + 1 }, (_, i) => [x + l + i, y - V.bridge - 1 - k])), lane = [], on = new Set([...hill, ...s.lava, ...s.rim].map(([u, v]) => v * cols + u));
    if (high && [...on].some((i) => high[i] !== lv)) continue; if (++tries > 90) { if (last) break; continue; }
    for (let k = 1; k <= V.lane.rows; k++) for (let d = -V.lane.half; d <= V.lane.half; d++) lane.push([x + d, y - V.bridge - k]);
    for (let v = y + 1; v <= y + 3; v++) for (let u = x - 2; u <= x + 2; u++) on.add(v * cols + u);
    const was = map.propTiles, gone = (map.props || []).filter((q) => Array.from({ length: q.w || 1 }, (_, k) => q.y * cols + q.x + k).some((i) => on.has(i)));
    map.propTiles = was.slice(); for (const q of gone) for (let k = 0; k < (q.w || 1); k++) map.propTiles[q.y * cols + q.x + k] = null;
    for (const [u, v] of [...hill, ...s.lava]) map.propTiles[v * cols + u] = "geode_chamber";
    const r = flood(); // (all that is lost is what it stands on)
    let lost = 0; for (let i = 0; i < r.length; i++) if (before[i] && !r[i] && !on.has(i)) lost++;
    if (lost > 10 || !r[(y + 1) * cols + x]) { map.propTiles = was; continue; }
    for (const [u, v] of s.lava) map.propTiles[v * cols + u] = null;
    if (Array.isArray(map.under)) map.under = map.under.slice();
    change(a, [...s.lava.map(([u, v]) => [v * cols + u, "lava"]), ...s.rim.map(([u, v]) => [v * cols + u, "cooled_crust"]), ...hill.filter(([u, v]) => !s.lava.some(([m, n]) => m === u && n === v)).map(([u, v]) => [v * cols + u, "cooled_crust"])]);
    map.props = (map.props || []).filter((q) => !gone.includes(q)); if (Array.isArray(map.advProps)) map.advProps = map.advProps.filter((q) => !gone.includes(q));
    if (hz && hz.list) hz.list = hz.list.filter((v) => !(v.x > (x0 - 1) * T && v.x < (x1 + 2) * T && v.y > top * T && v.y < (y + 7) * T)); // (no steam vent under it)
    Object.assign(way, { x: x * T + 8, y: y * T + 12 });
    const foot = (y - V.bridge) * T + 2;
    p.lake = { x: way.x, foot, big: true, lane: lane.map(([u, v]) => [u - x, v - y]), rows: Array.from({ length: V.bridge }, (_, k) => [-1, 0, 1].map((dx) => (y - 1 - k) * cols + x + dx)) }; p.cooled = 0;
    const infront = (q) => Math.abs(q.x - way.x) < 56 && q.y > way.y - 24 && q.y < way.y + 70, off = (q) => box(q, 0.6) || infront(q), spare = []; if (light.some(off)) for (let i = 0; i < r.length; i++) { const q = { x: (i % cols) * T + 8, y: Math.floor(i / cols) * T + 8 }; if (r[i] && !box(q, 1.2) && !infront(q)) spare.push(q); }
    for (const q of light) if (off(q)) { const to = spare.filter((t) => ![...light, ...others].some((o) => o !== q && dist(o, t) < 24)).sort((m, n) => dist(m, q) - dist(n, q))[0]; if (to) Object.assign(q, { x: to.x, y: to.y }, q.home ? { home: { x: to.x, y: to.y } } : {}); }
    delete p.again;
    p.line = [{ x: way.x, y: foot - V.up }, { x: way.x, y: foot - V.up - 14 }];
    return true;
  }
  return false;
}
/** Rock that can be cut away at (u, v): beside it is only rock, or the hall it belongs to (`d`: that hall's walk from the start). */
const rockOnly = (map, F, u, v, d, far = 420) => { const G = map.advTiles || map.tiles; for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const x = u + p, y = v + q; if (x < 1 || y < 1 || x >= map.cols - 1 || !/_wall$/.test(G[y * map.cols + x]) && !(Math.abs(F.far(x, y) - d) < far)) return false; } return true; };
/** A hall too small before a way in: its walls stand back a little, `ROOM` tiles deep and seven wide. */
function standBack(a, way) {
  const map = a.map, cols = map.cols, G = map.advTiles || map.tiles, tx = Math.floor(way.x / T), ty = Math.floor((way.y - 6) / T), F = walks(a, Math.floor(a.height / T), walker), d = F.far(tx, ty + 1), list = []; if (!(d < Infinity)) return;
  for (let v = ty + 1; v <= ty + ROOM; v++) for (let u = tx - 3; u <= tx + 3; u++) if (/^(shelf|dungeon)_wall$/.test(G[v * cols + u]) && rockOnly(map, F, u, v, d)) list.push([v * cols + u, G[(ty + 1) * cols + tx]]);
  if (!list.length) return; if (Array.isArray(map.under)) map.under = map.under.slice(); change(a, list);
}
/** (prototype grand_ways) The sunken gate in the back wall of a hall: rock behind it (its frame lies over that), its basin on the floor before
 * the wall, or in a niche cut into it. Far from the start where it can be; a niche opens onto nothing but its own hall. Nowhere: false. */
function inWall(a, way, lair = () => false) {
  const S = GR.SUNKEN, map = a.map, cols = map.cols, end = Math.floor(a.height / T), G = map.advTiles || map.tiles, start = a.inst.starts.me, rock = (x, y) => G[y * cols + x] === "dungeon_wall", F = walks(a, end, walker);
  let front = S.front, wide = 420; const within = (u, v, d) => rockOnly(map, F, u, v, d, wide), all = [];
  const loose = (q) => (q.kind ? q.kind === "satchel" : !(q.guard || q.guardian || q.show || q.of || q.hidden)), light = [...a.things.filter((t) => t !== way && loose(t)), ...a.foes.filter(loose)], marks = (map.props || []).filter((q) => q.landmark || (q.adv && AREA_PROPS[q.adv] && AREA_PROPS[q.adv].landmark));
  const others = [...a.things.filter((t) => t !== way && !loose(t)), ...a.things.flatMap((t) => [...(t.marks || []), ...(t.patches || [])]).filter((q) => q && Number.isFinite(q.x)), ...a.foes.filter((f) => !loose(f)), start], lairs = a.foes.filter(lair);
  const steps = a.floors && a.floors.flights, flood = () => reachable(cols, end, T, (x, y) => a.ground.canStand(map, x, y, walker), start), before = flood();
  const collect = () => { all.length = 0; for (let y = S.wall + S.deep - 2; y < end - 3; y++) for (let x = S.half + 2; x < cols - S.half - 2; x++) {
    const d = F.far(x, y + 1); if (!(d < Infinity)) continue; let ok = true, cut = 0;
    for (let v = y - S.deep - S.wall + 1; v <= y - S.deep && ok; v++) for (let u = x - S.half; u <= x + S.half; u++) if (v >= 0 && Math.abs(u - x) <= (v < y - S.deep - 4 ? S.narrow : S.half) && !rock(u, v)) { ok = false; break; }
    for (let v = y - S.deep + 1; v <= y && ok; v++) for (let u = x - S.half; u <= x + S.half; u++) if (rock(u, v)) { cut++; if (!within(u, v, d)) { ok = false; break; } } else if (steps && inKeep(steps, u, v)) ok = false;
    let hall = 0; for (let v = y - S.deep + 1; v <= y; v++) for (let u = x - S.half; u <= x + S.half; u++) if (!rock(u, v)) hall++;
    for (let v = y + 1; v <= y + front && ok; v++) for (let u = x - S.half; u <= x + S.half; u++) if (rock(u, v)) { cut++; if (Math.abs(u - x) < 2 && v < y + 2) ok = false; else if (Math.abs(u - x) < 4 && !within(u, v, d)) { ok = false; break; } } else if (Math.abs(u - x) < 3 && ((steps && inKeep(steps, u, v)) || /water|pool|spikes|grate/.test(G[v * cols + u]))) { ok = false; break; } // (room to stand and turn: cut out of the rock where the hall ends sooner)
    if (ok) all.push({ x, y, d, cut, hall });
  } };
  const goal = F.goal, worth = (q) => Math.min(1, q.d / goal) * 60 - q.hall * 0.6 - q.cut * 0.1 - (steps && Array.from({ length: 63 }, (_, k) => inKeep(steps, q.x - 8 + (k % 9) * 2, q.y + 1 + Math.floor(k / 9))).some(Boolean) ? 70 : 0) - Math.hypot(q.x * T - way.x, q.y * T - way.y) / 200; 
  for (const last of [0, 1, 2, 3, 4]) { if (last === 0 || last > 2) { front = [S.front, 3, 2][Math.max(0, last - 2)]; wide = last > 2 ? 1e9 : 420; collect(); all.sort((m, n) => worth(n) - worth(m)); } for (const { x, y } of all) {
    if (last < 2 && steps && Array.from({ length: 77 }, (_, k) => inKeep(steps, x - 5 + (k % 11), y + 1 + Math.floor(k / 11))).some(Boolean)) continue; // (no stairwell in the ground before it)
    const box = (q, m = 0) => q.x > (x - S.half - m) * T && q.x < (x + S.half + 1 + m) * T && q.y > (y - S.deep - S.wall + 1) * T && q.y < (y + 1 + m) * T, infront = (q) => Math.abs(q.x - x * T - 8) < (last > 1 ? 30 : 56) && q.y > y * T && q.y < (y + (last > 1 ? 3 : 5)) * T;
    if (others.some((q) => box(q, last > 1 ? 0.7 : last ? 0.8 : FREE / T) || infront(q) || (!last && box({ x: q.x, y: q.y - 2.6 * T }, 0.1))) || marks.some((q) => box({ x: q.x * T + 8, y: q.y * T + 8 }, last > 1 ? -0.4 : last ? 0.1 : 1) || (last < 4 && q.y > y && q.y <= y + ROOM + 1 && q.x + (q.w || 1) > x - 4 && q.x <= x + 4)) || (last < 3 && lairs.some((q) => Math.hypot(q.x - x * T - 8, q.y - (y + 1) * T) < (last ? 90 : LAIR)))) continue;
    const floor = [], cut = []; for (let v = y - S.deep + 1; v <= y; v++) for (let u = x - S.half; u <= x + S.half; u++) (rock(u, v) ? cut : floor).push(v * cols + u);
    if (narrows(a, floor.map((i) => [(i % cols) - x, Math.floor(i / cols) - y]), x, y)) continue;
    const near = [], fore = []; for (let v = y + 1; v <= y + front; v++) for (let u = x - S.half; u <= x + S.half; u++) if (!rock(u, v)) near.push(v * cols + u); else if (within(u, v, F.far(x, y + 1))) fore.push(v * cols + u);
    const on = new Set([...floor, ...cut, ...near]), was = map.propTiles || new Array(map.tiles.length).fill(null), gone = (map.props || []).filter((q) => Array.from({ length: q.w || 1 }, (_, k) => q.y * cols + q.x + k).some((i) => on.has(i)));
    map.propTiles = was.slice(); for (const q of gone) for (let k = 0; k < (q.w || 1); k++) map.propTiles[q.y * cols + q.x + k] = null;
    for (const i of floor) map.propTiles[i] = "geode_chamber";
    const r = flood(); let lost = 0; for (let i = 0; i < r.length; i++) if (before[i] && !r[i] && !on.has(i)) lost++;
    if (lost > 6 || !r[(y + 1) * cols + x]) { map.propTiles = was; continue; }
    for (const i of floor) map.propTiles[i] = null;
    if (Array.isArray(map.under)) map.under = map.under.slice();
    change(a, [...cut, ...floor, ...fore].map((i) => [i, "stone_floor"]));
    map.props = (map.props || []).filter((q) => !gone.includes(q)); if (Array.isArray(map.advProps)) map.advProps = map.advProps.filter((q) => !gone.includes(q));
    Object.assign(way, { x: x * T + 8, y: y * T + 12 });
    const spare = []; if (light.some((q) => box(q, 0.6) || infront(q))) for (let i = 0; i < r.length; i++) { const q = { x: (i % cols) * T + 8, y: Math.floor(i / cols) * T + 8 }; if (r[i] && !box(q, 1.2) && !infront(q)) spare.push(q); }
    for (const q of light) if (box(q, 0.6) || infront(q)) { const to = spare.filter((t) => ![...light, ...others].some((o) => o !== q && dist(o, t) < 24)).sort((m, n) => dist(m, q) - dist(n, q))[0]; if (to) Object.assign(q, { x: to.x, y: to.y }, q.home ? { home: { x: to.x, y: to.y } } : {}); }
    return true;
  } }
  return false;
}
/** (prototype grand_ways) On the volcano's stair. */
const onHill = (l, q) => q.y < l.foot && q.y > l.foot - GR.VOLCANO.up - 30 && Math.abs(q.x - l.x) < 30;
/** The bridge, a row for every few cards. */
function cool(a, events) {
  const p = a.place, w = a.things.find((t) => t.kind === "waystone"), n = p.lake.rows.length, k = Math.floor((n * w.got) / Math.max(1, w.need));
  if (p.cooled == null || k <= p.cooled) return;
  change(a, p.lake.rows.slice(p.cooled, k).flat().map((i) => [i, "cooled_crust"])); p.cooled = k;
  events.push(repaint(w));
}
const along = (line, k) => {
  const L = line.slice(1).map((q, i) => dist(line[i], q)); let go = clamp01(k) * L.reduce((s, v) => s + v, 0);
  for (let i = 0; i < L.length; i++) { if (go <= L[i] || i === L.length - 1) { const u = Math.min(1, L[i] ? go / L[i] : 1); return { x: line[i].x + (line[i + 1].x - line[i].x) * u, y: line[i].y + (line[i + 1].y - line[i].y) * u }; } go -= L[i]; }
  return line[line.length - 1];
};
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const down = (q, y0) => ({ x: q.x, y: q.y + y0 * T });

// ---------- the route ----------
const me = (a) => a.inst.mine[a.inst.me];
const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const walker = { type: "grove", species: null };

/** His row with the hall whose back wall is the way out, once its switch is on (`hall`: what differs; `into`, the old way out's own movement, is never kept). */
const hallOf = (base, a) => (base && base.hall && a[EXITS[base.hall.out.exit].on] ? { ...base, arena: { ...base.arena, ...base.hall.arena }, out: { ...base.out, into: null, ...base.hall.out }, road: { ...base.road, ...base.hall.road } } : base && base.road && base.road.risen && a[EXITS[base.out.exit].on] ? { ...base, road: { ...base.road, ...base.road.risen } } : base); // (`risen`: the road when one climbs the steps that rise there, prototype ice_stairs)
/** The area is made: does its guardian have a place of his own? Then his room and the road are laid under the map, and the
 * Waystone becomes his way in (its cards, its shield and what it pays stay as they are). */
export function begin(a, boss, api) { return beginAs(a, boss, api, null); }
function beginAs(a, boss, api, set) {
  const base = a.calm ? (Object.hasOwn(CALM, a.area) ? CALM[a.area] : null) : placeFor(boss, a.area), plain = base && base.isle && a.isle ? { ...base, arena: base.isle } : hallOf(base, a), row = set || (a.grand ? GR.grand(plain, boss) : plain), way = a.things.find((t) => t.kind === "waystone");
  if (!row || !way || !Array.isArray(a.map.tiles)) return null;
  registerGround(a.ground, true); registerProps(a.ground, true); // (the grounds and props his place is made of; an area without the new art still shows none of them, advareas.js dressMap)
  const spot = row.way.at === "sea" ? bySea(a, way, row.way.solid) : null;
  if (row.way.at === "sea" && !spot) return null; // (no such spot: the Waystone, as ever)
  const statue = row.way.at === "statue" ? a.things.find((t) => t.kind === "sleeping_boss") : null;
  if (row.way.at === "statue" && (!statue || !a.map.canyon)) return null;
  if (row.inWall && !inWall(a, way, api && api.lair)) return beginAs(a, boss, api, plain);
  if (!spot && !statue && !row.inWall) siteFor(a, way, row.way.room || [4, 3], Array.isArray(row.way.solid) ? row.way.solid : [], api && api.lair, row.way.look); // (every way in, far from the start)
  if (a.walkIn && !row.inWall && /archive|dungeon/.test(a.area)) standBack(a, way);
  if (a.calm) return calmBegin(a, way, row);
  const map = a.map, h0 = a.height, floor0 = map.floors ? map.floors.length : 1, rand = seeded((Number(a.seedNo) || map.seedNum || 1) ^ 0x9e0de);
  const from = { map, dir: spot ? spot.dir : 1, hall: !!(row.hall && row.arena !== base.arena), rows: floorEnd(map), start: { x: Math.floor(a.inst.starts.me.x / T), y: Math.floor(a.inst.starts.me.y / T) }, x: spot ? spot.tx : Math.floor(way.x / T), y: Math.floor((way.y + 18) / T), exit: exitOn(a, row) };
  if (spot) Object.assign(way, { x: spot.x, y: spot.y });
  const arena = ROOMS[row.arena.room](map.cols, row.arena.rows, rand, from), road = ROOMS[row.road.room](map.cols, row.road.rows, rand, a.wagonOn);
  if (row.road.hole) road.hole = { x: road.hole.x + row.road.hole[0] * T, y: road.hole.y + row.road.hole[1] * T };
  road.posts = (road.solid ? road.solid.flatMap(([dy, l, r]) => Array.from({ length: r - l + 1 }, (_, k) => [l + k, dy])) : row.road.solid || []).map(([dx, dy]) => [Math.floor(road.hole.x / T) + dx, Math.floor(road.hole.y / T) + dy]); // (what one came out of has pillars of its own)
  if (row.way.clear) { // (the landmark is the way in now: never two of it)
    const gone = (map.props || []).filter((q) => q.adv === row.way.clear && q.landmark);
    if (gone.length) {
      map.propTiles = map.propTiles.slice();
      for (const q of gone) for (let k = 0; k < q.w; k++) map.propTiles[q.y * map.cols + q.x + k] = null;
      map.props = map.props.filter((q) => !gone.includes(q));
      if (map.advProps) map.advProps = map.advProps.filter((q) => !gone.includes(q));
    }
  }
  const joined = !!row.arena.join && !!spot && spot.dir > 0 && !map.floors; // (the sea to the south, and nothing under the map yet: the seabed is the map itself going on)
  const ya = lay(map, arena, a.ground, { join: joined, hidden: joined, foot: joined ? PAD : 0 }), yr = lay(map, road, a.ground, { foot: PAD, above: arena.p.fill });
  if (a.wagonOn) pave(map, road, yr, 1, a.ground); // (one wagon, one road: known from the start)
  map.rooms = [{ id: row.arena.room, ...(row.arena.look ? { look: row.arena.look } : {}), y0: ya, y1: ya + arena.p.rows }, { id: row.road.room, y0: yr, y1: yr + road.p.rows }]; // (softground.js: the room's own look; drawing only)
  Object.assign(map.floors[map.floors.length - 1], { noMini: true }); // (the road is seen whole, and the small map lay over the roads' words)
  a.height = a.inst.height = map.height;
  way.way = row.way.look;
  if (row.way.wide) way.wide = row.way.wide;
  a.place = { row, boss: placeIdFor(boss, a.area), state: "way", t: 0, h0, floor0, arena, road, ya, yr, told: false, seen: false, later: [], healed: null, rested: false, crossed: false, joined };
  if (a.tideWalk && row.enter === "ebb" && joined && arena.isle) { a.place.walks = true; openView(a, way); }
  if (spot) pathDown(a, spot);
  if (statue) { // (it waits in its own court, its four stones round it; what stands at the temple's door is only its picture till it walks off)
    const C = map.canyon, at = down(arena.boss, ya), side = (C.flip ? C.temple.x0 + C.temple.w + 1 : C.temple.x0 - 1) * T;
    canyonRows(a, Math.floor(h0 / T));
    Object.assign(way, { x: statue.x, y: statue.y });
    a.place.guide = { from: { x: statue.x, y: statue.y }, to: { x: side, y: (C.temple.y0 + C.temple.h + 0.5) * T } };
    const br = a.walkIn && BR.planBreach(C.court, C.flip); // (prototype walk_in_ways: he goes through the court's wall, bossplace-breach.js)
    if (br && BR.rockOf(br).every(([x, y]) => x > 1 && x < map.cols - 2 && C.kind[y * map.cols + x])) Object.assign(a.place, { breach: br, guide: { from: { x: statue.x, y: statue.y }, to: { x: br.edge, y: BR.CLEFT.foot } } });
    for (const t of a.things) if (t.kind === "stone" && t.slab && t.of === -1) {
      if (arena.hall) { t.x = at.x + (t.x < statue.x ? -116 : 116); t.y = at.y + (t.y < statue.y ? -60 : 58); } // (in the drawn court they lie outside the carved ring: both can be read)
      else { t.x += at.x - statue.x; t.y += at.y - statue.y; }
    }
    Object.assign(statue, at);
    const gx = side / T, gy = C.temple.y0 + C.temple.h, lies = (q) => (a.place.breach ? !q.landmark && q.y >= BR.CLEFT.from - 1 && q.y <= BR.CLEFT.to + 2 && Math.abs(q.x + 0.5 - br.edge / T) < 6 : !q.landmark && q.x < gx + 3 && q.x + (q.w || 1) > gx - 3 && q.y >= gy && q.y < gy + 4), gone = map.props.filter(lies); // (nothing lies where one follows it round the temple)
    if (gone.length) { map.propTiles = map.propTiles.slice(); for (const q of gone) for (let k = 0; k < (q.w || 1); k++) map.propTiles[q.y * map.cols + q.x + k] = null; map.props = map.props.filter((q) => !gone.includes(q)); if (map.advProps) map.advProps = map.advProps.filter((q) => !gone.includes(q)); }
    a.things.push({ id: ++a.seq, kind: "stone_guide", ...a.place.guide.from, secret: true, open: false });
  }
  if (row.way.at === "lava" && !(row.big && volcano(a, way, api && api.lair))) { if (row.big) a.place.row = plain; lake(a, way); }
  if (row.enter === "stair") a.place.line = [{ x: way.x, y: way.y - 4 }, { x: way.x, y: way.y - 58 }];
  if (row.enter === "voice") a.place.line = [{ x: way.x, y: way.y }, { x: way.x, y: way.y - 40 }];
  if (GR.LANES[row.enter]) { a.place.line = [{ x: way.x, y: way.y }, { x: way.x, y: way.y - GR.LANES[row.enter].up }]; way.sortY = way.y; }
  if (row.inWall) { a.place.steps = GR.laneOf(row.enter, way); a.place.line[0].y = way.y - 70; way.sortY = way.y - 120; } // (one walks up half of it oneself, before its picture)
  if (row.enter === "cart") a.place.line = [{ x: way.x, y: way.y + 2 }, { x: way.x, y: way.y + 2 }, { x: way.x, y: way.y - 40 }];
  if (row.enter === "gate" || row.enter === "shelf" || row.enter === "icefall") a.place.line = [{ x: way.x, y: way.y + 6 }, { x: way.x, y: way.y - 34 }];
  for (const d of a.drops) d.laid = true; // (what the map itself lays out: not earned, so it is not brought along)
  if (row.inWall) { map.propTiles = map.propTiles.slice(); const x = Math.floor(way.x / T), y = Math.floor((way.y - 6) / T); for (const [dx, dy] of row.way.solid) map.propTiles[(y + dy) * map.cols + x + dx] = "geode_chamber"; a.place.shut = { x: x - 5, y, n: row.way.solid.length }; } // (its ground was tried already)
  else block(a, way, row.way.solid);
  if (row.stones) stonesBy(a, way);
  if (a.hazard && a.hazard.parts && a.hazard.parts.dark) { // (seen from far off in the dark, and the room's own edge)
    if (row.way.light) a.hazard.lights.push({ x: way.x, y: way.y - 18, r: row.way.light, until: Infinity });
    for (const l of arena.p.lights) a.hazard.lights.push({ ...down(l, ya), r: l.r, until: Infinity });
  }
  return a.place;
}
/** (prototype tide_walk) Nothing tall stands before the bell, over whoever rings it: such props a few rows below it are gone (never a landmark). */
function openView(a, way) {
  const map = a.map, x = Math.floor(way.x / T), y = Math.floor((way.y - 6) / T), gone = (map.props || []).filter((q) => !q.landmark && q.y >= y && q.y <= y + 8 && q.x + (q.w || 1) > x - 5 && q.x <= x + 5 && /palm|tree|pine|rock|boulder|bush/.test(q.adv || q.id));
  if (!gone.length) return;
  map.propTiles = map.propTiles.slice(); for (const q of gone) for (let k = 0; k < (q.w || 1); k++) map.propTiles[q.y * map.cols + q.x + k] = null;
  map.props = map.props.filter((q) => !gone.includes(q)); if (Array.isArray(map.advProps)) map.advProps = map.advProps.filter((q) => !gone.includes(q));
}
/** A place without a boss: only its way on, no rooms under the map. */
function calmBegin(a, way, row) {
  const map = a.map, gone = (map.props || []).filter((q) => q.adv === row.way.clear && q.landmark), here = { x: way.x, y: way.y };
  if (gone.length) {
    map.propTiles = map.propTiles.slice(); for (const q of gone) for (let k = 0; k < q.w; k++) map.propTiles[q.y * map.cols + q.x + k] = null;
    map.props = map.props.filter((q) => !gone.includes(q)); if (map.advProps) map.advProps = map.advProps.filter((q) => !gone.includes(q));
  }
  if (row.enter === "ride" && a.wagonOn) { roadOut(a, way, row.way.solid); here.x = way.x; here.y = way.y; }
  way.way = row.way.look; if (row.way.sort) way.sortY = way.y - row.way.sort; // (behind it one is covered by it)
  a.place = { row, boss: a.area, state: "way", t: 0, h0: a.height, floor0: map.floors ? map.floors.length : 1, arena: { p: {}, land: here, boss: here }, road: {}, ya: 0, yr: 0, told: false, seen: false, later: [], healed: null, rested: false, crossed: false, joined: false, slim: true };
  block(a, way, row.way.solid);
  return a.place;
}
/** Hollin's wagon drives off to the right: a cobbled road from it to the map's edge, three tiles wide (Chris, 2026-12-30: no wagon where
 * no road leads on). Where a house, a well or a chest stands in the way the wagon waits at the nearest spot whose road is
 * clear; a fence gives way only when there is no better one. */
function roadOut(a, way, sol = null) {
  const map = a.map, cols = map.cols, G = map.advTiles || map.tiles, x0 = Math.floor(way.x / T), y0 = Math.floor((way.y - 6) / T), end = Math.floor(a.height / T);
  const got = reachable(cols, end, T, (x, y) => a.ground.canStand(map, x, y, walker), a.inst.starts.me), others = [...a.things.filter((t) => t !== way), ...a.foes, a.inst.starts.me], marks = (map.props || []).filter((q) => q.landmark);
  const cost = (tx, ty) => {
    let n = 0;
    for (let y = ty - 1; y <= ty + 1; y++) for (let x = tx + 3; x < cols; x++) { const g = G[y * cols + x]; if (/wall|floor|carpet|fountain|water/.test(g)) return Infinity; if (/fence/.test(g)) n += 3; else if (/farmland|wheat/.test(g)) n += 1; }
    if (others.some((t) => t.x > tx * T + 32 && Math.abs(t.y - ty * T - 8) < 34)) return Infinity;
    for (let y = ty + 1; y <= ty + ROOM; y++) for (let x = tx - 5; x <= tx + 5; x++) if (!a.ground.canStand(map, x * T + 8, y * T + 8, walker) && !(map.propTiles && map.propTiles[y * cols + x])) n += Math.abs(x - tx) < 4 ? 6 : 3; // (room before it: ROOM)
    if (ty !== y0 || tx !== x0) {
      if (!got[(ty + 2) * cols + tx]) return Infinity;
      for (let y = ty - 2; y <= ty + 2; y++) for (let x = tx - 3; x <= tx + 3; x++) { const i = y * cols + x; if (!/earth|grass|cobbles|flowers|dirt/.test(G[i]) || others.some((t) => dist(t, { x: x * T + 8, y: y * T + 8 }) < 20) || marks.some((q) => i >= q.y * cols + q.x && i < q.y * cols + q.x + (q.w || 1))) return Infinity; if (map.propTiles[i]) n += 1; }
    }
    return n + (Math.abs(ty - y0) + Math.abs(tx - x0)) * 0.5;
  };
  const all = []; let best = null; for (let ty = 4; ty < end - 3; ty++) for (let tx = 4; tx < cols - 4; tx++) { const c = cost(tx, ty); if (c < Infinity) all.push({ tx, ty, c }); }
  all.sort((m, n) => m.c - n.c); const solid = Array.isArray(sol) ? sol : []; best = all.slice(0, 40).filter((q, k) => k % 4 === 0).find((q) => !narrows(a, solid, q.tx, q.ty)) || all[0] || null; // (nor in the widest creature's way)
  if (!best) return;
  const { tx, ty } = best, on = new Set(), list = []; way.x += (tx - x0) * T; way.y += (ty - y0) * T;
  for (let y = ty - 1; y <= ty + 1; y++) for (let x = tx - 1; x < cols; x++) { on.add(y * cols + x); list.push([y * cols + x, "cobbles"]); }
  for (let y = ty - 2; y <= ty + 2; y++) for (let x = tx - 3; x <= tx + 3; x++) on.add(y * cols + x); // (and room round it)
  if (Array.isArray(map.under)) map.under = map.under.slice();
  change(a, list);
  const gone = (map.props || []).filter((q) => Array.from({ length: q.w || 1 }, (_, k) => q.y * cols + q.x + k).some((i) => on.has(i)));
  for (const q of gone) for (let k = 0; k < (q.w || 1); k++) map.propTiles[q.y * cols + q.x + k] = null;
  map.props = (map.props || []).filter((q) => !gone.includes(q)); if (Array.isArray(map.advProps)) map.advProps = map.advProps.filter((q) => !gone.includes(q));
}
const LAIR = 260; // px between a way in and a mini boss at rest
/** A wide way in on the nearest clear ground to the Waystone's own spot that one can walk to from there: `half` tiles each side
 * and `up` rows behind it with nothing on them, and room to stand before it. No such ground near: the same with smaller props
 * cleared away for it (never a landmark). None of that either: it stays where it was. */
function siteFor(a, way, [half, up], solid, lair = () => false, look = "") {
  const map = a.map, cols = map.cols, G = map.advTiles || map.tiles, high = a.high && a.high.level, x0 = Math.floor(way.x / T), y0 = Math.floor((way.y - 6) / T), marks = (map.props || []).filter((q) => q.landmark), REACH = 20; let goal = 0, over = false, reach = REACH, wide = 1, shove = false, front = 4, roomy = false, strict = false; // (shove: foes and lying satchels are moved out of its way)
  // (over: small props don't count; wide: how much air round it)
  const steps = a.floors && a.floors.flights; // (prototype walk_stairs: nothing stands before a stairway, advstairs.js)
  const free = (x, y) => !(steps && inKeep(steps, x, y)) && x > 0 && y > 0 && x < cols - 1 && y < map.rows - 1 && (a.ground.canStand(map, x * T + 8, y * T + 8, walker) || (over && map.propTiles[y * cols + x])) && (over || !map.propTiles[y * cols + x]) && !/water|shallows|pool|lava|current/.test(G[y * cols + x]) && (!high || high[y * cols + x] === (goal ? 0 : high[y0 * cols + x0]));
  const fixed = a.things.filter((t) => t !== way && rooted(t)), lairs = a.foes.filter(lair), guards = a.foes.filter((f) => f.guard && !lair(f)), keeps = (f) => lair(f) || !!(f.show || f.of || f.hidden), light = [...a.foes.filter((f) => !keeps(f)), ...a.things.filter((t) => t.kind === "satchel")], heavy = [...a.foes.filter(keeps), ...a.things.filter((t) => t !== way && t.kind !== "satchel"), ...a.things.flatMap((t) => [...(t.marks || []), ...(t.patches || [])].filter((q) => q && Number.isFinite(q.x))), me(a)]; // (and what belongs to a secret and lies apart from it: its bells, its patches. A guard, a mini boss and its other half stay where they are; a guard steps aside only where there is no other spot)
  const fits = (x, y) => {
    const back = roomy && /shelf/.test(look) ? 1 : 0; if (back) for (let u = x - half; u <= x + half; u++) if (!/wall/.test(G[(y - 1) * cols + u])) return false; // (a shelf stands against a wall of shelves)
    for (let v = back ? y : y - (roomy && a.calm ? Math.min(up, 2) : up); v <= y + front; v++) for (let u = x - half; u <= x + half; u++) if ((v <= y + 4 || Math.abs(u - x) < 4) && !free(u, v)) return false; // (front: rows before it with nothing on them)
    const side = Math.max(1.5 * wide, 1.45), x1 = (x - half - side) * T, x2 = (x + half + 1 + side) * T, y1 = (y - up - 1.5 * wide) * T, y2 = (y + front + wide) * T;
    if (lairs.some((q) => Math.hypot(q.x - x * T - 8, q.y - (y + 1) * T) < LAIR)) return false;
    if (wide === 1 && fixed.some((q) => q.x > (x - half) * T - FREE && q.x < (x + half + 1) * T + FREE && q.y > (y - up) * T - 20 && q.y < (y + 1) * T + FREE)) return false; // (a secret with a button of its own)
    const here = roomy && goal && goal < 60 ? me(a) : null; // (nothing roomy far off: there, and the start moves away from it, bossplace-far.js)
    return ![...heavy, ...(shove ? (goal ? guards : []) : light)].some((q) => q !== here && q.x > x1 && q.x < x2 && q.y > y1 && q.y < y2) && !marks.some((q) => (q.x + 1) * T > x1 && q.x * T < x2 && q.y * T > y1 && q.y * T < y2 + 64 * wide);
  };
  const flood = () => reachable(cols, Math.floor(a.height / T), T, (x, y) => a.ground.canStand(map, x, y, walker), a.inst.starts.me), count = (r) => r.reduce((k, v) => k + v, 0), first = flood(), all = count(first), near = [-1, 0, 1, 2].some((v) => first[(y0 + v) * cols + x0]);
  const parts = (x, y) => { const was = map.propTiles; let before = all; map.propTiles = was.slice(); if (over) { for (let v = y - up; v <= y + front; v++) for (let u = x - half; u <= x + half; u++) map.propTiles[v * cols + u] = null; before = count(flood()); } for (const [dx, dy] of solid) map.propTiles[(y + dy) * cols + x + dx] = "geode_chamber"; const r = flood(); map.propTiles = was; return before - count(r) > solid.length * 3 + 6 || (near && !r[(y + 1) * cols + x]) || (strict && narrows(a, solid, x, y)); }; // (it would cut something off, or itself)
  const rest = (seen, line, x, y) => { const out = []; for (let v = y - up - 6; v <= y + 8; v++) for (let u = x - half - 6; u <= x + half + 6; u++) if (u > 0 && v > 0 && u < cols && v < map.rows && !seen.has(v * cols + u) && first[v * cols + u]) out.push([u, v]); return out; };
  const W = walks(a, Math.floor(a.height / T), walker), tries = (a.walkIn ? [6, 4.5, 4, 2, 4, 2] : [4, 2]).flatMap((rows, at) => (rows > 4 ? [...FARAWAY.steps.filter((k) => k), 0.35, ...(a.calm ? [] : [0.2, 0.01])] : FARAWAY.steps.filter((k) => k || rows === 2)).flatMap((k) => [...(k ? [[false, 99, 1]] : []), [true, 99, 1], [true, 99, 0.67], [true, 99, 0.67, true]].map(([o, far, air, push = false]) => [k * W.goal, o, far, air, push, rows, !!a.walkIn && at < 4]))); // (never near the start: bossplace-far.js. Room before it goes first: where the walk stays short, the start moves)
  const sx = Math.floor(a.inst.starts.me.x / T), sy = Math.floor(a.inst.starts.me.y / T);
  for ([goal, over, reach, wide, shove, front, strict] of tries) { roomy = front > 4; front = Math.floor(front); // (in the end anywhere on its floor)
    const seen = new Set([y0 * cols + x0]), line = [[x0, y0]]; // (walking out from where it stood: the first that fits is the nearest)
    if (!near && reach > REACH) { seen.add(sy * cols + sx); line.push([sx, sy]); } // (cut off where it stood: over there too, where one can walk)
    const walkOut = (x, y) => { for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { const u = x + dx, v = y + dy, k = v * cols + u; if (seen.has(k) || (reach < 99 && (Math.abs(u - x0) > reach || Math.abs(v - y0) > reach)) || !(u > 0 && v > 0 && u < cols && v < map.rows) || !a.ground.canStand(map, u * T + 8, v * T + 8, walker)) continue; seen.add(k); line.push([u, v]); } };
    if (!goal) { for (let i = 0; i < line.length; i++) walkOut(...line[i]); const far = ([x, y]) => { const d = W.far(x, y + 1); return d < Infinity ? d : -1; }; line.sort((m, n) => far(n) - far(m)); } // (nowhere far enough: the farthest there is)
    for (let i = 0; i < line.length; i++) {
      const [x, y] = line[i];
      if ((!goal || (W.far(x, y + 1) >= goal && W.far(x, y + 1) < Infinity)) && fits(x, y) && !parts(x, y)) {
        const gone = (map.props || []).filter((q) => q.y >= y - up && q.y <= y + front && q.x + (q.w || 1) > x - half && q.x <= x + half);
        if (gone.length) {
          map.propTiles = map.propTiles.slice(); for (const q of gone) for (let k = 0; k < (q.w || 1); k++) map.propTiles[q.y * cols + q.x + k] = null;
          map.props = map.props.filter((q) => !gone.includes(q)); if (Array.isArray(map.advProps)) map.advProps = map.advProps.filter((q) => !gone.includes(q));
        }
        if (x !== x0 || y !== y0) Object.assign(way, { x: x * T + 8, y: y * T + 12 });
        const inside = (u, v) => u >= x - half - 1 && u <= x + half + 1 && v >= y - up - 1 && v <= y + front;
        if (shove) for (const q of light) { // (each to the nearest ground beside it that one can walk to)
          if (!inside(Math.floor(q.x / T), Math.floor(q.y / T))) continue;
          const to = line.concat(rest(seen, line, x, y)).filter(([u, v]) => !inside(u, v) && !light.some((o) => o !== q && Math.hypot(o.x - u * T - 8, o.y - v * T - 8) < 20) && !heavy.some((o) => Math.hypot(o.x - u * T - 8, o.y - v * T - 8) < 30)).sort((m, n) => Math.hypot(m[0] * T + 8 - q.x, m[1] * T + 8 - q.y) - Math.hypot(n[0] * T + 8 - q.x, n[1] * T + 8 - q.y))[0];
          if (to) Object.assign(q, { x: to[0] * T + 8, y: to[1] * T + 8 }, q.home ? { home: { x: to[0] * T + 8, y: to[1] * T + 8 } } : {});
        }
        return true;
      }
      if (goal) walkOut(x, y);
    }
  }
  return false;
}
/** The way in is a thing one walks round, not through: `n` tiles across its foot are shut, unless that would cut anything on
 * the map off from the start or shut someone in. */
function block(a, way, n) {
  if (!n) return;
  const map = a.map, ty = Math.floor((way.y - 6) / T), was = map.propTiles, tx0 = Array.isArray(n) ? Math.floor(way.x / T) : Math.round(way.x / T - n / 2);
  const list = Array.isArray(n) ? n.map(([dx, dy]) => [tx0 + dx, ty + dy]) : Array.from({ length: n }, (_, k) => [tx0 + k, ty]), inBox = (q) => list.some(([x, y]) => Math.abs(q.x - x * T - 8) < 22 && Math.abs(q.y - y * T - 8) < 24);
  if (list.some(([x, y]) => x < 1 || x >= map.cols - 1 || y < 1) || a.foes.some(inBox) || a.things.some((t) => t !== way && t.kind !== "stone_guide" && inBox(t)) || (inBox(me(a)) && !a.walkIn)) return;
  const from = inBox(me(a)) ? { x: way.x, y: way.y + 1.5 * T } : a.inst.starts.me; // (the start itself moves away from it: bossplace-far.js)
  const flood = () => reachable(map.cols, Math.floor(a.place.h0 / T), T, (x, y) => a.ground.canStand(map, x, y, walker), from);
  const count = (r) => r.reduce((k, v) => k + v, 0);
  const before = count(flood());
  map.propTiles = was.slice();
  for (const [x, y] of list) if (!map.propTiles[y * map.cols + x]) map.propTiles[y * map.cols + x] = "geode_chamber"; // (what stood there stays)
  if (before - count(flood()) > list.length * 3 + 6) { map.propTiles = was; return; } // (more lost than the tiles it stands on and their edge)
  a.place.shut = { x: list[0][0], y: ty, n: list.length };
}

/** (prototype grand_ways) A tall stone at each side of the way in, well off it, where the ground is free and nothing is cut off. */
function stonesBy(a, way) {
  const map = a.map, cols = map.cols, ty = Math.floor((way.y - 6) / T), tx = Math.floor(way.x / T), end = Math.floor(a.place.h0 / T), stand = (x, y) => a.ground.canStand(map, x, y, walker);
  const count = () => reachable(cols, end, T, stand, a.inst.starts.me).reduce((k, v) => k + v, 0); way.stones = [];
  for (const side of [-1, 1]) for (const d of [8, 9, 10]) {
    const x = side < 0 ? tx - d : tx + d - 1, tiles = [[x, ty], [x + 1, ty]], at = { x: (x + 1) * T, y: ty * T + 12 }; let clear = x > 1 && x < cols - 3;
    for (let v = ty - 1; v <= ty + 1 && clear; v++) for (let u = x - 1; u <= x + 2; u++) if (map.propTiles[v * cols + u] || !stand(u * T + 8, v * T + 8)) { clear = false; break; }
    if (!clear || [...a.things.filter((t) => t !== way), ...a.foes, me(a)].some((q) => Math.abs(q.x - at.x) < 52 && q.y > at.y - 100 && q.y < at.y + 44)) continue;
    const was = map.propTiles, before = count(); map.propTiles = was.slice(); for (const [u, v] of tiles) map.propTiles[v * cols + u] = "geode_chamber";
    if (before - count() > 12) { map.propTiles = was; continue; }
    map.propTiles = was.slice(); if ([true, false].some((asIs) => narrows(a, tiles.map(([u, v]) => [u - tx, v - ty]), tx, ty, asIs))) { map.propTiles = was; continue; } for (const [u, v] of tiles) map.propTiles[v * cols + u] = "geode_chamber"; // (nor in the widest creature's way)
    way.stones.push({ ...at, n: (tx + (side > 0 ? 1 : 0)) % 3 }); break;
  }
}
/** The last card answered: the way in gives. It waits for the cards to be off the screen (tick). */
export function arm(a) { a.place.state = "armed"; a.place.t = 0; return [{ kind: "place-armed", boss: a.place.boss }]; }
/** Whether the world stands still for the way in or the climb. */
export const holding = (a) => !!a.place && ((a.place.stair && a.place.stair.st === "rises") || a.place.state === "enter" || a.place.state === "climb" || (a.place.state === "open" && !a.place.ready));
/** Whether the way in stands open and waits for the player. */
export const openNow = (a) => !!a.place && a.place.state === "open" && !!a.place.ready && !a.place.walks && !(a.place.row.enter === "fall" && !a.place.broke);
/** Whether the boss is called but not met: the area above is still the player's to walk. */
export const waiting = (a) => !!a.place && !a.place.crossed && (a.place.state === "armed" || a.place.state === "open");
/** Whether the fog's clock stands still: on the road. */
export const calm = (a) => !!a.place && a.place.state === "road";
/** Whether the creature is off the area's own map. */
export const away = (a) => !!a.place && a.place.crossed;
/** The Marid's way in, seen whole (with his drawn pictures, `place.grabs`): he comes up out of the lamp's spout, reaches for
 * the creature, lifts it, and draws it in with him. Seconds from its start; after it the entrance goes on into the dark. */
export const GRAB = { rises: 0.25, reaches: 1.39, lifts: 1.72, closes: 1.96, held: 2.08, pulls: 2.56, gone: 3.34, ends: 3.86, on: 1.15 };
/** Any press during an entrance that was seen before: straight to the fight. */
export function skip(a) {
  const p = a.place;
  if (p && p.walks && p.state === "open" && !p.ready && p.o > 0.3) { p.o = Math.max(p.o, p.sea.ends); return true; } // (prototype tide_walk: also the first time)
  if (p && p.breach && p.state === "open" && !p.ready && p.o > 0.3) { p.o = Math.max(p.o, opensIn(a)); return true; }
  if (p && p.stair && p.stair.st === "rises") { if (p.stair.t >= ICE.TAP_S) p.stair.skip = true; return !!p.stair.skip; } // (the way out opens: also the first time)
  if (!p || !p.seen) return false;
  if (p.state === "open" && !p.ready) { p.o = Math.max(p.o, STEPS[p.row.enter].s); return true; } // (the opening alone: one still steps in oneself)
  if (p.state !== "enter") return false;
  p.skip = true;
  return true;
}
/** What was earned above and is still lying there: into the pocket now, said once the fight begins. */
function gather(a, api, events, laidToo = false) {
  let n = 0;
  for (const d of a.drops) {
    if (d.gone || (d.laid && !laidToo)) continue;
    if (d.kind === "letters") n += d.n; else if (d.kind === "item") api.addItem(d.item, events);
  }
  a.drops = [];
  if (n) { a.run.letters += n; events.push({ kind: "letters", n, x: me(a).x, y: me(a).y, total: a.run.letters }); }
}
/** Down (or up) to a room of the boss's place. */
function cross(a, to, api) {
  a.zones = a.zones.filter((z) => z.landed);
  a.finishing = null;
  api.moveMe(to);
  a.inst.starts = { ...a.inst.starts, me: { x: to.x, y: to.y } }; // (what looks for "a spot one can walk to" starts from here now)
  a.place.crossed = true;
}
function fallIn(a, api, events) {
  const p = a.place, chests = p.road.chests.map((q) => down(q, p.yr));
  gather(a, api, p.later);
  for (const t of a.things) { // (a chest already paid into, or opened and not yet chosen from, is not lost: it waits on the road)
    const paid = !t.open && (t.kept > 0) && !t.lit, choosing = !!(t.choices && t.choices.length && !t.picked);
    if ((paid || choosing) && !t.secret && t.kind !== "waystone" && chests.length) Object.assign(t, chests.shift(), { brought: true, hidden: false });
  }
  for (const t of a.things) { // (nor a Muffle whose cage is open or who is dug up: it comes along, and its cards can be finished by the fire)
    if (!CW.isCrew(t) || t.done || !(t.ready || t.got > 0) || !chests.length) continue;
    Object.assign(t, chests.shift(), { brought: true, hidden: false, ready: true });
    p.later.push({ kind: "place-brought", who: t.who });
  }
  if (a.shop) Object.assign(a.shop, down(p.road.shop, p.yr));
  a.foes = [];
  a.engaged = null; a.picked = null;
  cross(a, p.walks && p.shuts != null ? { x: me(a).x, y: me(a).y } : down(p.arena.land, p.ya), api); // (walked there: it stands where it stands)
  if (p.row.arena.calm && a.hazard) { a.hazard.calmUntil = a.hazard.t + 1e6; a.hazard.cues = []; } // (no weather in there but his)
  if (a.hazard && p.row.arena.see && api.brighten) api.brighten(a.hazard, { see: p.row.arena.see, veil: p.row.arena.veil });
  const boss = down(p.arena.boss, p.ya);
  if (a.hazard && a.hazard.lights) a.hazard.lights.push({ x: boss.x, y: boss.y - 14, r: 84, until: a.inst.time + 0.2 }); // (a light on him while he is shown; his own fight brings its own)
  const woke = api.wake({ x: boss.x - 60, y: boss.y + 30 }); // (wakeGuardian puts him up and to the right of what it is given)
  if (p.row.hail) p.hail = woke; else events.push(...woke);
  const f = a.foes.find((q) => q.id === a.guardian);
  if (f) { f.home = { ...boss }; if ((a.bossIdeas || p.guide) && p.row.arena.still && !f.show) f.show = JSON.parse(JSON.stringify({ ...p.row.arena.still, lights: [] })); } // (a copy all through: his fight writes in it) // (he is seen as himself while the world still stands)
}
// ---------- the way in stands open (STEPS) ----------
function enter(a, t, events) {
  const p = a.place;
  p.state = "enter"; p.t = t; p.down = false;
  events.push({ kind: "place-enter", boss: p.boss });
}
/** The opening's own ground: a round one (the hole), else a box, `y1` to `y2`; `to`: which way in it leads. */
function mouthOf(a) {
  const p = a.place, w = a.things.find((t) => t.kind === "waystone"), ty = Math.floor((w.y - 6) / T);
  switch (p.row.enter) {
    case "upsteps": return { x: w.x - 8, y: ty * T + 8, hw: 14, y1: ty * T - 2, y2: ty * T + 12, to: { x: 0, y: -1 } };
    case "ride": return { x: w.x + 20, y: ty * T + 8, hw: 11, y1: ty * T - 2, y2: ty * T + 12, to: { x: 0, y: -1 } };
    case "fall": return { x: w.x + HOLE.x, y: w.y + HOLE.y, r: HOLE.r, to: null };
    case "ebb": { const s = p.line[0], up = p.line[1].y < s.y ? -1 : 1, y = up > 0 ? (ty + 2) * T : (ty - 1) * T; return { x: s.x, y: y + up * 10, hw: 44, y1: up > 0 ? y : y - 400, y2: up > 0 ? y + 400 : y, to: { x: 0, y: up } }; }
    case "crater": return { x: w.x, y: ty * T - (p.lake.rows.length ? 8 : 4), hw: 24, y1: (ty - 5) * T, y2: ty * T - 1, to: { x: 0, y: -1 } };
    case "volcano": { const y = p.lake.foot - GR.VOLCANO.up; return { x: w.x, y: y + 2, hw: 24, y1: y - 16, y2: y + 14, to: { x: 0, y: -1 } }; }
    case "sunken": return { x: w.x, y: ty * T - 56, hw: 24, y1: ty * T - 72, y2: ty * T - 46, to: { x: 0, y: -1 } }; // (up its lower steps, on foot)
    case "gate": return { x: w.x, y: ty * T + 8, hw: 34, y1: ty * T - 2, y2: ty * T + 11, to: { x: 0, y: -1 } };
    case "follow": if (p.breach) return BR.mouthIn(p.breach); { const g = p.guide.to; return { x: g.x, y: g.y - 8, hw: 15, y1: g.y - 40, y2: g.y + 2, to: { x: 0, y: -1 } }; }
    case "icefall": case "shelf": return { x: w.x, y: ty * T + 8, hw: 14, y1: ty * T - 2, y2: ty * T + 11, to: { x: 0, y: -1 } };
    case "cart": return { x: w.x, y: ty * T + 9, hw: 11, y1: ty * T - 2, y2: ty * T + 12, to: { x: 0, y: -1 } };
    case "stair": return { x: w.x, y: ty * T + 6, hw: 30, y1: ty * T - 2, y2: ty * T + 9, to: { x: 0, y: -1 } };
    default: return { x: w.x, y: ty * T + 5, hw: 20, y1: ty * T - 6, y2: ty * T + 8, to: { x: 0, y: -1 } };
  }
}
/** How deep in the opening a spot is: under 1 it is in it. */
const inMouth = (z, q) => (z.r ? dist(z, q) / z.r : Math.max(Math.abs(q.x - z.x) / z.hw, Math.abs(q.y - (z.y1 + z.y2) / 2) / ((z.y2 - z.y1) / 2)));
/** The last card is answered and the cards are off the screen: the way in opens. */
function opens(a, events) {
  const p = a.place, s = STEPS[p.row.enter], way = a.things.find((t) => t.kind === "waystone"), free = p.row.enter === "crater" && !p.lake.rows.length ? [[0, -1]] : p.row.enter === "volcano" ? p.lake.lane : s.free;
  p.state = "open"; p.o = 0; p.ready = false; p.away = false; p.broke = false;
  a.zones = a.zones.filter((z) => z.landed);
  if (free) { const map = a.map, x = Math.floor(way.x / T), y = Math.floor((way.y - 6) / T); map.propTiles = map.propTiles.slice(); for (const [dx, dy] of free) map.propTiles[(y + dy) * map.cols + x + dx] = null; }
  p.mouth = mouthOf(a); p.wants = false;
  if (p.walks) { p.sea = SEA.plan(p.line, isleAt(p)); p.shuts = null; }
  if (p.guide) { Object.assign(way, { x: p.mouth.x, y: p.mouth.y + 14 }); p.line = p.breach ? [{ x: p.mouth.x, y: BR.CLEFT.foot - 10 }, { x: p.mouth.x + p.breach.side * 30, y: BR.CLEFT.foot - 10 }] : [{ x: p.mouth.x, y: p.mouth.y }, { x: p.mouth.x, y: p.mouth.y - 44 }]; } // (the way in is where it went)
  if (p.breach) way.wide = 92; // (from before the cleft on)
  if (p.row.enter === "fall") way.wide = 60; // (its hole lies before it: the button is there all round the hole)
  events.push({ kind: "place-open", boss: p.boss });
}
/** The island on the sheet. */
const isleAt = (p) => ({ ...down(p.arena.isle, p.ya), rx: p.arena.isle.rx, ry: p.arena.isle.ry });
/** (prototype tide_walk, bossplace-tide.js) The bell tolls and the sea parts; then the path is ground, and the player's to walk;
 * in its last steps the sea closes behind. True: the world stands still this step. */
function walksOut(a, h, events, api) {
  const p = a.place, m = me(a), s = p.sea, was = p.o;
  if (!p.ready) {
    p.o += h;
    if (ebb(a)) events.push(repaint(m)); // (the ground first: the sea still lies over it, seacover.js)
    SEA.BELL.tolls.forEach((t, k) => { if (was < t && p.o >= t) events.push({ kind: "place-toll", n: k, x: p.line[0].x, y: p.line[0].y }); });
    if (p.o < (a.stillPicture ? SEA.BELL.still : s.ends)) return true;
    p.o = s.ends; p.ready = true; if (ebb(a)) events.push(repaint(m)); if (m) p.stoodAt = { x: m.x, y: m.y };
    api.halt();
    events.push({ kind: "place-ready", boss: p.boss, x: p.line[0].x, y: p.line[0].y });
    return false;
  }
  if (!m || m.fainted || a.over) return false;
  if (p.stoodAt && dist(p.stoodAt, m) > 8) p.stoodAt = null;
  const isle = isleAt(p), at = SEA.onLine(p.line, s, m), out = SEA.outOf(isle, m), near = at.off < 90 || dist(p.mouth, m) < CALM_R;
  if (near) quietDown(a, m);
  if (near !== !!p.nearIt) { p.nearIt = near; if (near && p.leftIt) events.push({ kind: "place-ready", boss: p.boss, again: true, x: p.line[0].x, y: p.line[0].y }); if (!near) p.leftIt = true; }
  if (p.shuts == null) {
    if (a.seal || a.picking || !(out < 1.2 || (at.off < 48 && at.s > s.shore - SEA.SHUT.near))) return false;
    p.shuts = Math.max(0, Math.min(at.s, s.shore) - SEA.SHUT.behind);
    events.push({ kind: "place-shuts", boss: p.boss, x: m.x, y: m.y });
  }
  p.shuts = Math.min(s.shore, p.shuts + SEA.SHUT.pace * h);
  if (!a.jump && out > 1 && at.s < p.shuts + 6) { const q = SEA.pointAt(p.line, s, Math.min(s.len, p.shuts + 6)); m.x += (q.x - m.x) * Math.min(1, h * 14); m.y += (q.y - m.y) * Math.min(1, h * 14); } // (the water carries it along)
  if (p.shuts < s.shore || a.jump || a.seal || a.picking || a.inst.aiming || (a.inst.quiz && !a.over)) return false;
  if (SEA.outOf(isle, m) > 0.95) { // (its last step onto the sand)
    const q = SEA.pointAt(p.line, s, s.len), d = dist(q, m), k = Math.min(1, (130 * h) / (d || 1)); if (Math.abs(q.x - m.x) > 2) m.face = q.x < m.x ? -1 : 1;
    m.x += (q.x - m.x) * k; m.y += (q.y - m.y) * k; return true;
  }
  if (closeBehind(a)) events.push(repaint(m));
  stepIn(a, events, api);
  return true;
}
/** s after a chest's cards or choice beside an open way in, before a step can lead in (prototype walk_in_ways). */
const AFTER_S = 1;
/** Where the arrow at the picture's edge points while a way in stands open: "none" (hidden), a spot, or null (as ever). */
function arrowOf(a) {
  const p = a.place; if (p.state === "won" && p.stair && p.stair.st === "up") return ICE.stepOf(p.stair, me(a)) >= 0 ? "none" : { x: p.stair.x, y: p.stair.y - 24 }; // (the way out out of sight)
  if (p.crossed || p.state !== "open") return null;
  if (p.walks) { if (!p.ready || p.stoodAt) return "none"; return p.nearIt ? { x: isleAt(p).x, y: isleAt(p).y } : null; }
  return !a.walkIn ? null : p.ready ? { x: p.mouth.x, y: p.mouth.y } : "none";
}
/** How long the world stands still while it opens (s). */
const opensIn = (a) => (a.place.breach ? (a.stillPicture ? BR.BREACH.still : BR.BREACH.ends) : STEPS[a.place.row.enter].s);
/** The stone figure is through the wall: from now on there is ground where it went. */
function breaks(a) {
  const p = a.place, map = a.map, cols = map.cols; if (p.broken) return false;
  p.broken = true;
  const G = map.advTiles || map.tiles; BR.kindsAfter(map.canyon.kind, (i) => G[i] !== "dungeon_wall" && G[i] !== WALL, cols, p.breach); map.canyon.cut = 1; // (its pictures are made anew)
  return true;
}
/** The opening as it is seen, or null when none stands open (prototype walk_in_ways). */
const faceNow = (a) => (a.walkIn && a.place && !a.place.walks && a.place.state === "open" && a.place.ready ? WAYS.faceOf(a.place.row.enter, a.things.find((t) => t.kind === "waystone"), a.place.mouth, a.place.breach) : null);
/** Where one walks to, to go in. */
const inAt = (p) => (p.row.enter === "upsteps" ? { x: p.mouth.x, y: p.mouth.y2 } : { x: p.mouth.x, y: p.mouth.r ? p.mouth.y : (p.mouth.y1 + p.mouth.y2) / 2 });
/** A walk asked for: a tap anywhere on the opening or its steps means "in" (Chris, 2026-12-30: they tapped the mountains in the arch, and
 * nothing happened). Returns where to walk, or null for any other walk, which forgets an "in" from before. */
export function tapWay(a, cmd) {
  const p = a.place; if (!p || (!cmd.goTo && !(cmd.move && (cmd.move.x || cmd.move.y)))) return null;
  p.wants = false;
  const f = cmd.goTo && faceNow(a); if (!f || !WAYS.inFace(f, cmd.goTo)) return null;
  p.wants = true; p.wantAt = a.inst.time;
  return inAt(p);
}
/** The way in before its flashcards (Chris, 2026-12-30: "it's just not obvious where to stand. I think instead it should be a solid thing
 * that you can't walk through, and it should be a button that you press"): the tiles it stands on as a box in world px, or null. */
function standsAt(a) {
  const p = a.place; if (!p || !a.walkIn || p.crossed || p.state !== "way") return null;
  const w = a.things.find((t) => t.kind === "waystone"), n = p.row.way.solid; if (!w || w.awake) return null;
  if (!Array.isArray(n) || !n.length) { const h = n ? n * 8 : 34; return { way: w, x0: w.x - h, x1: w.x + h, y0: w.y - (n ? 20 : 30), y1: w.y + 2 }; }
  const tx = Math.floor(w.x / T), ty = Math.floor((w.y - 6) / T), xs = n.map((q) => q[0]), ys = n.map((q) => q[1]);
  return { way: w, x0: (tx + Math.min(...xs)) * T, x1: (tx + Math.max(...xs) + 1) * T, y0: (ty + Math.min(...ys)) * T, y1: (ty + Math.max(...ys) + 1) * T };
}
/** px: this near its front or its sides the button is there; `keep`: once there, till this many times as far; `tall`: a tap on its picture. */
export const REACH = { px: 34, front: 60, keep: 1.6, tall: 84 };
/** How far off its button is there, px, for feet at `m`: a wide half circle before it, less at its sides. */
export const buttonAt = (a, m) => { const b = standsAt(a); return b && m.y > b.y1 ? REACH.front : REACH.px; };
/** px round a way in where nothing else offers a button: its own reach, and as far as a find's. */
export const FREE = 70;
const rooted = (t) => !!(t.secret || t.marks || t.patches || t.crate || t.slab); // (it belongs to the very tiles it lies on)
/** Tiles of free ground before a way in and at its sides: room for the widest creature to pass and to turn (Chris, 2026-12-30: "I don't want
 * it to block the path"). Small things that stand there are gone; what the map is made of, landmarks, gates and bridges stay. */
export const ROOM = 6;
const BUILT = /bridge|door|gate|grate|stair|ladder|wall|fence|rail|dam|dock|pier/;
const clutter = (map, n, tx, ty) => {
  const xs = n.length ? n.map((q) => q[0]) : [-2, 2], x0 = tx + Math.min(...xs) - ROOM, x1 = tx + Math.max(...xs) + ROOM, y0 = ty + (n.length ? Math.min(...n.map((q) => q[1])) : 0) - 1, y1 = ty + ROOM + 1;
  return (map.props || []).filter((q) => q.y >= y0 && q.y <= y1 && q.x + (q.w || 1) > x0 && q.x <= x1 && !q.landmark && !(q.adv && AREA_PROPS[q.adv] && AREA_PROPS[q.adv].landmark) && !BUILT.test(q.adv || q.id || ""));
};
/** Whether something as wide as the widest creature (five tiles) could pass before `solid` stood there at (x, y) and can't any more. */
function narrows(a, solid, x, y, asIs = false) {
  const map = a.map, cols = map.cols, end = Math.floor(a.height / T), was = map.propTiles, free = was.slice(); if (!asIs) for (const q of clutter(map, solid, x, y)) for (let k = 0; k < (q.w || 1); k++) free[q.y * cols + q.x + k] = null;
  for (const [dx, dy] of solid) free[(y + dy) * cols + x + dx] = null;
  const parts = () => { // (each tile's part of the map, for the widest)
    const g = new Uint8Array(cols * end), c = new Int32Array(cols * end).fill(-1); for (let v = 0; v < end; v++) for (let u = 0; u < cols; u++) if (a.ground.canStand(map, u * T + 8, v * T + 8, walker)) g[v * cols + u] = 1;
    const on = (i) => { const u = i % cols; return i >= 0 && i < g.length && u > 1 && u < cols - 2 && g[i] && g[i - 1] && g[i - 2] && g[i + 1] && g[i + 2]; }; let n = 0;
    for (let i = 0; i < g.length; i++) if (c[i] < 0 && on(i)) { const q = [i]; c[i] = n; while (q.length) { const j = q.pop(); for (const d of [1, -1, cols, -cols]) if (c[j + d] === -1 && on(j + d)) { c[j + d] = n; q.push(j + d); } } n++; }
    return c;
  };
  map.propTiles = free; const before = parts(); map.propTiles = free.slice(); for (const [dx, dy] of solid) map.propTiles[(y + dy) * cols + x + dx] = "geode_chamber"; const after = parts(); map.propTiles = was;
  const seen = new Map(); for (let i = 0; i < after.length; i++) if (after[i] >= 0) { const m = seen.get(before[i]) || seen.set(before[i], new Map()).get(before[i]); m.set(after[i], (m.get(after[i]) || 0) + 1); }
  for (const m of seen.values()) if ([...m.values()].sort((p, q) => q - p).slice(1).some((k) => k > 6)) return true;
  return false;
}
export function roomRound(a, way) {
  const map = a.map, cols = map.cols, n = Array.isArray(a.place.row.way.solid) ? a.place.row.way.solid : [], cx = Math.floor(way.x / T), cy = Math.floor((way.y - 6) / T), before = a.place.row.inWall || way.way === "big_gate" ? (map.props || []).filter((q) => q.landmark && q.y > cy && q.y <= cy + ROOM + 1 && q.x + (q.w || 1) > cx - 4 && q.x <= cx + 4) : [], gone = [...new Set([...clutter(map, n, cx, cy), ...before])]; // (the one hall there is has its own wall right before the gate: that goes too)
  if (gone.length) {
  const tx = Math.floor(way.x / T), ty = Math.floor((way.y - 6) / T), own = new Set(a.place.shut ? n.map(([dx, dy]) => (ty + dy) * cols + tx + dx) : []);
  map.propTiles = map.propTiles.slice(); for (const q of gone) for (let k = 0; k < (q.w || 1); k++) map.propTiles[q.y * cols + q.x + k] = own.has(q.y * cols + q.x + k) ? "geode_chamber" : null; // (under the way in itself it stays shut)
  map.props = map.props.filter((q) => !gone.includes(q)); if (Array.isArray(map.advProps)) map.advProps = map.advProps.filter((q) => !gone.includes(q));
  }
  for (const st of way.stones || []) { // (a tall stone beside it that would now shut the widest creature out: gone)
    const at = Math.round(st.x / T) - 1 - cx, row = Math.floor(st.y / T) - cy; if (!narrows(a, [[at, row], [at + 1, row]], cx, cy, true)) continue;
    map.propTiles = map.propTiles.slice(); for (const k of [0, 1]) map.propTiles[(cy + row) * cols + cx + at + k] = null; st.off = true;
  }
  if (way.stones) way.stones = way.stones.filter((st) => !st.off);
}
/** No find beside a way in (Chris, 2026-12-30: a satchel's button took the place of the way's): a satchel, a chest or a Muffle to be found
 * there lies a few tiles further off, not on the side one comes from, or there well before it (the boss's worn picture lies there: bosshints.js clueSpot). What belongs to its own ground stays: siteFor keeps clear of it. */
export function clearFinds(a, way) {
  const own = (t) => t === way || t.kind === "sleeping_boss" || t.kind === "stone_guide" || rooted(t), close = (q) => { const r = reachOf(a, way, q); return r !== null && r < FREE; };
  const me = a.inst.starts.me, to = Math.atan2(me.y - way.y, me.x - way.x), inFront = (p, far) => dist(p, way) < far && Math.cos(Math.atan2(p.y - way.y, p.x - way.x) - to) > 0.5;
  for (const t of a.things) {
    if (own(t) || !close(t)) continue; let best = null;
    for (const far of [1e9, 240, 0]) for (let r = 2; r <= 16 && !best; r++) for (let i = 0; i < 24; i++) {
      const p = a.ground.safeSpotNear(a.map, t.x + Math.cos(i * 0.2618) * r * T, t.y + Math.sin(i * 0.2618) * r * T, walker, { from: a.inst.starts.me }); if (!p || p.y > a.place.h0 - 24 || dist(p, way) < FREE || inFront(p, far)) continue;
      const w = reachOf(a, way, p); if ((w !== null && w < FREE + 4) || dist(p, a.inst.starts.me) < 60 || a.things.some((o) => o !== t && dist(o, p) < 44) || (Math.abs(p.x - way.x) < 40 && p.y > way.y && p.y < way.y + 130)) continue;
      if (!best || dist(p, t) < dist(best, t)) best = p;
    }
    if (best) Object.assign(t, { x: best.x, y: best.y });
  }
}
/** How far the feet `m` are from it, px (its picture's back doesn't count: Infinity), or null when this isn't such a way in. */
export function reachOf(a, t, m) {
  const b = standsAt(a); if (!b || t !== b.way) return null;
  if (m.y < b.y0 - 2 && m.x > b.x0 && m.x < b.x1) return Infinity;
  return Math.hypot(Math.max(0, b.x0 - m.x, m.x - b.x1), Math.max(0, b.y0 - m.y, m.y - b.y1));
}
/** A tap on the thing itself: where to walk, and once there its flashcards open by themselves (advbattle.js step, "way-press"). */
export function tapThing(a, cmd) {
  const p = a.place; if (!p || !(cmd.goTo || (cmd.move && (cmd.move.x || cmd.move.y)))) return null;
  p.asks = null; const b = cmd.goTo && !a.seal ? standsAt(a) : null, q = cmd.goTo; if (!b || q.x < b.x0 - 12 || q.x > b.x1 + 12 || q.y > b.y1 + 4 || q.y < b.y1 - (p.row.tall || REACH.tall)) return null;
  p.asks = a.inst.time; const at = a.ground.safeSpotNear(a.map, b.way.x, b.y1 + 14, walker, { from: me(a) }); return at ? { x: at.x, y: at.y } : null;
}
/** Asked for, and the creature is there: true once. */
export function answersTap(a, near) {
  const p = a.place; if (!p || p.asks == null) return false;
  if (a.seal || a.over || a.inst.time - p.asks > 12 || p.state !== "way") { p.asks = null; return false; }
  if (!near || near.kind !== "waystone") return false;
  const b = standsAt(a), m = me(a); if (!b || (Math.hypot(m.vx || 0, m.vy || 0) > 8 && Math.hypot(m.x - b.way.x, m.y - b.y1 - 14) > 12)) return false; // (it walks to its front first)
  p.asks = null; return true;
}
/** The button beside it: the same. */
export function wantIn(a) { const p = a.place; if (!faceNow(a) || a.seal || a.over) return null; p.wants = true; p.wantAt = a.inst.time; return inAt(p); }
/** Whether the button is there: an open way in, or the start of the path through the parted sea. */
export const offersIn = (a) => openNow(a) || (!!a.walkIn && !!a.place && a.place.state === "open" && !!a.place.ready && (!a.place.walks || a.place.shuts == null));
/** Out along the path through the sea: where to walk. */
export const seaEnd = (a) => (a.place && a.place.walks ? isleAt(a.place) : null);
/** It opens, then it waits. True: the world stands still this step (while it opens). */
function standsOpen(a, h, events, api) {
  if (a.place.walks) return walksOut(a, h, events, api);
  const p = a.place, m = me(a), z = p.mouth, fall = p.row.enter === "fall";
  p.o += h;
  if (p.row.enter === "ebb" && ebb(a)) events.push(repaint(m));
  const on = !!m && inMouth(z, m) < (z.r ? 1.25 : 1);
  if (p.breach && !p.laid && (p.o >= BR.BREACH.hit - BR.BREACH.lays || a.stillPicture)) { p.laid = true; change(a, BR.cleftTiles(p.breach).map(([x, y]) => [y * a.map.cols + x, "red_earth"])); events.push(repaint(m)); }
  if (p.breach && (p.o >= BR.BREACH.hit || a.stillPicture) && breaks(a)) events.push({ kind: "place-breach", boss: p.boss, x: p.breach.edge, y: BR.CLEFT.foot }, repaint(m));
  if (!p.ready) {
    if (p.o < opensIn(a) && !(fall && on && p.o >= 0.5)) return true; // (somebody on the spot has the creature back sooner)
    p.ready = true; p.away = !on;
    if (fall) { p.broke = !on; p.hold = on ? GRACE : 0; }
    api.halt();
    events.push({ kind: fall && on ? "place-cracks" : "place-ready", boss: p.boss, x: z.x, y: z.y });
    return false;
  }
  if (!m || m.fainted || a.over) return false;
  const near = dist(z, m) < (z.r || z.hw) + CALM_R || (!!p.lake && !!p.lake.big && Math.abs(m.x - z.x) < CALM_R && m.y > z.y && m.y < p.lake.foot + 70 + CALM_R); // (the volcano: from before its bridge all the way up)
  if (near) quietDown(a, m);
  if (fall && !p.broke) { p.hold -= h; if (!on) p.away = true; if (!on || p.hold <= 0) { p.broke = true; if (!on) events.push({ kind: "place-ready", boss: p.boss, x: z.x, y: z.y }); } else return false; }
  if (near !== !!p.nearIt) { p.nearIt = near; if (near && p.leftIt) events.push({ kind: "place-ready", boss: p.boss, again: true, x: z.x, y: z.y }); if (!near) p.leftIt = true; } // (back beside it: said again)
  if (a.walkIn && (a.seal || a.picking)) p.busyAt = a.inst.time;
  if (a.jump || a.seal || a.picking || (a.inst.quiz && a.inst.quiz.card)) return false;
  if (a.walkIn && a.inst.time - (p.busyAt ?? -9) < AFTER_S) { p.away = false; p.wantAt = a.inst.time; return false; } // (prototype walk_in_ways: a chest beside it has just been opened; the next step toward it counts)
  if (a.walkIn && p.wants) { // (asked for: it walks to the foot by itself, and in)
    const cw = a.inst.ctl && a.inst.ctl.me, foot = inAt(p), d = dist(foot, m), there = (fall ? inMouth(z, m) < 1 : d < 14 || inMouth(z, m) < 0.8), stuck = !(cw && cw.dest) || a.inst.time - p.wantAt > 6;
    if (there || (stuck && d < 64)) { p.wants = false; stepIn(a, events, api); return true; }
    if (stuck) p.wants = false;
    return false;
  }
  const c = a.inst.ctl && a.inst.ctl.me, q = inMouth(z, m), past = !!(c && c.dest && inMouth(z, c.dest) >= 1.15);
  if (past && z.r) round(a, z, m, c);
  if (past && q < 1.12) { besideIt(a, z, m, c.dest); return false; } // (on its way somewhere else: round it, never in)
  const wide = a.walkIn && !fall && !p.breach ? faceNow(a) : null, going = wide && c && (c.move && (c.move.x || c.move.y) ? c.move : c.dest ? { x: c.dest.x - m.x, y: c.dest.y - m.y } : null);
  if (going && !(past && !WAYS.inFace(wide, c.dest)) && WAYS.goesIn(wide, z, m, going)) { stepIn(a, events, api); return true; } // (Chris, 2026-12-30: "the area that you walk to enter it is like big enough")
  const push = !!(c && c.move && z.to && c.move.x * z.to.x + c.move.y * z.to.y > 0.35);
  if (q >= 1) { // (held against the opening's own foot, a little beside the way in: in as well)
    p.away = true; const f = push && !fall ? faceNow(a) : null;
    if (f && c.move.x * z.to.x + c.move.y * z.to.y > 0.7 && WAYS.inFace(f, { x: m.x + z.to.x * 12, y: m.y + z.to.y * 12 }) && dist(inAt(p), m) < 44) { stepIn(a, events, api); return true; }
    return false;
  }
  if (a.walkIn && !fall && !push) return false; // (only on purpose: never underfoot)
  if (!a.walkIn && !fall && !p.away && !push && !(c && c.dest)) return false; // (it stood here already as it opened: its next step in counts)
  stepIn(a, events, api);
  return true;
}
/** In: by walking into it, by the button, or (tests, coming back to a boss) told to. */
export function stepIn(a, events, api = null) {
  const p = a.place, m = me(a);
  if (!openNow(a) && !(p.state === "open" && p.ready)) return false;
  p.broke = true;
  p.hop = p.row.enter === "fall" ? { x: m.x, y: m.y } : null;
  if (api) api.halt();
  enter(a, p.walks ? ENTER.drop + SLIDE.more : p.hop && dist(p.hop, p.mouth) < 8 ? ENTER.fall - 0.05 : STEPS[p.row.enter].go, events); // (walked there: he rises at once)
  return true;
}
const ways = new WeakMap(), holed = new WeakMap(); // (the walk last looked at, and the ground with the hole shut, an area)
/** A walk tapped to somewhere beyond the hole goes round it. */
function round(a, z, m, c) {
  if (!c.path || !c.path.length || ways.get(a) === c.path) return;
  ways.set(a, c.path);
  const line = [m, ...c.path], cuts = line.some((v, i) => { if (!i) return false; const u = line[i - 1], n = Math.max(1, Math.ceil(dist(u, v) / 3)); for (let k = 0; k <= n; k++) if (dist({ x: u.x + ((v.x - u.x) * k) / n, y: u.y + ((v.y - u.y) * k) / n }, z) < z.r * 1.15) return true; return false; });
  if (!cuts) return;
  let map = holed.get(a);
  if (!map || map.was !== a.map.propTiles) { // (the same ground with the hole shut: the way is looked for on that)
    const shut = a.map.propTiles.slice(); map = { ...a.map, propTiles: shut, was: a.map.propTiles };
    for (let y = Math.floor((z.y - 40) / T); y <= (z.y + 40) / T; y++) for (let x = Math.floor((z.x - 40) / T); x <= (z.x + 40) / T; x++) { const u = Math.max(x * T, Math.min(x * T + T, z.x)), v = Math.max(y * T, Math.min(y * T + T, z.y)); if (Math.hypot(u - z.x, v - z.y) < z.r * 0.95 && !shut[y * map.cols + x]) shut[y * map.cols + x] = "geode_chamber"; }
    holed.set(a, map);
  }
  const way = a.ground.findPath(map, { x: m.x, y: m.y }, c.dest, { type: m.type, species: m.species });
  if (way && way.length) { c.path = way; ways.set(a, way); }
}
/** Kept off the opening's edge, a little further along it toward where the walk goes. */
function besideIt(a, z, m, to) {
  const c = z.r ? z : { x: z.x, y: (z.y1 + z.y2) / 2 }, stand = (x, y) => a.ground.canStand(a.map, x, y, walker);
  if (!z.r) return;
  const at = Math.atan2(m.y - c.y, m.x - c.x), want = Math.atan2(to.y - c.y, to.x - c.x), turn = Math.atan2(Math.sin(want - at), Math.cos(want - at)) >= 0 ? 1 : -1;
  for (const s of [turn, -turn]) for (const k of [0.09, 0.05, 0]) { const x = c.x + Math.cos(at + s * k) * z.r * 1.14, y = c.y + Math.sin(at + s * k) * z.r * 1.14; if (stand(x, y)) { m.x = x; m.y = y; return; } }
}
/** Nothing attacks beside the open way in: the ordinary foes close by slink off, what guards something stays by it, the weather holds. */
function quietDown(a, m) {
  const t = a.inst.time;
  for (const f of a.foes) {
    if (f.leave || f.guardian || dist(f, m) > 260) continue;
    if (f.guard || f.adv) { f.nextAt = Math.max(f.nextAt || 0, t + 0.6); if (!f.act) continue; f.act = null; } else { f.leave = 1e-6; f.act = null; }
    a.zones = a.zones.filter((q) => q.foe !== f.id || q.landed);
  }
  if (a.hazard) { a.hazard.calmUntil = Math.max(a.hazard.calmUntil || 0, a.hazard.t + 0.6); if (a.hazard.cues && a.hazard.cues.length) a.hazard.cues = []; }
}
/** Every step, before the world's own. True: the world stands still this step. */
export function tick(a, h, events, api) {
  const p = a.place, m = me(a);
  if (p.lake && !p.crossed) cool(a, events);
  if (p.state === "way") {
    if (!p.told && m && !m.fainted && !a.seal) {
      const w = a.things.find((t) => t.kind === "waystone");
      if (a.things.some((t) => t.cloaked && dist(t, m) < 90)) p.hush = a.inst.time + 2.4; // (something hidden close by is about to be found and spoken of: this is said after it)
      if (dist(w, m) < TELL_R && !(p.hush > a.inst.time)) { p.told = true; const alone = a.things.find((t) => CW.isCrew(t) && t.told && !t.done && !t.ready); events.push({ kind: "place-tell", boss: p.boss, low: (p.lake ? p.lake.foot : w.y) < m.y + 8, who: alone ? alone.who : null, chests: a.things.some((t) => !t.open && !t.gone && !t.hidden && !t.secret && !t.cloaked && ["satchel", "big", "vault", "cart", "shrine"].includes(t.kind)) }); }
    }
    return false;
  }
  if (p.state === "armed") {
    if (a.seal || a.picking || a.jump || (a.inst.quiz && !a.over)) return false;
    api.halt();
    if (STEPS[p.row.enter]) { opens(a, events); return true; }
    enter(a, 0, events);
    return true;
  }
  if (p.state === "open") return standsOpen(a, h, events, api);
  if (p.state === "enter" && p.slim && p.row.enter === "upsteps") { // (to the foot of the steps, up them, and into the mist: bossplace-ways.js)
    if (!p.march) { p.march = WAYS.planArch(a.things.find((t) => t.kind === "waystone"), m); p.t = 0; }
    p.t = p.skip ? p.march.ends : p.t + h;
    const q = WAYS.archAt(p.march, p.t); if (Math.abs(q.x - m.x) > 0.5) m.face = q.x < m.x ? -1 : 1;
    m.x = q.x; m.y = q.y;
    if (p.t >= p.march.ends && !p.done) { p.done = true; events.push({ kind: "place-fight", boss: p.boss }); api.finish(events); }
    return true;
  }
  if (p.state === "enter" && p.slim) { // (nobody to meet: on the way on, and the area ends)
    if (!p.from) p.from = { x: m.x, y: m.y };
    p.t = p.skip ? p.row.ends : p.t + h;
    const q = along([p.from, { x: p.mouth.x, y: p.mouth.y + 2 }, { x: p.mouth.x, y: p.mouth.y - (p.row.climbs || 10) }], (p.t - STEPS[p.row.enter].go) / (p.row.walks || 0.6));
    if (Math.abs(q.x - m.x) > 0.5) m.face = q.x < m.x ? -1 : 1;
    m.x = q.x; m.y = q.y;
    if (p.t >= p.row.ends && !p.done) { p.done = true; events.push({ kind: "place-fight", boss: p.boss }); api.finish(events); }
    return true;
  }
  if (p.state === "enter") {
    if (p.grabs && !p.skip && (p.g || 0) < GRAB.ends) { p.g = (p.g || 0) + h; if (p.g >= GRAB.ends) p.t = GRAB.on; return true; }
    const was = p.t, tide = !!p.path, late = tide ? SLIDE.more : 0;
    p.t = p.skip ? enterEnd(a, p) : p.t + h;
    if (tide) { p.o = (p.o || 0) + h; if (ebb(a)) events.push(repaint(m)); }
    if (p.hop && !p.down) { const k = clamp01((p.t - STEPS.fall.go) / (ENTER.fall - STEPS.fall.go)); m.x = p.hop.x + (p.mouth.x - p.hop.x) * k; m.y = p.hop.y + (p.mouth.y - p.hop.y) * k; if (Math.abs(p.mouth.x - p.hop.x) > 2) m.face = p.mouth.x < p.hop.x ? -1 : 1; } // (over the hole, and only then down)
    if (p.line && !p.down && !p.walks) { // in plain sight: over the bridge, down the stair, under the gate; down the bare way, and the sea shuts it once one is well past
      if (!p.from) p.from = { x: m.x, y: m.y };
      const whole = [p.from, ...p.line], q = tide && !p.joined ? (p.t < SLIDE.cut ? along(whole, (p.t - SLIDE.from) / (SLIDE.cut - SLIDE.from)) : along(p.line2, (p.t - SLIDE.cut) / (ENTER.drop + late - SLIDE.cut))) : along(whole, (p.t - SLIDE.from) / (ENTER.drop + late - SLIDE.from));
      if (Math.abs(q.x - m.x) > 0.5) m.face = q.x < m.x ? -1 : 1;
      if (tide && !p.joined && !p.cut && p.t >= SLIDE.cut) { p.cut = true; api.moveMe(q); }
      m.x = q.x; m.y = q.y;
    }
    if ((p.row.enter === "stair" || p.row.enter === "sunken") && !p.skip) for (const [k, at] of MURMURS.entries()) if (was < at && p.t >= at) events.push({ kind: "place-murmur", boss: p.boss, n: k + 1 });
    if (!p.down && p.t >= ENTER.drop + late) { p.down = true; fallIn(a, api, events); events.push({ kind: "place-land", boss: p.boss }); }
    if (p.hail && p.t >= (p.art && p.row.wakes ? ENTER.end : p.row.hail)) { events.push(...p.hail); p.hail = null; }
    if (p.down && p.row.arena.stir) { const f = a.foes.find((q) => q.id === a.guardian); if (f && f.show) p.row.arena.stir(f.show, clamp01((p.t - ENTER.land) / (p.row.hail + 0.2 - ENTER.land)), f, (p.arena.heaps || []).map((q) => down(q, p.ya))); }
    if (p.arena.rubs && p.t >= ENTER.land + 0.35 && rub(a, 1)) events.push(repaint(m));
    if (p.t < enterEnd(a, p)) return true;
    if (closeBehind(a)) events.push(repaint(m));
    p.fightAt = a.inst.time;
    p.state = "arena"; a.popUntil = 0;
    api.halt();
    events.push(...p.later.splice(0), { kind: "place-fight", boss: p.boss });
    return true;
  }
  if (p.state === "arena" && p.arena.rubs) rubOut(a, events);
  if (p.state === "arena" && p.row.arena.closes && p.arena.rings) seaIn(a, events);
  if (p.state === "won" && p.stair) return stairTick(a, h, events, api);
  if (p.state === "climb") {
    const C = p.stair && p.stair.go ? ICE.climbS(p.stair) : CLIMB;
    p.t += h;
    if (C !== CLIMB && !p.down) { const q = ICE.climbAt(p.stair, p.stair.go, p.t); m.x = q.x; m.y = q.y; } // (up the steps, into the light)
    if (!p.down && p.t >= C.mid) { p.down = true; comeOut(a, api, events); }
    if (p.t < C.end) return true;
    p.state = "road";
    events.push(...p.later.splice(0));
    return true;
  }
  return false;
}
/** The sea takes the seabed's edge back as its leviathan weakens: a ring of shallow water each time. It slows and never traps,
 * and lies outside the ground its own fight chooses its sandbars from. */
function seaIn(a, events) {
  const p = a.place, f = a.foes.find((q) => q.id === a.guardian), k = p.taken || 0;
  if (!f || f.leave || k >= p.row.arena.closes.length || f.hp > f.max * p.row.arena.closes[k]) return;
  p.taken = k + 1;
  change(a, p.arena.rings[k].filter(([x, y]) => !(a.map.propTiles && a.map.propTiles[(y + p.ya) * a.map.cols + x])).map(([x, y]) => [(y + p.ya) * a.map.cols + x, "shallows"]));
  events.push({ kind: "place-sea", boss: p.boss, x: f.x, y: f.y }, repaint(f));
}
/** The room loses its drawing, `n` rings of it by now: what stood there is gone, and only its pencil line is left. */
function rub(a, n) {
  const p = a.place, map = a.map, r = p.arena.ringOf;
  if (!p.down || (p.rubbed || 0) >= n) return false;
  p.rubbed = n; p.rubAt = a.inst.time;
  const gone = (map.props || []).filter((q) => q.y >= p.ya && q.y < p.ya + p.arena.p.rows && p.arena.p.at(q.x, q.y - p.ya) !== p.arena.p.fill && r(q.x, q.y - p.ya) < n);
  if (gone.length) {
    p.lost = [...(p.lost || []), ...gone];
    map.propTiles = map.propTiles.slice(); for (const q of gone) for (let k = 0; k < q.w; k++) map.propTiles[q.y * map.cols + q.x + k] = null;
    map.props = map.props.filter((q) => !gone.includes(q)); if (Array.isArray(map.advProps)) map.advProps = map.advProps.filter((q) => !gone.includes(q));
  }
  return true;
}
function rubOut(a, events) {
  const p = a.place, f = a.foes.find((q) => q.id === a.guardian), n = 1 + p.row.arena.rubs.filter((k) => f && f.hp <= f.max * k).length;
  if (!f || f.leave || !rub(a, n)) return;
  p.rubFrom = { x: f.x, y: f.y };
  events.push({ kind: "place-rub", boss: p.boss, x: f.x, y: f.y }, repaint(f));
}
/** Beaten: it is all drawn in again; a thing only where nobody stands. */
function redraw(a, f) {
  const p = a.place, map = a.map;
  p.redrawn = a.inst.time; p.rubFrom = { x: f.x, y: f.y };
  const back = (p.lost || []).filter((q) => !a.inst.mine.some((m) => Math.abs(m.x - (q.x + q.w / 2) * T) < q.w * 8 + 18 && Math.abs(m.y - q.y * T - 8) < 26));
  map.propTiles = map.propTiles.slice(); for (const q of back) for (let k = 0; k < q.w; k++) map.propTiles[q.y * map.cols + q.x + k] = q.id;
  stand(map, back); p.lost = [];
}
/** The boss is beaten: the roads on are the ones that would have risen here (`doors`, `sealed`: advbattle.js roadsRise), and
 * they stand on the road outside. From now the area is won, whatever happens. False: more of them than the fork has room for
 * (the door screen shows them instead, as it does when an area has no room). */
export function won(a, doors, sealed, f, events) {
  const p = a.place, n = a.wagonOn ? 1 : doors.length + (sealed ? 1 : 0);
  a.roadsStanding = { doors, sealed: sealed ? { area: sealed.area, cards: sealed.cards, word: null } : null };
  if (n > p.road.forks.length) { a.roadsLeft = a.roadsStanding; return false; }
  for (const o of a.foes) if (!o.leave) { o.leave = 1e-6; o.act = null; }
  a.zones = a.zones.filter((z) => z.landed);
  p.state = "won"; p.doors = doors; p.sealed = sealed;
  pave(a.map, p.road, p.yr, n, a.ground);
  a.sealedShown = !!sealed;
  a.roadsUp = true;
  const exit = exitOn(a, p.row);
  if (exit) p.stair = { st: "waits", t: 0, from: { x: f.x, y: f.y }, ...(exit.cools ? { hot: hotTiles(a.map.advTiles || a.map.tiles, a.map.cols, p.ya, p.ya + p.row.arena.rows, exit.cools.what, f) } : {}) }; // (prototypes ice_stairs, lava_stairs: after a quiet moment a staircase rises, stairTick)
  else oldWayOut(a, f);
  events.push({ kind: "place-won", boss: p.boss, x: f.x, y: f.y }, repaint(f)); // (the second: for the road, now that it is known how many ways it forks)
  if (!exit) openGate(a);
  if (p.arena.rubs) redraw(a, f);
  for (const [dx, dy] of p.row.out.solid || []) { // (its pillars stand there now, unless somebody does)
    const x = Math.floor(p.arena.out.x / T) + dx, y = Math.floor(p.arena.out.y / T) + p.ya + dy;
    if (!a.inst.mine.some((q) => Math.hypot(q.x - x * T - 8, q.y - y * T - 8) < 30)) { a.map.propTiles = a.map.propTiles.slice(); a.map.propTiles[y * a.map.cols + x] = "pillar"; }
  }
  if (p.row.arena.calm) a.hazard = null; // (the sky's own dangers don't come in after him)
  return true;
}
/** The way out as a picture with a button beside it. */
function oldWayOut(a, f) { const p = a.place; a.things.push({ id: ++a.seq, kind: "way_out", look: p.row.out.look, ...down(p.arena.out, p.ya), from: { x: f.x, y: f.y }, at: a.inst.time }); }

// ---------- the staircase out of the lake (prototype ice_stairs; bossplace-stair.js has its rules) ----------
/** Its place is chosen and the ground made ready; the scene begins. */
function raise(a, events) {
  const p = a.place, map = a.map, cols = map.cols, m = me(a), { from, hot = null } = p.stair, exit = exitOn(a, p.row);
  const free = (x, y) => !(map.propTiles && map.propTiles[y * cols + x]) && !WATERY.has(map.tiles[y * cols + x]) && a.ground.canStand(map, x * T + 8, y * T + 8, walker);
  const reach = (cells) => { const off = new Set(cells.map(([x, y]) => y * cols + x)), got = reachable(cols, map.rows, T, (x, y) => !off.has(Math.floor(y / T) * cols + Math.floor(x / T)) && a.ground.canStand(map, x, y, walker), m); return (x, y) => !!got[y * cols + x]; };
  const s = p.arena.hall ? ICE.stands(down(p.arena.hall, p.ya), p.row.out.exit) : ICE.plan({ spot: from, mid: down(p.arena.mid, p.ya), y0: p.ya, clear: [m], free, reach, look: p.row.out.exit });
  if (!s) { if (hot) harden(a, hot, exit); p.stair = null; openGate(a); events.push(repaint(m)); oldWayOut(a, from); events.push({ kind: "place-won", boss: p.boss, x: from.x, y: from.y, again: true }); return; }
  p.stair = { ...s, st: a.stillPicture ? "up" : "rises", t: a.stillPicture ? ICE.timesOf(s.look).ends : 0, at: a.inst.time, on: false, said: -99, saw: { x: from.x, y: from.y }, ...(hot ? { hot, from } : {}) };
  const wet = ICE.walked(s).filter(([x, y]) => !free(x, y)).map(([x, y]) => [y * cols + x, exit.lays]);
  p.stair.wet = wet;
  if (p.stair.st === "up") layGround(a, events); // (else once the steps lie over it: its snow would show before them)
  map.propTiles = map.propTiles.slice();
  for (const [x, y] of ICE.walked(s)) map.propTiles[y * cols + x] = null;
  for (const [x, y] of ICE.shut(s)) if (!map.propTiles[y * cols + x]) map.propTiles[y * cols + x] = "pillar"; // (nothing is drawn for it but the stair)
  let k = 0;
  for (const d of [...a.drops, ...a.things]) if (!d.gone && ICE.under(s, d, 2)) { d.x = s.x + (((k % 5) - 2) * 15); d.y = s.y + 14 + Math.floor(k / 5) * 10; k += 1; } // (what lay there lies before its foot now)
  a.things.push({ id: ++a.seq, kind: "way_out", look: exit.mark, x: s.x, y: s.y - 4, from, at: a.inst.time });
  if (p.stair.st === "up") events.push({ kind: "place-stairs", boss: p.boss, x: s.x, y: s.y });
}
/** The floor under the staircase where there was water or wall. */
function layGround(a, events) {
  const s = a.place.stair, wet = s.wet || [], hot = s.hot && !s.cold; s.wet = null;
  if (hot) { s.cold = true; harden(a, s.hot, exitOn(a, a.place.row)); }
  if (wet.length) change(a, wet);
  if (wet.length || hot) events.push(repaint(me(a)));
}
/** What was lava is hard ground, and its light is out (prototype lava_stairs). */
function harden(a, hot, exit) {
  change(a, hot.map(([x, y]) => [y * a.map.cols + x, exit.cools.to])); dim(a, hot, 99);
}
/** The lights that lay on the lava go out with it, the nearest to him first; `t`: seconds since he was beaten. */
function dim(a, hot, t) {
  if (!a.hazard || !a.hazard.lights || !hot.length) return;
  const on = new Set(hot.map(([x, y]) => `${x},${y}`)), from = a.place.stair.from, far = (q) => Math.hypot(q.x - from.x, q.y - from.y), lo = far({ x: hot[0][0] * T + 8, y: hot[0][1] * T + 8 }), z = hot[hot.length - 1], hi = far({ x: z[0] * T + 8, y: z[1] * T + 8 });
  a.hazard.lights = a.hazard.lights.filter((l) => {
    if (l.hot == null) { if (l.until !== Infinity && l.until != null || !on.has(`${Math.floor(l.x / T)},${Math.floor(l.y / T)}`)) return true; l.hot = l.r; }
    const k = clamp01((t - coolsAt(far(l), lo, hi)) / 0.7); l.r = l.hot * (1 - k); return k < 1;
  });
}
/** What is worth having and still lies in his room: "letters", "chest", or a Muffle's id. */
function leftHere(a) {
  const p = a.place, here = (q) => q.y > p.ya * T && q.y < (p.ya + p.row.arena.rows) * T;
  const muffle = a.things.find((t) => CW.isCrew(t) && !t.done && !t.hidden && here(t));
  if (muffle) return { muffle: muffle.who };
  if (a.things.some((t) => ["satchel", "big", "vault", "cart", "shrine"].includes(t.kind) && !t.open && !t.gone && !t.hidden && here(t))) return { what: "chest" };
  return a.drops.some((d) => !d.gone && (d.kind === "letters" || d.kind === "item") && here(d)) ? { what: a.drops.some((d) => !d.gone && d.kind === "item" && here(d)) ? "item" : "letters" } : null;
}
/** true while the world stands still for it. */
function stairTick(a, h, events, api) {
  const p = a.place, s = p.stair, m = me(a);
  if (s.hot && !s.cold && s.st !== "up") { if (s.st === "waits" && s.t < COOL.from && s.t + h >= COOL.from) events.push({ kind: "place-cool", boss: p.boss, x: s.from.x, y: s.from.y }); dim(a, s.hot, cooledFor(s)); }
  if (s.st === "waits") {
    s.t += h;
    if (s.t < ICE.RISES.quiet || a.seal || a.picking || a.jump || a.finishing || (a.inst.quiz && !a.over) || !m || m.fainted) return false;
    raise(a, events);
    if (!holding(a)) return false;
    api.halt();
    return true;
  }
  if (s.st === "rises") {
    const R = ICE.timesOf(s.look), was = s.t; s.t = s.skip ? R.ends : s.t + h;
    if (s.skip) { /* (a tap: straight to its end, without all its thuds at once) */ }
    else if (ICE.shapeOf(s).there) { const H = EXITS[p.row.out.exit].art.hall, n = H.stages.length - 1; const loose = H.stones || H.bricks || []; for (const [k, q] of loose.entries()) { const t = q.at + 0.5; if (was < t && s.t >= t) events.push({ kind: "place-thud", n: k + 1, last: !!H.stones && k === loose.length - 1, x: s.x, y: s.top }); } for (let k = 1; k < n; k++) { const t = ICE.stageAt(k, n, R); if (was < t && s.t >= t) events.push({ kind: "place-thud", n: k, last: k === n - 1, x: s.x, y: s.top }); } }
    else for (let k = 0; k < s.n; k++) { const t = ICE.beginsAt(k, s.n) + ICE.RISES.each * 0.7; if (was < t && s.t >= t) events.push({ kind: "place-thud", n: k, last: k === s.n - 1, x: s.x, y: s.y - ICE.stepAt(s, k).low - 6 }); }
    if (was < R.roof && s.t >= R.roof) events.push({ kind: "place-roof", boss: p.boss, x: s.x, y: s.top });
    if (was < R.glint && s.t >= R.glint && !s.skip) events.push({ kind: "place-glint", x: s.x, y: s.top });
    if (s.t < R.ends) return true;
    s.st = "up"; s.at = a.inst.time; layGround(a, events);
    events.push({ kind: "place-stairs", boss: p.boss, x: s.x, y: s.y });
    return false;
  }
  if (!m || m.fainted || a.jump || a.over || a.seal || a.picking || a.inst.quiz) return false;
  { const c = a.inst.ctl && a.inst.ctl.me, dx = m.hold ? 0 : ICE.takenIn(s, m, c && c.move, h); if (dx && a.ground.canStand(a.map, m.x + dx, m.y, walker)) m.x += dx; } // (stick and keys; a tap already leads onto them)
  m.x += ICE.led(s, m, h);
  const on = ICE.stepOf(s, m) >= 0;
  if (on && !s.on && a.inst.time - s.said > 6) { const left = leftHere(a); if (left) { s.said = a.inst.time; events.push({ kind: "place-left", ...left }); } }
  s.on = on;
  if (!ICE.begins(s, m)) return false;
  s.go = { x: m.x, y: m.y }; p.state = "climb"; p.t = 0; p.down = false;
  api.halt();
  events.push({ kind: "place-climb", boss: p.boss });
  return true;
}
/** A saved run is put back: a staircase that was rising stands; the sea has parted. */
export function settled(a) {
  const p = a.place; if (p && p.walks && p.state === "open" && !p.ready) { ebb(a); p.o = p.sea.ends; p.ready = true; }
  const s = a.place && a.place.stair;
  if (s && s.n && !(Math.abs(ICE.tall(s) - (s.y - s.top)) < 0.5)) { // (saved with the staircase as it was before 2026-12-30, narrowing and shut above: the old way out stands at its foot, with its button)
    a.things = a.things.filter((t) => !/_stairs$/.test(t.look || "")); a.place.stair = null; oldWayOut(a, { x: s.x, y: s.y + 14 }); return;
  }
  if (s && s.st === "rises") { s.st = "up"; s.t = ICE.timesOf(s.look).ends; s.at = -9; layGround(a, []); }
}
/** Seconds the ground has been cooling. */
const cooledFor = (s) => (s.st === "waits" ? s.t : s.st === "rises" ? ICE.RISES.quiet + s.t : 99);
/** The button beside a staircase that has one: where it sends the creature, out through the opening; else null. */
export const stairWay = (a, id) => { const s = a.place && a.place.stair, t = a.things.find((q) => q.id === id); return s && t && t.kind === "way_out" && usable(a, t) ? { x: s.x, y: s.top - 8 } : null; };
/** A tap on the staircase walks up it. */
export const tapStair = (a, to) => { const s = a.place && a.place.state === "won" && a.place.stair; return s && s.st === "up" ? ICE.tapped(s, to) : null; };
/** Whether the creature is on its steps (a little slower there), and how high it is shown. */
const outside = (p) => p.state === "road" || (p.state === "climb" && p.down); // (`down` alone is no answer: it is true from the landing in his room on)
export const onStair = (a, m) => { const s = a.place && a.place.stair; return !!s && s.st === "up" && !outside(a.place) && ICE.stepOf(s, m) >= 0; };
export const stairLift = (a, q) => (onStair(a, q) ? ICE.liftAt(a.place.stair, q) * ICE.sizeOn(a.place.stair, q) : 0);
/** How large it is shown on a staircase that narrows into the picture (way-depth.js); 1 anywhere else. */
export const stairSize = (a, q) => { const l = a.place && a.place.lake; if (l && l.big && !a.place.crossed && !a.place.down && onHill(l, q)) return sizeAt(GR.stairUp(l), q.y); const g = a.place && !a.place.crossed && !a.place.down && a.place.steps; if (g && q.y < g.foot && q.y > g.top - 8 && Math.abs(q.x - g.x) < 30) return sizeAt(g, q.y); const s = a.place && a.place.stair; return s && s.st === "up" && !outside(a.place) ? ICE.sizeOn(s, q) : 1; };
/** (prototype grand_ways) A way in with steps one walks up on the map itself. */
export const walksUp = (a) => !!a.place && !!((a.place.lake && a.place.lake.big) || a.place.row.inWall);

function comeOut(a, api, events) {
  const p = a.place, doors = p.doors, sealed = p.sealed, n = a.wagonOn ? 1 : doors.length + (sealed ? 1 : 0), at = p.road.forks[n - 1].map((q) => down(q, p.yr));
  gather(a, api, p.later, true); // (all that lies in his room)
  a.foes = []; a.engaged = null; a.picked = null;
  a.hazard = null; // (open air)
  cross(a, down({ x: p.road.land.x, y: p.road.land.y + 6 }, p.yr), api);
  a.things.push({ id: ++a.seq, kind: "road_hole", look: p.row.road.from, ...down(p.road.hole, p.yr) }, { id: ++a.seq, kind: "rest_fire", ...down(p.road.fire, p.yr) });
  if (a.wagonOn) a.things.push({ id: ++a.seq, kind: "road", wagon: true, x: at[0].x, y: at[0].y, door: { area: (doors[0] || sealed).area }, label: null, open: false }); // (prototype road_fork: one wagon, and the choice comes on the way)
  else doors.forEach((d, i) => a.things.push({ id: ++a.seq, kind: "road", x: at[i].x, y: at[i].y, door: { ...d }, label: d.label || null, open: false, sign: true }));
  if (sealed && !a.wagonOn) { const q = at[doors.length]; a.things.push({ id: ++a.seq, kind: "sealed_door", x: q.x, y: q.y, need: sealed.cards, got: 0, open: false, road: sealed.area, label: sealed.label }); }
  a.roadsUp = doors.length > 0 || !!a.wagonOn; // (only the sealed door: "Walk on" is offered beside it, as ever)
  events.push({ kind: "place-road", boss: p.boss, count: n, x: at[0].x, y: at[0].y });
}

// ---------- what stands there ----------
const KINDS = { way_out: "climb", rest_fire: "rest", road_hole: null, shop_place: null };
export const isOurs = (t) => !!t && Object.hasOwn(KINDS, t.kind);
export const usable = (a, t) => (t.kind === "way_out" ? !!a.place && a.place.state === "won" && (!a.place.stair || (a.place.stair.st === "up" && !!a.place.row.out.climb)) : t.kind === "rest_fire" ? !!a.place && a.place.state === "road" && !a.place.rested : false);
/** What the button offers there (advbattle.js nearThing). */
export const nearOf = (a, t) => ({ thing: t.id, kind: t.way ? "enter" : KINDS[t.kind], letters: 0, cards: 0, can: true, why: null });
/** The button pressed there: up the way out, or a rest at the fire. */
export function use(a, id, api) {
  const t = a.things.find((x) => x.id === id), p = a.place;
  if (p && t && t.way && openNow(a) && !a.walkIn && !a.over && !a.seal && !a.jump) { const ev = []; stepIn(a, ev, api); return ev; }
  if (!p || !isOurs(t) || !usable(a, t) || a.over || a.seal) return [];
  if (t.kind === "way_out") { p.state = "climb"; p.t = 0; p.down = false; api.halt(); return [{ kind: "place-climb", boss: p.boss }]; }
  p.rested = true;
  p.healed = a.inst.mine.map((f) => { const was = f.hp; if (!f.fainted) f.hp = Math.min(f.max, f.hp + f.max * REST); return f.hp - was; });
  return [{ kind: "place-rest", x: t.x, y: t.y }];
}
/** What creature `i` has for the run's next area: without what the fire showed it, which every run gets between areas. */
export const hpOf = (a, i) => { const f = a.inst.mine[i], k = a.place && a.place.healed ? a.place.healed[i] || 0 : 0; return k ? Math.max(1, f.hp - k) : f.hp; };

/** The cover over the lava while it goes hard, and a moment longer: until the ground under it is painted anew. */
function coolingOf(a) {
  const s = a.place.stair; if (!s || !s.hot || a.stillPicture) return null;
  const since = s.st === "up" ? a.inst.time - s.at : 0, left = 1 - clamp01((since - 1.4) / COOL.melts);
  return left > 0 ? { hot: s.hot, from: s.from, t: cooledFor(s) + (s.st === "up" ? since : 0), left } : null;
}
/** For the screen (view().adv.place). */
export function view(a) {
  const p = a.place, r = p.row, way = a.things.find((t) => t.kind === "waystone"), g = p.crossed ? a.foes.find((f) => f.id === a.guardian) : null;
  const room = p.crossed && p.state !== "road" && !(p.state === "climb" && p.down);
  const off = room && r.out.look === "raft" ? a.things.find((t) => t.kind === "way_out") : null;
  return { boss: p.boss, state: p.state, t: p.t, o: p.o || 0, arrow: arrowOf(a), lit: !!a.walkIn, open: p.state === "open", ready: openNow(a), broke: !!p.broke, mouth: p.mouth && !p.crossed ? p.mouth : null, hop: p.hop || null, enter: r.enter, march: p.march && p.state === "enter" ? { ...WAYS.archAt(p.march, p.t), walk: p.march.walk, t: p.t } : null, grab: p.grabs && p.state === "enter" ? p.g || 0 : null, afloat: off ? { x: off.x, y: off.y, at: off.at, time: a.inst.time } : null, room: room ? { id: r.arena.room, plinth: r.arena.plinth ? down(p.arena.boss, p.ya) : null, litter: p.arena.litter ? p.arena.litter.map((q) => ({ ...q, ...down(q, p.ya) })).filter((q) => !p.arena.isle || !drowned(a, q)) : null, ...down(p.arena.mid || p.arena.boss, p.ya), half: p.arena.half || null, door: p.arena.door ? down(p.arena.door, p.ya) : null, bars: p.arena.bars ? { ...down(p.arena.bars, p.ya), open: !!p.gateOpen } : null, gate: p.arena.gate && !p.gateOpen && !p.arena.bars ? p.arena.gate.map(([x, y]) => px(x, y + p.ya)) : null } : null,
    hall: room && p.arena.hall && exitOn(a, r) ? { ...down(p.arena.hall, p.ya), look: r.out.exit } : null, stair: room && p.stair && p.stair.st !== "waits" ? { ...p.stair, look: r.out.exit, now: a.inst.time, high: ICE.climbed(p.stair, me(a)) } : null, stairSoon: room && exitOn(a, r) ? r.out.exit : null, falls: room && !a.stillPicture && p.stair && p.stair.st === "waits" ? { ...p.stair.from, t: p.stair.t } : null, cooling: room ? coolingOf(a) : null, mid: p.stair && p.stair.go ? ICE.climbS(p.stair) : null, dark: p.stair ? EXITS[r.out.exit].look.fills[0] : r.out.dark || null, noAir: p.state === "road" || (p.state === "climb" && p.down) || (room && r.arena.air === false), walk: p.walks && p.sea && p.ebbed ? { line: p.line, sea: p.sea, t: p.ready ? p.sea.ends : p.o, shuts: p.state === "open" ? p.shuts : p.sea.shore, isle: isleAt(p), tiles: a.map.advTiles || a.map.tiles, still: !!a.stillPicture } : null, run: p.line ? { line: p.line, joined: p.joined, cut: !!p.cut, to: p.line2 && !p.joined && !p.cut ? p.line2[0] : null } : null, lake: p.lake && !p.crossed ? { x: p.lake.x, foot: p.lake.foot, big: !!p.lake.big } : null,
    rise: p.arena.rise && p.down && (p.state === "enter" || (p.state === "arena" && a.inst.time - p.fightAt < 1.2)) ? { ...down(p.arena.rise, p.ya), t: p.state === "enter" ? p.t : ENTER.end + a.inst.time - p.fightAt } : null, landed: down(p.arena.land, p.ya), paper: room && p.rubbed ? { room: p.arena, n: p.rubbed, cols: a.map.cols, y0: p.ya, lost: p.lost || [], from: p.rubFrom || down(p.arena.boss, p.ya), k: p.state === "enter" ? clamp01((p.t - ENTER.land - 0.1) / 0.85) : p.rubbed < 2 ? 1 : clamp01((a.inst.time - p.rubAt) / 1.1), back: p.redrawn != null ? clamp01((a.inst.time - p.redrawn) / 1.4) : 0 } : null,
    breach: p.breach && !p.crossed ? { ...p.breach, broken: !!p.broken } : null, guide: p.guide && !p.crossed ? p.guide : null, climb: p.state === "climb" ? { look: r.out.look, into: r.out.into || null, at: down(p.arena.out, p.ya), hole: down(p.road.hole, p.yr) } : null,
    veil: p.walks && p.cover && (a.seal || p.ebbed) && (!p.crossed || p.state === "enter" || p.state === "arena") ? { map: a.map, line: p.line, path: p.cover, isle: () => p.arena.p.adv.flatMap((g, i) => (g !== p.arena.p.fill ? [[p.ya * a.map.cols + i, g]] : [])), bare: !!p.ebbed, open: !p.ebbed || !p.sea ? null : p.ready || a.stillPicture ? Infinity : p.o < SEA.BELL.parts ? null : SEA.bareTo(p.sea, p.o), shut: p.state !== "open" ? (p.shuts == null ? null : Infinity) : p.shuts, gone: !!p.shutBehind } : null,
    bare: p.ebbed && (p.state === "enter" || p.state === "open" || (p.state === "arena" && a.inst.time - p.fightAt < 1.2)) ? { path: p.cover, y0: p.ya, floor: p.arena.p, cols: a.map.cols } : null, words: r.way, out: r.out, hailed: !p.hail, seen: p.seen, crossed: p.crossed, got: way.got, need: way.need, way: { x: way.x, y: way.y },
    name: p.state === "road" ? r.road.name : p.crossed ? r.arena.name : null, hour: p.state === "road" || (p.state === "climb" && p.down) ? r.road.hour : null,
    down: !!p.down, foe: g ? { x: g.x, y: g.y } : null, rested: p.rested };
}
