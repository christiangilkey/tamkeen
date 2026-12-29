// What the boss hints draw in the world (prototype boss_hints; what and when: bosshints.js).
//   ground  the worn picture on the way there (a slab carved by the artist: bosshints.js SLABS; a STAND-IN drawn by code for the others), and the
//           light on the thing to use. Under everybody and every warning
//   light   the ground there grows slowly brighter, as under a lamp: no edge, no ring, no points, so it is never taken for a
//           warning. By day it is laid on the ground here, in the dark it is one of the game's own lights (hintLights)
//   sign    "open to attack", the same for every boss: a broken shield over its head. A shape, not only a colour
import { calm } from "./daylight-ui.js";
import { SLABS } from "./bosshints.js";

const INK = "#2e222f", STONE = "#7f708a", LIT = "#9babb2", DARK = "#625565";
const PICTURE = {
  reader: ["....xxxxx............", "....x.x.x............", "....xxxxx............", "...xxxxxxx....x.x.x..", "..xx.xxx.xx....xxx...", "..x..xxx..x...xxxxx..", "..x..xxx..x.x.xx.xx..", "..x..x.x..x.x.xxxxx..", "..x..x.x..x.x.xx.xx..", ".xx.xx.xx.xxx.xxxxx.."],
  rod: ["xxx.........x........", ".xx........xxx.......", "xxxx........x....xx..", "..xx.x......x....xx..", "...xxxx.....x...xxxx.", ".....xx.xx..x...xxxx.", "......xxxxx.x....xx..", "........xxxxx....xx..", "............x...x..x.", "..........xxxxx......"],
  steam: ["....x..x....x..x.....", "...x..x..xxx..x..x...", "....x..x.xxx.x..x....", ".........xxx.........", ".......xxxxxxx.......", "......x.xxxxx.x......", "........xx.xx........", "........x...x........", "xxxxxxxx..x..xxxxxxxx", "......xx.x.x.xx......"],
  twins: ["...xx.........xx.....", "..xxxx.......xxxx....", "..xxxx.......xxxx....", "...xx.........xx.....", ".xxxxxx.....xxxxxx...", ".x.xx.x.....x.xx.x...", "...xx.........xx.....", "..x..x.......x..x....", "............xxxxxxxxx", "...........xxxxxxxxx."],
  jars: ["...........xx........", "...........xx........", "..xxx.....xxxx....xxx", "...x......x..x.....x.", "..xxx....xxxxxx...xxx", ".xxxxx...x.xx.x..xxxx", ".xxxxx...xxxxxx..xxxx", ".xxxxx....xxxx...xxxx", "..xxx.....x..x....xxx", "....................."],
  halves: [".xx...............xx.", "xxx...............xxx", ".xx.......x.......xx.", "xxx......xxx......xxx", "xxx.xxx...x...xxx.xxx", "xxx...xx.xxx.xx...xxx", ".xx...............xx.", ".xx......x.x......xx.", ".x.................x.", "xx.................xx"],
  junk: [".....xxxxxxxxx.......", "...xxxxx.xxxxxxx.....", "..xxx.x.....x.xxx....", "..xxxx...x...xxxx..x.", "..xxx...xxx...xxx.xxx", "..xxxx...x...xxxx..x.", "..xxx.x.....x.xxx.xxx", "..xxxxxx.xxxxxxxx.x.x", "...xxxxxxxxxxxxx.....", "x..x..x..x..x..x..x.."],
  page: ["..xxxxxxxxxxxxxxxxx..", ".xx...............xx.", ".x....xxxx.........x.", ".x...x....x..x.x.x.x.", ".x...x.xx.x........x.", ".x...x.xx.x..x.x.x.x.", ".x....xxxx.........x.", ".xx...............xx.", "..xxxxxxxxxxxxxxxxx..", "....................."],
  fish: ["......xx..x..xx......", ".....x..xxxxx..x.....", "x...xxxxxxxxxxxxx....", "xx.xxxxxxxxxxxxxxx...", "xxxxxxxxxxxxxxx.xxx..", "xx.xxxxxxxxxxxxxxxx..", "x....xxxxxxxxxxxx....", ".....................", "x..x.x..x..x.x..x..x.", ".x..x.x..x..x.x..x..x"],
  ear: [".....................", "...xxxxx.......x.x.x.", "..x.....x......x.x.x.", ".x..xxx..x....xxxxxxx", ".x.x...x.x....xxxxxxx", ".x...xx..x.....xxxxx.", "..x.x...x............", "...x..xx.......x...x.", "...x.x..........x.x..", "....x..........x...x."],
  ring: [".......xxxxxxx.......", ".....xx.......xx.....", "...xx.....x.....xx...", "..x......xxx......x..", "..x.......x.......x..", "..x......xxx......x..", "..x......x.x......x..", "...xx...........xx...", ".....xx.......xx.....", ".......xxxxxxx......."],
};

