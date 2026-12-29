// What the boss hints draw in the world (prototype boss_hints; what and when: bosshints.js). STAND-INS drawn by code, one
// art pixel each: the art chat makes the real ones.
//   ground  the worn picture on the way there, and the soft light on the thing to use. Under everybody and every warning
//   sign    "open to attack", the same for every boss: a broken shield over its head. A shape, not only a colour
import { calm } from "./daylight-ui.js";

const INK = "#2e222f", PALE = "#8ff8e2", TEAL = "#30e1b9", DEEP = "#0eaf9b", STONE = "#7f708a", LIT = "#9babb2", DARK = "#625565";
const SHIELD = [ // (k outline, p pale, t teal, d deep; two halves apart)
  ".kkkkkkkkk.....kkkkkkkkk.", "kpppppppppk...kttttttdddk",
  "kppppppppppk...ktttttdddk", "kpppttttttttk...kttttdddk",
  "kppptttttttk...ktttttdddk", "kpppttttttk...kttttttdddk",
  "kppptttttk...ktttttttdddk", ".kppptttk...ktttttttdddk.",
  ".kpppttttk...kttttttdddk.", "..kpppttttk...kttttdddk..",
  "..kppptttttk...ktttdddk..", "...kppptttttk...ktdddk...",
  "....kppptttk...kddddk....", ".....kppptk...kddddk.....",
  "......kppk...kddddk......", ".......kppk...kddk.......",
  "........kpk...kdk........", ".........k.....k.........",
];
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
const COLOUR = { k: INK, p: PALE, t: TEAL, d: DEEP };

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
/** A soft light lying on the ground: a faint oval, small points round it that breathe slowly. */
function soft(ctx, { x, y, r }, now) {
  const k = calm() ? 0.75 : 0.65 + 0.2 * Math.sin(now / 500), ry = Math.round(r * 0.62);
  ctx.save();
  ctx.fillStyle = "#ffffff";
  ctx.globalAlpha = 0.34 * k; ctx.beginPath(); ctx.ellipse(x, y, r, ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 0.34 * k; ctx.beginPath(); ctx.ellipse(x, y, r * 0.66, ry * 0.66, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  for (let i = 0; i < 16; i++) { const g = (i * Math.PI) / 8, X = Math.round(x + Math.cos(g) * r), Y = Math.round(y + Math.sin(g) * ry); ctx.fillStyle = INK; ctx.fillRect(X - 1, Y - 1, 4, 3); ctx.fillStyle = i % 2 ? TEAL : PALE; ctx.fillRect(X, Y, 2, 1); }
  ctx.restore();
}
export function hintGround(ctx, hint, now) {
  if (!hint) return;
  if (hint.clue) slab(ctx, hint.clue);
  for (const u of hint.use || []) soft(ctx, u, now);
}
/** Over the health bar whose middle is at (x, y), and over the arrow of the one aimed at. */
export function openSign(ctx, x, y) { pixels(ctx, SHIELD, Math.round(x) - 12, Math.round(y) - 36, (c) => COLOUR[c] || null); }
