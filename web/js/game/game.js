// The game's saved state, and the one function the study screens call: reward().
// Also the "juice": the pop, particles, sounds and rolling numbers that make a reward feel good.

import { api, on, saveSettings, state as app, toast } from "../app.js";
import { gameOn } from "../components/gameswitch.js";
import { SESSION_GAP_MS, UNPAID_TIME, countCourseCards, earn, earnAnki, finishedEpisode, flameDay, flameFreeze, flameOf, hearMultiplier, normalize, newState, readPage, rollDay, wordMultiplier } from "./rules.js";
import { VARIANTS, prizeOf } from "./data.js";
import { t } from "../i18n.js";
import { cardsGlow } from "./idle.js";
import { restore, rollAnswer, snapshot } from "./loot.js";
import { grow, ungrow } from "./farm.js";
import { icon } from "./render.js";
import { times, working } from "./xpline.js";
import { deviceId, noteStudy } from "../dlitime.js";
import { combine, isGame, resolve, sameGame, stamp } from "./merge.js";
import { badgePoint, landXp, paintBadge } from "./xpbadge.js";
import { appOut } from "../appvolume.js";
import { feature } from "../prototype.js";
import { appAway } from "./away.js";
import { gameRecord } from "../lexicon/offertime.js";

let game = null;
let saveTimer = 0;
const listeners = new Set();
const combo = { count: 0, at: 0, session: 0 };
// The study session the combo belongs to: a new one once the app has been away for SESSION_GAP_MS.
let session = 1;
let hiddenAt = 0;
if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    if (hiddenAt && Date.now() - hiddenAt >= SESSION_GAP_MS) { session++; paintBadge(); } // (the combo's flame goes out)
    hiddenAt = 0;
  });
}
/** Is a combo running in this session (the level badge's flame)? */
const comboAlive = () => combo.count > 0 && combo.session === session && new Date(combo.at).toDateString() === new Date().toDateString();
/** The combo as the level badge shows it: alive or not, and what the next lookup will really be multiplied by
 * (combo, boost and the day's fade together: the same sum its popup will show). */
export function comboNow() {
  return { alive: comboAlive(), next: game ? times(wordMultiplier(game, combo.count + 1)) : "" };
}

let unread = false; // the saved game is there but can't be read: nothing is stored until a readable copy has come
/** The saved game, ready to play, or null when it can't be read (never a new game in its place). */
export function openSaved(saved) {
  try {
    if (!isGame(saved)) return null;
    if (!(Array.isArray(saved.roster) ? saved.roster : [saved.creature]).some((c) => c && Number.isFinite(c.seed))) return null;
    return normalize(JSON.parse(JSON.stringify(saved)));
  } catch { return null; }
}
/** Said once: the game is kept as it is, and where an older copy can be found. */
function sayUnread() {
  if (typeof document === "undefined") return;
  setTimeout(async () => {
    const { confirmBox } = await import("../components/modal.js");
    if (await confirmBox(t("Your saved game couldn't be read"),
      t("It is kept as it is, and nothing is written over it. Until it can be read, what you do in the game isn't saved. Your words and flashcards are safe."),
      { ok: t("Find an older game") })) (await import("./oldgames-ui.js")).openOldGames();
  }, 1500);
}

export function getGame() {
  listenForAnki();
  if (!game) {
    const saved = app.status && app.status.settings && app.status.settings.game_state;
    game = saved ? openSaved(saved) : newState();
    // A save that can't be read is never written over: this visit's game is a new one that isn't stored, and it says so.
    if (!game) { game = newState(); unread = true; sayUnread(); }
    rollDay(game);
  }
  return game;
}
gameRecord(() => getGame().review); // (has anything been answered yet? lexicon/seen.js asks)

/** Another copy of the game has come (another device's, through sync; the copy stored by another tab; the desktop
 * server's answer to a save): if it has seen everything this one has, it replaces this one; if each has something
 * the other hasn't, the two are combined and saved (merge.js). In place, so screens holding the state see it.
 * Never "saved last wins": a copy that was behind wiped out the garden and the gyms beaten (fixed after v0.68.0). */
