// Folders in My files (prototype "my_files_folders"): the learner's own videos, audio and lesson files, sorted into
// folders of their own. Rules only, no screen (components/myfiles.js draws it), shared by the computer, the phones and
// the web app. Kept in the synced setting `file_folders`; app/filefolders.py is the computer's twin of cleanState and
// mergeStates (tests/test_filefolders.py checks they agree).
//
// The setting: { folders: {id: folder}, places: {item key: place}, order: {folder id: spot}, sort: {by, updated} }
//   folder = {id, name, lang, made, updated}, or {id, gone, updated} once deleted (kept GONE_DAYS so another device
//            doesn't bring it back)
//   place  = {folder, updated}: the folder an item is in ("" = taken out of a folder, at the top level again). A folder
//            inside another folder has a place too, under the key "folder:<its id>" (the owner's pick 6, 2026-12-04:
//            folders in folders), so moving a folder and renaming it on two devices both stay.
//   spot   = {pos, updated}: where the learner dragged a folder to (lowest first), used when sorting by My order.
//            Folders with no spot (none dragged yet there, or made on a device from before folders could be dragged)
//            come after, newest first.
//   sort   = {by, updated}: how folders and files are sorted, "new" (Newest first, the start), "az" (A to Z) or "mine"
//            (My order: the folders as dragged, files newest first). Dragging a folder switches to "mine"; the spots
//            stay when another order is picked (the owner's picks 8-10, 2026-12-04).
// An item's key: its episode uid for a video or audio file, "lesson:<lesson id>" for a lesson, "folder:<id>" for a folder. Each folder, each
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
export const SORTS = ["new", "az", "mine"];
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
/** The key a folder's own place (the folder it is in) is kept under. */
export const folderKey = (id) => `folder:${id}`;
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

function cleanSort(o) {
  const by = o && typeof o === "object" && SORTS.includes(o.by) ? o.by : "new";
  return { by, updated: by === "new" && !(o && o.by === "new") ? 0 : num(o && o.updated) };
}

/** The setting as kept: good folders (the newest MAX_FOLDERS) and places (the newest MAX_PLACES). A place in a folder
 *  deleted after it was put there is dropped: the item is at the top level again; so is the spot of a folder that is
 *  gone or unknown. */
export function cleanState(raw) {
  let obj = raw;
  if (typeof raw === "string") { try { obj = JSON.parse(raw); } catch { obj = {}; } }
  const out = { folders: {}, places: {}, order: {}, sort: cleanSort(null) };
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return out;
  out.sort = cleanSort(obj.sort);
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
    if (key.startsWith("folder:")) { // (a folder's own place: dropped once that folder is gone or unknown)
      const me = out.folders[key.slice(7)];
      if (!me || me.gone) continue;
    }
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
  const sort = b.sort.updated > a.sort.updated ? b.sort : a.sort;
  return cleanState({ folders, places, order, sort });
}

// ---------- reading it ----------

