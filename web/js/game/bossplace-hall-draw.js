// A boss's room whose way out is part of its back wall for the whole fight, shut (prototype geode_hall; Chris, 2026-12-30: "the
// boss rooms have to match the quality of the exits"). When he falls the steps push up before it (bossplace-stair.js has the times)
// and the wall itself opens: its two halves slide apart, and one walks up between them and out. Drawing only; the row is
// bossplace-exits.js `art.hall`, the room's place for it `hall` in bossplaces.js ROOMS: {x, y}, the picture's middle and its foot.
//
//   hall: { w, h, at: [x, y], back, left, right, beyond, steps, rows, slide }   all pictures on one canvas of w x h; `at`: the spot
//           on it that lies on the foot of the steps; `slide`: px each half goes aside; `layers`: what moves over it (wall-layers.js)
import { beginsAt, RISES } from "./bossplace-stair.js";
import { drawLayers } from "./wall-layers.js";

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const fileOf = (n) => `adventure/things/${n}.png`;
export const hallFiles = (H) => [H.back, H.left, H.right, H.beyond, ...H.steps].map(fileOf).concat((H.layers || []).map((l) => l.file));
/** How far the wall is open at `t` seconds of the scene, 0 .. 1: it gives a little, then goes, and comes to rest softly. */
export function openAt(t) {
  const u = clamp01((t - RISES.cracks) / (RISES.back - RISES.cracks));
  return u < 0.2 ? 0.04 * (u / 0.2) : 0.04 + 0.96 * (1 - (1 - (u - 0.2) / 0.8) ** 3);
}
/** `hall`: {x, y} on the ground; `s`: the staircase (view().adv.place.stair) or null while the wall is shut. */
export function drawHall(g, H, hall, s, now, want, { still = false, view = null } = {}) {
  const img = (n) => want(fileOf(n)), x = Math.round(hall.x) - H.at[0], y = Math.round(hall.y) - H.at[1], t = !s ? -1 : s.st === "up" ? RISES.ends : s.t;
  const open = s && s.st === "up" ? 1 : openAt(t), off = Math.round(H.slide * (1 - open)), put = (n, dx = 0) => { const i = img(n); if (i) g.drawImage(i, x + dx, y); };
  const shake = !still && open > 0 && open < 1 ? Math.round(Math.sin(now / 24)) : 0;
  put(H.back);
  if (open > 0) { drawLayers(g, H.layers, x, y, now, want, { under: true, still, view }); put(H.beyond); }
  put(H.left, off + shake); put(H.right, shake - off);
  for (let k = H.steps.length - 1; k >= 0; k--) { // each comes up from behind its own last row, the ones in front over it
    const v = clamp01((t - beginsAt(k, H.steps.length)) / RISES.each), i = v > 0 && img(H.steps[k]); if (!i) continue;
    const [a, z] = H.rows[k], down = Math.round((z - a) * (1 - v) * (1 - v)), h = z - a - down + 1;
    g.drawImage(i, 0, a, H.w, h, x, y + a + down, H.w, h);
  }
  if (open >= 1) drawLayers(g, H.layers, x, y, now, want, { still, view });
}
