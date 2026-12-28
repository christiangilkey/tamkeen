// Battle trials: the computer plays the player's side against the computer, many times, on real generated arenas,
// and prints the win rates: against each gym leader, and against wild creatures. Battles are played as the live game
// plays them (the answer race on: the rival answers too, and the player answers "defend" questions when attacked).
//
//   node tools/game_sim/gym-trials.mjs [battles a row = 60] [share answered right = 0.8] [leader id | "fast" | "-"] [skill = 0.7] [hungry = 0]
//
// With a leader id, every leader fights with that leader's team, stats and arena: only how it plays (its brain, how
// often and how quickly it answers, the seconds a question) differs, so the AI alone shows. "fast" is a quick player.
//
// The "player" brings three fully grown creatures of random elements with their usual moves, moves and dodges with
// autoSkill `skill` (0.7 as the engine's own trials: a sharp player; 0.4 is nearer an ordinary person still getting used
// to running about and aiming) and answers `right` of the questions right. How long a learner takes (`pace`):
//   ordinary  1.5 to 3.5 s, one answer in five up to 2 s more (thinking about a word in another language)
//   fast      1 to 2.5 s, one in five up to 1.5 s more
// An answer slower than the time limit fails, and one slower than the rival's loses the race, as it would for a person.
// `hungry` (0 to 3): how many of the player's three creatures are hungry (prototype "hunger": they fight at
// idle.HUNGRY_STRENGTH of their attack and defence), so the trials show what not feeding them costs.
// --cards: prototype "battle_same": the player's own flashcards instead of questions, no answer race and no defend questions
// (whatever the card is marked, the attack goes off), with the strengths of battleform.js CARD_TUNE, or --mine=1.2 --foe=0.9.
// --rental: a row for the rental duel as well.
// --meet: prototype "move_meet" (movemeet.js): some wild creatures, and one champion's, fight with an attack that moves.

import { fighters, rentalPool, wildTeam } from "../../web/js/game/battle.js";
import { generateMap } from "../../web/js/game/battlemap.js";
import { rng } from "../../web/js/game/genome.js";
import { LEADERS, gymSetup, leaderScale, leaderTeam } from "../../web/js/game/gyms.js";
import { RIVAL, answer, cardAnswer, newLiveBattle, step } from "../../web/js/game/livebattle.js";
import { tuneOf } from "../../web/js/game/battleform.js";
import { wildSetup } from "../../web/js/game/battlescreen.js";
import { feature } from "../../web/js/prototype.js";
import { leaderTeamMeet, wildMeet } from "../../web/js/game/movemeet.js";

// The rules battles are played by: the app's own (the rebalanced moves once prototype "battle_moves_v2" is released or on),
// unless `v2` is given (--v2 or --v1 on the command line).
const APP_V2 = feature("battle_moves_v2");
// --break: prototype "breakable_props" (an attack breaks the rock or tree in its way and flies on).
const BREAK = process.argv.includes("--break");
// --meet / --no-meet: with or without prototype "move_meet"; neither: as the app has it.
const APP_MEET = process.argv.includes("--meet") || (!process.argv.includes("--no-meet") && feature("move_meet"));

const given = (name) => { const a = process.argv.find((x) => x.startsWith(`--${name}=`)); return a ? Number(a.split("=")[1]) : null; };
const APP_CARDS = process.argv.includes("--cards");
/** How a battle asks: the answer race, or (`cards`) the player's own cards at their mode's strengths. */
export const asking = (kind, cards, tune = null, leader = null) => (cards ? { cardMode: true, race: false, ...tuneOf(kind, leader), ...(given("mine") ? { cardPower: given("mine") } : {}), ...(given("foe") ? { foePower: given("foe") } : {}), ...(tune || {}) } : { race: true, autoDodge: true });
const QUESTION = { uid: "w", prompt: "?", options: ["a", "b", "c", "d"], answer: 0 };
const DT = 1 / 60;
export const PACES = { ordinary: [1.5, 3.5, 2], fast: [1, 2.5, 1.5] };

/** Play one battle to the end with the computer on both sides; returns {won, time, over}. */
function play(b, rand, right, pace) {
  const [lo, hi, extra] = PACES[pace] || PACES.ordinary;
  const used = {}; // how often the other side used each move: {move id: times}
  const note = (events) => { for (const ev of events || []) if (ev.kind === "attack" && ev.side === "foe" && ev.move) used[ev.move] = (used[ev.move] || 0) + 1; };
  let asked = 0;
  for (let i = 0; i < 60 * 400 && !b.over; i++) {
    if (b.quiz && b.quiz.card) { asked++; note(cardAnswer(b, { ms: 4000 })); continue; }
    if (b.quiz) {
      asked++;
      const took = lo + rand() * (hi - lo) + (rand() < 0.2 ? rand() * extra : 0);
      const ok = rand() < right;
      const q = b.quiz;
      if (q.rivalAt != null && q.rivalAt <= Math.min(took, q.total)) { q.timeLeft = q.total - q.rivalAt; note(answer(b, RIVAL)); } // the rival was quicker
      else if (took >= q.total) { q.timeLeft = 0; note(answer(b, null)); }
      else { q.timeLeft = q.total - took; note(answer(b, ok ? 0 : 1)); }
      continue;
    }
    note(step(b, DT));
  }
  return { won: !!b.won, time: b.time, over: b.over, used, asked };
}

const T_NOW = new Date("2026-11-25T12:00:00");
const playerTeam = (rand, opts = {}, hungry = 0) => fighters({ tags: [], attacks: [] },
  wildTeam(rand, 3).map((g, i) => ({ ...g, growth: 0.9, fedAt: T_NOW.getTime() / 1000 - (i < hungry ? 48 : 1) * 3600 })),
  { ...opts, fed: T_NOW, hunger: hungry > 0 });

