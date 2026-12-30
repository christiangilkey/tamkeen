// Live raid bosses (prototype "raid_live"; the owner, 2026-12-03: "I want raid bosses to be actual bosses inside a
// battle where multiple people must join at the same time to fight it ... special flashy moves that the players
// creatures can't learn"). The rules and numbers only, no screen and no network: raidlive.js runs the battle,
// supabase/v23-raid-live.sql keeps the lobby and who beat which week's boss.
//
// In plain words:
//   - 2 to 8 friends or guild-mates fight this week's boss together, each with their own team and their own words.
//   - The boss's health is the same share for every player (the owner's pick, picture 11 B), so it lasts about as
//     long for 2 as for 8. Someone who drops takes their share with them; back within
//     REJOIN_S, it comes back.
//   - The boss's moves are its own (BOSS_MOVES). They are kept apart from data.js MOVES on purpose: every way a
//     player's creature gets a move (levels, the shop, gifts, merging, a friend's or ranked team arriving) looks only
//     in MOVES, so a boss move can never be learned, given, merged or taken into a battle between people.
//   - Rewards come only from studying: battle XP for right answers as in any battle (rules.finishBattle, mode "raid",
//     no rating), and the week's raid reward once a week for beating the boss (rules.claimRaid). Nothing is sold;
//     fast answers pay nothing extra.

import { BOSSES, MOVES, TYPES } from "./data.js";
import { battleWords, dayNumber, weekNumber } from "./rules.js";
import { cardScale } from "./livebattle.js";
import { versionsOf } from "./raidvariants.js";
import { lamp } from "./lampwords.js";

export const RAID_MIN = 2;          // players needed to start
export const RAID_MAX = 8;          // players at most (at 8 it starts by itself; the owner: "up to 8", larger maps only)
export const GATHER_S = 180;        // a raid gathers players for this long
export const REJOIN_S = 30;         // a dropped player may come back within this, and the boss gets their share back
export const RAID_TIME_S = 300;     // the boss must go down within this, or the raid is lost
// the boss's health per player, the same for everyone (picture 11 B). 30% lower since 2026-12-12 (was 1360; the owner:
// "the raid bosses should be lowered in difficulty by maybe like 30%"): measured with tools/raid-sim.mjs at 80% right,
// a raid is won about 28% sooner with about 29% less of the party's health gone; the boss hits as hard as before.
// Halved later the same day (was 952; the owner: "half the health they have now", every boss, every raid): about
// half the right answers and half the time (tools/raid-sim.mjs, 80% right: 1.5 to 1.6 minutes instead of 2.5 to 3).
// Then 30% back up (the owner, 2026-12-13: +30% on 476, about 0.65 of the 952 before the halving).
export const SHARE_HP = 619;
export const RAGE_AT = 0.5;         // under this share of its health, the boss gets its fourth move
export const BOSS_HIT = 0.3;         // a boss move's power times this, times its attack over the creature's defence (tuned by tools/raid-sim.mjs)
// A boss move that catches a creature hits in full now (no dodge question, 2026-12-09), so its hit is this much of
// bossDamage: set by tools/raid-sim.mjs so a raid's damage stays about what it was when three answers in four halved it.
export const ZONE_HIT = 0.8;
export const WARN_S = 1;            // a boss attack's danger zone shows this long before it lands
export const BOSS_GAP_S = [2.2, 3.4]; // seconds between the boss's attacks (shorter in a rage)

