// A move card dragged out of the hand into the fight (prototype card_drag; the owner, 2026-12-29: "I want you to be able to drag
// the card up from the bottom part up to the game itself or into the game for it to activate as well"). When a finger drags and
// when it taps: cardhand.js. What a card let go does: livebattle-ui.js, as for a tap. Here is how it moves.
//
// The card itself follows the finger, so its place in the hand is the gap, and what it says ("Too far", its seconds) goes on
// being true. It stands over the finger, see-through over the fight: neither hides a warning. Measured once as it is lifted;
// after that only its transform changes.

import { t } from "../i18n.js";

const GROW = 1.12, TILT = 5, RISE_PX = 48, HOME_MS = 160, SHAKE_MS = 260, KEY = "tamkeenCardDrag";
/** The first of these fights says nothing yet, and it is said once. */
export const TEACH_FROM = 4;

const STYLE = `
.live-wrap.cards-hand.cards-hand .lb-side > .lb-moves.cd-on { clip-path: none; z-index: 40; }
.cards-hand .lb-moves .lb-move.cd-held.cd-held.cd-held { z-index: 6; }
.cards-hand .lb-moves .lb-move.cd-held .lh-card { transition: opacity .1s linear; will-change: transform; background-image: var(--lh-face); }
/* (held still over the fight it charges: a gold rim rises round it, whole when letting go is the heavy one) */
.cards-hand .lb-moves .lb-move.cd-held.cd-held .lh-card .lb-charge { box-shadow: 0 0 0 calc(3 * var(--art, 2px)) #f79617; clip-path: inset(calc((1 - var(--hold, 0)) * 116% - 8%) -12px -12px -12px); }
.cards-hand .lb-moves .lb-move.cd-held.resting .lh-card { background-image: var(--lh-back); }
.cards-hand .lb-moves .lb-move.cd-over .lh-card { opacity: .75; }
.cards-hand .lb-moves .lb-move.cd-over:is(.cm-toofar, .resting) .lh-card { opacity: .88; } /* (what it says is why it can't go: read first) */
/* (while anything warns of a blow, the ground is read through it) */
.cards-hand .lb-moves.cd-warn.cd-warn .lb-move.cd-over .lh-card { opacity: .5; }
.cards-hand .lb-moves .lb-move.cd-over:not(.resting, .cm-toofar) .lh-card { box-shadow: 0 0 0 var(--art, 2px) #2e222f, 0 0 0 calc(2 * var(--art, 2px)) #fbff86; }
.cd-edge { position: absolute; z-index: 3; inset: 0; pointer-events: none; box-shadow: inset 0 0 0 var(--art, 2px) #f9c22b, inset 0 0 0 calc(2 * var(--art, 2px)) #2e222f; opacity: 0; transition: opacity .12s linear; }
.cd-edge.on { opacity: 1; }
.cd-pixels { visibility: hidden; position: absolute; z-index: 50; left: 0; top: 0; pointer-events: none; image-rendering: pixelated; }
`;

/** How far the card stands over where it was picked up, `up` px on its way: its foot over the finger after RISE_PX. */
export const riseOf = (up, full) => full * Math.max(0, Math.min(1, up / RISE_PX));

