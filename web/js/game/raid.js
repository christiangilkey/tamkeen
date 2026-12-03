// Live raid bosses (prototype "raid_live"; the owner, 2026-12-03: "I want raid bosses to be actual bosses inside a
// battle where multiple people must join at the same time to fight it ... special flashy moves that the players
// creatures can't learn"). The rules and numbers only, no screen and no network: raidlive.js runs the battle,
// supabase/v23-raid-live.sql keeps the lobby and who beat which week's boss.
//
// In plain words:
//   - 2 to 8 friends or guild-mates fight this week's boss together, each with their own team and their own words.
//   - The boss's health is a share per player (bigger for a player with more saved cards, as in all-time battles),
//     so it lasts about as long for 2 as for 8. Someone who drops takes their share with them; back within
//     REJOIN_S, it comes back.
//   - The boss's moves are its own (BOSS_MOVES). They are kept apart from data.js MOVES on purpose: every way a
//     player's creature gets a move (levels, the shop, gifts, merging, a friend's or ranked team arriving) looks only
//     in MOVES, so a boss move can never be learned, given, merged or taken into a battle between people.
//   - Rewards come only from studying: battle XP for right answers as in any battle (rules.finishBattle, mode "raid",
//     no rating), and the week's raid reward once a week for beating the boss (rules.claimRaid). Nothing is sold;
//     fast answers pay nothing extra.

import { MOVES, TYPES } from "./data.js";
import { cardScale } from "./livebattle.js";

export const RAID_MIN = 2;          // players needed to start
export const RAID_MAX = 8;          // players at most (at 8 it starts by itself; the owner: "up to 8", larger maps only)
export const GATHER_S = 180;        // a raid gathers players for this long
export const REJOIN_S = 30;         // a dropped player may come back within this, and the boss gets their share back
export const RAID_TIME_S = 300;     // the boss must go down within this, or the raid is lost
export const SHARE_HP = 900;        // the boss's health per player (times that player's cardScale)
export const RAGE_AT = 0.5;         // under this share of its health, the boss gets its fourth move
export const BOSS_HIT = 0.3;         // a boss move's power times this, times its attack over the creature's defence (tuned by tools/raid-sim.mjs)
export const WARN_S = 1;            // a boss attack's danger zone shows this long before it lands
export const BOSS_GAP_S = [2.2, 3.4]; // seconds between the boss's attacks (shorter in a rage)

// The bosses, each with its element and its four moves (the fourth only in a rage). The id is data.js BOSSES's.
// `art`: frame size in game pixels (twice a creature's 48-60) and the animations in game-art/boss/<id>/.
export const RAID_BOSSES = {
  mumbler: { element: "tide", atk: 26, def: 22, spd: 14, moves: ["babble_wave", "garble_rain", "murk_pool"], rage: "undertow" },
  blank_page: { element: "grove", atk: 24, def: 21, spd: 12, moves: ["paper_cuts", "crumple", "blank_stare"], rage: "erasure" },
  static: { element: "spark", atk: 23, def: 20, spd: 16, moves: ["interference", "feedback", "snow_screen"], rage: "blackout" },
  forgetting: { element: "dusk", atk: 25, def: 21, spd: 15, moves: ["fade", "fog_bank", "lull"], rage: "oblivion" },
};
export const BOSS_ART = { frame: 96, anims: { idle: 4, attack: 6, hit: 2, faint: 6 } };

