// My files with folders (prototype "my_files_folders"): the learner's own videos, audio and lesson files together in
// Library → My files, sorted into folders of their own, and folders inside folders as deep as they like. This file draws
// the folders (the rows at the top of the list, the open folder's heading with its path, the Sort button, the Move
// sheets), lets a file be dragged onto a folder, and keeps the setting `file_folders` (filefolders.js has the rules);
// pages/library.js draws the things themselves with the Library's own cards, so every action on them stays.
// Shared by the computer, the phones and the web app.

import { api, h, saveSettings, showMenu, state, toast } from "../app.js";
import { t } from "../i18n.js";
import { icon } from "../icons.js";
import { askName, confirmBox, openModal } from "./modal.js";
import { feature } from "../prototype.js";
import {
  SORTS, cleanState, dropFolder, dropFolders, dropManyPreview, dropPreview, folderParents, folderPath, folderTree, liveFolders, makeFolder, moveFolder,
  nestFolder, placeItem, renameFolder, setSort, sortOf,
} from "../filefolders.js";

export const FOLDERS_KEY = "file_folders";
/** Sent on window when the folders change (here, or from another device on a phone). */
export const FOLDERS_EVENT = "tamkeen:filefolders";

const settings = () => (state.status && state.status.settings) || {};
// A name the learner typed, in whatever script: its own direction inside, lined up with the page outside.
const named = (el, text) => { const b = document.createElement("bdi"); b.textContent = text || ""; el.replaceChildren(b); return el; };
const failed = (e) => toast((e && e.message) || t("That didn't work. Try again in a moment."), { error: true });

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

// Changes are saved one after another (so quick ones don't undo each other); the page is drawn again soon after
// (FOLDERS_EVENT).
let saving = Promise.resolve();
function save(change) {
  saving = saving.then(async () => { await writeFolders(change(await readFolders())); return true; })
    .catch((e) => { failed(e); return false; });
  return saving;
}