// The bosses, each with its element and its four moves (the fourth only in a rage). The id is data.js BOSSES's.
// The owner, 2026-12-03: only The Forgetting for now ("I only like the idea of the mumbler but it should be renamed
// 'The forgetting' to fit with our lore"): the Mumbler's idea and look, remade as the Word Collector's purple fog,
// always dusk (his pick), with the best of both old bosses' moves. More lore bosses come only as he picks them.
// `art`: frame size in game pixels (twice a creature's 48-60) and the animations in game-art/boss/<id>/.
// Then creatures from Arabic mythology (the owner, 2026-12-04, picture 47: "all 6 with new sprites"; they replace the
// Word Jar, the Hush and the Snuffer of pictures 30-33), each with moves of its own, taking turns one a week with The
// Forgetting. Later that day he cut two of the six ("ghoul and teh bird one rukha are cut"), leaving four: the Marid
// and the Ifrit take over the Word Jar's and the Snuffer's elements and moves (picture 47); the Si'lat and the Nasnas
// have new ones. A boss joins the turns only once its drawing is approved and its art is in (`ready`); until then The
// Forgetting takes its week. The owner approved all four on 2026-12-10, from pictures of each in battle ("Decision 3,
// all of them").
export const RAID_BOSSES = {
  forgetting: { name: "The Forgetting", element: "dusk", atk: 25, def: 21, spd: 15, moves: ["babble_wave", "garble_rain", "fog_bank"], rage: "oblivion", patterns: ["lost_word", "word_lattice", "forgotten_mandala"], ready: true },
  marid: { name: "The Marid", element: "spark", atk: 24, def: 22, spd: 12, moves: ["crackle", "spilled_words", "stopper_slam"], rage: "bottled_storm", patterns: ["storm_stripes", "spilled_spiral", "bottle_grid"], ready: true },
  ifrit: { name: "The Ifrit", element: "ember", atk: 26, def: 20, spd: 14, moves: ["smoke_breath", "ember_spit", "ash_fall"], rage: "flare", patterns: ["fire_lanes", "ember_cross", "lantern_rings"], ready: true },
  silat: { name: "The Si'lat", element: "grove", atk: 23, def: 20, spd: 16, moves: ["thorn_lash", "bramble_snare", "borrowed_voice"], rage: "thicket_ring", patterns: ["thorn_mandala", "vine_lattice", "bramble_spiral"], ready: true },
  nasnas: { name: "The Nasnas", element: "dusk", atk: 25, def: 20, spd: 15, moves: ["hop_crash", "half_shadow", "wisp_chase"], rage: "split_fog", patterns: ["missing_half", "hop_trail", "split_stripes"], ready: true },
};
/** The order they take turns in, one a week (picture 33 A; the four of picture 47 kept, after The Forgetting). */
export const RAID_TURNS = ["forgetting", "marid", "ifrit", "silat", "nasnas"];
/** Whose turn can come: the approved bosses (`ready`) that have versions of their own (raidvariants.js LOOKS). The
 * owner, 2026-12-19: "I never want to see like a normal boss", so one without versions stays out until they are drawn
 * (The Forgetting's came the same day). */
export const raidTurns = () => RAID_TURNS.filter((id) => RAID_BOSSES[id] && RAID_BOSSES[id].ready && versionsOf(id).length);
const mod = (a, n) => ((a % n) + n) % n;
/** The raid boss for the week of `date`. */
export function raidBossFor(date = new Date()) {
  const turns = raidTurns();
  return turns[mod(weekNumber(date), turns.length)];
}
/** The raid boss for the day of `date`, with the prototype "raid_daily" (the owner, 2026-12-10: "I want raid bosses
 * to cycle every day"; his picks 3 A and 4 A): a new boss at each of the player's own midnights, as the farm's and
 * the pond's days. The bosses of raidTurns() take turns, in RAID_TURNS order, each the same share
 * of days. The reward stays the week's, once a week, for beating any day's boss (rules.claimRaid; the server's rows stay weekly, supabase/v23-raid-live.sql). A raid keeps the boss
 * its opener saw, so a friend joining after midnight, or in another time zone, fights that one. */
export function raidBossOfDay(date = new Date()) {
  const turns = raidTurns();
  return turns[mod(dayNumber(date), turns.length)];
}
/** The version `boss` comes in (the owner, 2026-12-19: never the normal look, and the preview shows the one you'll
 * fight): one for each of its days, the next one each time its turn comes, so all of them are seen. It is known before
 * a raid gathers, and the same for everyone in it with nothing sent or stored: the day counted is the boss's own day
 * nearest to now in world time (UTC), not the player's calendar day. A player's day is at most one off the world's, and
 * a boss's days are further apart than that, so every time zone finds the same day, also as midnight passes (of two as
 * near, the one before: a page left open since yesterday). */
export function raidVersion(boss, at = Date.now()) {
  const versions = versionsOf(boss), turns = raidTurns(), turn = turns.indexOf(boss);
  if (!versions.length) return "base"; // (no raid boss of ours: a boss from an older app)
  const today = Math.floor(Number(at) / 86400000);
  let day = today;
  for (let away = 0; away <= turns.length; away++) {
    if (mod(today - away, turns.length) === turn) { day = today - away; break; }
    if (mod(today + away, turns.length) === turn) { day = today + away; break; }
  }
  return versions[mod(Math.floor(day / turns.length) + Math.max(0, turn), versions.length)];
}
/** The older weekly guild raid's boss and its version (the owner, 2026-12-19: "I don't want to ever see a normal boss as
 * a raid boss now"): one version for the whole week, the next one each time the boss's week comes round. Worked out
 * from the week's number alone, so every guild member finds the same one with nothing sent or stored. */
export function guildRaidBoss(date = new Date()) {
  const id = raidBossFor(date), versions = versionsOf(id), turns = raidTurns();
  return { id, version: versions[mod(Math.floor(weekNumber(date) / turns.length) + turns.indexOf(id), versions.length)] };
}
/** The owner's pick (10 + picture 40 A): a raid asks only the words learned this week (from Monday); with fewer than
 * RAID_WORDS_MIN of them, the newest older words fill up to that many, so a raid can always start. */
