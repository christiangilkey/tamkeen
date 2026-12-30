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
export function soft(ctx, { x, y, r }, k, strong = false) {
  const R = r * (strong ? 2.4 : 1.7), g = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
  for (const [at, a] of FALL) g.addColorStop(at, `rgba(255, 246, 214, ${(a * k).toFixed(3)})`);
  ctx.save();
  ctx.translate(x, y); ctx.scale(1, 0.62); ctx.fillStyle = g;
  ctx.globalCompositeOperation = "overlay"; ctx.globalAlpha = 0.75; ctx.fillRect(-R, -R, 2 * R, 2 * R);
  ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = strong ? 0.78 : 0.16; ctx.fillRect(-R, -R, 2 * R, 2 * R);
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
  if (hint.use && hint.use.length) { const k = lightNow(now); for (const u of hint.use) soft(ctx, u, k, u === hint.use[0]); }
}
/** The same lights for the dark (livebattle-ui.js lightArena): `share`: how dark it is, 0 to 1. */
export const hintLights = (hint, now, share) => (hint && hint.use && hint.use.length ? hint.use.map((u, i) => [Math.round(u.x), Math.round(u.y), Math.round(u.r * (i ? 1.7 : 2.1)), (i ? 0.7 : 0.9) * share * lightNow(now), undefined, [255, 246, 214]]) : []);
const SIGN = { file: "adventure/fx/open_sign.png", w: 25, h: 18, each: 520 };
/** Over the health bar whose middle is at (x, y), and over the arrow of the one aimed at. Two pictures: the halves draw apart.
 * `top`: the upper edge of what is seen of the world: with no room under it for the sign (a tall boss), it stands beside the bar. */
export function openSign(ctx, x, y, want, now, top = null) {
  const img = want(SIGN.file), over = top == null || y - 36 >= top + 1; if (!img) return;
  ctx.drawImage(img, calm() ? 0 : (Math.floor(now / SIGN.each) % 2) * SIGN.w, 0, SIGN.w, SIGN.h, Math.round(x) + (over ? -12 : 26), over ? Math.round(y) - 36 : Math.max(Math.round(y) - 9, Math.round(top) + 1), SIGN.w, SIGN.h);
}
const POINT = "icon/arrow_big.png", BIG = 24, STEP = 16; // (24 x 24, teal, dark outline, pointing right; how far apart they run)
/** The teal arrow at the thing to use now (advtrick.js): over it while it can be seen, at the picture's edge while it can't.
 * In the picture's own px. `at`: the world point its corner shows, `view`: {w, h}. */
export function hintArrow(ctx, hint, at, view, want, now) {
  const p = hint && hint.point, img = p && want(POINT); if (!img) return;
  const x = p.x - at.x, y = p.y - at.y, m = 18, hop = calm() ? 0 : Math.round(2 + 2 * Math.sin(now / 170)), inside = x > m && x < view.w - m && y > m + 20 && y < view.h - 4;
  const low = y < 90; // (no room above it: from below, pointing up)
  let X = x, Y = low ? y + 32 + hop : y - (p.up || 44) - 4 - hop, turn = low ? 3 : 1; // (quarter turns only: its pixels stay whole)
  if (!inside) {
    const dx = x - view.w / 2, dy = y - view.h / 2, k = Math.min((view.w / 2 - m) / Math.max(1e-6, Math.abs(dx)), (view.h / 2 - m) / Math.max(1e-6, Math.abs(dy))), side = Math.abs(dx) / view.w > Math.abs(dy) / view.h;
    turn = side ? (dx > 0 ? 0 : 2) : dy > 0 ? 1 : 3; X = view.w / 2 + dx * k; Y = view.h / 2 + dy * k; if (side) X -= Math.sign(dx) * hop; else Y -= Math.sign(dy) * hop;
  }
  // (three of them one behind the other, lit in turn, running the way they point: one alone was too small to be seen)
  const n = inside ? 2 : 3, on = calm() ? -1 : Math.floor(now / 170) % (n + 1);
  ctx.save(); ctx.translate(Math.round(X), Math.round(Y)); ctx.rotate((turn * Math.PI) / 2);
  for (let i = 0; i < n; i++) { ctx.globalAlpha = on < 0 || n - 1 - i === on ? 1 : 0.72; ctx.drawImage(img, -BIG / 2 - i * STEP, -BIG / 2); }
  ctx.restore();
}