function pixels(ctx, rows, x, y, colourOf) {
  rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const c = colourOf(row[i]); if (c) { ctx.fillStyle = c; ctx.fillRect(x + i, y + j, 1, 1); } } });
}
/** A flat old slab with the picture scratched in it, its middle at (x, y). */
function slab(ctx, { x, y, picture }) {
  const w = 37, h = 22, x0 = Math.round(x - w / 2), y0 = Math.round(y - h / 2);
  const cut = (j) => (j === 0 || j === h - 1 ? 4 : j === 1 || j === h - 2 ? 2 : j === 2 || j === h - 3 ? 1 : 0);
  for (let j = 0; j < h; j++) {
    const c = cut(j);
    ctx.fillStyle = INK; ctx.fillRect(x0 + c, y0 + j, w - 2 * c, 1);
    if (j === 0 || j === h - 1) continue;
    const d = Math.max(1, cut(j - 1), cut(j + 1));
    ctx.fillStyle = j < 3 ? LIT : j > h - 5 ? DARK : STONE; ctx.fillRect(x0 + d, y0 + j, w - 2 * d, 1);
  }
  ctx.fillStyle = DARK; for (const [i, j] of [[5, 5], [6, 6], [6, 7], [31, 4], [30, 5], [32, 15], [31, 16], [4, 15]]) ctx.fillRect(x0 + i, y0 + j, 1, 1); // (cracks)
  pixels(ctx, PICTURE[picture] || [], x0 + 8, y0 + 6, (c) => (c === "x" ? INK : null));
}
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
/** The slab in its own picture, a thick stone lying in the ground; the stand-in while there is none. */
function carved(ctx, clue, want) {
  const size = SLABS[clue.boss], img = size && want(`adventure/things/slab_${clue.boss}.png`);
  if (img) ctx.drawImage(img, Math.round(clue.x - size[0] / 2), Math.round(clue.y - size[1] / 2), size[0], size[1]); else if (!size) slab(ctx, clue);
}
export function hintGround(ctx, hint, now, want) {
  if (!hint) return;
  if (hint.clue) carved(ctx, hint.clue, want);
  if (hint.use && hint.use.length) { const k = lightNow(now); for (const u of hint.use) soft(ctx, u, k); }
}
/** The same lights for the dark (livebattle-ui.js lightArena): `share`: how dark it is, 0 to 1. */
export const hintLights = (hint, now, share) => (hint && hint.use && hint.use.length ? hint.use.map((u) => [Math.round(u.x), Math.round(u.y), Math.round(u.r * 1.7), 0.7 * share * lightNow(now), undefined, [255, 246, 214]]) : []);
const SIGN = { file: "adventure/fx/open_sign.png", w: 25, h: 18, each: 520 };
/** Over the health bar whose middle is at (x, y), and over the arrow of the one aimed at. Two pictures: the halves draw apart. */
export function openSign(ctx, x, y, want, now) {
  const img = want(SIGN.file); if (!img) return;
  ctx.drawImage(img, calm() ? 0 : (Math.floor(now / SIGN.each) % 2) * SIGN.w, 0, SIGN.w, SIGN.h, Math.round(x) - 12, Math.round(y) - 36, SIGN.w, SIGN.h);
}