export const RAID_WORDS_MIN = 20;
export function raidWords(vocab, now = new Date()) {
  const pool = battleWords(vocab, "unlimited"); // (words with a meaning, newest first)
  const d = new Date(now);
  const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)).getTime();
  const at = (v) => { const n = Number(v && v.created_at) || 0; return n > 1e12 ? n : n * 1000; }; // (seconds, or ms from some copies)
  const thisWeek = pool.filter((v) => at(v) >= monday).length;
  return pool.slice(0, Math.max(RAID_WORDS_MIN, thisWeek));
}
/** A boss's name to show (raid bosses first, then the old weekly bosses of data.js). */
export const raidBossName = (id) => (RAID_BOSSES[id] && RAID_BOSSES[id].name) || ((BOSSES.find((b) => b.id === id) || {}).name) || "";
// The puzzles (the owner's picks, 2026-12-03, pictures 22 and 24-28: "A then the word stones which an arrow will point
// the user towards"; 34-35: where the patches and the stones go). Both are answered with the player's own words.
//   "Find the meaning": about every MEANING_EVERY_S the fog rolls in round every player: four patches round their own
//   creature carry their own word's four meanings, and only the right one is clear when the fog lands (MEANING_S later):
//   standing on it, no damage; anywhere else, an ordinary boss hit (FOG_HIT). The boss holds its attacks meanwhile.
//   The word stones: at SHIELD_AT of its health the fog shields the boss (it can't be hurt) and STONES stones stand in a
//   ring round it. Standing on one asks a word: right lights it; wrong, a new word STONE_RETRY_S later. All lit: the
//   shield breaks, and the boss is stunned for STUN_S, taking STUN_EXTRA more damage meanwhile.
export const MEANING_EVERY_S = 40;
export const MEANING_S = 5;
export const PATCH_AWAY = 44;       // px from the creature to each patch's middle (a square round it)
export const PATCH_R = 15;          // px: a creature this close to a patch's middle stands on it
export const SHIELD_AT = 0.5;
export const STONES = 4;
export const STONE_AWAY = 150;      // px from the boss (north, east, south, west)
export const STONE_R = 14;          // px: a creature this close to a stone stands at it
export const STONE_RETRY_S = 3;
export const STUN_S = 8;
export const STUN_EXTRA = 0.5;
/** The fog's hit on whoever isn't on the right patch: as strong as an ordinary boss move, of the boss's own element. */
export const FOG_HIT = { id: "rolling_fog", name: "Rolling Fog", power: 45 };
/** The four meanings laid on the four patches: the right one on patch `right`, the others in their order round it. */
export function patchLabels(q, right) {
  const opts = q && Array.isArray(q.options) ? q.options.slice(0, 4) : [];
  const good = opts[q && q.answer];
  const others = opts.filter((_, i) => i !== (q && q.answer));
  return [0, 1, 2, 3].map((k) => (k === right ? good ?? "" : others.shift() ?? ""));
}
export const BOSS_ART = { frame: 96, anims: { idle: 4, attack: 6, hit: 2, faint: 6 } };

