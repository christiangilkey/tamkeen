// The rules of the game, with no screen code: what studying earns, how creatures grow up (to a
// fully grown juvenile: they never become adults), the vocab review that powers battles, the shop, and badges.
//
// The guiding rule (from the design notes): studying earns breadth and identity, not raw power,
// and healthy studying is rewarded rather than volume. So:
//   - the big payout is reaching your own daily goal, the same whether the goal is 5 or 20 minutes;
//   - everything else has steep diminishing returns within a day, so grinding isn't worth it;
//   - a word only pays once a day, so tapping the same word over and over earns nothing;
//   - the bonuses that are hard to fake pay best: words that become well known over weeks,
//     answers that stay accurate, and days kept up.

import { beastOf, bodyHue, featCount, formOf, isGrown, newGenome, rng, stageOf, weightedPick } from "./genome.js";
import { hideAnswer } from "../review/deck.js";
import { feature } from "../prototype.js";
import { LIST_FILLS, CARD_FILLS, eggFirst, fillEgg } from "./firstegg.js"; // (its rules; the two files use each other only inside functions)
import { BADGES, CATALOG, FEATS, SHOP_MOVES, TYPES, VARIANTS, WEEKLY_RULES, canWear, eggCanWear, featVariant, grewWings, itemById, prizeOf } from "./data.js";
import { LEADERS } from "./gyms.js";
import { cleanName, isType } from "./remote.js";
import { cleanLoot } from "./loot.js";
import { perfect, prepareEgg } from "./talents.js";
import { cleanGifts, settle } from "./merge.js";
import { inPicks, pickList } from "../review/folderpicks.js";

export const VERSION = 2;
export const GOALS = [5, 10, 20];           // minutes of study a day; the owner chooses
export const DAILY_COMPLETE_XP = 120;
// Word lookups build a combo through a study session, however long each one takes to read: the owner
// found a 30-second timer pushed for mindless clicking. A session ends when the app has been away
// (closed or in the background) for SESSION_GAP_MS, or at midnight.
export const SESSION_GAP_MS = 10 * 60 * 1000;
export const COMBO_STEPS = [1, 1.2, 1.5, 2];
export const REVIEW_SHARE = 0.25;           // a card in the vocab reviewer pays this share of a word lookup's roll (see earn)
export const HEAR_SHARE = 0.25;             // so does tapping a grammar lesson's example to hear it ("hear")
export const HEAR_DAY = [30, 90];           // ...in full for the day's first 30 different ones, fading to nothing after 90
export const BASICS_XP = 5;                 // a word from a basics course put in the cards: a quarter of saving a word (20)
export const BASICS_DAY_CAP = 50;           // ...for at most this many words a day (a unit's worth)
export const REVIEW_CLEAR_CARDS = 5;        // answering this many cards, with nothing left due, clears the day's cards
export const BOTH_XP = 30;                  // a day with a finished battle AND the flashcards cleared pays this once...
export const BOTH_COINS = 3;                // ...and these coins (see payBoth): a nudge to do both, not a second wage
export const ADULT_XP = 6000;               // creature XP for growth 1.0 (about two months of daily goals; fully grown at data.GROWN)
export const FULLY_GROWN_COINS = 25;        // paid once per creature when it becomes fully grown (with a new egg)
export const MAX_CREATURES = 12;
// XP of one kind that fills a habit (about ten daily goals, so one busy afternoon doesn't decide it).
// Curiosity takes 20 times as much: looking words up pays far more XP than anything else, and at the
// same scale it filled in a sitting (the owner's call).
export const HABIT_XP = { listener: 1500, reader: 1500, collector: 1500, curious: 30000 };
// Time spent on these earns nothing: no XP, no minutes toward the daily goal (so no goal reward, goal
// streak or league day), no habit. YouTube's API policies (III.F.3) don't allow rewarding people for
// watching, so a YouTube video (YouTube Music too: anything in YouTube's player) pays only for what is
// studied while it plays: looking words up and saving them, as everywhere else. Podcasts, Netflix,
// reels and your own files keep their listening time (the owner's decision, 2026-11-06).
export const UNPAID_TIME = new Set(["youtube"]);

const TIERS = [
  { id: "common", chance: 0.7, xp: [5, 15] },
  { id: "lucky", chance: 0.2, xp: [30, 50] },
  { id: "jackpot", chance: 0.08, xp: [100, 200] },
  { id: "surprise", chance: 0.02, xp: [0, 0] }, // no XP: an item instead
];
// (Hint cards were a surprise too; now they are only found on a live battle's arena, and every battle starts with
// none. A save's items.hint stays so old saves load, unused.)
const SURPRISES = ["freeze"];

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** Days since 1970 in local time: a plain number, easy to compare and add to. */
export const dayNumber = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000);
/** Weeks since 1970, changing on Mondays. */
export const weekNumber = (d = new Date()) => Math.floor((dayNumber(d) + 3) / 7);

// ---------- saved state ----------
// (heard: grammar examples listened to today, as short keys (hearKey); basics: course words put in the cards today, "ar:12")
const freshDay = (key = "") => ({ key, seconds: 0, done: false, taps: 0, saves: 0, xp: 0, words: [], reviews: 0, battles: 0, cards: 0, cardsCleared: false, both: false, grammar: [], heard: [], basics: [], talks: [] });

/** `state.creature` is always the creature out in the habitat (one of `state.roster`). */
function attach(state) {
  Object.defineProperty(state, "creature", {
    get() { return this.roster[this.active] || this.roster[0]; },
    enumerable: false, configurable: true,
  });
  return state;
}

export function newState(seed = (Math.random() * 2 ** 32) >>> 0) {
  return attach({
    v: VERSION, xp: 0, coins: 0, goal: 10,
    callsReset: 1, // (a new game has no spot checks to forget: normalize's one-time reset is done)
    roster: [newGenome(seed)], active: 0,
    items: { freeze: 1, hint: 0 },
    streak: 0, best_streak: 0, last_complete: "",
    day: freshDay(),
    owned: [],   // ids of items bought
    attacks: [], // ids of battle moves bought in the shop: any of the owner's creatures may use them
    battleMode: "last100", // which words battles ask: "last100" (the 100 newest), "unlimited" (all; see battle.knownScale),
                           // "due" (those the flashcards have due for review) or "folder" (the picked folders' words)
    battleFolder: "",      // the first folder picked (a uid, or "none": the words in no folder; what older versions read)
    battleFolders: [],     // every folder picked (battlePicks): their words together make the battle's
    known: 0,    // how many words the owner knew when battles last counted them (shared with friends for Unlimited battles)
    decor: [],   // decorations standing in the habitat: {id, x}
    scene: "meadow", // which habitat the creature lives in (data.HABITAT.themes)
    tags: [],    // earned by how and when the owner studies and fights
    review: {},  // vocab word -> [box, day it is next due, times right, times wrong]
    stats: { lookups: 0, goals: 0, reviews: 0, right: 0, battles: 0, wins: 0, friend_battles: 0, raids: 0, words: 0, cards: 0, grammar: 0, heard: 0, basics: 0,
      listenSecs: 0, newCards: 0, pages: 0, // (these three: what the Muffles' quests count, quests.js)
      courseCards: 0 }, // (words added from a Basics course that have counted toward the Glyph colouring: countCourseCards)
    week: { n: 0, right: 0, total: 0, paid: false },
    league: 0,                    // 0 bronze .. 3 diamond: moved by how many days a week the goal is reached
    goalWeek: { n: 0, days: 0 },  // this week's goal days
    raid: 0,                      // the week whose raid reward has been claimed
    rating: 1000, // battle skill, nothing to do with how much has been studied
    rivals: {},   // friend id -> {name, wins, losses}
    gyms: { beaten: 0, wins: {} }, // gym leaders beaten in order (gyms.js LEADERS), and wins against each
    showcase: null, // seed of the favourite creature friends see next to my name (null = the one in the habitat)
    curious20: true, // curiosity is counted on its 20-times-longer scale (see normalize for saves from before)
    reading: {},  // books being read, for the Storybook colouring: book id -> {r: parts read, by: who was out, done} (readPage)
    finished: { netflix: [], podcast: [] }, // episodes already counted as watched or heard to the end (finishedEpisode)
    badges: [],
    clock: {},   // device -> how many times it has saved this game (merge.js: which of two copies is newer)
    tally: {},   // xp/coins/gems -> device -> [earned, spent] (merge.js: two copies played apart add up)
    gifts: {},   // gifts from Tamkeen's creator this game has had: gift id -> the glow it added (gifts.js)
    glyphReached: 0, // the Wellspring Glyph's chapters reached (glyph.js CHAPTERS, 0-6): kept, so their rewards stay
    glyphSeen: [],   // the chapters whose celebration has played (ids), so each plays once on any device
    trophySeen: [],  // the badges seen in the badge case (ids): a trophy earned since twinkles on the cottage's shelf (trophyshelf.js)
    scenes: [],      // one-time scenes had (ids, intro.js: "knock", the Muffle at the door), so each plays once on any device
    updated_at: 0,
  });
}

// The moves the old adult forms brought (echo, sage, keeper), given to owners whose creatures had them.
const OLD_FORM_MOVES = { echo: "resonance", sage: "insight", keeper: "hoard" };

/** What a battle ticket cost, in gems: what each one held is worth now that they're gone (normalize). */
export const TICKET_GEMS = 2;

