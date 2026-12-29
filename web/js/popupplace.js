// Where the word popup stands (components/wordbubble.js), worked out from sizes alone, so it is tested without a page
// (tests/js/popup-place.test.mjs). The owner, 2026-12-28: a long answer's popup ran past the bottom of the window, with no
// way to press Save. It opened under a word low on the screen, and when it fitted neither under nor over the word it was
// put under it all the same, however little room there was. It now never leaves `room`, and gets lower instead.

const GAP = 8;             // between the popup and the word, and the edges
export const TALLEST = 520; // the popup's own limit, however high the window
export const GOOD = 300;    // enough for the buttons and a good piece of the answer: less, and it may cover its word

/** The tallest the popup may be in a window `height` high: 60% of it, at least GOOD where there is that much. */
export const tallest = (height) => Math.min(Math.max(height * 0.6, GOOD), TALLEST);

/**
 * `word` and `room`: {left, top, right, bottom} in the window; `width` the popup's, `natural` its height with nothing
 * scrolled away, `cap` tallest(). `side`: the side of the word it stands on already ("below" or "above"), kept while that
 * is good enough, so that it doesn't jump as its answer comes in. Returns {left, top, height, side}: `height` is the most
 * it may take there, `side` "over" when it had to cover the word.
 */
export function placePopup({ word, room, width, natural, cap, side = "" }) {
  const want = Math.min(natural, cap, room.bottom - room.top - 2 * GAP);
  const space = { below: room.bottom - GAP - (word.bottom + GAP), above: word.top - GAP - (room.top + GAP) };
  const enough = Math.min(want, GOOD);
  const whole = (s) => space[s] >= want;
  let at = side && space[side] >= enough && (whole(side) || !whole(side === "below" ? "above" : "below")) ? side
    : whole("below") ? "below" : whole("above") ? "above" : space.below >= space.above ? "below" : "above";
  const left = Math.max(room.left + GAP, Math.min((word.left + word.right) / 2 - width / 2, room.right - width - GAP));
  if (space[at] < enough) {
    // Too little on either side: over the word, as near its own side as the window lets it.
    const top = at === "below" ? word.bottom + GAP : word.top - GAP - want;
    return { left, top: Math.max(room.top + GAP, Math.min(top, room.bottom - GAP - want)), height: want, side: "over" };
  }
  const height = Math.min(want, space[at]);
  return { left, top: at === "below" ? word.bottom + GAP : word.top - GAP - height, height, side: at };
}

const cut = (a, b) => ({ left: Math.max(a.left, b.left), top: Math.max(a.top, b.top), right: Math.min(a.right, b.right), bottom: Math.min(a.bottom, b.bottom) });
const high = (r) => r.bottom - r.top;

/**
 * The part of the window the popup may use: {room, over}. `screen`: what is seen of the window (less with a keyboard up);
 * `host`: the box the popup belongs to; `clips`: the boxes round it that cut off what goes past them. It stays in its host
 * where it fits, so the player's controls stay free; else it may use all it is seen in; and where even that is too low
 * (a transcript folded small), the whole window's height (`over`: laid over the page, not in it). Its left and right stay
 * its host's: beside a transcript is the video, and nothing may be drawn over YouTube's player.
 */
export function popupRoom({ screen, host, clips = [], want }) {
  const seen = clips.reduce(cut, screen), own = cut(host, seen), need = Math.min(want, GOOD) + 2 * GAP;
  if (high(own) >= need) return { room: own, over: false };
  const wide = (r) => ({ ...r, left: own.left, right: own.right });
  if (high(seen) >= need || high(seen) >= high(screen) - 1) return { room: wide(seen), over: false };
  return { room: wide(screen), over: true };
}