// Boss-only moves. `zone`: the danger zone shown on the ground first (WARN_S): circle (r), circles (n of r, on and
// round the players), ring (from r0 out to r1, a gap of `gap` px in it), line (width w, length len, from the boss
// at a player), cone (half-angle deg, reach r), sweep (a line that turns `turn` degrees), safe (everything except a
// circle of r round one spot). `power` as data.js MOVES (times BOSS_HIT and atk/def), `then` an after-effect, `warn` a longer warning than WARN_S.
const bm = (id, name, element, power, zone, extra = {}) => ({ id, name, element, power, zone, boss: true, ...extra });
export const BOSS_MOVES = [
  // The Forgetting: the Word Collector's purple fog, full of muddled stolen words
  bm("babble_wave", "Babble Wave", "dusk", 40, { kind: "ring", r0: 24, r1: 150, gap: 28 }, { text: "A ring of muddled words rolls out from The Forgetting. One side stays open: stand there, or stay far away." }),
  bm("garble_rain", "Garble Rain", "dusk", 34, { kind: "circles", n: 5, r: 22 }, { text: "Garbled letters rain down in circles round everyone. Move off the circles." }),
  bm("fog_bank", "Fog Bank", "dusk", 30, { kind: "circles", n: 4, r: 34 }, { then: "slow", text: "Banks of purple fog that slow whoever is in them." }),
  bm("oblivion", "Oblivion", "dusk", 80, { kind: "safe", r: 44 }, { warn: 2.5, text: "The fog fills the whole arena except one clear spot. Get into the clear spot." }),
  // The Marid (مارد): the mightiest of the jinn, sealed in a bottle by the Word Collector; the bottle cracked and it
  // rose out with the stolen words crackling round it (picture 47; the Word Jar's moves, the lid slam as a stopper slam)
  bm("crackle", "Crackle", "spark", 45, { kind: "circles", n: 7, r: 18, spread: true }, { text: lamp("Lightning from the cracked bottle strikes all over the arena. Find a gap.", "Lightning from the lamp strikes all over the arena. Find a gap.") }),
  bm("spilled_words", "Spilled Words", "spark", 50, { kind: "line", w: 26, len: 300 }, { text: "A stream of loose letters pours out in a line at one player. Leave the line." }),
  bm("stopper_slam", lamp("Stopper Slam", "Lid Slam"), "spark", 60, { kind: "circle", r: 40, at: "target" }, { then: "stun", text: lamp("It hurls the bottle's stopper down on one player's spot. Get out from under the circle.", "It hurls the lid of its lamp down on one player's spot. Get out from under the circle.") }),
  bm("bottled_storm", lamp("Bottled Storm", "Storm of the Lamp"), "spark", 75, { kind: "ring", r0: 60, r1: 200, gap: 0 }, { warn: 1.5, dark: true, text: "The lights go out and a ring of sparks rolls out. Stay close to the Marid, inside the ring." }),
  // The Ifrit (عفريت): a jinn of smoke and fire with ram's horns, holding the lantern tower's swallowed flame (picture 47;
  // the Snuffer's moves)
  bm("smoke_breath", "Smoke Breath", "ember", 45, { kind: "cone", deg: 40, r: 160 }, { text: "A cone of thick smoke in front of it. Step out of the cone." }),
  bm("ember_spit", "Ember Spit", "ember", 35, { kind: "circle", r: 16, at: "each" }, { homing: true, text: "A glowing ember chases each player. Keep moving." }),
  bm("ash_fall", "Ash Fall", "ember", 40, { kind: "circles", n: 5, r: 22 }, { text: "Ash rains down in circles round everyone. Move off the circles." }),
  bm("flare", "Flare", "ember", 70, { kind: "ring", r0: 24, r1: 160, gap: 28 }, { warn: 1.3, text: "The stolen lantern flame bursts out as a ring of fire. One side stays open: stand there." }),
  // The Si'lat (سعلاة): a shape-changing jinn of the thickets that calls travellers by name in a borrowed voice
  bm("thorn_lash", "Thorn Lash", "grove", 45, { kind: "cone", deg: 50, r: 140 }, { text: "Thorny vines lash out in front of it. Step out of the fan." }),
  bm("bramble_snare", "Bramble Snare", "grove", 30, { kind: "circles", n: 4, r: 30 }, { then: "slow", text: "Brambles spring up round everyone and slow whoever is caught in them." }),
  bm("borrowed_voice", "Borrowed Voice", "grove", 55, { kind: "circle", r: 42, at: "target" }, { blink: true, text: "It calls one player by name in a friend's voice, vanishes, and appears on their spot. Move off the circle." }),
  bm("thicket_ring", "Thicket Ring", "grove", 70, { kind: "ring", r0: 24, r1: 170, gap: 28 }, { warn: 1.3, text: "The thicket closes in round it as a ring. One side stays open: stand there." }),
  // The Nasnas (نسناس): half a person, hopping on one leg; its missing half is a wisp of the Word Collector's fog
  bm("hop_crash", "Hop Crash", "dusk", 55, { kind: "circle", r: 38, at: "target" }, { text: "It hops high and crashes down on one player's spot. Move off the circle." }),
  bm("half_shadow", "Half Shadow", "dusk", 45, { kind: "cone", deg: 35, r: 170 }, { text: "Its fog half lashes out in a narrow fan. Step out of the fan." }),
  bm("wisp_chase", "Wisp Chase", "dusk", 35, { kind: "circle", r: 16, at: "each" }, { homing: true, text: "A wisp of fog chases each player. Keep moving." }),
  bm("split_fog", "Split Fog", "dusk", 75, { kind: "ring", r0: 60, r1: 200, gap: 0 }, { warn: 1.5, text: "Its fog half bursts out in a wide ring. Stay close to the Nasnas, inside the ring." }),
  // Pattern attacks (decisions 85-89, the owner 2026-12-07: "all of them", three a boss): a shape over the arena in
  // two steps, the second over the gaps the first left (it shows as the first lands), or a row of spots landing one
  // after another. `pattern: true`; the shapes (crowdbattle.js openZones, inside): stripes (width w every `period`
  // px, at `angle`: a number of degrees, or "diag"/"any"), grid (stripes both ways), checker (squares of `cell`),
  // half (one side of a line through the players), petals (n of them `r` out, `pr` wide, round a `heart`), spiral
  // (`arms`, `pitch` px further out a radian), cross (arms w wide), bands (n rings w wide, `apart` px apart, the first
  // a disc in the middle), trail (n circles of r from the boss to a player). All but the trail are centred on the
  // players' middle, so the whole shape shows on a phone (the owner, 2026-12-07). Every safe gap is at least 2 tiles (32 px) wide once a
  // creature's body (8 px a side) is taken off, and step 1 warns PATTERN_WARN_S, step 2 PATTERN_STEP_S.
  bm("lost_word", "The Lost Word", "dusk", 42, { kind: "word", cell: 32 }, { pattern: true, text: "The fog writes a giant word over you, then forgets it: everything round fogs but where the word was. Step off the letters, then back onto them." }),
  bm("word_lattice", "Word Lattice", "dusk", 40, { kind: "checker", cell: 48 }, { pattern: true, text: "Word tiles light up like a checkerboard, then the other squares. Hop to a dark square." }),
  bm("forgotten_mandala", "Forgotten Mandala", "dusk", 44, { kind: "petals", n: 5, r: 72, pr: 20, heart: 22 }, { pattern: true, text: "A fog flower blooms round you, five petals and a heart, then turns. Stand between the petals." }),
  bm("storm_stripes", "Storm Stripes", "spark", 45, { kind: "stripes", w: 28, period: 76, angle: "diag" }, { pattern: true, text: "Lightning strikes in stripes across the arena, then the stripes in between. Step across." }),
  bm("spilled_spiral", "Spilled Spiral", "spark", 45, { kind: "spiral", arms: 3, w: 22, pitch: 34 }, { pattern: true, text: "Three arms of glowing letters spiral out round you, then turn. Stand between the arms." }),
  bm("bottle_grid", lamp("Bottle Grid", "Lightning Grid"), "spark", 42, { kind: "grid", w: 14, period: 64 }, { pattern: true, text: "Bolts strike a grid of lines, then the grid shifts. Stand inside a square." }),
  bm("fire_lanes", "Fire Lanes", "ember", 45, { kind: "stripes", w: 28, period: 76, angle: 0 }, { pattern: true, text: "Lanes of fire burn across the arena, then the lanes in between. Step across." }),
  bm("ember_cross", "Ember Cross", "ember", 45, { kind: "cross", arms: 4, w: 30 }, { pattern: true, text: "A cross of flame bursts out round you, then it turns. Stand between the arms." }),
  bm("lantern_rings", "Lantern Rings", "ember", 44, { kind: "bands", n: 3, w: 24, apart: 72, r0: 0 }, { pattern: true, text: "Rings of fire burn round you, then the rings in between. Stand between the rings." }),
  bm("thorn_mandala", "Thorn Mandala", "grove", 44, { kind: "petals", n: 6, r: 84, pr: 22, heart: 28 }, { pattern: true, text: "A flower of thorn petals blooms round you, then turns. Stand between the petals." }),
  bm("vine_lattice", "Vine Lattice", "grove", 40, { kind: "grid", w: 14, period: 64, angle: 45 }, { pattern: true, text: "Thorny vines criss-cross the arena, then shift. Stand inside a diamond." }),
  bm("bramble_spiral", "Bramble Spiral", "grove", 45, { kind: "spiral", arms: 2, w: 24, pitch: 24 }, { pattern: true, text: "Two bramble arms grow out in a spiral round you, then turn. Stand between the arms." }),
  bm("missing_half", "Missing Half", "dusk", 42, { kind: "half" }, { pattern: true, text: "The shadow of its missing half falls over one side of the arena, then the other. Cross the line in time." }),
  bm("hop_trail", "Hop Trail", "dusk", 38, { kind: "trail", n: 4, r: 24 }, { pattern: true, text: "It hops toward one player; each landing spot is numbered and lands in turn. Get off the row." }),
  bm("split_stripes", "Split Stripes", "dusk", 45, { kind: "stripes", w: 28, period: 76, angle: 90 }, { pattern: true, text: "Upright stripes of fog, then the stripes in between. Step across." }),
  // A mood's own move (prototype "raid_variants", raidvariants.js): a Swarming boss's chasers, one after each player,
  // in the boss's own element (crowdbattle.js openZones gives the zones the boss's type). No boss has it in its moves.
  bm("swarm_chaser", "Chaser", "dusk", 26, { kind: "circle", r: 14, at: "each" }, { homing: true, mood: true, text: "A little chaser of the boss's comes after each player. Keep moving." }),
  // Raid-only attacks (prototype "raid_variants", the owner, 2026-12-13: raid bosses "markedly different" from Adventure's).
  // Each boss's own (`raid`), used only in raids (raidvariants.js RAID_EXTRA): never in its moves above, which Adventure's
  // guardians share. zone.steps: it lands again `every` s later where each player has moved; zone.stay: it keeps hurting
  // whoever steps in for that long after it lands; kind "chain": it strikes whoever stands within r of another player.
  bm("echo_fog", "Echo Fog", "dusk", 30, { kind: "circle", r: 28, at: "each", steps: 2, every: 1.5 }, { raid: "forgetting", text: "Fog lands on everyone, then again where each of you stepped. Keep moving." }),
  bm("closing_fog", "Closing Fog", "dusk", 30, { kind: "safe", r: 100, stay: 3 }, { raid: "forgetting", warn: 2.2, text: "The fog closes in from every side and stays a moment. Get into the clear middle and stay there." }),
  bm("chain_lightning", "Chain Lightning", "spark", 50, { kind: "chain", r: 70 }, { raid: "marid", text: "Lightning jumps between players who stand close together. Spread out." }),
  bm("bottle_undertow", lamp("Bottle Undertow", "Pull of the Lamp"), "spark", 45, { kind: "ring", r0: 230, r1: 30, gap: 34 }, { raid: "marid", text: lamp("The storm draws back into the bottle in a closing ring. One side stays open: stand there.", "The storm draws back into the lamp in a closing ring. Step through its gap.") }),
  bm("lantern_wall", "Lantern Wall", "ember", 30, { kind: "line", w: 18, len: 420, across: true, stay: 4 }, { raid: "ifrit", text: "A wall of fire across the arena that burns for a while. Step off it and don't walk through." }),
  bm("flame_pillars", "Flame Pillars", "ember", 40, { kind: "circles", n: 6, r: 18, spread: true, stay: 2.5 }, { raid: "ifrit", text: "Pillars of fire burst up all over and keep burning a moment. Find a gap and keep clear." }),
  bm("root_net", "Root Net", "grove", 36, { kind: "circles", n: 6, r: 22, stay: 3 }, { raid: "silat", then: "slow", text: "Roots burst up round everyone and stay a moment. Don't step into them." }),
  bm("whisper_lure", "Whisper Lure", "grove", 56, { kind: "safe", r: 60, at: "boss" }, { raid: "silat", warn: 2.8, text: "It whispers everyone close: only right beside it is safe. Run to it." }),
  bm("half_swap", "Half Swap", "dusk", 40, { kind: "circle", r: 34, at: "swap" }, { raid: "nasnas", blink: true, text: "It leaps to your far side, and its fog half bursts where it stood. Move off both circles." }),
  bm("shadow_step", "Shadow Step", "dusk", 22, { kind: "circle", r: 18, at: "each", steps: 3, every: 1 }, { raid: "nasnas", text: "Each player's shadow lands where they were a moment ago, three times. Keep moving." }),
];
// The Lost Word (decision 90 B, the owner 2026-12-07: "the forgotten word. I think that's cool"): the fog writes the
// word for "word" in the language the host is learning (scriptOf their raid words), each stroke one `cell` (32 px,
// two tiles) on a grid, so every letter and the track left in step 2 is at least two tiles wide. Rows top to bottom,
// "#" a stroke. The host picks it and sends its number with the zone, so every device draws the same word.
export const LOST_WORDS = [
  { id: "ar", word: "كلمة", meaning: "word", rows: [ // square Kufic, read right to left: kaf, lam, mim, taa marbuta
    ".......#...",
    "#.#....#.##",
    ".......#..#",
    "###....#..#",
    "#.#.##.#..#",
    "#.#.##.#..#",
    "###########"] },
  { id: "ko", word: "말", meaning: "word, speech", rows: [
    "#####..#.",
    "#...#..#.",
    "#...#..##",
    "#####..#.",
    ".......#.",
    "#######..",
    "......#..",
    "#######..",
    "#........",
    "#######.."] },
  { id: "zh", word: "词", meaning: "word", rows: [
    "#..######",
    "........#",
    "##.####.#",
    ".#......#",
    ".#.####.#",
    ".#.#..#.#",
    ".#.####.#",
    ".##.....#",
    "......###"] },
  { id: "latin", word: "ECO", meaning: "echo", rows: [
    "###.###.###",
    "#...#...#.#",
    "##..#...#.#",
    "#...#...#.#",
    "###.###.###"] },
];
/** Which of LOST_WORDS suits these words (the host's raid words): by the script most of them are written in. */
export function scriptOf(words) {
  const n = { ar: 0, ko: 0, zh: 0, latin: 0 };
  for (const w of words || []) {
    const s = String((w && (w.text || w.word)) || w || "");
    if (/[\u0600-\u06FF]/.test(s)) n.ar++;
    else if (/[\uAC00-\uD7AF\u1100-\u11FF]/.test(s)) n.ko++;
    else if (/[\u3040-\u30FF\u4E00-\u9FFF]/.test(s)) n.zh++;
    else if (/[A-Za-z\u00C0-\u024F]/.test(s)) n.latin++;
  }
  const best = Object.keys(n).sort((a, b) => n[b] - n[a])[0];
  return n[best] ? best : null;
}
export const PATTERN_WARN_S = 1.4;  // a pattern's first step warns this long
export const PATTERN_STEP_S = 1.3;  // its second step (or each further spot of a trail): shown as the one before lands, this long
export const TRAIL_STEP_S = 0.45;   // a trail's spots land this far apart
export const HALF_REACH = 100;      // px: a "half" covers this far past its line (from its middle, the slowest creature gets out in about 1 s of its 1.3)
export const SPIRAL_R0 = 0, SPIRAL_MAX = 200;  // px: a spiral's arms start in its middle (no calm eye) and end this far out
export const PATTERN_EVERY = 2;     // at least this many ordinary moves between two patterns...
export const PATTERN_CHANCE = 0.4;  // ...then each attack is a pattern this often (in a rage too): about one attack in four
export const bossMove = (id) => BOSS_MOVES.find((m) => m.id === id) || null;
/** Whose move it is (the boss's id), for its look. */
export const moveBoss = (id) => Object.keys(RAID_BOSSES).find((k) => { const b = RAID_BOSSES[k]; return [...b.moves, b.rage, ...(b.patterns || [])].includes(id); })
  || (bossMove(id) && bossMove(id).raid) || null; // (a raid-only attack: its boss's, raid_variants)