function adopt(remote) {
  if (!game || !remote || (unread && !(Number(remote.xp) > 0))) return; // (nor does an egg nobody played take the place of one that can't be read)
  // (what was played while the save couldn't be read is a new game's: the readable copy that has come replaces it)
  const { keep, state } = unread ? { keep: "theirs", state: remote } : resolve(game, remote);
  if (keep === "mine") return;
  const next = openSaved(state);
  if (!next) return; // (a copy that can't be read never replaces the game)
  unread = false;
  for (const k of Object.keys(game)) delete game[k];
  Object.assign(game, next);
  rollDay(game);
  if (keep === "merged") saveGame();
  for (const fn of listeners) { try { fn({ type: "sync" }, game); } catch { /* ignore */ } }
}
if (typeof window !== "undefined") window.addEventListener("tamkeen:game", (e) => adopt(e.detail));
/** Bring back an older copy of the game (Settings → Find an older game: game/oldgames-ui.js): it is combined with
 * the game as it is now, so nothing earned since is lost. Returns {changed}: false when the game already had
 * everything in that copy. */
export function restoreGame(old) {
  const g = getGame();
  if (!isGame(old) || !((Number(old.xp) || 0) > 0)) return { changed: false }; // (an egg nobody played brings nothing)
  // Always combined, whatever the clocks say: a copy from before a loss is older by its clock (the game since has seen
  // it), so taking the newer copy would bring nothing back (the owner's farm, 2026-11-30). combine keeps what is
  // further along in each part (the farm by its fence, upgrades and Cropdex) and counts nothing twice.
  const state = (Number(g.xp) || 0) > 0 ? combine(g, old) : old;
  const next = openSaved(unread ? old : state);
  if (!next) return { changed: false };
  unread = false; // (a readable copy again)
  rollDay(next);
  if (sameGame(next, JSON.parse(JSON.stringify(g)))) return { changed: false }; // (it brought nothing new)
  for (const k of Object.keys(g)) delete g[k];
  Object.assign(g, next);
  rollDay(g);
  saveGame();
  for (const fn of listeners) { try { fn({ type: "sync" }, g); } catch { /* ignore */ } }
  return { changed: true };
}

// Other tabs of the app in this browser hear each save at once, so two open tabs never play two copies apart.
let tabs = null;
try {
  tabs = new BroadcastChannel("tamkeen-game");
  tabs.onmessage = (e) => adopt(e.data);
  if (tabs.unref) tabs.unref(); // (under Node, in the tests: an open channel must not keep the run from ending)
} catch { /* no other tabs to tell */ }

function store() {
  clearTimeout(saveTimer);
  saveTimer = 0;
  if (unread) return;
  saveSettings({ game_state: game })
    // The desktop server merges what it is sent with what it already has (app/sync/gamemerge.py): take its answer.
    .then((s) => { if (s && s.game_state) adopt(s.game_state); })
    .catch(() => {});
}
// (A tab put away saves at once, so the tab or device used next starts from what was just played.)
if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => { if (document.hidden && saveTimer) store(); });

export function saveGame() {
  if (unread) return;
  game.updated_at = Date.now() / 1000;
  stamp(game, deviceId()); // (what changed since the last save is this device's, and its count of saves moves on)
  try { if (tabs) tabs.postMessage(JSON.parse(JSON.stringify(game))); } catch { /* the other tabs catch up when shown */ }
  clearTimeout(saveTimer);
  saveTimer = setTimeout(store, 1200);
}

/** Be told whenever something is earned: fn(result, state). Returns a function that stops it. */
/** Tell the habitat (and anything else listening) that something was earned outside reward(). */
export function announce(result) {
  for (const fn of listeners) { try { fn(result, game); } catch { /* a listener must not break the game */ } }
}

