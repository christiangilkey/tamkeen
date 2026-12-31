// What cardmarks.js shows, without the page (prototype card_marks).
import { FIN } from "./advcombat.js";

/**
 * How many of the player's own cards pressing this move opens now: 0 for none.
 *   s      the move as the screen has it (livebattle.js movesView: kind, finish)
 *   fin    {got, need: finishing blows} while the foe aimed at is worn down, or null
 *   own    this battle asks the player's own cards (Adventure, the wild, champions, rentals, a raid of cards); a battle
 *          between people asks a question with four answers instead, and no card is promised there
 *   free   its attacks are free (Adventure's finishing moves are on)
 */
export function cardsFor(s, { fin = null, own = false, free = false } = {}) {
  if (!own) return 0;
  if (fin && s.finish) return 1; // (a boss takes several finishing blows, each its own press: the owner, 2026-12-29, "no move should be more than one card ever")
  return free && s.kind === "attack" ? 0 : 1;
}
/** Where along the foe's bar it is worn down, 1 full to 0 empty: a guardian's breaks, another foe's one line. */
export const linesOf = (foe) => (!foe || !foe.fin ? [] : foe.boss ? FIN.breaks : [foe.fin.line]);

/** The palette's dark colours (of the 68): what a card too far away is drawn in. */
export const DARK = ["#2e222f", "#3e3546", "#625565", "#45293f", "#694f62", "#4c3e24", "#313638", "#374e4a", "#323353", "#484a77", "#6e2727", "#7a3045", "#165a4c", "#0b5e65", "#6b3e75", "#753c54"].map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
/** `rgb` at under half its light, as the nearest of DARK. */
export function darkOf(rgb) {
  const w = rgb.map((v) => v * 0.45);
  let best = DARK[0], least = Infinity;
  for (const c of DARK) { const d = (c[0] - w[0]) ** 2 + (c[1] - w[1]) ** 2 + (c[2] - w[2]) ** 2; if (d < least) { least = d; best = c; } }
  return best;
}
