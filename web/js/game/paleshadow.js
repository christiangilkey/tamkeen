// A pale creature on pale ground (a gull on sand) gets a darker shadow under it, so it is not lost (the hub, 2026-12-28:
// the shadow, never the drawing). Part of the soft ground's new pictures (softground.js). How pale a creature is is read
// off its own picture once, as it is drawn; the ground says its own colour.
const PALE_BODY = 0.3, PALE_GROUND = 135; // (the share of its picture lighter than 150; the ground's mean light, 0 to 255)
export const lightOf = (r, g, b) => r * 0.3 + g * 0.6 + b * 0.1;
export const isPale = (body, ground) => body >= PALE_BODY && ground >= PALE_GROUND;

/** `canvas(w, h)` makes one; `groundAt(x, y)`: the light of the ground there (0 to 255), or -1 for none (water, a floor). */
export function paleShadows({ canvas, groundAt }) {
  const body = new Map(); let g = null;
  /** How much of what is drawn of a picture is pale (0 to 1; its dark outline would pull a mean down). */
  function measure(img, sx, sy, w, h) {
    const n = Math.min(128, Math.max(1, Math.round(w))), m = Math.min(128, Math.max(1, Math.round(h)));
    if (!g) g = canvas(128, 128).getContext("2d", { willReadFrequently: true });
    g.clearRect(0, 0, 128, 128); g.drawImage(img, sx, sy, n, m, 0, 0, n, m);
    const d = g.getImageData(0, 0, n, m).data; let sum = 0, all = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { if (lightOf(d[i], d[i + 1], d[i + 2]) > 150) sum++; all++; }
    return all ? sum / all : 0;
  }
  /** Draws a thing with `one`, a creature on pale ground with its shadow first. */
  return function draw(ctx, v, th, one) {
    const o = th.k === 2 ? v[th.o] : th.k === 8 || th.k === 10 ? th.o : null;
    if (!o || o.boss || o.hidden || o.leaving || o.under || o.fainted) return one(th);
    const key = th.k === 2 ? `${th.o}${v.index ? v.index[th.o] : 0}` : th.k === 8 ? `a${o.id}` : o.kind, known = body.get(key);
    if (known === undefined) { // (the first time: watch what it draws, and keep the largest picture's light)
      const own = Object.prototype.hasOwnProperty.call(ctx, "drawImage"), plain = ctx.drawImage; let most = null;
      ctx.drawImage = function (img, ...a) { const [sx, sy, w, h] = a.length >= 8 ? a : [0, 0, img.width, img.height]; if (h >= 24 && (!most || w * h > most[3] * most[4])) most = [img, sx, sy, w, h]; return plain.call(ctx, img, ...a); };
      try { one(th); } finally { if (own) ctx.drawImage = plain; else delete ctx.drawImage; }
      if (most) { let l = 0; try { l = measure(...most); } catch { /* unreadable: as it was */ } body.set(key, l); }
      return undefined;
    }
    if (known >= PALE_BODY && isPale(known, groundAt(o.x, o.y))) {
      const r = th.k === 10 ? (o.size || 32) * 0.36 : 14;
      ctx.fillStyle = "rgba(46, 34, 47, .5)"; ctx.beginPath(); ctx.ellipse(Math.round(o.x) + 1, Math.round(o.y) + 1, r, Math.max(3, r * 0.34), 0, 0, Math.PI * 2); ctx.fill();
    }
    return one(th);
  };
}
