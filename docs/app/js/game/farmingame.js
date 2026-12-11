// Muffle orders and selling inside the farm mini-game (prototype "farm_in_game"; the owner, 2026-12-10: "For farming I
// also want orders to be able to be fulfilled during the farm minigame so that way it deoesnt disrupt the flow of the
// game. I also want the selling to be able to be done during the game, that way you dont need to walk to the barn").
// His picks: 1 B, a Muffle's bubble over the field once the barn holds enough for one of today's orders, one tap on Give
// fills it, "plus maybe a small sprite of the character asking for it as well"; 2 A, a Sell button at the top that opens
// the fruit stall, "gie it the gold outline and make it look better". The rewards stay as in the village: an order pays
// its ORDER_COINS (today's three, farmuses.js), the stall its glow; nothing is paid for the tap itself.
// No screen code here (the tests run it without a browser): the bubble is farmingame-ui.js.

import { have, ordersToday } from "./farmuses.js";

/** Who asks, by the Muffle's id (the same words as the market's and the village's). */
export const FOLK_NAME = { grocer: "The grocer", baker: "The baker", barkeep: "The barkeep", florist: "The florist", tailor: "The tailor", fisher: "The fisher" };

/** The order the barn can fill now: the first of today's not yet filled whose crops are all in the barn, leaving out the
 * ones put off on this visit (`skipped`, order numbers). Null when there's none. */
export function orderReady(state, skipped = new Set(), now = new Date()) {
  return ordersToday(state, now).find((o) => !o.done && !skipped.has(o.i) && have(state, o.crop.id) >= o.n) || null;
}
