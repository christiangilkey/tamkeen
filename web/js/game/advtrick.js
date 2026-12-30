// A boss needs its trick (Chris, 2026-12-30, of the Ifrit: "it didn't really feel like I had to use them at all ... all I did
// is I just mashed buttons until I killed them"; the standard: TAMKEEN-BOSS-STANDARD.md, 2).
//
// One rule for every boss in ASKS: a blow struck without its trick wears it down to the next mark, never past it. Only one
// struck with the trick stuns it. What "without" means each boss's hint row already knows (bosshints-rows.js `weak`), so the
// rule, the hints, the light and the arrow can't disagree. Pure: advbattle.js hurtFoe asks weakNow, its view shutNow.
// Two things, apart from each other: every boss in ASKS shows what to use (the light, the arrow, a line, early in the first
// fight); the hard rule holds only for those with `need`. Without it a blow counts as its fight says, and nothing stops at the mark.
import { MINI_HINTS } from "./bosshints-minis.js";
import { GUARDIAN_HINTS } from "./bosshints-rows.js";

const ROWS = { ...GUARDIAN_HINTS, ...MINI_HINTS };
/** float: the words over it as a blow bounces off. bounce: said under the picture the first time. now: said as it is open. */
export const ASKS = {
  ...Object.fromEntries(Object.keys(ROWS).map((id) => [id, {}])), // (all of them show what to use; the plain line is the third step of their hint row)
  ifrit: { need: true, float: "His fire takes the blow", bounce: "His fire is too hot. Lead him onto a steam vent.", now: "His fire is out. Now strike!" },
};
/** What the hints of such a boss go by (bosshints.js STUCK holds the rest). */
export const PACE = { weak: 1 / 4, slow: 1 / 25, first: 7, gap: 14, times: 3 }; // (first: s of the fight till the plain line, the light and the arrow; gap: till it is said once more, while the trick isn't done; times: how often in a half)
export const asksOf = (id) => ASKS[id] || null;
const idOf = (f, row) => (row && row.boss) || f.kind;
/** ...and does that stop it at the mark, and ask no flashcard for a held attack? */
export const stops = (a, f, row, m) => !!(ASKS[idOf(f, row)] || {}).need && weakNow(a, f, row, m);
/** Would a blow that lands on it now be one without the trick? `row`: its stats, `m` the player's creature. */
export function weakNow(a, f, row, m) {
  const id = idOf(f, row); if (!ASKS[id] || !f.show || !f.adv || f.worn || f.leave || !m) return false;
  if (a.paid && a.paid.foe === f.id && a.inst.time < a.paid.till) return false; // (a held attack a flashcard was answered for, begun while it was open: it never bounces)
  return !!ROWS[id].weak(f, m, a);
}
/** It is worn down to the mark, and only the trick gets it further. */
export const shutNow = (a, f, row, m, line) => f.hp <= line + 1 && stops(a, f, row, m);
