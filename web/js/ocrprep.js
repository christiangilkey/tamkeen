// A scanned page or a photo of one made easier to read before Tesseract reads it (ocrread.js, prototype
// better_scans): its ink found and made clean black on white (a shadow, a yellowed page, a grey scan, faint print),
// small gaps in the strokes filled (a scan with bits of letters missing), and how far its lines lean (a page scanned
// a little crooked) and which way they run (a page scanned sideways) measured. Everything here but the last four
// works on plain numbers (a picture as a grey value a pixel, 0 black to 255 white), so it runs the same in any
// browser and in the tests.

/** A picture's pixels as grey values: {g: Uint8ClampedArray (one a pixel), w, h}, from RGBA (canvas ImageData). */
export function greyFromRgba(rgba, w, h) {
  const g = new Uint8ClampedArray(w * h);
  for (let i = 0, j = 0; i < g.length; i++, j += 4) {
    const a = rgba[j + 3] / 255; // (see-through counts as white paper)
    g[i] = (0.299 * rgba[j] + 0.587 * rgba[j + 1] + 0.114 * rgba[j + 2]) * a + 255 * (1 - a);
  }
  return { g, w, h };
}

/** Sums of a grey picture (and of its squares) over every rectangle from the top-left corner: the mean of any box
 *  is then four lookups (for Sauvola's ink test). */
function integrals(g, w, h, squares = false) {
  const W = w + 1;
  const s = new Float64Array(W * (h + 1));
  const q = squares ? new Float64Array(W * (h + 1)) : null;
  for (let y = 0; y < h; y++) {
    let row = 0, rowq = 0;
    for (let x = 0; x < w; x++) {
      const v = g[y * w + x];
      row += v; s[(y + 1) * W + x + 1] = s[y * W + x + 1] + row;
      if (q) { rowq += v * v; q[(y + 1) * W + x + 1] = q[y * W + x + 1] + rowq; }
    }
  }
  return { s, q, W };
}

const boxSum = (s, W, x0, y0, x1, y1) => s[y1 * W + x1] - s[y0 * W + x1] - s[y1 * W + x0] + s[y0 * W + x0];

/** Ink (1) or paper (0), pixel by pixel, by Sauvola's test: darker than the mean round it by enough for how much the
 *  grey varies there (a faint letter on clean paper is ink; the grain of the paper is not). The box round each pixel
 *  is a fortieth of the picture's longer side each way: wide enough that a big letter's thick strokes stay solid. */
export function inkOf({ g, w, h }, r = Math.max(16, Math.round(Math.max(w, h) / 40)), k = 0.2) {
  const { s, q, W } = integrals(g, w, h, true);
  const ink = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1);
      const n = (x1 - x0) * (y1 - y0);
      const m = boxSum(s, W, x0, y0, x1, y1) / n;
      const sd = Math.sqrt(Math.max(0, boxSum(q, W, x0, y0, x1, y1) / n - m * m));
      ink[y * w + x] = g[y * w + x] < m * (1 + k * (sd / 128 - 1)) ? 1 : 0;
    }
  }
  return ink;
}

/** Ink with its small gaps filled: a pixel is ink when the pixels on both sides of it (left and right, or above and
 *  below) are, so a letter's stroke broken by a speck of missing ink is whole again; nothing grows outward. */
export function fillGaps(ink, w, h) {
  const out = ink.slice();
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (ink[i]) continue;
      if ((ink[i - 1] && ink[i + 1]) || (ink[i - w] && ink[i + w]) || (ink[i - w - 1] && ink[i + w + 1]) || (ink[i - w + 1] && ink[i + w - 1])) out[i] = 1;
    }
  }
  return out;
}

/** The ink's points (x, y), on a grid `k` pixels apart (a copy at most about 800 pixels across: plenty to see the
 *  rows of text, and fast). */
function pointsOf(ink, w, h) {
  const k = Math.max(1, Math.ceil(Math.max(w, h) / 800));
  const pts = [];
  for (let y = 0; y < h; y += k) for (let x = 0; x < w; x += k) if (ink[y * w + x]) pts.push(x, y);
  return { pts, k };
}

