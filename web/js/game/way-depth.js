// A way that narrows as it goes into the picture, and whoever walks it getting smaller with it (Chris, 2026-12-30: "I don't mind
// if they're narrowing. It's just that the player walking up them needs to change perspective, like maybe make the creature get
// slightly smaller as they move up the narrowing part"). One rule for every such way, in or out. Rules only, no drawing.
//
// In plain words. A way says how wide its lane is at its foot and at its top, in px, and where the two lie. Whoever stands on it
// is as large as the lane is wide there, against its foot: full size at the foot, never under LEAST. The size changes from step to
// step and holds still on each (`n` of them): a picture scaled anew every frame crawls. Its shadow, what it wears and how fast it
// goes over the ground follow the same number, so its feet neither slide nor glide. Turning round, it grows again.
//   way: { x (its middle), foot (y), top (y), wide (px at the foot), narrow (px at the top), n (steps, 6 when it has none) }
export const LEAST = 0.55;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
/** How far up the way `y` is: 0 at its foot and before it, 1 at its top and beyond. */
export const farAt = (w, y) => clamp01((w.foot - y) / Math.max(1, w.foot - w.top));
/** Half the lane's width at `y`, px. */
export const halfAt = (w, y) => (w.wide + (w.narrow - w.wide) * farAt(w, y)) / 2;
/** How large whoever stands at `y` is shown, and how fast it goes: 1 at the foot, the same all over a step. */
export function sizeAt(w, y) {
  if (!(w.narrow < w.wide)) return 1;
  const n = w.n || 6, at = Math.min(n, Math.floor(farAt(w, y) * n + 1e-6)) / n;
  return Math.max(LEAST, 1 - (1 - w.narrow / w.wide) * at);
}
/** Px it is led to the middle within `h` seconds, so that its feet stay on the lane; `room`: px kept to the lane's edge, for one
 * of full size. 0: it is well on it. */
export function drawnIn(w, m, h, room = 14) {
  const keep = Math.max(0, halfAt(w, m.y) - room * sizeAt(w, m.y)), over = Math.abs(m.x - w.x) - keep;
  return over > 0 ? -Math.sign(m.x - w.x) * Math.min(over, 90 * h) : 0;
}
