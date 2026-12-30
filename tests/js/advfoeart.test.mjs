// The 22 enemies' own pictures (prototype adv_foe_art; web/js/game/advfoeart.js): the files, the gate, how a frame is
// chosen from the time the rules give, and nothing at all with the switch off.
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { pngPixels } from "./pngpixels.mjs";

const kept = new Map();
globalThis.localStorage = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
const { FOE_ART, foeArtFiles, stripsOf } = await import("../../web/js/game/advfoeart.js");
const { FOES, COMMON_FOES } = await import("../../web/js/game/advfoes.js");
const { artSwitches, artWaits } = await import("../../web/js/game/artgate.js");
const { PROTOTYPES, setPrototype } = await import("../../web/js/prototype.js");
const { advDrawer } = await import("../../web/js/game/adventure-draw.js");

const ART = new URL("../../web/game-art/", import.meta.url);
const read = (f) => pngPixels(fs.readFileSync(new URL(f, ART)));
const PALETTE = new Set(fs.readFileSync(new URL("../../game/palette-resurrect64.gpl", import.meta.url), "utf8").split(/\r?\n/).map((l) => l.match(/^\s*(\d+)\s+(\d+)\s+(\d+)/)).filter(Boolean).map((m) => m.slice(1, 4).join()));

test("21 enemies and the Storm ram: every strip a kind needs is there, and no other", () => {
  assert.equal(Object.keys(FOE_ART).length, 22);
  assert.ok(FOE_ART.storm_ram);
  for (const kind of Object.keys(FOE_ART)) {
    assert.ok(FOES[kind], kind);
    const there = fs.readdirSync(new URL(`adventure/foes/${kind}/`, ART)).sort();
    assert.deepEqual(there, stripsOf(kind).map((s) => `${s}.png`).sort(), kind);
    assert.equal(stripsOf(kind).includes("warn"), FOES[kind].moves.length > 0, `${kind}: a warning and a strike if it attacks`);
    if (!stripsOf(kind).includes("move")) assert.ok(FOES[kind].rooted, `${kind}: no walk, so it must never walk`);
  }
  // with these, every one of the 35 kinds has a picture of its own
  for (const k of COMMON_FOES) assert.ok(fs.existsSync(new URL(`adventure/foes/${k}/idle.png`, ART)), k);
});

test("the frames: square, whole or empty pixels, only the 68 colours, none blank, standing on one line; `top` is the picture's", () => {
  assert.equal(PALETTE.size, 68);
  for (const kind of Object.keys(FOE_ART)) for (const s of stripsOf(kind)) {
    const { w, h, px } = read(`adventure/foes/${kind}/${s}.png`), name = `${kind}/${s}`;
    assert.equal(w % h, 0, name); assert.ok([32, 48, 64, 80].includes(h), name);
    let off = 0, soft = 0;
    for (let i = 0; i < px.length; i += 4) { if (!px[i + 3]) continue; if (px[i + 3] !== 255) soft++; if (!PALETTE.has(`${px[i]},${px[i + 1]},${px[i + 2]}`)) off++; }
    assert.deepEqual([off, soft], [0, 0], name);
    for (let f = 0; f < w / h; f++) {
      let top = h, foot = -1;
      for (let y = 0; y < h; y++) for (let x = f * h; x < (f + 1) * h; x++) if (px[(y * w + x) * 4 + 3]) { top = Math.min(top, y); foot = Math.max(foot, y); }
      assert.ok(foot >= 0, `${name} frame ${f + 1} is empty`);
      if (s === "idle" && !FOES[kind].fly) assert.ok(foot >= h - 2 - 1 && foot <= h - 1, `${name}: feet on row ${foot} of ${h}`);
      if (s === "idle" && !f) assert.ok(Math.abs(FOE_ART[kind].top - (h - 2 - top)) <= 2, `${name}: top ${h - 2 - top}, said ${FOE_ART[kind].top}`);
    }
  }
});

