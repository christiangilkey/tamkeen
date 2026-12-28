// The four moves as a fanned hand of upright papyrus cards at the foot of a battle (prototype "cards_hand"; the owner,
// 2026-12-28: "the moves should be like a card selector"). The moves, their waits, keys and rules stay livebattle-ui.js's;
// here is how the hand hears fingers and the mouse, and how its cards turn. Its look is in app.css, "a hand of cards".
//
//   A tap plays the card at once: a fight doesn't stop to be asked twice.
//   Held down it charges, as the buttons do.  A flick up plays it too.
//   Sliding along the hand lifts the card under the finger; let go it is played, let go low down it goes back.
//
// Each card has an upright strip of the hand's whole height to itself, side by side with no gap (the cards lean and
// overlap, the strips don't): a finger always means one card, the one it is over.

/** A finger must be this far into the next strip (px) before the card under it changes: a tap that rolls stays its own. */
export const CROSS_PX = 10;
/** This far up from where it came down (px), before FLICK_MS: a flick. */
export const FLICK_PX = 36, FLICK_MS = 350;
/** Let go under this share of the hand's height after sliding, the card goes back. */
export const LOW = 2 / 3;

/**
 * The hand's fingers. The page gives the strips and what the battle can do; nothing here knows the DOM.
 *   strips()      [{left, right, top, bottom}] of the four cards' strips, in their order on the hand (as they stand on screen)
 *   can(i)        there is a card at i (an empty place is passed over)
 *   hold(i, id)   the card at i is pressed down by finger `id`: true when it charges
 *   drop(id)      that finger no longer charges anything (nothing goes off)
 *   play(i, id)   finger `id` let go of the card, or flicked it: it goes (charged or not, the page knows)
 *   lift(list)    the cards under a finger now, by place
 * Several fingers at once are each their own (two thumbs).
 */
export function handFingers({ strips, can = () => true, hold, drop, play, lift = () => {} }) {
  const fingers = new Map();
  const at = (x, was = -1) => {
    const list = strips();
    if (was >= 0 && list[was] && x >= list[was].left - CROSS_PX && x <= list[was].right + CROSS_PX) return was;
    let best = -1, near = Infinity;
    list.forEach((s, i) => { const d = x < s.left ? s.left - x : x > s.right ? x - s.right : 0; if (d < near) { near = d; best = i; } });
    return best;
  };
  const show = () => lift([...fingers.values()].map((f) => f.i).filter((i) => i >= 0));
  return {
    down(id, x, y, now) {
      const i = at(x);
      if (i < 0 || !can(i) || fingers.has(id)) return false;
      fingers.set(id, { i, x0: x, y0: y, t0: now, slid: false });
      hold(i, id);
      show();
      return true;
    },
    move(id, x, y, now) {
      const f = fingers.get(id);
      if (!f) return;
      if (f.y0 - y >= FLICK_PX && now - f.t0 <= FLICK_MS && Math.abs(x - f.x0) < f.y0 - y) { fingers.delete(id); play(f.i, id); show(); return; }
      const i = at(x, f.i);
      if (i === f.i || !can(i)) return;
      drop(id);
      f.i = i; f.slid = true; f.y0 = y; f.x0 = x; f.t0 = now; // (a flick or a charge starts afresh with the new card)
      hold(i, id);
      show();
    },
    up(id, x, y) {
      const f = fingers.get(id);
      if (!f) return;
      fingers.delete(id);
      const s = strips()[f.i];
      if (f.slid && s && y > s.top + (s.bottom - s.top) * LOW) drop(id); else play(f.i, id);
      show();
    },
    cancel(id) { if (fingers.delete(id)) { drop(id); show(); } },
    clear() { for (const id of [...fingers.keys()]) { fingers.delete(id); drop(id); } show(); },
    on: (id) => fingers.has(id),
  };
}

/** A card turned over in its place: half a turn, `change` at its edge (the face or the back), and the other half. */
export function turnOver(card, change, calm) {
  if (calm || !card.animate) { change(); return; }
  const a = card.animate([{ scale: "1 1" }, { scale: "0 1" }], { duration: 90, easing: "ease-in" });
  a.finished.catch(() => {}).then(() => { change(); card.animate([{ scale: "0 1" }, { scale: "1 1" }], { duration: 130, easing: "ease-out" }); });
}
