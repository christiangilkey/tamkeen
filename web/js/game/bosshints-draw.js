// What the boss hints draw in the world (prototype boss_hints; what and when: bosshints.js).
//   ground  the worn picture on the way there (a slab of the area's own stone: bosshints.js SLABS), and the
//           light on the thing to use. Under everybody and every warning
//   light   the ground there grows slowly brighter, as under a lamp: no edge, no ring, no points, so it is never taken for a
//           warning. By day it is laid on the ground here, in the dark it is one of the game's own lights (hintLights)
//   sign    "open to attack", the same for every boss: a broken shield over its head. A shape, not only a colour
import { calm } from "./daylight-ui.js";
import { SLABS } from "./bosshints.js";

const RISE = 1400, SLOW = 4200, FALL = [[0, 1], [0.3, 0.8], [0.55, 0.42], [0.8, 0.12], [1, 0]]; // (ms to come up, and for one slow swell; how it falls off outward: no edge anywhere)
let since = 0, last = -1e9;
/** How bright the light is now, 0 to 1: it comes up slowly, then swells a little; with less movement it is steady at once. */
export function lightNow(now) {
  if (now - last > 400 || now < last) since = now;
  last = now;
  if (calm()) return 0.85;
  const up = Math.min(1, (now - since) / RISE);
  return up * up * (3 - 2 * up) * (0.85 + 0.15 * Math.sin(((now - since) / SLOW) * Math.PI * 2));
}
/** The ground round (x, y) brightened, its own drawing still to be seen through it. */
function soft(ctx, { x, y, r }, k) {
  const R = r * 1.7, g = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
  for (const [at, a] of FALL) g.addColorStop(at, `rgba(255, 246, 214, ${(a * k).toFixed(3)})`);
  ctx.save();
  ctx.translate(x, y); ctx.scale(1, 0.62); ctx.fillStyle = g;
  ctx.globalCompositeOperation = "overlay"; ctx.globalAlpha = 0.75; ctx.fillRect(-R, -R, 2 * R, 2 * R);
  ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 0.16; ctx.fillRect(-R, -R, 2 * R, 2 * R);
  ctx.restore();
}
/** The slab with the boss and its trick carved in it, a thick stone lying in the ground. */
function carved(ctx, { x, y, boss }, want) {
  const [file, w, h] = SLABS[boss], img = want(`adventure/things/slab_${file}.png`);
  if (img) ctx.drawImage(img, Math.round(x - w / 2), Math.round(y - h / 2), w, h);
}
export function hintGround(ctx, hint, now, want) {
  if (!hint) return;
  if (hint.clue) carved(ctx, hint.clue, want);
  if (hint.use && hint.use.length) { const k = lightNow(now); for (const u of hint.use) soft(ctx, u, k); }
}
/** The same lights for the dark (livebattle-ui.js lightArena): `share`: how dark it is, 0 to 1. */
export const hintLights = (hint, now, share) => (hint && hint.use && hint.use.length ? hint.use.map((u) => [Math.round(u.x), Math.round(u.y), Math.round(u.r * 1.7), 0.7 * share * lightNow(now), undefined, [255, 246, 214]]) : []);
const SIGN = { file: "adventure/fx/open_sign.png", w: 25, h: 18, each: 520 };
/** Over the health bar whose middle is at (x, y), and over the arrow of the one aimed at. Two pictures: the halves draw apart.
 * `top`: the upper edge of what is seen of the world: with no room under it for the sign (a tall boss), it stands beside the bar. */
export function openSign(ctx, x, y, want, now, top = null) {
  const img = want(SIGN.file), over = top == null || y - 36 >= top + 1; if (!img) return;
  ctx.drawImage(img, calm() ? 0 : (Math.floor(now / SIGN.each) % 2) * SIGN.w, 0, SIGN.w, SIGN.h, Math.round(x) + (over ? -12 : 26), over ? Math.round(y) - 36 : Math.max(Math.round(y) - 9, Math.round(top) + 1), SIGN.w, SIGN.h);
}
