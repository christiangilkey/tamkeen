// The tide runs in and out over the ground, it doesn't stand there from one frame to the next (Lantern bay's tide and the
// Tide leviathan's island at half its health; softwater.js). DRAWING ONLY: what is wet, and when, is the fight's.
//
// Each spot that changes knows how far it lies from the sea; the water's edge goes from there inward in FLOW ms, with a
// line of foam, and draws back the same way. The water itself is the tide's own (softwater.js), shown through this mask.
import { KEPT } from "./newwater.js";
const T = 16;
export const FLOW = { ms: 800, foam: 2 };
const FOAM = 0xffffffff;
/** For the tiles `land` (numbers, `cols` a row): how far each of their pixels is from the nearest one outside, 0 to 1, and a little uneven. {x0, y0, w, h, at} */
export function inward(land, cols) {
  if (!land.length) return null; let x0 = Infinity, y0 = Infinity, x1 = 0, y1 = 0;
  for (const i of land) { const x = i % cols, y = Math.floor(i / cols); x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + 1); y1 = Math.max(y1, y + 1); }
  x0--; y0--; x1++; y1++; const w = (x1 - x0) * T, h = (y1 - y0) * T, d = new Float32Array(w * h);
  for (const i of land) { const X = ((i % cols) - x0) * T, Y = (Math.floor(i / cols) - y0) * T; for (let y = 0; y < T; y++) d.fill(1e6, (Y + y) * w + X, (Y + y) * w + X + T); }
  const S = Math.SQRT2; // (two passes over the pixels: near enough to the true distance)
  for (let y = 1; y < h; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (d[i]) d[i] = Math.min(d[i], d[i - 1] + 1, d[i - w] + 1, d[i - w - 1] + S, d[i - w + 1] + S); }
  let most = 1; for (let y = h - 2; y >= 0; y--) for (let x = w - 2; x > 0; x--) { const i = y * w + x; if (d[i]) { d[i] = Math.min(d[i], d[i + 1] + 1, d[i + w] + 1, d[i + w + 1] + S, d[i + w - 1] + S); if (d[i] > most) most = d[i]; } }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (d[i]) { const X = x0 * T + x, Y = y0 * T + y; d[i] = Math.max(0.001, Math.min(1, (d[i] + Math.sin(X * 0.13) * 2.5 + Math.sin(Y * 0.17 + 1) * 2.5) / (most + 5))); } }
  return { x0: x0 * T, y0: y0 * T, w, h, at: d, tiles: new Set(land) };
}
/** `canvas(w, h)`, `cols`: of the map. */
export function tideFlow({ canvas, cols }) {
  let shape = null, flow = null; const sheets = [];
  const sheet = (n, w, h) => { let s = sheets[n]; if (!s || s.w < w || s.h < h) { const W = Math.max(128, w), H = Math.max(128, h), c = canvas(W, H); s = sheets[n] = { c, g: c.getContext("2d", KEPT), im: new ImageData(W, H), w: W, h: H }; s.px = new Uint32Array(s.im.data.buffer); } s.px.fill(0); s.g.globalCompositeOperation = "source-over"; return s; };
  const share = (now) => Math.min(1, (now - flow.at) / FLOW.ms);
  return {
    /** The tide's shape in this frame (`land`: the tiles it covers that are dry without it; null: it is out). */
    now(land, now, calm = false) {
      const key = land && land.key; if (shape && shape.key === key) return; if (!shape && !land) return;
      const was = shape; shape = land ? { key, land: land.tiles } : null; if (calm) { flow = null; return; }
      const a = new Set(was ? was.land : []), b = new Set(land ? land.tiles : []);
      flow = { at: now, into: inward([...b].filter((i) => !a.has(i)), cols), out: inward([...a].filter((i) => !b.has(i)), cols) }; if (!flow.into && !flow.out) flow = null;
    },
    /** Is the edge on its way now? */
    running(now) { if (flow && share(now) >= 1) flow = null; return !!flow; }, get out() { return flow && flow.out; },
    /** A piece's picture `pic` {c, w, h, x, y} put through the mask. `leaving`: the water that goes, only where it goes. */
    put(ctx, pic, now, leaving = false) {
      const u = share(now), M = sheet(0, pic.w, pic.h), F = sheet(1, pic.w, pic.h), into = leaving ? flow.out : flow.into, front = leaving ? 1 - u : u, step = (into ? 1 : 0) && (FLOW.foam / 40);
      for (let y = 0; y < pic.h; y++) for (let x = 0; x < pic.w; x++) {
        const o = y * M.w + x, X = pic.x + x, Y = pic.y + y; let k = 0;
        if (into) { const a = X - into.x0, b = Y - into.y0; if (a >= 0 && b >= 0 && a < into.w && b < into.h) k = into.at[b * into.w + a]; }
        if (!k) { if (!leaving) M.px[o] = 0xff000000; continue; }
        if (k <= front) { M.px[o] = 0xff000000; if (k > front - step) F.px[o] = FOAM; }
      }
      M.g.putImageData(M.im, 0, 0); M.g.globalCompositeOperation = "source-in"; M.g.drawImage(pic.c, 0, 0, pic.w, pic.h, 0, 0, pic.w, pic.h); ctx.drawImage(M.c, 0, 0, pic.w, pic.h, pic.x, pic.y, pic.w, pic.h);
      F.g.putImageData(F.im, 0, 0); F.g.globalCompositeOperation = "source-in"; F.g.drawImage(pic.c, 0, 0, pic.w, pic.h, 0, 0, pic.w, pic.h); F.g.globalCompositeOperation = "source-atop"; F.g.fillStyle = "#ffffff"; F.g.fillRect(0, 0, pic.w, pic.h); ctx.drawImage(F.c, 0, 0, pic.w, pic.h, pic.x, pic.y, pic.w, pic.h);
    },
  };
}
