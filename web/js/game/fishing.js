// Fishing: reviewing words is how you fish (the owner chose it as the first mini-game: "make reviewing words
// addictive"). The rules, with no screen code (fishing-ui.js draws the pond; fishscreen.js the Fishing screen).
//
// - The pond shows what's due: each word due for review is a fish shadow in the water, and a bigger shadow is a
//   luckier fish (a due word, one that is often missed, a boss word). Once the due words are caught there is still
//   practice fishing on other words, at lower luck.
// - Cast, bite, answer: a fish bites and its word's card comes up: the meaning in the learner's own language, four
//   choices in the language being learnt (rules.pickQuestion, as in battles). A right answer hooks it. The answer is
//   recorded as a review exactly as battles record theirs (rules.answerQuestion), so fishing really is review.
// - Each catch rolls on the shared ten tiers (loot.js rollAnswer: luck, streaks, pity and boss words, shared with the
//   flashcards). A Legendary or better fights back: one or two more right answers in a row to land it; a wrong one
//   and it gets away: it waits in that pond for the rest of the day and is the next fish hooked there, for another
//   try. A wrong answer always lets the fish go, and the word comes back sooner.
// - What fish are for: the Fishdex (every fish at every tier), an aquarium in the habitat that friends see, food
//   for the creature (hearts), coins, and pearls (inside the rarer ones) that buy better rods (more luck).
// Rules kept on purpose: nothing here is bought with money or coins that makes a roll (rods are bought with pearls,
// which only fishing finds); nothing adds strength in battles between people; an answer given too fast to have
// been read doesn't roll (loot.js decides: a Common is all it lands), and a wrong one makes the creature re-bait.

import { FISH, FISH_ART, GUARDIAN_ODDS, HARD_LUCK, HOME_LUCK, KIND_WEIGHT, PEARLS, PONDS, RODS, SELL, SHADOWS, TANKS, TANK_SIZE, TIER_GROWTH, fishById, fishOf, pondById } from "./fishdata.js";
import { answerQuestion, battleWordsFor, checkBadges, dayKey, dayNumber, fade, pickQuestion, quizzable, weekNumber } from "./rules.js";
import { rng } from "./genome.js";
import { hideAnswer } from "../review/deck.js";
import { feed } from "./idle.js";
import { EPIC, LEGENDARY, TIERS, rollAnswer } from "./loot.js";
import { spendBait, spotsOn, tiltFor, tiltOf } from "./fishspots.js";
import "./boat.js"; // (with the steam boat, prototype "boat", the starting pond is Lantern bay: boat.js applyLanternBay)

export { FISH, PONDS, RODS, TANKS, TANK_SIZE, fishById, fishOf, pondById };

export const TIERS_N = TIERS.length;  // Common .. Eternal (loot.js)
export const BAG_SIZE = 60;           // fish the basket holds; past that the cheapest is sold for you
export const MAX_SHADOWS = 12;        // shadows swimming at once (more wait their turn)
export const PRACTICE_SHADOWS = 6;    // practice shadows once nothing is due
export const CATCH_FULL = 40;         // the day's first 40 catches sell at full price...
export const CATCH_FLOOR = 120;       // ...then less (rules.fade), and nothing after 120
export const DEX_TOTAL = FISH.length * TIERS_N;

const uidOf = (v) => String(v.uid || v.id);
const meaningOf = (v) => String(v.meaning || "").trim();
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const int = (v, lo, hi, d = lo) => (Number.isFinite(Number(v)) ? Math.max(lo, Math.min(hi, Math.round(Number(v)))) : d);

// ---------- the saved part: state.fishing ----------

const blank = () => ({
  pond: "tide",          // the pond last fished
  rod: 0, rods: [0],     // the rod in use (RODS index) and the ones owned
  pearls: 0,
  caught: 0,             // fish landed, ever
  dex: {},               // fish id -> the tiers caught, as bits (1 << tier)
  best: {},              // fish id -> the longest caught, in cm
  bag: [],               // the basket: {sp, t, cm, w (coins it sells for)}
  tank: [],              // the aquarium: {sp, t, cm}
  tankLv: 0,             // which aquarium (TANKS index): how many fish it holds
  week: { n: 0, best: null },   // this week's biggest catch {sp, t, cm}
  escaped: null,         // the big one that got away today: {day, pond, sp, t}
  day: { key: "", n: 0 },       // catches today (selling price fades after CATCH_FULL)
  round: { day: "", n: 0, done: [], miss: [] }, // today's turns in the pond: who has had one, who was missed (roundOf)
  spot: "",              // where in the pond the line goes, and the bait picked (fishspots.js, prototype "fish_spots");
  bait: "",              // "" = open water, any bait (the usual mix)
});

/** A fish as saved: {sp, t, cm} (and `w` in the basket), or null when it isn't one the game has. */
export function cleanFish(v, withWorth = false) {
  if (!isObj(v) || !fishById(v.sp)) return null;
  const out = { sp: v.sp, t: int(v.t, 0, TIERS_N - 1, 0), cm: Math.max(1, Math.min(999, Math.round(Number(v.cm) * 10) / 10 || 1)) };
  if (withWorth) out.w = int(v.w, 0, 1000, SELL[out.t]);
  return out;
}

