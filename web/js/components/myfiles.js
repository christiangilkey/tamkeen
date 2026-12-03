// My files with folders (prototype "my_files_folders"): the learner's own videos, audio and lesson files together in
// Library → My files, sorted into folders of their own. This file draws the folders (the rows at the top of the list,
// the open folder's heading, the "Move to a folder" sheet) and keeps the setting `file_folders` (filefolders.js has the
// rules); pages/library.js draws the things themselves with the Library's own cards, so every action on them stays.
// Shared by the computer, the phones and the web app.

import { api, h, saveSettings, state, toast } from "../app.js";
import { t } from "../i18n.js";
import { icon } from "../icons.js";
import { askName, confirmBox, openModal } from "./modal.js";
import { cleanState, dropFolder, liveFolders, makeFolder, placeItem, renameFolder } from "../filefolders.js";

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

/** The top of My files. At the top level: the heading, the folders (each a row with how many things are in it) and
 *  "New folder"; inside a folder: Back to My files, its name, Rename and Delete. `counts`: {folder id: n}. `hrefOf(id)`:
 *  the address that opens a folder ("" = My files itself). `onChange`: something changed (redraw). */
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
  const list = h(`<div class="mf-folders" role="list"></div>`);
  for (const f of folders) {
    const n = counts[f.id] || 0;
    const a = h(`<a class="mf-folder" role="listitem" href="${hrefOf(f.id)}">${icon("folder", 20)}<span class="mf-name" dir="auto"></span><span class="mf-n"></span>${icon("chevron", 16)}</a>`);
    a.querySelector(".mf-name").textContent = f.name;
    a.querySelector(".mf-n").textContent = n === 1 ? t("1 thing") : t("{0} things", n);
    list.append(a);
  }
  const add = h(`<button type="button" class="mf-new">${icon("plus", 20)} <span>New folder</span></button>`);
  add.onclick = async () => { const id = await newFolder(lang); if (id) onChange(id); };
  list.append(add);
  el.append(list);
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
.mf-folders { display: flex; flex-direction: column; margin-top: var(--s-16); }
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
