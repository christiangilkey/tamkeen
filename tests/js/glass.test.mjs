// The skin for beating the final boss (web/js/game/glass.js): on every creature, grown and baby, in every movement.
import "./fixtures/before-new-year.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import * as G from "../../web/js/game/glass.js";
import { CRACKS } from "../../web/js/game/glasscracks.js";
import { NEW_LOOKS } from "../../web/js/game/beasts_new.js";
import { PALETTE, paintSkin, readMap } from "../../web/js/game/skins.js";
import { BEASTS } from "../../web/js/game/beasts.js";
import { setPrototype } from "../../web/js/prototype.js";
import { beastOf, describe, newGenome } from "../../web/js/game/genome.js";

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
const ART = new URL("../../web/game-art/creature/beast/new/", import.meta.url);
/** A PNG (8 bits a channel; colours or a palette) as RGBA. */
function png(url) {
  const b = readFileSync(url), idat = []; let w = 0, h = 0, type = 0, pal = null, clear = null, bits = 8;
  for (let i = 8; i < b.length;) { const n = b.readUInt32BE(i), k = b.toString("latin1", i + 4, i + 8), d = b.subarray(i + 8, i + 8 + n); if (k === "IHDR") { w = d.readUInt32BE(0); h = d.readUInt32BE(4); bits = d[8]; type = d[9]; } else if (k === "PLTE") pal = d; else if (k === "tRNS") clear = d; else if (k === "IDAT") idat.push(d); i += n + 12; }
  const per = { 2: 3, 3: 1, 6: 4 }[type], raw = inflateSync(Buffer.concat(idat)), row = Math.ceil((w * per * bits) / 8), step = Math.max(1, (per * bits) >> 3), out = new Uint8ClampedArray(w * h * 4);
  let last = new Uint8Array(row);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (row + 1)], line = Uint8Array.from(raw.subarray(y * (row + 1) + 1, (y + 1) * (row + 1)));
    for (let x = 0; x < row; x++) { const a = x >= step ? line[x - step] : 0, u = last[x], c = x >= step ? last[x - step] : 0, p = a + u - c, pa = Math.abs(p - a), pb = Math.abs(p - u), pc = Math.abs(p - c); line[x] += [0, a, u, (a + u) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? u : c][f]; }
    for (let x = 0; x < w; x++) { const o = (y * w + x) * 4; if (type === 3) { const i = bits === 8 ? line[x] : (line[(x * bits) >> 3] >> (8 - bits - ((x * bits) & 7))) & ((1 << bits) - 1); out.set([pal[i * 3], pal[i * 3 + 1], pal[i * 3 + 2], clear && i < clear.length ? clear[i] : 255], o); } else out.set([line[x * per], line[x * per + 1], line[x * per + 2], per === 4 ? line[x * per + 3] : 255], o); }
    last = line;
  }
  return { w, h, px: out };
}
const looks = Object.entries(NEW_LOOKS).flatMap(([id, n]) => [[`new/${id}`, n, `${id}/`], ...(n.young ? [[`new/${id}/s`, n.young, `${id}/hatchling/`]] : [])]);

test("every creature drawn afresh has a few cracks of its own, grown and baby", () => {
  assert.equal(looks.length, 36);
  assert.deepEqual(Object.keys(CRACKS).sort(), looks.map(([k]) => k).sort());
  for (const [k] of looks) { const n = G.cracksOf(k).filter(Boolean).length; assert.ok(n >= 15 && n <= 130, `${k}: ${n}`); }
  assert.equal(G.cracksOf("cat").filter(Boolean).length, 0, "an old drawing has none");
});