/** state.fishing made safe to use (older saves have none; hand-edited ones may hold anything). */
export function cleanFishing(v) {
  const f = blank();
  if (!isObj(v)) return f;
  f.pond = PONDS.some((p) => p.id === v.pond) ? v.pond : "tide";
  f.rods = [...new Set([0, ...(Array.isArray(v.rods) ? v.rods : [])].map((r) => int(r, 0, RODS.length - 1, 0)))].sort();
  f.rod = f.rods.includes(int(v.rod, 0, RODS.length - 1, 0)) ? int(v.rod, 0, RODS.length - 1, 0) : 0;
  f.pearls = int(v.pearls, 0, 1e6, 0);
  f.caught = int(v.caught, 0, 1e7, 0);
  if (isObj(v.dex)) for (const fish of FISH) if (Number.isInteger(v.dex[fish.id])) f.dex[fish.id] = v.dex[fish.id] & ((1 << TIERS_N) - 1);
  if (isObj(v.best)) for (const fish of FISH) if (Number(v.best[fish.id]) > 0) f.best[fish.id] = Math.min(999, Number(v.best[fish.id]));
  f.bag = (Array.isArray(v.bag) ? v.bag : []).map((x) => cleanFish(x, true)).filter(Boolean).slice(-BAG_SIZE);
  f.tankLv = int(v.tankLv, 0, TANKS.length - 1, 0);
  f.tank = (Array.isArray(v.tank) ? v.tank : []).map((x) => cleanFish(x)).filter(Boolean).slice(0, TANKS[f.tankLv].size);
  if (isObj(v.week)) f.week = { n: int(v.week.n, 0, 1e6, 0), best: cleanFish(v.week.best) };
  if (isObj(v.escaped) && typeof v.escaped.day === "string" && fishById(v.escaped.sp)) {
    f.escaped = { day: v.escaped.day.slice(0, 10), pond: pondById(v.escaped.pond).id, sp: v.escaped.sp, t: int(v.escaped.t, 0, TIERS_N - 1, 0) };
  }
  if (isObj(v.day) && typeof v.day.key === "string") f.day = { key: v.day.key.slice(0, 10), n: int(v.day.n, 0, 1e6, 0) };
  f.round = cleanRound(v.round);
  if (["shallows", "deep", "reeds"].includes(v.spot)) f.spot = v.spot;
  if (["root", "berry", "grain"].includes(v.bait)) f.bait = v.bait;
  return f;
}

// ---------- the round: every word gets its turn ----------
// The pond used to forget who had been asked as soon as it was closed, and always put the same words first (boss,
// then often missed...), so with more words than shadows the same dozen came round for ever. Now the saved game
// remembers, for the day: `done`, the words answered right (out of the water until every word of the set has had its
// turn), and `miss`, the words answered wrong, each with the turn it may come back at. A missed word comes back ahead
// of words never asked, after MISS_WAIT other fish (twice as many each time it is missed again), and only
// MISSED_AT_ONCE of them swim at once, so they can't crowd the rest out. It is saved with the game, so leaving the
// pond, closing the app or picking up another device carries on where it was (merge.js joins two devices' rounds).
export const ROUND_KEPT = 3000;     // words remembered as having had their turn
export const MISS_WAIT = 3;         // a missed word comes back after this many other fish...
export const MISS_WAIT_MAX = 24;    // ...twice as many each time it is missed again, up to this
export const MISSED_AT_ONCE = 3;    // missed words back in the water at once

/** state.fishing.round made safe: {day, n (turns taken today), done: [word ids], miss: [{u, c (times), at (turn)}]}. */
export function cleanRound(v) {
  const r = { day: "", n: 0, done: [], miss: [] };
  if (!isObj(v)) return r;
  const id = (u) => typeof u === "string" && u.length > 0 && u.length <= 64;
  r.day = typeof v.day === "string" ? v.day.slice(0, 10) : "";
  r.n = int(v.n, 0, 1e7, 0);
  const miss = new Map();
  for (const m of Array.isArray(v.miss) ? v.miss : []) if (isObj(m) && id(m.u)) miss.set(m.u, { u: m.u, c: int(m.c, 1, 99, 1), at: int(m.at, 0, 1e7, 0) });
  r.miss = [...miss.values()].slice(-ROUND_KEPT);
  r.done = [...new Set((Array.isArray(v.done) ? v.done : []).filter(id))].filter((u) => !miss.has(u)).slice(-ROUND_KEPT);
  return r;
}

/** Today's round (a new day starts a new one). */
export function roundOf(state, now = new Date()) {
  const f = fishingOf(state);
  if (!isObj(f.round) || !Array.isArray(f.round.done) || !Array.isArray(f.round.miss)) f.round = cleanRound(f.round);
  if (f.round.day !== dayKey(now)) f.round = { day: dayKey(now), n: 0, done: [], miss: [] };
  return f.round;
}

/** Word `uid` has had a turn: answered right, it is out of the water for the rest of the round; answered wrong, it
 * waits and comes back after a few other fish (longer each time). Returns the round. */
export function turnTaken(state, uid, correct, now = new Date()) {
  const r = roundOf(state, now);
  uid = String(uid);
  r.n++;
  const i = r.miss.findIndex((m) => m.u === uid);
  const times = i >= 0 ? r.miss[i].c : 0;
  if (i >= 0) r.miss.splice(i, 1);
  r.done = r.done.filter((u) => u !== uid);
  if (correct) r.done.push(uid);
  else r.miss.push({ u: uid, c: times + 1, at: r.n + Math.min(MISS_WAIT_MAX, MISS_WAIT * 2 ** times) });
  if (r.done.length > ROUND_KEPT) r.done.splice(0, r.done.length - ROUND_KEPT);
  if (r.miss.length > ROUND_KEPT) r.miss.splice(0, r.miss.length - ROUND_KEPT);
  state.updated_at = now.getTime() / 1000;
  return r;
}

