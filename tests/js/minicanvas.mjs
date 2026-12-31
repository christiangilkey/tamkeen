// A small canvas for tests, enough for render.js to compose real creatures from the real pictures without a browser:
// drawImage (whole pixels, no scaling), getImageData, putImageData, fillRect, a few composite ways. install() puts
// Image, ImageData and document.createElement("canvas") in place.
import { readFileSync } from "node:fs";
import { pngPixels } from "./pngpixels.mjs";
import { fileURLToPath } from "node:url";

/** A png as {width, height, data: RGBA}. */
export function readPng(path) { const { w, h, px } = pngPixels(readFileSync(path)); return { width: w, height: h, data: new Uint8ClampedArray(px) }; }

class Ctx {
  constructor(canvas) { this.canvas = canvas; this.globalAlpha = 1; this.globalCompositeOperation = "source-over"; this.fillStyle = "#000000"; this.dx = this.dy = 0; this.stack = []; }
  save() { this.stack.push([this.dx, this.dy, this.globalAlpha, this.globalCompositeOperation]); }
  restore() { [this.dx, this.dy, this.globalAlpha, this.globalCompositeOperation] = this.stack.pop(); }
  translate(x, y) { this.dx += x; this.dy += y; }
  mix(x, y, r, g, b, a) {
    const { width: w, height: h, data: d } = this.canvas;
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const k = (y * w + x) * 4, s = (a / 255) * this.globalAlpha, t = d[k + 3] / 255;
    const [fs, ft] = { "source-over": [1, 1 - s], "destination-over": [1 - t, 1], "source-atop": [t, 1 - s], "destination-out": [0, 1 - s] }[this.globalCompositeOperation];
    const o = s * fs + t * ft;
    if (o > 0) [r, g, b].forEach((v, i) => { d[k + i] = (v * s * fs + d[k + i] * t * ft) / o; });
    d[k + 3] = o * 255;
  }
  drawImage(im, ...n) {
    const [sx, sy, sw, sh, x0, y0] = n.length === 2 ? [0, 0, im.width, im.height, ...n] : n.length === 4 ? [0, 0, n[2], n[3], n[0], n[1]] : n;
    const X = Math.round(x0 + this.dx), Y = Math.round(y0 + this.dy), src = im.data;
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
      if (sx + x >= im.width || sy + y >= im.height) continue;
      const k = ((sy + y) * im.width + sx + x) * 4;
      if (src[k + 3]) this.mix(X + x, Y + y, src[k], src[k + 1], src[k + 2], src[k + 3]);
    }
  }
  fillRect(x, y, w, h) {
    const m = /^rgba?\(([^)]*)\)/.exec(this.fillStyle), c = m ? m[1].split(",").map(Number) : [1, 3, 5].map((i) => parseInt(this.fillStyle.slice(i, i + 2), 16));
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.mix(Math.round(x + this.dx) + i, Math.round(y + this.dy) + j, c[0], c[1], c[2], (c[3] ?? 1) * 255);
  }
  clearRect() { this.canvas.data.fill(0); }
  beginPath() {} moveTo() {} lineTo() {} closePath() {} fill() {}
  getImageData(x, y, w, h) { const d = this.canvas.data; if (x || y || w !== this.canvas.width || h > this.canvas.height) throw new Error("only from the corner, full width"); return new ImageDataLike(d.slice(0, w * h * 4), w, h); }
  putImageData(im) { this.canvas.data.set(im.data); }
}
class ImageDataLike { constructor(data, width, height) { Object.assign(this, { data, width, height }); } }
export class MiniCanvas {
  constructor(w = 300, h = 150) { this.w = w; this.h = h; this.data = new Uint8ClampedArray(w * h * 4); this.ctx = new Ctx(this); }
  get width() { return this.w; } set width(v) { this.w = v; this.data = new Uint8ClampedArray(v * this.h * 4); }
  get height() { return this.h; } set height(v) { this.h = v; this.data = new Uint8ClampedArray(this.w * v * 4); }
  getContext() { return this.ctx; }
}
class MiniImage {
  set src(url) {
    this.url = url;
    try { Object.assign(this, readPng(fileURLToPath(url.split("?")[0]))); this.naturalWidth = this.width; this.complete = true; queueMicrotask(() => this.onload && this.onload()); } catch (e) { queueMicrotask(() => this.onerror && this.onerror(e)); }
  }
  get src() { return this.url; }
  async decode() {}
}
/** Put the small canvas where render.js looks for the browser's. */
export function install() {
  globalThis.Image = globalThis.HTMLImageElement = MiniImage;
  globalThis.ImageData = ImageDataLike;
  globalThis.document = { createElement: () => new MiniCanvas(), addEventListener() {}, visibilityState: "visible" };
}