export function onGame(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/**
 * Report something the learner did (see rules.js for the events). If it earns anything, the
 * effects play at `anchor` (the word that was tapped, say) and the Home habitat is told.
 */
export function reward(event, anchor = null) {
  if (!gameOn()) return null;  // the game is switched off in Settings
  if (event.type === "review") flameSoon(); // (one streak: a card answered may have finished today's flashcards)
  const g = getGame();
  rollDay(g);
  const coins0 = g.coins;
  // (a word pays once a day: looked up again, its popup says so instead of showing nothing)
  const repeat = event.type === "word" && g.day.words.includes(String(event.key || ""));
  const result = earn(g, event, { combo, session });
  if (!result) {
    // (a saved or added word counts toward the Glyph colouring even when it pays nothing: keep that count)
    if (event.type === "save" || event.type === "basics") saveGame();
    if (repeat) landXp(null, { from: anchor, repeat: true, next: comboAlive() ? comboNow().next : "", hot: comboAlive() });
    return null;
  }
  if (result.colouring) tellColouring(result.colouring);
  if (!result.xp && result.colouring && !result.goalDone && !result.cleared) { // (it paid nothing but a colouring)
    saveGame();
    for (const fn of listeners) { try { fn(result, g); } catch { /* ignore */ } }
    return result;
  }
  if (result.cleared) result.glow = cardsGlow(g); // the day's flashcards are done: their reward is glow
  saveGame();
  // (`quiet` events still earn, but without the fountain: the vocab reviewer has its own effects.)
  const loud = (event.type !== "study" && !event.quiet) || result.goalDone;
  if (loud) celebrate(result, anchor);
  // Where it shows: the word's popup (what this lookup or save earned, and the combo's next step), and the
  // level badge in the top bar, which it flies into. Never on Home, which has the game card (it flies them in itself).
  const hot = comboAlive();
  const chain = chained(result.type);
  const next = chain || hot ? times((result.type === "hear" ? hearMultiplier : wordMultiplier)(g, combo.count + 1)) : "";
  const home = !!document.querySelector(".habitat");
  landXp(result, { from: home ? null : anchor, loud: loud && !home, chained: chain, hot, next, coins: Math.max(0, g.coins - coins0) });
  if (loud && !home) tell(result);
  for (const fn of listeners) { try { fn(result, g); } catch { /* a listener must not break studying */ } }
  return result;
}

/**
 * An answer in the vocab reviewer: a right one rolls for a reward on the ten tiers (loot.js), a wrong one
 * ends the answer streak. `ctx` is rollAnswer's: {correct, ms, uid, due, extra}. Returns what rollAnswer
 * returned, with `undo()` for when the answer is taken back (the streak and its shield are put back; what
 * a roll paid stays paid). Null with the game switched off.
 */
export function rollCard(ctx) {
  if (!gameOn()) return null;
  const g = getGame();
  rollDay(g);
  const before = snapshot(g, ctx.uid);
  const out = rollAnswer(g, { source: "cards", ...ctx });
  const grown = grow(g, 1); // (every word studied grows every plant on the farm a little: the owner, 2026-11-28)
  out.undo = () => { restore(g, before); ungrow(g, grown); saveGame(); }; // (Undo takes the growth back too)
  saveGame();
  if (out.rolled) for (const fn of listeners) { try { fn({ type: "loot", ...out }, g); } catch { /* a listener must not break studying */ } }
  return out;
}

/** The rare big moments get a few words too (the app's own short note at the bottom): the day's goal, a new
 * level, cards matured in Anki. Everything else shows in the popup or the level badge. */
function tell(result) {
  const said = result.type === "flame" ? `Flashcards done for today: +${result.xp} XP` // (one streak: rules.js flameDay)
    : result.goalDone ? `Daily goal reached: +${result.xp} XP`
    : result.type === "anki" && result.matured ? `Anki: ${result.matured} card${result.matured === 1 ? "" : "s"} matured · +${result.xp} XP`
    : "";
  const level = result.levelUp ? "Level up! +5 coins" : "";
  const text = [said, level].filter(Boolean).join(" · ");
  if (text) try { toast(text, { timeout: 3500 }); } catch { /* no toasts here */ }
}

/** Credit whatever the Anki companion has reported and the game hasn't counted yet (desktop only:
 * on the phone there is no Anki add-on to hear from, and the creature arrives through sync). */
export async function checkAnki() {
  if (!gameOn()) return null;
  let report;
  try { report = await api("/anki/days"); } catch { return null; }
  const g = getGame();
  const result = earnAnki(g, report && report.days);
  if (!result) return null;
  saveGame();
  const big = !!(result.goalDone || result.matured);
  if (big) celebrate(result, null);
  const home = !!document.querySelector(".habitat");
  landXp(result, { loud: big && !home });
  if (big && !home) tell(result);
  for (const fn of listeners) { try { fn(result, g); } catch { /* ignore */ } }
  return result;
}
// ---------- one streak (prototype "one_streak": rules.js flameDay; review/flame.js works the streak out) ----------

/** Streak freezes cover the missed days `gap` (review/streak.js freezeGap). Returns how many were spent. */
export function coverFlame(gap) {
  if (!gameOn() || !feature("one_streak")) return 0;
  const spent = flameFreeze(getGame(), gap);
  if (spent) saveGame();
  return spent;
}

/** The streak freezes there are to cover missed days with (0 without one streak or the game). */
export function coverable() {
  return gameOn() && feature("one_streak") ? Math.max(0, Number(getGame().items.freeze) || 0) : 0;
}

/** The days covered by streak freezes, as a Set of day numbers (empty without one streak or the game). */
export function frozenDays() {
  return gameOn() && feature("one_streak") ? new Set(flameOf(getGame()).frozen) : new Set();
}

/** The flashcard streak as review/flame.js has just worked it out (its `streak` result): the game keeps it, and the
 * first time today's flashcards are done the day's payout plays, as reaching the daily goal did. */
export function syncFlame(streak) {
  if (!gameOn() || !feature("one_streak") || !streak) return null;
  const g = getGame();
  const before = JSON.stringify(flameOf(g));
  const result = flameDay(g, { days: streak.days, met: streak.today === "met" });
  if (!result) {
    if (JSON.stringify(flameOf(g)) !== before) saveGame();
    return null;
  }
  saveGame();
  celebrate(result, null);
  const home = !!document.querySelector(".habitat");
  landXp(result, { loud: !home });
  if (!home) tell(result);
  for (const fn of listeners) { try { fn(result, g); } catch { /* ignore */ } }
  return result;
}

let flameTimer = 0;
/** Work the flashcard streak out again soon (after the answers stop for a moment), with one streak. */
function flameSoon() {
  if (!feature("one_streak") || typeof setTimeout === "undefined") return;
  clearTimeout(flameTimer);
  flameTimer = setTimeout(() => { import("../review/flame.js").then((m) => m.myStreak()).catch(() => {}); }, 1500);
}

// (Listening starts on first use rather than here: this file loads while the app shell is still
// starting up, before its event list exists.)
let listening = false;
function listenForAnki() {
  if (listening) return;
  listening = true;
  try { on("anki", () => { checkAnki(); }); } catch { /* this shell has no server events */ }
}

// ---------- colourings earned by feats (rules.js featUp; data.js FEATS) ----------

/** Say that the main creature has earned colouring `id` (a VARIANTS id): a jingle and a note. */
export function tellColouring(id) {
  const v = VARIANTS[id];
  if (!v) return;
  sfx("jackpot");
  const name = t(v.name);
  const prize = prizeOf(id); // (its prize, in the bag now: rules.featUp)
  const text = prize ? t("{0} colouring earned! Pick it on the Creatures page. {1} is in My things too.", name, t(prize.name))
    : t("{0} colouring earned! Pick it on the Creatures page.", name);
  try { toast(text, { timeout: 6000 }); } catch { /* no toasts here */ }
}

/**
 * The Frequency words of the Basics courses not counted yet toward the Glyph colouring (rules.countCourseCards): those
 * in the vocab `cards` and those ticked Known (`ticks`: {"Arabic words": [n, …]}, by course title), each once, given
 * to the main creature. Called wherever they are to hand: the habitat (the cards), Content → Words (a course's cards
 * and ticks, after each Add or tick) and the Wellspring Glyph's count (every course's). Null when nothing was new.
 */
export function countCourseWords(cards, ticks = {}) {
  if (!gameOn()) return null;
  const res = countCourseCards(getGame(), cards, ticks);
  return res ? featDone({ kind: "words", n: res.added, colouring: res.colouring }) : null;
}

/** Tell everyone listening about a feat's result, and the creature's new colouring if it earned one. */
function featDone(res) {
  if (!res) return res;
  saveGame();
  if (res.colouring) tellColouring(res.colouring);
  for (const fn of listeners) { try { fn({ type: "feat", ...res }, game); } catch { /* ignore */ } }
  return res;
}

/** An episode was watched ("netflix") or listened to ("podcast") to near its end without skipping (playcover.js):
 * it counts for the main creature, once. */
export function featEpisode(kind, id) {
  if (!gameOn()) return null;
  return featDone(finishedEpisode(getGame(), kind, id));
}

/** A page of a book has been read for real (rules.readPage): words `from` to `to` of `total`. */
export function featBookPage(key, from, to, total) {
  if (!gameOn()) return null;
  const res = readPage(getGame(), key, { from, to, total });
  if (!res) return null;
  saveGame();
  return res.colouring ? featDone(res) : res;
}

/** Count study time while `active()` is true. Returns a function that stops counting. `source` "youtube":
 * nothing is earned, since time watching YouTube earns nothing (rules.UNPAID_TIME). `dli` ("listen", "watch",
 * "read", or null for none) is what the time counts as in a DLI student's weekly numbers (dlitime.js), YouTube's
 * included: that is a count, not a reward. Flashcard time passes null (the answers count it themselves). */
export function trackStudy(mode, active, source = null, dli = mode) {
  const paid = !UNPAID_TIME.has(source);
  if (!paid && !dli) return () => {};
  const timer = setInterval(() => {
    if (appAway() || !active()) return; // (asked afresh, game/away.js: a phone stuck on "hidden" counted no study time)
    if (dli) noteStudy(dli, 5);
    if (paid) reward({ type: "study", seconds: 5, mode, ...(dli === null ? { cards: true } : {}) }); // (`cards`: time on flashcards)
  }, 5000);
  return () => clearInterval(timer);
}

// ---------- sound: tiny synthesised effects, no audio files ----------
let audioCtx = null;
function tone(freq, start, length, type = "sine", volume = 0.08) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const t = audioCtx.currentTime + start;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain).connect(appOut(audioCtx));
    osc.start(t);
    osc.stop(t + length);
  } catch { /* no sound available */ }
}
/** A tone sliding from one pitch to another (a gull's cry, a creak). */
function slide(from, to, start, length, type = "triangle", volume = 0.03) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const t = audioCtx.currentTime + start;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + length);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain).connect(appOut(audioCtx));
    osc.start(t);
    osc.stop(t + length);
  } catch { /* no sound available */ }
}
/** A soft hush of noise swelling and falling (a wave on the sand), made here like the tones. */
function hush(length, volume = 0.03, cutoff = 900) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const t = audioCtx.currentTime;
    const buf = audioCtx.createBuffer(1, Math.ceil(audioCtx.sampleRate * length), audioCtx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    const lp = audioCtx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(cutoff, t);
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(volume, t + length * 0.4);
    gain.gain.linearRampToValueAtTime(0.0001, t + length);
    src.connect(lp).connect(gain).connect(appOut(audioCtx));
    src.start(t);
    src.stop(t + length);
  } catch { /* no sound available */ }
}
export function sfx(kind) {
  const s = app.status && app.status.settings;
  if ((s && s.game_sound === false) || !gameOn()) return;
  if (kind === "common") { tone(880, 0, 0.09, "triangle"); tone(1320, 0.03, 0.08, "sine", 0.05); }
  else if (kind === "lucky") [659, 784, 988].forEach((f, i) => tone(f, i * 0.08, 0.16, "triangle"));
  else if (kind === "jackpot") [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.09, 0.28, "square", 0.05));
  else if (kind === "surprise") { tone(392, 0, 0.12, "sawtooth", 0.04); tone(784, 0.12, 0.25, "triangle"); }
  else if (kind === "tick") tone(1500, 0, 0.03, "square", 0.02);
  else if (kind === "charged") { tone(392, 0, 0.06, "triangle", 0.05); tone(784, 0.05, 0.16, "triangle", 0.05); } // (a held attack is full)
  else if (kind === "roar") { slide(130, 62, 0, 0.55, "sawtooth", 0.05); slide(196, 88, 0.05, 0.5, "square", 0.02); } // (a stunned boss gets up: advstun.js)
  else if (kind === "jumpnow") { tone(784, 0, 0.06, "square", 0.035); tone(1175, 0.07, 0.1, "square", 0.035); } // (a ring is nearly there: ringcue.js)
  else if (kind === "pet") { tone(700, 0, 0.08); tone(940, 0.07, 0.12); }
  else if (kind === "plant") { tone(196, 0, 0.09, "triangle"); tone(523, 0.1, 0.12, "sine", 0.05); } // (the farm: a seed in, a sprout up)
  else if (kind === "water") [1175, 988, 880, 784, 698].forEach((f, i) => tone(f, i * 0.07, 0.09, "sine", 0.035)); // (the can poured)
  else if (kind === "knock") { tone(150, 0, 0.07, "triangle", 0.07); tone(95, 0, 0.09, "sine", 0.06); } // (a soft knock on the cottage door: intro-ui.js)
  else if (kind === "huh") { tone(392, 0, 0.09, "triangle", 0.045); tone(587, 0.1, 0.14, "triangle", 0.045); } // (the creature puzzled: its "?" box)
  else if (kind === "babble") [523, 466, 587, 440, 554, 494].forEach((f, i) => tone(f, i * 0.13, 0.08, "sine", 0.03)); // (a Muffle talking in its lost words)
  else if (kind === "lute") [392, 440, 523, 587, 523, 440, 392, 330, 392, 523].forEach((f, i) => { tone(f, i * 0.22, 0.34, "triangle", 0.05); tone(f / 2, i * 0.22, 0.2, "sine", 0.025); }); // (the Muffles' musician's tune when tapped: Songs Return, glyphrewards.js)
  // (prototype "breakable_props": something an attack broke, by what it was made of; short, quiet, made of tones like the rest)
  else if (kind === "break_stone") { [140, 98, 120, 74].forEach((f, i) => tone(f, i * 0.035, 0.09, "square", 0.035)); tone(60, 0, 0.18, "triangle", 0.07); } // (a crunch, a thud)
  else if (kind === "lava_thud") { tone(82, 0, 0.13, "triangle", 0.09); tone(49, 0.01, 0.2, "triangle", 0.08); } // (prototype lava_stairs: a step of basalt comes up)
  else if (kind === "ice_thud") { tone(98, 0, 0.1, "triangle", 0.08); tone(65, 0.01, 0.14, "triangle", 0.07); tone(1760, 0.02, 0.05, "sine", 0.012); } // (prototype ice_stairs: a step of ice comes up)
  else if (kind === "break_wood") { tone(1760, 0, 0.025, "square", 0.03); tone(233, 0.02, 0.12, "triangle", 0.07); tone(156, 0.09, 0.16, "triangle", 0.05); } // (a crack, a hollow knock, it falls)
  else if (kind === "break_plant") { [2349, 1976, 2637, 2093].forEach((f, i) => tone(f, i * 0.03, 0.04, "sawtooth", 0.012)); tone(196, 0, 0.08, "triangle", 0.045); } // (a rustle)
  else if (kind === "break_crystal") { [2093, 2637, 3136, 2349].forEach((f, i) => tone(f, i * 0.05, 0.22, "sine", 0.04)); tone(1047, 0, 0.06, "square", 0.02); } // (a chime, shattering)
  // (prototype "cove_life": Lantern Cove's sounds, glyphcove-ui.js coveSounds; quiet, and only with game sound on)
  else if (kind === "tide_bell") { tone(147, 0, 2.2, "sine", 0.09); tone(220, 0, 1.6, "sine", 0.04); tone(349, 0, 1.1, "sine", 0.025); tone(587, 0, 0.5, "triangle", 0.015); } // (prototype tide_walk: a big old bell, slow)
  else if (kind === "cove_wave") hush(2.6, 0.022, 700); // (a wave washing in)
  else if (kind === "cove_gull") { slide(1900, 1250, 0, 0.16, "triangle", 0.018); slide(2050, 1350, 0.2, 0.22, "triangle", 0.015); } // (the gull on the rack)
  else if (kind === "cove_creak") slide(190, 150, 0, 0.28, "sawtooth", 0.008); // (the waterwheel)
  else if (kind === "cove_bell") { tone(988, 0, 1.4, "sine", 0.035); tone(1976, 0, 0.7, "sine", 0.012); tone(2637, 0, 0.35, "sine", 0.006); } // (the harbour bell)
  else if (/^chain[1-9]$/.test(kind)) { // (the farm page's watering chain: the can poured, a note higher for each plot in a row; a sound, never pay)
    const n = Number(kind.slice(5));
    [1175, 988, 880].forEach((f, i) => tone(f, i * 0.06, 0.08, "sine", 0.03));
    tone(523 * 2 ** ((n * 2) / 12), 0.2, 0.18, "triangle", 0.05);
  }
}

