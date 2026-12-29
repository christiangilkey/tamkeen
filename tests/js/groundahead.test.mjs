// The ground is laid before it is seen (softground.js step): what is still missing when the window gets there is laid at once,
// and on a phone that stood the game still for up to half a second as a boss's room opened (measured 2026-12-29).
import { test } from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import * as BM from "../../web/js/game/battlemap.js";
import * as SG from "../../web/js/game/softground.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";

globalThis.ImageData ??= class { constructor(d, w, h) { if (typeof d === "number") { this.width = d; this.height = w; this.data = new Uint8ClampedArray(d * w * 4); } else { this.width = w; this.height = h; this.data = d; } } };
/** A page whose canvases take everything and show nothing: the order of the work is what is looked at here. */
const page = { createElement: () => { const c = { width: 1, height: 1 }; c.getContext = () => new Proxy({ canvas: c }, { get: (o, k) => (k in o ? o[k] : k === "getImageData" ? (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4).fill(120) }) : () => {}), set: () => true }); return c; } };
const map = AB.newArea({ area: "shore", team: fighters(null, wildTeam(rng(6), 3)), cards: 0, ask: () => null, rand: rng(7), seed: 6, auto: false,
  run: { v: 1, seed: 6, level: 1, area: "shore", seen: ["shore"], cleared: 0, minutes: 0, letters: 0, items: {}, relic: null, cards: 0, beaten: {}, hp: [], loop: 0 } }).map;
const window_ = (x, y) => ({ x, y, w: 260, h: 240 });
function drawer(t) {
  const was = globalThis.document; globalThis.document = page; t.after(() => { globalThis.document = was; });
  const d = SG.softDrawer({ map, BM, want: () => ({ width: 128, height: 128 }), ready: () => true, layer() {}, decals() {}, calm: true, own: true });
  for (let i = 0; i < 400 && !d.on; i++) d.paint(null);
  assert.ok(d.on, "the ground is up"); return d;
}
const settle = (d, v, next, n = 4000) => { for (let i = 0; i < n; i++) d.step(v, i < 200, next); };

test("a room one is taken to is ready before one is there; without a word of it, it is laid as one arrives", (t) => {
  const here = window_(40, 40), there = window_(map.cols * 16 - 300, map.rows * 16 - 280);
  const a = drawer(t); settle(a, here, { ...there, soon: true }); assert.equal(a.stats.late, 0); a.step(there); assert.equal(a.stats.late, 0, "nothing left to lay");
  const b = drawer(t); settle(b, here, null); b.step(there); assert.ok(b.stats.late > 3, "(the measure tells the difference)");
});

test("walking on, the ground stays ahead of the window, a few ms a frame", (t) => {
  const d = drawer(t); settle(d, window_(40, 200), null, 1500);
  for (let x = 40; x < map.cols * 16 - 300; x += 0.75) d.step(window_(Math.round(x), 200));
  assert.equal(d.stats.late, 0);
});