/** Ask for a name and make a folder (inside `parent`, "" = at the top of My files). Resolves to its id, or "". */
export async function newFolder(lang, parent = "") {
  const name = (await askName(t("New folder"), t("Folder name"), { ok: t("Make the folder") })).trim();
  if (!name) return "";
  const before = await readFolders();
  const next = makeFolder(before, { name, lang, parent });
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

/** Delete a folder after asking. Everything in it moves up one level (the owner's picks 5 and 14): its files, and its
 *  folders with what is in them. `view` ({counts, lang}, as filesHead has them) makes the question count what the
 *  folder's row shows. Resolves to {to: the folder it was in, "" = My files}, or null if not deleted. */
export async function deleteFolderAsk(folder, view = {}) {
  const p = dropPreview(await readFolders(), folder.id, view);
  const n = p.folders + p.things;
  let text = !n ? t("It's empty.")
    : p.to ? (n === 1 ? t("The 1 thing in it moves to “{0}”.", p.toName) : t("The {0} things in it move to “{1}”.", n, p.toName))
    : (n === 1 ? t("The 1 thing in it moves to My files.") : t("The {0} things in it move to My files.", n));
  if (p.folders) text += ` ${t("Folders inside it move too, with everything in them.")}`;
  if (!(await confirmBox(t("Delete the folder “{0}”?", folder.name), text, { ok: t("Delete the folder"), danger: true }))) return null;
  await writeFolders(dropFolder(await readFolders(), folder.id));
  return { to: p.to };
}

/** Delete several folders at once after one question (prototype folder_select, the owner, 2026-12-07: "select multiple
 *  folders to delete at the same time"): how many, and where what is in them goes (up one level, as for one folder).
 *  One folder alone is asked about as before. Resolves to true if deleted. */
export async function deleteFoldersAsk(folders, view = {}) {
  if (!folders.length) return false;
  if (folders.length === 1) return !!(await deleteFolderAsk(folders[0], view));
  const ids = folders.map((f) => f.id);
  const p = dropManyPreview(await readFolders(), ids, view);
  const n = p.folders + p.things;
  let text = !n ? t("They're empty.")
    : p.to ? (n === 1 ? t("The 1 thing in them moves to “{0}”.", p.toName) : t("The {0} things in them move to “{1}”.", n, p.toName))
    : (n === 1 ? t("The 1 thing in them moves to My files.") : t("The {0} things in them move to My files.", n));
  if (p.folders) text += ` ${t("Folders inside them move too, with everything in them.")}`;
  if (!(await confirmBox(t("Delete {0} folders?", ids.length), text, { ok: t("Delete {0} folders", ids.length), danger: true }))) return false;
  await writeFolders(dropFolders(await readFolders(), ids));
  return true;
}

// ---------- Paste text (prototype paste_text, the owner, 2026-12-07: "Add a paste text option in files which saves as
// txt") ----------
// A box with a name and the text; Save makes a .txt file of it, which My files adds like any text file chosen with the
// + button (pages/library.js addFilesHere): into the folder open, then opened, with tappable words.

const fileNameOf = (name) => {
  const clean = [...String(name || "")].filter((c) => c >= " ").join("").replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
  return `${clean || t("Pasted text")}.txt`;
};

/** Open the Paste text box. `onSave(file)` gets the text as a .txt File once Save is pressed. */
export function pasteTextBox(onSave) {
  const m = openModal({ title: t("Paste text"), wide: true });
  const form = h(`<form class="mf-paste-box"><input type="text" maxlength="80" autocomplete="off" dir="auto">
    <textarea rows="10" dir="auto"></textarea>
    <div class="confirm-buttons"><button type="button" class="ghost">Cancel</button><button type="submit" class="primary"></button></div></form>`);
  const name = form.querySelector("input"), area = form.querySelector("textarea");
  name.placeholder = t("Name");
  name.setAttribute("aria-label", t("Name"));
  area.placeholder = t("Paste or type your text here");
  area.setAttribute("aria-label", t("Paste or type your text here"));
  form.querySelector("button.primary").textContent = t("Save");
  form.querySelector("button.ghost").onclick = () => m.close();
  form.onsubmit = (e) => {
    e.preventDefault();
    const text = area.value.replace(/\r\n?/g, "\n").trim();
    if (!text) { toast(t("Paste some text first."), { error: true }); area.focus(); return; }
    // (no name typed: its first line names it, as a file's name names it)
    const title = name.value.trim() || text.split("\n")[0].trim().slice(0, 60);
    m.close();
    onSave(new File([`${text}\n`], fileNameOf(title), { type: "text/plain" }));
  };
  m.body.append(form);
  setTimeout(() => area.focus(), 30);
  return m;
}

/** Put the item with this key in a folder ("" = out of any folder). */
export async function moveTo(key, folder) {
  await writeFolders(placeItem(await readFolders(), key, folder));
}

/** A Move sheet: "My files", then every folder (the folders in a folder under it, set in), the one it is in now ticked.
 *  `pick(id)` runs on a tap ("" = My files); the sheet then closes. `extra`: one more row at the end ({label, icon, run}). */
function moveSheet({ title, what, tree, now, pick, extra, onClose }) {
  const box = openModal({ title, onClose });
  const line = h(`<p class="muted mf-what"></p>`);
  named(line, what);
  const list = h(`<div class="mf-pick" role="list"></div>`);
  const row = (label, ico, on, depth, run) => {
    const b = h(`<button type="button" class="mf-pick-row${on ? " on" : ""}" role="listitem" aria-current="${on}">${icon(ico, 20)}<span></span>${on ? icon("check", 20) : ""}</button>`);
    b.style.setProperty("--d", String(depth));
    named(b.querySelector("span"), label);
    b.onclick = async () => {
      try { await run(); } catch (e) { failed(e); }
      box.close();
    };
    list.append(b);
  };
  row(t("My files"), "list", !now, 0, () => pick(""));
  for (const { folder, depth } of tree) row(folder.name, "folder", folder.id === now, depth + 1, () => pick(folder.id));
  if (extra) row(extra.label, extra.icon, false, 0, extra.run);
  box.body.append(line, list);
  return box;
}

/** The sheet for moving one file. Resolves once moved (or closed). */
export async function openMoveSheet(key, title, lang, now = "") {
  const tree = folderTree(await readFolders(), lang);
  return new Promise((resolve) => {
    moveSheet({ title: t("Move to a folder"), what: title, tree, now, onClose: () => resolve(),
      pick: (id) => (id !== now ? moveTo(key, id) : null),
      extra: { label: t("New folder"), icon: "plus", run: async () => { const id = await newFolder(lang); if (id) await moveTo(key, id); } } });
  });
}

/** The open folder's Move button (the owner's pick 15): into another folder, or back to the top of My files. Never into
 *  itself or a folder inside it (those aren't listed). Resolves to true if moved. */
export async function moveFolderAsk(folder, lang) {
  const s = await readFolders();
  const up = folderParents(s)[folder.id] || "";
  const tree = folderTree(s, lang, folder.id);
  return new Promise((resolve) => {
    let moved = false;
    moveSheet({ title: t("Move the folder"), what: folder.name, tree, now: up, onClose: () => resolve(moved),
      pick: async (id) => {
        if (id === up) return;
        await writeFolders(nestFolder(await readFolders(), folder.id, id));
        moved = true;
      } });
  });
}

// ---------- the order: Newest first (the start), A to Z, My order (the owner's picks 8-10, 2026-12-04) ----------
// One small "Sort: Newest first ▾" button above the folders opens a short list, the one in use ticked. It sorts the
// folders and the files, at every level, on every device. Dragging a folder switches it to My order.

const sortName = (by) => (by === "az" ? t("A to Z") : by === "mine" ? t("My order") : t("Newest first"));
const NO_TICK = `<svg width="16" height="16" aria-hidden="true"></svg>`;

function sortButton(s) {
  const by = sortOf(s);
  const b = h(`<button type="button" class="mf-sort" aria-haspopup="menu"><span></span>${icon("chevron", 14)}</button>`);
  b.querySelector("span").textContent = t("Sort: {0}", sortName(by));
  b.onclick = () => {
    const r = b.getBoundingClientRect();
    showMenu(r.left, r.bottom + 4, t("Sort by"), SORTS.map((k) => ({ label: sortName(k), icon: k === by ? icon("check", 16) : NO_TICK,
      run: () => { if (k !== by) save((now) => setSort(now, k)); } })));
  };
  return b;
}

// ---------- dragging folders: into the learner's own order, or into another folder (the owner, 2026-12-03: "drag and
// dropable"; the handle, A; 2026-12-04: pick 16 A, where you let go decides) ----------
// Each folder row has a ⋮⋮ handle at its end: dragged with a mouse or a finger, or moved with the arrow keys once it
// has focus (the keys change the order only; Move does the rest). Tapping the rest of the row opens the folder as
// before. Each level keeps its own order.

let refocus = ""; // (a folder moved with the keys: its handle gets the focus back once the folders are drawn again)
// Select mode (prototype folder_select): {level: "<lang>:<folder open>", ids: the folders ticked, count()}, or null.
let picking = null;

/** Put folder `id` just before folder `before` ("" = at the end of its level) and keep it. */
const saveMove = (id, before, lang) => save((now) => moveFolder(now, id, before, lang));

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
    // a mouse or a finger: the row follows the pointer; where it is let go decides (the owner's pick 16 A, 2026-12-04):
    // over the middle of another folder, that folder lights up ("Let go: into Unit 3") and it goes inside; between two
    // folders, a line shows the new place; over ‹ My files or a part of the path, it goes out to there. Esc puts it back.
    // (The other rows stay still while it moves, its own place kept empty, so where they are can't shift under the finger.)
    grip.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      const was = nextId(row);
      const others = rows().filter((o) => o !== row);
      const top0 = row.offsetTop, y0 = e.clientY;
      const gap = h(`<div class="mf-gap" aria-hidden="true"></div>`);
      gap.style.height = `${row.getBoundingClientRect().height}px`;
      const line = h(`<div class="mf-line" aria-hidden="true" hidden></div>`);
      const hint = h(`<div class="mf-hint" hidden></div>`);
      row.before(gap);
      list.append(line, hint);
      row.classList.add("lift");
      row.style.top = `${top0}px`;
      try { grip.setPointerCapture(e.pointerId); } catch { /* (an old browser: the moves still reach the handle) */ }
      let aim = null; // {into: a folder row} | {out: a part of the path} | {before: folder id, "" = the end}
      let lit = null;
      const light = (el) => { if (lit && lit !== el) lit.classList.remove("mf-drop-on"); lit = el; if (el) el.classList.add("mf-drop-on"); };
      const move = (ev) => {
        if (ev.pointerId !== e.pointerId) return;
        const y = ev.clientY;
        row.style.top = `${top0 + y - y0}px`;
        const crumb = document.elementsFromPoint(ev.clientX, y).map((el) => el.closest(".mf-crumb[data-drop]")).find(Boolean);
        const over = !crumb && others.find((o) => { const q = o.getBoundingClientRect(); return y >= q.top + q.height * 0.3 && y <= q.bottom - q.height * 0.3; });
        row.classList.toggle("into", !!over); // (it steps down out of the way, so the folder lit under the finger shows)
        if (crumb) { aim = { out: crumb }; light(crumb); line.hidden = hint.hidden = true; return; }
        if (over) {
          aim = { into: over };
          light(over);
          line.hidden = true;
          hint.textContent = t("Let go: into {0}", over.dataset.name);
          hint.style.top = `${over.offsetTop + over.offsetHeight}px`;
          hint.hidden = false;
          return;
        }
        light(null);
        hint.hidden = true;
        const past = others.find((o) => { const q = o.getBoundingClientRect(); return y < q.top + q.height / 2; });
        const last = others[others.length - 1];
        if (!past && !last) { aim = null; line.hidden = true; return; } // (the only folder here: it can only go out)
        aim = { before: past ? past.dataset.id : "" };
        line.style.top = `${past ? past.offsetTop : last.offsetTop + last.offsetHeight}px`;
        line.hidden = false;
      };
      const finish = (go) => {
        grip.removeEventListener("pointermove", move);
        grip.removeEventListener("pointerup", up);
        grip.removeEventListener("pointercancel", up);
        window.removeEventListener("keydown", key, true);
        try { grip.releasePointerCapture(e.pointerId); } catch { /* already let go */ }
        light(null);
        line.remove();
        hint.remove();
        gap.replaceWith(row);
        row.classList.remove("lift", "into");
        row.style.top = "";
        if (!go || !aim) return;
        const id = row.dataset.id;
        if (aim.into || aim.out) {
          const to = aim.into ? aim.into.dataset.id : aim.out.dataset.drop || "";
          const name = aim.into ? aim.into.dataset.name : aim.out.dataset.name || t("My files");
          row.hidden = true; // (gone from this level; the folders are drawn again once it is kept)
          save((now) => nestFolder(now, id, to)).then((ok) => { if (ok) toast(t("Moved to “{0}”", name)); else row.hidden = false; });
          return;
        }
        if (aim.before === was) return; // (let go where it was)
        const b = aim.before && list.querySelector(`.mf-row[data-id="${aim.before}"]`);
        (b || list.querySelector(".mf-new")).before(row);
        tell(row);
        saveMove(id, aim.before, lang);
      };
      const up = (ev) => { if (ev.pointerId === e.pointerId) finish(ev.type === "pointerup"); };
      const key = (ev) => { if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); finish(false); } };
      grip.addEventListener("pointermove", move);
      grip.addEventListener("pointerup", up);
      grip.addEventListener("pointercancel", up);
      window.addEventListener("keydown", key, true);
    });
    grip.addEventListener("click", (e) => e.preventDefault());
  }
}