/** Each boss's warning look (decision 84 A): its own colours on the ground, with a thin red edge kept so danger still
 * reads. `fill` while it warns, `hi` as it lands; a move may have its own (MOVE_LOOK). Resurrect 64 colours. */
export const BOSS_LOOK = {
  forgetting: { fill: "#6b3e75", hi: "#a884f3" },
  marid: { fill: "#4d65b4", hi: "#8fd3ff" },
  ifrit: { fill: "#b33831", hi: "#f9c22b" },
  silat: { fill: "#7a3045", hi: "#91db69" },
  nasnas: { fill: "#45293f", hi: "#905ea9" },
};
export const MOVE_LOOK = {
  ash_fall: { fill: "#625565", hi: "#f57d4a" },
  smoke_breath: { fill: "#3e3546", hi: "#9babb2" },
  missing_half: { fill: "#2e222f", hi: "#694f62" }, // the half-body shadow: darker and harder-edged than The Forgetting's word fog
  bottled_storm: { fill: "#323353", hi: "#fbff86" },
};
export const lookOf = (id) => MOVE_LOOK[id] || BOSS_LOOK[moveBoss(id)] || BOSS_LOOK.forgetting;
/** The art drawn so far for each move (game-art/boss/fx/<move>_<part>.png, square frames in a row): `hit` plays on a
 * creature the move hits, `mark` is tiled over its warning, `land` plays where it lands. A part not listed isn't
 * asked for (the colours stand in). raid.test.mjs checks each file is there with this many frames. */
