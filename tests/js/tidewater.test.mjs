// The tide over the beach in the new water (softwater.js): the owner, 2026-12-29, in the Tide leviathan's fight on a phone:
// "super smooth, then randomly at times, it'll get like extremely laggy for like 5 seconds". While the next water foamed up,
// the water that was in and the foam (two shapes) were both drawn, only one shape was kept, so both were made anew every
// frame. Now each shape is made once, a few ms a frame, and the water that follows the foam is ready when it comes.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import * as BM from "../../web/js/game/battlemap.js";
import * as HZ from "../../web/js/game/advhazards.js";
import * as NW from "../../web/js/game/newwater.js";
import * as SG from "../../web/js/game/softground.js";
import * as SW from "../../web/js/game/softwater.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";

globalThis.ImageData ??= class { constructor(w, h) { this.width = w; this.height = h; this.data = new Uint8ClampedArray(w * h * 4); } };
const T = 16, canvas = (w, h) => { const c = { width: w, height: h, px: new Map() }; c.getContext = () => ({ putImageData(im, a, b, x, y, pw, ph) { const d = new Uint32Array(im.data.buffer); c.px = (X, Y) => c.kept[Y * pw + X]; c.kept = new Uint32Array(pw * ph); for (let j = 0; j < ph; j++) for (let i = 0; i < pw; i++) c.kept[j * pw + i] = d[j * im.width + i]; } }); return c; };
/** A screen that keeps what is drawn on it, by world pixel. */
const screen = () => { const at = new Map(); return { at, save() {}, restore() {}, globalAlpha: 1, drawImage(c, sx, sy, w, h, x, y) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const p = c.px(i, j); if (p) at.set((y + j) * 65536 + x + i, p); } } }; };
const map = AB.newArea({ area: "shore", team: fighters(null, wildTeam(rng(6), 3)), cards: 0, ask: () => null, rand: rng(7), seed: 6, auto: false,
  run: { v: 1, seed: 6, level: 1, area: "shore", seen: ["shore"], cleared: 0, minutes: 0, letters: 0, items: {}, relic: null, cards: 0, beaten: {}, hp: [], loop: 0 } }).map;
const oval = (cx, cy, r, keep = () => false) => { const out = new Set(); for (let y = 1; y < map.rows - 1; y++) for (let x = 1; x < map.cols - 1; x++) { const i = y * map.cols + x; if (Math.hypot(x - cx, (y - cy) * 1.3) < r && BM.TERRAIN[map.tiles[i]].walk && !keep(i)) out.add(i); } return out; };
let mid = null; for (let y = 10; y < map.rows - 10 && !mid; y++) for (let x = 14; x < map.cols - 14; x++) if ([-6, -3, 0, 3, 6].every((d) => /sand/.test(map.tiles[y * map.cols + x + d]) && /sand/.test(map.tiles[(y + (d >> 1)) * map.cols + x]))) { mid = [x, y]; break; }
const view = { x0: mid[0] * T - 130, y0: mid[1] * T - 120, x1: mid[0] * T + 130, y1: mid[1] * T + 120 };
function layer() {
  const plan = SG.softPlan(map, BM, true), L = SW.waterLayer({ map, BM, want: () => null, tex: {}, canvas, layer() {}, plan: () => plan, flows: false }); L.of(plan);
  const made = { n: 0 }, planOf = (tiles, under) => { made.n++; const p = SG.softPlan({ ...map, tiles, under }, BM, true); p.seed = plan.seed; return p; };
  return { L, plan, made, planOf };
}
/** The same water made whole, piece by piece, as it always was. */
function whole({ L, plan }, low, water, frame) {
  const tiles = map.tiles.slice(), under = map.under ? map.under.slice() : null; for (const i of low) { tiles[i] = "shallows"; if (under) under[i] = null; }
  const p = SG.softPlan({ ...map, tiles, under }, BM, true); p.seed = plan.seed; const w = SW.worldOf({ map: { ...map, tiles, under }, BM, plan: p, tex: {} }), at = new Map();
  for (let b = Math.floor(view.y0 / 128); b * 128 < view.y1; b++) for (let a = Math.floor(view.x0 / 128); a * 128 < view.x1; a++) {
    const x0 = a * 128, y0 = b * 128, W = Math.min(128, map.cols * T - x0), H = Math.min(128, map.rows * T - y0), my = { ...w, bottom: w.under(SG.patches(w.plan.seed, x0 - 2, y0 - 2, W + 4, H + 4)) }, r = NW.finish(NW.bake(my, x0, y0, W, H, null, null, 16)); if (!r) continue;
    const dry = L.world.codes(x0, y0, W, H), wet = my.codes(x0, y0, W, H), N = r.rows * W;
    for (let i = 0; i < N; i++) { const j = r.top * W + i; if (L.world.kinds[dry[j]].water || !my.kinds[wet[j]].water) continue; const c = r.data[frame * N + i]; if (c && (water || c === NW.WHITE)) at.set((y0 + ((j / W) | 0)) * 65536 + x0 + (j % W), c); }
  }
  return at;
}

