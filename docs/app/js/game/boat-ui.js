// The steam boat, drawn (prototype "boat"; what it is and its numbers: boat.js; where it is moored: yard.js BOAT_YARD).
// habitat.js calls boatScene() while it draws the village and boatGlows() for its lights after dark; fishing-ui.js
// calls drawBoat() on the water.

import { BOAT_ART, BOAT_H, BOAT_LIGHTS, BOAT_LINE, BOAT_W, boatBob, boatFrame } from "./boat.js";
import { BOAT_YARD } from "./yard.js";

/** The boat with its left edge at x and its top at y, its frame by time (`going`: under way, the wheel quick), and
 * under way a wake of foam trailing from its stern. */
export function drawBoat(ctx, img, x, y, now, going = false) {
  if (!img) return;
  const f = boatFrame(now, going);
  ctx.drawImage(img, f * BOAT_W, 0, BOAT_W, BOAT_H, Math.round(x), Math.round(y), BOAT_W, BOAT_H);
  if (!going) return;
  const line = Math.round(y) + BOAT_LINE;
  ctx.fillStyle = "#e8f6ff";
  for (let i = 0; i < 7; i++) {
    const wx = Math.round(x) - 3 - i * 5 - ((now / 40 + i * 3) % 3);
    ctx.globalAlpha = 0.75 * (1 - i / 7);
    ctx.fillRect(wx, line - (i % 2), 4 - (i % 3), 1);
    if (i % 2 === 0) ctx.fillRect(wx + 1, line + 1, 2, 1);
  }
  ctx.globalAlpha = 1;
}

/** The boat moored at the village pier, bobbing, for the village's list of things standing on the field (`out`:
 * [{y, draw}], drawn by their depth). */
export function boatScene(out, { ctx, img, now }) {
  const top = BOAT_YARD.water - BOAT_LINE + boatBob(now);
  out.push({ y: BOAT_YARD.water - 1, draw: () => drawBoat(ctx, img(BOAT_ART), BOAT_YARD.x, top, now) });
}

/** Its lights after dark in the village: [x, y, radius, strength] in world px, for the night's glow. */
export const boatGlows = (now) => boatLightsAt(BOAT_YARD.x, BOAT_YARD.water - BOAT_LINE + boatBob(now));
/** Its lights after dark ([x, y, radius, strength]) with its picture's top-left at `x`, `top` (the pond's boat too). */
export const boatLightsAt = (x, top) => BOAT_LIGHTS.map(([lx, ly, r, a]) => [x + lx, top + ly, r, a]);