// ---------- particles and pops ----------
// What flies up from a reward: 8x8 particles from game-art/fx/, by how good the reward was.
const PARTICLES = { common: ["spark", "plus"], lucky: ["spark", "star", "plus"], jackpot: ["star", "spark", "gem", "plus"], surprise: ["question", "spark"] };

function layer() {
  let el = document.getElementById("game-fx");
  if (!el) {
    el = document.createElement("div");
    el.id = "game-fx";
    document.body.append(el);
  }
  return el;
}

/** Rewards that carry the study session's combo: a word looked up, a grammar example heard. */
const chained = (type) => type === "word" || type === "hear";
export { times };
/** How a multiplied word reward was worked out, e.g. "12 ×2" for +24 XP; "" when nothing multiplied it
 * (xpline.js; the word's popup shows it beside the XP earned). */
export const sumText = (result) => working(result, chained(result.type));

/** A short burst of particles up from a point on screen (the word tapped): no words. What was earned shows
 * in the word's popup and the top bar's level badge (xpbadge.js), never on top of the page. */
export function fountain(x, y, result) {
  const fx = layer();
  const tier = result.tier;
  const count = { common: 5, lucky: 8, jackpot: 14, surprise: 6 }[tier] || 5;
  const kinds = PARTICLES[tier] || PARTICLES.common;
  for (let i = 0; i < count; i++) {
    const p = document.createElement("span");
    p.className = `fx-p fx-${tier}`;
    p.innerHTML = icon(`fx/${kinds[i % kinds.length]}`, tier === "jackpot" ? 24 : 16);
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * (tier === "jackpot" ? 2.4 : 1.5);
    const dist = 24 + Math.random() * (tier === "jackpot" ? 70 : 40);
    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    p.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
    p.style.setProperty("--dy", `${Math.sin(angle) * dist - 12}px`);
    p.style.animationDelay = `${Math.random() * 60}ms`;
    fx.append(p);
    setTimeout(() => p.remove(), 700);
  }
  if (tier === "jackpot") {
    document.body.classList.add("fx-shake");
    setTimeout(() => document.body.classList.remove("fx-shake"), 420);
  }
}

