// The Muffles' side quests and story arcs (prototype "muffle_quests"; the owner, 2026-11-28: "I want them to have
// different plot lines, different side quests, things they're looking for, not just crops: normal quests like listen
// for this long, learn this many new words, add this many new content, and they can pay in coins", and "Yes to all"
// for the plan: a scroll over a quest-giver's head, a quest card in the order card's look, a Quests part in the
// market's Orders stall, 3 on the go, the next step the day after, 10 to 30 coins a step and a decoration at a story's
// end, the three arcs first). Pure: no screen code (quests-ui.js shows them; habitat.js and market.js open them).
//
// A story arc is a few steps, each a quest from one Muffle. Say yes to a quest and it counts what you study FROM THEN
// ON (never what came before), from counters the game already keeps or keeps for this:
//   listen  minutes listened to in the Library (podcasts, your own audio and video, reels, audiobooks, Basics' sound):
//           stats.listenSecs, added where the listening time is paid (rules.earn "study"); never YouTube (its rules
//           forbid rewarding watching, and the game never pays for it: rules.UNPAID_TIME)
//   words   new words: cards answered for the first time in the flashcards (stats.newCards, review.js)
//   cards   flashcard answers (stats.cards)
//   pages   pages read for the first time in Books and the reader, each only after time enough on it (stats.pages,
//           rules.readPage: flicking through pays nothing)
//   adds    things you added to the Library yourself (libraryCount: your own files, books, pages, reels, lessons, and
//           each podcast or audiobook once; feeds' new episodes and YouTube don't count). Read from the Library when a
//           quest is looked at, so its best is kept (`best`)
//   goal    days your daily goal was reached (stats.goals)
//   fish    fish landed (fishing.caught)
//   crops   brought from the barn when you collect, as an order is (farmuses.take)
// Stats only ever grow and are kept at their best when two devices' games are combined (merge.js), so a quest can come
// up short when you studied on two devices apart, never long.
//
// What they pay: coins only (state.coins, counted in the tally like every coin), and at a story's end a decoration for
// the cottage (data.js DECOR, `prize: "quest"`, never sold) and a few new lines that Muffle says from then on
// (muffle-script.js, `when: "after <arc>"`). The owner's rules hold: no money, nothing adds battle strength, nothing
// pays for speed or taps, nothing expires and nothing is lost by stopping.

import { farmOf } from "./farm.js";
import { have, take } from "./farmuses.js";
import { fishingOf } from "./fishing.js";
import { dayNumber, placeDecor } from "./rules.js";

/** How many quests can be on the go at once. */
export const MAX_ON = 3;

/**
 * The story arcs. `folk`: the Muffle who gives them (muffles.js FOLK id); `name`: the arc's title; each step: `kind`
 * (above), `n`, `coins`, and on a story's last step `decor` (its decoration) and the story lines' arc id is the arc's.
 * For `crops`, `want` is a crop or a group (farmuses.GROUPS). The steps' bubble lines are the script's entries
 * `quest-<arc>-<step>` (muffle-script.js, place "quest").
 */
export const ARCS = [
  { id: "pip-loaf", folk: "baker", name: "Pip's festival loaf", steps: [
    { kind: "goal", n: 3, coins: 10 },
    { kind: "crops", want: "grain", n: 5, coins: 10 },
    { kind: "words", n: 10, coins: 20, decor: "decor/festival_loaf" },
  ] },
  { id: "tuck-hall", folk: "barkeep", name: "The quiet singing hall", steps: [
    { kind: "listen", n: 15, coins: 10 },
    { kind: "adds", n: 1, coins: 10 },
    { kind: "listen", n: 30, coins: 20 },
    { kind: "pages", n: 10, coins: 25, decor: "decor/story_jar" },
  ] },
  { id: "nell-lantern", folk: "fisher", name: "The lantern across the bay", steps: [
    { kind: "fish", n: 3, coins: 10 },
    { kind: "listen", n: 20, coins: 15 },
    { kind: "cards", n: 100, coins: 25, decor: "decor/carved_boat" },
  ] },
  { id: "kip-new", folk: "villager1", name: "Show me something new", steps: [
    { kind: "adds", n: 2, coins: 10 },
  ] },
];
export const arcById = (id) => ARCS.find((a) => a.id === id) || null;
/** Every kind of quest (see above). */
export const KINDS = ["listen", "words", "cards", "pages", "adds", "goal", "fish", "crops"];

/** The Library's things you added yourself, counted from its lists (`feeds`: GET /feeds): every item of your own
 * lists (files, books, web pages, reels, Movies/TV, lessons), each podcast and each audiobook once, never YouTube's
 * (its rules: nothing is rewarded for it) nor a feed's new episodes (they come by themselves). */
export const OWN_LISTS = ["local:videos", "local:audio", "local:pages", "local:books", "local:reels", "local:netflix", "local:lessons"];
export function libraryCount(feeds) {
  let n = 0;
  for (const f of Array.isArray(feeds) ? feeds : []) {
    const url = String((f && f.url) || "");
    if (!url || url.startsWith("local:youtube")) continue;
    if (OWN_LISTS.includes(url)) n += Math.max(0, Number(f.episode_count) || 0);
    else if (!url.startsWith("local:") || url.startsWith("local:audiobook:")) n += 1;
  }
  return n;
}

const int = (v) => (Number.isFinite(Number(v)) ? Math.max(0, Math.floor(Number(v))) : 0);
const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);

