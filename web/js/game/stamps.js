// Daily stamps (prototype "daily_stamps"): the creature game's daily sign-in bonus. Pure: no screen code (stamps-ui.js).
//
// The owner (2026-11-29): "a daily sign-in bonus ... to get people coming on the app more frequently", tied to rolls that
// sometimes give rarer things. His picks: the stamp is earned "by logging in" (his own exception to "game rewards only
// from studying", for this alone); a 7-day loop plus monthly totals (decision 2 C); the month's own piece on the
// monthly milestone, back the next year (decision 6 A). Plan: side-session notes, daily-checkin-plan.md.
//
// One stamp a day, the first time the game is opened that day, moves two tracks:
//   - the week's loop: steps 1-7, one per day in a row (WEEK's gifts; step 7 a Keepsake chest), then round again from
//     1. A missed day sends the loop back to step 1; nothing already won is taken back;
//   - the month's total: every stamp this calendar month, in a row or not (MONTH's milestones at 7, 14, 21 and 28 days:
//     14 a chest, Rare or better; 28 the month's piece and a chest). It starts again on the 1st.
//   - and a stamp after 14 days or more away gives a Welcome-back chest (Rare or better).
//
// Saved: state.stamps = {days: [day numbers stamped], at: when the last stamp was made (ms)}. Everything else is worked out from the days: the loop's step, the month's total, the chests won
// (each with a name, "w:<day>", "m:<yyyy-mm>:14", "m:<yyyy-mm>:28", "back:<day>"; chests.js opens each once). Two copies
// of the game join their days (merge.js), so a day stamped on two devices is one stamp and its chests are the same chests.
// The day's small gifts (glow, food, a Streak shield) are paid when the stamp is made: the same day stamped on two
// devices that were both offline keeps one device's (the game's food and glow come from one copy when two join).
//
// The clock: a device whose clock is set back before the latest time it has seen gets no stamp until real time passes
// it, and a new stamp needs 4 hours since the last (a flight across midnight is not two days). Setting the clock forward
// only takes tomorrow's stamp early: tomorrow is then already stamped. The latest time seen is kept on each device, never
// synced (the release check, 2026-11-30): shared, one device with a clock days ahead held back the stamps on all of them.

import { FOODS } from "./data.js";
import { totalRate } from "./idle.js";
import { payReward } from "./loot.js";
import { dayNumber } from "./rules.js";

/** The week's loop: what each step gives. glow: minutes of the garden's output (at least `min`). */
export const WEEK = [
  { glow: 30, min: 20 },
  { food: 1 },
  { glow: 30, min: 20 },
  { shield: 1 },
  { glow: 60, min: 40 },
  { food: 2 },
  { chest: true },
];
/** The month's milestones: days stamped this month -> what they give. */
export const MONTH = {
  7: { glow: 180, min: 150 },
  14: { chest: true, floor: 2 },
  21: { food: 3, shield: 1 },
  28: { piece: true, chest: true },
};
export const MILESTONES = [7, 14, 21, 28];
/** The month's own piece on its 28th stamp, January first. Stand-ins from today's wardrobe until the twelve are drawn;
 * each comes back the same month the next year, and the spool shelf sells past ones (chests.js shelf). */
export const MONTH_PIECES = {
  1: "hat/earmuffs", 2: "face/heart_glasses", 3: "hat/leaf_crown", 4: "held/umbrella", 5: "held/bouquet", 6: "held/ice_cream",
  7: "face/snorkel", 8: "neck/lei", 9: "back/school_bag", 10: "back/bat_wings", 11: "neck/scarf", 12: "held/snow_globe",
};
/** A month piece already owned gives this many spools instead. */
export const PIECE_SPOOLS = 30;
export const AWAY_DAYS = 14;          // away this long (no stamp): the next stamp gives a Welcome-back chest
export const GAP_MS = 4 * 3600 * 1000;  // a new stamp needs this long since the last
export const BEHIND_MS = 3600 * 1000;   // a clock this far behind the latest time seen is set back
const KEPT = 400;                     // days remembered

