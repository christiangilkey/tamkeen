// A boss needs its trick (Chris, 2026-12-30, of the Ifrit: "it didn't really feel like I had to use them at all ... all I did
// is I just mashed buttons until I killed them"; the standard: TAMKEEN-BOSS-STANDARD.md, 2).
//
// One rule for every boss in ASKS: a blow struck without its trick wears it down to the next mark, never past it. Only one
// struck with the trick stuns it. What "without" means each boss's hint row already knows (bosshints-rows.js `weak`), so the
// rule, the hints, the light and the arrow can't disagree. Pure: advbattle.js hurtFoe asks weakNow, its view shutNow.
// Two things, apart from each other: every boss in ASKS shows what to use (the light, the arrow, a line, early in the first
// fight); the hard rule holds only for those with `need`. Without it a blow counts as its fight says, and nothing stops at the mark.
import { MINI_HINTS } from "./bosshints-minis.js";
import { sideOf } from "./advboss-static.js";
import { GUARDIAN_HINTS } from "./bosshints-rows.js";

const ROWS = { ...GUARDIAN_HINTS, ...MINI_HINTS };
/** Mini bosses that are hurt by their own trick coming back: hats taken, fish swallowed. */
const MINI_DEEDS = { dokkaebi: (f) => f.adv.hats || 0, berberoka: (f) => f.adv.took || 0 };
/** float: the words over it as a blow bounces off. bounce: said under the picture the first time. now: said as it is open.
 * soft: a blow without the trick counts for little from the first one on, and it says so at once; the others only at the mark.
 * mark: said in place of the plain line once blows bounce off at the mark.
 * need: the hard rule. By itself it asks what the hint row's `weak` says; `with(f, m, a, move)`: a blow has the trick now, where `weak` says
 * something else; `mercy`: after so many seconds at the mark it lets one through all the same; `deeds(f)`: how often it has worked, where the trick is a deed: then it must work once between two marks. */
const PLAIN = "Blows alone won't do it", NOW = "Now strike!";
export const ASKS = {
  ...Object.fromEntries(Object.keys(ROWS).map((id) => [id, {}])), // (all of them show what to use; the plain line is the third step of their hint row)
  // (the mini bosses more gently: their trick is each one's open moment or, once since the last mark, its trick done; and after 6 s at the mark a blow goes through all the same; not Kui, whose thunder asks enough)
  ...Object.fromEntries(Object.keys(MINI_HINTS).filter((id) => id !== "kui").map((id) => [id, { need: true, mercy: 6, float: PLAIN, now: NOW, ...(MINI_DEEDS[id] ? { deeds: MINI_DEEDS[id] } : { with: (f, m) => MINI_HINTS[id].open(f, m) }) }])),
  karkadann: { need: true, mercy: 6, float: "Its hide turns the blow", now: "Its hide is broken! Strike now!", with: (f, m) => MINI_HINTS.karkadann.open(f, m) },
  tide_leviathan: { need: true, soft: true, float: "The water softens the blow", bounce: "In the water it is too strong. Lure it onto dry sand.", now: "Stranded! Now strike!" },
  silat: { need: true, soft: true, float: "She knows this attack", now: "Her own face shows. Strike!", mark: "Not the attack she copied. Use another one!", with: (f, m, a, move) => f.show.silat === "slip" && (!f.adv.fav || (move || (a.myLast && a.myLast.id)) !== f.adv.fav) },
  geode_warden: { need: true, float: PLAIN, now: NOW, mark: "Stand in a light when the dark comes!", deeds: (f) => f.adv.darks },
  blank_page: { need: true, float: PLAIN, now: NOW, with: (f, m) => ROWS.blank_page.open(f, m) },
  marid: { need: true, float: PLAIN, now: NOW, deeds: (f) => f.adv.back },
  nasnas: { need: true, float: PLAIN, now: NOW },
  static: { need: true, float: PLAIN, now: NOW, mark: "Go round it and strike the side that is lit!", with: (f, m) => (f.adv.mode === "whole" ? sideOf(f, m.x, m.y) === f.adv.lit : ROWS.static.open(f, m) || !f.adv.lying.length) },
  mumbler: { need: true, float: PLAIN, now: NOW, with: (f) => !!f.show.free },
  word_collector: { need: true, float: PLAIN, now: NOW, deeds: (f) => f.adv.won },
  stone_witness: { need: true, float: PLAIN, now: NOW, deeds: (f) => f.adv.reads },
  ifrit: { need: true, soft: true, float: "His fire takes the blow", bounce: "His fire is too hot. Lead him onto a steam vent.", now: "His fire is out. Now strike!" },
};
/** What the hints of such a boss go by (bosshints.js STUCK holds the rest). */
export const PACE = { weak: 1 / 4, slow: 1 / 25, first: 7, gap: 14, times: 3 }; // (first: s of the fight till the plain line, the light and the arrow; gap: till it is said once more, while the trick isn't done; times: how often in a half)
export const asksOf = (id) => ASKS[id] || null;
const idOf = (f, row) => (row && row.boss) || f.kind;
/** ...and does that stop it at the mark, and ask no flashcard for a held attack? */
export function stops(a, f, row, m, move = null) {
  const A = ASKS[idOf(f, row)]; if (!A || !A.need || !live(a, f, m)) return false;
  if (A.mercy && f.adv.atMark != null && a.inst.time - f.adv.atMark > A.mercy) return false;
  return A.deeds ? (A.deeds(f) || 0) <= (f.adv.deeds0 || 0) : A.with ? !A.with(f, m, a, move) : weakNow(a, f, row, m);
}
/** It has been stunned: the next mark asks for the trick again (advbattle.js hurtFoe). */
export function newMark(f, row) { const A = ASKS[idOf(f, row)]; if (!A || !f.adv) return; f.adv.atMark = null; if (A.deeds) f.adv.deeds0 = A.deeds(f) || 0; }
const live = (a, f, m) => !!(f.show && f.adv && !f.worn && !f.leave && m) && !(a.paid && a.paid.foe === f.id && a.inst.time < a.paid.till); // (`paid`: a held attack a flashcard was answered for, begun while it was open: it never bounces)
/** Would a blow that lands on it now be one without the trick? `row`: its stats, `m` the player's creature. */
export function weakNow(a, f, row, m) {
  const id = idOf(f, row); if (!ASKS[id] || !live(a, f, m)) return false;
  return !!ROWS[id].weak(f, m, a);
}
/** ...and does it say so, though the mark isn't reached yet? */
export const softNow = (a, f, row, m) => !!(ASKS[idOf(f, row)] || {}).soft && weakNow(a, f, row, m);
/** It is worn down to the mark, and only the trick gets it further. */
export const shutNow = (a, f, row, m, line) => f.hp <= line + 1 && stops(a, f, row, m);