const cleaned = new WeakSet();
/** The fishing part of a game state, made and cleaned the first time it is asked for. */
export function fishingOf(state) {
  if (!cleaned.has(state) || !isObj(state.fishing)) {
    state.fishing = cleanFishing(state.fishing);
    cleaned.add(state);
  }
  return state.fishing;
}

// ---------- the ponds ----------

/** What opens a pond and how far the owner has got: {open, gyms, caught, haveGyms, haveCaught}. */
export function pondNeed(state, id) {
  const need = pondById(id).open;
  const haveGyms = Math.max(0, Number(state.gyms && state.gyms.beaten) || 0);
  const haveCaught = fishingOf(state).caught;
  if (!need) return { open: true, gyms: 0, caught: 0, haveGyms, haveCaught };
  return { open: haveGyms >= need.gyms || haveCaught >= need.caught, gyms: need.gyms, caught: need.caught, haveGyms, haveCaught };
}
export const pondOpen = (state, id) => pondNeed(state, id).open;

/** How lucky a cast in pond `id` is, as a factor on the roll's luck: the rod, and the creature's own element's water. */
export function luckOf(state, id) {
  const f = fishingOf(state);
  const home = state.creature && state.creature.type === pondById(id).id;
  const bait = state.farm && state.farm.bait > 0 ? 1.25 : 1; // (bait from the farm's crops, farmuses.js)
  return Math.round(RODS[f.rod].luck * (home ? HOME_LUCK : 1) * bait * 1000) / 1000;
}

// ---------- the shadows: which words swim in the pond ----------

/** A word the pond can ask: it has a meaning, and the meaning doesn't give the word away. */
const askable = (v) => !!hideAnswer(meaningOf(v), v.text);

/**
 * What a word is in the pond: {cls, due, extra, hard, rank}. Due: the game's own review record says its wait is over,
 * or the game has never asked it (as the Battle screen counts "words due": rules.reviewSummary). A word asked lately
 * that isn't due again is practice. `rank` orders the due ones: 0 a word whose wait is over, 1 one never asked that
 * the flashcards have due (`flashDue`, a Set of word ids), 2 any other never asked. `boss`: loot.js isBoss.
 */
export function classify(state, v, { today, flashDue = null, boss = () => false }) {
  const uid = uidOf(v);
  const r = state.review && state.review[uid];
  if (r && r[1] > today) return { cls: "s", due: false, extra: true, hard: false, rank: 3 };
  const hard = !!r && r[3] > 0 && r[3] >= r[2];
  return { cls: boss(uid) ? "boss" : hard ? "l" : "m", due: true, extra: false, hard, rank: r ? 0 : flashDue && flashDue.has(uid) ? 1 : 2 };
}

/**
 * The chance of each of the pond's fish for a shadow of class `cls`: {id: 0..1}, adding up to 1. First whether it is
 * the guardian (GUARDIAN_ODDS); if not, a size by the shadow's class (SHADOWS.kinds), then which fish of that size
 * (KIND_WEIGHT: the usual one most of the time). `tilt`: where the line is cast and the bait ({spot, bait},
 * fishspots.js tiltOf, prototype "fish_spots"): it changes only which kind, never the guardian's chance or the rarity.
 */
export function kindOdds(pond, cls, tilt = null) {
  const kinds = fishOf(pond);
  const guardian = kinds.find((f) => f.guardian);
  const g = guardian ? GUARDIAN_ODDS[cls] || 0 : 0;
  const sizes = SHADOWS[cls].kinds.map((w, i) => w * tiltFor(kinds.find((f) => !f.guardian && f.size === i + 1), tilt)[0]);
  const all = sizes.reduce((a, b) => a + b, 0);
  const odds = {};
  if (guardian) odds[guardian.id] = g;
  sizes.forEach((w, i) => {
    const of = kinds.filter((f) => !f.guardian && f.size === i + 1);
    const weight = (f) => KIND_WEIGHT[f.rare || 0] * tiltFor(f, tilt)[1];
    const sum = of.reduce((a, f) => a + weight(f), 0);
    for (const f of of) odds[f.id] = (1 - g) * (all ? w / all : 0) * (sum ? weight(f) / sum : 0);
  });
  return odds;
}

/** Which of the pond's fish a shadow of class `cls` is (rand: 0..1; `tilt` as kindOdds). */
export function pickKind(pond, cls, rand, tilt = null) {
  const odds = Object.entries(kindOdds(pond, cls, tilt));
  let roll = rand();
  for (const [id, p] of odds) { roll -= p; if (roll < 0) return id; }
  return odds[odds.length - 1][0];
}

/** A number from a word id and the day, so a word's fish stays the same kind all day. */
function seedOf(uid, day) {
  let h = 2166136261 ^ day;
  for (const ch of String(uid)) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  return h >>> 0;
}

const ORDER = { boss: 0, l: 1, m: 2, s: 3 };