/** Make a saved state safe to use (older saves, hand-edited values). */
export function normalize(state) {
  const fresh = newState(1);
  let s = state && typeof state === "object" ? state : null;
  if (s && !Array.isArray(s.roster)) {
    // Saves from before there could be several creatures kept the one creature here.
    const only = Object.prototype.hasOwnProperty.call(s, "creature") ? s.creature : null;
    if (only && Number.isFinite(only.seed)) { s.roster = [only]; s.active = 0; } else s = null;
  }
  if (s) s.roster = s.roster.filter((g) => g && Number.isFinite(g.seed));
  if (!s || !s.roster.length) return fresh;
  if (Object.prototype.hasOwnProperty.call(s, "creature")) delete s.creature;
  attach(s);
  const oldCuriosity = s.curious20 !== true; // saved when curiosity filled 20 times faster
  // Once per game (the owner, 2026-11-28: "just fix it"): the memory calls record (spot checks, game/spotcheck.js) is
  // cleared, because up to v0.79.2 a spot check could be wider than a phone's screen and its right answer cut off, which
  // forced misses. Luck counts again after the next 5 checks, as for a new player. The flag is in the saved game, so it
  // happens on whichever device loads the game first and never again (merge.js keeps old misses from coming back).
  if (s.callsReset !== 1) { s.calls = ""; s.callsReset = 1; }
  // (older saves: every badge they have counts as seen in the badge case, so nothing on the trophy shelf twinkles for them)
  if (!Array.isArray(s.trophySeen)) s.trophySeen = Array.isArray(s.badges) ? [...s.badges] : [];
  for (const [k, v] of Object.entries(fresh)) if (s[k] === undefined) s[k] = v;
  s.items = { ...fresh.items, ...(s.items || {}) };
  s.day = { ...fresh.day, ...(s.day || {}) };
  s.stats = { ...fresh.stats, ...(s.stats || {}) };
  s.week = { ...fresh.week, ...(s.week || {}) };
  s.goalWeek = { ...fresh.goalWeek, ...(s.goalWeek || {}) };
  const blank = fresh.roster[0];
  for (const g of s.roster) {
    g.traits = { ...blank.traits, ...(g.traits || {}) };
    g.equipped = g.equipped || {};
    // Adult forms are gone: a creature that had one is a fully grown juvenile now, and the move
    // each of its forms brought becomes its owner's to use with any creature.
    const forms = [...new Set([g.branch, ...(Array.isArray(g.branches) ? g.branches : [])].filter((b) => typeof b === "string"))];
    if (forms.length) {
      g.grown = true;
      if (!Array.isArray(s.attacks)) s.attacks = [];
      for (const b of forms) {
        const move = OLD_FORM_MOVES[b];
        if (move && !s.attacks.includes(move)) s.attacks.push(move);
      }
    }
    delete g.branch;
    delete g.branches;
    if (g.show === "adult") g.show = null;
    g.grown = g.grown === true;
    g.moves = Array.isArray(g.moves) ? g.moves : [];
    if (!Number.isFinite(g.growth)) g.growth = 0;
    g.feats = cleanFeats(g.feats); // (saves from before the feats have none: every count starts at 0)
    if (oldCuriosity) g.traits.curious = (Number(g.traits.curious) || 0) / 20; // the same lookups, on the new scale
  }
  for (const k of ["owned", "attacks", "decor", "tags", "badges"]) if (!Array.isArray(s[k])) s[k] = [];
  for (const k of ["review", "rivals"]) if (!s[k] || typeof s[k] !== "object") s[k] = {};
  const gyms = s.gyms && typeof s.gyms === "object" ? s.gyms : {};
  s.gyms = { beaten: Math.max(0, Math.min(LEADERS.length, Math.floor(Number(gyms.beaten) || 0))),
             wins: gyms.wins && typeof gyms.wins === "object" && !Array.isArray(gyms.wins) ? gyms.wins : {} };
  if (!(s.active >= 0 && s.active < s.roster.length)) s.active = 0;
  if (!GOALS.includes(s.goal)) s.goal = 10;
  if (!["last100", "unlimited", "due", "folder"].includes(s.battleMode)) s.battleMode = "last100";
  if ("aim" in s && !(s.aim && typeof s.aim === "object" && AIM_STYLES.includes(s.aim.style))) delete s.aim; // (aimStyle)
  // Wings put on a creature with wings of its own (before it was refused) go back in the bag. (A shirt on a creature
  // whose new look has no place for one, or a cape on one whose new look has grown wings (the Firefly), stays saved as
  // it is: it just doesn't show.)
  for (const g of s.roster) {
    const on = g && g.equipped;
    if (!on || typeof on !== "object") continue;
    for (const [slot, id] of Object.entries(on)) {
      const why = wearProblem(g, itemById(id));
      if (why && why !== "shirt" && !(why === "wings" && grewWings(beastOf(g).id))) delete on[slot];
    }
  }
  if (typeof s.battleFolder !== "string" || s.battleFolder.length > 64) s.battleFolder = "";
  s.battleFolders = pickList(Array.isArray(s.battleFolders) ? s.battleFolders : []); // (strings of up to 64, each once)
  // Battle tickets are gone (the owner's choice, 2026-11-09): each one still held comes back as the gems it cost.
  const tickets = Math.max(0, Math.floor(Number(s.items.ticket)) || 0);
  if (tickets) s.gems = (Number.isFinite(s.gems) ? s.gems : 0) + TICKET_GEMS * tickets;
  delete s.items.ticket;
  s.known = Number.isFinite(s.known) && s.known > 0 ? Math.round(s.known) : 0;
  s.reading = cleanReading(s.reading);
  s.glyphReached = Math.max(0, Math.min(6, Math.floor(Number(s.glyphReached) || 0)));
  s.glyphSeen = Array.isArray(s.glyphSeen) ? [...new Set(s.glyphSeen.filter((x) => typeof x === "string" && x.length <= 16))].slice(0, 12) : [];
  s.trophySeen = [...new Set(s.trophySeen.filter((x) => typeof x === "string" && x.length <= 32))].slice(0, 200); // (the badges seen in the case: trophyshelf.js)
  s.scenes = Array.isArray(s.scenes) ? [...new Set(s.scenes.filter((x) => typeof x === "string" && x.length <= 24))].slice(0, 40) : [];
  s.loot = cleanLoot(s.loot); // the review rolls: streak, pity, finds (loot.js); older saves have none
  if (s.flame !== undefined) s.flame = cleanFlame(s.flame); // (the flashcard streak as the game keeps it: prototype "one_streak")
  const done = s.finished && typeof s.finished === "object" ? s.finished : {};
  s.finished = Object.fromEntries(["netflix", "podcast"].map((k) =>
    [k, (Array.isArray(done[k]) ? done[k] : []).filter((id) => typeof id === "string" && id.length <= 80).slice(-FINISHED_KEPT)]));
  // Which of two copies is newer, and who earned what (merge.js): XP, coins and gems from before the tally, or
  // changed by a version that doesn't keep it, become its unclaimed share.
  const clock = s.clock && typeof s.clock === "object" && !Array.isArray(s.clock) ? s.clock : {};
  s.clock = Object.fromEntries(Object.entries(clock).filter(([k, n]) => k.length <= 40 && Number.isInteger(n) && n >= 0).slice(0, 500));
  if (!Number.isFinite(s.gems)) s.gems = 0;
  s.gifts = cleanGifts(s.gifts);
  settle(s);
  s.v = VERSION;
  return s;
}

export const LEVEL_COST = 10; // every level costs this many times its base price (the owner raised it from 1)

/** Player level from total XP: each level costs a little more than the last. */
export function levelOf(xp) {
  let level = 1;
  let need = 100;
  let left = Math.max(0, xp);
  while (left >= need * LEVEL_COST) { left -= need * LEVEL_COST; level++; need = Math.round(need * 1.12 + 20); }
  return { level, into: left, need: need * LEVEL_COST };
}

/** Start a new day if the date has changed. A missed day spends a streak freeze if there is
 * one; otherwise the streak quietly starts again (nothing else is lost). With one streak (prototype "one_streak")
 * the freezes guard the flashcard streak instead (flameFreeze), and the old goal streak is left as it is. */
export function rollDay(state, now = new Date()) {
  const key = dayKey(now);
  if (state.day.key === key) return state;
  if (state.last_complete && state.streak && !feature("one_streak")) {
    const last = new Date(`${state.last_complete}T12:00:00`);
    const missed = Math.round((new Date(`${key}T12:00:00`) - last) / 86400000) - 1;
    if (missed > 0) {
      if (state.items.freeze >= missed) {
        state.items.freeze -= missed;
        // Count the frozen days as kept, so the streak carries on from today.
        const kept = new Date(`${key}T12:00:00`);
        kept.setDate(kept.getDate() - 1);
        state.last_complete = dayKey(kept);
      } else {
        state.streak = 0;
      }
    }
  }
  state.day = freshDay(key);
  rollLeague(state, now);
  return state;
}

/** How much of a reward still counts after `n` earlier ones today: full, then fading fast. */
export function fade(n, full, floor) {
  if (n < full) return 1;
  if (n < full * 2) return 0.4;
  return n < floor ? 0.1 : 0;
}

/** Roll one variable reward. `rand` is a function returning 0..1. */
export function rollReward(rand) {
  let roll = rand();
  let tier = TIERS[0];
  for (const t of TIERS) { if (roll < t.chance) { tier = t; break; } roll -= t.chance; }
  const xp = Math.round(tier.xp[0] + rand() * (tier.xp[1] - tier.xp[0]));
  return { tier: tier.id, xp, item: tier.id === "surprise" ? SURPRISES[Math.floor(rand() * SURPRISES.length)] : null };
}

/** Double XP while an XP boost is running (see idle.useBoost). */
const boost = (state, now) => (state.boostUntil && now.getTime() / 1000 < state.boostUntil ? 2 : 1);

/** Everything a word lookup's rolled XP is multiplied by when it is the `comboCount`-th in a chain:
 * the combo step, a running XP boost, and how much the day's lookups have faded. The screen shows
 * this number, so it must be the whole multiplier, not just the combo's share of it. */
export function wordMultiplier(state, comboCount, now = new Date()) {
  const step = COMBO_STEPS[Math.max(0, Math.min(comboCount, COMBO_STEPS.length - 1))];
  return step * fade(state.day.taps, 40, 120) * boost(state, now);
}

/** The same for tapping a grammar example to hear it: the same combo chain, faded by the day's own
 * count of examples heard (so listening and looking words up never eat into each other). */
export function hearMultiplier(state, comboCount, now = new Date()) {
  const step = COMBO_STEPS[Math.max(0, Math.min(comboCount, COMBO_STEPS.length - 1))];
  const heard = Array.isArray(state.day.heard) ? state.day.heard.length : 0;
  return step * fade(heard, HEAR_DAY[0], HEAR_DAY[1]) * boost(state, now);
}

/** A short, steady key for a piece of text (a grammar example can be a whole sentence): kept in the
 * day's list instead of the text itself, so the saved game stays small. */
export function hearKey(text) {
  const s = String(text ?? "").normalize("NFC").replace(/\s+/g, " ").trim();
  if (!s) return "";
  let h = 0x811c9dc5; // FNV-1a, 32 bits
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return `${h.toString(36)}${s.length.toString(36)}`;
}

/** Carry the study session's combo on to one more lookup (or example heard): the same session and the
 * same day continue the chain, whatever the time between; anything else starts it again. */
function chain(ctx, now) {
  const combo = ctx.combo || { count: 0, at: 0, session: 0 };
  const session = ctx.session ?? 0;
  const sameDay = combo.at && new Date(combo.at).toDateString() === now.toDateString();
  combo.count = sameDay && combo.session === session ? combo.count + 1 : 0;
  combo.at = now.getTime();
  combo.session = session;
  return combo.count;
}

function grant(state, tag) {
  if (state.tags.includes(tag)) return false;
  state.tags.push(tag);
  return true;
}

/** Give XP to the player and the creature in the habitat. Returns the stage it reached, if it
 * changed: "hatchling", "juvenile", or "grown" (fully grown: it pays FULLY_GROWN_COINS and leaves
 * a new egg, once). `egg`: what it gives a player's first egg instead (prototype first_egg: firstegg.js), when that
 * isn't the XP itself. */
