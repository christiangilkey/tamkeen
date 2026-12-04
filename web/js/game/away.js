// Is the app away from the player (the phone showing another app, another window in front)? Asked afresh every time,
// never remembered from one event.
//
// The game used to stop on the page's "hidden" event and wait for "shown" to start again. A phone doesn't always send
// "shown": the owner's Android phone (v0.88.0) left the flashcards' clocks stopped that way with the app in front
// (review/cardtimer.js presence, cf9e19dc4), and a live battle, the farm's and pond's spot-check clocks, the study
// time and the moving colourings stopped on the same word: "my game keeps getting all frozen".
//
// The page's own word (`hidden`) is believed, with two exceptions that show the app to be in front whatever it says:
// - a frame drawn in the last FRAME_MS (a scene's loop calls drew()): a hidden page is given no animation frames;
// - a tap, click, key or scroll in the last HERE_MS. The page saying "hidden" anew ends that trust.
// Scenes driven by animation frames don't ask at all: their frames stop by themselves while the app is away.

export const HERE_MS = 60000;
export const FRAME_MS = 1500;

/** A watch over `doc` (anything with `hidden`). Returns {away, acted(), drew(), hid()}. */
export function awayWatch(doc, { now = () => Date.now(), trust = HERE_MS, frame = FRAME_MS } = {}) {
  let actedAt = -Infinity, drewAt = -Infinity;
  return {
    get away() {
      if (!doc || !doc.hidden) return false;
      const t = now();
      return t - drewAt >= frame && t - actedAt >= trust;
    },
    /** The player did something (a tap, a key). */
    acted() { actedAt = now(); },
    /** A scene drew a frame. */
    drew() { drewAt = now(); },
    /** The page has just said it is hidden. */
    hid() { actedAt = -Infinity; drewAt = -Infinity; },
  };
}

let shared = null;
function watch() {
  if (shared || typeof document === "undefined") return shared;
  shared = awayWatch(document);
  const acted = () => shared.acted();
  for (const type of ["pointerdown", "keydown", "touchstart", "wheel"]) window.addEventListener(type, acted, { capture: true, passive: true });
  document.addEventListener("visibilitychange", () => { if (document.hidden) shared.hid(); });
  return shared;
}
watch();

/** Is the app away from the player now? (Never true outside a page.) */
export function appAway() {
  const w = watch();
  return w ? w.away : false;
}

/** A scene's loop drew a frame: the app is in front. */
export function drew() {
  const w = watch();
  if (w) w.drew();
}