/**
 * The pond's shadows: {due, practice, shadows}. `due` = how many words are due (all of them, the number shown on the
 * pond), `shadows` = what swims now: the due ones first (boss words, then the often missed, then the rest; at most
 * MAX_SHADOWS; among equals the longest overdue, then words never asked), or once nothing is due PRACTICE_SHADOWS
 * practice ones (the words that come due soonest). Each shadow:
 * {uid, cls, due, extra, hard, sp (its fish), luck}. `skip`: word ids not to put in the water (already out of it).
 *
 * With `round` (the saved round: roundOf) every word gets its turn: missed words whose wait is over come first (at
 * most MISSED_AT_ONCE of them), then the words that haven't had a turn this round, the due ones before the rest, in
 * the order above; words answered right stay out. With nothing left but missed words still waiting, they come now.
 * `lap` is true when every word of the set has had its turn (nextShadows then starts the round again).
 */
export function pondShadows(state, vocab, { pond = "tide", now = new Date(), flashDue = null, boss = () => false, skip = null, round = null } = {}) {
  const today = dayNumber(now);
  const words = quizzable(vocab).filter(askable);
  const base = luckOf(state, pond);
  const tilt = tiltOf(state); // (where the line goes and the bait: fishspots.js; null = the usual mix)
  const all = words.map((v) => ({ v, ...classify(state, v, { today, flashDue, boss }) }));
  const due = all.filter((w) => w.due);
  const out = (w) => {
    const uid = uidOf(w.v);
    return { uid, cls: w.cls, due: w.due, extra: w.extra, hard: w.hard, sp: pickKind(pond, w.cls, rng(seedOf(uid, today)), tilt),
             luck: Math.round(base * (w.hard ? HARD_LUCK : 1) * 1000) / 1000 };
  };
  const free = (w) => !(skip && skip.has(uidOf(w.v)));
  if (round) {
    const done = new Set(round.done);
    const waiting = new Map(round.miss.map((m) => [m.u, m]));
    const inSet = all.filter(free);
    const byTurn = (a, b) => waiting.get(uidOf(a.v)).at - waiting.get(uidOf(b.v)).at;
    const missed = inSet.filter((w) => waiting.has(uidOf(w.v))).sort(byTurn);
    const back = missed.filter((w) => waiting.get(uidOf(w.v)).at <= round.n);
    const fresh = inSet.filter((w) => !done.has(uidOf(w.v)) && !waiting.has(uidOf(w.v)));
    const freshDue = fresh.filter((w) => w.due).sort((a, b) => ORDER[a.cls] - ORDER[b.cls] || a.rank - b.rank || dueSince(state, a.v) - dueSince(state, b.v)
      || seedOf(uidOf(a.v), today) - seedOf(uidOf(b.v), today));
    const rest = fresh.filter((w) => !w.due).sort((a, b) => dueSince(state, a.v) - dueSince(state, b.v) || (seedOf(uidOf(a.v), today) - seedOf(uidOf(b.v), today)));
    const pool = freshDue.length ? freshDue : rest;
    const room = freshDue.length ? MAX_SHADOWS : PRACTICE_SHADOWS;
    let pick = [...back.slice(0, MISSED_AT_ONCE), ...pool].slice(0, room);
    if (!pick.length) pick = missed.slice(0, MISSED_AT_ONCE); // (only missed words are left: no more waiting)
    return { due: due.length, practice: !due.length, shadows: pick.map(out), lap: !pick.length && inSet.length > 0, left: fresh.length + missed.length };
  }
  if (due.length) {
    const list = due.filter(free).sort((a, b) => ORDER[a.cls] - ORDER[b.cls] || a.rank - b.rank || dueSince(state, a.v) - dueSince(state, b.v)
      || seedOf(uidOf(a.v), today) - seedOf(uidOf(b.v), today));
    return { due: due.length, practice: false, shadows: list.slice(0, MAX_SHADOWS).map(out) };
  }
  // Nothing due: practice on the words that come due soonest, a few at a time.
  const list = all.filter(free).sort((a, b) => dueSince(state, a.v) - dueSince(state, b.v) || (seedOf(uidOf(a.v), today) - seedOf(uidOf(b.v), today)));
  return { due: 0, practice: true, shadows: list.slice(0, PRACTICE_SHADOWS).map(out) };
}
/** The day a word was next due (the game's record), or -1 for one never asked: the longest waiting come first. */
const dueSince = (state, v) => { const r = state.review && state.review[uidOf(v)]; return r ? r[1] : -1; };

/** Can the pond ask questions at all (pickQuestion needs four different meanings)? */
export const canFish = (state, vocab) => quizzable(vocab).some(askable) && !!pickQuestion(state, vocab, () => 0.5);

/**
 * What swims now, by today's saved round (roundOf): pondShadows with the round, and when every word of the set has
 * had its turn the round starts again for those words (the ones answered right may come back). Changes the saved
 * round only then; `newLap` says so.
 */
export function nextShadows(state, vocab, opts = {}) {
  const now = opts.now || new Date();
  const round = roundOf(state, now);
  let res = pondShadows(state, vocab, { ...opts, now, round });
  if (res.lap) {
    const set = new Set(quizzable(vocab).map(uidOf));
    round.done = round.done.filter((u) => !set.has(u));
    res = { ...pondShadows(state, vocab, { ...opts, now, round }), newLap: true };
  }
  return res;
}

