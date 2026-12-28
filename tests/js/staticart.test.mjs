// Static in his drawn pictures (prototypes adv_boss_ideas and adv_boss_art; web/js/game/advboss-static-draw.js): his strips,
// which picture when, how he comes together and apart, his attacks' signs, and what stays lying. (Its own file: a switch is read once, at the start.)
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { pngPixels } from "./pngpixels.mjs";

globalThis.localStorage = { getItem: (k) => (k === "tamkeenPrototype" ? "1" : null), setItem() {}, removeItem() {} };
let calm = false; globalThis.matchMedia = () => ({ get matches() { return calm; } });
const puts = [], dots = [], pen = () => new Proxy({ canvas: { width: 400, height: 400 }, globalAlpha: 1, fillStyle: "", drawImage: (img, ...a) => puts.push([img && img.file, ...a]), fillRect(...a) { dots.push([this.fillStyle, ...a]); } }, { get: (o, k) => (k in o ? o[k] : k === "getImageData" ? () => ({ data: new Uint8ClampedArray(4) }) : k === "createImageData" ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === "measureText" ? () => ({ width: 10 }) : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
globalThis.document = { createElement: () => ({ width: 1, height: 1, getContext: pen }) };
const B = await import("../../web/js/game/bossart.js"), M = await import("../../web/js/game/advboss-static-draw.js"), J = await import("../../web/js/game/advboss-static.js");
const { bossDress } = await import("../../web/js/game/advboss-dress.js"), { HIT_R, inside, HIT_UP } = await import("../../web/js/game/crowdbattle.js"), { restSleeper } = await import("../../web/js/game/advboss-moves.js");
const DIR = "boss/static_junk/", read = (f) => pngPixels(fs.readFileSync(new URL(`../../web/game-art/${DIR}${f}.png`, import.meta.url)));
const move = (id) => J.JUNK_MOVES.find((m) => m.id === id), IDS = ["door", "barrel", "shield", "horn"], ON = IDS.map((id) => ({ id, k: 1, at: 0 }));
const zone = (id, o = {}) => { const m = move(id), z = m.zone; return { id: 7, foe: 1, move: id, kind: z.kind === "circles" ? "circle" : z.kind, x: 300, y: 300, dx: 0.8, dy: -0.6, w: z.w, len: z.len, r: z.r, half: z.deg && (z.deg * Math.PI) / 360, warn: m.warn ?? 1.4, t: 0, landed: false, ...o }; };

test("his strips are cut as the code reads them, and every hook is on the frame", () => {
  for (const [n, h] of Object.entries(M.HOOKS)) { const { w, h: tall } = read(n); assert.deepEqual([w, tall], [128 * h.length, 128], n); for (const k of h) assert.equal(k.length, 11); }
  for (const [n, H] of Object.entries(M.HUNG)) { const { w, h } = read(n); assert.deepEqual([w, h], [H.w * H.n, H.h * (n === "horn" ? 3 : 2)], n); }
  for (const [n, w, h] of [["ground", 232, 32], ["roll", 368, 46], ["bits", 160, 160], ["piles", 384, 48], ["fall", 2496, 128], ["spark", 1472, 64], ["eyes", 348, 58], ["fly", 512, 96], ["noise", 64, 64]]) { const p = read(n); assert.deepEqual([p.w, p.h], [w, h], n); }
});
test("a picture for every moment, in step with the warning", () => {
  const ok = (p) => assert.ok(p.i >= 0 && p.i < M.HOOKS[p.strip].length, `${p.strip} ${p.i}`);
  for (let k = 0; k < 1; k += 0.02) { ok(M.junkPose({ u: k }, 0)); ok(M.junkPose({ since: k * 2 }, k * 9999)); ok(M.junkPose({ struck: k }, 0)); ok(M.junkPose({ moving: true, off: 3 }, k * 9999)); for (const id of ["spark_spits", "spark_pop"]) for (const i of [M.sparkPose({ u: k, move: id }, 0), M.sparkPose({ since: k, move: id }, 0), M.sparkPose({ out: k, left: 0 }, k * 5000), M.sparkPose({ leaveT: k }, 0)]) assert.ok(i >= 0 && i < 23); }
  assert.equal(M.junkPose({ u: 0.99 }, 0).strip, "warn"); assert.equal(M.junkPose({ since: 0 }, 0).strip, "push"); assert.equal(M.sparkPose({ leaveT: 1 }, 0), 22);
  const seen = []; for (let k = 0; k < 1.7; k += 0.01) seen.push(k < 1.25 ? M.sparkPose({ u: k / 1.25, move: "spark_pop" }, k * 1000) : M.sparkPose({ since: k - 1.25, move: "spark_pop" }, k * 1000)); assert.ok(seen.filter((i, k) => k && i !== seen[k - 1]).length <= 4, "it starts up once: no flicker");
});
function screen(have = () => true) {
  const W = { idle: 1024, spark: 1472 }, asked = new Set(), want = (f) => { asked.add(f); const n = f.split("/").pop().slice(0, -4); return have(f) ? { file: f, width: W[n] || 512, height: 128 } : null; };
  return { asked, D: bossDress({ ctx: pen(), strip: () => null, want }) };
}
const foe = (o = {}, s = {}) => ({ id: 1, boss: "static", x: 200, y: 200, face: -1, hp: 640, max: 640, act: null, show: { junk: "whole", t: 0, came: 0, now: 5, on: ON, lying: [], off: 0, hid: null, ...s }, ...o });
const view = (f, zones = []) => ({ me: { x: 0, y: 0 }, zones, adv: { area: "fort", foes: [f], shine: [] } });
const see = (D, f, now = 0, zones = []) => { const v = view(f, zones); D.marks(v, now); const fr = f.leaving ? D.falls(f, now) : D.frame(f, now); puts.length = 0; const tall = D.picture(f, now, fr, f.x, f.y); return { fr, tall, files: puts.map((p) => p[0]).filter(Boolean).map((n) => n.slice(DIR.length, -4)) }; };

test("all his pictures are asked for as the fort opens; in no other area", () => {
  const seen = (area) => { const { asked, D } = screen(); D.ground({ adv: { area, foes: [] } }, 0); return [...asked].filter((f) => f.startsWith(DIR)).length; };
  assert.equal(seen("fort"), B.bossArtFiles("static").length); assert.equal(seen("mines"), 0);
});
test("he comes together out of a heap before he may attack, and not a second time where a place has built him", () => {
  const { D } = screen(); assert.ok(M.COME_S < 1.3); assert.deepEqual([see(D, foe({}, { came: undefined, on: [] })).fr.kind, see(D, foe({}, { came: undefined, on: [] })).fr.i], ["falls", 0]);
  const at = (t) => see(D, foe({}, { came: 5 - t })); assert.equal(at(0.1).fr.kind, "comes"); assert.ok(at(0.1).files.includes("fall") && at(0.1).files.includes("ground")); assert.ok(at(1).files.includes("idle")); assert.equal(at(M.COME_S + 0.01).fr.kind, "whole");
  const P = screen().D, slides = { came: undefined, on: [], lying: [{ id: "door", x: 150, y: 200, at: -9, from: { x: 100, y: 200 } }] };
  assert.ok(see(P, foe({}, slides)).fr.i > 0, "he rises as the first piece comes"); assert.equal(see(P, foe({}, { came: undefined })).fr.kind, "whole"); assert.equal(see(P, foe({}, { came: 4.9 })).fr.kind, "whole");
});
test("what is off him is not drawn on him, and lies there; a cracked piece wears its cracks", () => {
  const { D } = screen(), f = foe({}, { on: [{ id: "door", k: 0.3, at: 0 }, { id: "horn", k: 1, at: 0 }], off: 2, lying: [{ id: "barrel", x: 250, y: 200, at: 0, from: { x: 222, y: 170 } }] });
  const { files } = see(D, f); assert.ok(files.includes("door") && files.includes("horn") && !files.includes("barrel") && !files.includes("shield"));
  assert.equal(puts.find(([n]) => n === `${DIR}door.png`)[2], M.HUNG.door.h, "its worn row"); puts.length = 0; D.ground(view(f), 0); assert.ok(puts.some(([n]) => n === `${DIR}ground.png`));
});
test("a lost piece he stands behind is drawn over him, one he stands before is not", () => {
  const { D } = screen(), n = (y) => { const t = []; D.things(view(foe({}, { on: ON.slice(1), lying: [{ id: "door", x: 190, y, at: 0, from: { x: 170, y: 170 } }] })), (Y, l, q) => t.push([Y, q]), () => true); return t; };
  assert.equal(n(180).length, 0); const [[y, q]] = n(215); assert.ok(y > 200, "sorted after him"); puts.length = 0; assert.ok(D.thing(q, 0)); assert.ok(puts.some(([p]) => p === `${DIR}ground.png`));
});
test("the last piece off: he falls in, and the heap stays where it fell while the spark runs", () => {
  const { D } = screen(), falls = (t) => see(D, foe({}, { junk: "falls", on: [], off: 4, t })).fr.i; assert.equal(falls(0), 11); assert.equal(falls(1), 0);
  const f = foe({ x: 260 }, { junk: "spark", on: [], off: 4, heap: { x: 200, y: 200 }, lying: [{ id: "door", x: 150, y: 200, at: 0, from: { x: 170, y: 170 } }], bits: [{ id: "horn", x: 220, y: 160, at: 1 }] }), t = [];
  assert.ok(see(D, f).files.includes("spark")); puts.length = 0; D.ground(view(f), 0); D.things(view(foe({}, { on: [], lying: [{ id: "door", x: 150, y: 200, at: 4.9, from: { x: 170, y: 170 } }] })), (y, l, q) => t.push(q), () => true); assert.equal(t.length, 1, "one still in the air is sorted in with the creatures"); assert.deepEqual(["ground", "fall", "piles"].filter((n) => !puts.some(([p]) => p === `${DIR}${n}.png`)), []);
  assert.ok(!see(D, foe({}, { ...f.show, hid: "door", lying: [{ ...f.show.lying[0], hid: true }] })).files.includes("spark"), "hidden: only the thing it is in, shaking");
});
test("beaten, all of it stays lying as it fell, each thing with a picture", () => {
  const f = foe({ x: 260, leaving: true, leaveT: 1 }, { junk: "spark", on: [], off: 4, heap: { x: 200, y: 200 }, lying: [{ id: "door", x: 150, y: 200, at: 0, from: { x: 170, y: 170 } }], bits: [{ id: "horn", x: 220, y: 160, at: 1 }] });
  const { D } = screen(); assert.equal(see(D, f).fr.kind, "goes");
  const a = { things: [], seq: 0, inst: { time: 9 } }; restSleeper(a, f); assert.deepEqual(a.things.map((t) => t.rig).sort(), ["static", "static_bits", "static_piece", "static_spark"]); for (const t of a.things) { const A = B.RESTS[t.rig], p = read(A.file.slice(DIR.length, -4)); assert.ok(t.secret && t.kind === "boss_rest"); assert.equal(p.h, A.h); assert.ok(((A.i ?? t.i) + 1) * A.w <= p.w && (A.i ?? t.i) >= 0); }
  f.x += 60; puts.length = 0; see(D, f); assert.ok(f.show.fell && f.show.fell.x === 260, "it goes out where it fell");
  const b = { things: [], seq: 0, inst: { time: 9 } }; restSleeper(b, foe()); assert.equal(b.things.length, 5, "struck down whole: his four pieces and the heap");
});
test("what is drawn into a warning lies inside what hurts, whichever way it points", () => {
  const { D } = screen(), f = foe({}, { came: 0 });
  for (const m of J.JUNK_MOVES) for (const g of [0, 0.7, 1.57, 2.5, 3.9, 5]) for (const u of [0.3, 0.75, 0.99]) { const z = zone(m.id, { dx: Math.cos(g), dy: Math.sin(g) }); z.t = u * z.warn; dots.length = 0; D.marks(view(f, [z]), 0); if (u > 0.5) assert.ok(dots.length > 20, m.id); for (const [, x, y, w, h] of dots) for (const [X, Y] of [[x, y], [x + w - 1, y + h - 1]]) assert.ok(inside({ ...z, t: z.warn }, { x: X, y: Y + HIT_UP }, null), `${m.id} ${g} ${u}: ${X - 300},${Y - 300}`); }
});
test("what lands stays inside it too: the shield's push, the crackle's ring, the noise", () => {
  const { D } = screen(), f = foe();
  for (const id of ["junk_shove", "spark_pop"]) for (const g of [0, 0.7, 2.5, 5]) for (const s of [0.01, 0.1, 0.3]) { const z = zone(id, { dx: Math.cos(g), dy: Math.sin(g), landed: true }); z.t = z.warn + s; dots.length = 0; D.marks(view(f, [z]), 0); assert.ok(dots.length > 20); for (const [, x, y] of dots) assert.ok(inside(z, { x, y: y + HIT_UP }, null), `${id} ${g} ${s}`); }
  const { px } = read("noise"); let on = 0, all = 0; for (const g of [0, 1.1, 3.9]) { const z = zone("junk_horn", { dx: Math.cos(g), dy: Math.sin(g) }); for (let y = -130; y <= 130; y++) for (let x = -130; x <= 130; x++) { const i = M.noiseDot(z, x, y), hurts = inside({ ...z, t: z.warn }, { x: 300 + x, y: 300 + y + HIT_UP }, null); if (i >= 0) { all++; assert.ok(hurts, `${x},${y}`); if (px[i * 4 + 3]) on++; } } } assert.ok(on / all > 0.6, `it fills the cone: ${on / all}`);
});
test("the door and the barrel leave him for their attack, on their ropes, and come back", () => {
  for (const [id, n, from, to] of [["junk_door", "door", M.THROW.door, M.THROW.home], ["junk_barrel", "barrel", M.ROLL.from, M.ROLL.home]]) {
    const { D } = screen(), z = zone(id, { x: 240, y: 230, dx: 0.6, dy: 0.8 }), has = (s, now) => { const act = s < 0 ? { move: id, t: z.warn + s, warnEnd: z.warn } : null; return see(D, foe({ act }), now, [{ ...z, t: z.warn + s, landed: s >= 0 }]).files.includes(n); };
    assert.ok(has(-1, 0)); assert.ok(!has(from / 2, 900)); assert.ok(!has(0.1, 1100)); assert.ok(has(to + 0.2, 1100 + (to + 0.2) * 1000), `${n} hangs on him again`);
  }
});
test("no blow makes him flicker: one step lighter once a second at most", () => {
  const { D } = screen(); let lit = 0, was = false; see(D, foe()); for (let k = 0; k < 40; k++) { const p = see(D, foe({}, { struck: { side: "door", bare: false, at: k } }), 2000 + k * 50).fr.p; if (p.lit && !was) lit++; was = p.lit; } assert.ok(lit <= 2, `${lit} in two seconds`);
});
test("with less movement: he stands still and nothing swings, flies or trembles", () => {
  calm = true; const { D } = screen(), a = see(D, foe({}, { came: 4.9 }), 0).fr, b = see(D, foe({ x: 240, moving: true }), 700).fr; calm = false;
  assert.deepEqual([a.kind, a.p.i, b.p.i, b.p.m.lean], ["whole", 0, 0, 0]); assert.deepEqual(Object.values(b.p.m.ang), [0, 0, 0, 0]);
});
test("till his pictures are in he is drawn as before", () => { const { D } = screen((f) => !f.includes("static_junk")); const fr = D.frame(foe(), 0); assert.ok(!fr || !fr.own); assert.ok(HIT_R > 0); });
