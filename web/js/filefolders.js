// Folders in My files (prototype "my_files_folders"): the learner's own videos, audio and lesson files, sorted into
// folders of their own. Rules only, no screen (components/myfiles.js draws it), shared by the computer, the phones and
// the web app. Kept in the synced setting `file_folders`; app/filefolders.py is the computer's twin of cleanState and
// mergeStates (tests/test_filefolders.py checks they agree).
//
// The setting: { folders: {id: folder}, places: {item key: place}, order: {folder id: spot} }
//   folder = {id, name, lang, made, updated}, or {id, gone, updated} once deleted (kept GONE_DAYS so another device
//            doesn't bring it back)
//   place  = {folder, updated}: the folder an item is in ("" = taken out of a folder, at the top level again)
//   spot   = {pos, updated}: where the learner dragged a folder to (lowest first). Folders with no spot (none dragged
//            yet in that language, or made on a device from before folders could be dragged) come after, by the date
//            they were made, oldest first (the owner's pick, 2026-12-03: "By date added until dragged").
// An item's key: its episode uid for a video or audio file, "lesson:<lesson id>" for a lesson. Each folder, each
// place and each spot is merged on its own (so a rename on one device and a drag on another both stay): the one changed last wins (mine on a tie). An item with no place, or whose folder is
// gone or unknown, shows at the top level: deleting a folder never deletes what was in it.

export const MAX_FOLDERS = 300;
export const MAX_PLACES = 6000;
export const MAX_NAME = 60;
export const GONE_DAYS = 60;
const DAY = 86400;
const ID = /^[A-Za-z0-9_-]{6,40}$/;
const KEY = /^[A-Za-z0-9:_.-]{1,80}$/;

const MAX_POS = 1e12;
const num = (v) => { const x = Number(v); return Number.isFinite(x) && x > 0 ? x : 0; };
const cleanName = (v) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, MAX_NAME);

/** A new folder id (random, like a lesson's). */
export function newFolderId() {
  const b = new Uint8Array(8);
  globalThis.crypto.getRandomValues(b);
  return [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
}

/** The key a lesson is kept under. */
export const lessonKey = (id) => `lesson:${id}`;
/** The key an item is kept under: a key as it is, an episode by its uid (on the phones its id is its uid). */
export const itemKey = (x) => (typeof x === "string" ? x : String((x && (x.key || x.uid || x.id)) || ""));

function cleanFolder(f) {
  if (!f || typeof f !== "object" || !ID.test(String(f.id || ""))) return null;
  const id = String(f.id);
  if (num(f.gone)) return { id, gone: num(f.gone), updated: num(f.updated) || num(f.gone) };
  const name = cleanName(f.name);
  if (!name) return null;
  return { id, name, lang: String(f.lang || "").slice(0, 12), made: num(f.made), updated: num(f.updated) };
}

function cleanPlace(p) {
  if (!p || typeof p !== "object") return null;
  const folder = String(p.folder || "");
  if (folder && !ID.test(folder)) return null;
  return { folder, updated: num(p.updated) };
}

function cleanSpot(o) {
  if (!o || typeof o !== "object") return null;
  const pos = Number(o.pos);
  if (typeof o.pos === "boolean" || o.pos === null || o.pos === "" || !Number.isFinite(pos) || Math.abs(pos) > MAX_POS) return null;
  return { pos, updated: num(o.updated) };
}

/** The setting as kept: good folders (the newest MAX_FOLDERS) and places (the newest MAX_PLACES). A place in a folder
 *  deleted after it was put there is dropped: the item is at the top level again; so is the spot of a folder that is
 *  gone or unknown. */
export function cleanState(raw) {
  let obj = raw;
  if (typeof raw === "string") { try { obj = JSON.parse(raw); } catch { obj = {}; } }
  const out = { folders: {}, places: {}, order: {} };
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return out;
  const fs = obj.folders && typeof obj.folders === "object" && !Array.isArray(obj.folders) ? Object.values(obj.folders) : [];
  const folders = fs.map(cleanFolder).filter(Boolean).sort((a, b) => b.updated - a.updated || (a.id < b.id ? -1 : 1)).slice(0, MAX_FOLDERS);
  for (const f of folders) out.folders[f.id] = f;
  const ps = obj.places && typeof obj.places === "object" && !Array.isArray(obj.places) ? Object.entries(obj.places) : [];
  const places = [];
  for (const [key, p] of ps) {
    if (!KEY.test(key)) continue;
    const c = cleanPlace(p);
    if (!c) continue;
    const f = c.folder ? out.folders[c.folder] : null;
    if (f && f.gone && f.gone >= c.updated) continue;
    places.push([key, c]);
  }
  places.sort((a, b) => b[1].updated - a[1].updated || (a[0] < b[0] ? -1 : 1));
  for (const [key, c] of places.slice(0, MAX_PLACES)) out.places[key] = c;
  const os = obj.order && typeof obj.order === "object" && !Array.isArray(obj.order) ? Object.entries(obj.order) : [];
  for (const [id, o] of os.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))) {
    const f = out.folders[id];
    const c = f && !f.gone ? cleanSpot(o) : null;
    if (c) out.order[id] = c;
  }
  return out;
}