export const BOSS_FX = {
  // (new strips, side-session notes raid-attacks-art-brief.md: also fly 4, front 6, stay 6, and `ramp: true` for one
  // drawn in the brief's six colours, which raid_fx then shows in the boss's element: raidfx-draw.js OWN)
  // the Marid (hand-drawn in Aseprite, game/art-src/boss/fx/)
  crackle: { mark: 4, hit: 8, land: 8 }, spilled_words: { mark: 4, hit: 8 }, stopper_slam: { mark: 4, hit: 8, land: 8 }, bottled_storm: { mark: 4, hit: 8 },
  storm_stripes: { mark: 4, hit: 8 }, spilled_spiral: { mark: 4, hit: 8 }, bottle_grid: { mark: 4, hit: 8 },
};
export const isBossMove = (id) => BOSS_MOVES.some((m) => m.id === id);

/** A raid boss's fighter for the battle: its health from the players' shares (raidHealth). */
export function raidBoss(id, players) {
  const b = RAID_BOSSES[id];
  if (!b) return null;
  const hp = raidHealth(players);
  const k = avgScale(players);
  return { boss: true, id, type: b.element, name: id, max: hp, hp, atk: b.atk * k, def: b.def * k, spd: b.spd,
           moves: [...b.moves], rage: b.rage, look: { species: "boss" } };
}

