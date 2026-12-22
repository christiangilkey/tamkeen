// Pictures for many cards at once (prototype "card_pictures_openverse": nothing here runs without it): Settings → Card
// voices' switch "Add a picture to new cards" (cards saved from then on get one, on any screen: the app's api() tells
// cardsSaved), and "Add pictures to my cards" there and in the Vocab page's ⋯ menu (the cards shown: a folder, or all).
//
// One worker for both, going gently on the picture sites (cardpicture.js has their rules): one card every BATCH_GAP_MS,
// at most BATCH_DAY_CAP searches a day on this device, and a "slow down" (429) stops it at once. A card searched for
// with nothing found is not searched for again on this device (TRIED_KEY). A card gets a picture by itself only when it
// surely shows the word (cardpicture.js autoPictures, 2026-12-18: better none than a wrong one); most words get none.
// The learner can search for one, or change it, on the card at any time (components/cardpic.js).
//
// On unless switched off (prototype "card_pictures_auto", the owner's pick "C: both", 2026-12-09: many asked how to put
// pictures on cards and weren't finding it): with it, "Add a picture to new cards" is on for everyone who hasn't
// switched it off; switching it off is remembered ("0"). (Before, off was stored as no value at all, so someone who
// turned it on and then off before this can't be told from someone who never touched it: they get it on once.) The
// same prototype shows a one-time tip on the back of a review card (tipDue / tipShown; components/cardpic.js pictureTip).
//
// Try again later (the owner's pick, 2026-11-29, with Commons: prototype card_pictures_commons): cards that couldn't be done because the picture sites were down,
// slowed Tamkeen down or the device was offline are kept (WAIT_KEY, this device) and done later: RETRY_MS after the
// stop while the app stays open, the next time a card is saved, and when the Vocab page opens (resumeWaiting).

import { feature } from "./prototype.js";
import { BATCH_GAP_MS, autoPictures, batchRoom, cardsWanting, commonsOn, countSearch, picturable, pictureOf, searchQuery } from "./cardpicture.js";

const AUTO_KEY = "tk_pic_auto";     // "1" on, "0" switched off (this device); no value: the default
const TIP_KEY = "tk_pic_tip_seen";  // "1": the one-time tip on the review card has been shown
const TRIED_KEY = "tk_pic_tried";   // uids searched for with nothing found
const TRIED_MAX = 3000;
const WAIT_KEY = "tk_pic_waiting";  // [{id, uid}] of cards to try again later
const WAIT_MAX = 500;
export const RETRY_MS = 10 * 60 * 1000;

const store = () => { try { return localStorage; } catch { return null; } };
const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const openverseOn = () => feature("card_pictures") && feature("card_pictures_openverse");
/** Is "Add a picture to new cards" on here: switched on, or (card_pictures_auto) not switched off. */
export function autoOn() {
  if (!openverseOn()) return false;
  const value = (store() || { getItem: () => null }).getItem(AUTO_KEY);
  if (value === "1") return true;
  if (value === "0") return false;
  return feature("card_pictures_auto");
}
export function setAuto(on) {
  try { localStorage.setItem(AUTO_KEY, on ? "1" : "0"); } catch { /* no storage: stays as it is */ }
}

/** Is the one-time tip about pictures due (card_pictures_auto, never shown on this device)? */
export const tipDue = () => openverseOn() && feature("card_pictures_auto") && (store() || { getItem: () => null }).getItem(TIP_KEY) !== "1";
/** The tip has been shown: never again on this device. */
export function tipShown() {
  try { localStorage.setItem(TIP_KEY, "1"); } catch { /* no storage: it may show again */ }
}

function tried() {
  try { return new Set(JSON.parse(localStorage.getItem(TRIED_KEY) || "[]")); } catch { return new Set(); }
}
/** Never look for a picture for this card by itself again on this device (none found, or its picture was taken off). */
export function noteTried(uid) {
  const set = tried();
  set.add(uid);
  try { localStorage.setItem(TRIED_KEY, JSON.stringify([...set].slice(-TRIED_MAX))); } catch { /* full: forget */ }
}

