// A boss's room whose way out is part of its back wall for the whole fight, shut (prototype geode_hall; Chris, 2026-12-30: "the
// boss rooms have to match the quality of the exits"). The steps stand there from the start; when he falls the wall over them opens
// in stages, a thud to each (bossplaces.js), and one walks up and out. Drawing only; the row is bossplace-exits.js `art.hall`, the
// room's place for it `hall` in bossplaces.js ROOMS: {x, y}, where the middle of the steps' foot lies on the ground.
//
//   hall: { w, h, at: [x, y], stages, apron, layers }   all pictures but the apron on one canvas of w x h; `at`: the spot on it that
//           lies on the foot of the steps; `stages`: shut, one or more on the way, open; `apron`: {name, at} the ground before it,
//           on the same canvas; `joins`: [{name, at}], uprights that stand over the seams between a wall's pieces; `layers`: what moves over it or behind it (wall-layers.js), once it is open
import { RISES, stageAt } from "./bossplace-stair.js";
import { drawLayers } from "./wall-layers.js";

const fileOf = (n) => `adventure/things/${n}.png`;
export const hallFiles = (H) => [...H.stages, ...(H.apron ? [H.apron.name] : []), ...(H.joins || []).map((j) => j.name)].map(fileOf).concat((H.layers || []).map((l) => l.file));
/** Which of `n` pictures the wall shows at `t` seconds of the scene: 0 shut .. n - 1 open. */
export function stageOf(n, t) { let k = 0; while (k < n - 1 && t >= stageAt(k + 1, n - 1)) k++; return k; }
/** `hall`: {x, y} on the ground; `s`: the staircase (view().adv.place.stair) or null while the wall is shut. */
export function drawHall(g, H, hall, s, now, want, { still = false, view = null } = {}) {
  const img = (n) => want(fileOf(n)), x = Math.round(hall.x) - H.at[0], y = Math.round(hall.y) - H.at[1], t = !s ? -1 : s.st === "up" ? RISES.ends : s.t;
  const n = H.stages.length, k = stageOf(n, t), whole = k === n - 1, since = k ? t - stageAt(k, n - 1) : 9, jolt = !still && s && s.st !== "up" && since < 0.14 ? (since < 0.07 ? 1 : -1) : 0;
  const all = H.stages.map(img), i = all[k] || all[0], a = H.apron && img(H.apron.name); // (all asked for from the start: none is missing as it opens)
  if (k > 0) drawLayers(g, H.layers, x, y, now, want, { under: true, still, view }); // (seen through whatever hole there is by now)
  if (i) g.drawImage(i, x + jolt, y);
  for (const j of H.joins || []) { const q = img(j.name); if (q) g.drawImage(q, x + j.at[0], y + j.at[1]); }
  if (a) g.drawImage(a, x + H.apron.at[0], y + H.apron.at[1]);
  if (whole) drawLayers(g, H.layers, x, y, now, want, { still, view });
}