/** A counter's value now. `ctx.library`: libraryCount of the Library (adds; undefined when it hasn't been read). */
export function counter(state, kind, ctx = {}) {
  const st = (state && state.stats) || {};
  if (kind === "listen") return Math.floor(int(st.listenSecs) / 60);
  if (kind === "words") return int(st.newCards);
  if (kind === "cards") return int(st.cards);
  if (kind === "pages") return int(st.pages);
  if (kind === "goal") return int(st.goals);
  if (kind === "fish") return int(fishingOf(state).caught);
  if (kind === "adds") return ctx.library === undefined ? undefined : int(ctx.library);
  return 0;
}

/** The game's quests, made safe (and kept there): {done: {arc: [steps collected, the day number of the last]},
 * on: {arc: {s: the step, b: the counter when you said yes, at: when (seconds), best: the most counted}}}. */
export function questsOf(state) {
  const q = isObj(state.quests) ? state.quests : {};
  const out = { done: {}, on: {} };
  for (const [id, d] of Object.entries(isObj(q.done) ? q.done : {})) {
    const arc = arcById(id);
    if (arc && Array.isArray(d)) out.done[id] = [Math.min(arc.steps.length, int(d[0])), int(d[1])];
  }
  for (const [id, o] of Object.entries(isObj(q.on) ? q.on : {})) {
    const arc = arcById(id);
    if (!arc || !isObj(o)) continue;
    const s = int(o.s);
    if (s >= arc.steps.length || s !== (out.done[id] ? out.done[id][0] : 0)) continue; // (collected already, or broken)
    out.on[id] = { s, b: int(o.b), at: int(o.at), best: int(o.best) };
  }
  state.quests = out;
  return out;
}

/** Can step `s` of `arc` be done here (`ctx.farm`: the farm's on; the fishing pond is always somewhere to go)? */
const doable = (step, ctx) => step.kind !== "crops" || !!ctx.farm;

/** The quest each Muffle has for you now, in the arcs' order: [{arc, s, step, state: "offered" | "on" | "ready",
 * have, n}]. A Muffle offers its arc's next step the day after you collected the last one; `ctx`: {farm, library}. */
export function questsNow(state, ctx = {}, now = new Date()) {
  const q = questsOf(state);
  const today = dayNumber(now);
  const out = [];
  const onCount = Object.keys(q.on).length;
  for (const arc of ARCS) {
    const [s, day] = q.done[arc.id] || [0, 0];
    if (s >= arc.steps.length) continue;
    const step = arc.steps[s];
    const on = q.on[arc.id];
    if (on) {
      const got = progress(state, arc, on, ctx);
      out.push({ arc, s, step, state: got >= step.n ? "ready" : "on", have: Math.min(step.n, got), n: step.n });
      continue;
    }
    if (s > 0 && today <= day) continue; // (the next step opens the next day)
    if (!doable(step, ctx) || onCount >= MAX_ON) continue;
    out.push({ arc, s, step, state: "offered", have: 0, n: step.n });
  }
  return out;
}
/** The quest Muffle `folk` has now, or null. */
export const questOf = (state, folk, ctx = {}, now = new Date()) => questsNow(state, ctx, now).find((x) => x.arc.folk === folk) || null;

/** How much of a quest on the go is done: the counter's rise since you said yes (crops: what the barn holds), kept at
 * its best. */
function progress(state, arc, on, ctx) {
  const step = arc.steps[on.s];
  if (step.kind === "crops") return have(state, step.want);
  const now = counter(state, step.kind, ctx);
  if (now === undefined) return on.best;
  const got = Math.max(on.best, now - on.b);
  on.best = Math.min(step.n, got);
  return got;
}

/** Say yes to `arc`'s next step. Returns true, or an error message string. */
export function acceptQuest(state, id, ctx = {}, now = new Date()) {
  const x = questsNow(state, ctx, now).find((o) => o.arc.id === id);
  const q = state.quests; // (made safe by questsNow, just now)
  if (!x) return "That quest isn't open now.";
  if (x.state !== "offered") return "You've said yes to that one.";
  const b = x.step.kind === "crops" ? 0 : counter(state, x.step.kind, ctx);
  if (b === undefined) return "Open your Library first, then try again.";
  q.on[id] = { s: x.s, b, at: Math.floor(now.getTime() / 1000), best: 0 };
  return true;
}

/** Collect a finished quest: its coins go to `state.coins`, crops leave the barn, and a story's last step gives its
 * decoration (standing at home). Returns {coins, decor (an id or null), last (the story's end)} or an error string. */
export function collectQuest(state, id, ctx = {}, now = new Date()) {
  const x = questsNow(state, ctx, now).find((o) => o.arc.id === id);
  const q = state.quests; // (made safe by questsNow, just now)
  if (!x || x.state === "offered") return "Say yes to that quest first.";
  if (x.state !== "ready") return "That quest isn't done yet.";
  if (x.step.kind === "crops" && !take(farmOf(state), x.step.want, x.step.n)) return "You don't have enough in your barn.";
  delete q.on[id];
  q.done[id] = [x.s + 1, dayNumber(now)];
  state.coins = (Number(state.coins) || 0) + x.step.coins;
  let decor = null;
  if (x.step.decor) {
    if (!Array.isArray(state.owned)) state.owned = [];
    if (!state.owned.includes(x.step.decor)) {
      state.owned.push(x.step.decor);
      if (Array.isArray(state.decor)) placeDecor(state, x.step.decor, true);
      decor = x.step.decor;
    }
  }
  return { coins: x.step.coins, decor, last: x.s + 1 >= x.arc.steps.length };
}

/** The arcs whose story is told (every step collected): for the script's `after <arc>` lines. */
export const arcsDone = (state) => {
  const q = questsOf(state);
  return new Set(ARCS.filter((a) => (q.done[a.id] || [0])[0] >= a.steps.length).map((a) => a.id));
};
