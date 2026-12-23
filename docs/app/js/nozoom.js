// No pinch zoom of the whole app (the owner, 2026-12-18: "If there's a way we could disable the pinch to zoom as well ...
// because I think that tends to mess up the formatting of like the size of the image especially on the web app on the
// phone"). A pinch made the page larger than the screen and left it panned a little to the side, with buttons cut off.
// Three things, as no single one works everywhere:
//   1. The viewport line in both index.html files fixes the scale at 1 (Android Chrome and the Android app).
//   2. app.css lets fingers only scroll (html { touch-action: pan-x pan-y }), which iPhones follow too.
//   3. Safari ignores 1 on purpose and has pinch events of its own, stopped here.
// What stays: a lesson's pages have their own pinch (components/pagesheet.js), the arena its own zoom, a computer its
// Ctrl and + zoom, and a phone its own zoom for people who need it (iPhone: Settings, Accessibility, Zoom. Android:
// Chrome's "Force enable zoom", which overrides 1 and 2). Text size in Settings is untouched. Shared by every version.
const GAME_SCREENS = ".live-wrap, .battle-wrap, .habitat";
const TEXT_BOXES = 'input, textarea, [contenteditable="true"]';

export function startNoZoom(doc = document) {
  const stop = (e) => { if (e.cancelable !== false) e.preventDefault(); };
  for (const type of ["gesturestart", "gesturechange"]) doc.addEventListener(type, stop, { passive: false });
  // A finger held on a game screen opens no phone menu (copy, save the picture): a held move button, a held crop. The
  // words there can't be marked either (app.css, user-select). Text boxes keep their menu, for paste, and so does a mouse.
  doc.addEventListener("contextmenu", (e) => {
    const on = e.target?.closest?.(GAME_SCREENS);
    if (on && e.pointerType !== "mouse" && !e.target.closest(TEXT_BOXES)) stop(e);
  });
}
