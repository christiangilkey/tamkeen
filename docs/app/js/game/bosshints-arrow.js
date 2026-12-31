// When the arrow and the soft light on a boss's thing are to be seen (prototype boss_hints). Chris, 2026-12-30: "the arrows
// should be brief. They shouldn't just be there the entire time. If it's clear that a player is like not figuring out how to
// use the thing, then they can come back."
//   1  the first time the thing can be used: about 3 s, then it fades out
//   2  again, as long, only when somebody isn't getting it: two chances missed, or 25 s of fighting without the trick while it
//      was possible; at most once every 25 s
//   3  the trick done once: gone for the rest of the fight
//   4  who has beaten this boss before sees none at first, only by 2
//   5  the clock stands still while a card, the shield, the pause or a window is open (alone, a window stops the run's own time)
// Pure. What may be pointed at at all: `thing` in the rows (bosshints-rows.js, bosshints-minis.js).
export const ARROW = { show: 3, fade: 0.4, misses: 2, stuck: 25, gap: 25 }; // (s; how many chances missed)

/** One fight's. `known`: this boss has been beaten before. */
export function arrowTimes({ known = false } = {}) {
  let first = !known, left = 0, since = Infinity, missed = 0, slow = 0, done = false, met = false, times = 0;
  return {
    /** The trick has just worked, or gone wrong. (Before there was anything to point at, it was another trick.) */
    worked() { if (met) { done = true; left = 0; } }, wrong() { missed++; },
    /** `h` s go by; `can`: the thing can be used now; `stopped`: a card or a window is open. */
    step(h, can, stopped = false) {
      if (can) met = true;
      if (done || stopped) return;
      if (left > 0) { left = can ? Math.max(0, left - h) : 0; if (!left) { since = 0; missed = slow = 0; } return; }
      since += h; if (!can) return; slow += h;
      if (first || ((missed >= ARROW.misses || slow >= ARROW.stuck) && since >= ARROW.gap)) { first = false; times++; left = ARROW.show + ARROW.fade; }
    },
    /** How much of it is there now, 0 to 1. */
    get see() { return done ? 0 : Math.min(1, left / ARROW.fade); }, get done() { return done; },
    /** It has come back for somebody who is stuck (a Muffle with a sling marks the thing then: advcrewways.js). */
    get again() { return known || times > 1; },
  };
}