function grow(state, xp, trait, egg = null) {
  const c = state.creature;
  state.xp += xp;
  state.day.xp += xp;
  const before = formOf(c).id;
  const stew = state.farm && state.farm.buffs && state.farm.buffs.stew === dayKey() ? 1.5 : 1; // (a Growing stew today: the farm's Cookbook)
  if (feature("first_egg") && eggFirst(state)) fillEgg(c, egg === null ? xp * stew : egg);
  else c.growth = Math.min(1, c.growth + (xp * stew) / ADULT_XP);
  // An egg in the incubator grows at half speed alongside, until it hatches.
  if (state.incubating != null) {
    const egg = state.roster.find((g) => g.seed === state.incubating && g !== c);
    if (!egg || stageOf(egg.growth).id !== "egg") state.incubating = null;
    else {
      egg.growth = Math.min(1, egg.growth + xp / ADULT_XP / 2);
      // Hatched: it waits in the habitat as a cracked egg until tapped (homecard.collectables).
      if (stageOf(egg.growth).id !== "egg") { state.incubating = null; egg.hatchedAway = true; }
    }
  }
  if (trait) {
    // Traits drift toward what the owner actually does; the others fade a little.
    const step = xp / (HABIT_XP[trait] || HABIT_XP.listener);
    for (const t of Object.keys(c.traits)) if (t !== trait) c.traits[t] = Math.max(0, c.traits[t] * (1 - step * 0.25));
    c.traits[trait] = Math.min(1, (c.traits[trait] || 0) + step);
  }
  if (isGrown(c) && !c.grown) {
    c.grown = true;
    state.coins += FULLY_GROWN_COINS;
    layEgg(state);
    checkBadges(state);
    return "grown";
  }
  const after = formOf(c).id;
  return before === after ? null : after;
}

/** The day's goal has been reached (by study minutes, or by clearing what was due in Anki): the
 * big payout, the same whatever the goal's size, and the streak and league day that go with it. */
function reachGoal(state, now, out) {
  payDay(state, now, out);
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  state.streak = state.last_complete === dayKey(yesterday) ? state.streak + 1 : 1;
  state.best_streak = Math.max(state.best_streak, state.streak);
  state.last_complete = dayKey(now);
  if (state.streak % 7 === 0) state.items.freeze = Math.min(3, state.items.freeze + 1); // a rest day earned
  if (state.streak >= 7) grant(state, "streak_7");
}

/** The day's big payout, once a day: XP, coins, a day toward the goals count (the garden's automation, the
 * badges, the quests) and the league's week. Paid by reachGoal, or with one streak by flameDay. */
function payDay(state, now, out) {
  state.day.done = true;
  out.goalDone = true;
  out.tier = "jackpot";
  out.xp += DAILY_COMPLETE_XP;
  state.coins += 10;
  state.stats.goals++;
  rollLeague(state, now);
  state.goalWeek.days = Math.min(7, state.goalWeek.days + 1);
  out.stage = grow(state, DAILY_COMPLETE_XP, null) || out.stage;
}

// ---------- one streak (prototype "one_streak"; the owner, 2026-11-29) ----------
// The game's own goal streak and its daily minutes goal are gone: the one streak is the flashcard streak
// (review/streak.js, worked out from the answer log), shown in the game's bar. The game keeps a little about it in
// `state.flame` (synced with the game): the days it last saw, the best, and the days streak freezes covered. The
// day's big payout is finishing the day's flashcards, and the freezes, the 7-day prizes, the badges and the garden's
// streak plot follow this streak. The old `streak`, `best_streak`, `last_complete` and `goal` stay in saves, unused.

const FROZEN_KEPT = 120; // days a freeze covered, kept (more than any gap freezes could still matter for)

/** A save's flame, cleaned: {days, best, frozen: [day numbers]}. */
export function cleanFlame(f) {
  const o = f && typeof f === "object" && !Array.isArray(f) ? f : {};
  const n = (x) => (Number.isFinite(Number(x)) && Number(x) > 0 ? Math.min(36500, Math.floor(Number(x))) : 0);
  const frozen = Array.isArray(o.frozen) ? [...new Set(o.frozen.filter((d) => Number.isInteger(d) && d > 0 && d < 1e6))].sort((a, b) => a - b) : [];
  return { days: n(o.days), best: Math.max(n(o.best), n(o.days)), frozen: frozen.slice(-FROZEN_KEPT) };
}

/** The game's flame, made when first needed. */
export function flameOf(state) {
  if (!state.flame || typeof state.flame !== "object") state.flame = cleanFlame(null);
  return state.flame;
}

/** The best streak the badges, the prizes and the garden's streak plot go by: the flashcard streak's with one
 * streak, else the goal streak's. */
export const bestStreak = (state) => (feature("one_streak") ? flameOf(state).best : Number(state.best_streak) || 0);

/** Streak freezes cover the missed days `gap` (review/streak.js freezeGap): one each. Returns how many were spent. */
export function flameFreeze(state, gap) {
  const days = (Array.isArray(gap) ? gap : []).filter((d) => Number.isInteger(d) && d > 0);
  const f = flameOf(state);
  const fresh = days.filter((d) => !f.frozen.includes(d));
  if (!fresh.length || (state.items.freeze || 0) < fresh.length) return 0;
  state.items.freeze -= fresh.length;
  f.frozen = cleanFlame({ ...f, frozen: [...f.frozen, ...fresh] }).frozen;
  return fresh.length;
}

/**
 * The flashcard streak as just worked out (review/flame.js): `days` in a row, `met` when today's flashcards are done.
 * The game keeps the days and the best; the first time today is done it pays the day (payDay), and on every 7th
 * day in a row a streak freeze (3 at most) and the 7-day prizes. Returns a result like earn()'s when it paid, else
 * null (the flame may still have changed: the caller saves).
 */
export function flameDay(state, { days = 0, met = false } = {}, now = new Date()) {
  rollDay(state, now);
  const f = flameOf(state);
  f.days = Math.max(0, Math.floor(Number(days) || 0));
  f.best = Math.max(f.best, f.days);
  if (!met || state.day.done) return null;
  const levelBefore = levelOf(state.xp).level;
  const out = { type: "flame", xp: 0, tier: "common", item: null, combo: 1, stage: null, levelUp: false, goalDone: false, badges: [] };
  payDay(state, now, out);
  if (f.days > 0 && f.days % 7 === 0) state.items.freeze = Math.min(3, (state.items.freeze || 0) + 1); // a rest day earned
  if (f.days >= 7) grant(state, "streak_7");
  out.levelUp = levelOf(state.xp).level > levelBefore;
  if (out.levelUp) state.coins += 5;
  out.badges = checkBadges(state);
  state.updated_at = now.getTime() / 1000;
  return out;
}

/**
 * Daily totals reported by the Anki companion: [{day, reviews, again, matured, due_left}].
 * Anki grades are the learner's own word, so volume barely pays. What pays:
 *   - clearing what was due today, whatever the count (20 cards or 300): that is the day's goal;
 *   - cards becoming mature, which takes weeks of honest answers.
 * Totals for a day only count once however often they are reported. Returns a result like
 * earn()'s, or null when there is nothing new.
 */
export function earnAnki(state, days, now = new Date()) {
  rollDay(state, now);
  state.anki = state.anki && typeof state.anki === "object" ? state.anki : {};
  const levelBefore = levelOf(state.xp).level;
  const out = { type: "anki", xp: 0, tier: "common", item: null, combo: 1, stage: null, levelUp: false, goalDone: false, badges: [], reviews: 0, matured: 0 };
  const today = dayKey(now);
  for (const d of Array.isArray(days) ? days : []) {
    if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(String(d.day))) continue;
    const seen = state.anki[d.day] || { reviews: 0, matured: 0, cleared: false };
    const total = Math.max(0, Math.floor(Number(d.reviews) || 0));
    const mature = Math.max(0, Math.floor(Number(d.matured) || 0));
    let xp = 0;
    for (let i = seen.reviews; i < Math.min(total, 200); i++) xp += fade(i, 60, 200); // a trickle that soon dries up
    xp = Math.round(xp);
    const newlyMature = Math.max(0, Math.min(mature, 10) - Math.min(seen.matured, 10)); // at most ten a day
    xp += newlyMature * 15;
    state.coins += newlyMature;
    if (xp) out.stage = grow(state, xp, "collector") || out.stage;
    out.xp += xp;
    out.reviews += Math.max(0, total - seen.reviews);
    out.matured += newlyMature;
    const cleared = d.due_left === 0 && total > 0;
    if (cleared && !seen.cleared && d.day === today && !state.day.done && !feature("one_streak")) reachGoal(state, now, out);
    state.anki[d.day] = { reviews: Math.max(seen.reviews, total), matured: Math.max(seen.matured, mature), cleared: seen.cleared || cleared };
  }
  for (const key of Object.keys(state.anki).sort().slice(0, -14)) delete state.anki[key];
  if (!out.xp && !out.goalDone) return null;
  out.levelUp = levelOf(state.xp).level > levelBefore;
  if (out.levelUp) state.coins += 5;
  out.badges = checkBadges(state);
  state.updated_at = now.getTime() / 1000;
  return out;
}

/** Battles and flashcards are paid apart (battles in coins, flashcards in glow: see idle.cardsGlow)
 * and never share a counter. The one thing that joins them: a day with both a finished battle and
 * the flashcards cleared pays a small extra, once, whichever half comes second.
 * Returns {xp, coins, stage} or null. */
function payBoth(state) {
  const day = state.day;
  if (day.both || !day.cardsCleared || !(day.battles > 0)) return null;
  day.both = true;
  state.coins += BOTH_COINS;
  return { xp: BOTH_XP, coins: BOTH_COINS, stage: grow(state, BOTH_XP, null) };
}

/**
 * Something happened while studying. Returns what it earned (or null for nothing):
 *   {type, xp, tier, item, combo, stage, levelUp, goalDone, badges}  (+ base, mult for a word)
 * Events: {type: "word", key}            a word was looked up (key identifies the word)
 *         {type: "save"}                 a word was saved to vocab
 *         {type: "study", seconds, mode, source, cards} time spent listening ("listen") or reading ("read"; `cards`: on flashcards);
 *                                        `source` "youtube" earns nothing (UNPAID_TIME)
 *         {type: "review", cleared, fresh} a card was answered in the vocab reviewer (`cleared`: none is left due; `fresh`: its first answer ever)
 *         {type: "grammar", key, right, of, first}  a grammar lesson's practice was finished (`first`: never
 *                                        done before), or a mixed review (key "review:<day>")
 *         {type: "hear", key}            a grammar example was tapped to hear it (key: its language and text)
 *         {type: "basics", keys}         words of a basics course were put in the cards (keys: "ar:12", …)
 *         {type: "conversation", key, replies} a conversation was finished in Content → Conversation (key: that
 *                                        conversation, once; replies: how many messages the learner sent)
 * `ctx` carries {rand, now (Date), session (this study session's number), combo: {count, at, session}}
 * so the outcome is reproducible in tests.
 */
