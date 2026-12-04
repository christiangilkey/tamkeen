// My files with folders (prototype "my_files_folders"): the learner's own videos, audio and lesson files together in
// Library → My files, sorted into folders of their own. This file draws the folders (the rows at the top of the list,
// the open folder's heading, the "Move to a folder" sheet) and keeps the setting `file_folders` (filefolders.js has the
// rules); pages/library.js draws the things themselves with the Library's own cards, so every action on them stays.
// Shared by the computer, the phones and the web app.

import { api, h, saveSettings, state, toast } from "../app.js";
import { t } from "../i18n.js";
import { icon } from "../icons.js";
import { askName, confirmBox, openModal } from "./modal.js";
import { cleanState, dropFolder, liveFolders, makeFolder, moveFolder, placeItem, renameFolder } from "../filefolders.js";

export const FOLDERS_KEY = "file_folders";
/** Sent on window when the folders change (here, or from another device on a phone). */
export const FOLDERS_EVENT = "tamkeen:filefolders";

const settings = () => (state.status && state.status.settings) || {};

/** The setting as kept now (asked of the app, so a sync's changes count). Never throws. */
export async function readFolders() {
  try {
    const s = await api("/settings");
    if (state.status && state.status.settings) state.status.settings[FOLDERS_KEY] = s[FOLDERS_KEY];
    return cleanState(s[FOLDERS_KEY]);
  } catch { return cleanState(settings()[FOLDERS_KEY]); }
}

async function writeFolders(next) {
  // (the computer merges it with what is kept, folder by folder; a phone keeps it and syncs it soon after)
  const out = await saveSettings({ [FOLDERS_KEY]: next });
  const kept = cleanState((out && out[FOLDERS_KEY]) || next);
  if (state.status && state.status.settings) state.status.settings[FOLDERS_KEY] = kept;
  try { window.dispatchEvent(new CustomEvent(FOLDERS_EVENT)); } catch { /* no window */ }
  return kept;
}

/** Ask for a name and make a folder. Resolves to its id, or "" if no name was given. */
export async function newFolder(lang) {
  const name = (await askName(t("New folder"), t("Folder name"), { ok: t("Make the folder") })).trim();
  if (!name) return "";
  const before = await readFolders();
  const next = makeFolder(before, { name, lang });
  const made = Object.keys(next.folders).find((id) => !before.folders[id]);
  await writeFolders(next);
  return made || "";
}

export async function renameFolderAsk(folder) {
  const name = (await askName(t("Rename the folder"), t("Folder name"), { value: folder.name, ok: t("Rename") })).trim();
  if (!name || name === folder.name) return false;
  await writeFolders(renameFolder(await readFolders(), folder.id, name));
  return true;
}

/** Delete a folder after asking. What was in it stays in My files, out of any folder. */
export async function deleteFolderAsk(folder, count = 0) {
  const text = count === 1 ? t("The 1 thing in it stays in My files, out of any folder.")
    : count ? t("The {0} things in it stay in My files, out of any folder.", count) : t("It's empty.");
  if (!(await confirmBox(t("Delete the folder “{0}”?", folder.name), text, { ok: t("Delete the folder"), danger: true }))) return false;
  await writeFolders(dropFolder(await readFolders(), folder.id));
  return true;
}

/** Put the item with this key in a folder ("" = out of any folder). */
export async function moveTo(key, folder) {
  await writeFolders(placeItem(await readFolders(), key, folder));
}

/** The sheet for moving one thing: "Not in a folder", each folder (the one it is in ticked) and "New folder".
 *  Resolves once moved (or closed). */