/** The top of My files, at any level: the heading (inside a folder: the path back, each part a link, its name, Rename,
 *  Move and Delete), the Sort button, the folders here (each a row with how many things are in it, and a handle to drag
 *  it into the learner's own order) and "New folder". `s`: the setting; `counts`: {folder id: things directly in it}
 *  ("" = at the top). `hrefOf(id)`: the address that opens a folder ("" = My files itself). `onChange`: redraw.
 *  `onPaste(file)` (prototype paste_text): a "Paste text" row under "New folder" makes a .txt file for it. */
export function filesHead({ state: s, counts, folder, lang, hrefOf, onChange, onPaste = null }) {
  const path = folder ? folderPath(s, folder) : [];
  const open = path.length ? path[path.length - 1] : null;
  const subs = liveFolders(s, lang, open ? open.id : "");
  const countOf = (id) => (counts[id] || 0) + liveFolders(s, lang, id).length;
  let el;
  if (open) {
    el = h(`<div class="mf-top"><div class="lib-head mf-head"><div class="meta">
      <nav class="mf-path"></nav>
      <h1></h1>
      <div class="row mf-acts"><button type="button" class="ghost mf-rename">Rename</button>
        <button type="button" class="ghost mf-move-folder">Move</button>
        <button type="button" class="ghost danger mf-delete">Delete the folder</button></div></div></div></div>`);
    const nav = el.querySelector(".mf-path");
    nav.setAttribute("aria-label", t("Where you are"));
    const top = h(`<a class="mf-crumb" data-drop="" href="${hrefOf("")}">${icon("chevronLeft", 16)} <span>My files</span></a>`);
    nav.append(top);
    for (const f of path.slice(0, -1)) {
      const a = h(`<a class="mf-crumb" href="${hrefOf(f.id)}"></a>`);
      named(a, f.name);
      a.dataset.drop = f.id;
      a.dataset.name = f.name;
      nav.append(h(`<span class="mf-sep" aria-hidden="true">›</span>`), a);
    }
    named(el.querySelector("h1"), open.name);
    el.querySelector(".mf-rename").onclick = async () => { if (await renameFolderAsk(open)) onChange(); };
    el.querySelector(".mf-move-folder").onclick = async () => { try { if (await moveFolderAsk(open, lang)) onChange(); } catch (e) { failed(e); } };
    el.querySelector(".mf-delete").onclick = async () => {
      const gone = await deleteFolderAsk(open, { counts, lang }).catch((e) => { failed(e); return null; });
      if (gone) location.hash = hrefOf(gone.to);
    };
  } else {
    // (the folders go under the heading, not in it: .lib-head lays out a picture and its words side by side)
    el = h(`<div class="mf-top"><div class="lib-head mf-head"><div class="meta"><h1>My files</h1>
      <div class="desc small">Your own videos, audio and lesson files. Put them in folders to keep them sorted.</div></div></div></div>`);
  }
  // (prototype folder_select: Select ticks folders here to delete them together; the folders are drawn again when it
  // starts and stops, the rest of the top stays)
  const level = `${lang}:${open ? open.id : ""}`;
  const canPick = feature("folder_select") && subs.length > 1;
  if (picking && (picking.level !== level || !canPick)) picking = null;
  let part = null;
  const draw = () => {
    const next = h(`<div class="mf-part"></div>`);
    folderPart(next);
    if (part) part.replaceWith(next); else el.append(next);
    part = next;
  };
  const folderPart = (box) => {
    const tools = h(`<div class="mf-tools"></div>`);
    if (picking) {
      const n = h(`<span class="mf-count" aria-live="polite"></span>`);
      const cancel = h(`<button type="button" class="mf-sort"></button>`);
      const del = h(`<button type="button" class="mf-sort mf-del"></button>`);
      cancel.textContent = t("Cancel");
      del.textContent = t("Delete");
      const count = () => { n.textContent = t("{0} selected", picking.ids.size); del.disabled = !picking.ids.size; };
      picking.count = count;
      count();
      cancel.onclick = () => { picking = null; draw(); };
      del.onclick = async () => {
        const gone = subs.filter((f) => picking && picking.ids.has(f.id));
        let ok = false;
        try { ok = await deleteFoldersAsk(gone, { counts, lang }); } catch (e) { failed(e); }
        if (!ok) return;
        picking = null;
        if (gone.length > 1) toast(t("Deleted {0} folders", gone.length));
        onChange();
      };
      tools.append(n, cancel, del);
    } else {
      if ((counts[open ? open.id : ""] || 0) + subs.length > 1) tools.append(sortButton(s));
      if (canPick) {
        const pick = h(`<button type="button" class="mf-sort mf-select"></button>`);
        pick.textContent = t("Select");
        pick.onclick = () => { picking = { level, ids: new Set() }; draw(); };
        tools.append(pick);
      }
    }
    if (tools.childElementCount) box.append(tools);
    const list = h(`<div class="mf-folders" role="list"><span class="mf-say" aria-live="polite"></span></div>`);
    const many = !picking && (subs.length > 1 || !!open); // (inside a folder, even one alone can be dragged out onto the path)
    for (const f of subs) {
      const n = countOf(f.id);
      const row = h(`<div class="mf-row" role="listitem"><a class="mf-folder" href="${hrefOf(f.id)}">${icon("folder", 20)}<span class="mf-name"></span><span class="mf-n"></span>${icon("chevron", 16)}</a></div>`);
      row.dataset.id = f.id;
      row.dataset.name = f.name;
      row.dataset.drop = f.id; // (a file can be dragged onto it)
      named(row.querySelector(".mf-name"), f.name);
      row.querySelector(".mf-n").textContent = n === 1 ? t("1 thing") : t("{0} things", n);
      if (picking) { // (a tick at the start; tapping the row ticks it instead of opening the folder)
        const tick = h(`<label class="mf-tick"><input type="checkbox"></label>`);
        const box2 = tick.querySelector("input");
        box2.setAttribute("aria-label", t("Select “{0}”", f.name));
        const set = (on) => {
          box2.checked = on;
          row.classList.toggle("picked", on);
          if (on) picking.ids.add(f.id); else picking.ids.delete(f.id);
          picking.count();
        };
        box2.onchange = () => set(box2.checked);
        set(picking.ids.has(f.id));
        row.querySelector(".mf-folder").onclick = (e) => { e.preventDefault(); set(!box2.checked); };
        delete row.dataset.drop;
        row.prepend(tick);
      }
      if (many) {
        const grip = h(`<button type="button" class="mf-grip">${icon("grip", 20)}</button>`);
        grip.setAttribute("aria-label", t("Move “{0}”: drag it, or use the arrow keys", f.name));
        grip.title = t("Drag to change the order");
        row.append(grip);
      }
      list.append(row);
    }
    if (!picking) {
      const add = h(`<button type="button" class="mf-new">${icon("plus", 20)} <span>New folder</span></button>`);
      add.onclick = async () => { const id = await newFolder(lang, open ? open.id : "").catch((e) => { failed(e); return ""; }); if (id) onChange(id); };
      list.append(add);
      if (onPaste && feature("paste_text")) {
        const paste = h(`<button type="button" class="mf-new mf-paste-row">${icon("copy", 20)} <span></span></button>`);
        paste.querySelector("span").textContent = t("Paste text");
        paste.onclick = () => pasteTextBox(onPaste);
        list.append(paste);
      }
    }
    box.append(list);
    if (many) dragRows(list, lang);
    if (refocus) {
      const id = refocus;
      refocus = "";
      requestAnimationFrame(() => { const g = list.querySelector(`.mf-row[data-id="${id}"] .mf-grip`); if (g && g.isConnected) g.focus(); });
    }
    if (subs.length && counts[open ? open.id : ""]) { // (files here too: their heading, under the folders)
      const loose = h(`<h3 class="mf-loose"></h3>`);
      loose.textContent = open ? t("Also in {0}", open.name) : t("Not in a folder");
      box.append(loose);
    }
  };
  draw();
  return el;
}