/**
 * The words the pond asks: the game's word choice, as battles (rules.battleWordsFor), except that picked folders are
 * used whatever their size (the owner: "It should go through all the words in the folder"; battles need MIN_SET), as
 * long as they can be asked at all (four different meanings); if not, the usual words.
 */
export function pondWords(vocab, state) {
  if (state.battleMode !== "folder") return battleWordsFor(vocab, state);
  const set = battleWordsFor(vocab, state, { min: 1 });
  return canFish(state, set) ? set : battleWordsFor(vocab, state);
}

/**
 * The card for shadow `uid`: the meaning, and four words to choose from (rules.pickQuestion, exactly as battles ask),
 * always about this word. null when it can't be asked. `dict`: dictwords.js, as in battles.
 */
export function questionFor(state, vocab, uid, { rand = Math.random, now = new Date(), dict = null } = {}) {
  // pickQuestion asks among the words not in `avoid`: everything but this one.
  const others = { includes: (id) => id !== uid };
  const q = pickQuestion(state, vocab, rand, now, others, dict);
  return q && q.uid === uid ? q : null;
}

// ---------- an answer: recorded as a review, then rolled ----------

/**
 * Record one answer about word `uid`: as a review (rules.answerQuestion, the same as in battles) and as a roll
 * (loot.js rollAnswer, which also needs the wrong ones: they end the answer streak and make boss words). `ms`: how
 * long the answer took. Returns {review, roll}: answerQuestion's result and rollAnswer's. (`roller`: for tests.)
 */
export function record(state, { uid, correct, ms, due, extra, luck }, rand = Math.random, now = new Date(), roller = rollAnswer) {
  const review = answerQuestion(state, uid, !!correct, now);
  const roll = roller(state, { source: "fish", correct: !!correct, ms: Math.max(0, Number(ms) || 0), uid, due: !!due, extra: !!extra, luck: luck || 1, pay: false }, rand, now);
  return { review, roll: roll || { rolled: false, why: "spent" } };
}

/** The tier a roll gives the fish: its tier, or a Common when it didn't roll (too fast, or spent). */
export const tierOfRoll = (roll) => (roll && roll.rolled ? int(roll.tier, 0, TIERS_N - 1, 0) : 0);

/** How many more right answers in a row a hooked fish of `tier` needs before it is landed: none below Legendary,
 * one for Legendary to the third tier above it, two for the rarest. */
export function fightLength(tier, legendary = LEGENDARY) {
  if (tier < legendary) return 0;
  return tier < legendary + 3 ? 1 : 2;
}

// ---------- the one that got away ----------

/** A fighting fish got away: it waits in that pond for the rest of the day (the biggest one, if several did). */
export function escape(state, { pond, sp, tier }, now = new Date()) {
  const f = fishingOf(state);
  const prev = f.escaped && f.escaped.day === dayKey(now) && f.escaped.pond === pond ? f.escaped : null;
  if (prev && prev.t >= tier) return prev; // (the bigger one is still out there)
  f.escaped = { day: dayKey(now), pond, sp, t: tier };
  return f.escaped;
}
/** The fish that got away from pond `pond` today, or null. */
export function escapedIn(state, pond, now = new Date()) {
  const e = fishingOf(state).escaped;
  return e && e.day === dayKey(now) && e.pond === pond ? e : null;
}
/**
 * A fish is on the hook: which fish it really is. The one that got away from this pond earlier today is the next one
 * hooked there, when it is at least as rare as what was rolled (so it fights again: a second try at it). Returns
 * {sp, tier, back} (back: it is the one that got away).
 */
export function hook(state, { pond, sp, tier }, now = new Date()) {
  const e = escapedIn(state, pond, now);
  return e && e.t >= tier ? { sp: e.sp, tier: e.t, back: true } : { sp, tier, back: false };
}

// ---------- landing a fish ----------

/** A fish's length: somewhere in its kind's range, longer at higher tiers (rand: 0..1). */
export function lengthOf(sp, tier, rand) {
  const [lo, hi] = fishById(sp).cm;
  return Math.round((lo + (hi - lo) * rand()) * (1 + TIER_GROWTH * tier) * 10) / 10;
}

/** Pearls inside a fish of `tier` (a share below 1 is a chance of one). */
export function pearlsOf(tier, rand) {
  const p = PEARLS[tier] || 0;
  return p >= 1 ? Math.floor(p) : rand() < p ? 1 : 0;
}

/**
 * Land a fish (what hook() said it was, at the best tier its fight rolled): it goes in the basket (when the basket is
 * full, its cheapest fish is sold for you), into the Fishdex, and may hold pearls. Returns {fish, pearls, newKind,
 * newTier, longest, weekBest, sold: coins from a fish sold for room}. `back`: it was the one that got away, which is
 * no longer out there. `reels`: how many reels it took beside the cards (below): a little longer for each after the first.
 */