const byId = (a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
/** Two names compared as people read them: no case, numbers in order (Unit 2 before Unit 10). */
export const nameOrder = (a, b) => String(a).localeCompare(String(b), undefined, { sensitivity: "base", numeric: true });
const byNew = (a, b) => b.made - a.made || nameOrder(a.name, b.name) || byId(a, b);
const byName = (a, b) => nameOrder(a.name, b.name) || b.made - a.made || byId(a, b);

/** Each live folder's parent as shown ({folder id: parent id}, "" = My files itself). A parent that is gone or unknown
 *  counts as "". If two devices made a loop (A put in B on one, B in A on the other), the folder with the lowest id in
 *  it comes out to the top, the same on every device. */
export function folderParents(state) {
  const s = cleanState(state);
  const out = {};
  for (const f of Object.values(s.folders)) {
    if (f.gone) continue;
    const p = s.places[folderKey(f.id)];
    const to = p ? p.folder : "";
    out[f.id] = to && to !== f.id && s.folders[to] && !s.folders[to].gone ? to : "";
  }
  for (const id of Object.keys(out).sort()) {
    const seen = [];
    let at = id;
    while (at && !seen.includes(at)) { seen.push(at); at = out[at]; }
    if (at) out[seen.slice(seen.indexOf(at)).sort()[0]] = ""; // (a loop: its lowest id is taken out of it)
  }
  return out;
}

/** The folders that `id` holds, at any depth (not `id` itself). */
export function foldersInside(state, id) {
  const parents = folderParents(state);
  const out = new Set();
  let grew = true;
  while (grew) {
    grew = false;
    for (const [f, p] of Object.entries(parents)) if ((p === id || out.has(p)) && !out.has(f)) { out.add(f); grew = true; }
  }
  return out;
}

/** The folders for a language (and those with none), in the order chosen (`by`, or the setting's): newest first, A to
 *  Z, or My order (the dragged ones in the learner's order, then the rest newest first). `under`: only the folders
 *  directly in that folder ("" = at the top of My files); left out, every folder. */
export function liveFolders(state, lang = "", under, by) {
  const s = cleanState(state);
  const how = SORTS.includes(by) ? by : s.sort.by;
  const spot = (f) => (s.order[f.id] ? s.order[f.id].pos : null);
  const parents = under === undefined ? null : folderParents(s);
  return Object.values(s.folders).filter((f) => !f.gone && (!lang || !f.lang || f.lang === lang) && (!parents || parents[f.id] === under))
    .sort((a, b) => {
      if (how === "az") return byName(a, b);
      if (how === "new") return byNew(a, b);
      const pa = spot(a), pb = spot(b);
      if (pa !== null && pb !== null) return pa - pb || byNew(a, b);
      if (pa !== null || pb !== null) return pa !== null ? -1 : 1;
      return byNew(a, b);
    });
}

/** The path to a folder, from the top: [the outermost folder, …, the folder itself]. */
export function folderPath(state, id) {
  const s = cleanState(state);
  const parents = folderParents(s);
  const out = [];
  for (let at = id; at && s.folders[at] && !s.folders[at].gone && !out.some((f) => f.id === at); at = parents[at]) out.unshift(s.folders[at]);
  return out;
}

/** Every folder of a language as a tree, for the Move lists: [{folder, depth}], each folder followed by the folders in
 *  it, every level in the order chosen. `skip`: a folder left out with all that is in it (a folder can't go into itself). */
export function folderTree(state, lang = "", skip = "") {
  const s = cleanState(state);
  const out = [];
  const walk = (under, depth) => {
    for (const f of liveFolders(s, lang, under)) {
      if (f.id === skip || out.some((o) => o.folder.id === f.id)) continue;
      out.push({ folder: f, depth });
      walk(f.id, depth + 1);
    }
  };
  walk("", 0);
  return out;
}

/** How the folders and files are sorted now: "new", "az" or "mine". */
export const sortOf = (state) => cleanState(state).sort.by;

/** Pick how the folders and files are sorted (kept on every device). The learner's own order stays for "mine". */
export function setSort(state, by, now = Date.now() / 1000) {
  const s = cleanState(state);
  if (!SORTS.includes(by) || by === s.sort.by) return s;
  return cleanState({ ...s, sort: { by, updated: bump(s.sort.updated, now) } });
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

/** A new folder, in `parent` ("" = at the top of My files; a folder that is gone or unknown counts as ""). Throws on an
 *  empty name. Once the learner has dragged the folders there into an order of their own, a new one goes at the end. */
export function makeFolder(state, { id = newFolderId(), name, lang = "", parent = "" }, now = Date.now() / 1000) {
  const n = cleanName(name);
  if (!n) throw new Error("no name");
  const s = cleanState(state);
  const f = cleanFolder({ id, name: n, lang, made: now, updated: bump(s.folders[id] && s.folders[id].updated, now) });
  if (!f) throw new Error("bad folder");
  const host = parent && s.folders[parent] && !s.folders[parent].gone && parent !== f.id ? parent : "";
  const placed = liveFolders(s, lang, host).filter((x) => s.order[x.id]).map((x) => s.order[x.id].pos);
  const order = placed.length ? { ...s.order, [f.id]: { pos: Math.max(...placed) + 1, updated: f.updated } } : s.order;
  const places = host ? { ...s.places, [folderKey(f.id)]: { folder: host, updated: f.updated } } : s.places;
  return cleanState({ ...s, folders: { ...s.folders, [f.id]: f }, places, order });
}

/** Put a folder inside another folder ("" = back at the top of My files). Never into itself or a folder it holds. */
export function nestFolder(state, id, into, now = Date.now() / 1000) {
  const s = cleanState(state);
  const f = s.folders[id];
  if (!f || f.gone) return s;
  const to = into && s.folders[into] && !s.folders[into].gone ? into : "";
  if (to && (to === id || foldersInside(s, id).has(to))) return s;
  if ((folderParents(s)[id] || "") === to) return s;
  const prev = s.places[folderKey(id)];
  // It goes at the end of the folders there. (Its spot from where it was must not stay: a spot is never taken away,
  // or another device's copy would bring it back. So where none has a spot yet, they all get one, in the order shown.)
  const there = liveFolders(s, f.lang, to);
  const order = { ...s.order };
  const spot = (x, pos) => { order[x] = { pos, updated: bump(order[x] && order[x].updated, now) }; };
  if (there.some((x) => s.order[x.id])) spot(id, Math.max(...there.filter((x) => s.order[x.id]).map((x) => s.order[x.id].pos)) + 1);
  else { there.forEach((x, i) => spot(x.id, i + 1)); spot(id, there.length + 1); }
  return cleanState({ ...s, order, places: { ...s.places, [folderKey(id)]: { folder: to, updated: bump(prev && prev.updated, now) } } });
}

/** Drag a folder into the learner's own order: put `id` just before `before` (a folder id; "" = at the end) among the
 *  folders beside it, as they show now. It switches the sort to My order (the owner's pick 8). Dragged while sorted
 *  another way, or the first drag there, every folder there gets a spot in the order they showed; after that only the
 *  moved folder changes (halfway between its new neighbours), unless the gap is too small: then all are numbered again. */
export function moveFolder(state, id, before = "", lang = "", now = Date.now() / 1000) {
  const s = cleanState(state);
  const shown = liveFolders(s, lang, folderParents(s)[id] || ""); // (the folders beside it, in the same folder)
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
  const mine = s.sort.by === "mine";
  const tidy = mine && rest.every((f) => pos(f) !== null);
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
  return cleanState({ ...s, order, sort: mine ? s.sort : { by: "mine", updated: bump(s.sort.updated, now) } });
}

export function renameFolder(state, id, name, now = Date.now() / 1000) {
  const n = cleanName(name);
  const s = cleanState(state);
  const f = s.folders[id];
  if (!n || !f || f.gone) return s;
  return cleanState({ ...s, folders: { ...s.folders, [id]: { ...f, name: n, updated: bump(f.updated, now) } } });
}

/** Delete a folder. Everything in it moves up one level, into the folder it was in (or the top of My files): its files,
 *  and its folders with all that is in them (the owner's picks 5 and 14, 2026-12-04). Nothing else is deleted. */
export function dropFolder(state, id, now = Date.now() / 1000) {
  let s = cleanState(state);
  const f = s.folders[id];
  if (!f || f.gone) return s;
  const up = folderParents(s)[id] || "";
  for (const child of liveFolders(s, "", id)) s = nestFolder(s, child.id, up, now);
  for (const [key, p] of Object.entries(s.places)) if (p.folder === id && !key.startsWith("folder:")) s = placeItem(s, key, up, now);
  const t = bump(s.folders[id].updated, now);
  return cleanState({ ...s, folders: { ...s.folders, [id]: { id, gone: t, updated: t } } });
}

/** What deleting a folder would move: how many folders and things are directly in it, and where they would go.
 *  `view` counts as the folder's row does (My files: "1 thing"): `counts` ({folder id: things shown in it}, from
 *  countByFolder over the files that still exist) and `lang` (only that language's folders). Without it, every place
 *  on record counts, a file since removed or another language's included, so the question could say "2 things" under
 *  rows that add up to 1 (Temkeen Main Chat, 2026-12-10). */
export function dropPreview(state, id, { counts = null, lang = "" } = {}) {
  const s = cleanState(state);
  const up = folderParents(s)[id] || "";
  const folders = liveFolders(s, lang, id).length;
  const things = counts ? Math.max(0, Number(counts[id]) || 0)
    : Object.entries(s.places).filter(([key, p]) => p.folder === id && !key.startsWith("folder:")).length;
  return { folders, things, to: up, toName: up && s.folders[up] ? s.folders[up].name : "" };
}

/** Delete several folders at once (prototype folder_select, the owner, 2026-12-07): each as dropFolder, one after
 *  another, so what is in each moves up one level. */
export function dropFolders(state, ids, now = Date.now() / 1000) {
  let s = cleanState(state);
  for (const id of [...new Set(ids || [])]) s = dropFolder(s, id, now);
  return s;
}

/** What deleting several folders would move, all told: {folders, things} directly in them, and where they go (the
 *  folder they are in; the folders picked together are side by side, so it is the same for each). */
export function dropManyPreview(state, ids, view = {}) {
  const out = { folders: 0, things: 0, to: "", toName: "" };
  for (const id of [...new Set(ids || [])]) {
    const p = dropPreview(state, id, view);
    out.folders += p.folders;
    out.things += p.things;
    out.to = p.to;
    out.toName = p.toName;
  }
  return out;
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
