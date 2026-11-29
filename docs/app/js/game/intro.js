// The knock at the door (prototype "door_knock", the owner's design of 2026-11-28): until the player has walked out of
// the cottage once, a Muffle knocks on its door; opening it plays a short scene outside. Pure: no screen code (the
// drawing and the scene's moments are intro-ui.js; habitat.js plays it).
//
// The owner: "if a player has never walked outside their house before, I want there to be a knocking animation on the
// door. And when the user opens the door, there will be a muffle waiting outside for them. And this will be like a
// cutscene. And the muffle will try to speak to them, but it will only show the symbols. And then the creature will have
// a question mark box over their head, which will then go away. Then the muffle will run away, and then the user can
// move around after that."
// Why only symbols (the owner's canon, 2026-11-28): the Muffles' words were taken by The Forgetting, the purple fog the
// Word Collector cast; so this Muffle, the first one met, can say nothing yet. No story text beyond its glyphs.

import { stageOf } from "./genome.js";
import { glyphsFor } from "./muffles.js";
import { isIndoor } from "./room.js";

/** The id kept in `game.scenes` once the knock's scene has played (or was not needed). */
export const KNOCK = "knock";

/** The one-time moments this game has had, on any device (`game.scenes`, joined from both copies by merge.js). */
export const scenesOf = (game) => (Array.isArray(game && game.scenes) ? game.scenes : []);
export const hadScene = (game, id) => scenesOf(game).includes(id);

/** Keeps a one-time moment as had (true if it was new). */
export function markScene(game, id) {
  if (!game || hadScene(game, id)) return false;
  game.scenes = [...scenesOf(game), id];
  return true;
}

/** Signs that this game has been out of the cottage before the knock existed (the village's things were used there):
 * the farm planted or fenced, things set down on the yard, a Muffle's quest or order taken. Such a player never sees the
 * scene (the owner: it is for a player who has never walked outside). */
export function beenOutside(game) {
  if (!game || typeof game !== "object") return false;
  const farm = game.farm && typeof game.farm === "object" ? game.farm : null;
  if (farm && ((farm.plots && Object.keys(farm.plots).length) || Number(farm.fence) > 0)) return true;
  const q = game.quests && typeof game.quests === "object" ? game.quests : null;
  if (q && ((q.done && Object.keys(q.done).length) || (q.on && Object.keys(q.on).length))) return true;
  const spots = game.home && game.home.spots && typeof game.home.spots === "object" ? game.home.spots : null;
  return !!spots && Object.keys(spots).some((id) => !isIndoor(id)); // (set down outside by the creature)
}

/** Whether the creature out in the habitat (`game.creature`, else the roster's active one) has hatched: no knock for an
 * egg (the owner, 2026-11-29: "Once the first creature hatches and as long as the player has a creature out and they
 * have never walked outside the door before, then there should be a knocking animation on it"). Asked of the one out
 * now, so switching to an egg pauses the knock and switching back resumes it; one out hatched means a first has. */
export function hatched(game) {
  const roster = game && Array.isArray(game.roster) ? game.roster : [];
  const c = (game && game.creature) || roster[game && game.active] || roster[0];
  return !!c && stageOf(Number(c.growth) || 0).id !== "egg";
}

/** Whether the door should knock (and opening it play the scene): hatched, not had yet, and not a game already out
 * before. (An egg carried out of the door keeps the scene as had: habitat.js goThrough.) */
export const knockDue = (game) => !!game && hatched(game) && !hadScene(game, KNOCK) && !beenOutside(game);

/** Where the two stand in the scene, from the spot the creature comes out of the door (yard.js YARD_DOOR_SPOT): the
 * creature down on the dirt path in front of the door, the Muffle facing it on the same path, a creature's width or
 * so to its right (the owner circled both spots on a screenshot, 2026-11-29: "the muffle stands directly in front of
 * them"). World px, feet. */
export function introSpots(door) {
  return { pet: { x: door.x + 6, y: door.y + 22 }, muffle: { x: door.x + 57, y: door.y + 22 } };
}

// ---------- the scene's timing (ms from the moment the door opens) ----------
/** When each beat starts. The creature steps out, the Muffle turns to it and talks (its glyphs in a bubble), the
 * creature's "?" pops up and fades, the Muffle startles and runs off out of sight, then the player has control. */
export const BEATS = {
  step: 0,        // the creature comes out of the door, a few steps
  turn: 700,      // the Muffle, waiting, turns to face it and hops once
  talk: 1300,     // its bubble: glyphs only
  ask: 4600,      // the bubble gone; a "?" box pops up over the creature
  askFade: 6200,  // the "?" fades
  startle: 6700,  // the Muffle jumps, then
  run: 7100,      // runs off east, out of view
  end: 10500,     // control back at the latest (sooner once the Muffle is out of sight)
};
/** Which beat the scene is in at `ms`. */
export function beatAt(ms) {
  let at = "step";
  for (const [k, v] of Object.entries(BEATS)) if (ms >= v) at = k;
  return at;
}

/** Knocks on the door, in rounds: three quick knocks, then quiet. {knock: 0-2 (which knock), or -1 between, t: ms into
 * that knock} at time `ms` (since the room was shown). */
export const KNOCK_ROUND = 3600, KNOCK_GAP = 230, KNOCK_MS = 200;
export function knockAt(ms) {
  const t = ((ms % KNOCK_ROUND) + KNOCK_ROUND) % KNOCK_ROUND;
  const k = Math.floor(t / KNOCK_GAP);
  if (k > 2) return { knock: -1, t: 0, round: Math.floor(ms / KNOCK_ROUND) };
  const into = t - k * KNOCK_GAP;
  return into < KNOCK_MS ? { knock: k, t: into, round: Math.floor(ms / KNOCK_ROUND) } : { knock: -1, t: 0, round: Math.floor(ms / KNOCK_ROUND) };
}
/** How many knock rounds sound (the door keeps rattling silently after that, so it never nags). */
export const KNOCK_SOUNDS = 5;

/** What the Muffle "says": a line of its forgotten script only (the same every time). These are not words in any
 * language Tamkeen teaches, so none of them can ever show as a known word: each is only the key for its glyphs. */
const LOST = ["hhm-vael", "orrin", "maluuno", "ah-ee"]; // (one line in its bubble, on a phone too)
export const lostLine = () => LOST.map((w) => glyphsFor(w));
