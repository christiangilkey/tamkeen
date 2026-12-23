// "Check my pictures" (prototype "picture_review"; the owner's pick B, 2026-12-18): finds the web pictures already on
// cards that may not fit their word, for the learner to look through and tick which to remove. Nothing is ever removed
// here without that (components/picturereview.js is the screen). This file does the looking.
//
// A picture is doubted by the rules a card's own picture is chosen by (cardpicture.js pictureDoubt), so one that was
// removed is never put back by itself. Left out: the learner's own pictures, the ones they chose in the picker ("me",
// kept since 2026-12-18), and the ones they said to keep.
//
// Going gently: one card at a time, GAP_MS between two that ask Wikidata (nothing is asked of the picture sites), none
// for words it already knows. What was found is kept on this device (KEY), so a long check can stop and carry on, and a
// card is checked once. When Wikidata doesn't answer, the card is "not checked yet", never doubted; GIVE_UP of those in
// a row stop the check, to be carried on later.

import { feature } from "./prototype.js";
import { cleanMeta, doubtKnown, newVersion, pictureDoubt, pictureOf, safePicture, searchQuery } from "./cardpicture.js";
import { announce, noteTried } from "./picturebatch.js";

export const reviewOn = () => feature("card_pictures") && feature("picture_review");

const KEY = "tk_pic_review";  // {card uid: [picture version, what was found, the meaning it was checked for]}
const KEPT_MAX = 3000;
const KEEP = "keep";
const ORDER = ["idea", "title", "meaning"];  // (the surest misfits first)
export const GAP_MS = 1000;
const GIVE_UP = 3;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const idOf = (v) => String(v.uid || v.id);

let found = null;
function records() {
  if (found) return found;
  try { found = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { found = {}; }
  if (!found || typeof found !== "object" || Array.isArray(found)) found = {};
  return found;
}
function note(v, what) {
  const all = records(), id = idOf(v);
  delete all[id];
  if (what !== null) all[id] = [pictureOf(v).v, what, searchQuery(v.meaning)];
  const ids = Object.keys(all);
  for (const k of ids.slice(0, Math.max(0, ids.length - KEPT_MAX))) delete all[k];  // (the oldest go first)
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* full or none: known until the app closes */ }
}
/** What was found of this card's picture before: "", "keep" or why it is doubted; null when it wasn't checked, or the
 * picture or the meaning has changed since. */
function known(v) {
  const r = records()[idOf(v)], meta = pictureOf(v);
  return Array.isArray(r) && meta && r[0] === meta.v && r[2] === searchQuery(v.meaning) ? r[1] : null;
}

/** The cards whose picture can be checked: a web picture that is shown, not chosen by the learner. */
export const checkable = (cards) => (cards || []).filter((v) => {
  const meta = v && !v.deleted && safePicture(v);
  return !!meta && meta.src !== "own" && meta.pick !== "me";
});
/** The ones still to check. */
export const unchecked = (cards) => checkable(cards).filter((v) => known(v) === null);
/** The ones whose picture may not fit, the surest first. */
export const doubtful = (cards) => checkable(cards).map((v, i) => [ORDER.indexOf(known(v)), i, v]).filter(([k]) => k >= 0)
  .sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(([, , v]) => v);
/** The learner looked at these and wants them: not listed again. */
export function keepPictures(cards) { for (const v of cards) note(v, KEEP); }

// ---------------------------------------------------------------- the check

export const progress = { running: false, done: 0, total: 0, stopped: "" };
const listeners = new Set();
const tell = (card = null) => { for (const fn of listeners) { try { fn({ ...progress }, card); } catch { /* a closed screen */ } } };
/** Be told how the check is going: fn({running, done, total, stopped}, the card just found doubtful or null). Returns a stop. */
export function onReview(fn) {
  listeners.add(fn);
  fn({ ...progress }, null);
  return () => listeners.delete(fn);
}

let worker = null, stopping = false;
/** Check these cards' pictures (the ones not checked yet). Goes on when the screen is closed. `stopped` afterwards: ""
 * all done, "stopped" by the learner, "down" when Wikidata isn't answering. */
export function review(cards, { doubt = pictureDoubt, quick = doubtKnown, wait = sleep } = {}) {
  if (worker) return worker;
  const queue = unchecked(cards);
  stopping = false;
  Object.assign(progress, { running: true, done: 0, total: queue.length, stopped: "" });
  tell();
  worker = (async () => {
    let asked = false, silent = 0;
    for (const v of queue) {
      const ask = !quick(v);
      if (ask && asked) await wait(GAP_MS);
      else if (progress.done % 25 === 24) await wait(0);  // (many known ones in a row: let the screen draw)
      if (stopping) break;
      asked = asked || ask;
      let why = null;
      try {
        why = await doubt(v);
        silent = 0;
      } catch {
        if (++silent >= GIVE_UP) { progress.stopped = "down"; break; }
      }
      if (why !== null) { note(v, why); progress.done++; }
      tell(why ? v : null);
    }
    if (stopping) progress.stopped = "stopped";
    else if (!progress.stopped && progress.done < progress.total) progress.stopped = "down";
  })().finally(() => { worker = null; progress.running = false; tell(); });
  return worker;
}
export function stopReview() { stopping = true; }

// ---------------------------------------------------------------- taking pictures off, and back

/** Take these cards' pictures off. Returns {removed: [{card, meta, blob}], failed: how many are still there}; a picture
 * that couldn't be read first has no blob, and can't be put back. */
export async function removePictures(cards, deps = null) {
  const { pictureUrl, removePicture, read = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(); return r.blob(); } }
    = deps || (await import("./app.js"));
  const removed = [];
  let failed = 0;
  for (const v of cards) {
    const meta = pictureOf(v);
    if (!meta) continue;
    let blob = null;
    try { blob = await read(await pictureUrl(v, meta)); } catch { /* not on this device, and offline */ }
    try {
      await removePicture(v.id);
    } catch { failed++; continue; }
    note(v, null);
    noteTried(v.uid || v.id);  // (not given another by itself)
    v.picture = "";
    announce(v, { picture: "" });
    removed.push({ card: v, meta, blob });
  }
  return { removed, failed };
}

/** Put them back (still doubted, so listed again). Returns how many couldn't be. */
export async function putBack(removed, deps = null) {
  const { savePicture } = deps || (await import("./app.js"));
  let failed = 0;
  for (const { card: v, meta, blob } of removed) {
    if (!blob || pictureOf(v)) { failed++; continue; }
    try {
      // (a new version: the old file may already be gone from the learner's Drive)
      const saved = await savePicture(v.id, blob, cleanMeta({ ...meta, v: newVersion() }));
      v.picture = saved.picture || "";
      note(v, ORDER[1]);
      announce(v, saved);
    } catch { failed++; }
  }
  return failed;
}

/** For the tests: start again (what is kept on the device is read afresh). */
export function _reset() { found = null; stopping = false; Object.assign(progress, { running: false, done: 0, total: 0, stopped: "" }); }