/** The cards waiting to be tried again: [{id, uid}]. */
export function waiting() {
  try {
    const list = JSON.parse(localStorage.getItem(WAIT_KEY) || "[]");
    return Array.isArray(list) ? list.filter((x) => x && (x.uid || x.id)) : [];
  } catch { return []; }
}
function keepWaiting(cards) {
  const byId = new Map(waiting().map((x) => [String(x.uid || x.id), x]));
  for (const v of cards) byId.set(String(v.uid || v.id), { id: v.id, uid: v.uid });
  try { localStorage.setItem(WAIT_KEY, JSON.stringify([...byId.values()].slice(-WAIT_MAX))); } catch { /* full: forget */ }
}
function setWaiting(list) {
  try { list.length ? localStorage.setItem(WAIT_KEY, JSON.stringify(list.slice(-WAIT_MAX))) : localStorage.removeItem(WAIT_KEY); } catch { /* none */ }
}

/** Try the waiting cards again (with their state as it is now: one given a picture meanwhile is left alone). `list`
 * gives the cards (GET /vocab). Returns how many were queued. */
export async function resumeWaiting({ list = null } = {}) {
  if (!openverseOn() || !commonsOn() || worker) return 0;
  const wait = waiting();
  if (!wait.length) return 0;
  let cards;
  try { cards = await (list ? list() : import("./app.js").then((m) => m.api("/vocab"))); } catch { return 0; }
  const keys = new Set(wait.map((x) => String(x.uid || x.id)));
  const found = (cards || []).filter((v) => v && keys.has(String(v.uid || v.id)));
  const foundKeys = new Set(found.map((v) => String(v.uid || v.id)));
  setWaiting(wait.filter((x) => !foundKeys.has(String(x.uid || x.id))));  // (another language's cards stay waiting)
  return addPictures(found.filter((v) => !pictureOf(v)));
}

// ---------------------------------------------------------------- the worker

const queue = [];          // cards waiting for a picture
const seen = new Set();    // their uids (a card is queued once)
const listeners = new Set();
export const progress = { running: false, done: 0, added: 0, none: 0, total: 0, stopped: "" };

const tell = () => { for (const fn of listeners) { try { fn({ ...progress, left: queue.length }); } catch { /* a closed screen */ } } };
/** Be told how "Add pictures" is going: fn({running, done, added, none, total, left, stopped}). Returns a stop. */
export function onProgress(fn) {
  listeners.add(fn);
  fn({ ...progress, left: queue.length });
  return () => listeners.delete(fn);
}

/** Queue these cards for a picture (the ones without one, with a meaning). Returns how many were queued. */
export function addPictures(cards) {
  if (!openverseOn()) return 0;
  const want = cardsWanting(cards, tried()).filter((v) => !seen.has(v.uid || v.id));
  for (const v of want) { seen.add(v.uid || v.id); queue.push(v); }
  if (want.length) {
    if (!progress.running) Object.assign(progress, { done: 0, added: 0, none: 0, total: 0, stopped: "" });
    progress.total += want.length;
    run();
  }
  tell();
  return want.length;
}

/** Stop: the cards still waiting are let go of. */
export function stopPictures() {
  for (const v of queue.splice(0)) seen.delete(v.uid || v.id);
  progress.stopped = "stopped";
  tell();
}

/** Cards just saved (the answer of POST /vocab or /vocab/batch). */
export function cardsSaved(data) {
  if (!autoOn()) return;
  const cards = data && Array.isArray(data.cards) ? data.cards : data && typeof data === "object" ? [data] : [];
  addPictures(cards);
  if (waiting().length) resumeWaiting().catch(() => {});  // (and any that waited for the sites to come back)
}

