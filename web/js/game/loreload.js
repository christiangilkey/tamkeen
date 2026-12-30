// The lore loading screen (prototype "lore_loading"; the owner, 2026-12-12, decisions 19 and 20 A): where the game
// would show a dark, empty screen while its pictures arrive, one line from the world's story instead, with three
// dots that jump one at a time ("Waking up Muffles . . ."; still dots with reduce motion). One pool everywhere, a
// line picked at random each time. Nothing shows if the wait is over within LORE_DELAY, and the game never waits
// longer so a line can be read.
//   loreWait(canvas)  render.js sceneGate: a scene's first frame is held back (nothing drawn yet); the line comes over
//                     the canvas after LORE_DELAY if it's still waiting
//   loreDone(canvas)  sceneGate: its first whole frame is up; the line goes (and so does a cover, below)
//   loreCover()       a dark full-screen panel at once, for a gap with nothing behind it (an Adventure area being
//                     made, a "Connecting…" dialog closing before the battle screen); the battle screen's own wait
//                     takes it over with the same line. Returns { done }.
//   lorePicture(c) the last picture of a canvas instead of a dark panel, till the next battle screen is up.
//   loreHolder()      the same line in a page (the Games tab while its code arrives). Returns { el, done }.
import { feature } from "../prototype.js";
import { t } from "../i18n.js";
import { said } from "./waywords.js";

/** The owner's eight (2026-12-12; some in his own words, kept as he wrote them). */
export const LORE_LINES = ["Waking up Muffles", "Conjuring lost words", "Shooing the gulls", "Blowing purple fog away",
  "Lighting Waystones", "Listening to Echoes", "Rubbing Lamps", "Summoning Ifrit"];
export const LORE_DELAY = 300; // ms: a shorter wait shows nothing (decision 20 A)
export const COVER_MAX = 8000; // ms: a cover nobody took over goes by itself (a battle that never opened, a module that never came)
export const PICTURE_MAX = 20000; // ms: a held picture (lorePicture) whose next scene is still loading may stay this long, no longer
const COVER_LOOK = 250; // ms: how often a cover looks whether the battle screen it waited for has closed again

let last = -1;
/** A line at random, not the one shown last. */
export function pickLine(rand = Math.random) {
  let i = Math.floor(rand() * LORE_LINES.length) % LORE_LINES.length;
  if (i === last) i = (i + 1) % LORE_LINES.length;
  last = i;
  return said(LORE_LINES[i]);
}

// (asked at most once a second: sceneGate asks on every held frame, 30-55 a second, so switched off it costs nothing)
let onAt = -1e9, onWas = false;
const on = () => {
  const now = Date.now();
  if (now - onAt > 1000) { onAt = now; try { onWas = typeof document !== "undefined" && feature("lore_loading"); } catch { onWas = false; } }
  return onWas;
};

/** The line with its three dots (the dots are spans so each can jump on its own; app.css .lore-dots). */
export function loreLine(line) {
  const p = document.createElement("p");
  p.className = "lore-line";
  const words = document.createElement("span");
  words.textContent = t(line);
  const dots = document.createElement("span");
  dots.className = "lore-dots";
  dots.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 3; i++) { const d = document.createElement("i"); d.textContent = "."; dots.append(d); }
  p.append(words, dots);
  return p;
}

function panel(line, cls) {
  const el = document.createElement("div");
  el.className = `lore-load ${cls}`;
  el.setAttribute("role", "status");
  el.append(loreLine(line));
  return el;
}

// ---------- over a canvas whose first frame is held back ----------
const waits = new WeakMap(); // canvas → { line, el, timer, follow }
let cover = null; // { el, line, timer, shown, gone }

/** Laid exactly over the canvas, as its sibling (same containing block, so the canvas's offsets place it). */
function place(el, canvas) {
  el.style.left = `${canvas.offsetLeft}px`; el.style.top = `${canvas.offsetTop}px`;
  el.style.width = `${canvas.offsetWidth}px`; el.style.height = `${canvas.offsetHeight}px`;
}

function showOver(canvas, w) {
  if (!canvas.isConnected || waits.get(canvas) !== w) return;
  w.el = panel(w.line, "lore-over");
  place(w.el, canvas);
  canvas.after(w.el);
  const follow = () => { // (the canvas may change size as the screen settles)
    if (!w.el) return;
    if (!canvas.isConnected) { w.el.remove(); w.el = null; waits.delete(canvas); return; }
    place(w.el, canvas);
    w.follow = requestAnimationFrame(follow);
  };
  w.follow = requestAnimationFrame(follow);
}