export function earn(state, event, ctx = {}) {
  const rand = ctx.rand || Math.random;
  const now = ctx.now || new Date();
  rollDay(state, now);
  const day = state.day;
  const levelBefore = levelOf(state.xp).level;
  const out = { type: event.type, xp: 0, tier: "common", item: null, combo: 1, stage: null, levelUp: false, goalDone: false, badges: [] };

  if (event.type === "word") {
    const key = String(event.key || "");
    if (!key || day.words.includes(key)) return null; // each word pays once a day
    day.words.push(key);
    state.stats.lookups++;
    const reward = rollReward(rand);
    // The same session and the same day: the chain goes on, whatever the time between lookups.
    const count = chain(ctx, now);
    out.combo = COMBO_STEPS[Math.min(count, COMBO_STEPS.length - 1)];
    out.tier = reward.tier;
    out.item = reward.item;
    out.base = reward.xp;                                // what was rolled, before any multiplier
    out.mult = wordMultiplier(state, count, now);        // base x mult = xp (rounded): what the popup shows
    out.xp = Math.round(out.base * out.mult);
    day.taps++;
    if (out.item) state.items[out.item] = (state.items[out.item] || 0) + 1;
    if (!out.xp && !out.item) return null;
    out.stage = grow(state, out.xp, "curious");
  } else if (event.type === "save") {
    out.colouring = featUp(state, "words", 1); // (every word counts toward the Glyph colouring, however many today)
    out.xp = Math.round(20 * fade(day.saves, 15, 45) * boost(state, now));
    day.saves++;
    if (!out.xp) return onlyColouring(state, out, now);
    state.coins += 1;
    out.stage = grow(state, out.xp, "collector");
  } else if (event.type === "study") {
    if (UNPAID_TIME.has(event.source)) return null; // watching YouTube earns nothing (see UNPAID_TIME)
    const seconds = Math.max(0, Math.min(60, Number(event.seconds) || 0));
    if (!seconds) return null;
    // Listening time counts toward the Synthwave colouring, all of it (past the day's goal too): the same time that
    // counts toward the goal, so never YouTube's (UNPAID_TIME, above).
    if (event.mode === "listen") out.colouring = featUp(state, "listen", seconds);
    const before = day.seconds;
    day.seconds += seconds;
    if (event.mode === "listen" || event.mode === "read") day[event.mode] = (Number(day[event.mode]) || 0) + seconds; // (the farm's Echo Shell and Page Lantern)
    if (event.mode === "listen") state.stats.listenSecs = (Number(state.stats.listenSecs) || 0) + seconds; // (the Muffles' listening quests)
    if (now.getHours() >= 22) grant(state, "night_owl");
    if (now.getHours() < 7 && now.getHours() >= 4) grant(state, "early_bird");
    // A trickle while studying, which dries up well past the goal (with one streak, past 10 minutes: no goal to set).
    const goal = (feature("one_streak") ? 10 : state.goal) * 60;
    const rate = before < goal ? 0.25 : before < goal * 3 ? 0.08 : 0;
    out.xp = Math.round(seconds * rate);
    // (the time spent on the cards themselves gives a first egg nothing more: each card fills its own share)
    out.stage = grow(state, out.xp, event.mode === "read" ? "reader" : "listener", event.cards ? 0 : null);
    if (!day.done && day.seconds >= goal && !feature("one_streak")) { // (one streak: finishing the flashcards pays the day, flameDay)
      reachGoal(state, now, out);
    }
    if (!out.xp) return onlyColouring(state, out, now);
  } else if (event.type === "review") {
    // The learner marks their own cards, so "remembered" and "not remembered" pay the same: there
    // is nothing to gain by fibbing. A card pays a quarter of what looking a word up would have
    // rolled (the owner's rule), with no combo (that would reward rushing) and no surprise items.
    // It fades through the day on its own count, apart from the battles' answers (day.reviews,
    // stats.reviews), so neither eats into the other.
    const roll = rollReward(rand);
    out.tier = roll.tier === "surprise" ? "common" : roll.tier;
    out.base = Math.max(1, Math.round(roll.xp * REVIEW_SHARE));
    out.xp = Math.round(out.base * fade(day.cards, 50, 150) * boost(state, now));
    day.cards++;
    state.stats.cards++;
    if (event.fresh) state.stats.newCards = (Number(state.stats.newCards) || 0) + 1; // (a new word's first answer: the Muffles' quests)
    out.colouring = featUp(state, "cards", 1); // toward the Holofoil colouring
    // Nothing left due after a real sitting: the day's cards are cleared (what that is worth is
    // decided where the garden and the battles are paid, not here).
    const clearedNow = Boolean(event.cleared) && !day.cardsCleared && day.cards >= REVIEW_CLEAR_CARDS;
    if (clearedNow) day.cardsCleared = true;
    out.cleared = clearedNow;
    const first = feature("first_egg") && eggFirst(state); // (each card fills the same share of a first egg, whatever it rolled)
    if (!out.xp && !clearedNow && !first) return onlyColouring(state, out, now);
    if (out.xp || first) out.stage = grow(state, out.xp, "collector", CARD_FILLS);
    const both = clearedNow ? payBoth(state) : null; // the cards were the second half of the day's pair
    if (both) { out.both = both; out.xp += both.xp; out.stage = out.stage || both.stage; }
  } else if (event.type === "grammar") {
    // A grammar lesson finished: each lesson (and the day's mixed review) pays once a day, more the
    // first time and for more right answers, fading after many in one day (a lesson is work, not a tap).
    const key = String(event.key || "");
    if (!Array.isArray(day.grammar)) day.grammar = [];
    if (!key || day.grammar.includes(key)) return null;
    const of = Math.max(1, Math.trunc(Number(event.of) || 1));
    const right = Math.max(0, Math.min(of, Math.trunc(Number(event.right) || 0)));
    const base = event.first ? 40 + Math.round((40 * right) / of) : 15 + Math.round((15 * right) / of);
    out.xp = Math.round(base * fade(day.grammar.length, 6, 20) * boost(state, now));
    day.grammar.push(key);
    state.stats.grammar = (state.stats.grammar || 0) + 1;
    if (!out.xp) return null;
    out.stage = grow(state, out.xp, "reader");
  } else if (event.type === "hear") {
    // A grammar lesson's example (a word, a sentence, a line of a conversation) tapped to hear it. Like
    // a card in the reviewer it pays a quarter of a lookup's roll, without surprise items; like a lookup
    // it carries the session's combo on and pays once a day for each example, so tapping the same one
    // again and again earns nothing. Its own count fades it through the day.
    if (!Array.isArray(day.heard)) day.heard = [];
    const key = hearKey(event.key);
    if (!key || day.heard.includes(key)) return null;
    if (!fade(day.heard.length, HEAR_DAY[0], HEAR_DAY[1])) return null; // the day's listening has paid all it can
    const roll = rollReward(rand);
    const count = chain(ctx, now);
    out.combo = COMBO_STEPS[Math.min(count, COMBO_STEPS.length - 1)];
    out.tier = roll.tier === "surprise" ? "common" : roll.tier;
    out.base = Math.max(1, Math.round(roll.xp * HEAR_SHARE));
    out.mult = hearMultiplier(state, count, now);
    out.xp = Math.max(1, Math.round(out.base * out.mult));
    day.heard.push(key);
    state.stats.heard = (state.stats.heard || 0) + 1;
    out.stage = grow(state, out.xp, "listener");
  } else if (event.type === "basics") {
    // Words of a basics course put in the cards (one "Add", or "Add all"): BASICS_XP each, the same
    // whether added one by one or all at once, for at most BASICS_DAY_CAP words a day. A word pays once
    // a day (deleting a card and adding it again pays nothing); words already in the cards are never
    // sent (the course leaves them out). No combo and no coins: it is one tap from a ready-made list.
    if (!Array.isArray(day.basics)) day.basics = [];
    const keys = [...new Set([].concat(event.keys ?? event.key ?? []).map((k) => String(k ?? "").trim()).filter(Boolean))].slice(0, 5000);
    // (Toward the Glyph colouring each word counts once, past the day's cap too, but not here: countCourseCards counts
    // it with the cards in view, so a word ticked Known before it was added is never counted twice.)
    let paid = 0;
    for (const k of keys) {
      if (day.basics.length >= BASICS_DAY_CAP) break;
      if (day.basics.includes(k)) continue;
      day.basics.push(k);
      paid++;
    }
    if (!paid) return null;
    out.words = paid;
    out.tier = paid >= 10 ? "lucky" : "common"; // (a whole unit gets the bigger fountain)
    out.xp = Math.round(paid * BASICS_XP * boost(state, now));
    state.stats.basics = (state.stats.basics || 0) + paid;
    // (a list never hatches a first egg: it fills it as far as LIST_FILLS, the rest is flashcards)
    out.stage = grow(state, out.xp, "collector", Math.max(0, Math.min(out.xp, LIST_FILLS - state.creature.growth * ADULT_XP)));
  } else if (event.type === "conversation") {
    // A conversation finished in Content → Conversation (prototype conversations_v2; the owner, 2026-11-29: "a
    // little XP", earned by studying): each conversation pays once, only after three replies or more (real
    // speaking), a little more for more replies, fading after a few in a day. No combo and no coins.
    if (!Array.isArray(day.talks)) day.talks = [];
    const key = String(event.key || "");
    const replies = Math.max(0, Math.min(20, Math.trunc(Number(event.replies) || 0)));
    if (!key || replies < 3 || day.talks.includes(key)) return null;
    out.xp = Math.round((20 + 2 * replies) * fade(day.talks.length, 4, 12) * boost(state, now));
    day.talks.push(key);
    state.stats.talks = (Number(state.stats.talks) || 0) + 1;
    if (!out.xp) return null;
    out.stage = grow(state, out.xp, null);
  } else {
    return null;
  }
  out.levelUp = levelOf(state.xp).level > levelBefore;
  if (out.levelUp) state.coins += 5;
  out.badges = checkBadges(state);
  state.updated_at = now.getTime() / 1000;
  return out;
}

// ---------- special colourings and eggs ----------

/** Special forms and whether this owner has earned them: [{id, name, open, why, progress}]. `progress` is
 * [done, goal] for a colouring earned by a feat (in the feat's own units: hours for listening). */
export function variantOptions(state, genome) {
  const skins = feature("adv_collector_skins"), owed = skins ? skinsOwed(state) : 0;
  // (a Collector's skin with no art yet isn't listed: it would look like the creature's usual colours)
  return Object.entries(VARIANTS).filter(([, v]) => !v.collector || (skins && v.drawn)).map(([id, v]) => {
    let open;
    let progress = null;
    if (id === "twin") open = state.roster.some((g) => g !== genome && formOf(g).id !== "egg" && g.type !== genome.type);
    else if (v.feat) {
      const f = FEATS[v.feat];
      const per = f.per || 1;
      const n = featCount(genome, v.feat);
      open = n >= f.goal;
      progress = [Math.min(f.goal, n) / per, f.goal / per];
    } else open = [].concat(v.needs).some((t) => state.tags.includes(t));
    const choose = !!v.collector && !open && owed > 0; // (a skin won and not yet chosen: picking it takes it)
    return { id, name: v.name, open, why: open ? v.blurb : choose ? "Yours to choose: you beat the Word Collector" : v.how, progress, choose };
  });
}

// ---------- the Collector's skins (prototype adv_collector_skins; game/ADVENTURE-COLLECTOR-LOOK.md) ----------
// Won by beating the Word Collector in Adventure: as many may be held as the Item book counts wins (advbook.js
// `state.adventure.wins`, synced as the most of either device's), up to all five. Held as tags (`skin_<id>`), like
// Nocturne's and Champion's, so any creature may wear one (the owner, 2026-12-13, S1 A). The first is chosen in the
// colourings list; each later win gives one not yet held. A skin is listed, chosen and given only once its art is in
// (VARIANTS `drawn`). Wins go on being counted and skins held are kept, so what a win earned waits for the art.

