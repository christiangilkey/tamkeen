// The game's look for everything that opens over a game screen (prototype game_popups; DESIGN.md sections 6 and 7; the
// owner, 2026-12-25: "some things in the pop-ups in adventure mode don't get the gamified screen look. Like the new folder
// pop-up").
//
// Where a popup opens decides how it looks, not which popup it is: while a game fills the screen (Adventure, battles,
// raids, the pond, the farm: `.live-wrap`), the page wears the class `px-game`, and css/gamelook.css dresses every
// box, sheet, menu, message and guide under it in the game's stepped frame, pixel font and pixel buttons. The line icons
// turn into pixel ones there too (pixelicons.js). So a popup made tomorrow gets the look with no work of its own, and a
// screen without a game is never touched. components/modal.js starts the watch, for every shell of the app.

import { feature } from "./prototype.js";
import { pixelIconCss, pixelUnit } from "./pixelicons.js";

/** The screens a game fills, with the pixel-look cards in them. */
export const GAME_SCREEN = ".live-wrap";
/** What opens over one of them from the page itself. */
export const OVER_GAME = ".modal-back, .sel-sheet-back, .ctxmenu, .tour";
/** Longer than this, an explanation is read rather than glanced at: it keeps the app's plain font (DESIGN.md section 4). */
export const LONG_TEXT = 140;
/** Less than this gone from the screen's height is the browser's own bar, not a keyboard. */
const KEYBOARD_MIN = 120;

/** Is this page in the game's look now? */
export const inGameLook = (doc = document) => feature("game_popups") && !!doc.querySelector(GAME_SCREEN);

/** Mark the explanations of a popup that has a long one: they all keep the plain font then, so that the steps of one
 * guide never change font halfway. */
export function markLong(popup) {
  const prose = [...popup.querySelectorAll("p, li, dd, td")];
  const long = prose.some((el) => el.textContent.trim().length > LONG_TEXT);
  for (const el of prose) el.classList.toggle("px-long", long);
}

/** How much of the screen a keyboard leaves: {top, height} in px, or null while none is up. `view` is
 * window.visualViewport: phones' browsers lay the keyboard over the page and make only this smaller. */
export function keyboardRoom(view, screenHeight) {
  if (!view || view.scale > 1.01 || screenHeight - view.height < KEYBOARD_MIN) return null;
  return { top: Math.round(view.offsetTop), height: Math.round(view.height) };
}

let started = false;
/** Keep the page in step with what is on it (once; the first popup's code starts it). */
export function watchGameLook(doc = document, win = window) {
  if (started || !doc.body || typeof MutationObserver === "undefined") return;
  started = true;
  const root = doc.documentElement;
  let on = false;

  // A popup is filled after it opens, and its words are translated after that: looked at again whenever it changes.
  const watched = new WeakSet();
  const watchPopup = (el) => {
    if (watched.has(el)) return;
    watched.add(el);
    markLong(el);
    new MutationObserver(() => { if (on) markLong(el); }).observe(el, { childList: true, subtree: true, characterData: true });
  };

  // One pixel of an icon covers whole pixels of the screen, at the three sizes they come in (css/gamelook.css).
  const units = () => {
    const dpr = win.devicePixelRatio || 1;
    for (const [name, want] of [["--px-1", 1], ["--px-2", 1.4], ["--px-3", 2]]) root.style.setProperty(name, `${pixelUnit(dpr, want).toFixed(4)}px`);
    win.matchMedia?.(`(resolution: ${dpr}dppx)`).addEventListener?.("change", units, { once: true });
  };

  // The keyboard: a popup lives in the part of the screen it leaves, so it never covers the box typed in or the buttons.
  const room = () => {
    const free = on ? keyboardRoom(win.visualViewport, win.innerHeight) : null;
    root.classList.toggle("px-keys", !!free);
    if (free) { root.style.setProperty("--px-top", `${free.top}px`); root.style.setProperty("--px-room", `${free.height}px`); }
  };
  win.visualViewport?.addEventListener("resize", room);
  win.visualViewport?.addEventListener("scroll", room);

  const look = () => {
    const now = inGameLook(doc);
    if (now && !doc.getElementById("px-icons")) { // (made the first time a game opens with the switch on)
      const style = doc.createElement("style");
      style.id = "px-icons";
      style.textContent = pixelIconCss(".px-game");
      doc.head.append(style);
      units();
    }
    if (now !== on) { on = now; root.classList.toggle("px-game", on); room(); }
    if (on) for (const el of doc.querySelectorAll(OVER_GAME)) watchPopup(el);
  };
  // (Games and popups are all children of the page's body. The change is made before the page is next drawn.)
  new MutationObserver(look).observe(doc.body, { childList: true });
  look();
}