test("two shapes of the tide on screen at once are each made once, not every frame", () => {
  const q = layer(), first = oval(mid[0], mid[1], 5), next = oval(mid[0] + 1, mid[1], 9), foam = new Set([...next].filter((i) => !first.has(i)));
  for (let f = 0; f < 400; f++) { const now = f * 16; q.L.tide(screen(), { low: first }, now, 1, true, view, q.planOf); q.L.tide(screen(), { low: foam }, now, 0.5, false, view, q.planOf); q.L.soon(next, now, view, q.planOf); }
  assert.equal(q.made.n, 3, "the water, the foam and the water to come: once each");
  q.L.tide(screen(), { low: next }, 6400, 1, true, view, q.planOf); assert.equal(q.made.n, 3, "it was ready when it came in");
});

test("it is the same water, dot for dot, as made whole at once; until it is ready the water before it stays", () => {
  const q = layer(), first = oval(mid[0], mid[1], 5), next = oval(mid[0] + 1, mid[1], 9), foam = new Set([...next].filter((i) => !first.has(i)));
  const settle = (low, water, from) => { let s; for (let f = 0; f < 400; f++) { s = screen(); q.L.tide(s, { low }, from + f * 16, 1, water, view, q.planOf); } return s.at; };
  const same = (got, want, what) => { assert.ok(want.size > 200, what); assert.equal(got.size, want.size, what); const by = new Map(); for (const [k, c] of want) { const p = got.get(k); if (by.has(c)) assert.equal(p, by.get(c), `${what} at ${k & 65535}, ${k >> 16}`); else by.set(c, p); } };
  const frame = (t) => Math.floor(t / NW.FRAME_MS) % 16, end = 399 * 16;
  const a = settle(first, true, 0); same(a, whole(q, first, true, frame(end)), "the first water");
  const s = screen(); q.L.tide(s, { low: next }, end, 1, true, view, q.planOf); assert.ok(s.at.size >= a.size, "never a bare beach while the next is made");
  same(settle(foam, false, 0), whole(q, foam, false, frame(end)), "the foam"); same(settle(next, true, 0), whole(q, next, true, frame(end)), "the next water (partly taken over from the first)");
});

test("the rules tell the screen which water comes after the foam", () => {
  const h = HZ.newHazard("shore", map, rng(3), { parts: ["tide"] }), a = oval(mid[0], mid[1], 5), b = oval(mid[0], mid[1], 9);
  HZ.callTide(h, a, 1); let v = HZ.hazardView(h); assert.equal(v.tide.next, a); assert.equal(v.cues.find((c) => c.part === "tide").shape.set, a, "from a dry beach the foam is the water's own shape: made once");
  for (let i = 0; i < 400 && h.parts.tide.state !== "flood"; i++) HZ.stepHazard(h, 0.05); v = HZ.hazardView(h); assert.equal(v.tide.state, "flood"); assert.equal(v.tide.next, null);
  HZ.callTide(h, b, 1); v = HZ.hazardView(h); assert.equal(v.tide.low, a); assert.equal(v.tide.next, b);
});

test("when the map changes under it, the water and the foam stay up until they are made anew, and then are the same dots", () => {
  const q = layer(), low = oval(mid[0], mid[1], 6), at = (water, now) => { const s = screen(); q.L.tide(s, { low }, now, 1, water, view, q.planOf); return s.at; };
  let now = 0; for (; now < 6400; now += 16) at(true, now); const full = at(true, 6400), foam = at(false, 6400); assert.ok(full.size > 200 && foam.size > 50);
  q.L.of(q.plan); q.L.took(50); assert.equal(at(true, 6400).size, full.size, "the water at once"); assert.equal(at(false, 6400).size, foam.size, "the foam, a warning, at once");
  for (let f = 1; f < 3000; f++) at(true, 6400 + f * 16); const end = 6400 + 256 * 16 * 11; assert.equal(at(true, end).size > 200, true); same(at(true, end), whole(q, low, true, Math.floor(end / NW.FRAME_MS) % 16));
  function same(got, want) { assert.equal(got.size, want.size); }
});