const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : null);
const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : 0);

/** state.stamps made safe. */
export function cleanStamps(v) {
  const s = obj(v) || {};
  const days = [...new Set((Array.isArray(s.days) ? s.days : []).filter((d) => Number.isInteger(d) && d > 0 && d < 1e6))].sort((a, b) => a - b).slice(-KEPT);
  return { days, at: Math.max(0, num(s.at)) };
}
/** state.stamps, made safe the first time it is needed (cleaned once: then the same object, so changes stick). */
const cleanOnce = new WeakSet();
const part = (state) => (cleanOnce.has(state.stamps) ? state.stamps : (state.stamps = ((c) => { cleanOnce.add(c); return c; })(cleanStamps(state.stamps))));

/** The calendar month of day number `d`, "2026-12". */
export const monthOf = (d) => new Date(d * 86400000).toISOString().slice(0, 7);
/** Its month number, 1-12. */
export const monthNumber = (d) => new Date(d * 86400000).getUTCMonth() + 1;

/** How many days in a row end on day `d` (0 if `d` isn't stamped). */
function run(days, d) {
  let n = 0;
  while (days.has(d - n)) n++;
  return n;
}
/** The loop's step of stamped day `d`, 1-7 (0 if `d` isn't stamped). */
export function stepOn(state, d) {
  const n = run(new Set(part(state).days), d);
  return n ? ((n - 1) % 7) + 1 : 0;
}
/** Days stamped in day `d`'s month, up to and including `d`. */
export function monthTotal(state, d) {
  const m = monthOf(d);
  return part(state).days.filter((x) => x <= d && monthOf(x) === m).length;
}

/** Why a stamp can't be made now: "" (it can), "done" (today's is made), "behind" (the clock was set back), "soon".
 * `seen`: the latest time this device has seen (noteTime), kept on the device. */
export function blocked(state, now = new Date(), seen = 0) {
  const s = part(state);
  const ms = now.getTime();
  if (s.days.includes(dayNumber(now))) return "done";
  if (seen && ms < num(seen) - BEHIND_MS) return "behind";
  if (s.at && ms >= s.at && ms - s.at < GAP_MS) return "soon";
  return "";
}

/** The game has been opened (or looked at) now: the latest time this device has seen, from the one kept before. */
export const noteTime = (seen, now = new Date()) => Math.max(num(seen), now.getTime());

/** Does the game count yet? Not an egg nobody has played: sync throws such a game away when the real one arrives (merge.js
 * resolve), and its stamp with it, so a fresh install or a new web address shows the stamps once the game is played. */
export const ready = (state) => num(state && state.xp) > 0 || Object.keys(obj(state && state.gifts) || {}).length > 0;

/** The chests stamped day `d` won: [{name, floor, why: "week" | "month" | "back"}]. */
function chestsOn(days, d) {
  const out = [];
  const set = new Set(days);
  const n = run(set, d);
  if (n && ((n - 1) % 7) + 1 === 7) out.push({ name: `w:${d}`, floor: 0, why: "week" });
  const m = monthOf(d);
  const total = days.filter((x) => x <= d && monthOf(x) === m).length;
  for (const at of MILESTONES) if (total === at && MONTH[at].chest) out.push({ name: `m:${m}:${at}`, floor: MONTH[at].floor || 0, why: "month" });
  const before = days.filter((x) => x < d);
  if (before.length && d - before[before.length - 1] > AWAY_DAYS) out.push({ name: `back:${d}`, floor: 2, why: "back" });
  return out;
}
/** Every chest the stamps have won, oldest first. */
export const chestsWon = (state) => part(state).days.flatMap((d) => chestsOn(part(state).days, d));
/** The chests won and not yet opened (state.chests.opened, chests.js). */
export function waiting(state) {
  const opened = obj(obj(state.chests) && state.chests.opened) || {};
  return chestsWon(state).filter((c) => !opened[c.name]);
}

