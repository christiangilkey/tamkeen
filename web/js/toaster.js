// The short messages at the bottom of the screen, or the top in a player ("toasts"), for every shell's toast(). The same words
// are never on screen twice: a message that is already there is taken away and shown afresh, its time
// starting again (a button pressed four times gives one message, not four on top of each other), and
// only the newest MAX_TOASTS stay. Where they sit is the styles' business (app.css: bottom right on a
// computer; mobile.css: inside the screen on a phone). Problems the learner can fix never come here:
// they open the fix popup (components/fixit.js). Every message has an X and can be swiped away (the owner,
// 2026-12-04: "all pop-ups should be able to be swiped away, or they should have an X on them as well").
// tests/js/fixes.test.mjs checks this.

import { icon } from "./icons.js";

export const MAX_TOASTS = 3;

/** How long a plain message stays: 1 second (the owner, 2026-12-04: "These white pop-up bars should only
 * show up for 1 second"). */
export const PLAIN_MS = 1000;

/** How long an error (red) stays: 3 seconds (the owner, 2026-12-04: "Error messages still stay too long. Make
 * them like 3 seconds"). */
export const ERROR_MS = 3000;

/**
 * How long a message stays, for every shell's toast() (the owner's pick B, 2026-12-04). A plain message:
 * PLAIN_MS, whatever its caller asked for. An error: ERROR_MS, likewise. One with a button (Undo, Open,
 * Paste back) keeps its caller's time, so there is time to press it.
 */
export function toastMs({ error = false, action = null, timeout = 5000 } = {}) {
  if (error) return ERROR_MS;
  return action ? timeout : PLAIN_MS;
}

/** How far (px) a message is pushed sideways, or towards the nearest edge, before letting go takes it away. */
export const SWIPE_PX = 56;

/** Whether a drag of `dx`, `dy` px over `ms` milliseconds takes the message away: far enough sideways or
 * towards the edge it sits at, or a quick flick of at least 16px. At the bottom that edge is down (never up);
 * at the top (`top`: in the reel and video players, media.css) it is up, and down, which would push it
 * over the words, only springs back (the owner, 2026-12-04). */
export function swipeGone(dx, dy, ms, { top = false } = {}) {
  const far = Math.max(Math.abs(dx), toEdge(dy, top));
  return far >= SWIPE_PX || (far >= 16 && far / Math.max(ms, 1) > 0.5);
}

/** How far a vertical drag goes towards the edge a message sits at (0 the other way). */
function toEdge(dy, top) {
  return Math.max(0, top ? -dy : dy);
}

/** Take a message off the screen, with its timer (after `later` ms: a swiped one slides out first). */
function drop(el, timers, later = 0) {
  if (el.tkTimer) timers.clearTimeout(el.tkTimer);
  el.tkTimer = null;
  if (later > 0) timers.setTimeout(() => el.remove(), later);
  else el.remove();
}

/**
 * The X and the swipe (pointer events: a finger, a pen or a mouse drag). Pressing a button on the message
 * (Undo, Open, the X) is never a swipe. While it is held its time stops; let go short of a swipe and it
 * springs back with its time starting again.
 */
function makeClosable(el, ms, timers) {
  const x = document.createElement("button");
  x.type = "button";
  x.className = "toast-x";
  x.title = "Close";
  x.setAttribute("aria-label", "Close");
  x.innerHTML = icon("close", 20);
  x.addEventListener("click", (e) => { e.stopPropagation(); drop(el, timers); });
  el.append(x);

  let start = null;
  // Sideways, or towards the edge it sits at: the top half of the window is the top (the players), else the bottom.
  const along = (dx, dy) => (Math.abs(dx) >= toEdge(dy, start.top) ? "x" : "y");
  el.addEventListener("pointerdown", (e) => {
    if (e.button > 0 || (e.target.closest && e.target.closest("button, a"))) return;
    const r = el.getBoundingClientRect();
    start = { x: e.clientX, y: e.clientY, t: e.timeStamp, id: e.pointerId, top: r.top + r.height / 2 < window.innerHeight / 2 };
    try { el.setPointerCapture(e.pointerId); } catch { /* already gone */ }
    if (el.tkTimer) { timers.clearTimeout(el.tkTimer); el.tkTimer = null; }
    el.classList.add("dragging");
  });
  el.addEventListener("pointermove", (e) => {
    if (!start || e.pointerId !== start.id) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    const far = along(dx, dy) === "x" ? dx : toEdge(dy, start.top) * (start.top ? -1 : 1);
    el.style.transform = along(dx, dy) === "x" ? `translateX(${dx}px)` : `translateY(${far}px)`;
    el.style.opacity = String(Math.max(0.25, 1 - Math.abs(far) / (SWIPE_PX * 3)));
  });
  const end = (e, cancelled) => {
    if (!start || e.pointerId !== start.id) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y, held = e.timeStamp - start.t, top = start.top;
    const way = along(dx, dy);
    start = null;
    el.classList.remove("dragging");
    if (!cancelled && swipeGone(dx, dy, held, { top })) {
      el.style.transform = way === "x" ? `translateX(${dx < 0 ? -120 : 120}%)` : `translateY(${top ? -120 : 120}%)`;
      el.style.opacity = "0";
      drop(el, timers, 160);
      return;
    }
    el.style.transform = "";
    el.style.opacity = "";
    if (el.isConnected) el.tkTimer = timers.setTimeout(() => { el.tkTimer = null; el.remove(); }, ms);
  };
  el.addEventListener("pointerup", (e) => end(e, false));
  el.addEventListener("pointercancel", (e) => end(e, true));
}

/**
 * Show `message` in `box` (the #toasts strip) for `ms` milliseconds. `build()` makes its element (the
 * words, an action button); the X goes after them. Returns that element (a caller may add to it: the game
 * puts an icon first). `timers` (for tests) has setTimeout / clearTimeout.
 */
export function placeToast(box, message, { error = false, ms = 5000, build, timers = globalThis } = {}) {
  const text = String(message ?? "");
  for (const el of [...box.children]) {
    if (el.dataset && el.dataset.text === text && el.classList.contains("error") === !!error) drop(el, timers);
  }
  const el = build();
  el.dataset.text = text;
  if (typeof document !== "undefined" && typeof el.addEventListener === "function") makeClosable(el, ms, timers);
  box.append(el);
  while (box.children.length > MAX_TOASTS) drop(box.children[0], timers);
  el.tkTimer = timers.setTimeout(() => { el.tkTimer = null; el.remove(); }, ms);
  return el;
}
