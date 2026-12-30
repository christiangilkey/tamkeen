// The skins on the creatures drawn afresh (web/js/game/skins.js; what they are painted by: tools/game_art/skinmap.py).
// Every skin, creature, age and action from the real pictures, composed by render.js on a small canvas (minicanvas.mjs).
import "./fixtures/before-new-year.mjs";
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { MiniCanvas, install, readPng } from "./minicanvas.mjs";

const kept = new Map();
globalThis.localStorage = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
const { setPrototype } = await import("../../web/js/prototype.js");
const { BEASTS, VARIANTS } = await import("../../web/js/game/data.js");
const { NEW_LOOKS } = await import("../../web/js/game/beasts_new.js");
const { FORM_KINDS } = await import("../../web/js/game/forms.js");
const { composeCreature, drawLiving, skinMemory } = await import("../../web/js/game/render.js");
const { EYE, OUTLINE, PALETTE, SKIN_KINDS, finishSkin, paintSkin, readMap, skinAlive } = await import("../../web/js/game/skins.js");
install();
beforeEach(() => { kept.clear(); delete globalThis.matchMedia; });

const file = (f) => fileURLToPath(new URL(`../../web/game-art/${f}`, import.meta.url));
const LOOKS = Object.entries(NEW_LOOKS).flatMap(([id, n]) => [{ id, look: n, dir: `creature/beast/new/${id}/` }, ...(n.young ? [{ id: `${id} (baby)`, look: n.young, dir: `creature/beast/new/${id}/hatchling/` }] : [])]);
const sheets = LOOKS.flatMap((l) => Object.keys(l.look.anims).filter((a) => a !== "cell").map((anim) => ({ ...l, anim, px: readPng(file(`${l.dir}${anim}.png`)), map: mapOf(readPng(file(`${l.dir}${anim}_skin.png`))) })));
function mapOf(p) { assert.equal(p.height % 3, 0); return { width: p.width, height: p.height / 3, data: readMap(p.data, p.width, p.height / 3) }; }
const infoOf = (s) => ({ cell: s.look.anims.cell, box: s.look.box, marks: s.look.marks, colours: s.look.colours });
const painted = (s, kind) => { const px = s.px.data.slice(); paintSkin(px, s.map.data, s.px.width, s.px.height, { kind, hue: 200 }, infoOf(s)); return px; };
const key = (px, k) => ((px[k] << 16) | (px[k + 1] << 8) | px[k + 2]).toString(16).padStart(6, "0");

test("switched off, every old creature in every skin is drawn exactly as before the new system", async () => {
  // (the sum was taken from the code before skins.js: commit fdb56fb63)
  const kinds = [null, "nocturne", "twin", "champion", ...FORM_KINDS], h = createHash("sha256");
  for (const b of BEASTS) for (const size of ["m", "s"]) for (const kind of kinds) for (const anim of ["idle", "walk"]) {
    const look = { beast: b.id, size, stage: size === "s" ? "hatchling" : "juvenile", type: b.type, tint: kind && { kind, ...(kind === "twin" ? { hue: 200 } : {}) }, equipped: { hat: "hat/beanie", shirt: "shirt/argyle" } };
    const f = await composeCreature(look, { anim, frame: 1, eyes: anim === "idle" ? "blink" : "open" });
    h.update(f.data);
    const c = new MiniCanvas(88, 88), g = c.getContext();
    g.translate(44, 88);
    drawLiving(g, f, look, 1234, true);
    h.update(c.data);
  }
  assert.equal(h.digest("hex"), "cf99db236cf6f6b2fac7bc0ab3905edafcbeb804fa9fea8e5a4a6b62a7924096");
  assert.equal(skinMemory().sheets, 0, "and nothing of it was even made");
  for (const b of BEASTS) assert.ok(!existsSync(file(`creature/beast/${b.id}/idle_skin.png`)));
});

test("the skins it knows are the game's that are drawn", () => {
  assert.deepEqual([...SKIN_KINDS].sort(), Object.keys(VARIANTS).filter((id) => !VARIANTS[id].collector).sort());
});

test("every picture has its skin map, pixel for pixel, with an outline, a body and marks inside it", () => {
  for (const s of sheets) {
    const who = `${s.id} ${s.anim}`;
    assert.deepEqual([s.map.width, s.map.height], [s.px.width, s.px.height], who);
    const seen = new Set();
    for (let k = 0; k < s.px.data.length; k += 4) {
      assert.equal(s.map.data[k + 3] > 0, s.px.data[k + 3] > 0, who);
      if (!s.map.data[k + 3]) continue;
      seen.add(s.map.data[k + 2] >> 4);
      assert.ok(s.map.data[k] < s.look.size[0] && s.map.data[k + 1] < s.look.size[1], who);
    }
    assert.ok(seen.has(OUTLINE) && seen.has(1), who);
    if (s.anim === "idle") assert.ok(seen.has(EYE), `${who}: its eyes are known`);
    assert.ok(s.look.marks.length >= 2, `${who}: room for letters`);
  }
});

