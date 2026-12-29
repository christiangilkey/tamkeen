// Where two of the new grounds meet and the tall grass's edge (prototype new_ground; Chris, 2026-12-29), groundmeets.js.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import * as BM from "../../web/js/game/battlemap.js";
import * as GM from "../../web/js/game/groundmeets.js";
import * as SG from "../../web/js/game/softground.js";

const src = (f) => readFileSync(new URL(`../../web/js/${f}`, import.meta.url), "utf8"), art = (f) => new URL(`../../web/game-art/${f}`, import.meta.url);
/** A PNG's pixels (8 bits a channel, no interlace: all the game's). */
function png(url) {
  const b = readFileSync(url); let at = 8, w = 0, h = 0, type = 0, pal = null, tr = null; const parts = [];
  while (at < b.length) { const n = b.readUInt32BE(at), t = b.toString("latin1", at + 4, at + 8), d = b.subarray(at + 8, at + 8 + n); if (t === "IHDR") { w = d.readUInt32BE(0); h = d.readUInt32BE(4); type = d[9]; assert.equal(d[8], 8); } else if (t === "PLTE") pal = d; else if (t === "tRNS") tr = d; else if (t === "IDAT") parts.push(d); at += 12 + n; }
  const bpp = { 0: 1, 2: 3, 3: 1, 6: 4 }[type], raw = inflateSync(Buffer.concat(parts)), S = w * bpp, px = Buffer.alloc(S * h), out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) { const f = raw[y * (S + 1)]; for (let x = 0; x < S; x++) { const a = x >= bpp ? px[y * S + x - bpp] : 0, u = y ? px[(y - 1) * S + x] : 0, c = x >= bpp && y ? px[(y - 1) * S + x - bpp] : 0, p = a + u - c, pa = Math.abs(p - a), pb = Math.abs(p - u), pc = Math.abs(p - c); px[y * S + x] = raw[y * (S + 1) + 1 + x] + [0, a, u, (a + u) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? u : c][f]; } }
  for (let i = 0; i < w * h; i++) { const q = i * bpp; if (type === 3) out.set([pal[px[q] * 3], pal[px[q] * 3 + 1], pal[px[q] * 3 + 2], tr && px[q] < tr.length ? tr[px[q]] : 255], i * 4); else out.set([px[q], px[q + 1], px[q + 2], type === 6 ? px[q + 3] : 255], i * 4); }
  return { width: w, height: h, data: out };
}
const COLS = 16, ROWS = 10;
/** A field of `a` with a patch of `b` in its middle. */
function field(a, b) {
  const tiles = Array(COLS * ROWS).fill(a); for (let y = 3; y < 7; y++) for (let x = 4 + (y & 1); x < 12; x++) tiles[y * COLS + x] = b;
  const map = { cols: COLS, rows: ROWS, tiles, base: a, under: tiles.map((t) => (t === a ? null : [a])), theme: "meadow", props: [], decals: [], width: COLS * 16, height: ROWS * 16 }, plan = SG.softPlan(map, BM, true), tex = { [SG.BITS]: png(art(SG.BITS)) };
  for (const id of SG.needs(plan)) { const l = SG.surfacesOf(id); if (l) tex[id] = SG.texture(id, { fill: png(art(l[0])), two: l[1] ? png(art(l[1])) : null, snap: true }); }
  const files = SG.tuftsFor(plan); if (files.length) tex[SG.TALL] = Object.fromEntries(files.map((f) => [f.match(/tufts_(\w+)/)[1], png(art(f))]));
  return { map, plan, tex, files };
}
const PAIRS = [["grass", "tall_grass"], ["dirt", "tall_grass"], ["snow", "tall_grass"], ["sand", "tall_grass"], ["dirt", "forest_floor"], ["grass", "mud"]];