export function land(state, { pond, sp, tier, back = false, reels = 1 }, rand = Math.random, now = new Date()) {
  const f = fishingOf(state);
  const e = escapedIn(state, pond, now);
  if (e && (back || tier >= e.t)) f.escaped = null;
  const key = dayKey(now);
  if (f.day.key !== key) f.day = { key, n: 0 };
  const worth = Math.round(SELL[tier] * fade(f.day.n, CATCH_FULL, CATCH_FLOOR));
  f.day.n++;
  if (state.farm && state.farm.bait > 0) { // (one bait a fish: the kind picked first, fishspots.js)
    if (spotsOn()) spendBait(state, f.bait);
    state.farm.bait--;
    state.farm.at = Math.floor(now.getTime() / 1000);
  }
  // (`reels`: a fish that took more reels beside the cards is a little longer, REEL_GROWTH)
  const fish = { sp, t: tier, cm: Math.round(lengthOf(sp, tier, rand) * (1 + REEL_GROWTH * (reelLuck(reels) - 1)) * 10) / 10, w: worth };
  const mask = f.dex[sp] || 0;
  const newKind = !mask;
  const newTier = !(mask & (1 << tier));
  f.dex[sp] = mask | (1 << tier);
  const longest = fish.cm > (f.best[sp] || 0);
  if (longest) f.best[sp] = fish.cm;
  const week = weekNumber(now);
  if (f.week.n !== week) f.week = { n: week, best: null };
  const weekBest = !f.week.best || fish.cm > f.week.best.cm;
  if (weekBest) f.week.best = { sp, t: tier, cm: fish.cm };
  const pearls = pearlsOf(tier, rand);
  f.pearls += pearls;
  f.caught++;
  let sold = 0;
  f.bag.push(fish);
  if (f.bag.length > BAG_SIZE) {
    const i = cheapest(f.bag);
    sold = f.bag[i].w;
    state.coins = (Number(state.coins) || 0) + sold;
    f.bag.splice(i, 1);
  }
  state.updated_at = now.getTime() / 1000;
  return { fish, pearls, newKind, newTier, longest, weekBest, sold };
}
/** The basket's least valuable fish (the oldest of them): what goes first when there is no room. */
function cheapest(bag) {
  let best = 0;
  for (let i = 1; i < bag.length; i++) if (bag[i].t < bag[best].t || (bag[i].t === bag[best].t && bag[i].w < bag[best].w)) best = i;
  return best;
}

// ---------- the basket ----------

/** Sell the basket's fish at `indexes`: returns the coins. */
export function sell(state, indexes) {
  const f = fishingOf(state);
  const set = new Set(indexes.filter((i) => i >= 0 && i < f.bag.length));
  let coins = 0;
  for (const i of set) coins += f.bag[i].w;
  f.bag = f.bag.filter((_, i) => !set.has(i));
  state.coins = (Number(state.coins) || 0) + coins;
  return coins;
}
/** Sell every Common and Uncommon in the basket at once: returns {n, coins}. */
export function sellCommon(state) {
  const f = fishingOf(state);
  const idx = f.bag.map((x, i) => (x.t <= 1 ? i : -1)).filter((i) => i >= 0);
  return { n: idx.length, coins: sell(state, idx) };
}

/**
 * What "Sell all" would sell (the owner, 2026-11-28: "There should be a sell all button in the basket for fish too"):
 * EVERY fish in the basket, whatever its rarity, the week's biggest catch too (the owner's answer the same day: "Sell
 * all should sell everything in the basket, Legendary and up too, except fish that are placed in the aquarium"). The
 * aquarium's fish are in `tank`, not the basket, so they are never touched; the week's record (`week.best`) is a
 * record of the catch and stays. Returns {indexes, n, coins, rare: how many of the fish are Epic or rarer (the popup
 * says so before anything is sold)}.
 */
export function sellAllPlan(state) {
  const f = fishingOf(state);
  const indexes = f.bag.map((_, i) => i);
  return { indexes, n: indexes.length, coins: f.bag.reduce((n, x) => n + x.w, 0), rare: f.bag.filter((x) => x.t >= EPIC).length };
}
/** Sell everything in the basket (sellAllPlan): returns {n, coins}. */
export function sellAll(state) {
  const plan = sellAllPlan(state);
  return { n: plan.n, coins: sell(state, plan.indexes) };
}

/** Feed the basket's fish at `index` to the creature out in the habitat (a meal: up to idle.FEEDS_PER_DAY a day, and
 * a tide creature loves fish). Returns idle.feed's {bond, loved} with `badges` (any just earned), or an error message
 * (the fish stays). */
export function feedFish(state, index, now = new Date()) {
  const f = fishingOf(state);
  if (!(index >= 0 && index < f.bag.length)) return "That fish isn't in your basket.";
  state.items.food_fish = (state.items.food_fish || 0) + 1;
  const r = feed(state, "food_fish", now);
  if (typeof r === "string") { state.items.food_fish--; return r; }
  const [fish] = f.bag.splice(index, 1);
  // A fish of Legendary rarity or better, eaten: counted for the "Legendary feast" badge (rules.checkBadges).
  if (fish.t >= LEGENDARY) state.stats.legend_fed = (state.stats.legend_fed || 0) + 1;
  return { ...r, badges: checkBadges(state) };
}

// ---------- the aquarium ----------

/** How many fish the aquarium holds now. */
export const tankSize = (state) => TANKS[fishingOf(state).tankLv].size;
/** The next, bigger aquarium ({id, name, size, pearls}), or null when this is the biggest. */
export const nextTank = (state) => TANKS[fishingOf(state).tankLv + 1] || null;