/** The skins (VARIANTS ids with `collector`). */
export const COLLECTOR_SKINS = Object.keys(VARIANTS).filter((id) => VARIANTS[id].collector);
const skinTag = (id) => VARIANTS[id].needs;
/** The skins held. */
export const skinsHeld = (state) => COLLECTOR_SKINS.filter((id) => state.tags.includes(skinTag(id)));
/** The skins that can be had now: drawn, and not held. */
const skinsLeft = (state) => COLLECTOR_SKINS.filter((id) => VARIANTS[id].drawn && !state.tags.includes(skinTag(id)));
/** How many skins are won and can be had now (0 with the prototype off, or while no skin left is drawn). */
export function skinsOwed(state) {
  if (!feature("adv_collector_skins")) return 0;
  const wins = Math.max(0, Math.floor(Number(state.adventure && state.adventure.wins) || 0));
  const won = Math.max(0, Math.min(COLLECTOR_SKINS.length, wins) - skinsHeld(state).length);
  return Math.min(won, skinsLeft(state).length);
}
/** Take skin `id`, won and not yet held. True when taken. */
export function takeSkin(state, id) {
  if (!skinsLeft(state).includes(id) || skinsOwed(state) < 1) return false;
  return grant(state, skinTag(id));
}
/** After a win: the skins owed, given at random from those not held ([] when none, or when the first is still to be
 * chosen: nothing held yet). */
export function giveSkins(state, rand = Math.random) {
  const out = [];
  while (skinsOwed(state) > 0 && skinsHeld(state).length > 0) {
    const left = skinsLeft(state);
    const id = left[Math.min(left.length - 1, Math.floor(rand() * left.length))];
    grant(state, skinTag(id));
    out.push(id);
  }
  return out;
}

// ---------- colourings earned by feats (data.FEATS) ----------
// Each creature counts what was done while it was the main one, the one out in the habitat (`state.creature`), in
// its own genome (`feats`); the counts only ever grow, and only for the main creature. Reaching a feat's goal opens
// its colouring for that creature (variantOptions); it shows on the Juvenile look, like the others.

/** The feats a save may hold for a creature: known kinds, numbers of 0 or more (anything else dropped). */
export function cleanFeats(v) {
  const out = {};
  if (!v || typeof v !== "object" || Array.isArray(v)) return out;
  for (const kind of Object.keys(FEATS)) {
    const n = Object.prototype.hasOwnProperty.call(v, kind) ? Number(v[kind]) : 0;
    if (Number.isFinite(n) && n > 0) out[kind] = Math.min(n, 1e9);
  }
  return out;
}

/** Count `n` more of feat `kind` for the main creature. Returns the colouring it has just earned (a VARIANTS id), or
 * null. */
export function featUp(state, kind, n = 1) {
  const f = FEATS[kind];
  const g = state && state.creature;
  const add = Number(n);
  if (!f || !g || !Number.isFinite(add) || add <= 0) return null;
  const feats = g.feats && typeof g.feats === "object" && !Array.isArray(g.feats) ? g.feats : (g.feats = {});
  const before = featCount(g, kind);
  feats[kind] = Math.min(before + add, 1e9);
  if (!(before < f.goal && feats[kind] >= f.goal)) return null;
  const colouring = featVariant(kind);
  // Its prize: a thing to wear that the shop never sells (data.js `prize`), the first time any creature earns it.
  const prize = prizeOf(colouring);
  if (prize && Array.isArray(state.owned) && !state.owned.includes(prize.id)) state.owned.push(prize.id);
  return colouring;
}

// A card added from a Basics course's word list (Content → Words, the Frequency lists): its source is the course's title
// and the word's number, "Arabic words · word 12" (coursedata.js cardOf; " basics" before 2026-11-29). A DLI deck's has
// a chapter between ("DLI Arabic · Chapter 1 (Unit 1) · word 209"), so it never matches.
const COURSE_CARD = /^([^·]+) (?:words|basics) · word (\d{1,6})$/u;
/** A course's name without " words" (or the old " basics"): "Arabic words" -> "Arabic", the key its words count under. */
export const courseStem = (title) => String(title ?? "").trim().replace(/ (?:words|basics)$/u, "");
/** The stats key keeping how many of a course's words have counted toward the Glyph colouring. */
const STEM = "course:";

/**
 * The Frequency words a learner has, counted toward the Glyph colouring (feat "words"): each word of a Basics course
 * once, whether it was added as a card (`cards`: the vocab), ticked Known in Content → Words (`ticks`: {"Arabic":
 * [n, …]}, by courseStem; the owner, 2026-12-01: Known words count), or both. Kept per course in stats ("course:Arabic":
 * how many have counted, never less), so a word taken off and put back, a card deleted and added again or a tick
 * undone and made again never counts twice; a course whose ticks aren't in view counts its cards alone, which never
 * reach past what it has counted. stats.courseCards is their sum (what v0.85-0.86 counted, by cards only: the first
 * count takes it as the cards in view, so none of those counts again).
 * Returns {added, colouring} (colouring: the one just earned, or null), or null when there was nothing to count.
 */
export function countCourseCards(state, cards, ticks = {}) {
  if (!state || !state.stats || !state.creature) return null;
  const s = state.stats;
  const by = new Map();
  const put = (stem, n) => {
    if (!stem || !(n > 0)) return;
    if (!by.has(stem)) by.set(stem, new Set());
    by.get(stem).add(n);
  };
  for (const c of Array.isArray(cards) ? cards : []) {
    if (!c || typeof c !== "object" || c.deleted) continue;
    const m = COURSE_CARD.exec(String(c.episode_title || c.source || "").trim());
    if (m) put(m[1].trim(), Number(m[2]));
  }
  const first = !Object.keys(s).some((k) => k.startsWith(STEM));
  let added = 0;
  if (first) { // (the cards counted before: as many as stats.courseCards says, the rest now)
    let inCards = 0;
    for (const [stem, set] of by) { s[STEM + stem] = set.size; inCards += set.size; }
    added += Math.max(0, inCards - (Number(s.courseCards) || 0));
  }
  for (const [stem, list] of Object.entries(ticks && typeof ticks === "object" ? ticks : {})) {
    for (const n of list || []) put(courseStem(stem), Math.trunc(Number(n)));
  }
  for (const [stem, set] of by) {
    const had = Math.max(0, Number(s[STEM + stem]) || 0);
    if (set.size > had) { added += set.size - had; s[STEM + stem] = set.size; }
  }
  if (first && !by.size) s[STEM] = 0; // (counted once: nothing of a course yet)
  s.courseCards = Object.entries(s).reduce((t, [k, v]) => t + (k.startsWith(STEM) && k !== STEM ? Number(v) || 0 : 0), 0);
  if (!added) return null;
  return { added, colouring: featUp(state, "words", added) };
}

/** A study event that paid nothing still tells of a colouring it has just earned. */
function onlyColouring(state, out, now) {
  if (!out.colouring) return null;
  out.xp = 0;
  state.updated_at = now.getTime() / 1000;
  return out;
}

export const FINISHED_KEPT = 500; // episodes remembered as counted, per kind (the newest)

/**
 * An episode was watched (`kind` "netflix") or listened to ("podcast") to near its end without skipping
 * (playcover.js says so). Each episode counts once, for the creature that is main at the time. Returns
 * {kind, n, goal, colouring} (colouring: the one just earned, or null), or null when it had counted already.
 */
export function finishedEpisode(state, kind, id, now = new Date()) {
  if (kind !== "netflix" && kind !== "podcast") return null;
  const key = String(id ?? "").slice(0, 80);
  if (!key) return null;
  if (!state.finished || typeof state.finished !== "object") state.finished = { netflix: [], podcast: [] };
  const list = Array.isArray(state.finished[kind]) ? state.finished[kind] : (state.finished[kind] = []);
  if (list.includes(key)) return null;
  list.push(key);
  if (list.length > FINISHED_KEPT) list.splice(0, list.length - FINISHED_KEPT);
  const colouring = featUp(state, kind, 1);
  state.updated_at = now.getTime() / 1000;
  return { kind, n: featCount(state.creature, kind), goal: FEATS[kind].goal, colouring };
}

// ---------- reading a whole book (the Storybook colouring) ----------
// Skipping to the end mustn't count. The book reader (pages/book.js) reports a page only once it has been on screen
// long enough to read it: at least PAGE_WPM words a minute's worth of time (fast reading; skimming a page in a second
// counts nothing), and never less than PAGE_MIN seconds. Parts of the book are kept as ranges of BOOK_UNITS
// (fractions of the book, so the same book split into words a little differently on another device still matches).
// A book is finished when its last page has been read like that and at least BOOK_DONE of the whole book has been.
// It counts for the creature that is main when it is finished, if at least BOOK_SHARE of the reading was done while it
// was main (each part of the book is credited to whoever was main when that part was first read). A book counts
// once, for one creature: read mostly with another creature out, it counts for nobody.
export const PAGE_WPM = 400;
export const PAGE_MIN = 1.5;
export const BOOK_UNITS = 10000;
export const BOOK_DONE = 0.8;
export const BOOK_SHARE = 0.5;
const READING_KEPT = 30; // books whose reading is remembered (the most recently read)

/** Seconds a page of `words` words must be on screen before it counts as read. */
export const pageNeeds = (words) => Math.max(PAGE_MIN, (Math.max(0, Number(words) || 0) * 60) / PAGE_WPM);

/** Ranges [[from, to], ...] merged and sorted (whole numbers within 0..BOOK_UNITS). */
function mergeRanges(list) {
  const r = list.map(([a, b]) => [Math.max(0, Math.min(BOOK_UNITS, Math.round(a))), Math.max(0, Math.min(BOOK_UNITS, Math.round(b)))])
    .filter(([a, b]) => b > a).sort((x, y) => x[0] - y[0]);
  const out = [];
  for (const [a, b] of r) {
    const last = out[out.length - 1];
    if (last && a <= last[1]) last[1] = Math.max(last[1], b);
    else out.push([a, b]);
  }
  return out;
}
const rangeSize = (r) => r.reduce((n, [a, b]) => n + b - a, 0);

/** The books' reading a save may hold, checked (at most READING_KEPT, the most recently read). */
export function cleanReading(v) {
  const out = {};
  if (!v || typeof v !== "object" || Array.isArray(v)) return out;
  const rows = [];
  for (const [key, b] of Object.entries(v)) {
    if (typeof key !== "string" || key.length > 80 || key in Object.prototype || !b || typeof b !== "object") continue;
    const r = mergeRanges((Array.isArray(b.r) ? b.r : []).filter((x) => Array.isArray(x) && x.length === 2 && x.every(Number.isFinite)).slice(0, 2000));
    const by = {};
    if (b.by && typeof b.by === "object") for (const [seed, n] of Object.entries(b.by)) if (/^\d{1,10}$/.test(seed) && Number.isFinite(n) && n > 0) by[seed] = Math.min(BOOK_UNITS, n);
    rows.push([key, { r, by, done: b.done === true, at: Number.isFinite(b.at) ? b.at : 0 }]);
  }
  rows.sort((x, y) => y[1].at - x[1].at);
  for (const [key, b] of rows.slice(0, READING_KEPT)) out[key] = b;
  return out;
}