// ---------- dragging a file onto a folder (the owner's pick 11 A, 2026-12-04) ----------
// The card itself is picked up. With a mouse: press and move it. On a phone: press and hold it (the hold menu's
// moment), then slide; let go without sliding and the hold menu opens as before. The folder (or a part of the path, or
// ‹ My files) under the pointer lights up; let go there and the file moves in. Near the top or bottom the page scrolls.
// The Move button and the hold menu's Move do the same without dragging.

const DRAG_PX = 8;

function scrollerOf(el) {
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY;
    if ((o === "auto" || o === "scroll") && p.scrollHeight > p.clientHeight) return p;
  }
  return document.scrollingElement || document.documentElement;
}

/** Stop the click that ends a drag (it would open the card the pointer is over). */
function swallowClick() {
  const stop = (e) => { e.preventDefault(); e.stopPropagation(); };
  window.addEventListener("click", stop, true);
  setTimeout(() => window.removeEventListener("click", stop, true), 400);
}

/** Carry a file from `start` ({x, y, id}); `done(target)` gets the drop target let go over, or null. */
function carry(row, start, { title, from }, done) {
  const ghost = h(`<div class="mf-ghost" aria-hidden="true">${icon("folder", 18)}<span></span></div>`);
  const pic = row.querySelector("img");
  if (pic && pic.src) { const img = h(`<img alt="">`); img.src = pic.src; ghost.firstElementChild.replaceWith(img); }
  named(ghost.querySelector("span"), title);
  document.body.append(ghost);
  document.documentElement.classList.add("mf-dragging");
  row.classList.add("mf-carried");
  try { getSelection().removeAllRanges(); } catch { /* nothing selected */ }
  const scroller = scrollerOf(row);
  let x = start.x, y = start.y, over = null, raf = 0;
  const place = () => { ghost.style.transform = `translate(${x + 14}px, ${y + 14}px)`; };
  const hit = () => {
    const el = document.elementFromPoint(x, y);
    const at = el && el.closest("[data-drop]");
    const ok = at && at.dataset.drop !== from ? at : null;
    if (ok !== over) { if (over) over.classList.remove("mf-drop-on"); over = ok; if (over) over.classList.add("mf-drop-on"); }
  };
  const tick = () => { // (near the top or the bottom: the page scrolls, so a folder out of sight can be reached)
    const r = scroller === document.scrollingElement ? { top: 0, bottom: innerHeight } : scroller.getBoundingClientRect();
    const top = Math.max(0, r.top), bottom = Math.min(innerHeight, r.bottom), edge = 64;
    const dy = y < top + edge ? -Math.min(16, Math.ceil((top + edge - y) / 4)) : y > bottom - edge ? Math.min(16, Math.ceil((y - bottom + edge) / 4)) : 0;
    if (dy) { scroller.scrollBy(0, dy); hit(); }
    raf = requestAnimationFrame(tick);
  };
  const move = (e) => { if (e.pointerId !== start.id) return; x = e.clientX; y = e.clientY; place(); hit(); };
  const noScroll = (e) => { if (e.cancelable) e.preventDefault(); }; // (a finger: the page doesn't scroll under it)
  const finish = (target) => {
    cancelAnimationFrame(raf);
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", up);
    window.removeEventListener("keydown", key, true);
    document.removeEventListener("touchmove", noScroll);
    if (over) over.classList.remove("mf-drop-on");
    ghost.remove();
    row.classList.remove("mf-carried");
    document.documentElement.classList.remove("mf-dragging");
    swallowClick();
    done(target);
  };
  const up = (e) => { if (e.pointerId === start.id) finish(e.type === "pointerup" ? over : null); };
  const key = (e) => { if (e.key === "Escape") { e.preventDefault(); finish(null); } };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
  window.addEventListener("keydown", key, true);
  document.addEventListener("touchmove", noScroll, { passive: false });
  place();
  hit();
  raf = requestAnimationFrame(tick);
}

