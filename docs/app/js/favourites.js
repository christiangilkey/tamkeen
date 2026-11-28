// Favourites (prototype "favourites"; the owner, 2026-11-28: "I should be able to mark some of the reels as my favorites
// as well and have those in a separate favorites folder. Same with podcasts, videos, books, all that stuff, and files").
// Anything in the Library can be one: a reel, a YouTube video, a podcast episode, a book or audiobook chapter, a
// Netflix title, a webpage, the user's own files and lessons. Each is marked by its id on this device, with when the
// mark was last changed, so taking one out travels to the other devices too (a mark of 0 is kept for that).
//
// Kept in this browser like watched.js and progress.js keep theirs, and shared with the user's other devices the same
// way: what changes is noted (noteChanged) and sent by listensync.js, as "fav" and "fts" on the item's record, which
// the app keeps by the episode's uid and syncs through the user's own Google Drive (app/listening.py). Nothing goes
// to Tamkeen's online service. Shared by the desktop app, the phones and the web app.

import { noteChanged } from "./progress.js";

const KEY = "favourites";               // {id: {fav: 1 | 0, fts: ms}}
export const EVENT = "tamkeen:favourites"; // said on `window` when a mark changes (here or from another device)
export const KEPT = 20000;              // the newest this many marks are remembered

function load() {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) || "{}");
    return all && typeof all === "object" && !Array.isArray(all) ? all : {};
  } catch { return {}; }
}
function store(all) {
  const keys = Object.keys(all);
  if (keys.length > KEPT) keys.sort((a, b) => (all[a].fts || 0) - (all[b].fts || 0)).slice(0, keys.length - KEPT).forEach((k) => delete all[k]);
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* storage unavailable */ }
}
function said() {
  try { window.dispatchEvent(new CustomEvent(EVENT)); } catch { /* no window (tests) */ }
}

/** Is item `id` a favourite? */
export const isFavourite = (id) => !!(load()[String(id)] || {}).fav;

/** The favourites' ids, the one marked last first. */
export function favouriteIds() {
  const all = load();
  return Object.keys(all).filter((k) => all[k].fav).sort((a, b) => (all[b].fts || 0) - (all[a].fts || 0));
}

/** The ids of everything ever marked or taken out (for listensync.js's first full send). */
export const markedIds = () => Object.keys(load());

/** Item `id`'s mark, {fav, fts}, or null when it was never marked (listensync.js puts it on the item's record). */
export function markOf(id) {
  const m = load()[String(id)];
  return m && m.fts > 0 ? { fav: m.fav ? 1 : 0, fts: m.fts } : null;
}

/** Mark item `id` a favourite (`on`) or take it out. Returns `on`. */
export function setFavourite(id, on) {
  const key = String(id);
  const all = load();
  const prev = all[key];
  if (prev && !!prev.fav === !!on) return !!on;
  // (later than the mark before it, even if this device's clock is behind the one that made it)
  all[key] = { fav: on ? 1 : 0, fts: Math.max(Date.now(), ((prev && prev.fts) || 0) + 1) };
  store(all);
  noteChanged(key);
  said();
  return !!on;
}

/** Mark or unmark item `id`, whichever it isn't. Returns whether it is a favourite now. */
export const toggleFavourite = (id) => setFavourite(id, !isFavourite(id));

/** Take in the marks another device made ({id, fav, fts}, from listensync.js): each one replaces this device's when it
 *  was made later there. Not noted as changed here, so not sent back. Returns how many changed. */
export function takeFavourites(items) {
  const all = load();
  let n = 0, kept = 0;
  for (const item of items || []) {
    if (!item || item.id == null || !(Number(item.fts) > 0)) continue;
    const key = String(item.id);
    const prev = all[key];
    if (prev && (prev.fts || 0) >= item.fts) continue;
    const fav = item.fav === 1 || item.fav === true ? 1 : 0;
    all[key] = { fav, fts: Number(item.fts) }; // (a mark taken out elsewhere is kept too, so an older one can't return)
    kept++;
    if (!!(prev && prev.fav) !== !!fav) n++;
  }
  if (kept) store(all);
  if (n) said();
  return n;
}