/** The angle (degrees, −max to max) at which the points gather best into rows across (`down` false) or columns up
 *  and down (`down` true), and how well: at the right angle the ink is in bands with clean paper between them, so
 *  the count of ink a band changes sharply from one band to the next. */
function bestAngle({ pts, k }, w, h, down, max) {
  const len = down ? w : h, other = down ? h : w;
  const score = (deg) => {
    const t = Math.tan((deg * Math.PI) / 180);
    const bands = new Float64Array(Math.ceil(len / k) + Math.ceil((other * Math.abs(t)) / k) + 4);
    const off = t > 0 ? Math.ceil((other * t) / k) + 1 : 1; // (a − b·tan reaches −other·tan at the far side when tan > 0)
    for (let i = 0; i < pts.length; i += 2) {
      const a = down ? pts[i] : pts[i + 1], b = down ? pts[i + 1] : pts[i];
      bands[Math.round((a - b * t) / k) + off]++;
    }
    let sum = 0;
    for (let i = 1; i < bands.length; i++) { const d = bands[i] - bands[i - 1]; sum += d * d; }
    return sum;
  };
  let best = 0, bestScore = score(0);
  for (const step of [0.5, 0.1]) {
    const from = step === 0.5 ? -max : best - 0.5, to = step === 0.5 ? max : best + 0.5;
    for (let a = from; a <= to + 1e-9; a += step) {
      const sc = score(a);
      if (sc > bestScore * 1.0001) { bestScore = sc; best = Math.round(a * 100) / 100; }
    }
  }
  return { angle: best, score: bestScore };
}

/** How far the lines of text lean, in degrees (−`max` to `max`; + is clockwise as the page is seen: turn the page by
 *  minus this to put it straight), from where the ink lies (`ink` from inkOf). */
export function skewOf(ink, w, h, { max = 12 } = {}) {
  const p = pointsOf(ink, w, h);
  return p.pts.length < 200 ? 0 : bestAngle(p, w, h, false, max).angle;
}

/** Which way the page's lines of text run: {across: 1 (across the page), −1 (up and down it: a page scanned
 *  sideways), 0 (can't tell: too little ink, or a picture)}, and `skew`, the lean of its lines (skewOf). */
export function layoutOf(ink, w, h, { max = 12 } = {}) {
  const p = pointsOf(ink, w, h);
  if (p.pts.length < 200) return { across: 0, skew: 0 };
  const rows = bestAngle(p, w, h, false, max), cols = bestAngle(p, w, h, true, max);
  if (rows.score > cols.score * 1.4) return { across: 1, skew: rows.angle };
  if (cols.score > rows.score * 1.4) return { across: -1, skew: -cols.angle };
  return { across: 0, skew: 0 };
}

// ---------------------------------------------------------------- on a canvas (the browser)

/** A new canvas (a page's own where there is one: Tesseract reads those everywhere). */
export const makeCanvas = (w, h) => {
  w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
  if (typeof document === "undefined") return new OffscreenCanvas(w, h);
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return c;
};

/** A canvas's picture as grey values (greyFromRgba). */
export function greyOf(canvas) {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return greyFromRgba(data, canvas.width, canvas.height);
}

/** Grey values drawn on a new canvas. */
export function drawGrey({ g, w, h }) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext("2d");
  const img = ctx.createImageData(w, h);
  for (let i = 0, j = 0; i < g.length; i++, j += 4) { img.data[j] = img.data[j + 1] = img.data[j + 2] = g[i]; img.data[j + 3] = 255; }
  ctx.putImageData(img, 0, 0);
  return c;
}

/** `canvas` turned `deg` degrees clockwise (any angle; a quarter turn swaps its sides) and scaled by `scale`, on
 *  white. */
export function turned(canvas, deg = 0, scale = 1) {
  const a = (deg * Math.PI) / 180;
  const cos = Math.abs(Math.cos(a)), sin = Math.abs(Math.sin(a));
  const w = Math.round((canvas.width * cos + canvas.height * sin) * scale), h = Math.round((canvas.width * sin + canvas.height * cos) * scale);
  const c = makeCanvas(w, h);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingQuality = "high";
  ctx.translate(w / 2, h / 2);
  ctx.rotate(a);
  ctx.scale(scale, scale);
  ctx.drawImage(canvas, -canvas.width / 2, -canvas.height / 2);
  return c;
}