/** One battle against a leader. */
export function gymBattle(leader, seed, { right = 0.8, pace = "ordinary", skill = 0.7, cols = 90, rows = 54, same = null, hungry = 0, v2 = APP_V2, meet = APP_MEET, cards = APP_CARDS, tune = null } = {}) {
  const rand = rng(seed);
  const mine = playerTeam(rand, { v2 }, hungry);
  // `same`: every leader fights with this one leader's team, stats and arena, so only how it plays differs
  const body = same || leader;
  const theirs = fighters(null, meet ? leaderTeamMeet(body) : leaderTeam(body), { scale: leaderScale(body, v2) });
  const map = generateMap(seed, { theme: body.theme || undefined, cols, rows });
  const b = newLiveBattle({ ...gymSetup(leader), mine, theirs, map, rand, auto: true, autoSkill: skill, ...asking("gym", cards, tune, body.id), ask: () => QUESTION, v2, breakProps: BREAK });
  return play(b, rand, right, pace);
}

/** One rental duel (battle-ui.js rentalBox): six shared creatures, three each. */
export function rentalBattle(seed, { right = 0.8, pace = "ordinary", skill = 0.7, cols = 90, rows = 54, v2 = APP_V2, cards = APP_CARDS, tune = null } = {}) {
  const rand = rng(seed), pool = rentalPool(seed);
  const mine = fighters(null, pool.slice(0, 3)), theirs = fighters(null, pool.slice(3, 6)), map = generateMap(seed, { cols, rows });
  const b = newLiveBattle({ mode: "rental", foeForm: 0.7, mine, theirs, map, rand, auto: true, autoSkill: skill, ...asking("rental", cards, tune), ask: () => QUESTION, v2, breakProps: BREAK });
  return play(b, rand, right, pace);
}

/** One wild encounter, as the Battle screen starts it (battlescreen.js wildSetup). */
export function wildBattle(seed, { right = 0.8, pace = "ordinary", skill = 0.7, cols = 90, rows = 54, hungry = 0, v2 = APP_V2, meet = APP_MEET, cards = APP_CARDS, tune = null } = {}) {
  const rand = rng(seed);
  const mine = playerTeam(rand, { wild: true, v2 }, hungry);
  const wild = wildTeam(rand, mine.length);
  const theirs = fighters(null, meet ? wildMeet(wild, { v2 }) : wild);
  const map = generateMap(seed, { cols, rows });
  const b = newLiveBattle({ ...wildSetup(rand), mine, theirs, map, rand, auto: true, autoSkill: skill, ...asking("wild", cards, tune), ask: () => QUESTION, v2, breakProps: BREAK });
  return play(b, rand, right, pace);
}

function rate(n, one) {
  let wins = 0, time = 0, stuck = 0, asked = 0;
  for (let i = 0; i < n; i++) {
    const r = one(7001 + i * 13);
    wins += r.won ? 1 : 0;
    time += r.time;
    asked += r.asked;
    stuck += r.over ? 0 : 1;
  }
  return { rate: wins / n, time: time / n, stuck, asked: asked / n };
}

/** Win rate against each leader over `n` battles (the same seeds for every leader). */
export const gymTrials = (n = 60, opts = {}) => LEADERS.map((leader) => ({ id: leader.id, name: leader.name, ...rate(n, (s) => gymBattle(leader, s, opts)) }));
/** Win rate against wild creatures over `n` battles. */
export const wildTrials = (n = 60, opts = {}) => ({ id: "wild", name: "Wild", ...rate(n, (s) => wildBattle(s, opts)) });

/** Win rate in rental duels over `n` battles. */
export const rentalTrials = (n = 60, opts = {}) => ({ id: "rental", name: "Rental", ...rate(n, (s) => rentalBattle(s, opts)) });

if (process.argv[1] && process.argv[1].endsWith("gym-trials.mjs")) {
  const n = Number(process.argv[2]) || 60;
  const right = Number(process.argv[3]) || 0.8;
  const arg = process.argv[4] || "";
  const skill = Number(process.argv[5]) || 0.7;
  const hungry = Number(process.argv[6]) || 0;
  const v2 = process.argv.includes("--v2") || (!process.argv.includes("--v1") && APP_V2); // the rebalanced moves (prototype "battle_moves_v2")
  const pace = arg === "fast" ? "fast" : "ordinary";
  const same = arg && arg !== "fast" && arg !== "-" ? LEADERS.find((l) => l.id === arg) : null;
  const t0 = Date.now();
  console.log(`${n} battles a row, ${Math.round(right * 100)}% answered right, ${pace} answers, moving skill ${skill}, ${APP_CARDS ? "the player's own cards" : "answer race on"}` +
    (same ? `; every leader with ${same.name}'s team, stats and arena` : "") + (hungry ? `; ${hungry} of 3 creatures hungry` : "") + (v2 ? "; rebalanced moves (v2)" : "") + (APP_MEET ? "; opponents with attacks that move (move_meet)" : ""));
  for (const r of [wildTrials(n, { right, pace, skill, hungry, v2 }), ...(process.argv.includes("--rental") ? [rentalTrials(n, { right, pace, skill, v2 })] : []), ...gymTrials(n, { right, pace, skill, same, hungry, v2 })]) {
    console.log(`${r.name.padEnd(8)} won ${String(Math.round(r.rate * 100)).padStart(3)}%   ~${r.time.toFixed(0)} s a battle, ${r.asked.toFixed(1)} ${APP_CARDS ? "cards" : "questions"}${r.stuck ? `   ${r.stuck} didn't end` : ""}`);
  }
  console.log(`(${((Date.now() - t0) / 1000).toFixed(0)} s)`);
}