export async function openMoveSheet(key, title, lang, now = "") {
  const folders = liveFolders(await readFolders(), lang);
  return new Promise((resolve) => {
    const box = openModal({ title: t("Move to a folder"), onClose: () => resolve() });
    const what = h(`<p class="muted mf-what" dir="auto"></p>`);
    what.textContent = title || "";
    const list = h(`<div class="mf-pick" role="list"></div>`);
    const row = (label, ico, on, run) => {
      const b = h(`<button type="button" class="mf-pick-row${on ? " on" : ""}" role="listitem" aria-current="${on}">${icon(ico, 20)}<span></span>${on ? icon("check", 20) : ""}</button>`);
      b.querySelector("span").textContent = label;
      b.onclick = async () => {
        try { await run(); } catch (e) { toast(e.message || t("That didn't work. Try again in a moment."), { error: true }); }
        box.close();
      };
      list.append(b);
    };
    row(t("Not in a folder"), "list", !now, () => moveTo(key, ""));
    for (const f of folders) row(f.name, "folder", f.id === now, () => moveTo(key, f.id));
    row(t("New folder"), "plus", false, async () => {
      const id = await newFolder(lang);
      if (id) await moveTo(key, id);
    });
    box.body.append(what, list);
  });
}

// ---------- dragging folders into the learner's own order (the owner, 2026-12-03: "drag and dropable"; picks
// "By date added until dragged" and the handle, A) ----------
// Each folder row has a ⋮⋮ handle at its end: dragged with a mouse or a finger, or moved with the arrow keys once it
// has focus. Tapping the rest of the row opens the folder as before. Moves are saved one after another (so quick key
// presses don't undo each other), and the page is drawn again soon after (FOLDERS_EVENT).

let saving = Promise.resolve();
let refocus = ""; // (a folder moved with the keys: its handle gets the focus back once the folders are drawn again)

/** Put folder `id` just before folder `before` ("" = at the end) and keep it. */
function saveMove(id, before, lang) {
  saving = saving.then(async () => { await writeFolders(moveFolder(await readFolders(), id, before, lang)); })
    .catch((e) => toast((e && e.message) || t("That didn't work. Try again in a moment."), { error: true }));
  return saving;
}

function dragRows(list, lang) {
  const rows = () => [...list.querySelectorAll(".mf-row")];
  const say = list.querySelector(".mf-say");
  const tell = (row) => {
    const all = rows();
    say.textContent = t("{0}: place {1} of {2}", row.dataset.name, all.indexOf(row) + 1, all.length);
  };
  const nextId = (row) => { const n = row.nextElementSibling; return n && n.classList.contains("mf-row") ? n.dataset.id : ""; };
  for (const row of rows()) {
    const grip = row.querySelector(".mf-grip");
    // the arrow keys: up and down one place, Home and End to the ends
    grip.addEventListener("keydown", (e) => {
      const all = rows(), at = all.indexOf(row);
      const to = { ArrowUp: at - 1, ArrowDown: at + 1, Home: 0, End: all.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      if (to < 0 || to >= all.length || to === at) return;
      if (to < at) all[to].before(row); else all[to].after(row);
      grip.focus();
      tell(row);
      refocus = row.dataset.id;
      saveMove(row.dataset.id, nextId(row), lang);
    });
    // a mouse or a finger: the row follows the pointer, a gap shows where it will land
    grip.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || rows().length < 2) return;
      e.preventDefault();
      const was = nextId(row);
      const box = row.getBoundingClientRect(), top0 = row.offsetTop, y0 = e.clientY;
      const gap = h(`<div class="mf-gap" aria-hidden="true"></div>`);
      gap.style.height = `${box.height}px`;
      row.before(gap);
      row.classList.add("lift");
      row.style.top = `${top0}px`;
      try { grip.setPointerCapture(e.pointerId); } catch { /* (an old browser: the moves still reach the handle) */ }
      const move = (ev) => {
        if (ev.pointerId !== e.pointerId) return;
        row.style.top = `${top0 + ev.clientY - y0}px`;
        const r = row.getBoundingClientRect(), mid = r.top + r.height / 2;
        const past = rows().filter((o) => o !== row).find((o) => { const q = o.getBoundingClientRect(); return mid < q.top + q.height / 2; });
        if (past) { if (gap.nextElementSibling !== past) past.before(gap); } else {
          const last = list.querySelector(".mf-new");
          if (gap.nextElementSibling !== last) last.before(gap);
        }
      };
      const end = (ev) => {
        if (ev.pointerId !== e.pointerId) return;
        grip.removeEventListener("pointermove", move);
        grip.removeEventListener("pointerup", end);
        grip.removeEventListener("pointercancel", end);
        gap.replaceWith(row);
        row.classList.remove("lift");
        row.style.top = "";
        const now = nextId(row);
        if (ev.type === "pointercancel") { const back = was && list.querySelector(`.mf-row[data-id="${was}"]`); (back || list.querySelector(".mf-new")).before(row); return; }
        if (now !== was) { tell(row); saveMove(row.dataset.id, now, lang); }
      };
      grip.addEventListener("pointermove", move);
      grip.addEventListener("pointerup", end);
      grip.addEventListener("pointercancel", end);
    });
    grip.addEventListener("click", (e) => e.preventDefault());
  }
}

