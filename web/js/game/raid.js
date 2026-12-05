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
import { battleWords, weekNumber } from "./rules.js";
import { cardScale } from "./livebattle.js";

export const RAID_MIN = 2;          // players needed to start
export const RAID_MAX = 8;          // players at most (at 8 it starts by itself; the owner: "up to 8", larger maps only)
export const GATHER_S = 180;        // a raid gathers players for this long
export const REJOIN_S = 30;         // a dropped player may come back within this, and the boss gets their share back
export const RAID_TIME_S = 300;     // the boss must go down within this, or the raid is lost
export const SHARE_HP = 1360;       // the boss's health per player, the same for everyone (picture 11 B)
export const RAGE_AT = 0.5;         // under this share of its health, the boss gets its fourth move
export const BOSS_HIT = 0.3;         // a boss move's power times this, times its attack over the creature's defence (tuned by tools/raid-sim.mjs)
export const WARN_S = 1;            // a boss attack's danger zone shows this long before it lands
export const BOSS_GAP_S = [2.2, 3.4]; // seconds between the boss's attacks (shorter in a rage)

// The bosses, each with its element and its four moves (the fourth only in a rage). The id is data.js BOSSES's.
// The owner, 2026-12-03: only The Forgetting for now ("I only like the idea of the mumbler but it should be renamed
// 'The forgetting' to fit with our lore"): the Mumbler's idea and look, remade as the Word Collector's purple fog,
// always dusk (his pick), with the best of both old bosses' moves. More lore bosses come only as he picks them.
// `art`: frame size in game pixels (twice a creature's 48-60) and the animations in game-art/boss/<id>/.
// Then six creatures from Arabic mythology (the owner, 2026-12-04, picture 47: "all 6 with new sprites"; they replace
// the Word Jar, the Hush and the Snuffer of pictures 30-33), each with moves of its own, taking turns one a week with
// The Forgetting. The Marid, the Ifrit and the Rukh take over the old three's elements and moves (picture 47); the
// Si'lat, the Ghul and the Nasnas have new ones. A boss joins the turns only once its drawing is approved and its art
// is in (`ready`); until then The Forgetting takes its week.
export const RAID_BOSSES = {
  forgetting: { name: "The Forgetting", element: "dusk", atk: 25, def: 21, spd: 15, moves: ["babble_wave", "garble_rain", "fog_bank"], rage: "oblivion", ready: true },
  marid: { name: "The Marid", element: "spark", atk: 24, def: 22, spd: 12, moves: ["crackle", "spilled_words", "stopper_slam"], rage: "bottled_storm", ready: false },
  ifrit: { name: "The Ifrit", element: "ember", atk: 26, def: 20, spd: 14, moves: ["smoke_breath", "ember_spit", "ash_fall"], rage: "flare", ready: false },
  rukh: { name: "The Rukh", element: "grove", atk: 24, def: 19, spd: 16, moves: ["wing_gust", "feather_fall", "silent_swoop"], rage: "last_lullaby", ready: false },
  silat: { name: "The Si'lat", element: "grove", atk: 23, def: 20, spd: 16, moves: ["thorn_lash", "bramble_snare", "borrowed_voice"], rage: "thicket_ring", ready: false },
  ghul: { name: "The Ghul", element: "stone", atk: 24, def: 21, spd: 13, moves: ["long_reach", "mirage", "hyena_leap"], rage: "desert_howl", ready: false },
  nasnas: { name: "The Nasnas", element: "dusk", atk: 25, def: 20, spd: 15, moves: ["hop_crash", "half_shadow", "wisp_chase"], rage: "split_fog", ready: false },
};
/** The order they take turns in, one a week (picture 33 A; the six of picture 47 after The Forgetting). */
export const RAID_TURNS = ["forgetting", "marid", "ifrit", "rukh", "silat", "ghul", "nasnas"];
/** The raid boss for the week of `date`: whose turn it is, or The Forgetting while that boss isn't ready. */
export function raidBossFor(date = new Date()) {
  const id = RAID_TURNS[((weekNumber(date) % RAID_TURNS.length) + RAID_TURNS.length) % RAID_TURNS.length];
  return RAID_BOSSES[id] && RAID_BOSSES[id].ready ? id : "forgetting";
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
  bm("babble_wave", "Babble Wave", "dusk", 40, { kind: "ring", r0: 24, r1: 150, gap: 28 }, { text: "A ring of muddled words rolls out from The Forgetting. Step through its gap or stay far away." }),
  bm("garble_rain", "Garble Rain", "dusk", 34, { kind: "circles", n: 5, r: 22 }, { text: "Garbled letters rain down in circles round everyone. Move off the circles." }),
  bm("fog_bank", "Fog Bank", "dusk", 30, { kind: "circles", n: 4, r: 34 }, { then: "slow", text: "Banks of purple fog that slow whoever is in them." }),
  bm("oblivion", "Oblivion", "dusk", 80, { kind: "safe", r: 44 }, { warn: 2.5, text: "The fog fills the whole arena except one clear spot. Get into the clear spot." }),
  // The Marid (مارد): the mightiest of the jinn, sealed in a bottle by the Word Collector; the bottle cracked and it
  // rose out with the stolen words crackling round it (picture 47; the Word Jar's moves, the lid slam as a stopper slam)
  bm("crackle", "Crackle", "spark", 45, { kind: "circles", n: 7, r: 18, spread: true }, { text: "Lightning from the cracked bottle strikes all over the arena. Find a gap." }),
  bm("spilled_words", "Spilled Words", "spark", 50, { kind: "line", w: 26, len: 300 }, { text: "A stream of loose letters pours out in a line at one player. Leave the line." }),
  bm("stopper_slam", "Stopper Slam", "spark", 60, { kind: "circle", r: 40, at: "target" }, { then: "stun", text: "It hurls the bottle's stopper down on one player's spot. Get out from under the circle." }),
  bm("bottled_storm", "Bottled Storm", "spark", 75, { kind: "ring", r0: 60, r1: 200, gap: 0 }, { warn: 1.5, dark: true, text: "The lights go out and a ring of sparks rolls out. Stay close to the Marid, inside the ring." }),
  // The Ifrit (عفريت): a jinn of smoke and fire with ram's horns, holding the lantern tower's swallowed flame (picture 47;
  // the Snuffer's moves)
  bm("smoke_breath", "Smoke Breath", "ember", 45, { kind: "cone", deg: 40, r: 160 }, { text: "A cone of thick smoke in front of it. Step out of the cone." }),
  bm("ember_spit", "Ember Spit", "ember", 35, { kind: "circle", r: 16, at: "each" }, { homing: true, text: "A glowing ember chases each player. Keep moving." }),
  bm("ash_fall", "Ash Fall", "ember", 40, { kind: "circles", n: 5, r: 22 }, { text: "Ash rains down in circles round everyone. Move off the circles." }),
  bm("flare", "Flare", "ember", 70, { kind: "ring", r0: 24, r1: 160, gap: 28 }, { warn: 1.3, text: "The stolen lantern flame bursts out as a ring of fire. Step through its gap." }),
  // The Rukh (رخ): the giant bird of Sindbad's voyages, driven inland by the fog (picture 47; the Hush's wing moves, the
  // moth dust as a feather fall)
  bm("wing_gust", "Wing Gust", "grove", 45, { kind: "cone", deg: 45, r: 150 }, { text: "A fan of dry leaves blows out in front of it. Step out of the fan." }),
  bm("feather_fall", "Feather Fall", "grove", 30, { kind: "circles", n: 4, r: 30 }, { then: "slow", text: "Clouds of loose feathers that slow whoever is in them." }),
  bm("silent_swoop", "Silent Swoop", "grove", 55, { kind: "circle", r: 44, at: "target" }, { blink: true, text: "It takes off and lands on one player's spot. Move off the circle." }),
  bm("last_lullaby", "Last Lullaby", "grove", 60, { kind: "sweep", w: 24, len: 260, turn: 180 }, { text: "Its wings sweep half round it. Keep ahead of the wing or get behind it." }),
  // The Si'lat (سعلاة): a shape-changing jinn of the thickets that calls travellers by name in a borrowed voice
  bm("thorn_lash", "Thorn Lash", "grove", 45, { kind: "cone", deg: 50, r: 140 }, { text: "Thorny vines lash out in front of it. Step out of the fan." }),
  bm("bramble_snare", "Bramble Snare", "grove", 30, { kind: "circles", n: 4, r: 30 }, { then: "slow", text: "Brambles spring up round everyone and slow whoever is caught in them." }),
  bm("borrowed_voice", "Borrowed Voice", "grove", 55, { kind: "circle", r: 42, at: "target" }, { blink: true, text: "It calls one player by name in a friend's voice, vanishes, and appears on their spot. Move off the circle." }),
  bm("thicket_ring", "Thicket Ring", "grove", 70, { kind: "ring", r0: 24, r1: 170, gap: 28 }, { warn: 1.3, text: "The thicket closes in round it as a ring. Step through its gap." }),
  // The Ghul (غول): the desert shape-changer that leads travellers astray, with a hyena's head and long arms
  bm("long_reach", "Long Reach", "stone", 50, { kind: "line", w: 30, len: 260 }, { text: "Its long arms sweep out in a line at one player. Leave the line." }),
  bm("mirage", "Mirage", "stone", 40, { kind: "circles", n: 6, r: 20, spread: true }, { text: "False shapes shimmer all over the sand and burst. Find a gap." }),
  bm("hyena_leap", "Hyena Leap", "stone", 60, { kind: "circle", r: 40, at: "target" }, { then: "stun", text: "It leaps onto one player's spot and pins them. Get out from under the circle." }),
  bm("desert_howl", "Desert Howl", "stone", 65, { kind: "sweep", w: 26, len: 260, turn: 180 }, { warn: 1.3, text: "It howls and swings half round with its arms out. Keep ahead of the arms or get behind them." }),
  // The Nasnas (نسناس): half a person, hopping on one leg; its missing half is a wisp of the Word Collector's fog
  bm("hop_crash", "Hop Crash", "dusk", 55, { kind: "circle", r: 38, at: "target" }, { text: "It hops high and crashes down on one player's spot. Move off the circle." }),
  bm("half_shadow", "Half Shadow", "dusk", 45, { kind: "cone", deg: 35, r: 170 }, { text: "Its fog half lashes out in a narrow fan. Step out of the fan." }),
  bm("wisp_chase", "Wisp Chase", "dusk", 35, { kind: "circle", r: 16, at: "each" }, { homing: true, text: "A wisp of fog chases each player. Keep moving." }),
  bm("split_fog", "Split Fog", "dusk", 75, { kind: "ring", r0: 60, r1: 200, gap: 0 }, { warn: 1.5, text: "Its fog half bursts out in a wide ring. Stay close to the Nasnas, inside the ring." }),
];
export const bossMove = (id) => BOSS_MOVES.find((m) => m.id === id) || null;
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
export function nextBossMove(boss, rand = Math.random, last = null) {
  const b = RAID_BOSSES[boss.id];
  if (!b) return null;
  const angry = boss.hp <= boss.max * RAGE_AT;
  const pool = angry ? [...b.moves, b.rage, b.rage] : b.moves;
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

/** Damage a boss move does to a player's creature (before a right dodge answer halves it). */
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
