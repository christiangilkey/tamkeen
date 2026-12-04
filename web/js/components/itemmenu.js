// The hold menu (prototype "mark_watched"; the owner, 2026-11-28: "I want to be able to mark videos, reels, and podcasts
// as watched manually as well, so that way it goes down to the bottom of my list ... Maybe as a long press", and of the
// mock-ups, "Option A, hold for a menu"). Press and hold anything in the Library, or a reel on the Reels page, and a
// sheet rises with its picture and title, then: Mark as watched (or listened to, or read; "not" when it already is),
// first and in teal; Add to favourites (prototype favourites); Share, where it can be sent already; Delete, in red and
// last, where the list it is in allows it (it asks first, as its card's Delete does). Anything that doesn't
// apply is left out (the Library has no folders of its own yet, so no "Move to a folder"). On a computer, right-click
// opens it. A short tap still opens the item; holding never does. Nothing new shows on the rows themselves.
// Shared by every version.

import { buzz, esc, h, toast } from "../app.js";
import { icon } from "../icons.js";
import { feature } from "../prototype.js";
import { t } from "../i18n.js";
import { allProgress } from "../progress.js";
import { markWatched, unmarkWatched, watchedIds } from "../watched.js";
import { stateOf } from "../libsort.js";
import { isNetflix } from "../netflix.js";
import { favouriteAction } from "./favbutton.js";
import { mediaFromEpisode, shareMedia } from "./sendmedia.js";
import { openModal } from "./modal.js";

export const HOLD_MS = 500; // held this long (and not moved 10 px: a scroll) opens the menu

/** What finishing `ep` is called: "watched" (a video, a reel, a film), "read" (a webpage, a book), or "listened". */
export function finishWord(ep) {
  const type = (ep && ep.audio_type) || "";
  return type.startsWith("text/") ? "read" : type.startsWith("video/") ? "watched" : "listened";
}
const LABELS = {
  watched: ["Mark as watched", "Mark as not watched", "Marked as watched", "Marked as not watched"],
  listened: ["Mark as listened to", "Mark as not listened to", "Marked as listened to", "Marked as not listened to"],
  read: ["Mark as read", "Mark as not read", "Marked as read", "Marked as not read"],
};

/** Is `ep` finished here (watched to the end, read, or marked so)? The Library's own rule (libsort.js). */
export function isFinished(ep) {
  const p = allProgress().find((x) => String(x.id) === String(ep.id)) || null;
  return stateOf(ep, p, watchedIds()) === "done";
}

/** Mark `ep` finished or not (`done`), with a short bar that can undo it. `onChange` redraws the list. */
export function setFinished(ep, done, onChange = () => {}) {
  const words = LABELS[finishWord(ep)];
  if (done) markWatched(ep.id); else unmarkWatched(ep.id);
  onChange();
  toast(t(done ? words[2] : words[3]), { timeout: 5000, action: { label: t("Undo"), run: () => {
    if (done) unmarkWatched(ep.id); else markWatched(ep.id);
    onChange();
  } } });
}

/** The menu's actions for `ep`: [{label, icon, main, danger, run(x, y)}]; only those that apply. `onDelete`: how its
 *  list deletes it (asking first), when it can be deleted there. `more`: its list's own actions, before Delete (My files'
 *  "Move to a folder", prototype my_files_folders). */
export function itemActions(ep, onChange = () => {}, onDelete = null, more = []) {
  const out = [];
  const done = isFinished(ep);
  const words = LABELS[finishWord(ep)];
  out.push({ label: t(done ? words[1] : words[0]), icon: "check", main: true, run: () => setFinished(ep, !done, onChange) });
  const fav = favouriteAction(ep.id);
  if (fav) out.push({ label: fav.label, icon: "heart", run: () => { fav.run(); onChange(); } });
  // (not a Netflix title, whose words are Netflix's own; nor what can't be sent: mediaFromEpisode says)
  const media = !isNetflix(ep) && mediaFromEpisode(ep);
  if (media) out.push({ label: t("Share"), icon: "send", run: (x, y) => shareMedia(media, x, y) });
  out.push(...more);
  if (onDelete) out.push({ label: t("Delete"), icon: "trash", danger: true, run: () => onDelete(ep) });
  return out;
}

/** The sheet itself, for `ep` (an episode as the library lists it). `held`: opened by a finger still down, whose
 *  lifting must not count as a tap outside the sheet (it would close it at once). */
