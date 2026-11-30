// Drawing Lantern Cove (prototype "lantern_cove"; glyphcove.js says where everything is). habitat.js calls these as it
// draws the yard: the ground from the battle terrain (coveMap), then the standing things sorted by their feet, then the
// light. Every house is hand-drawn (game-art/cove/, from game/art-src/cove/*.aseprite, each export matching its plan in
// game/art-src/glyph/plans/cove_houses.py): two frames for the houses with windows (by day; lit from inside at night).
//
// The lighthouse is dark until the glyph's chapter 2, The Lantern Tower (1,000 known words). Lit, its lamp glows by day
// and after dark its beam sweeps slowly over the bay. On the first visit after the chapter, the moment: a spark climbs
// the tower, the lamp catches, the beam sweeps once round. With "reduce motion" the beam holds still and the moment is
// skipped.

import { calm, glows } from "./daylight-ui.js";
import { COVE_PIECES, LIGHTHOUSE } from "./glyphcove.js";

/** Windows lit from this much dark on (the evening; daylight.js darkAt). */
const LIT_FROM = 0.2;
/** When in the lighting moment (glyphrewards.js MOMENT_MS.lighthouse) the lamp catches (0..1). */
const CATCH = 0.55;

/** Everything standing in the cove: each hand-drawn house by its foot (its windows lit after dark),
 * and the lighthouse (`lit`: the chapter reached; `k`: how far through its moment, 1 when done). */
export function coveScene(out, { ctx, img, dark = 0, lit = false, k = 1, now = 0 }) {
  const night = dark >= LIT_FROM;
  for (const p of COVE_PIECES) {
    const pic = img(`cove/${p.id}.png`);
    if (!pic) continue;
    const frame = p.frames === 2 && night ? 1 : 0;
    out.push({ y: p.y - 1, draw: () => ctx.drawImage(pic, frame * p.w, 0, p.w, p.h, Math.round(p.x - p.w / 2), p.y - p.h, p.w, p.h) });
  }
  const tower = img("cove/lighthouse.png");
  if (tower) {
    const on = lit && k >= CATCH;
    const L = LIGHTHOUSE;
    out.push({ y: L.y - 24, draw: () => { // (sorted by its plinth's foot, not the rock's: the keeper on the rock stands in front)
      ctx.drawImage(tower, on ? L.w : 0, 0, L.w, L.h, Math.round(L.x - L.w / 2), L.y - L.h, L.w, L.h);
      if (lit && k < CATCH && !calm()) { // the moment: a spark climbs the tower to the lamp
        const t = k / CATCH, y = Math.round(L.y - 18 - t * (L.y - 18 - L.lamp.y));
        ctx.fillStyle = (Math.floor(now / 90) % 2) ? "#fff0b8" : "#f8c868";
        ctx.fillRect(L.lamp.x - 1, y, 2, 2);
      }
    } });
  }
}

/** The beam's direction (radians, 0 = east, sweeping round), slow and steady; still with "reduce motion". */
export const beamAngle = (now) => (calm() ? Math.PI : (now / 9000) * Math.PI * 2);

/** The cove's lights after dark (and the lighthouse's lamp and beam whenever it is lit): the houses' windows, the
 * keeper's window, the lamp's glow, the beam over the bay; during the moment, the beam sweeping once round. */
export function coveLights(ctx, { dark = 0, lit = false, k = 1, now = 0 }) {
  if (dark >= LIT_FROM) {
    const windows = [];
    for (const p of COVE_PIECES) if (p.frames === 2) for (const [wx, wy] of p.glows) windows.push([p.x - p.w / 2 + wx + 0.5, p.y - p.h + wy + 0.5, 12, 0.5, p.y + 3]); // (+ the ground in front: its pool of light, prototype "hd_lighting")
    if (lit) windows.push([LIGHTHOUSE.window.x, LIGHTHOUSE.window.y, 12, 0.5]);
    glows(ctx, windows, dark);
  }
  if (!lit || k < CATCH) return;
  const L = LIGHTHOUSE.lamp;
  const moment = k < 1;
  // by day the lamp only glows softly; after dark (or during the moment) its glow and beam are strong
  const strength = Math.max(moment ? 0.55 : 0, Math.min(0.55, dark));
  glows(ctx, [[L.x, L.y + 2, 26, 0.8]], Math.max(0.18, strength));
  if (!(strength > 0)) return;
  const a = moment ? Math.PI + ((k - CATCH) / (1 - CATCH)) * Math.PI * 2 : beamAngle(now);
  const len = 300, spread = 0.16;
  const ex = Math.cos(a), ey = Math.sin(a) * 0.35; // (flattened: the beam lies over the bay, seen from above)
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const g = ctx.createLinearGradient(L.x, L.y, L.x + ex * len, L.y + ey * len);
  g.addColorStop(0, `rgba(255, 230, 160, ${(0.55 * strength / 0.55).toFixed(3)})`);
  g.addColorStop(1, "rgba(255, 230, 160, 0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(L.x, L.y - 2);
  ctx.lineTo(L.x + Math.cos(a - spread) * len, L.y - 2 + Math.sin(a - spread) * 0.35 * len - 26);
  ctx.lineTo(L.x + Math.cos(a + spread) * len, L.y - 2 + Math.sin(a + spread) * 0.35 * len + 26);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