/** Two devices' folders put together: each folder and each place, the one changed last wins (mine on a tie); deleted
 *  folders are forgotten after GONE_DAYS. (app/filefolders.py merge_state, twin.) */
export function mergeStates(mine, theirs, now = Date.now() / 1000) {
  const a = cleanState(mine), b = cleanState(theirs);
  const folders = { ...a.folders }, places = { ...a.places }, order = { ...a.order };
  for (const [id, f] of Object.entries(b.folders)) if (!folders[id] || f.updated > folders[id].updated) folders[id] = f;
  for (const [k, p] of Object.entries(b.places)) if (!places[k] || p.updated > places[k].updated) places[k] = p;
  for (const [id, o] of Object.entries(b.order)) if (!order[id] || o.updated > order[id].updated) order[id] = o;
  for (const [id, f] of Object.entries(folders)) if (f.gone && now - f.gone > GONE_DAYS * DAY) delete folders[id];
  return cleanState({ folders, places, order });
}

// ---------- reading it ----------

const byDate = (a, b) => a.made - b.made
  || a.name.localeCompare(b.name, undefined, { sensitivity: "base", numeric: true }) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/** The folders for a language (and those with none): the ones dragged into place first, in the learner's order, then
 *  the rest by the date they were made, oldest first (so all by date added until the first drag). */
export function liveFolders(state, lang = "") {
  const s = cleanState(state);
  const spot = (f) => (s.order[f.id] ? s.order[f.id].pos : null);
  return Object.values(s.folders).filter((f) => !f.gone && (!lang || !f.lang || f.lang === lang))
    .sort((a, b) => {
      const pa = spot(a), pb = spot(b);
      if (pa !== null && pb !== null) return pa - pb || byDate(a, b);
      if (pa !== null || pb !== null) return pa !== null ? -1 : 1;
      return byDate(a, b);
    });
}

/** The folder an item is in ("" = the top level: no place, or its folder is gone or unknown). */
export function folderOf(state, key) {
  const s = cleanState(state);
  const p = s.places[key];
  const f = p && p.folder ? s.folders[p.folder] : null;
  return f && !f.gone ? f.id : "";
}

/** Only the items in `folder` ("" = those in no folder). `keyOf` gives an item's key. */
export function inFolder(state, items, folder, keyOf = itemKey) {
  const s = cleanState(state);
  return items.filter((it) => folderOf(s, keyOf(it)) === folder);
}

/** How many of `items` are in each folder: {folder id: n}, and "" for the top level. */
export function countByFolder(state, items, keyOf = itemKey) {
  const s = cleanState(state);
  const out = {};
  for (const it of items) { const f = folderOf(s, keyOf(it)); out[f] = (out[f] || 0) + 1; }
  return out;
}

// ---------- changing it (each returns the new state; `now` in seconds) ----------

const bump = (prev, now) => Math.max(now, num(prev) + 0.001);