/** The top of My files. At the top level: the heading, the folders (each a row with how many things are in it, and a
 *  handle to drag it into the learner's own order) and "New folder"; inside a folder: Back to My files, its name,
 *  Rename and Delete. `counts`: {folder id: n}. `hrefOf(id)`: the address that opens a folder ("" = My files itself).
 *  `onChange`: something changed (redraw). */
export function filesHead({ folders, counts, folder, lang, hrefOf, onChange }) {
  const open = folder ? folders.find((f) => f.id === folder) : null;
  if (open) {
    const n = counts[open.id] || 0;
    const el = h(`<div class="lib-head mf-head"><div class="meta">
      <a class="mf-back" href="${hrefOf("")}">${icon("chevronLeft", 18)} <span>My files</span></a>
      <h1 dir="auto"></h1>
      <div class="row mf-acts"><button type="button" class="ghost mf-rename">Rename</button>
        <button type="button" class="ghost danger mf-delete">Delete the folder</button></div></div></div>`);
    el.querySelector("h1").textContent = open.name;
    el.querySelector(".mf-rename").onclick = async () => { if (await renameFolderAsk(open)) onChange(); };
    el.querySelector(".mf-delete").onclick = async () => { if (await deleteFolderAsk(open, n)) { location.hash = hrefOf(""); } };
    return el;
  }
  // (the folders go under the heading, not in it: .lib-head lays out a picture and its words side by side)
  const el = h(`<div class="mf-top"><div class="lib-head mf-head"><div class="meta"><h1>My files</h1>
    <div class="desc small">Your own videos, audio and lesson files. Put them in folders to keep them sorted.</div></div></div></div>`);
  const list = h(`<div class="mf-folders" role="list"><span class="mf-say" aria-live="polite"></span></div>`);
  const many = folders.length > 1;
  for (const f of folders) {
    const n = counts[f.id] || 0;
    const row = h(`<div class="mf-row" role="listitem"><a class="mf-folder" href="${hrefOf(f.id)}">${icon("folder", 20)}<span class="mf-name" dir="auto"></span><span class="mf-n"></span>${icon("chevron", 16)}</a></div>`);
    row.dataset.id = f.id;
    row.dataset.name = f.name;
    row.querySelector(".mf-name").textContent = f.name;
    row.querySelector(".mf-n").textContent = n === 1 ? t("1 thing") : t("{0} things", n);
    if (many) {
      const grip = h(`<button type="button" class="mf-grip">${icon("grip", 20)}</button>`);
      grip.setAttribute("aria-label", t("Move “{0}”: drag it, or use the arrow keys", f.name));
      grip.title = t("Drag to change the order");
      row.append(grip);
    }
    list.append(row);
  }
  const add = h(`<button type="button" class="mf-new">${icon("plus", 20)} <span>New folder</span></button>`);
  add.onclick = async () => { const id = await newFolder(lang); if (id) onChange(id); };
  list.append(add);
  el.append(list);
  if (many) dragRows(list, lang);
  if (refocus) {
    const id = refocus;
    refocus = "";
    requestAnimationFrame(() => { const g = list.querySelector(`.mf-row[data-id="${id}"] .mf-grip`); if (g && g.isConnected) g.focus(); });
  }
  if (folders.length) el.append(h(`<h3 class="mf-loose">Not in a folder</h3>`));
  return el;
}