test("every frame of every movement: only the game's colours, the same shape, light on it, and nothing where something covers it", () => {
  const ok = new Set(PALETTE); let sheets = 0;
  const hex = (px, k) => ((px[k] << 16) | (px[k + 1] << 8) | px[k + 2]).toString(16).padStart(6, "0");
  for (const [key, n, dir] of looks) for (const anim of Object.keys(n.anims)) {
    if (anim === "cell" || !existsSync(new URL(`${dir}${anim}_skin.png`, ART))) continue;
    const { w, h, px } = png(new URL(`${dir}${anim}.png`, ART)), m = png(new URL(`${dir}${anim}_skin.png`, ART)), map = readMap(m.px, w, h), before = px.slice(), [cw, ch] = n.anims.cell;
    paintSkin(px, map, w, h, { kind: G.GLASS }, { cell: n.anims.cell, box: n.box, key });
    let changed = 0;
    for (let k = 0; k < px.length; k += 4) { assert.equal(px[k + 3], before[k + 3]); if (px[k + 3] && map[k + 3]) { assert.ok(ok.has(hex(px, k)), `${key} ${anim} ${hex(px, k)}`); if (hex(px, k) !== hex(before, k)) changed++; } }
    assert.ok(changed > 0, key); sheets++;
    for (let f = 0; f < Math.round(w / cw); f++) {
      const a = new Uint8ClampedArray(cw * ch * 4), b = new Uint8ClampedArray(cw * ch * 4);
      for (let y = 0; y < ch; y++) { const o = (y * w + f * cw) * 4; a.set(px.subarray(o, o + cw * 4), y * cw * 4); b.set(map.subarray(o, o + cw * 4), y * cw * 4); }
      const parts = G.glassParts(a, b, cw, ch, key);
      assert.ok(parts.cracks.length >= 5, `${key} ${anim} ${f}: ${parts.cracks.length}`);
      for (const [c] of G.glassLight(parts, 1234 + f * 700, { flare: f % 2 })) assert.ok(ok.has(c.slice(1)), c);
      if (f) continue;
      for (let k = 0; k < a.length; k += 4) a.set([255, 0, 0, 255], k); // (all covered)
      assert.deepEqual(G.glassLight(G.glassParts(a, b, cw, ch, key), 500, {}).flatMap(([, d]) => d), []);
    }
  }
  assert.ok(sheets >= 108, String(sheets));
});

test("it flares once in an attack, and stands still when less movement is asked for", () => {
  const f = Array.from({ length: 8 }, (_, i) => G.flareOf(i, 8));
  assert.equal(f[0], 0); assert.equal(f[7], 0); assert.ok(Math.max(...f) === 1);
  assert.equal(f.filter((v, i) => v > 0 && !(f[i - 1] > 0)).length, 1, "once");
  const parts = { cracks: [[5, 5, 1], [6, 5, 30]], beside: [[5, 6, 1]], eyes: [[8, 2]], glass: new Map([[4, [[4, 0]]]]), box: [0, 0, 9, 9] };
  assert.deepEqual(G.glassLight(parts, 100, { still: true }), G.glassLight(parts, 9000, { still: true }));
  assert.notDeepEqual(G.glassLight(parts, 100), G.glassLight(parts, 1400));
});

test("worn in the letters' place, on a baby too, never on an egg, over any colouring; the switch off, the letters are back", () => {
  const c = { ...newGenome(4, "tide"), growth: 0.8, equipped: { hat: "hat/cap" }, cw: 5, halo: "ar", variant: "nocturne" };
  setPrototype(false);
  assert.equal(describe(c).halo, "ar");
  setPrototype(true);
  try {
    for (const growth of [0.3, 0.6, 1]) { const l = describe({ ...c, growth }); assert.deepEqual(l.tint, { kind: "glass" }); assert.equal(l.halo, undefined); assert.deepEqual(l.equipped, c.equipped); }
    assert.equal(describe({ ...c, growth: 0 }).tint, null);
    assert.notEqual((describe({ ...c, cw: 0 }).tint || {}).kind, "glass", "not won");
    assert.notEqual((describe({ ...c, halo: "" }).tint || {}).kind, "glass", "taken off");
    const kinds = new Set();
    for (const type of ["ember", "tide", "grove", "spark", "stone", "dusk"]) for (let s = 1; s < 40; s++) { const g = { ...c, seed: s, type }; assert.equal(describe(g).tint.kind, "glass"); kinds.add(beastOf(g).id); }
    assert.equal(kinds.size, BEASTS.length);
  } finally { setPrototype(false); }
});

test("on dark ground no line goes round it: its own rim a step brighter, still broken", () => {
  const px = new Uint8ClampedArray(16), map = new Uint8ClampedArray(16), put = (i, c, role) => { px.set([...c, 255], i * 4); map.set([1, 1, role << 4, 255], i * 4); };
  put(0, [11, 138, 143], 0); put(1, [11, 94, 101], 0); put(2, [48, 225, 185], 0); put(3, [48, 225, 185], 4);
  const dots = G.rimDots(px, map, 2, 2), frame = {}, drawn = [];
  assert.deepEqual(dots, [[0, 0, "#0eaf9b"], [0, 1, "#8ff8e2"]]);
  assert.equal(G.isGlass(frame), false); G.keepRim(frame, dots); assert.equal(G.isGlass(frame), true);
  G.brighterRim({ fillRect: (...a) => drawn.push(a) }, frame, 10, 20); assert.deepEqual(drawn, [[10, 20, 1, 1], [10, 21, 1, 1]]);
  for (const f of ["clearview.js", "livebattle-ui.js"]) assert.match(readFileSync(new URL(`../../web/js/game/${f}`, import.meta.url), "utf8"), /isGlass\(img\)/);
});