/**
 * A page of book `key` has been read (on screen for pageNeeds(its words) seconds): words `from` to `to` of `total`.
 * Returns {done, share, credited, colouring, n, goal}: `done` once the book counts as finished (this call or
 * before), `share` how much of the book has been read (0..1), `credited` whether this finish counted for the main
 * creature, `colouring` the one just earned (or null).
 */
export function readPage(state, key, { from, to, total }, now = new Date()) {
  const id = String(key ?? "").slice(0, 80);
  const n = Math.max(0, Math.floor(Number(total) || 0));
  const a = Math.max(0, Math.min(n, Math.floor(Number(from) || 0)));
  const b = Math.max(a, Math.min(n, Math.floor(Number(to) || 0)));
  if (!id || id in Object.prototype || !n || b <= a) return null;
  if (!state.reading || typeof state.reading !== "object") state.reading = {};
  const book = state.reading[id] && typeof state.reading[id] === "object" ? state.reading[id] : { r: [], by: {}, done: false, at: 0 };
  state.reading[id] = book;
  book.at = now.getTime();
  const unit = (i) => Math.round((i / n) * BOOK_UNITS);
  const before = rangeSize(book.r);
  book.r = mergeRanges([...book.r, [unit(a), unit(b)]]);
  const fresh = rangeSize(book.r) - before; // the part of the book read for the first time just now
  if (fresh > 0 && state.stats) state.stats.pages = (Number(state.stats.pages) || 0) + 1; // (a page read for the first time: the Muffles' quests)
  const main = state.creature;
  if (fresh > 0 && main) book.by[String(main.seed >>> 0)] = (Number(book.by[String(main.seed >>> 0)]) || 0) + fresh;
  const read = rangeSize(book.r);
  const out = { done: book.done, share: read / BOOK_UNITS, credited: false, colouring: null, n: 0, goal: FEATS.book.goal };
  // Finished: its last page read, and most of the book.
  if (!book.done && b >= n && read >= BOOK_DONE * BOOK_UNITS) {
    book.done = true;
    out.done = true;
    const mine = main ? Number(book.by[String(main.seed >>> 0)]) || 0 : 0;
    if (mine >= BOOK_SHARE * read) {
      out.credited = true;
      out.colouring = featUp(state, "book", 1);
    }
  }
  out.n = main ? featCount(main, "book") : 0;
  // (the most recently read books are remembered; older ones are let go)
  const keys = Object.keys(state.reading);
  if (keys.length > READING_KEPT) state.reading = cleanReading(state.reading);
  state.updated_at = now.getTime() / 1000;
  return out;
}

/** A new egg for the roster. Its element leans toward how its owner studies. `opts.shop`: the egg was bought from the
 * shop (the Mystery egg), so an element pie cooked since decides its element (the owner, 2026-11-28: "it should hatch
 * that type for that egg after making that pie"; "when they buy a new egg with gems, of course"). Eggs from anywhere
 * else (a creature fully grown, a reward, a battle) leave the pie waiting for the shop's. */
export function layEgg(state, rand = Math.random, { shop = false } = {}) {
  if (state.roster.length >= MAX_CREATURES) return null;
  const traits = { ...state.creature.traits };
  for (const t of state.tags) traits[t] = 1;
  const type = weightedPick([
    { id: "ember", weight_by: { curious: 2 } }, { id: "tide", weight_by: { listener: 2 } }, { id: "grove", weight_by: { collector: 2 } },
    { id: "stone", weight_by: { reader: 2 } }, { id: "spark", weight_by: { early_bird: 2 } }, { id: "dusk", weight_by: { night_owl: 2 } },
  ], rand, traits).id;
  const buffs = state.farm && state.farm.buffs;
  const lean = shop && buffs && TYPES[buffs.lean] ? buffs.lean : null; // (an element pie from the farm's Cookbook: the shop's egg is that element)
  if (lean) delete buffs.lean;
  const egg = newGenome((rand() * 2 ** 32) >>> 0, lean || type);
  prepareEgg(state, egg); // (talents.js: stardust's lowest roll, and the talent a release passed down)
  state.roster.push(egg);
  return egg;
}

function setVariant(state, g, variant) {
  g.variant = variant || null;
  delete g.partnerHue;
  if (variant === "twin") {
    const partner = state.roster.find((o) => o !== g && formOf(o).id !== "egg" && o.type !== g.type);
    if (partner) g.partnerHue = bodyHue(partner);
  }
}

/** Change how a creature looks among what it has unlocked: a special colouring (juveniles only),
 * or an earlier stage (pass {show: null} to let it look its age again). Nothing is lost by it. */
export function reshape(state, index, change) {
  const g = state.roster[index];
  if (!g) return;
  if ("show" in change) g.show = change.show && change.show !== "egg" ? change.show : null;
  if (stageOf(g.growth).id !== "juvenile") return;
  if ("variant" in change && COLLECTOR_SKINS.includes(change.variant)) takeSkin(state, change.variant); // (a skin won, chosen here)
  if ("variant" in change && (!change.variant || variantOptions(state, g).some((v) => v.id === change.variant && v.open))) setVariant(state, g, change.variant);
}

/** Choose which creature is out in the habitat (and so the one that grows as you study). */
export function setActive(state, index) {
  if (index >= 0 && index < state.roster.length) state.active = index;
}

/** Choose the creature friends see next to my name (pass null to follow the one in the habitat). */
export function setShowcase(state, seed) {
  state.showcase = state.roster.some((g) => g.seed === seed) ? seed : null;
}

/** The creature shown to friends: the chosen favourite, else the one in the habitat, else the
 * first that has hatched. Null while there are only eggs. */
export function showcaseOf(state) {
  const hatched = (g) => g && stageOf(g.growth).id !== "egg";
  return [state.roster.find((g) => g.seed === state.showcase), state.creature, ...state.roster].find(hatched) || null;
}

// ---------- vocab review: what battles are made of ----------
// Every saved word with a meaning can be asked. A word moves up a box each time it is answered
// right and comes back after a longer wait; a wrong answer drops it two boxes. A word that climbs
// to MATURE_BOX is "well known": it took weeks of right answers to get there, which is why
// reaching it pays the best bonus.
const INTERVALS = [0, 1, 2, 4, 8, 16, 32]; // days until a word comes round again, by box
export const MATURE_BOX = 4;
const uidOf = (v) => String(v.uid || v.id);
const meaningOf = (v) => String(v.meaning || "").trim();

export const quizzable = (vocab) => (vocab || []).filter((v) => v && String(v.text || "").trim() && meaningOf(v));

// ---------- which words a battle asks ----------
export const LAST_WORDS = 100;

/** A folder, or the words due for review, can be a battle's words once this many of them have a meaning (the owner). */
export const MIN_SET = 20;

/** The words of a "due" or "folder" choice that can be asked (newest first): those the flashcards have due for
 * review now (`due`, a Set of word ids), or those in the folders `folder` (a uid, "none" for the words in no
 * folder, or a list of these: a word in any of them, once). */
export function setWords(vocab, mode, { due = null, folder = "" } = {}) {
  const pool = quizzable(vocab).slice().sort((a, b) => (Number(b.created_at) || 0) - (Number(a.created_at) || 0));
  if (mode === "due") return due ? pool.filter((v) => due.has(uidOf(v))) : [];
  if (mode === "folder") {
    const picks = pickList(folder);
    return picks.length ? pool.filter((v) => inPicks(v, picks)) : [];
  }
  return [];
}

/** The folders a battle's words come from (`state.battleFolders`). A save from an older version (or changed on a
 * device with one) knows only `battleFolder`: when the list doesn't start with it, that one folder counts. */
export function battlePicks(state) {
  const one = (state && typeof state.battleFolder === "string" && state.battleFolder) || "";
  const list = pickList(state && Array.isArray(state.battleFolders) ? state.battleFolders : []);
  if (list.length && list[0] === one) return list;
  return one ? [one] : [];
}

/** Keep the picked folders: the list, and its first for older versions (which read one folder). */
export function setBattlePicks(state, picks) {
  const list = pickList(picks);
  state.battleFolders = list;
  state.battleFolder = list[0] || "";
}

/** The words a battle asks from: the LAST_WORDS most recently saved words that have a meaning
 * ("last100": the same size of pool for everyone), every one of them ("unlimited"), the words the flashcards
 * have due for review ("due") or the picked folders' ("folder"; see setWords). A "due" or "folder" choice with fewer
 * than MIN_SET words that can be asked asks the newest words instead (`min`: fishing takes a smaller folder, see
 * fishing.pondWords; battles keep MIN_SET). */
export function battleWords(vocab, mode = "last100", { due = null, folder = "", min = MIN_SET } = {}) {
  const pool = quizzable(vocab).slice().sort((a, b) => (Number(b.created_at) || 0) - (Number(a.created_at) || 0));
  if (mode === "unlimited") return pool;
  if (mode === "due" || mode === "folder") {
    const set = setWords(vocab, mode, { due, folder });
    if (set.length >= Math.max(1, min)) return set;
  }
  return pool.slice(0, LAST_WORDS);
}

/** Note on the list of words itself which of them the flashcards have due for review now (a Set of word ids),
 * for "due" battles. It isn't saved anywhere: the Battle screen works it out each time it loads the words. */
export function markDue(vocab, ids) {
  Object.defineProperty(vocab, "reviewDue", { value: ids, configurable: true, enumerable: false, writable: true });
  return vocab;
}

/** The player's Auto aim / Manual aim switch in battles (the owner, 2026-12-12: "a button to toggle auto aim and manual
 * aim", for Adventure, battles and raids alike): `state.aim` {style, at}, the newer one kept in sync (merge.js). None
 * chosen: "auto". */
export const AIM_STYLES = ["auto", "manual"];
export const aimStyle = (state) => (state && state.aim && state.aim.style === "manual" ? "manual" : "auto");
export function setAimStyle(state, style, at = Date.now()) {
  if (!AIM_STYLES.includes(style)) return;
  state.aim = { style, at };
}

/** The words a battle asks, by the owner's choice (`state.battleMode`, the folders picked: battlePicks). */
export const battleWordsFor = (vocab, state, { min = MIN_SET } = {}) =>
  battleWords(vocab, state.battleMode, { due: (vocab && vocab.reviewDue) || null, folder: battlePicks(state), min });

/** How many of these words the owner knows: remembered at least once in the flashcards (`learned`,
 * a Set of word ids, as the Review page counts them) or well known from battles. */
export function knownWords(state, vocab, learned = new Set()) {
  let n = 0;
  for (const v of vocab || []) {
    const uid = uidOf(v);
    const r = state.review[uid];
    if (learned.has(uid) || (r && r[0] >= MATURE_BOX)) n++;
  }
  return n;
}

/** How well the owner has been answering lately (0..1), or null before there is enough to go on. */
export function retention(state) {
  if (state.week.total >= 10) return state.week.right / state.week.total;
  return state.stats.reviews >= 10 ? state.stats.right / state.stats.reviews : null;
}

