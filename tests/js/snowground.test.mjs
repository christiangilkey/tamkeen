// The new snow and ice (web/js/game/snowground.js; Chris, 2026-12-29: no grass poking out, no outline along the paths).
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { LIPS, NOT_IN_SNOW, away, lipOf, winterOver } from "../../web/js/game/snowground.js";
import { groundDecals } from "../../web/js/game/newprops.js";
import { extras, softPlan, surfacesOf } from "../../web/js/game/softground.js";
import { hillPixels } from "../../web/js/game/softhill.js";
import { snowMap } from "../../web/js/game/snowmap.js";
import { yardMap } from "../../web/js/game/yard.js";
import * as BM from "../../web/js/game/battlemap.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const T = 16, S0 = 0xe6eef8, IDS = [null, "snow", "dirt", "ice", "deep_water", "grass"], FAM = ["", "sand", "earth", "stone", "water", "plant"];
const world = (rows) => ({ ids: IDS, fam: FAM, seed: 77, cols: rows[0].length, rows: rows.length, low: Uint8Array.from(rows.join("").split("").map((c) => " sdiwg".indexOf(c))) });
const BASE = [0, S0, 0x6c4232, 0x98c4e4, 0x4d9be6, 0x239063];
/** The picture of a place: its plain grounds, then dressed. */
function dress(p, x0 = 0, y0 = 0, w = p.cols * T, h = p.rows * T) {
  const at = (x, y) => p.low[Math.max(0, Math.min(p.rows - 1, y >> 4)) * p.cols + Math.max(0, Math.min(p.cols - 1, x >> 4))], out = new Uint32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out[y * w + x] = BASE[at(x0 + x, y0 + y)];
  winterOver(p, x0, y0, w, h, { lows: (X, Y, a, b) => { const g = new Uint8Array(a * b); for (let y = 0; y < b; y++) for (let x = 0; x < a; x++) g[y * a + x] = at(X + x, Y + y); return g; }, deep: () => 0x36609e, get: (x, y) => out[y * w + x], put: (x, y, c) => { assert.ok(x >= 0 && y >= 0 && x < w && y < h); out[y * w + x] = c; } });
  return out;
}
const SNOW = new Set([S0, 0xcad8ec, 0xffffff]);

test("snow lies over a path's edge unevenly, and never over more than about a fifth of its width on either side", () => {
  for (const wide of [1, 2, 3]) {
    const p = world([...Array(3).fill("s".repeat(30)), ...Array(wide).fill("d".repeat(30)), ...Array(3).fill("s".repeat(30))]), out = dress(p), W = 480, reach = [];
    for (let x = 0; x < W; x++) for (const s of [0, 1]) { let n = 0; for (let k = 0; k < 8 && k < wide * 8; k++) { const y = s ? 48 + wide * 16 - 1 - k : 48 + k; if (SNOW.has(out[y * W + x])) n = k + 1; else if (n < k) break; } reach.push(n); }
    assert.ok(Math.max(...reach) <= Math.ceil(0.2 * 16 * wide) + 1, `${wide} tiles: ${Math.max(...reach)} px`); assert.ok(new Set(reach).size >= 3, "no line of even width");
    let snowed = 0; for (let y = 48; y < 48 + wide * 16; y++) for (let x = 0; x < W; x++) if (SNOW.has(out[y * W + x])) snowed++;
    assert.ok(snowed < W * wide * 16 * 0.25, `${wide} tiles: the path stays whole`);
  }
  assert.ok(Math.max(...lipOf(world(["sds", "sds", "sds"]))) <= 3.21); for (const k of ["dirt", "bare_ground", "packed_earth"]) assert.ok(LIPS[k].share <= 0.2, k);
});

test("open snow holds nothing green, only snow, a few prints and twigs", () => {
  const out = dress(world(Array(20).fill("s".repeat(20)))), seen = new Set(out); let things = 0;
  for (const c of seen) { const r = c >> 16, g = (c >> 8) & 255, b = c & 255; assert.ok(!(g > r + 8 && g > b + 8), c.toString(16)); }
  for (const c of out) if (c !== S0) things++; assert.ok(things > 30 && things < out.length * 0.02, `${things}`);
});

test("frozen water: a snowy bank, frost, ice, dark in the middle; a hole in the ice has no bank", () => {
  const p = world([...Array(2).fill("s".repeat(12)), ...Array(8).fill("ss" + "i".repeat(8) + "ss"), ...Array(2).fill("s".repeat(12))]), out = dress(p), W = 192, row = 96;
  assert.ok(SNOW.has(out[row * W + 32])); assert.equal(out[row * W + 96], 0x36609e);
  const hole = dress(world([...Array(5).fill("i".repeat(12)), "iiiiiwwiiiii", ...Array(5).fill("i".repeat(12))])); for (const c of hole) assert.ok(!SNOW.has(c), "no snow round a hole in the ice, nor in a cave");
});