function celebrate(result, anchor) {
  // From the word that earned it; with no word (the day's goal reached while reading, Anki), from the level
  // badge it lands in, or else the middle of the screen.
  const at = badgePoint();
  let x = at ? at.x : window.innerWidth / 2;
  let y = at ? at.y : window.innerHeight * 0.4;
  if (anchor && anchor.getBoundingClientRect) {
    const r = anchor.getBoundingClientRect();
    if (r.width) { x = r.left + r.width / 2; y = r.top; }
    anchor.classList.remove("fx-pop");
    void anchor.offsetWidth; // restart the animation if it is already running
    anchor.classList.add("fx-pop");
    anchor.addEventListener("animationend", () => anchor.classList.remove("fx-pop"), { once: true });
  }
  fountain(x, y, result);
  sfx(result.tier);
}

/** Count a number on screen up to its new value, ticking as it goes. */
export function rollNumber(el, to, format = (n) => String(n)) {
  const from = Number(el.dataset.value || 0);
  el.dataset.value = String(to);
  if (to <= from) { el.textContent = format(to); return; }
  const steps = Math.min(24, to - from);
  let i = 0;
  const timer = setInterval(() => {
    i++;
    el.textContent = format(Math.round(from + ((to - from) * i) / steps));
    if (i % 3 === 0) sfx("tick");
    if (i >= steps) clearInterval(timer);
  }, 28);
}