/**
 * A question from the owner's own vocab: words that are due come first, so every player is
 * tested at their own level. Returns {uid, prompt, sentence, options, answer, reverse} or null
 * when there aren't enough different meanings to make four choices.
 * Every question shows the card's meaning (the learner's own language) and the four choices are words in
 * the language being learnt (`reverse` is always true; it stays for older callers). A word whose meaning
 * would give the answer away, even with the word taken out of it, is not asked.
 * `dict` ({words: [{word, meaning}], forward}, from dictwords.js) puts one of the language's common
 * words in place of one of the learner's own: always as a word, and as a meaning only when `forward`
 * (the learner's meanings are in English, as the dictionary's are).
 */
export function pickQuestion(state, vocab, rand = Math.random, now = new Date(), avoid = [], dict = null) {
  const pool = quizzable(vocab);
  const distinct = new Set(pool.map((v) => meaningOf(v).toLowerCase()));
  if (distinct.size < 4) return null;
  const today = dayNumber(now);
  const fresh = pool.filter((v) => !avoid.includes(uidOf(v)));
  const from = fresh.length ? fresh : pool;
  const due = from.filter((v) => { const r = state.review[uidOf(v)]; return !r || r[1] <= today; });
  // The question shows the meaning, so the meaning must not contain the word itself.
  const hintOf = (v) => hideAnswer(meaningOf(v), v.text);
  const askable = (l) => l.filter((v) => hintOf(v));
  const list = [due, from, pool].map(askable).find((l) => l.length);
  if (!list) return null;
  const word = list[Math.floor(rand() * list.length)];
  const hint = hintOf(word);
  const reverse = true;
  const right = String(word.text).trim();
  const seen = new Set([right.toLowerCase(), meaningOf(word).toLowerCase()]);
  const others = [];
  const shuffled = pool.slice();
  for (let i = shuffled.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]; }
  for (const v of shuffled) {
    if (others.length === 3) break;
    const text = reverse ? String(v.text).trim() : meaningOf(v);
    if (seen.has(text.toLowerCase()) || seen.has(meaningOf(v).toLowerCase())) continue;
    seen.add(text.toLowerCase());
    seen.add(meaningOf(v).toLowerCase());
    others.push(text);
  }
  const extra = dictionaryOption(dict, word, reverse, seen, rand);
  if (extra) {
    others.splice(2, others.length, extra);
    for (let i = others.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [others[i], others[j]] = [others[j], others[i]]; }
  }
  if (others.length < 3) return null;
  const answer = Math.floor(rand() * 4);
  const options = others.slice();
  options.splice(answer, 0, right);
  return { uid: uidOf(word), prompt: reverse ? hint : String(word.text).trim(), sentence: reverse ? "" : String(word.sentence || "").replace(/[⟦⟧]/gu, ""), options, answer, reverse };
}

/** One wrong answer from the dictionary's common words (pickQuestion's `dict`), or "" when there is none
 * that fits: never the asked word, an option already there, or a meaning that overlaps the right one. */
function dictionaryOption(dict, word, reverse, seen, rand) {
  const list = dict && Array.isArray(dict.words) ? dict.words : [];
  if (!list.length || (!reverse && !dict.forward)) return "";
  const asked = String(word.text).trim().toLowerCase();
  const meaning = meaningOf(word).toLowerCase();
  for (let tries = 0; tries < 20; tries++) {
    const c = list[Math.floor(rand() * list.length)];
    const m = String(c.meaning || "").toLowerCase();
    const text = String(reverse ? c.word : c.meaning || "").trim();
    if (!text || !m || String(c.word).trim().toLowerCase() === asked || seen.has(text.toLowerCase()) || seen.has(m)) continue;
    if (meaning.includes(m) || m.includes(meaning)) continue; // "to be" when the answer is "to be; to exist"
    return text;
  }
  return "";
}

/** Record an answer. Returns {xp, graduated, retentionBonus, stage}. */
export function answerQuestion(state, uid, correct, now = new Date()) {
  rollDay(state, now);
  const week = weekNumber(now);
  if (state.week.n !== week) state.week = { n: week, right: 0, total: 0, paid: false };
  const rec = state.review[uid] || [0, 0, 0, 0];
  const before = rec[0];
  rec[0] = correct ? Math.min(INTERVALS.length - 1, before + 1) : Math.max(0, before - 2);
  rec[1] = dayNumber(now) + INTERVALS[rec[0]];
  rec[correct ? 2 : 3]++;
  state.review[uid] = rec;
  state.stats.reviews++;
  state.week.total++;
  if (correct) { state.stats.right++; state.week.right++; }
  const out = { xp: 0, graduated: false, retentionBonus: false, stage: null };
  if (correct) out.xp = Math.round(3 * fade(state.day.reviews, 40, 120) * boost(state, now));
  state.day.reviews++;
  if (correct && before < MATURE_BOX && rec[0] >= MATURE_BOX) { // well known at last: the bonus that can't be rushed
    out.graduated = true; // (its XP comes with the battle's own: WELL_KNOWN_XP in finishBattle)
    state.coins += 1;
  }
  if (!state.week.paid && state.week.total >= 30 && state.week.right / state.week.total >= 0.8) { // accuracy kept up all week
    state.week.paid = true;
    out.retentionBonus = true;
    out.xp += 60;
    state.coins += 5;
  }
  if (out.xp) out.stage = grow(state, out.xp, "collector");
  for (const fn of questionHooks) { try { fn(state, now); } catch { /* a hook must never stop an answer */ } }
  state.updated_at = now.getTime() / 1000;
  return out;
}
// What else an answered question does, registered by the files it belongs to so this one needn't import them (farm.js:
// every word studied grows every plant on the farm, the owner's growth rule of 2026-11-28).
const questionHooks = [];
/** Run `fn(state, now)` after every question answered (the pond's, a battle's, the farm's). */
export const onQuestion = (fn) => { if (!questionHooks.includes(fn)) questionHooks.push(fn); };

/** How many of the owner's words are well known, and how many are due today. */
export function reviewSummary(state, vocab, now = new Date()) {
  const today = dayNumber(now);
  let mature = 0;
  let due = 0;
  for (const v of quizzable(vocab)) {
    const r = state.review[uidOf(v)];
    if (r && r[0] >= MATURE_BOX) mature++;
    if (!r || r[1] <= today) due++;
  }
  return { mature, due };
}

// ---------- battles: what they pay ----------
// Prototype (../prototype.js "open_weeks"; the owner, 2026-11-18): no weeks that allow only some elements. Most
// players have the same few elements, or only one or two creatures, so those weeks shut them out. To release it,
// take the rules with `types` out of WEEKLY_RULES (data.js) and this filter with them.
const weekRules = () => (feature("open_weeks") ? WEEKLY_RULES.filter((r) => !r.types) : WEEKLY_RULES);
export const weeklyRule = (now = new Date()) => { const list = weekRules(); return list[weekNumber(now) % list.length]; };

// A battle's own XP comes from the words it made well known (the owner: "The amount battles give in XP should be
// determined by how many cards are now well known"): WELL_KNOWN_XP for each, on top of BATTLE_XP_FLOOR for a win or a
// loss, so a battle never pays 0 ("maybe less but not zero"). It doesn't fade with the day's battles: a word becomes
// well known only after weeks of right answers, so it can't be farmed. (Right answers pay their own 3 XP each.)
/** The XP a battle pays for each word that became well known in it. */
export const WELL_KNOWN_XP = 25;
/** The XP a battle pays on top of that: a win, a loss. */
export const BATTLE_XP_FLOOR = { won: 3, lost: 1 };

/** A little extra strength from a creature's age, used ONLY against wild creatures and bosses.
 * Battles between people ignore it: there, everyone fights at the same level. */
export const wildBonus = (genome) => 1 + 0.15 * Math.min(1, genome.growth);

/**
 * Settle a finished battle. `result` = {mode: "wild" | "rental" | "friend", won, flawless,
 * comeback, rival: {id, name, rating}, wellKnown: words that became well known in it}.
 * Returns {xp, coins, tags, egg, rating, badges, both}.
 */
export function finishBattle(state, result, ctx = {}) {
  const now = ctx.now || new Date();
  const rand = ctx.rand || Math.random;
  rollDay(state, now);
  const share = fade(state.day.battles, 3, 9); // the first few battles of the day are the ones that pay coins
  state.day.battles++;
  state.stats.battles++;
  const known = Math.max(0, Math.floor(Number(result.wellKnown)) || 0);
  const xp = (result.won ? BATTLE_XP_FLOOR.won : BATTLE_XP_FLOOR.lost) + WELL_KNOWN_XP * known;
  const out = { xp, coins: result.won && share && !result.practice ? Math.ceil(4 * share) : 0, tags: [], egg: false, rating: 0, badges: [] }; // (a practice raid: battle XP only, picture 13 A)
  if (result.won) {
    state.stats.wins++;
    // Feats in battle, not hours of grinding, open the special forms and moves.
    if (result.flawless && grant(state, "flawless")) out.tags.push("flawless");
    if (result.comeback && grant(state, "comeback")) out.tags.push("comeback");
    if (result.mode === "wild" && state.roster.length < 6 && rand() < 0.15) out.egg = !!layEgg(state, rand);
  }
  if (result.mode === "gym") out.gym = beatGym(state, result, out);
  if (result.mode !== "wild" && result.mode !== "gym" && result.mode !== "ranked" && result.mode !== "raid" && result.mode !== "class" && result.mode !== "adventure") { // (ranked: the server's rating, v18-ranked.sql; a raid has none; nor a class battle, 4 A)
    // (a rival's rating comes from their own device: a number in range, else the starting 1000)
    const sent = result.rival && Number(result.rival.rating);
    const theirs = sent && Number.isFinite(sent) ? Math.max(0, Math.min(5000, sent)) : 1000;
    const expected = 1 / (1 + 10 ** ((theirs - state.rating) / 400));
    out.rating = Math.round(24 * ((result.won ? 1 : 0) - expected));
    state.rating += out.rating;
  }
  if (result.mode === "friend" && result.rival && rivalKey(result.rival.id)) {
    state.stats.friend_battles++;
    tally(state, result.rival, result.won);
  }
  state.coins += out.coins;
  if (out.xp) grow(state, out.xp, null);
  out.both = payBoth(state); // on top of out.xp and out.coins, which stay the battle's own
  out.badges = checkBadges(state);
  state.updated_at = now.getTime() / 1000;
  return out;
}

/**
 * A gym battle's result: a win counts against that leader; the first win against the leader that is open
 * (the next to beat) opens the one after it and pays its reward on top of the battle's own (`out`).
 * Returns {leader, won, first, coins, xp, next} (next = the leader now open, or null after the last).
 */
export function beatGym(state, result, out = { coins: 0, xp: 0 }) {
  const id = result.rival && result.rival.gym;
  const i = LEADERS.findIndex((l) => l.id === id);
  if (i < 0) return null;
  const leader = LEADERS[i];
  const g = state.gyms;
  const info = { leader: leader.id, won: !!result.won, first: false, coins: 0, xp: 0, next: null };
  if (!result.won) return info;
  g.wins[leader.id] = (Number(g.wins[leader.id]) || 0) + 1;
  if (i === g.beaten) {
    g.beaten = i + 1;
    info.first = true;
    info.coins = leader.reward.coins;
    info.xp = leader.reward.xp;
    out.coins += info.coins;
    out.xp += info.xp;
    info.next = LEADERS[i + 1] ? LEADERS[i + 1].id : null;
  }
  return info;
}

