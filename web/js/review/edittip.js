// The reviewer's one tip, "Edit a card" (pages/review.js editHint; components/tour.js shows it, once on a device): when it
// may come up. It is about the back of a card, so only while a back is lying there to be edited: the guide waits a moment
// before it shows, and a quick answer had the next card's front under it by then (the owner, 2026-12-29). Not that time,
// then the next back. And never among a new player's first cards, who have enough to look at. No page code here.

/** Answers given before the tip may come (all of them, on any device: the review log). */
export const TIP_AFTER = 10;

/** How many answers `log` ({uid: [[time, rating, day, ms], ...]}) holds, counted up to `most`. */
export function answersIn(log, most = TIP_AFTER) {
  let n = 0;
  for (const list of Object.values(log || {})) { n += Array.isArray(list) ? list.length : 0; if (n >= most) return most; }
  return n;
}
/** May the tip show this moment? `flipped`: a back is showing; `busy`: a card is turning or on its way out. */
export const tipNow = ({ flipped, busy, log }) => !!flipped && !busy && answersIn(log) >= TIP_AFTER;
