// While a window lies over a fight, the creature is safe (the owner, 2026-12-29: "it should also make you invincible. Like
// right now, my creature can be attacked, even though I have a window open").
//
// ONE RULE, HERE, for every window there is and every one made tomorrow. The fight's loop (livebattle-ui.js) asks `read`
// each frame, and no window has to say anything:
//   alone          the world stands still, as while a card is open, until SETTLE_S after the last window has gone
//   with others    time can't stop: the creature gets the shield it has while answering (crowdbattle.js `cover`): COVER_S
//                  of it, filled up again only by answering a card, so an open window is no way to sit a raid out
//   two people     (ranked, class) no shield, as with their questions: a window there would be a free dodge
//
// What counts as a window is decided the safe way round: anything that came over the page since the fight opened and takes
// the player's taps, unless it is small and asks nothing (a message at the edge, a found item flying by). A window that
// forgets this rule is therefore covered by it. The cards beside the fight count while no card of a fight and no thing's
// shield holds the world: their "All cards done", a practice question, a card nobody waits for any more.

import { askLess } from "./askless.js";

/** After the last window: the world stands still this long, so that nobody is hit while finding the place again (s). */
export const SETTLE_S = 1;
/** A window shorter than this (one that opens and closes by itself between two cards) needs no such moment (ms). */
export const BLINK_MS = 250;
/** No frame for this long: the app was away, or the phone asleep. Coming back is like a window closing (ms). */
export const AWAY_MS = 1000;

/** The words' windows ("All cards done", "Get new words"): the creature wears the shield, and this long after them (s). */
export const SHIELD_S = 2;
/**
 * The shield over the words' windows in a fight of one's own (the owner, 2026-12-30: "While you're in this screen for the
 * Get New Words pop-up, you should have the shield on"). tick(now, {up: such a window shows, busy: a card or a box is still open, or the world still stands})
 * each frame -> {on: draw it, left: seconds it still keeps hits off once the world moves}. It costs nothing.
 */
export function wordsShield() {
  let seen = false, until = 0;
  return { tick(now, { up = false, busy = false } = {}) {
    if (up) seen = true;
    else if (seen && !busy) { seen = false; until = now + SHIELD_S * 1000; }
    return { on: seen || now < until, left: seen ? SHIELD_S : Math.max(0, (until - now) / 1000) };
  } };
}

/** What says of itself that it is a window. */
export const WINDOW = ".modal-back, .game-sheet-wrap, .tour, .cue-box, .sel-sheet-back, .ctxmenu, dialog, [role=\"dialog\"], [role=\"alertdialog\"], [aria-modal=\"true\"]";
/** From this share of the screen on, something that takes taps is a window, whatever it calls itself. */
export const BIG = 0.2;

const shown = (el) => el.getClientRects().length > 0;
/** Whether `el`, a piece of the page beside the fight, is a window over it. `screen` {w, h}; `styleOf`: getComputedStyle. */
export function isWindow(el, screen, styleOf = (e) => getComputedStyle(e)) {
  if (!shown(el)) return false;
  const s = styleOf(el);
  if (s.visibility === "hidden") return false;
  if (el.matches(WINDOW)) return true;
  const inner = el.querySelector && el.querySelector(WINDOW);
  if (inner && shown(inner)) return true;
  if (s.pointerEvents === "none") return false;
  const r = el.getBoundingClientRect();
  const w = Math.max(0, Math.min(r.right, screen.w) - Math.max(r.left, 0)), h = Math.max(0, Math.min(r.bottom, screen.h) - Math.max(r.top, 0));
  return w * h >= BIG * screen.w * screen.h;
}

/** The cards beside the fight with nothing holding the world for them (`cardOpen`: a card of the fight waits to be marked;
 *  `sealed`: a chest's or the Waystone's cards, under their own shield). */
export function looseCards(wrap, { cardOpen = false, sealed = false } = {}) {
  const dock = wrap.querySelector(":scope > .rp-dock:not(.lb-quiz)"); // (a battle's own four answers lie in the same place: its question, whose seconds run and which takes the taps. Held for, it never ended)
  if (!dock || !shown(dock) || cardOpen) return false;
  if (!sealed) return true;
  const panel = dock.querySelector(".rv-panel");
  return !!panel && shown(panel); // (all cards done, at a chest: nothing to answer, so nothing moves)
}

/**
 * The watch over the fight on `wrap`, made as it opens (what is on the page by then is the page, not a window).
 * read(now, {cardOpen, sealed, over}) each frame -> {open: a window is up; still: the world waits}; `still` goes on for
 * SETTLE_S after it. `body` where windows go (a video shown full screen has its own).
 */
export function windowWatch(wrap, { body = () => [document.body, document.fullscreenElement].filter(Boolean), screen = () => ({ w: innerWidth, h: innerHeight }), styleOf } = {}) {
  const page = new Set();
  for (const b of body()) for (const el of b.children) if (el !== wrap && shown(el)) page.add(el);
  let since = 0, until = 0, last = 0, had = false;
  // (whether a thing shows is a question that lays the page out: asked when a thing came, went or was put away or shown,
  // and otherwise every sixth frame, a tenth of a second)
  const again = askLess({ settle: 3, every: 6 }), told = (el) => `${el.hidden ? 1 : 0}${el.className || ""}${(el.style && el.style.display) || ""}`;
  const facts = (o) => {
    let k = `${o.cardOpen ? 1 : 0}${o.sealed ? 1 : 0}`;
    for (const b of body()) for (const el of b.children) if (el !== wrap) k += `|${told(el)}`;
    for (const el of wrap.querySelectorAll(WINDOW)) k += `/${told(el)}`;
    const dock = wrap.querySelector(":scope > .rp-dock:not(.lb-quiz)"), panel = dock && dock.querySelector(".rv-panel");
    return k + (dock ? `+${told(dock)}` : "") + (panel ? `+${told(panel)}` : "");
  };
  const up = (o) => {
    for (const b of body()) for (const el of b.children) {
      if (el === wrap || el.contains(wrap)) continue;
      if (page.has(el)) { if (shown(el)) continue; page.delete(el); } // (put away since: shown again, it is new)
      if (isWindow(el, screen(), styleOf)) return true;
    }
    for (const el of wrap.querySelectorAll(WINDOW)) if (shown(el) && !el.closest(".rp-dock, .lb-end")) return true;
    return looseCards(wrap, o);
  };
  return {
    read(now, o = {}) {
      const back = last && now - last > AWAY_MS;
      last = now;
      if (o.over) { since = 0; until = 0; return { open: false, still: false }; } // (it has ended: its last pictures play)
      if (back || again(facts(o))) had = up(o);
      const open = had;
      if (open) since ||= now;
      else {
        if (since && now - since > BLINK_MS) until = now + SETTLE_S * 1000;
        since = 0;
      }
      if (back) until = Math.max(until, now + SETTLE_S * 1000);
      return { open, still: open || now < until };
    },
    /** The same moment once more, asked for: the cards have gone after "All cards done" (livebattle-ui.js). */
    rest(now) { until = now + SETTLE_S * 1000; },
  };
}
