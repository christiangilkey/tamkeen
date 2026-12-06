// Which videos have been watched to the end on this device (YouTube videos and Instagram reels), for the
// "Watched" label in the brand's purple at the top right of their picture in the Library and on the Reels
// page (the owner's wish), and everything else finished (a podcast to its end, a page or book read). Kept in this
// browser, and shared with the user's other devices like progress.js (listensync.js). Shared by the desktop app,
// the phone and the web app.
//
// Marked by hand too (prototype "mark_watched"; the owner, 2026-11-28: "mark videos, reels, and podcasts as watched
// manually as well, so that way it goes down to the bottom of my list"): the hold menu's Mark as watched
// (components/itemmenu.js) calls markWatched, and Mark as not watched calls unmarkWatched. For the other devices to
// learn which came last, each keeps its time: `watchedAt` (when it was finished or marked) and `unwatched` (when it
// was marked as not watched), sent as the record's done / undone (app/listening.py).

import { noteChanged } from "./progress.js";

const KEY = "watched";
const OLD_REELS = "reels:watched";  // the Reels page's own list before this one (taken over the first time)
const AT = "watchedAt";             // {id: ms} when each was finished or marked (since 2026-11-28; older ones have none)
const UN = "unwatched";             // {id: ms} when each was marked as not watched
export const KEPT = 20000;                 // the newest this many are remembered (finished on any device: they add up)

function load() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || "null");
    if (Array.isArray(list)) return list.map(String);
    const old = JSON.parse(localStorage.getItem(OLD_REELS) || "[]");
    const taken = Array.isArray(old) ? old.map(String) : [];
    localStorage.setItem(KEY, JSON.stringify(taken));
    return taken;
  } catch { return []; }
}
function loadMap(key) {
  try { const m = JSON.parse(localStorage.getItem(key) || "{}"); return m && typeof m === "object" && !Array.isArray(m) ? m : {}; } catch { return {}; }
}
function storeMap(key, m) {
  const keys = Object.keys(m);
  if (keys.length > KEPT) keys.sort((a, b) => m[a] - m[b]).slice(0, keys.length - KEPT).forEach((k) => delete m[k]);
  try { localStorage.setItem(key, JSON.stringify(m)); } catch { /* storage unavailable */ }
}
function storeList(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(-KEPT))); } catch { /* storage unavailable */ }
}

/** The ids of the episodes watched to the end, as a Set (read it once for a whole list). Its `undone` is a Map of
 *  those marked as not watched, id -> when (libsort.js stateOf: one played to its end then marked so isn't finished). */
export function watchedIds() {
  const set = new Set(load());
  set.undone = new Map(Object.entries(loadMap(UN)).map(([k, v]) => [k, Number(v) || 0]));
  return set;
}

/** Note that episode `id` was watched to the end (or marked as watched by hand). */
export function markWatched(id) {
  const key = String(id);
  const list = load();
  const at = loadMap(AT);
  if (list[list.length - 1] === key && at[key]) return;
  // (later than its "not watched" mark, even if this device's clock is behind the one that made it)
  at[key] = Math.max(Date.now(), (Number(loadMap(UN)[key]) || 0) + 1);
  storeMap(AT, at);
  storeList([...list.filter((x) => x !== key), key]);
  noteChanged(key);
}

/** Mark episode `id` as not watched (the hold menu's Mark as not watched): it goes back among the unfinished, here and,
 *  through the sync, on the other devices. */
export function unmarkWatched(id) {
  const key = String(id);
  const un = loadMap(UN);
  un[key] = Math.max(Date.now(), (Number(loadMap(AT)[key]) || 0) + 1);
  storeMap(UN, un);
  storeList(load().filter((x) => x !== key));
  noteChanged(key);
}

/** Item `id`'s times for the sync record (listensync.js): {done: when finished or marked (0 if unknown), undone: when
 *  marked as not watched (0 if never)}. */
export function watchTimes(id) {
  const key = String(id);
  return { done: Number(loadMap(AT)[key]) || 0, undone: Number(loadMap(UN)[key]) || 0 };
}

/** The ids ever marked as not watched (for listensync.js's first full send). */
export const unwatchedIds = () => Object.keys(loadMap(UN));

/** Note these finished on another device (listensync.js): not noted as changed here, so not sent back. Returns how
 *  many were new here. */
export function takeWatched(ids) {
  const list = load();
  const have = new Set(list);
  const fresh = [...new Set((ids || []).map(String))].filter((x) => !have.has(x));
  if (!fresh.length) return 0;
  try { localStorage.setItem(KEY, JSON.stringify([...fresh, ...list].slice(-KEPT))); } catch { /* storage unavailable */ }
  return fresh.length;
}

/** Take in what the other devices did ({id, done, undone} records, listensync.js): finished where done is the later,
 *  not finished where undone is, unless this device's own mark is later still. Not noted as changed here. Returns how
 *  many changed here. */
export function takeWatchMarks(items) {
  let list = load();
  const have = new Set(list);
  const at = loadMap(AT), un = loadMap(UN);
  const fresh = [];
  let n = 0, touched = false;
  for (const item of items || []) {
    if (!item || item.id == null) continue;
    const key = String(item.id);
    const done = Number(item.done) || 0, undone = Number(item.undone) || 0;
    if (done > undone) {
      if (have.has(key) || (Number(un[key]) || 0) >= done) continue; // (here already, or marked not watched here since)
      fresh.push(key); have.add(key);
      if ((Number(at[key]) || 0) < done) { at[key] = done; touched = true; }
      n++;
    } else if (undone > 0) {
      if ((Number(un[key]) || 0) < undone) { un[key] = undone; touched = true; }
      if (have.has(key) && (Number(at[key]) || 0) < undone) { have.delete(key); list = list.filter((x) => x !== key); n++; }
    }
  }
  if (fresh.length || n) storeList([...fresh, ...list]);
  if (touched) { storeMap(AT, at); storeMap(UN, un); }
  return n;
}

/** Has playback at `t` seconds reached the end of something `dur` seconds long? Its last 5%, but never more
 * than the last 20 seconds nor less than the last 2 (the end credits of a long video, a reel's last words). */
export const atEnd = (t, dur) => dur > 0 && t >= dur - Math.min(20, Math.max(2, dur * 0.05));

/** The label on a watched video's picture (put inside a `.thumb` with the picture). */
export const watchedPill = () => `<span class="watched-pill">Watched</span>`;