/** Move the basket's fish at `index` into the aquarium (refused when the aquarium is full): "" or why not. */
export function toTank(state, index) {
  const f = fishingOf(state);
  if (!(index >= 0 && index < f.bag.length)) return "That fish isn't in your basket.";
  if (f.tank.length >= tankSize(state)) return "The aquarium is full. Swap a fish out, or get a bigger tank.";
  const [fish] = f.bag.splice(index, 1);
  f.tank.push({ sp: fish.sp, t: fish.t, cm: fish.cm });
  return "";
}
/** Take the aquarium's fish at `index` back into the basket: "" or why not. */
export function fromTank(state, index) {
  const f = fishingOf(state);
  if (!(index >= 0 && index < f.tank.length)) return "That fish isn't in your aquarium.";
  if (f.bag.length >= BAG_SIZE) return "Your basket is full. Sell some fish first.";
  const [fish] = f.tank.splice(index, 1);
  f.bag.push({ ...fish, w: SELL[fish.t] });
  return "";
}

/** A full aquarium lets a new fish in: the basket's fish at `bagIndex` takes the place of the aquarium's fish at
 * `tankIndex`, which goes back to the basket (so the basket never overflows): "" or why not. */
export function swapTank(state, bagIndex, tankIndex) {
  const f = fishingOf(state);
  if (!(bagIndex >= 0 && bagIndex < f.bag.length)) return "That fish isn't in your basket.";
  if (!(tankIndex >= 0 && tankIndex < f.tank.length)) return "That fish isn't in your aquarium.";
  const [fish] = f.bag.splice(bagIndex, 1);
  const [out] = f.tank.splice(tankIndex, 1, { sp: fish.sp, t: fish.t, cm: fish.cm });
  f.bag.push({ ...out, w: SELL[out.t] });
  return "";
}

/** Buy the next, bigger aquarium with pearls: "" or why not. */
export function buyTank(state) {
  const f = fishingOf(state);
  const next = nextTank(state);
  if (!next) return "Your aquarium is as big as it gets.";
  if (f.pearls < next.pearls) return `You need ${next.pearls - f.pearls} more pearls.`;
  f.pearls -= next.pearls;
  f.tankLv++;
  return "";
}

// ---------- rods ----------

// Rods are an upgrade path (the owner, 2026-11-27: "you have to buy the one after it. You can't skip rods. It should
// be like an upgrade"): only the rod after your best one can be bought. A save from before that rule may own a later
// rod without an earlier one: it keeps every rod it has, and its next rod is still the one after its best.

/** The best rod owned (a RODS index). */
export const bestRod = (state) => Math.max(0, ...fishingOf(state).rods);
/** The one rod that can be bought now, the one after the best owned (a RODS index), or -1 with the last rod owned. */
export const nextRod = (state) => (bestRod(state) + 1 < RODS.length ? bestRod(state) + 1 : -1);

/** Is there an upgrade the pearls in hand can pay for: the next rod, or the next, bigger aquarium? (The pond's basket
 * button shows a dot for it.) */
export function upgradeReady(state) {
  const f = fishingOf(state);
  const rod = RODS[nextRod(state)];
  const tank = nextTank(state);
  return !!(rod && f.pearls >= rod.pearls) || !!(tank && f.pearls >= tank.pearls);
}

/** Buy rod `i` with pearls, or pick up one already owned (either way it is the rod in use): "" or why not. */
export function buyRod(state, i) {
  const f = fishingOf(state);
  const rod = RODS[i];
  if (!rod) return "There is no such rod.";
  if (f.rods.includes(i)) { f.rod = i; return ""; }
  const next = nextRod(state);
  if (i < next || next < 0) return "You already have a better rod.";
  if (i > next) return `Buy the ${RODS[next].name} first.`;
  if (f.pearls < rod.pearls) return `You need ${rod.pearls - f.pearls} more pearls.`;
  f.pearls -= rod.pearls;
  f.rods.push(i);
  f.rods.sort();
  f.rod = i;
  return "";
}

// ---------- the Fishdex ----------

/** Is fish `sp` at `tier` in the Fishdex? */
export const dexHas = (state, sp, tier) => !!((fishingOf(state).dex[sp] || 0) & (1 << tier));
/** How many of the Fishdex's DEX_TOTAL (every fish at every tier) are filled in. */
export function dexCount(state) {
  let n = 0;
  for (const mask of Object.values(fishingOf(state).dex)) for (let t = 0; t < TIERS_N; t++) if (mask & (1 << t)) n++;
  return n;
}
/** A fish's Fishdex line: {id, name, size, tiers: [bool x 10], n, best (cm)}. */
export function dexRow(state, sp) {
  const fish = fishById(sp);
  const mask = fishingOf(state).dex[sp] || 0;
  const tiers = Array.from({ length: TIERS_N }, (_, t) => !!(mask & (1 << t)));
  return { id: sp, name: fish.name, size: fish.size, pond: fish.pond, tiers, n: tiers.filter(Boolean).length, best: fishingOf(state).best[sp] || 0 };
}

// ---------- what friends see ----------

/** My aquarium for friends (and guild-mates) to see, and this week's biggest catch: no words, nothing else. */
export function publicAquarium(state, now = new Date()) {
  const f = fishingOf(state);
  const week = weekNumber(now);
  // (the best TANK_SIZE, rarest and then longest first: the online check allows six, whatever the aquarium holds)
  const best = [...f.tank].sort((a, b) => b.t - a.t || b.cm - a.cm).slice(0, TANK_SIZE);
  return { tank: best.map((x) => ({ sp: x.sp, t: x.t, cm: x.cm })), week, best: f.week.n === week ? f.week.best : null, dex: dexCount(state) };
}

