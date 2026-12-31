// The four moves as a fanned hand of upright papyrus cards at the foot of a battle (prototype "cards_hand"; the owner,
// 2026-12-28: "the moves should be like a card selector"). The moves, their waits, keys and rules stay livebattle-ui.js's;
// here is how the hand hears fingers and the mouse, and how its cards turn. Its look is in app.css, "a hand of cards".
//
//   A tap plays the card at once: a fight doesn't stop to be asked twice. Whatever the finger does, a press plays its card
//   unless it clearly takes it back (the owner, 2026-12-29: "sometimes just tapping the card won't play it").
//   Held down it charges, as the buttons do.  A flick up plays it too.
//   Sliding along the hand lifts the card under the finger; let go it is played, brought down low it goes back.
//
// Each card has an upright strip of the hand's whole height to itself, side by side with no gap (the cards lean and
// overlap, the strips don't): a finger always means one card, the one it is over.

/** A finger must be this far into the next strip (px) before the card under it changes: a tap that rolls stays its own. */
export const CROSS_PX = 20;
/** This far up from where it came down (px), before FLICK_MS: a flick. */
export const FLICK_PX = 36, FLICK_MS = 350;
/** After sliding, let go under this share of the hand's height and DOWN_PX lower than the finger has been, the card goes back. */
export const LOW = 2 / 3, DOWN_PX = 30;
/** (prototype card_drag) So far up (px), and more up than sideways: the card leaves the hand with the finger. */
export const DRAG_PX = 20;
/** A dragged card let go short of the fight is played as a tapped one, unless it had been this far out of the hand (px) and was
 * then brought back down so far. Let go within FLICK_MS it is a tap whatever it did. */
export const OUT_PX = 60, BACK_PX = 24;

/**
 * The hand's fingers. The page gives the strips and what the battle can do; nothing here knows the DOM.
 *   strips()      [{left, right, top, bottom}] of the four cards' strips, in their order on the hand (as they stand on screen)
 *   can(i)        there is a card at i (an empty place is passed over)
 *   hold(i, id)   the card at i is pressed down by finger `id`: true when it charges
 *   drop(id)      that finger no longer charges anything (nothing goes off)
 *   play(i, id)   finger `id` let go of the card, or flicked it: it goes (charged or not, the page knows)
 *   lift(list)    the cards under a finger now, by place
 *   drag          (prototype card_drag) null, or the card in the finger's hand: start(i, id, x, y, x0, y0) true when it can be
 *                 lifted; move(id, x, y); over(id) it is over the fight; home(id) back to its place. Let go it is played,
 *                 play(i, id, true), over the fight or not, unless it was taken back (OUT_PX, BACK_PX).
 * Several fingers at once are each their own (two thumbs).
 */
export function handFingers({ strips, can = () => true, hold, drop, play, lift = () => {}, drag = null }) {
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
      if (fingers.has(id)) this.cancel(id); // (its letting go was never told: a finger can't come down twice)
      const i = at(x);
      if (i < 0 || !can(i)) return false;
      fingers.set(id, { i, x0: x, y0: y, t0: now, top: y, slid: false });
      hold(i, id);
      show();
      return true;
    },
    move(id, x, y, now) {
      const f = fingers.get(id);
      if (!f) return;
      f.top = Math.min(f.top, y);
      if (f.drag) { drag.move(id, x, y); return; }
      if (drag && !f.stays && f.y0 - y >= DRAG_PX && Math.abs(x - f.x0) < f.y0 - y) { if (drag.start(f.i, id, x, y, f.x0, f.y0)) { f.drag = true; return; } f.stays = true; }
      if (!drag && f.y0 - y >= FLICK_PX && now - f.t0 <= FLICK_MS && Math.abs(x - f.x0) < f.y0 - y) { fingers.delete(id); play(f.i, id); show(); return; }
      const i = at(x, f.i);
      if (i === f.i || !can(i)) return;
      drop(id);
      f.i = i; f.slid = true; f.y0 = y; f.x0 = x; f.t0 = now; // (a flick or a charge starts afresh with the new card)
      hold(i, id);
      show();
    },
    up(id, x, y, now = Infinity) {
      const f = fingers.get(id);
      if (!f) return;
      fingers.delete(id);
      if (f.drag) {
        const back = f.y0 - f.top > OUT_PX && y - f.top > BACK_PX && now - f.t0 > FLICK_MS;
        if (drag.over(id) || !back) play(f.i, id, true); else { drop(id); drag.home(id); }
        show();
        return;
      }
      const s = strips()[f.i];
      if (f.slid && s && y - f.top >= DOWN_PX && y > s.top + (s.bottom - s.top) * LOW) drop(id); else play(f.i, id);
      show();
    },
    cancel(id) { const f = fingers.get(id); if (!f) return; fingers.delete(id); drop(id); if (f.drag) drag.home(id); show(); },
    clear() { for (const [id, f] of [...fingers]) { fingers.delete(id); drop(id); if (f.drag) drag.home(id); } show(); },
    on: (id) => fingers.has(id),
  };
}

/** A card turned over in its place: half a turn, `change` at its edge (the face or the back), and the other half. */
export function turnOver(card, change, calm) {
  if (calm || !card.animate) { change(); return; }
  const a = card.animate([{ scale: "1 1" }, { scale: "0 1" }], { duration: 90, easing: "ease-in" });
  a.finished.catch(() => {}).then(() => { change(); card.animate([{ scale: "0 1" }, { scale: "1 1" }], { duration: 130, easing: "ease-out" }); });
}