test("the picture is the same however it is cut into pieces: no seam in a tuft, a leaf or a border", () => {
  for (const [a, b] of PAIRS) {
    const { plan, tex } = field(a, b), all = SG.paint(plan, tex, 0, 0, 256, 160), W = 256;
    const { plan: p2 } = field(a, b); // (laid anew, its pieces in another order)
    for (const [x0, y0, w, h] of [[128, 96, 128, 32], [0, 64, 128, 32], [128, 32, 128, 32], [64, 96, 128, 32], [0, 32, 128, 32]]) {
      const o = SG.paint(p2, tex, x0, y0, w, h); let off = 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) if (o[(y * w + x) * 4 + c] !== all[((y0 + y) * W + x0 + x) * 4 + c]) { off++; break; }
      assert.ok(off <= 6, `${a} and ${b}, piece ${x0},${y0}: ${off} pixels differ`);
    }
  }
});
test("tall grass: high tufts stand inside its outline, the smaller ones outside, none further than 16 px", () => {
  const { plan } = field("grass", "tall_grass"), k = plan.ids.indexOf("tall_grass"), lows = (x, y, w, h) => { const g = SG.grounds(plan, x, y, w, h); return g.low.map((v, i) => (g.over[i] === k ? k : v)); };
  const list = GM.tuftsIn(plan, 0, 0, 256, 160, lows); assert.ok(list.length > 100);
  assert.deepEqual(list, [...list].sort((a, b) => a.y - b.y || a.x - b.x), "back to front");
  for (const t of list) { const here = lows(t.x, t.y, 1, 1)[0] === k; if (t.row === 2) assert.ok(here, "a high one outside"); else if (t.baked) assert.ok(!here, "a low one inside"); if (!here) assert.ok(lows(t.x - 17, t.y - 17, 35, 35).includes(k), "too far out"); }
  assert.ok(list.some((t) => !t.baked) && list.some((t) => t.kind === "short"));
});
test("what counts as tall grass is the map's tiles: the picture is asked by no rule", () => {
  for (const f of ["battle.js", "livebattle.js", "advbattle.js", "battlemap.js"]) assert.doesNotMatch(src(`game/${f}`), /groundmeets/, f);
});
test("which tufts a neighbour gets", () => {
  for (const [id, kind] of [["dirt", "dry"], ["mud", "dry"], ["forest_floor", "dry"], ["sand", "pale"], ["snow", "snowy"], ["shallows", "reed"]]) assert.ok(field(id, "tall_grass").files.includes(GM.tuftFile(kind)), id);
  assert.deepEqual(field("grass", "tall_grass").files, [GM.tuftFile("green")]); assert.deepEqual(field("grass", "mud").files, [GM.tuftFile("green")]); assert.deepEqual(field("dirt", "grass").files, []);
  assert.deepEqual(SG.tuftsFor(SG.softPlan(field("dirt", "tall_grass").map, BM, false)), [], "today's grounds: none");
});
test("the grass stands before a creature's legs on its own pixels alone, and only where there is some", () => {
  const log = [], canvas = () => { const g = { log: [], setTransform() {}, clearRect() {}, drawImage(...a) { this.log.push([this.globalCompositeOperation, a.length]); }, globalCompositeOperation: "source-over" }; g.canvas = { g }; log.push(g); return { getContext: () => g }; };
  let near = []; const legs = GM.legHider({ canvas, tufts: () => near, pic: () => ({}), of: () => near }), drawn = [], ctx = { getTransform: () => ({ a: 2, b: 0, c: 0, d: 2, e: 0, f: 0 }) }; Object.setPrototypeOf(ctx, { drawImage(...a) { drawn.push(a.length); } });
  legs(ctx, 50, 50, 20, () => ctx.drawImage({}, 0, 0)); assert.deepEqual([drawn.length, log.length], [1, 0], "no grass: nothing but the creature");
  const im = {}; near = [{ x: 50, y: 55, n: 0, row: 1, kind: "green" }]; legs(ctx, 50, 50, 20, () => ctx.drawImage(im, 0, 0));
  assert.equal(drawn.length, 3); assert.equal(log[1].log.at(-1)[0], "destination-in", "cut to the creature: a warning beside its feet stays clear"); assert.ok(!Object.hasOwn(ctx, "drawImage"));
  const n = log.map((g) => g.log.length).join(); legs(ctx, 50, 50, 20, () => ctx.drawImage(im, 0, 0)); assert.equal(log.map((g) => g.log.length).join(), n, "the same pose on the same spot: nothing worked out again"); assert.equal(drawn.length, 5);
  assert.throws(() => legs(ctx, 50, 50, 20, () => { throw new Error("x"); })); assert.ok(!Object.hasOwn(ctx, "drawImage"), "put back whatever happens");
});
test("the crystals are a ground of their own with glints; the large clusters stand in the geode's heart alone", () => {
  const { plan } = field("cave_floor", "crystals"); assert.ok(plan.ids.includes("crystals")); assert.equal(plan.gems, null); assert.ok(SG.SURFACES.has("crystals")); assert.equal(plan.anim[plan.ids.indexOf("crystals")], false, "no moving cells for it");
  for (const f of SG.GLINTS) assert.equal(png(art(f)).height, 1024);
});
