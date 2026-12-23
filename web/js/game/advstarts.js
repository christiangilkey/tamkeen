// Adventure mode: where a run starts (prototype "adv_starts"; the owner, 2026-12-23: "We should also have some variety
// in starting stages too, not the same on every time, we should create more"). No screen code.
//
// In plain words. Until now a new run began at Lantern bay shore or Willow falls by a coin flip, so the same one came
// up twice running half the time. With the switch on:
//   - a run starts in one of the areas listed in STARTS (those that are open), never the one the last run started in;
//   - a player who has not finished a run yet starts at FIRST_EVER, the friendliest of them;
//   - the last start is read off the save's own run mark (adventure.js: a saved run's first area, or the `first` an
//     ended run's mark carries), so there is no new entry in the save and two devices' saves merge as they did. An
//     older version of the app ignores the extra word and goes back to its coin flip.
// Changing where runs may start is changing STARTS: add an area's id, take one out, or move FIRST_EVER.
//
//   pickStart(rand, open, {last, fresh})    lastStart(game.advRun)    startsOpen(opts)
import { AREAS, tierAreas } from "./advareas.js";

/** The areas a run may start in (each a tier 1 row of advareas.js AREAS). */
export const STARTS = ["shore", "willow", "wells", "school", "pass"];
/** Where a brand-new player's first run starts: the friendliest. By the rules everyone plays, a player who never jumps
 * loses 3.1% of the team's health a minute at Lantern bay shore and 3.8% at Willow falls (tools/game_sim/
 * adventure-run-sim.mjs --real --vitals, 2026-12-23). */
export const FIRST_EVER = "shore";

/** The starting areas that can be played now (advareas.js areaOpen: each one's switch, and its pond). */
export const startsOpen = (opts = {}) => { const open = tierAreas(1, opts); return STARTS.filter((id) => open.includes(id)); };
/**
 * The area a new run starts in: one of `open` (startsOpen), never `last` (the last run's start) while there is another;
 * `fresh` (no run finished yet): FIRST_EVER when it is open. Nothing open: Willow falls, which always is.
 */
export function pickStart(rand = Math.random, open = [], { last = null, fresh = false } = {}) {
  const pool = STARTS.filter((id) => open.includes(id));
  if (!pool.length) return "willow";
  if (fresh && pool.includes(FIRST_EVER)) return FIRST_EVER;
  const rest = pool.length > 1 ? pool.filter((id) => id !== last) : pool;
  return rest[Math.min(rest.length - 1, Math.floor(rand() * rest.length))];
}
/** The area the last run started in, from the save's run mark (`game.advRun`): a saved run's first area, or the
 * `first` on an ended run's mark. Unknown (an older save, an area since taken out): null. */
export function lastStart(mark) {
  if (!mark || typeof mark !== "object" || Array.isArray(mark)) return null;
  const id = typeof mark.first === "string" ? mark.first : Array.isArray(mark.seen) ? mark.seen[0] : null;
  return typeof id === "string" && AREAS[id] ? id : null;
}
