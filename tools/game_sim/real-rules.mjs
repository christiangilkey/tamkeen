// The rules an Adventure area starts with in the real game, for the sims and the tests.
//
// Why this file: the far and close-up foes (prototype "adv_foe_roles") were tuned by sims that started an area with none
// of the switches the real game had already released: the old moves and multiple-choice fights, where everyone plays
// with the rebalanced moves (battle_moves_v2) and card fights (adv_cards). A tap of a move was worth about a third of
// what the sims counted, so "about 3 attacks" came out as 8 to 12 in the built app (found while preparing v0.99.3).
//
// The real game starts an area in web/js/game/adventure-ui.js: playArea hands `v2` to adventureNet, whose start() hands
// the other options to advbattle.js newArea, each one from a switch in web/js/prototype.js. AREA_SWITCHES is that list.
// tests/js/advrealrules.test.mjs reads adventure-ui.js and fails when the two differ, and when a sim here starts an area
// without going through realRules.
//
// WHICH switches are released: this checkout's web/js/prototype.js AND the published branch's (origin/main, as last
// fetched). Releases are made in a clean copy and pushed, and the release's own commit (the switches set to released)
// does not always come back to the branch the helpers work on: on 2026-12-23 nine switches everyone had were still
// "not released" there, the card fights among them. A switch released in either place counts as released, and a sim
// names the ones this checkout's own file lacks.
//
// In a sim: `--real` plays by realRules() (what is released today), and a sim's own flags (--roles, --jump ...) switch
// one more thing on top of it. Without `--real` a sim plays the old rules it always played, so that an older result can
// still be made again byte for byte; it says so on the error stream, which a saved result does not hold.
import { execFileSync } from "node:child_process";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { PROTOTYPES } from "../../web/js/prototype.js";

/** newArea's option -> the switch that decides it in the real game. */
export const AREA_SWITCHES = {
  v2: "battle_moves_v2", breakProps: "breakable_props", target: "adventure_target", finds: "adv_finds", focus: "pve_focus",
  cardMode: "adv_cards", jump: "adv_jump", roles: "adv_foe_roles", high: "adv_high_ground", floors: "adv_floors", walkStairs: "walk_stairs", isle: "adv_leviathan_island", hillStairs: "hill_stairs", iceStairs: "ice_stairs",
  keep: "adv_progress", moments: "adv_starts",
  big: "adv_big_areas", secrets2: "adv_secrets_new", secretButtons: "secret_buttons", shops: "adv_shops",
  finish: "adv_finishers", combos: "adv_combos", moveUps: "adv_move_ups", cardMoments: "adv_card_moments",
  foesNew: "adv_foes_new", bossesNew: "adv_bosses_new", minibosses: "adv_minibosses", keys: "adv_minibosses", crew: "adv_crew", looks: "adv_looks", levelArt: "adv_level_art", bossIdeas: "adv_boss_ideas", showings: "boss_hints", drawn: "adv_boss_art", fairWarn: "adv_fair_warnings", echoes: "adv_echo_bat", places: "adv_boss_places",
  hillStairs: "hill_stairs", iceStairs: "ice_stairs", lavaStairs: "lava_stairs", wagon: "road_fork", tideWalk: "tide_walk", walkIn: "walk_in_ways", sign: "way_arrow", grand: "grand_ways", lost: "hidden_foes",
  mumblerHall: "mumbler_hall", testigoHall: "testigo_hall", lampHall: "lamp_hall", geodeHall: "geode_hall", staticHall: "static_hall", nasnasHall: "nasnas_hall", silatHall: "silat_hall", // (the boss rooms whose wall is the way out)
};
/** The published branch: what the players' app is built from. */
export const PUBLISHED = "origin/main";
let pub;
/** The switches as the published branch has them, {id: released}; null when git or that branch cannot be read (then
 * this checkout's own file is all there is to go by). */
export function published() {
  if (globalThis.SWITCHES_AS_SET) return null; // (a test that sets the switches itself: tests/js/fixtures/before-new-year.mjs)
  if (pub !== undefined) return pub;
  pub = null;
  try {
    const src = execFileSync("git", ["show", `${PUBLISHED}:web/js/prototype.js`], { cwd: dirname(fileURLToPath(import.meta.url)), encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 8000 });
    const rows = {};
    for (const line of src.split("\n")) { const m = /^\s*([a-z0-9_]+):\s*\{.*\breleased:\s*(true|false)/.exec(line); if (m) rows[m[1]] = m[2] === "true"; }
    if (Object.keys(rows).length) pub = rows;
  } catch { /* no git here, or no such branch */ }
  return pub;
}
/** Is this switch on for everyone? Released in this checkout's prototype.js, or on the published branch. */
export const released = (id) => (!!PROTOTYPES[id] && PROTOTYPES[id].released === true) || !!(published() && published()[id] === true);
/** The switches an area starts with that players have and this checkout's own prototype.js does not show as released. */
export const behind = () => Object.values(AREA_SWITCHES).filter((id) => released(id) && !(PROTOTYPES[id] && PROTOTYPES[id].released === true));
/** newArea's options as everyone plays today. `force`: options set by hand on top, e.g. { roles: true } to try the split
 * before it is released, or { roles: false } for the game as it was before it. */
export function realRules(force = {}) {
  const out = {};
  for (const [opt, id] of Object.entries(AREA_SWITCHES)) out[opt] = opt in force && force[opt] != null ? !!force[opt] : released(id);
  return out;
}
/** The options a sim starts an area with: with `real`, the released switches and, on top, whatever the sim's own flags
 * switch on (`flags`: option -> true/false) or off (`off`: a list of options); without it, the sim's flags alone. */
export function startRules(real, flags = {}, off = []) {
  if (!real) return { ...flags };
  const on = Object.fromEntries(Object.entries(flags).filter(([, v]) => v));
  return realRules({ ...on, ...Object.fromEntries(off.map((k) => [k, false])) });
}
/** The rules in a line, for a sim's heading. */
export const rulesLine = (rules) => (Object.entries(AREA_SWITCHES).filter(([opt]) => rules[opt]).map(([, id]) => id).join(", ") || "none")
  + (behind().length ? `; released on ${PUBLISHED} but not in this checkout's prototype.js: ${behind().join(", ")}` : "");
/** Said once by a sim that is not playing the real rules (on the error stream: a saved result stays as it was). */
export function oldRulesNote(real) {
  if (real) return;
  const live = Object.values(AREA_SWITCHES).filter(released);
  console.error(`NOTE: old rules. Players have ${live.join(", ") || "no switch"} on; this run has none of them unless a flag says so. Add --real for the game as it is played.`);
}

/** A card fight's card answered by the sim's player (adv_cards: the fight's question is a real flashcard, and the move
 * lands the same whatever the learner marks). While a card is open the area's clock, the foes and their attacks all
 * stand still, so the sim answers at once and counts the reading time apart: returns the seconds of the player's own
 * time it took (`think`, never under 1.1 s: an answer under a second does not count in the game), or 0 when no card
 * was open. A multiple-choice question (the old fights) is left to the caller, as each sim always answered it. */
export function answerCard(AB, a, { right = 0.9, think = 0, rand = Math.random } = {}) {
  const q = a.inst.quiz;
  if (!q || !q.card) return 0;
  const s = Math.max(1.1, Number(think) || 0);
  AB.cardAnswer(a, { remembered: rand() < right, ms: Math.round(s * 1000) });
  return s;
}
