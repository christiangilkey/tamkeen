// The tide's edge runs in from the sea and draws back the same way (tideflow.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { FLOW, inward, tideFlow } from "../../web/js/game/tideflow.js";
globalThis.ImageData = globalThis.ImageData || class { constructor(w, h) { this.data = new Uint8ClampedArray(w * h * 4); } };
const COLS = 20, block = (x0, y0, w, h) => { const out = []; for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) out.push(y * COLS + x); return out; };
const paper = () => { const g = { px: null, putImageData(im) { g.px = new Uint32Array(im.data.buffer.slice(0)); }, drawImage() {}, fillRect() {} }; return { getContext: () => g, g }; };

test("the outer sand is reached first, the middle last; outside nothing changes", () => {
  const f = inward(block(4, 4, 6, 6), COLS), at = (x, y) => f.at[(y - f.y0) * f.w + x - f.x0];
  assert.equal(at(60, 100), 0); for (let k = 0; k < 6; k++) { const e = at(66 + k, 112), m = at(112, 112); assert.ok(e > 0 && e < 0.35 && m > 0.75 && m <= 1); } assert.equal(inward([], COLS), null);
});
test("it runs in once, in under a second, and out again; with less movement it is simply there", () => {
  const F = tideFlow({ canvas: paper, cols: COLS }), land = { key: "a", tiles: block(4, 4, 6, 6) }, ctx = { drawImage(c) { this.c = c; } }; F.now(land, 1000); assert.ok(F.running(1000));
  const pic = { c: {}, w: 128, h: 128, x: 48, y: 48 }; const count = (t, gone) => { let n = 0; const seen = []; F.put({ drawImage: (c) => seen.push(c) }, pic, t, gone); for (const v of seen[0].g.px) if (v) n++; return n; };
  let was = 0; for (let t = 1000; t < 1000 + FLOW.ms; t += 50) { const n = count(t, false); assert.ok(n >= was); was = n; } assert.ok(was > 15000); F.now(land, 2000); assert.equal(F.running(1000 + FLOW.ms), false);
  F.now(null, 3000); assert.ok(F.running(3000)); was = 1e9; for (let t = 3000; t < 3000 + FLOW.ms; t += 50) { const n = count(t, true); assert.ok(n <= was); was = n; } assert.ok(was < 900, `${was}`); F.now(null, 5000); assert.equal(F.running(5000), false);
  const C = tideFlow({ canvas: paper, cols: COLS }); C.now(land, 0, true); assert.equal(C.running(1), false);
});