/** One player's share of the boss's health: SHARE_HP for everyone, however many cards they have (the owner, 11 B). */
export const shareOf = (cards) => { void cards; return SHARE_HP; };
/** Small raids are softened (the owner, picture 45 A): with 2 or 3 players each share is a little smaller (and the
 * boss attacks a little less often, bossGap), tuned with tools/raid-sim.mjs until pairs win about 7 times in 10 too. */
export const SMALL_SHARE = { 2: 0.85, 3: 0.92 };
export const smallShare = (n) => SMALL_SHARE[Math.max(RAID_MIN, n)] || 1;
/** The boss's health for these players ([{cards}]), at least RAID_MIN shares' worth. */
export function raidHealth(players) {
  const list = Array.isArray(players) ? players : [];
  const sum = list.reduce((s, p) => s + shareOf(p && p.cards), 0);
  return Math.round(Math.max(sum, RAID_MIN * SHARE_HP) * smallShare(list.length));
}
const avgScale = (players) => {
  const list = Array.isArray(players) && players.length ? players : [{ cards: 0 }];
  return list.reduce((s, p) => s + cardScale(p && p.cards), 0) / list.length;
};

/**
 * Someone dropped for good (after REJOIN_S): the boss loses that player's share of what it has left, and of its
 * full health. `inRaid` is everyone's cards before the drop, theirs included. Returns {hp, max}: what was taken,
 * kept so it can be given back if they come back after all (rejoined).
 */