/** Let a file's card be dragged onto a folder. `info`: {key, from (the folder it is in), title}. The hold menu
 *  (itemmenu.js) asks `row.__lift` when a finger has held the card: it is then carried once the finger slides. */
export function fileDrag(row, info) {
  const drop = async (target) => {
    if (!target) return;
    const to = target.dataset.drop || "";
    try {
      await moveTo(info.key, to);
      toast(t("Moved to “{0}”", target.dataset.name || t("My files")));
    } catch (e) { failed(e); }
  };
  // a mouse: pressed anywhere on the card (its picture and buttons too) and moved a little; a press that doesn't move
  // stays a click. (The browser's own dragging of its links and picture is off, so the card is what moves.)
  for (const el of row.querySelectorAll("a, img")) el.draggable = false;
  row.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0 || e.target.closest("input, select, textarea, label")) return;
    const p = { x: e.clientX, y: e.clientY, id: e.pointerId };
    const stop = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
    };
    const move = (ev) => {
      if (ev.pointerId !== p.id || Math.hypot(ev.clientX - p.x, ev.clientY - p.y) < DRAG_PX) return;
      stop();
      carry(row, { x: ev.clientX, y: ev.clientY, id: p.id }, info, drop);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
  });
  // a finger: held (the hold menu's moment), then slid
  row.__lift = (start, openMenu) => {
    row.classList.add("mf-held");
    const noScroll = (e) => { if (e.cancelable) e.preventDefault(); };
    const stop = () => {
      row.classList.remove("mf-held");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      document.removeEventListener("touchmove", noScroll);
    };
    const move = (e) => {
      if (e.pointerId !== start.id || Math.hypot(e.clientX - start.x, e.clientY - start.y) < DRAG_PX) return;
      stop();
      carry(row, { x: e.clientX, y: e.clientY, id: start.id }, info, drop);
    };
    const up = (e) => { if (e.pointerId !== start.id) return; stop(); if (e.type === "pointerup") openMenu(); };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    document.addEventListener("touchmove", noScroll, { passive: false });
    return true;
  };
}