export function openItemSheet(ep, { onChange = () => {}, held = false, onDelete = null, more = [] } = {}) {
  const box = openModal({ cls: "item-sheet-back", cross: false });
  if (held) {
    let guard = true;
    const lift = () => setTimeout(() => { guard = false; }, 80);
    window.addEventListener("pointerup", lift, { once: true, capture: true });
    window.addEventListener("pointercancel", lift, { once: true, capture: true });
    box.el.addEventListener("click", (e) => { if (guard) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  }
  const img = ep.image || ep.feed_image || "";
  const sub = [ep.feed_title && !String(ep.feed_url || "").startsWith("local:") ? ep.feed_title : "", ep.description && /^video\/(instagram|youtube)/.test(ep.audio_type || "") ? (ep.audio_type === "video/instagram" ? `@${ep.description}` : ep.description) : ""]
    .filter(Boolean).join(" · ");
  const head = h(`<div class="is-head">
    ${img ? `<img class="is-pic" src="${esc(img)}" alt="" referrerpolicy="no-referrer">` : `<span class="is-pic">${icon("play", 24)}</span>`}
    <div class="is-text"><div class="is-title" dir="auto"></div><div class="is-sub" dir="auto"></div></div></div>`);
  const pic = head.querySelector("img.is-pic"); // (a picture that won't load: the plain square instead)
  if (pic) pic.onerror = () => pic.replaceWith(h(`<span class="is-pic">${icon("play", 24)}</span>`));
  head.querySelector(".is-title").textContent = ep.title || "";
  head.querySelector(".is-sub").textContent = sub;
  const list = h(`<div class="is-acts" role="menu"></div>`);
  for (const a of itemActions(ep, onChange, onDelete, more)) {
    const b = h(`<button type="button" role="menuitem" class="is-act${a.main ? " main" : ""}${a.danger ? " danger" : ""}">${icon(a.icon, 24)}<span></span></button>`);
    b.querySelector("span").textContent = a.label;
    b.onclick = () => {
      const r = b.getBoundingClientRect();
      box.close();
      a.run(r.left + 24, r.top);
    };
    list.append(b);
  }
  box.body.append(head, list);
  list.querySelector("button")?.focus({ preventScroll: true });
  return box;
}

// (Holding a picture or a link must not bring up the phone's own menu or select the words: hold-menu, below.)
if (typeof document !== "undefined" && !document.getElementById("hold-style")) {
  const style = document.createElement("style");
  style.id = "hold-style";
  style.textContent = ".hold-menu,.hold-menu *{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}";
  document.head.append(style);
}

/** Make `el` (a Library row or card, a reel's row) open the menu when held (a finger or a pen) or right-clicked. `epOf`
 *  gives its episode at that moment; `onDelete` deletes it (asking first) where `canDelete(ep)` says it can be. Does
 *  nothing while the prototype is off, or a second time. */
export function holdMenu(el, epOf, { onChange = () => {}, onDelete = null, canDelete = () => !!onDelete, more = () => [], lift = null } = {}) {
  if (!feature("mark_watched") || !el || el.__holdMenu) return;
  el.__holdMenu = true;
  el.classList.add("hold-menu");
  let press = null, openedAt = 0, liftedAt = 0;
  const open = (held = false) => {
    if (Date.now() - openedAt < 800) return; // (a phone sends its own long-press as a right-click too: once)
    openedAt = Date.now();
    const ep = epOf();
    if (ep) openItemSheet(ep, { onChange, held, onDelete: onDelete && canDelete(ep) ? onDelete : null, more: more(ep) });
  };
  const end = () => { if (press) { clearTimeout(press.timer); press = null; } };
  el.addEventListener("pointerdown", (e) => {
    // (a mouse right-clicks instead; the row's own buttons and boxes keep their tap)
    if (e.pointerType === "mouse" || e.button > 0 || e.target.closest("button, input, select, textarea, label")) return;
    end();
    const p = { x: e.clientX, y: e.clientY, id: e.pointerId };
    p.timer = setTimeout(() => { if (press !== p) return; press = null; held(p); }, HOLD_MS);
    press = p;
  });
  el.addEventListener("pointermove", (e) => {
    if (press && e.pointerId === press.id && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 10) end();
  });
  for (const type of ["pointerup", "pointercancel", "pointerleave"]) el.addEventListener(type, end);
  // Held: the menu opens; or, where `lift(p, openMenu)` takes it (a file in My files, which can then be slid onto a
  // folder: prototype my_files_folders), the menu waits for the finger to let go without sliding.
  const held = (p) => {
    buzz("tick");
    if (lift && lift(p, () => open(true))) { liftedAt = Date.now(); return; }
    open(true);
  };
  el.addEventListener("contextmenu", (e) => {
    if (e.target.closest("input, textarea, select")) return;
    e.preventDefault();
    if (Date.now() - liftedAt < 1500) return; // (held up already: the phone's own long-press is the same hold)
    const down = !!press || e.pointerType === "touch"; // (a phone's own long-press: the finger is still down)
    if (press && lift) { const p = press; end(); held(p); return; }
    end();
    open(down);
  });
  // The tap that ends a hold doesn't open the item (nor a link inside it).
  el.addEventListener("click", (e) => { if (Date.now() - openedAt < 800) { e.preventDefault(); e.stopPropagation(); } }, true);
  el.addEventListener("dragstart", (e) => { if (press) e.preventDefault(); });
}
