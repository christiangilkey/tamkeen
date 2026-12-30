// For the tests of one boss's own idea: everything of the New Year update is on, but for four things around the
// idea itself, which these tests don't play: finishing moves (a boss is worn down first, then beaten
// by the finishing move), the opening showing of a trick (boss_hints), the walk into the boss's own place, and the new
// pictures' timing (adv_boss_art). Those have tests of their own (advjoined, bossshows, bossplaces, advbossart). Import it FIRST. ON: what the app itself has.
import { PROTOTYPES } from "../../../web/js/prototype.js";

export const ON = Object.fromEntries(Object.entries(PROTOTYPES).map(([id, f]) => [id, f.released === true]));
for (const id of ["adv_finishers", "boss_hints", "adv_boss_places", "adv_boss_art"]) PROTOTYPES[id].released = false;
globalThis.SWITCHES_AS_SET = true; // (tools/game_sim/real-rules.mjs: don't ask the published branch either)