/** A gift line ({glow, min, food, shield}) made into grants for loot.payReward. */
function grantsOf(state, g, rand) {
  const out = [];
  if (g.glow) out.push({ kind: "glow", n: Math.max(g.min || 0, Math.round((totalRate(state) * g.glow) / 60)) });
  for (let i = 0; i < (g.food || 0); i++) {
    const loved = state.creature && FOODS.find((f) => f.loves === state.creature.type);
    const food = loved && rand() < 0.5 ? loved : FOODS[Math.floor(rand() * FOODS.length)];
    const had = out.find((x) => x.kind === "food" && x.id === food.id);
    if (had) had.n++; else out.push({ kind: "food", id: food.id, n: 1 });
  }
  if (g.shield) out.push({ kind: "supply", id: "shield", n: g.shield });
  return out;
}

/**
 * Make today's stamp (when `blocked` says it can be). Pays the step's and any milestone's gifts, and gives the month's
 * piece on the 28th. Returns null, or {day, step, total, month, grants (as paid), chests: [{name, floor, why}],
 * piece: an item id or null, pieceSpools}.
 */
export function stamp(state, now = new Date(), rand = Math.random, seen = 0) {
  if (blocked(state, now, seen)) return null;
  const s = part(state);
  const d = dayNumber(now);
  s.days = [...s.days, d].sort((a, b) => a - b).slice(-KEPT);
  s.at = now.getTime();
  const step = stepOn(state, d);
  const total = monthTotal(state, d);
  const grants = grantsOf(state, WEEK[step - 1], rand);
  const mile = MONTH[total];
  if (mile) grants.push(...grantsOf(state, mile, rand));
  const paid = grants.length ? payReward(state, { grants }, rand).grants : [];
  let piece = null;
  let pieceSpools = 0;
  if (mile && mile.piece) {
    piece = MONTH_PIECES[monthNumber(d)];
    if (!Array.isArray(state.owned)) state.owned = [];
    if (state.owned.includes(piece)) {
      // (kept as an opened "chest" so the spools count once on every device: chests.js spools)
      const c = (state.chests = obj(state.chests) || {});
      c.opened = obj(c.opened) || {};
      const name = `p:${monthOf(d)}`;
      if (!c.opened[name]) { c.opened[name] = { t: now.getTime(), r: 0, i: "", s: PIECE_SPOOLS }; pieceSpools = PIECE_SPOOLS; }
    } else state.owned.push(piece);
  }
  return { day: d, step, total, month: monthOf(d), grants: paid, chests: chestsOn(s.days, d), piece, pieceSpools };
}

/** What the stamp card shows now: today's day and whether it is stamped, the loop's steps done, the month's total. */
export function card(state, now = new Date(), seen = 0) {
  const s = part(state);
  const today = dayNumber(now);
  const done = s.days.includes(today);
  // (the loop as it stands: today's step once stamped; else the run up to yesterday, which today's stamp would carry on)
  const n = done ? run(new Set(s.days), today) : run(new Set(s.days), today - 1);
  const step = done ? ((n - 1) % 7) + 1 : n % 7; // steps done in this round of the loop
  const total = done ? monthTotal(state, today) : monthTotal(state, today - 1) * (monthOf(today - 1) === monthOf(today) ? 1 : 0);
  return { today, done, step, total, month: monthOf(today), monthNumber: monthNumber(today), why: blocked(state, now, seen),
    piece: MONTH_PIECES[monthNumber(today)], waiting: waiting(state) };
}

/** The past month pieces (for the spool shelf): every month's but this one's. */
export const pastPieces = (now = new Date()) => Object.entries(MONTH_PIECES).filter(([m]) => Number(m) !== monthNumber(dayNumber(now))).map(([, id]) => id);