/** The biggest catch board: friends' (checked) aquariums and mine, this week's only, longest first.
 * `rows`: [{id, name, me, aquarium}] → [{id, name, me, fish}]. */
export function catchBoard(rows, now = new Date()) {
  const week = weekNumber(now);
  return rows.filter((r) => r && r.aquarium && r.aquarium.week === week && r.aquarium.best)
    .map((r) => ({ id: r.id, name: r.name, me: !!r.me, fish: r.aquarium.best }))
    .sort((a, b) => b.fish.cm - a.fish.cm || b.fish.t - a.fish.t);
}

// ----- a catch beside the cards: how big its moment is -----
// With the cards under the pond every answer lands a fish, and each used to be told by a small chip for a second and a
// half (the owner, 2026-12-08: "I don't like how fish don't feel like a big reward anymore, and you don't get to see
// the fish and stuff. It's just like a small box. The way it used to be was better, to where it like would take over
// the screen and it would pull it up and show you... It feels like it's too quick"). Now every catch is pulled up and
// shown big. `CATCH_SHOW` says where:
//   "best"  over the pond for CATCH_HOLD ms, the next card readable meanwhile; Epic and better, a new kind of fish, a
//           pond guardian and every fish that was a fight (two reels or more, below: the owner, "once you actually
//           get the fish, it'll be like a bigger reward where it shows you the screen with it on it") take the whole
//           screen, cards and all, until tapped. Only a small fish landed on its one reel goes by on its own;
//   "all"   every catch takes the whole screen until tapped (as before the cards were docked: a tap more on every card);
//   "pond"  only ever over the pond, nothing waits for a tap (the best ones stay twice as long).
// A practice round's catches ("Keep playing": a timed question is on screen) never take the screen.
export const CATCH_SHOW = "best";
export const CATCH_HOLD = 2000;
export const UNTIL_TAPPED = 3600000; // (a reveal's hold: an hour is until it is tapped)
/** "whole" (the screen, until tapped) or "pond" (over the pond, for catchHold ms) for a catch of `tier`. */
export function catchShow({ tier, newKind = false, guardian = false, practice = false, reels = 1 }, mode = CATCH_SHOW) {
  if (practice || mode === "pond") return "pond";
  if (mode === "all") return "whole";
  return tier >= EPIC || newKind || guardian || reels >= 2 ? "whole" : "pond";
}
export const catchHold = (tier, mode = CATCH_SHOW) => (mode === "pond" && tier >= EPIC ? CATCH_HOLD * 2 : CATCH_HOLD);

// ---------- reels: some fish are harder to land (beside the cards) ----------
// The owner, 2026-12-08: "maybe certain fish should take more tugs, and that should be animated to where like they're
// trying to reel it in closer for certain like harder fish, so it should be like more difficult to catch some. Well,
// some are easier and take less reels, others are harder and take more reels. And once you actually get the fish,
// it'll be like a bigger reward where it shows you the screen with it on it."
// His picks the same day, from four pictures:
//   - how many reels: by the fish's size in the water. A small fish 1, a middling one 2, a big one 3, a pond's
//     guardian 4 (the fish's own `size`, fishdata.js: its shadow is drawn that long, REEL_LEN, so it shows what you
//     are in for). At a due word's mix of sizes (SHADOWS.m: 35, 50, 15 in 100) that is 1.8 cards a fish;
//   - one answered card is one reel, and never a tap: nothing in the game is paid for tapping;
//   - "Not remembered" reels like any answer ("It reels like any answer"): an honest answer never costs anything;
//   - are the hard fish worth more? "Yes, every reel adds luck": the catch is rolled at its luck times its reels
//     (reelLuck). Every tier above Common is as likely as its luck is high (loot.js chances), so a fish that took three
//     cards at three times the luck finds each rare tier as often, card for card, as three one-card fish did: fewer
//     fish, better fish, the same Rares, Epics and pearls for the same cards. It is a little longer too (REEL_GROWTH);
//   - "Keep playing" stays as it was ("Leave, keep playing as it is"): one answer casts, the next lands or loses it.
// No fish gets away: the line holds between cards for as long as it takes, and the last card of the deck lands whatever
// is on it, so no reel is ever left over.
/** The reels a pond's guardian takes. */
export const GUARDIAN_REELS = 4;
/** Each reel after the first makes the fish this share longer. */
export const REEL_GROWTH = 0.05;
/** A shadow's length (scene pixels) by the reels its fish takes: the lengths of SHADOWS' four classes. */
export const REEL_LEN = [11, 16, 22, 30];
/** How many answered cards it takes to land this kind of fish: its size (1 to 3), a guardian GUARDIAN_REELS. */
export function reelsFor(sp) {
  const f = fishById(sp);
  if (!f) return 1;
  return f.guardian ? GUARDIAN_REELS : Math.max(1, Math.min(3, Math.floor(Number(f.size)) || 1));
}
/** The luck a fish's reels add to its roll: as many times as the reels it took (1 to GUARDIAN_REELS). */
export const reelLuck = (reels) => Math.max(1, Math.min(GUARDIAN_REELS, Math.floor(Number(reels)) || 1));
/** How far in the fish is after `done` of its `need` reels: 0 where it bit, 1 at the dock. */
export const reelPull = (done, need) => (need > 0 ? Math.max(0, Math.min(1, done / need)) : 1);

/** The size of a fish picture, for whoever draws one. */
export const FISH_SIZE = FISH_ART;