export function dropped(boss, cards, inRaid) {
  const all = Math.max(1, (Array.isArray(inRaid) ? inRaid : []).reduce((s, c) => s + shareOf(c), 0));
  const part = Math.min(1, shareOf(cards) / all);
  const hp = Math.min(Math.floor(boss.hp * part), Math.max(0, boss.hp - 1));
  const max = Math.min(Math.round(boss.max * part), Math.max(0, boss.max - 1));
  boss.hp -= hp;
  boss.max = Math.max(boss.hp, boss.max - max);
  return { hp, max };
}
/** A dropped player came back: the boss gets back what dropped() took when they left. */
export function rejoined(boss, taken) {
  if (!taken) return;
  boss.max += Math.max(0, Math.round(taken.max || 0));
  boss.hp = Math.min(boss.max, boss.hp + Math.max(0, Math.round(taken.hp || 0)));
}

/** The boss's next attack, given its health and how long since the last one (rand 0..1). */
export function nextBossMove(boss, rand = Math.random, last = null, since = 0, extra = []) { // (extra: raid-only attacks, raid_variants)
  const b = RAID_BOSSES[boss.id];
  if (!b) return null;
  // a pattern (decisions 85-89) now and then: never two running, at least PATTERN_EVERY ordinary moves between
  if (b.patterns && b.patterns.length && since >= PATTERN_EVERY && rand() < PATTERN_CHANCE) {
    const pick = b.patterns.filter((m) => m !== last);
    return pick[Math.floor(rand() * pick.length)] || b.patterns[0];
  }
  const angry = boss.hp <= boss.max * RAGE_AT;
  const pool = angry ? [...b.moves, ...extra, b.rage, b.rage] : [...b.moves, ...extra];
  const choices = pool.filter((m) => m !== last);
  return choices[Math.floor(rand() * choices.length)] || pool[0];
}
/** Seconds to the boss's next attack: shorter in a rage, longer for a small group (each of 2 is hit more often). */
export const bossGap = (boss, rand = Math.random, players = RAID_MAX) => {
  const angry = boss.hp <= boss.max * RAGE_AT;
  const [lo, hi] = BOSS_GAP_S;
  const few = players <= 2 ? 1.25 : players === 3 ? 1.1 : 1;
  return (lo + rand() * (hi - lo)) * (angry ? 0.75 : 1) * few;
};

/** Damage a boss move does to a player's creature (crowdbattle.js caught() takes ZONE_HIT of it). */
export function bossDamage(move, boss, target, matchup = 1) {
  const m = typeof move === "string" ? bossMove(move) : move;
  if (!m || !target) return 0;
  return Math.max(1, Math.round(m.power * BOSS_HIT * (boss.atk / Math.max(1, target.def)) * matchup));
}

/** A team that arrived from another player, with every boss move taken out (they are never a creature's). */
export function noBossMoves(team) {
  return (Array.isArray(team) ? team : []).map((f) => (f && Array.isArray(f.moves) ? { ...f, moves: f.moves.filter((id) => !isBossMove(id)) } : f));
}

/** The raid result rules.finishBattle takes: mode "raid", no rating; XP from right answers as in any battle. */
export function raidResult({ won, answers = {}, wellKnown = 0, boss = null }) {
  return { mode: "raid", won: !!won, wellKnown: Math.max(0, Math.floor(Number(wellKnown) || 0)), answers, boss };
}

// (a check the tests make too: no boss move shares an id with a player's move, and every boss move's element exists)
export const SEPARATE = BOSS_MOVES.every((m) => !MOVES.some((x) => x.id === m.id) && !!TYPES[m.element]);
