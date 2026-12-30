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
  if (hint.use && hint.use.length) { const k = lightNow(now) * (hint.see ?? 1); for (const u of hint.use) soft(ctx, u, k, u === hint.use[0]); }
}
/** The same lights for the dark (livebattle-ui.js lightArena): `share`: how dark it is, 0 to 1. */
export const hintLights = (hint, now, share) => (hint && hint.use && hint.use.length ? hint.use.map((u, i) => [Math.round(u.x), Math.round(u.y), Math.round(u.r * (i ? 1.7 : 2.1)), (i ? 0.7 : 0.9) * share * (hint.see ?? 1) * lightNow(now), undefined, [255, 246, 214]]) : []);
const SIGN = { file: "adventure/fx/open_sign.png", w: 25, h: 18, each: 520 };
/** Over the health bar whose middle is at (x, y), and over the arrow of the one aimed at. Two pictures: the halves draw apart.
 * `top`: the upper edge of what is seen of the world: with no room under it for the sign (a tall boss), it stands beside the bar. */
export function openSign(ctx, x, y, want, now, top = null) {
  const img = want(SIGN.file), over = top == null || y - 36 >= top + 1; if (!img) return;
  ctx.drawImage(img, calm() ? 0 : (Math.floor(now / SIGN.each) % 2) * SIGN.w, 0, SIGN.w, SIGN.h, Math.round(x) + (over ? -12 : 26), over ? Math.round(y) - 36 : Math.max(Math.round(y) - 9, Math.round(top) + 1), SIGN.w, SIGN.h);
}
// ----- the double chevron: the one sign that points at a spot (Chris, 2026-12-30, of a big teal arrow beside a warning's white
// chevrons: "there's 2 for no reason. There should only be 1 ... It should be transparent") -----
export const CHEVRON = { warn: "#ffffff", hint: "#8ff8e2", see: 0.5, wide: 11, tall: 12 }; // (white: something comes down here; pale teal: go here. `see`: how much of it is there)
/** Two slim chevrons whose middle is (x, y), in whole pixels: `turn` quarter turns from pointing down (1 left, 2 up, 3 right). */
export function chevrons(ctx, x, y, col, turn = 0, see = 1) {
  const spin = [(a, b) => [a, b], (a, b) => [-b, a], (a, b) => [-a, -b], (a, b) => [b, -a]][turn]; x = Math.round(x); y = Math.round(y);
  ctx.save(); ctx.globalAlpha = CHEVRON.see * see; ctx.fillStyle = col;
  for (const at of [-6, 1]) for (let a = -5; a <= 5; a++) { const b = at + 5 - Math.abs(a), [x0, y0] = spin(a, b), [x1, y1] = spin(a, b + 1); ctx.fillRect(x + Math.min(x0, x1), y + Math.min(y0, y1), Math.abs(x1 - x0) + 1, Math.abs(y1 - y0) + 1); }
  ctx.restore();
}
/** Softly up and down, 0 to 3 px; still with less movement. */
export const bob = (now) => (calm() ? 0 : Math.round(1.5 + 1.5 * Math.sin(now / 260)));
/** Things taller than most: the sign stands over their top (px). */
const TALL = { "standing stone": 76, "lightning rod": 82, "writing stone": 58 };
const HIGH = new Set(["circle", "cone", "line"]);
/** The one warning that wears the chevron now: of all that come down from above, the one nearest to the player. `sees(x, y)`: in the picture. */
export function warnSign(zones, me, sees = () => true) {
  let best = null, bd = Infinity;
  for (const z of zones || []) {
    if (z.heal || z.high !== true || z.landed || z.waiting || !HIGH.has(z.kind)) continue;
    const far = z.kind === "circle" ? 0 : (z.kind === "cone" ? z.r : z.len) * 0.55, x = z.x + (z.dx || 0) * far, y = z.kind === "circle" ? z.y - z.r - 6 : z.y + (z.dy || 0) * far - 10; if (!sees(x, y)) continue; // (a circle's: over its upper rim)
    const d = me ? Math.hypot(z.x + (z.dx || 0) * far - me.x, z.y + (z.dy || 0) * far - me.y) : 0; if (d < bd) { bd = d; best = { id: z.id, x, y }; }
  }
  return best;
}
/** Clear of whoever stands there: over their head instead. `me`: feet. */
export function clearOf(p, me, up = 46) { return me && Math.abs(p.x - me.x) < 22 && p.y + 9 > me.y - up + 6 && p.y - 9 < me.y + 4 ? { ...p, y: me.y - up - 6 } : p; }
/** The sign of the thing to use now (advtrick.js): over it while it can be seen, at the picture's edge while it can't. In the
 * picture's own px. `at`: the world point its corner shows, `view`: {w, h}. `busy`: a warning wears the chevron now, so this one waits. */
export function hintArrow(ctx, hint, at, view, now, me = null, busy = false) {
  const p = hint && hint.point; if (!p || busy) return null;
  const x = p.x - at.x, y = p.y - at.y, m = 14, hop = bob(now), inside = x > m && x < view.w - m && y > m + 20 && y < view.h - 4;
  let X, Y, turn = 0;
  if (inside) {
    const mine = me && { x: me.x - at.x, y: me.y - at.y }; X = x; Y = y - (p.up || TALL[p.thing] || 44) - 4 - hop; if (Y < m) { Y = y + 26 + hop; turn = 2; } // (no room above it: from below, pointing up)
    if (!turn) { const c = clearOf({ x: X, y: Y }, mine); if (c.y !== Y) { Y = c.y - hop; if (Y < m) { Y = Math.max(y, mine.y) + 20 + hop; turn = 2; } } } else if (mine && Math.abs(X - mine.x) < 22 && Y - 9 < mine.y + 4 && Y + 9 > mine.y - 40) Y = mine.y + 14 + hop;
  } else {
    const dx = x - view.w / 2, dy = y - view.h / 2, k = Math.min((view.w / 2 - m) / Math.max(1e-6, Math.abs(dx)), (view.h / 2 - m) / Math.max(1e-6, Math.abs(dy))), side = Math.abs(dx) / view.w > Math.abs(dy) / view.h;
    turn = side ? (dx > 0 ? 3 : 1) : dy > 0 ? 0 : 2; X = view.w / 2 + dx * k; Y = view.h / 2 + dy * k; if (side) X -= Math.sign(dx) * hop; else Y -= Math.sign(dy) * hop;
  }
  chevrons(ctx, X, Y, CHEVRON.hint, turn, hint.see ?? 1); return { x: Math.round(X), y: Math.round(Y), turn };
}
