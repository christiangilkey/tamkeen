// Shared by the tests of bosses' own places (bossplaces.js): the way in opens and waits (STEPS), so a test steps in itself.
import * as AB from "../../web/js/game/advbattle.js";
import * as PL from "../../web/js/game/bossplaces.js";
/** From the last card closed until the way in stands open, and in. The two bosses that come for the player need nothing. */
export function walkIn(a, out = []) {
  if (!a.place) return out;
  for (let k = 0; k < 300 && (a.place.state === "armed" || (a.place.state === "open" && !a.place.ready)); k++) out.push(...AB.step(a, 1 / 30));
  if (a.place.state === "open") PL.stepIn(a, out);
  return out;
}