let worker = null;
let testDeps = {};
let retryTimer = null;
/** One "try again later" at a time (the timer never keeps a program running on its own: unref, where there is one). */
function laterOnce(fn, ms) {
  if (retryTimer) clearTimeout(retryTimer);
  retryTimer = setTimeout(() => { retryTimer = null; fn(); }, ms);
  if (retryTimer && typeof retryTimer.unref === "function") retryTimer.unref();
}
/** `deps` lets the tests give their own search, saving and waiting (or _useDeps, for the runs addPictures starts). */
export function run(deps = testDeps) {
  if (worker) return worker;
  const { search = autoPictures, use = null, wait = sleep, room = () => batchRoom(store() || mem, today()), count = () => countSearch(store() || mem, today()),
          changed = () => {}, later = laterOnce } = deps;
  progress.running = true;
  progress.stopped = "";
  tell();
  worker = (async () => {
    const useResult = use || (await import("./components/cardpic.js")).useResult;
    const put = (v, result) => useResult(v, result, { pick: "auto" });
    let first = true;
    while (queue.length) {
      if (!room()) {  // (the day's searches used up: with Commons on, the rest wait for tomorrow, then go on)
        progress.stopped = "day";
        if (commonsOn()) keepWaiting(queue);
        break;
      }
      const v = queue.shift();
      if (!v) continue;
      seen.delete(v.uid || v.id);
      if (pictureOf(v)) { progress.done++; tell(); continue; }
      if (!picturable(v.meaning)) {  // (a word no photo shows: nothing asked, no wait, not one of the day's searches)
        noteTried(v.uid || v.id);
        progress.none++;
        progress.done++;
        tell();
        continue;
      }
      if (!first) await wait(BATCH_GAP_MS);  // (between two searches)
      first = false;
      if (progress.stopped === "stopped") break;  // (Stop pressed while waiting)
      try {
        count();
        const { results } = await search(searchQuery(v.meaning), { pageSize: 5, card: v });  // (the card's meaning: cardpicture.js cardSense)
        // (the first picture that fits; one the on-device checker catches gives way to the next: picturecheck.js)
        let card = null;
        for (const pick of (results || []).filter(Boolean)) {
          try { card = await put(v, pick); break; } catch (e) { if (!e || !e.unsafe) throw e; }
        }
        if (card) {
          Object.assign(v, { picture: card.picture || "" });
          progress.added++;
          changed(v, card);
          announce(v, card);
        } else {
          noteTried(v.uid || v.id);
          progress.none++;
        }
      } catch (e) {
        if (e && (e.rate || e.offline || e.down)) {  // (the sites down, slowing us, or no internet: stop, and try again later)
          queue.unshift(v);
          seen.add(v.uid || v.id);
          progress.stopped = e.rate ? "rate" : "offline";
          if (commonsOn()) {
            keepWaiting(queue);
            later(() => { resumeWaiting().catch(() => {}); }, RETRY_MS);
          }
          break;
        }
        progress.none++;
      }
      progress.done++;
      tell();
    }
    progress.running = false;
    tell();
  })().finally(() => { worker = null; });
  return worker;
}

const mem = { data: new Map(), getItem(k) { return this.data.get(k) ?? null; }, setItem(k, v) { this.data.set(k, String(v)); } };

/** A card got its picture (or lost it: ""): the screens showing it draw it (pages/vocab.js, pages/review.js listen). */
export function announce(v, card) {
  try { window.dispatchEvent(new CustomEvent("tk-card-picture", { detail: { id: v.id, uid: v.uid, picture: card.picture || "" } })); } catch { /* tests */ }
}

/** For the tests: the stand-ins every run uses. */
export function _useDeps(deps) { testDeps = deps || {}; }

/** For the tests: start again. */
export function _reset() {
  setWaiting([]);
  queue.splice(0);
  seen.clear();
  Object.assign(progress, { running: false, done: 0, added: 0, none: 0, total: 0, stopped: "" });
}
