// A button that only takes a press that began on it (the owner, 2026-12-14: in a battle, tapping a move often also
// picked the answer that came up under his finger, so he never got to choose it himself).
//
// Why it happened: a move goes off as the finger lifts (pointerup, a hold move) or on its click, and its question is
// drawn on the next frame, docked where the moves were. On a phone the browser makes the tap's click a moment after
// the finger lifts (Chrome on Android, Safari on iPhone), and it aims that click at whatever is under the finger then:
// by then that can be an answer button. So the one tap chose the move and the answer.
//
// The fix: an answer button remembers a pointerdown on itself; a click from a finger, pen or mouse counts only when a
// press began on that button after it appeared. A tap that started on a move never did. A click from the keyboard
// (Enter or Space on a focused button) or from code (the controller, btn.click()) has detail 0 and always counts.
// A browser with no pointer events (very old) gets a short guard instead: no clicks for GUARD_MS after it appeared.

export const GUARD_MS = 300;

/** Watch `btn` (anything with addEventListener). Returns `ok(e)`: whether the click event `e` may press it.
 *  `now` is for tests. */
export function freshPress(btn, { now = () => performance.now(), pointerEvents = typeof PointerEvent === "function" } = {}) {
  const shownAt = now();
  let downs = new Set(); // pointers that went down on this button
  btn.addEventListener("pointerdown", (e) => { downs.add(e.pointerId); });
  // (a press that slid off and was cancelled no longer counts; the up itself keeps it, since the click comes after)
  btn.addEventListener("pointercancel", (e) => { downs.delete(e.pointerId); });
  return (e) => {
    if (!e || !e.detail) return true; // the keyboard or code: no finger to carry over
    if (!pointerEvents) return now() - shownAt >= GUARD_MS;
    // a click from a pointer: a press must have begun on this very button (any pointer: the click's own pointerId is
    // not given everywhere)
    const ok = downs.size > 0;
    downs = new Set();
    return ok;
  };
}