// The look (design tokens only: DESIGN.md). Rows divided by lines, no boxes; the folder icon in the text colour.
if (typeof document !== "undefined" && !document.getElementById("myfiles-style")) {
  const style = document.createElement("style");
  style.id = "myfiles-style";
  style.textContent = `
.mf-head .meta { width: 100%; }
.mf-sort { display: inline-flex; align-items: center; gap: var(--s-4); min-height: 44px; padding: 0; margin-top: var(--s-8); background: none;
  border: 0; border-radius: 0; color: var(--teal); font-size: var(--fs-14); font-weight: 600; }
.mf-sort > svg { transform: rotate(90deg); }
.mf-tools { display: flex; flex-wrap: wrap; align-items: center; column-gap: var(--s-16); }
.mf-count { flex: 1; margin-top: var(--s-8); color: var(--ink-2); font-size: var(--fs-14); }
.mf-del { color: var(--danger); }
.mf-del:disabled { color: var(--ink-2); }
.mf-tick { display: flex; align-items: center; justify-content: center; min-width: 44px; cursor: pointer; }
.mf-tick > input { width: 20px; height: 20px; margin: 0; accent-color: var(--teal); }
.mf-row.picked { background: var(--teal-tint); }
.mf-paste-box { display: flex; flex-direction: column; gap: var(--s-8); }
.mf-paste-box input { width: 100%; min-height: 44px; font-size: var(--fs-16); }
.mf-paste-box textarea { min-height: 200px; font-size: var(--fs-16); line-height: var(--lh-text); }
.mf-folders { display: flex; flex-direction: column; margin-top: var(--s-8); position: relative; }
.mf-row { display: flex; align-items: stretch; border-bottom: 1px solid var(--line); }
.mf-row > .mf-folder { flex: 1; min-width: 0; border-bottom: 0; }
.mf-row.lift { position: absolute; inset-inline: 0; z-index: 2; background: var(--surface); border-bottom-color: transparent;
  border-radius: var(--r-s); box-shadow: var(--shadow-float); }
.mf-gap { background: var(--surface-2); border-radius: var(--r-s); }
.mf-line { position: absolute; inset-inline: 0; z-index: 3; height: 3px; transform: translateY(-50%); background: var(--teal); border-radius: var(--r-pill);
  pointer-events: none; }
.mf-hint { position: absolute; inset-inline-start: var(--s-4); z-index: 3; margin-top: var(--s-4); color: var(--teal); font-size: var(--fs-12);
  font-weight: 600; pointer-events: none; }
.mf-grip { display: flex; align-items: center; justify-content: center; min-width: 44px; padding: 0 var(--s-8); background: none;
  border: 0; border-radius: var(--r-s); color: var(--ink-2); cursor: grab; touch-action: none; }
.mf-grip:hover { color: var(--ink); }
.mf-row.lift .mf-grip { cursor: grabbing; color: var(--teal); }
.mf-row.lift.into { transform: translateY(calc(100% + var(--s-24))); transition: transform 0.12s; } /* (just under the folder it goes into, the hint between: as picture 16 A) */
.mf-say { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.mf-folder, .mf-new { display: flex; align-items: center; gap: var(--s-12); min-height: 48px; padding: var(--s-8) var(--s-4);
  border-bottom: 1px solid var(--line); color: var(--ink); text-decoration: none; font-size: var(--fs-16); }
.mf-folder:hover .mf-name { text-decoration: underline; }
.mf-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }
.mf-n { color: var(--ink-2); font-size: var(--fs-14); }
.mf-new { background: none; border: 0; border-radius: 0; color: var(--teal); font-weight: 600; justify-content: flex-start; width: 100%; }
.mf-loose { font-size: var(--fs-14); color: var(--ink-2); font-weight: 600; margin: var(--s-24) 0 var(--s-8); }
:dir(rtl) .mf-folder > svg:last-child, :dir(rtl) .mf-crumb > svg { transform: scaleX(-1); }
.mf-path { display: flex; flex-wrap: wrap; align-items: center; gap: var(--s-4); font-size: var(--fs-14); }
.mf-crumb { display: inline-flex; align-items: center; gap: var(--s-4); min-height: 32px; padding: 0 var(--s-4); border-radius: var(--r-s);
  color: var(--teal); text-decoration: none; }
.mf-sep { display: inline-block; color: var(--ink-2); }
:dir(rtl) .mf-sep { transform: scaleX(-1); }
.mf-acts { margin-top: var(--s-8); gap: var(--s-8); }
.mf-what { margin: 0 0 var(--s-8); }
.mf-pick { display: flex; flex-direction: column; }
.mf-pick-row { display: flex; align-items: center; gap: var(--s-12); min-height: 48px; padding: var(--s-8) var(--s-4); background: none;
  border: 0; border-bottom: 1px solid var(--line); border-radius: 0; color: var(--ink); text-align: start; font-size: var(--fs-16); width: 100%;
  padding-inline-start: calc(var(--s-4) + var(--d, 0) * var(--s-24)); }
.mf-pick-row > span { flex: 1; min-width: 0; }
.mf-pick-row.on { color: var(--teal); font-weight: 600; }
.mf-drop-on { background: var(--teal-tint); border-radius: var(--r-s); outline: 2px solid var(--teal); outline-offset: -2px; }
.mf-held { transform: scale(0.98); transition: transform 0.12s; }
.mf-carried { opacity: 0.4; }
.mf-dragging, .mf-dragging * { user-select: none; -webkit-user-select: none; cursor: grabbing; }
.mf-ghost { position: fixed; left: 0; top: 0; z-index: 1000; display: flex; align-items: center; gap: var(--s-8); max-width: 240px;
  padding: var(--s-8) var(--s-12); background: var(--surface); color: var(--ink); border-radius: var(--r-s); box-shadow: var(--shadow-float);
  font-size: var(--fs-14); font-weight: 600; pointer-events: none; }
.mf-ghost > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mf-ghost > img { width: 48px; height: 27px; object-fit: cover; border-radius: var(--r-s); flex: none; }
`;
  document.head.append(style);
}