test("two pieces side by side are the same picture as one", () => {
  const p = world(["ssssddssss", "sssdddsiis", "ssdddsiiis", "ssddssiiis", "ssssssiiss", "ssddssssss"]), all = dress(p), W = 160;
  for (const [x, y, w, h] of [[0, 0, 80, 96], [80, 0, 80, 96], [0, 32, 160, 32], [48, 16, 64, 64]]) { const part = dress(p, x, y, w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) assert.equal(part[j * w + i], all[(y + j) * W + x + i], `${x + i},${y + j}`); }
});

test("distances: whole steps and diagonals", () => { const is = new Uint8Array(25); is[12] = 1; const d = away(is, 5, 5); assert.equal(d[10], 2); assert.ok(Math.abs(d[0] - 2.83) < 0.01); });

test("what grows is left out of the snow, the ice asks for no picture beside its own, and all pictures are there", () => {
  const was = PROTOTYPES.new_ground.released; PROTOTYPES.new_ground.released = true;
  try {
    const m = { cols: 4, rows: 2, tiles: Array(8).fill("snow").with(7, "grass"), props: [], decals: ["tuft", "clover", "frost_grass", "snowdrift", "pebbles"].map((id) => ({ id, x: 16, y: 0 })) }, lies = groundDecals(m);
    for (const d of m.decals) assert.equal(lies.get(d), null, d.id); assert.ok(NOT_IN_SNOW.has("mushrooms"));
    const y = snowMap(yardMap(false, false, true, true)), plan = softPlan(y, BM, true); assert.ok(plan.ids.includes("ice") && !extras(plan).includes("ice_deep"), "the frozen pond");
    for (const id of ["snow", "ice"]) for (const f of surfacesOf(id)) { const u = new URL(`../../web/game-art/${f}`, import.meta.url); assert.ok(existsSync(u), f); assert.equal(readFileSync(u).readUInt32BE(16), 256); }
  } finally { PROTOTYPES.new_ground.released = was; }
});

test("a snowy hill's top is the ground's own snow, right up to its edge, also where its rim is see-through", () => {
  const w = 48, data = new Uint8ClampedArray(w * w * 4); for (let i = 0; i < w * w; i++) data.set([255, 255, 255, i % w < 16 ? 56 : 255], i * 4);
  const pic = new Uint8ClampedArray(256 * 256 * 4); for (let i = 0; i < 256 * 256; i++) pic.set([230, 238, 248, 255], i * 4);
  const t = { id: "snow", img: { width: 256, height: 256, data: pic }, big: true, tall: 256, n: 1, light: 0xffffff, dark: 0xa8bedc, low: 0xcad8ec };
  const got = hillPixels({ width: w, height: w, data }, { cell: (x, y) => (x >= 0 && y >= 0 && x < 3 && y < 3 ? "top" : ""), x0: 0, y0: 0, t, seed: 3, palette: (r, g, b) => (r << 16) | (g << 8) | b });
  const mid = got.off + 24; for (let x = got.off + 10; x < got.off + 40; x++) { const o = (mid * got.width + x) * 4; assert.deepEqual([...got.data.slice(o, o + 4)], [230, 238, 248, 255], `${x}: no pale frame`); }
});

test("dry straw stands only at the foot of a trunk, post or wall, and only on snow", () => {
  const p = world(Array(12).fill("s".repeat(20))), DRY = new Set([0xd4ac6a, 0xab947a]), feet = [[2, 3], [9, 3], [15, 3], [4, 9], [12, 9]];
  p.map = { tiles: Array(240).fill("snow"), props: feet.map(([x, y]) => ({ id: "tree_oak", x, y, w: 1 })) };
  const out = dress(p), W = 320, got = []; out.forEach((c, i) => { if (DRY.has(c)) got.push([i % W, Math.floor(i / W)]); });
  assert.ok(got.length > 0); for (const [x, y] of got) assert.ok(feet.some(([a, b]) => Math.abs(x - a * 16 - 8) <= 10 && Math.abs(y - (b + 1) * 16) <= 4), `${x},${y} is at no foot`);
  p.feet = null; p.map.props = [{ id: "boulder", x: 5, y: 5, w: 1 }]; assert.ok(![...dress(p)].some((c) => DRY.has(c)), "none at a stone");
});