// ---------- friends: league, raid, gifts ----------
// The league is about keeping your own promise, not about volume: it counts the days this week
// you reached your own daily goal, so someone with a 5-minute goal can top someone with 20.

/** Start a new league week when the date calls for it, moving up or down on last week's result. */
export function rollLeague(state, now = new Date()) {
  const n = weekNumber(now);
  if (state.goalWeek.n === n) return;
  if (state.goalWeek.n) {
    if (state.goalWeek.days >= 5) state.league = Math.min(3, state.league + 1);
    else if (state.goalWeek.days <= 1) state.league = Math.max(0, state.league - 1);
    state.league = Math.max(0, state.league - Math.max(0, n - state.goalWeek.n - 1)); // whole weeks away
  }
  state.goalWeek = { n, days: 0 };
}

/** Share of this week's days so far on which the goal was reached, as a whole percentage. */
export function leaguePercent(days, now = new Date()) {
  const elapsed = ((dayNumber(now) + 3) % 7) + 1; // Monday is day 1
  return Math.min(100, Math.round((100 * Math.min(days, elapsed)) / elapsed));
}

/** Right answers this week: what this player has dealt to the guild's raid boss. */
export const raidDamage = (state, now = new Date()) => (state.week.n === weekNumber(now) ? state.week.right : 0);

/** Take the reward for a defeated raid boss, once a week. Returns {xp, coins, badges} or null. */
export function claimRaid(state, now = new Date()) {
  const n = weekNumber(now);
  if (state.raid === n) return null;
  state.raid = n;
  state.stats.raids++;
  state.coins += 20;
  grow(state, 150, null);
  const colouring = featUp(state, "raid", 1); // the Raidforged colouring, for the creature that was out
  state.updated_at = now.getTime() / 1000;
  return { xp: 150, coins: 20, badges: checkBadges(state), colouring };
}

/** A defence result came in: a friend challenged this player's team while they were away. */
export function recordDefence(state, rival, challengerWon) {
  if (!rival || !rivalKey(rival.id)) return;
  tally(state, rival, !challengerWon);
}

/** A rival's key in state.rivals: their user id, never a name every object already has
 * ("__proto__", "constructor"…), which would reach into the object itself. */
const rivalKey = (id) => (typeof id === "string" && id.length > 0 && id.length <= 64 && !(id in Object.prototype) ? id : null);

/** One more win (`won`) or loss against a rival, with their name as it was last seen (checked: remote.js). */
function tally(state, rival, won) {
  const id = rivalKey(rival.id);
  const had = Object.prototype.hasOwnProperty.call(state.rivals, id) ? state.rivals[id] : null;
  const r = had && typeof had === "object" ? had : { name: "", wins: 0, losses: 0 };
  r.name = cleanName(rival.name, 40) || r.name;
  r[won ? "wins" : "losses"] = (Number(r[won ? "wins" : "losses"]) || 0) + 1;
  state.rivals[id] = r;
}

/** Take an owned item out of the game to give it away. Returns what to send, or null. */
export function giveItem(state, id) {
  if (!state.owned.includes(id)) return null;
  state.owned = state.owned.filter((x) => x !== id);
  state.decor = state.decor.filter((d) => d.id !== id);
  for (const g of state.roster) for (const [slot, worn] of Object.entries(g.equipped)) if (worn === id) delete g.equipped[slot];
  return { id };
}

/** Take an unhatched egg out of the roster to give it away. Returns what to send, or null. */
export function giveEgg(state, index) {
  const g = state.roster[index];
  if (!g || index === state.active || state.roster.length < 2 || stageOf(g.growth).id !== "egg") return null;
  state.roster.splice(index, 1);
  if (state.active > index) state.active--;
  return { seed: g.seed, type: g.type };
}

/** Add a gift to the game. Whatever arrives is checked: a gift can only ever be a known item or
 * a fresh egg. Returns a sentence saying what happened. */
export function receiveGift(state, kind, payload) {
  if (kind === "item") {
    const it = itemById(payload && payload.id);
    if (!it) return "The gift couldn't be opened.";
    if (state.owned.includes(it.id)) { state.coins += Math.ceil(it.price / 2); return `You already have ${it.name}, so it became ${Math.ceil(it.price / 2)} coins.`; }
    state.owned.push(it.id);
    return `You received ${it.name}. It's in My things.`;
  }
  if (kind === "egg" && payload && Number.isFinite(payload.seed) && isType(payload.type)) {
    if (state.roster.length >= MAX_CREATURES) { state.coins += 20; return "Your roster is full, so the egg became 20 coins."; }
    state.roster.push(newGenome(payload.seed >>> 0, payload.type));
    return `You received a ${TYPES[payload.type].name} egg. It's with your creatures.`;
  }
  return "The gift couldn't be opened.";
}

// ---------- badges ----------
/** Award any badges newly earned. `extra.words` is the number of saved vocab words, when known. */
export function checkBadges(state, extra = {}) {
  if (Number.isFinite(extra.words)) state.stats.words = Math.max(state.stats.words, extra.words);
  const s = state.stats;
  const anyTrait = (t) => state.roster.some((g) => (g.traits[t] || 0) >= 0.99);
  const earned = {
    first_word: s.lookups > 0, first_hatch: state.roster.some((g) => stageOf(g.growth).id !== "egg"), goal_10: s.goals >= 10,
    streak_7: bestStreak(state) >= 7, streak_30: bestStreak(state) >= 30, streak_100: bestStreak(state) >= 100,
    words_100: s.words >= 100, words_1000: s.words >= 1000,
    listener: anyTrait("listener"), reader: anyTrait("reader"), collector: anyTrait("collector"),
    grown: state.roster.some((g) => g.grown) || ((state.idle && state.idle.released) || []).length > 0,
    friend_battle: s.friend_battles > 0, raid_win: s.raids > 0,
    // (fishing.feedFish counts the meals; a meal eaten before the badge is released earns it once it is)
    legend_feast: feature("legend_feast") && (s.legend_fed || 0) > 0,
    five_star: feature("talents") && state.roster.some(perfect), // (talents.js: top talents in everything, "Perfect talent")
  };
  const fresh = BADGES.map((b) => b.id).filter((id) => earned[id] && !state.badges.includes(id));
  state.badges.push(...fresh);
  return fresh;
}

// ---------- the shop ----------
export const SHOP_SIZE = 8;

export const MOVE_SHOP_SIZE = 4;

/** The same random choices all day: seeded by the first creature and the date (and `salt`). */
function dayRand(state, now, salt = "") {
  let seed = state.roster[0].seed;
  for (const ch of dayKey(now) + salt) seed = (Math.imul(seed, 31) + ch.charCodeAt(0)) >>> 0;
  return rng(seed);
}

/** Today's shop: a few items the owner doesn't have yet, different each day, leaning toward
 * what suits this creature, and toward hats (the owner's favourite thing to wear). Items
 * needing a tag only appear once the tag is earned. Hats come first. */
export function shopStock(state, now = new Date()) {
  // (a colouring's prize is never sold: it comes with the colouring, featUp)
  const pool = CATALOG.filter((it) => !it.prize && !state.owned.includes(it.id) && (it.requires || []).every((t) => state.tags.includes(t)))
    .map((it) => (it.slot === "hat" ? { ...it, weight: (it.weight || 1) * 2 } : it));
  const rand = dayRand(state, now);
  const weights = { ...state.creature.traits };
  for (const t of state.tags) weights[t] = 1;
  const stock = [];
  while (pool.length && stock.length < SHOP_SIZE) {
    const pick = weightedPick(pool, rand, weights);
    stock.push(itemById(pick.id));
    pool.splice(pool.indexOf(pick), 1);
  }
  return stock.sort((a, b) => (b.slot === "hat") - (a.slot === "hat"));
}

/** Today's battle moves for sale: a few the owner hasn't bought, different each day. */
export function moveStock(state, now = new Date()) {
  const pool = SHOP_MOVES.filter((m) => !state.attacks.includes(m.id));
  const rand = dayRand(state, now, "moves");
  const stock = [];
  while (pool.length && stock.length < MOVE_SHOP_SIZE) stock.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
  return stock.sort((a, b) => a.price - b.price);
}

/** Buy a battle move with coins: from then on any of the owner's creatures can take it into
 * battle (chosen on the Creatures page). Returns an error message, or "" when bought. */
export function buyMove(state, id) {
  const m = SHOP_MOVES.find((x) => x.id === id);
  if (!m) return "That move isn't for sale.";
  if (state.attacks.includes(id)) return "You already know it.";
  if (state.coins < m.price) return `You need ${m.price - state.coins} more coin${m.price - state.coins === 1 ? "" : "s"}.`;
  state.coins -= m.price;
  state.attacks.push(id);
  return "";
}

/** Buy an item with coins. Returns an error message, or "" when bought. */
export function buy(state, id) {
  const it = itemById(id);
  if (!it) return "That item doesn't exist.";
  if (state.owned.includes(id)) return "You already have it.";
  if (state.coins < it.price) return `You need ${it.price - state.coins} more coin${it.price - state.coins === 1 ? "" : "s"}.`;
  state.coins -= it.price;
  state.owned.push(id);
  if (it.slot === "decor") placeDecor(state, id, true);
  else if (fits(state.creature, it)) state.creature.equipped[it.slot] = id; // put it straight on
  return ""; // (wings for a creature with its own: kept in the bag, for another creature)
}

/** Why creature `genome` can't wear item `it`: "egg" (an egg wears only a hat and things on its back:
 * data.eggCanWear), "wings" (a creature with wings of its own wears nothing on its back: data.canWear), "shirt" (it has
 * no place for a shirt: Amabie's new look), or "" when it can. */
export function wearProblem(genome, it) {
  if (!it || it.slot === "decor") return "";
  try {
    if (stageOf(genome.growth).id === "egg") return eggCanWear(it) ? "" : "egg";
    return canWear(beastOf(genome).id, it) ? "" : it.slot === "shirt" ? "shirt" : "wings";
  } catch { return ""; }
}
/** Can creature `genome` wear item `it`? */
export const fits = (genome, it) => !wearProblem(genome, it);

/** Wear an owned item, or pass null to take off whatever is in that slot. */
export function equip(state, slot, id) {
  if (id && (!state.owned.includes(id) || (itemById(id) || {}).slot !== slot || !fits(state.creature, itemById(id)))) return;
  if (id) state.creature.equipped[slot] = id;
  else delete state.creature.equipped[slot];
}

/** Put an owned decoration out in the habitat (at a spot fixed by the first creature's seed) or away. */
export function placeDecor(state, id, out) {
  state.decor = state.decor.filter((d) => d.id !== id);
  if (!out || !state.owned.includes(id)) return;
  let seed = state.roster[0].seed;
  for (const ch of id) seed = (Math.imul(seed, 33) + ch.charCodeAt(0)) >>> 0;
  state.decor.push({ id, x: Math.round(16 + rng(seed)() * 288) });
}
