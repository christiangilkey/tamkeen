// Decision cues (prototype "decision_cues"; the owner, 2026-11-29/30: "the user interactions with the game itself should
// also be optional, but they can still give a clear advantage or disadvantage if the user chooses to interact. So they
// can still have the game more or less play itself while they're answering cards"; his picks: 1C a small ring on the
// thing itself, 2B only for clear gains, two at a time). Pure: which offers show (cue-ui.js draws them).
//
// The game keeps playing itself on today's defaults: nothing waits for a tap, and a cue left alone costs nothing. An
// offer is {kind, key, gain, ...}: `key` names the situation (an ignored offer comes back only when something new is
// worth it, a new key), `gain` how much it pays, for picking the two best. Offers come from companions.js (a friend for
// an empty plot) and fishspots.js (where to cast, which bait).

import { feature } from "../prototype.js";

export const MAX_CUES = 2;
export const cuesOn = () => feature("decision_cues");

const passed = new Set(); // offers answered "Not now" (or taken), this session: they don't come back as they are

/** The cues to show now: the offers worth most, two at most, none answered already; none with the prototype off. */
export function shownCues(offers) {
  if (!cuesOn()) return [];
  return (offers || []).filter((o) => o && o.key && !passed.has(o.key)).sort((a, b) => b.gain - a.gain).slice(0, MAX_CUES);
}
/** An offer answered (taken, or "Not now"): its ring goes until the situation changes. */
export function settle(key) { if (key) passed.add(key); }
/** (tests) Forget what was answered. */
export function resetCues() { passed.clear(); }
