// Are a docked card's buttons and its top row there to be seen? (pages/review.js seeToButtons: a card in a game must never
// stay without them. Chris, 2026-12-29: "there's no like buttons for the remembered or don't remembered".)
//
// Asked half a second after a card was laid or turned, once nothing moves: it reads styles, never layout in a moving frame.

/** Is `node` on the page and neither hidden nor seen through, whatever it lies in? */
export function seen(node, style = (n) => getComputedStyle(n)) {
  if (!node || !node.getClientRects().length) return false;
  if (style(node).visibility !== "visible") return false; // (inherited: it says it of all it lies in)
  for (let n = node; n && n.nodeType === 1; n = n.parentElement) if (Number(style(n).opacity) < 0.2) return false;
  return true;
}

/** The reviewer `el` with a card on the table: one of its answers (or "Show the word"), the menu of the top row, and no
 *  mark of the end screen, which lifts the card's paper over the answers. */
export function cardButtonsShown(el, style) {
  if (el.classList.contains("rv-done")) return false;
  const top = el.querySelector(".rv-top .rv-gear"), any = [...el.querySelectorAll(".rv-actions button")];
  return seen(top, style) && any.some((b) => seen(b, style));
}

/** ms a game's card must have been up, question and answer, for its answer to count: the games' own rule
 *  (game/livebattle.js CARD_FAST_MS, game/loot.js FAST_MS_BY.cards, game/adventure.js FAST_MS). */
export const OPEN_MS = 1000;
/** ms from the moment the back is there: the last of the turn (260), and a moment to see it. */
export const TURNED_MS = 460;
/** How long until the answers are live: `open`: ms the card has been up; `turned`: ms since its back came. */
export const waitLeft = ({ open, turned }) => Math.max(0, OPEN_MS - open, TURNED_MS - turned);