/** A new folder. Throws on an empty name. Once the learner has dragged folders into an order of their own (in this
 *  language), a new one goes at the end of it. */
export function makeFolder(state, { id = newFolderId(), name, lang = "" }, now = Date.now() / 1000) {
  const n = cleanName(name);
  if (!n) throw new Error("no name");
  const s = cleanState(state);
  const f = cleanFolder({ id, name: n, lang, made: now, updated: bump(s.folders[id] && s.folders[id].updated, now) });
  if (!f) throw new Error("bad folder");
  const placed = liveFolders(s, lang).filter((x) => s.order[x.id]).map((x) => s.order[x.id].pos);
  const order = placed.length ? { ...s.order, [f.id]: { pos: Math.max(...placed) + 1, updated: f.updated } } : s.order;
  return cleanState({ ...s, folders: { ...s.folders, [f.id]: f }, order });
}

/** Drag a folder into the learner's own order: put `id` just before `before` (a folder id; "" = at the end) among the
 *  folders of `lang`. The first drag gives every folder there a spot (in the order they showed); after that
 *  only the moved folder changes (halfway between its new neighbours), unless the gap is too small: then all of them
 *  are numbered again. */
export function moveFolder(state, id, before = "", lang = "", now = Date.now() / 1000) {
  const s = cleanState(state);
  const shown = liveFolders(s, lang);
  const me = shown.find((f) => f.id === id);
  if (!me || before === id) return s;
  const rest = shown.filter((f) => f.id !== id);
  let at = before ? rest.findIndex((f) => f.id === before) : rest.length;
  if (at < 0) at = rest.length;
  const list = [...rest.slice(0, at), me, ...rest.slice(at)];
  if (list.every((f, i) => f.id === shown[i].id)) return s; // (dropped where it was)
  const order = { ...s.order };
  const pos = (f) => (order[f.id] ? order[f.id].pos : null);
  const prev = list[at - 1], next = list[at + 1];
  const lo = prev ? pos(prev) : null, hi = next ? pos(next) : null;
  const tidy = rest.every((f) => pos(f) !== null);
  let p = null;
  if (tidy) {
    if (lo !== null && hi !== null) p = hi - lo > 1e-6 ? (lo + hi) / 2 : null;
    else if (lo !== null) p = lo + 1;
    else if (hi !== null) p = hi - 1;
    else p = 1;
  }
  if (p !== null && Math.abs(p) < MAX_POS) {
    order[id] = { pos: p, updated: bump(order[id] && order[id].updated, now) };
  } else {
    list.forEach((f, i) => { order[f.id] = { pos: i + 1, updated: bump(order[f.id] && order[f.id].updated, now) }; });
  }
  return cleanState({ ...s, order });
}

export function renameFolder(state, id, name, now = Date.now() / 1000) {
  const n = cleanName(name);
  const s = cleanState(state);
  const f = s.folders[id];
  if (!n || !f || f.gone) return s;
  return cleanState({ ...s, folders: { ...s.folders, [id]: { ...f, name: n, updated: bump(f.updated, now) } } });
}

/** Delete a folder. What was in it stays, at the top level. */
export function dropFolder(state, id, now = Date.now() / 1000) {
  const s = cleanState(state);
  const f = s.folders[id];
  if (!f || f.gone) return s;
  const t = bump(f.updated, now);
  return cleanState({ ...s, folders: { ...s.folders, [id]: { id, gone: t, updated: t } } });
}

/** Put an item in a folder ("" = take it out, to the top level). A folder that is gone or unknown counts as "". */
export function placeItem(state, key, folder, now = Date.now() / 1000) {
  const s = cleanState(state);
  if (!KEY.test(String(key || ""))) return s;
  const f = folder ? s.folders[folder] : null;
  const to = f && !f.gone ? f.id : "";
  const prev = s.places[key];
  if (!prev && !to) return s; // (already at the top level)
  return cleanState({ ...s, places: { ...s.places, [key]: { folder: to, updated: bump(prev && prev.updated, now) } } });
}
