// Space is the jump in a battle (prototype adv_jump; the owner, 2026-12-28: "have spacebar be jump on desktop"), whatever
// button the mouse or a finger pressed last. Only a button reached with the Tab key keeps Space as its press, for whoever
// plays by the keyboard's focus, and a text box, where it types.

/** Is somebody writing there? Then a key is a letter, never one of the game's (J, K, U, I are moves, WASD walks). */
export const typingIn = (el) => !!(el && el.closest && el.closest("input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=range]), textarea, select, [contenteditable]:not([contenteditable=false])"));

/** Listen on `win` for Space, on the battle's screen `wrap` for its clicks.
 *    busy()        something else owns Space now: a card is open or on its way, a shot is being aimed, a dialog is up
 *    off()         no jumps at all just now (the battle is over, a card or a dialog is up)
 *    jump()        jump
 *    active()      what has the focus
 *  Returns the way to stop. */
export function jumpKeys({ win, wrap, busy, off, jump, active }) {
  // Whose press this is, seen before anything acts on it: the card it marks may close with it, the shot it fires is gone by
  // the time it gets here. Such a press never jumps as well, however long it is held; the next one does.
  let taken = false;
  const see = (e) => { if (e.code === "Space" && !e.repeat) taken = !!(busy() || off()); };
  const key = (e) => {
    if (e.code !== "Space" || off()) return;
    const on = e.target && e.target.closest ? e.target : null, btn = on && on.closest("button, [role='button']");
    if (on && on.closest("input, textarea, select, [contenteditable]")) return;
    if (btn && btn.matches(":focus-visible")) return;
    e.preventDefault(); // (held down too: the page under the battle never scrolls)
    if (btn) btn.blur(); // (not a second press of the button the mouse left the focus on)
    if (!e.repeat && !taken) jump();
  };
  // A button of the battle pressed with the mouse or a finger lets go of the focus, before its own press runs: the box it
  // may open then gives the focus back to nobody, and Space jumps.
  const letGo = (e) => {
    const btn = e.detail > 0 && e.target && e.target.closest && e.target.closest("button");
    if (btn && btn === active() && !btn.closest(".rp-dock, .lb-quiz, .lb-end")) btn.blur();
  };
  win.addEventListener("keydown", see, true);
  win.addEventListener("keydown", key);
  wrap.addEventListener("click", letGo, true);
  return () => { win.removeEventListener("keydown", see, true); win.removeEventListener("keydown", key); wrap.removeEventListener("click", letGo, true); };
}
