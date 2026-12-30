// A boss's room whose way out is part of its back wall for the whole fight, shut (prototype geode_hall; Chris, 2026-12-30: "the
// boss rooms have to match the quality of the exits"). The steps stand there from the start; when he falls the wall over them opens
// in stages, a thud to each (bossplaces.js), and one walks up and out. Drawing only; the row is bossplace-exits.js `art.hall`, the
// room's place for it `hall` in bossplaces.js ROOMS: {x, y}, where the middle of the steps' foot lies on the ground.
//
//   hall: { w, h, at: [x, y], stages, apron, layers }   all pictures but the apron on one canvas of w x h; `at`: the spot on it that
//           lies on the foot of the steps; `stages`: shut, one or more on the way, open; `apron`: {name, at} the ground before it,
//           on the same canvas; `joins`: [{name, at}], uprights that stand over the seams between a wall's pieces; `layers`: what moves over it or behind it (wall-layers.js), once it is open
//   ground: { at: [x, y], pieces, open, layers }   the whole fighting ground as one large picture that carries the wall's stones and
//           light on (Chris, 2026-12-30: the exit "has nothing to do with the boss room at all"), in one or more pieces: [{name,
//           at, w, h}]. `at`: its upper left corner, counted from the foot of the steps. `open`: names in the same order for the
//           light once the way is open, faded in with the wall's last stage. `layers`: what moves on it (wall-layers.js), from the
//           start; one with `gone` fades away as the wall opens (water that drains). It lies under the wall and everybody
//   fade: true   the wall's last stage fades in too, over the one before (its sides change their light)
import { RISES, stageAt } from "./bossplace-stair.js";
import { drawLayers, inView } from "./wall-layers.js";

const fileOf = (n) => `adventure/things/${n}.png`;
export const hallFiles = (H) => [...H.stages, ...(H.apron ? [H.apron.name] : []), ...(H.joins || []).map((j) => j.name)].map(fileOf).concat([...(H.layers || []), ...((H.ground && H.ground.layers) || [])].map((l) => l.file), H.ground ? [...H.ground.pieces.map((q) => q.name), ...(H.ground.open || [])].map(fileOf) : []);
/** How long the open light takes to come, s. */
export const FADE = 1.2;
/** How far the open light has come at `t` seconds of the scene, 0 .. 1. */
export const litAt = (n, t, still = false) => { const u = t - stageAt(n - 1, n - 1); return u < 0 ? 0 : still ? 1 : Math.min(1, u / FADE); };
/** Which of `n` pictures the wall shows at `t` seconds of the scene: 0 shut .. n - 1 open. */
export function stageOf(n, t) { let k = 0; while (k < n - 1 && t >= stageAt(k + 1, n - 1)) k++; return k; }
/** The large ground, `lit` 0 .. 1 of the way to its open light. */
function drawGround(g, G, hall, lit, now, want, how) {
  const x = Math.round(hall.x) + G.at[0], y = Math.round(hall.y) + G.at[1], was = g.globalAlpha;
  G.pieces.forEach((q, k) => {
    const X = x + q.at[0], Y = y + q.at[1]; if (!inView(how.view, X, Y, q.w, q.h)) return;
    const shut = want(fileOf(q.name)), open = G.open && want(fileOf(G.open[k]));
    if (shut && !(open && lit >= 1)) g.drawImage(shut, X, Y);
    if (open && lit > 0) { g.globalAlpha = was * lit; g.drawImage(open, X, Y); g.globalAlpha = was; }
  });
  drawLayers(g, (G.layers || []).filter((l) => !l.gone), x, y, now, want, how);
  if (lit < 1) { g.globalAlpha = was * (1 - lit); drawLayers(g, (G.layers || []).filter((l) => l.gone), x, y, now, want, how); g.globalAlpha = was; }
}
/** `hall`: {x, y} on the ground; `s`: the staircase (view().adv.place.stair) or null while the wall is shut. */
export function drawHall(g, H, hall, s, now, want, { still = false, view = null } = {}) {
  const img = (n) => want(fileOf(n)), x = Math.round(hall.x) - H.at[0], y = Math.round(hall.y) - H.at[1], t = !s ? -1 : s.st === "up" ? RISES.ends : s.t;
  const n = H.stages.length, k = stageOf(n, t), whole = k === n - 1, since = k ? t - stageAt(k, n - 1) : 9, jolt = !still && s && s.st !== "up" && since < 0.14 ? (since < 0.07 ? 1 : -1) : 0;
  const all = H.stages.map(img), i = all[k] || all[0], a = H.apron && img(H.apron.name); // (all asked for from the start: none is missing as it opens)
  const lit = litAt(n, t, still); if (H.ground) drawGround(g, H.ground, hall, lit, now, want, { still, view });
  if (k > 0) drawLayers(g, H.layers, x, y, now, want, { under: true, still, view }); // (seen through whatever hole there is by now)
  const fades = H.fade && whole && lit < 1 && all[k - 1]; if (fades) g.drawImage(fades, x, y);
  if (i) { const was = g.globalAlpha; if (fades) g.globalAlpha = was * lit; g.drawImage(i, x + (fades ? 0 : jolt), y); if (fades) g.globalAlpha = was; }
  for (const j of H.joins || []) { const q = img(j.name); if (q) g.drawImage(q, x + j.at[0], y + j.at[1]); }
  if (a) g.drawImage(a, x + H.apron.at[0], y + H.apron.at[1]);
  if (whole) drawLayers(g, H.layers, x, y, now, want, { still, view });
}