/** A held-back first frame on `canvas` (called each held frame: cheap after the first). */
export function loreWait(canvas) {
  if (waits.has(canvas) || !on()) return;
  const w = { line: cover ? cover.line : pickLine(), el: null, timer: 0, follow: 0 };
  waits.set(canvas, w);
  if (cover && cover.picture && canvas.closest && canvas.closest(".live-wrap")) { cover.next = canvas; return; } // (a still picture stays till the next scene's first whole frame: loreDone)
  if (cover && canvas.closest && canvas.closest(".live-wrap")) { // the battle screen takes the cover's place
    const shown = cover.shown;
    dropCover();
    if (shown) showOver(canvas, w);
    else w.timer = setTimeout(() => showOver(canvas, w), LORE_DELAY);
    return;
  }
  w.timer = setTimeout(() => showOver(canvas, w), LORE_DELAY);
}

/** `canvas` has shown a whole frame (or gave up waiting): its line goes, with a cover it took over. */
export function loreDone(canvas) {
  const w = waits.get(canvas);
  if (w) {
    waits.delete(canvas);
    clearTimeout(w.timer);
    cancelAnimationFrame(w.follow);
    if (w.el) { const el = w.el; w.el = null; el.classList.add("lore-out"); setTimeout(() => el.remove(), 200); }
  }
  if (cover && canvas.closest && canvas.closest(".live-wrap")) dropCover(true);
}

// ---------- a full-screen cover over a gap ----------
function dropCover(softly = false) {
  if (!cover) return;
  const c = cover;
  cover = null;
  clearTimeout(c.timer); clearTimeout(c.gone); clearInterval(c.look);
  if (softly && c.picture) { c.el.style.transitionDuration = ".45s"; c.el.style.opacity = "0"; c.el.style.pointerEvents = "none"; setTimeout(() => c.el.remove(), 480); } else c.el.remove();
}

/** Dark at once (so the page underneath never flashes), the line after LORE_DELAY. */
export function loreCover() {
  if (cover && cover.picture) { const c = cover; return { done() { if (cover === c) dropCover(); } }; }
  if (!on()) return { done() {} };
  dropCover();
  const c = { line: pickLine(), el: null, timer: 0, gone: 0, look: 0, shown: false, saw: false };
  c.el = panel(c.line, "lore-cover");
  document.body.append(c.el);
  c.timer = setTimeout(() => { c.shown = true; c.el.classList.add("lore-shown"); }, LORE_DELAY);
  c.gone = setTimeout(() => { if (cover === c) dropCover(); }, COVER_MAX);
  // (a battle screen that came and closed before its first frame: the cover goes with it)
  c.look = setInterval(() => { if (document.querySelector(".live-wrap")) c.saw = true; else if (c.saw && cover === c) dropCover(); }, COVER_LOOK);
  cover = c;
  return { done() { if (cover === c) dropCover(); } };
}

/** The last picture of `canvas` held on the screen, on `ground` (a colour), with no line, until the next battle screen has its
 * first whole frame; then it fades into that (prototype last_ending: from the study to the way home without a loading screen). */
export function lorePicture(canvas, ground = "#2e222f") {
  dropCover();
  const el = document.createElement("div"), c = { line: pickLine(), el, timer: 0, gone: 0, look: 0, shown: false, saw: true, picture: true }, q = document.createElement("canvas"), r = canvas.getBoundingClientRect();
  q.width = canvas.width; q.height = canvas.height; q.getContext("2d").drawImage(canvas, 0, 0);
  el.className = "lore-cover"; el.style.background = ground; q.style.cssText = `position:absolute;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;image-rendering:pixelated`; el.append(q); document.body.append(el);
  const end = Date.now() + PICTURE_MAX, late = () => { if (cover !== c) return; if (Date.now() < end && c.next && c.next.isConnected && waits.has(c.next)) c.gone = setTimeout(late, COVER_LOOK); else dropCover(); }; // (a scene still loading keeps it, else there is a dark gap; its gate gives up by itself)
  c.gone = setTimeout(late, COVER_MAX); cover = c;
}

/** The line inside a page that is still arriving (no dark panel: the page's own background). */
export function loreHolder() {
  if (!on()) return null;
  const el = panel(pickLine(), "lore-page");
  const timer = setTimeout(() => el.classList.add("lore-shown"), LORE_DELAY);
  return { el, done() { clearTimeout(timer); el.remove(); } };
}