// Boss-only moves. `zone`: the danger zone shown on the ground first (WARN_S): circle (r), circles (n of r, on and
// round the players), ring (from r0 out to r1, a gap of `gap` px in it), line (width w, length len, from the boss
// at a player), cone (half-angle deg, reach r), sweep (a line that turns `turn` degrees), safe (everything except a
// circle of r round one spot). `power` as data.js MOVES (times BOSS_HIT and atk/def), `then` an after-effect, `warn` a longer warning than WARN_S.
const bm = (id, name, element, power, zone, extra = {}) => ({ id, name, element, power, zone, boss: true, ...extra });
export const BOSS_MOVES = [
  // The Mumbler: a fog of garbled speech
  bm("babble_wave", "Babble Wave", "tide", 50, { kind: "ring", r0: 24, r1: 150, gap: 28 }, { text: "A ring of muddled words rolls out from the Mumbler. Step through its gap or stay far away." }),
  bm("garble_rain", "Garble Rain", "tide", 45, { kind: "circles", n: 5, r: 22 }, { text: "Garbled letters rain down in circles round everyone. Move off the circles." }),
  bm("murk_pool", "Murk Pool", "tide", 30, { kind: "circles", n: 3, r: 30 }, { then: "slow", text: "Pools of murk that slow whoever stands in them." }),
  bm("undertow", "Undertow", "tide", 70, { kind: "circle", r: 70, at: "boss" }, { warn: 1.3, text: "A whirl of murk gathers round the Mumbler, then bursts. Run outwards." }),
  // The Blank Page: it stares back at you
  bm("paper_cuts", "Paper Cuts", "grove", 40, { kind: "cone", deg: 35, r: 170 }, { shots: 5, text: "A fan of paper sheets flies out. Step out of the fan." }),
  bm("crumple", "Crumple", "grove", 65, { kind: "circle", r: 40, at: "target" }, { text: "The Blank Page crumples down on one player. Get out from under the circle." }),
  bm("blank_stare", "Blank Stare", "grove", 55, { kind: "line", w: 26, len: 320 }, { text: "A blinding stare along a line. Leave the line." }),
  bm("erasure", "Erasure", "grove", 60, { kind: "sweep", w: 24, len: 260, turn: 180 }, { text: "A beam that sweeps half round the Blank Page. Keep ahead of it or get behind it." }),
  // Static: noise where the words should be
  bm("interference", "Interference", "spark", 45, { kind: "circles", n: 7, r: 18, spread: true }, { text: "Lightning strikes all over the arena. Find a gap." }),
  bm("feedback", "Feedback", "spark", 35, { kind: "circle", r: 16, at: "each" }, { homing: true, text: "A crackling orb chases each player. Keep moving." }),
  bm("snow_screen", "Snow Screen", "spark", 50, { kind: "cone", deg: 50, r: 130 }, { then: "stun", text: "A blast of screen snow in front of Static. Step out of the cone." }),
  bm("blackout", "Blackout", "spark", 75, { kind: "ring", r0: 60, r1: 200, gap: 0 }, { warn: 1.5, dark: true, text: "The lights go out and a ring of sparks rolls out. Stay close to Static, inside the ring." }),
  // The Forgetting: it fades whatever you don't revisit
  bm("fade", "Fade", "dusk", 55, { kind: "circle", r: 46, at: "target" }, { blink: true, text: "The Forgetting fades away and comes back where a player stands. Move off the circle." }),
  bm("fog_bank", "Fog Bank", "dusk", 30, { kind: "circles", n: 4, r: 34 }, { then: "slow", text: "Banks of purple fog that slow whoever is in them." }),
  bm("lull", "Lull", "dusk", 40, { kind: "circle", r: 14, at: "each" }, { homing: true, text: "A sleepy wisp drifts after each player. Keep moving." }),
  bm("oblivion", "Oblivion", "dusk", 80, { kind: "safe", r: 44 }, { warn: 2.5, text: "The fog fills the whole arena except one clear spot. Get into the clear spot." }),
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

/** One player's share of the boss's health: SHARE_HP times their cardScale (players with more cards hit harder). */
export const shareOf = (cards) => Math.round(SHARE_HP * cardScale(cards));
/** The boss's health for these players ([{cards}]), at least RAID_MIN shares' worth. */
export function raidHealth(players) {
  const list = Array.isArray(players) ? players : [];
  const sum = list.reduce((s, p) => s + shareOf(p && p.cards), 0);
  return Math.max(sum, RAID_MIN * SHARE_HP);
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