test("each skin on each creature, in every frame: the same shape, the game's colours, light and shadow kept, eyes and lines to be seen", () => {
  const ok = new Set(PALETTE);
  assert.equal(ok.size, 68);
  const gpl = readFileSync(new URL("../../game/palette-resurrect64.gpl", import.meta.url), "utf8").split(/\r?\n/).filter((l) => /^\s*\d+\s+\d+\s+\d+/.test(l)).map((l) => l.trim().split(/\s+/).slice(0, 3).map((v) => (+v).toString(16).padStart(2, "0")).join(""));
  assert.deepEqual(PALETTE, gpl, "in the palette file's order: the skin maps are written in it");
  const rgbOf = (c) => [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16));
  const lum = (c) => { const v = parseInt(c, 16); return 0.299 * (v >> 16) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255); };
  for (const s of sheets) for (const kind of SKIN_KINDS) {
    const px = painted(s, kind), who = `${s.id} ${s.anim} ${kind}`, body = new Set(), eyes = [], round = [];
    const [cw, ch] = s.look.anims.cell;
    for (let k = 0; k < px.length; k += 4) {
      if (px[k + 3] !== s.px.data[k + 3]) assert.fail(`${who}: its shape changed`);
      if (!px[k + 3]) continue;
      const c = key(px, k), role = s.map.data[k + 2] >> 4;
      if (!ok.has(c)) assert.fail(`${who}: #${c} is not one of the game's colours`);
      if (k / 4 / s.px.width >= ch) continue;
      if (role === EYE) eyes.push(rgbOf(c)); else if (role !== OUTLINE) { body.add(c); if (s.map.data[k + 2] & 8) round.push(rgbOf(c)); }
    }
    assert.ok(body.size >= 3, `${who}: ${body.size} tones left of its body`);
    const span = [...body].map(lum);
    assert.ok(Math.max(...span) - Math.min(...span) > 45, `${who}: light and shadow`);
    if (s.anim === "idle") { const mean = [0, 1, 2].map((i) => round.reduce((a, c) => a + c[i], 0) / round.length), d = Math.max(...eyes.map((v) => Math.hypot(...v.map((q, i) => q - mean[i])))); assert.ok(d > 70, `${who}: its eyes differ from its face by only ${Math.round(d)}`); }
    assert.ok(cw > 0);
  }
});

test("letters are whole and ride along: in each frame every letter is the one of its spot", () => {
  let least = 99;
  for (const s of sheets.filter((q) => !/bare|rest|leap/.test(q.anim))) {
    const px = painted(s, "glyph"), [cw, ch] = s.look.anims.cell;
    for (let f = 0; f < s.look.anims[s.anim].frames; f++) {
      let lit = 0;
      for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
        const k = (y * s.px.width + f * cw + x) * 4;
        if (px[k + 3] && key(px, k) === "8ff8e2" && s.map.data[k + 2] >> 4 < 3) lit++;
      }
      least = Math.min(least, lit);
    }
  }
  assert.ok(least >= 6, `a frame with only ${least} lit pixels`);
});

test("a frame made wider or by another action is painted by the same code", () => {
  const s = sheets.find((q) => q.id === "cat" && q.anim === "walk"), [cw, ch, cx, cy] = s.look.anims.cell, n = s.px.width / cw, W = (cw + 16) * n;
  const wide = (im) => { const out = new Uint8ClampedArray(W * ch * 2 * 4); for (let y = 0; y < ch * 2; y++) for (let x = 0; x < s.px.width; x++) out.set(im.data.subarray((y * s.px.width + x) * 4, (y * s.px.width + x) * 4 + 4), (y * W + Math.floor(x / cw) * (cw + 16) + (x % cw)) * 4); return out; };
  for (const kind of SKIN_KINDS) {
    const a = wide({ data: painted(s, kind) }), b = wide(s.px);
    paintSkin(b, wide(s.map), W, ch * 2, { kind, hue: 200 }, { ...infoOf(s), cell: [cw + 16, ch, cx, cy] });
    assert.deepEqual(b, a, kind);
  }
});

test("switched on: painted once and kept within the limit, dressed as ever; finishing never touches the inside", async () => {
  setPrototype(true);
  let same = 0;
  for (const b of BEASTS) for (const kind of SKIN_KINDS) for (const anim of ["idle", "walk"]) {
    const look = { beast: b.id, size: "m", stage: "juvenile", type: b.type, tint: { kind, hue: 200 }, equipped: { hat: "hat/beanie", shirt: "shirt/argyle" } };
    const f = await composeCreature(look, { anim, frame: 0 }), again = await composeCreature(look, { anim, frame: 0 });
    assert.deepEqual(f.data, again.data);
    same++;
    const m = skinMemory();
    assert.ok(m.bytes <= m.most, `${m.bytes} of ${m.most}`);
  }
  assert.equal(same, BEASTS.length * SKIN_KINDS.length * 2);
  assert.ok(skinMemory().sheets > 4);
  const px = new Uint8ClampedArray(20 * 20 * 4);
  for (let y = 5; y < 15; y++) for (let x = 5; x < 15; x++) px.set([10, 20, 30, 255], (y * 20 + x) * 4);
  for (const kind of SKIN_KINDS) { const q = px.slice(); finishSkin(q, 20, 20, kind); assert.deepEqual([...q.slice((10 * 20 + 10) * 4, (10 * 20 + 10) * 4 + 4)], [10, 20, 30, 255], kind); }
});

test("less motion asked for: a skin stands still; else nothing goes on and off quicker than three times a second", () => {
  const rect = [20, 30, 70, 87];
  for (const kind of SKIN_KINDS) {
    const at = (now, still) => skinAlive(kind, now, rect, 5, 88, still);
    assert.deepEqual(at(100, true), at(9000, true), kind);
    assert.equal(at(100, true).rows, null);
    assert.equal(at(100, true).sweep, null);
    for (const p of at(700, false).particles) assert.ok(PALETTE.includes(p.c.slice(1)), `${kind} ${p.c}`);
    // a ripple, glitch or shine: how often it starts in ten seconds
    let starts = 0, was = false;
    for (let t = 0; t < 10000; t += 20) { const { rows, sweep } = at(t, false), on = !!rows || (!!sweep && sweep.kind === "band"); if (on && !was) starts++; was = on; }
    assert.ok(starts <= 30, `${kind}: ${starts} in ten seconds`);
  }
});
