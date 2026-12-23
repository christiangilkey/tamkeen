// Meeting the attacks that move (prototype "move_meet"; the owner, 2026-12-23, on Burrow and Sky Dive being found
// only in the shop on one day in six and used by no opponent: "Yes to all"). Three things, all only while it is on:
//   - some wild creatures fight with one of them (wildMeet): which ones, and which attack, comes from the creature's
//     own seed, so the same wild creature is always the same
//   - one champion's creatures use them (leaderTeamMeet, LEADER_MEET)
//   - a player picks one for nothing after their first win against a champion (giftOwed, giftChoices, takeGift): once,
//     also for a player who had already won it. It is earned by that win and by nothing else: not by tapping, and not
//     by marking a card "correct".
// No screen code here, and no names: an attack is its id, and what is shown is data.js's name for it.
import { MOVES, NEW_MOVE_IDS, V2_ATTACKS, moveById } from "./data.js";
import { loadout } from "./battle.js";
import { beastOf } from "./genome.js";
import { gymProgress, leaderTeam } from "./gyms.js";

/** The attacks that move which are already in the game for everyone. */
export const MEET = ["burrow", "sky_dive", "leap"];
/** Every attack that moves: with `fresh` (prototype "battle_moves_new" is on), the six with a path of their own too. */
export const movementIds = ({ fresh = false } = {}) => (fresh ? [...MEET, ...NEW_MOVE_IDS] : [...MEET]);

/** Which of them suits a creature: fliers and floaters dive from the sky, hoppers leap, the rest dig. */
const FLIERS = new Set(["chick", "dragon_whelp", "firefly", "griffin", "winged_fox", "jellyfish"]);
const HOPPERS = new Set(["bunny", "fawn", "forest_deer", "cat", "cat_ferret", "fluffball"]);
export const meetMoveOf = (g) => { const id = beastOf(g).id; return FLIERS.has(id) ? "sky_dive" : HOPPERS.has(id) ? "leap" : "burrow"; };

export const WILD_SHARE = 1 / 3; // of wild creatures carry one
const NOBODY = { tags: [], attacks: [] }; // (a wild creature's moves are its own: nothing bought, nothing earned)
/** A number 0..1 from a creature's seed alone (not the battle's dice: the same creature, the same answer). */
const seedShare = (seed) => { let x = (Math.imul((seed >>> 0) ^ 0x9e3779b9, 0x85ebca6b)) >>> 0; x ^= x >>> 15; x = Math.imul(x, 0xc2b2ae35) >>> 0; x ^= x >>> 13; return (x >>> 0) / 2 ** 32; };

/** A creature's moves with one more attack among them: added while it has room for an attack, else in place of its
 * weakest one. `v2`: the rebalanced moves' shape (three attacks and one other move). */
export function withAttack(ids, id, { v2 = true } = {}) {
  if (ids.includes(id)) return ids.slice();
  const isAttack = (x) => moveById(x).kind === "attack";
  const attacks = ids.filter(isAttack);
  if (ids.length < 4 && attacks.length < (v2 ? V2_ATTACKS : 4)) { const at = ids.findIndex((x) => !isAttack(x)); return at < 0 ? [...ids, id] : [...ids.slice(0, at), id, ...ids.slice(at)]; }
  if (!attacks.length) return ids.slice();
  const weakest = attacks.reduce((a, b) => (moveById(b).power < moveById(a).power ? b : a));
  return ids.map((x) => (x === weakest ? id : x));
}

/** Wild creatures (battle.js wildTeam's genomes), some of them now with an attack that moves: new genomes, the given
 * ones untouched. */
export function wildMeet(genomes, { v2 = true, share = WILD_SHARE } = {}) {
  return genomes.map((g) => (seedShare(g.seed) < share ? { ...g, loadout: withAttack(loadout(NOBODY, g, null, { v2 }), meetMoveOf(g), { v2 }) } : g));
}

/** The one champion whose creatures use them, by place in its team: {out, in} swaps one move for an attack that moves.
 * (Volta's griffin, "the flier", dives; its cat-ferret digs. Simulated with tools/game_sim/gym-trials.mjs --meet.) */
export const LEADER_MEET = { volta: { 1: { out: "charge", in: "burrow" }, 2: { out: "charge", in: "sky_dive" } } };

/** A champion's team (gyms.js leaderTeam), with those swaps while `on`. */
export function leaderTeamMeet(leader, on = true) {
  const team = leaderTeam(leader);
  const swaps = on && leader ? LEADER_MEET[leader.id] : null;
  if (!swaps) return team;
  return team.map((g, i) => (swaps[i] && Array.isArray(g.loadout) ? { ...g, loadout: g.loadout.map((id) => (id === swaps[i].out ? swaps[i].in : id)) } : g));
}

// ---------- the free pick ----------

/** Kept in `state.scenes` (one-time moments, joined from both copies of a game by merge.js) once the pick is made. */
export const GIFT_SCENE = "move_gift";
const scenes = (state) => (Array.isArray(state && state.scenes) ? state.scenes : []);
const owned = (state) => (Array.isArray(state && state.attacks) ? state.attacks : []);

/** The attacks a player may pick from: those that move which they don't have yet, as ids. */
export const giftChoices = (state, opts = {}) => movementIds(opts).filter((id) => MOVES.some((m) => m.id === id) && !owned(state).includes(id));

/** Whether the pick is waiting: a first win against a champion, no pick made yet on any device, and something to pick. */
export const giftOwed = (state, opts = {}) => gymProgress(state).beaten >= 1 && !scenes(state).includes(GIFT_SCENE) && giftChoices(state, opts).length > 0;

/** Make the pick: the attack is the owner's from now on (any of their creatures can use it, like one bought in the
 * shop), and the pick is spent. False, and nothing changed, when no pick is waiting or `id` is not one of the choices. */
export function takeGift(state, id, opts = {}) {
  if (!giftOwed(state, opts) || !giftChoices(state, opts).includes(id)) return false;
  state.attacks = [...owned(state), id];
  state.scenes = [...scenes(state), GIFT_SCENE];
  return true;
}