test("hidden behind its own switch, all of it", () => {
  assert.equal(ON.adv_foe_art, true);
  for (const f of foeArtFiles()) { assert.deepEqual(artSwitches(f), ["adv_foe_art"], f); assert.equal(artWaits(f), true, f); }
});

/** What is asked for, and every drawImage from a foe's picture, for one frame of one foe. */
function drawOne(foe, on, pool = null) {
  setPrototype(on);
  const asked = [], put = [], filters = [];
  const ctx = new Proxy({ drawImage: (...a) => put.push(a) }, { get: (t, k) => (k in t ? t[k] : () => {}), set: (t, k, v) => { if (k === "filter") filters.push(v); else if (k !== "drawImage") t[k] = v; return true; } });
  const want = (f) => { asked.push(f); if (artWaits(f) || !f.startsWith("adventure/foes/") || !fs.existsSync(new URL(f, ART))) return null; const b = fs.readFileSync(new URL(f, ART)); return { file: f, width: b.readUInt32BE(16), height: b.readUInt32BE(20) }; };
  const D = advDrawer({ ctx, want, bossFrame: () => null, foes: pool || [foe.kind] });
  D.drawThing(10, { id: 1, size: FOES[foe.kind].size, x: 50, y: 50, face: -1, hp: 9, max: 9, act: null, ...foe }, 0, { adv: { target: false } });
  setPrototype(false);
  return { asked, put: put.filter((a) => a[0] && a[0].file), filters };
}

test("each strip is played over the time the rules give it: first frame at the start, last at the end, all in order", () => {
  const warnEnd = 0.8;
  for (const kind of Object.keys(FOE_ART)) for (const s of ["warn", "attack", "hurt", "leave"]) {
    if (!stripsOf(kind).includes(s)) continue;
    const { w, h } = read(`adventure/foes/${kind}/${s}.png`), n = w / h, seen = [];
    for (let i = 0; i < 60; i++) {
      const k = i / 60, act = (t) => ({ kind: "attack", t, warnEnd, move: "x" });
      const f = s === "warn" ? { act: act(k * warnEnd) } : s === "attack" ? { act: act(warnEnd + k * (1 - warnEnd)) } : s === "hurt" ? { hurt: true, hurtT: k } : { leaving: true, leaveT: k };
      const { put } = drawOne({ kind, ...f }, true);
      assert.equal(put.length, kind === "index_mites" ? 3 : 1, `${kind}/${s}`); // (the mites: three of them)
      assert.equal(put[0][0].file, `adventure/foes/${kind}/${s}.png`);
      const [, sx, , sw] = put[0], at = sx / h; assert.equal(sw, h); if (seen.at(-1) !== at) seen.push(at);
    }
    assert.deepEqual(seen, Array.from({ length: n }, (_, i) => i), `${kind}/${s}`);
  }
});

test("a rooted one is never asked for a walk; the statue and the shield are the picture's own; everything it has is fetched at once", () => {
  for (const kind of ["crystal_lurker", "crossbow_scarecrow", "banner", "collector_jar"]) {
    const { put, asked } = drawOne({ kind, moving: true }, true);
    assert.equal(put[0][0].file, `adventure/foes/${kind}/idle.png`); assert.ok(!asked.some((f) => /\/move/.test(f)), kind);
  }
  assert.deepEqual(drawOne({ kind: "gargoyle", mark: "statue" }, true).filters, []);
  assert.equal(drawOne({ kind: "gargoyle", mark: "statue" }, false).filters.length, 1, "the stand-in keeps its grey");
});

test("switched off: the same requests as ever, none of the new files answered, the stand-in drawn", () => {
  for (const kind of Object.keys(FOE_ART)) {
    const { asked, put } = drawOne({ kind }, false);
    assert.equal(put.length, 0, kind);
    assert.deepEqual([...new Set(asked.filter((f) => f.startsWith("adventure/foes/")))], [`adventure/foes/${kind}/idle.png`], "asked of the gate, which answers as for a missing file");
    for (const f of asked) if (f.startsWith("adventure/foes/")) assert.equal(artWaits(f), true);
  }
});