/** `box` the hand, `arena` the fight's picture, `cardOf(i)` the card at place i of the hand. */
export function newDrag({ box, arena, cardOf, calm }) {
  if (!document.getElementById("cd-style")) document.head.append(Object.assign(document.createElement("style"), { id: "cd-style", textContent: STYLE }));
  const edge = Object.assign(document.createElement("i"), { className: "cd-edge" });
  edge.setAttribute("aria-hidden", "true");
  arena.append(edge);
  const held = new Map();
  let homing = 0;
  const lit = () => edge.classList.toggle("on", [...held.values()].some((d) => d.over));
  const tidy = () => { if (!held.size && !homing) box.classList.remove("cd-on"); };
  const bare = (d) => { d.btn.classList.remove("cd-held", "cd-over"); for (const k of ["transform", "translate", "transition", "transformOrigin"]) d.card.style[k] = ""; };
  const place = (d) => {
    const dx = d.x - d.x0, dy = d.y - d.y0, up = riseOf(-dy, d.full), y = dy - up;
    d.dx = dx; d.dy = y;
    d.card.style.transform = `translate(${Math.round(dx)}px, ${Math.round(y)}px)${calm() ? "" : ` rotate(${(TILT * Math.max(-1, Math.min(1, 0.4 + dx / 80))).toFixed(1)}deg)`} scale(${GROW})`;
    const cx = d.at.x + dx, cy = d.at.y + y, over = cx > d.field.left && cx < d.field.right && cy > d.field.top && cy < d.field.bottom;
    if (over !== d.over) { d.over = over; d.btn.classList.toggle("cd-over", over); lit(); }
  };
  return {
    on: () => held.size > 0,
    warn: (on) => { if (held.size) box.classList.toggle("cd-warn", on); },
    over: (id) => !!(held.get(id) && held.get(id).over),
    start(i, id, x, y, x0 = x, y0 = y) {
      const card = cardOf(i), btn = card && card.closest(".lb-move");
      if (!card) return false;
      for (const a of card.getAnimations ? card.getAnimations() : []) { try { a.finish(); } catch { a.cancel(); } } // (the light of a held card has no end: finish() throws, and the drag never began)
      // (coming home, or up with the hand; switched off instead, it would come up again afterwards)
      Object.assign(card.style, { transition: "none", translate: "none", transform: "none", transformOrigin: "50% 50%" });
      const r = card.getBoundingClientRect(), f = arena.getBoundingClientRect();
      card.style.transition = "";
      box.classList.add("cd-on");
      btn.classList.add("cd-held");
      const d = { i, card, btn, x, y, x0, y0, over: false, field: f, at: { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width }, full: Math.max(0, r.bottom + (r.height * (GROW - 1)) / 2 - y0 + 8) };
      held.set(id, d);
      place(d);
      return true;
    },
    move(id, x, y) { const d = held.get(id); if (d) { d.x = x; d.y = y; place(d); } },
    /** It is played: at once in its place again, as a tapped one is. Where it was let go: {x, y: its middle, w}. */
    take(id) {
      const d = held.get(id);
      if (!d) return null;
      held.delete(id);
      bare(d);
      d.card.style.transition = "none"; void d.card.offsetWidth; d.card.style.transition = "";
      lit(); tidy();
      return { x: d.at.x + d.dx, y: d.at.y + d.dy, w: d.at.w * GROW };
    },
    /** Not played: it goes back to its place; `no`: it shakes its head first. */
    home(id, no = false) {
      const d = held.get(id);
      if (!d) return;
      held.delete(id);
      const from = { x: Math.round(d.dx), y: Math.round(d.dy) };
      bare(d);
      lit();
      if (!d.card.animate || !d.card.isConnected) { tidy(); return; }
      const spot = (dx = 0) => `${from.x + dx}px ${from.y}px`, shake = no && !calm(), ms = HOME_MS + (shake ? SHAKE_MS : 0), s = shake ? SHAKE_MS / ms : 0;
      const frames = calm() ? [{ opacity: 0 }, { opacity: 1 }]
        : shake ? [0, 1, 2, 3, 4].map((n) => ({ translate: spot(n === 4 ? 0 : n % 2 ? 6 : -6), offset: (s * n) / 4, easing: n < 4 ? "steps(1)" : "ease-out" })).concat({ offset: 1 }) : [{ translate: spot(), easing: "ease-out" }, {}];
      homing++;
      d.btn.classList.add("cd-back");
      const a = d.card.animate(frames, { duration: ms, id: "cd-home" });
      a.finished.catch(() => {}).then(() => { homing--; d.btn.classList.remove("cd-back"); tidy(); });
    },
  };
}

const read = () => { try { return localStorage.getItem(KEY) || "0"; } catch { return "done"; } };
const write = (v) => { try { localStorage.setItem(KEY, String(v)); } catch { /* said again another time */ } };
/** One more fight with the hand has begun. */
export const fightBegan = () => { const n = read(); if (n !== "done") write(Number(n) + 1); };
/** They have found it themselves: nothing left to say. */
export const dragged = () => { if (read() !== "done") write("done"); };
/** Once, in a quiet moment of a later fight. */
export function teachOnce(el) {
  const n = read();
  if (n === "done" || Number(n) < TEACH_FROM || !el.stSay) return;
  write("done");
  el.stSay(t("You can also drag a card into the fight."), 5000);
}