/** My files' + button: a video, an audio file, a recording (Listen), a lesson file; and every other way to add. Each
 *  entry: {label, text, icon, run} (run is called inside the tap, so a file chooser may open). */
export function openAddChooser(ways, { more } = {}) {
  const box = openModal({ title: t("Add to My files") });
  const list = h(`<div class="mf-pick" role="list"></div>`);
  for (const w of ways) {
    const b = h(`<button type="button" class="mf-pick-row two" role="listitem">${icon(w.icon, 24)}<span><strong></strong><small class="muted"></small></span></button>`);
    b.querySelector("strong").textContent = w.label;
    b.querySelector("small").textContent = w.text || "";
    b.onclick = () => { box.close(); w.run(); };
    list.append(b);
  }
  box.body.append(list);
  if (more) {
    const b = h(`<button type="button" class="ghost mf-more">All the ways to add</button>`);
    b.onclick = () => { box.close(); more(); };
    box.body.append(b);
  }
  return box;
}

// The look (design tokens only: DESIGN.md). Rows divided by lines, no boxes; the folder icon in the text colour.
if (typeof document !== "undefined" && !document.getElementById("myfiles-style")) {
  const style = document.createElement("style");
  style.id = "myfiles-style";
  style.textContent = `
.mf-head .meta { width: 100%; }
.mf-folders { display: flex; flex-direction: column; margin-top: var(--s-16); position: relative; }
.mf-row { display: flex; align-items: stretch; border-bottom: 1px solid var(--line); }
.mf-row > .mf-folder { flex: 1; min-width: 0; border-bottom: 0; }
.mf-row.lift { position: absolute; inset-inline: 0; z-index: 2; background: var(--surface); border-bottom-color: transparent;
  border-radius: var(--r-s); box-shadow: var(--shadow-float); }
.mf-gap { background: var(--surface-2); border-radius: var(--r-s); }
.mf-grip { display: flex; align-items: center; justify-content: center; min-width: 44px; padding: 0 var(--s-8); background: none;
  border: 0; border-radius: var(--r-s); color: var(--ink-2); cursor: grab; touch-action: none; }
.mf-grip:hover { color: var(--ink); }
.mf-row.lift .mf-grip { cursor: grabbing; color: var(--teal); }
.mf-say { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.mf-folder, .mf-new { display: flex; align-items: center; gap: var(--s-12); min-height: 48px; padding: var(--s-8) var(--s-4);
  border-bottom: 1px solid var(--line); color: var(--ink); text-decoration: none; font-size: var(--fs-16); }
.mf-folder:hover .mf-name { text-decoration: underline; }
.mf-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }
.mf-n { color: var(--ink-2); font-size: var(--fs-14); }
.mf-new { background: none; border: 0; border-radius: 0; color: var(--teal); font-weight: 600; justify-content: flex-start; width: 100%; }
.mf-loose { font-size: var(--fs-14); color: var(--ink-2); font-weight: 600; margin: var(--s-24) 0 var(--s-8); }
:dir(rtl) .mf-folder > svg:last-child, :dir(rtl) .mf-back > svg { transform: scaleX(-1); }
.mf-back { display: inline-flex; align-items: center; gap: var(--s-4); color: var(--teal); text-decoration: none; font-size: var(--fs-14); }
.mf-acts { margin-top: var(--s-8); gap: var(--s-8); }
.mf-what { margin: 0 0 var(--s-8); }
.mf-pick { display: flex; flex-direction: column; }
.mf-pick-row { display: flex; align-items: center; gap: var(--s-12); min-height: 48px; padding: var(--s-8) var(--s-4); background: none;
  border: 0; border-bottom: 1px solid var(--line); border-radius: 0; color: var(--ink); text-align: start; font-size: var(--fs-16); width: 100%; }
.mf-pick-row > span { flex: 1; min-width: 0; }
.mf-pick-row.on { color: var(--teal); font-weight: 600; }
.mf-pick-row.two > span { display: flex; flex-direction: column; gap: var(--s-4); }
.mf-pick-row.two small { font-size: var(--fs-14); }
.mf-more { margin-top: var(--s-12); }
`;
  document.head.append(style);
}
