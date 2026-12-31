// The canvas side of the bosses drawn as strips (bossstrips.js): one picture of a strip on its spot, and the same strip in
// other colours. Shared by Adventure (advboss-strips-draw.js), raids (raidstrips-draw.js) and the lists (raidpic.js).
import { STRIPS, stripFile, stripFiles } from "./bossstrips.js";
import { lighten } from "./bossart.js";
import { outlineOf } from "./advfloorlight.js";

const R = Math.round, dyed = new WeakMap();
/** A strip with each colour of `map` ({hex: hex}) in place of its own, made once for each picture and `key`. */
export function dyedOf(img, key, map) {
  let m = dyed.get(img); if (!m) dyed.set(img, (m = new Map()));
  let c = m.get(key); if (c) return c;
  c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
  const g = c.getContext("2d"); g.drawImage(img, 0, 0);
  try { const d = g.getImageData(0, 0, c.width, c.height); lighten(d.data, map); g.putImageData(d, 0, 0); } catch { /* (no reading a canvas here: as it is) */ }
  m.set(key, c); return c;
}
/** `want(file)`: the screen's picture loader. */
export function stripPlayer({ ctx, want }) {
  const asked = new Set();
  return {
    /** All of a boss's strips asked for at once, so no attack's first picture is late. `only(file)`: which of them. */
    ask(boss, only = () => true) { if (asked.has(boss)) return; asked.add(boss); for (const f of stripFiles(boss)) if (only(f)) want(f); },
    img: (boss, strip) => want(stripFile(boss, strip)),
    /** Picture `i` of a strip, its own point on (x, y), looking `face` (left as drawn, 1: right). `cut`: only its rows above
     * that one; `row`: another row on the spot; `dye`: [key, map]; `rim`: the thin light line round it, 0 to 1. False: not in yet. */
    cell(boss, strip, i, x, y, { face = -1, cut = null, row = null, dye = null, rim = 0, spans = null } = {}) {
      const B = STRIPS[boss], img = want(stripFile(boss, strip)); if (!img) return false;
      const src = dye ? dyedOf(img, dye[0], dye[1]) : img, [ax, ay] = B.at, top = -(row ?? ay), h = cut ?? B.h;
      ctx.save(); ctx.translate(R(x), R(y)); if (face > 0) ctx.scale(-1, 1);
      if (rim > 0) { const n = B.s[strip][0]; ctx.save(); ctx.globalAlpha *= rim; ctx.drawImage(outlineOf(img, n), i * (B.w + 2), 0, B.w + 2, h + 1, -ax - 1, top - 1, B.w + 2, h + 1); ctx.restore(); }
      for (const [a, b] of spans || [[0, B.w]]) ctx.drawImage(src, i * B.w + a, 0, b - a, h, a - ax, top, b - a, h);
      ctx.restore();
      return true;
    },
  };
}
