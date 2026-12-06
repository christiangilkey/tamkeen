// The streak flame (the owner, 2026-11-28: "the fire should be animated, and the bigger it gets, the more intense
// the fire should get, capping out at like 30 days"). Six hand-drawn stages, 12x12 pixels with 4 flicker frames
// each (game/art-src/ui/streak/streak_1..6.aseprite, exported to web/game-art/ui/streak/), shown at 2x. The
// flicker is a CSS animation (.streak-fire in app.css): still under "reduce motion", paused while the page is hidden.
// Used by the daily streak's badge on the Games page and by the flame beside each friend's name.

/** The first day of each stage: 1 day small, 3, 7 taller and brighter, 14 with sparks, 21 a blaze, 30+ the top. */
export const FIRE_STAGES = [1, 3, 7, 14, 21, 30];

/** The stage for a streak of `days` (0 for no streak, then 1-6; stays 6 from 30 days on). */
export function fireStage(days) {
  const n = Number(days) || 0;
  let stage = 0;
  FIRE_STAGES.forEach((from, i) => { if (n >= from) stage = i + 1; });
  return stage;
}

/** The classes of the flame for a streak: its stage, "cold" for no streak (grey, still), "still" when today's
 *  cards are still to do (faded, still: the flame isn't lit yet). */
export function fireClass(days, { still = false } = {}) {
  const stage = fireStage(days);
  return `streak-fire s${stage || 1}${stage ? "" : " cold"}${stage && still ? " still" : ""}`;
}

let watching = false;
/** Pauses every flame while the page is hidden (the browser slows hidden pages anyway; this stops them). */
function watchVisibility() {
  if (watching || typeof document === "undefined") return;
  watching = true;
  const set = () => document.documentElement.classList.toggle("page-hidden", document.hidden);
  document.addEventListener("visibilitychange", set);
  set();
}

/** The flame as HTML (decoration only: the badge around it carries the words). */
export function fireHtml(days, opts) {
  watchVisibility();
  return `<span class="${fireClass(days, opts)}" aria-hidden="true"></span>`;
}

/** Changes a flame made by fireHtml to another streak. */
export function setFire(el, days, opts) {
  if (el) el.className = fireClass(days, opts);
}
