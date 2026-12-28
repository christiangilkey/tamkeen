// Blank Page drawn as the papyrus serpent (prototype adv_boss_art; web/js/game/advboss-page-draw.js): its strips, which
// picture when, the words straight on the papyrus, the sheet as wide as the rule's, and his coming and going.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { pngPixels } from "./pngpixels.mjs";

globalThis.localStorage = { getItem: (k) => (k === "tamkeenPrototype" ? "1" : null), setItem() {}, removeItem() {} };
let calm = false; globalThis.matchMedia = () => ({ get matches() { return calm; } });
const log = [], pen = () => new Proxy({ canvas: { width: 400, height: 400 }, globalAlpha: 1, fillStyle: "", font: "", drawImage: (img, ...a) => log.push(["img", img && img.file, ...a]), fillText: (w, ...a) => log.push(["word", w, ...a]), fillRect(...a) { log.push(["box", this.fillStyle, ...a]); } }, { get: (o, k) => (k in o ? o[k] : k === "getImageData" ? () => { throw new Error("no reading here"); } : k === "measureText" ? (s) => ({ width: s.length * 6 }) : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
const quiet = () => { const p = pen(); p.drawImage = p.fillText = p.fillRect = () => {}; return p; };
globalThis.document = { createElement: () => ({ width: 1, height: 1, getContext: quiet }) };
const B = await import("../../web/js/game/bossart.js"), S = await import("../../web/js/game/advboss-page-draw.js"), { PAGE, PAGE_MOVES } = await import("../../web/js/game/advboss-page.js"), { bossDress } = await import("../../web/js/game/advboss-dress.js"), { restSleeper } = await import("../../web/js/game/advboss-moves.js");
const DIR = "boss/papyrus_serpent/", read = (f) => pngPixels(fs.readFileSync(new URL(`../../web/game-art/${DIR}${f}.png`, import.meta.url)));
const sizes = {}; for (const f of B.BOSS_ART.page.files) { const { w, h } = read(f); sizes[f] = { width: w, height: h }; }
function screen(have = () => true) { const asked = new Set(), want = (f) => { asked.add(f); const n = f.slice(DIR.length, -4); return f.startsWith(DIR) && have(f) ? { file: f, ...sizes[n] } : null; }; return { asked, D: bossDress({ ctx: pen(), strip: () => null, want }) }; }
const word = (w, o = {}) => ({ w, ...o }), foe = (show = {}, o = {}) => ({ id: 1, boss: "blank_page", x: 200, y: 200, face: 1, hp: 480, max: 480, act: null, ...o, show: show && { page: "stands", t: 0, now: 9, words: [], gaps: [], floor: [], fold: null, fresh: null, clean: null, ...show } });
const see = (D, f, now = 5000, zones = [], me = { x: 60, y: 200 }) => { const v = { me, zones, adv: { area: "mines", foes: [f], things: [] } }; log.length = 0; D.ground(v, now); const fr = f.leaving ? D.falls(f, now) : D.frame(f, now); if (fr) D.picture(f, now, fr, f.x, f.y); D.fx(v, now); return fr; };
const strips = () => log.filter(([k, f, , , w]) => k === "img" && f && w > 16).map(([, f, sx, , w]) => [f.slice(DIR.length, -4), sx / w]);
const act = (move, u) => ({ act: { move, t: u * 0.8, warnEnd: 0.8 } });

test("its strips are cut as the code reads them, his place inside every cell", () => {
  for (const [n, c] of Object.entries(S.STRIPS)) assert.deepEqual([sizes[n].width, sizes[n].height], [c.w * c.n, c.h], n);
  assert.deepEqual([sizes.gap, sizes.scraps, sizes.stand].map((s) => [s.width, s.height]), [[480, 80], [64, 16], [144, 144]]); for (const n of ["wear_frayed", "wear_torn", "wear_torn_cut"]) { assert.equal(sizes[n].width, 144); assert.equal(sizes[`flat_${n}`].width, 212); }
  for (const [n, list] of Object.entries(S.SHIFT)) assert.equal(list.length, S.STRIPS[n].n, n);
});
test("a picture for every moment, in step with the warning; to his right he rears up, never mirrored", () => {
  for (const move of ["page_fold", "margin_lines", "page_rub", "erase", "blank_out"]) for (const left of [true, false]) {
    const seen = []; for (let u = 0; u < 1; u += 0.02) seen.push(S.serpentPose({ u, move, left }, 0)); for (let t = 0; t < 2; t += 0.02) seen.push(S.serpentPose({ move, since: t, left }, t * 1000));
    for (const p of seen) assert.ok(p.i >= 0 && p.i < S.STRIPS[p.strip].n, `${p.strip} ${p.i}`);
    const used = new Set(seen.map((p) => p.strip)); assert.equal(used.has("attack"), move === "page_fold" && left); assert.equal(used.has("slap"), move === "margin_lines" && left); assert.equal(seen.at(-1).strip, "idle");
  }
  assert.deepEqual([S.serpentPose({ u: 0.99, move: "page_fold" }, 0).i, S.serpentPose({ move: "page_fold", since: 0 }, 0).i], [4, 5], "drawn back till it lands, then the bite");
  assert.deepEqual([S.serpentPose({ u: 0.99, move: "margin_lines" }, 0).i, S.serpentPose({ move: "margin_lines", since: 0 }, 0).i], [2, 3]);
  assert.equal(S.serpentPose({ hit: 0.05 }, 0).strip, "hit"); assert.equal(S.serpentPose({ hit: 0.05, u: 0.5, move: "erase" }, 0).strip, "cast", "a warning is never lost to a blow");
  const { D } = screen(), f = foe({}, act("page_fold", 0.5)), cone = (dx) => [{ foe: 1, move: "page_fold", kind: "cone", x: 200, y: 196, dx, dy: 0, r: 160, half: 0.5 }];
  assert.equal(see(D, f, 5000, cone(-1)).strip, "attack"); assert.equal(see(screen().D, f, 5000, cone(1)).strip, "cast");
});
test("the sheet lies where the rule has it, and the half it lifts is the half that hurts", () => {
  const { px, w, h } = read("flat"); let x1 = 0, y0 = 1e9, y1 = 0; const [cx, cy] = S.STRIPS.flat.at;
  for (let y = 0; y < h; y++) for (let x = 104; x < 186; x++) if (px[(y * w + x) * 4 + 3]) { x1 = Math.max(x1, x); if (x < 175) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
  assert.ok(Math.abs(y0 - (cy - PAGE.h / 2)) <= 2 && Math.abs(y1 - (cy + PAGE.h / 2)) <= 3 && Math.abs(x1 + 3 - (cx + PAGE.w / 2)) <= 3, `${y0} ${y1} ${x1}`);
  assert.deepEqual([[1, 0], [0, 1], [0, -1], [-1, 0]].map(([dx, dy]) => S.liftPose({ dx, dy }, 0.5).strip), ["flap_side", "flap_foot", "flap_foot", "fall"]);
  for (const d of [{ dx: 1, dy: 0 }, { dx: 0, dy: 1 }, { dx: -1, dy: 0 }]) { let last = 0; for (let u = 0; u < 1; u += 0.02) { const p = S.liftPose(d, u); assert.ok(p.n >= last && p.n <= 6 && p.i < S.STRIPS[p.strip].n); last = p.n; } assert.equal(last, 6); assert.equal(S.liftPose(d, null, 0).n, 7); assert.equal(S.liftPose(d, null, 0.3).n, 8); }
  assert.equal(PAGE_MOVES.find((m) => m.id === "page_half").warn, PAGE.foldWarn);
});
test("words: ink straight on the papyrus, no field behind them; what is rubbed out is not drawn, nor what is rolled up", () => {
  const words = Array.from({ length: 16 }, (_, i) => word(`w${i}`)), written = () => log.filter(([k]) => k === "word").map(([, w]) => w);
  const { D } = screen(); see(D, foe({ words: words.slice(0, 8) })); assert.deepEqual(written().sort(), words.slice(0, 8).map((q) => q.w)); assert.ok(!log.some(([k]) => k === "box"), "no box under a word");
  see(D, foe({ page: "lies", words })); assert.equal(written().length, 16); assert.ok(!log.some(([k]) => k === "box"));
  const [cx, cy] = S.STRIPS.flat.at;
  for (const clean of [{ dx: 1, dy: 0, left: 4 }, { dx: -1, dy: 0, left: 4 }, { dx: 0, dy: 1, left: 4 }, { dx: 0, dy: -1, left: 4 }]) { const at = S.sheetPlaces(16, { clean }); assert.equal(at.length, 8); for (const [, x, y, w, h] of at) assert.ok((clean.dx ? (x + w / 2 - cx) * clean.dx : (y + h / 2 - cy) * clean.dy) < 0); }
  for (const d of [{ dx: 1, dy: 0 }, { dx: 0, dy: 1 }, { dx: 0, dy: -1 }, { dx: -1, dy: 0 }]) assert.ok(S.sheetPlaces(16, { lift: S.liftPose(d, 0.7) }).length <= 8);
  for (const [, x, y, w, h] of S.sheetPlaces(16)) assert.ok(x >= S.SHEET.x && y >= S.SHEET.y && x + w <= S.SHEET.x + S.SHEET.w && y + h <= S.SHEET.y + S.SHEET.h + 0.01);
  see(D, foe({ page: "lies", words: [word("same"), word("same", { echo: true })] })); assert.deepEqual(written(), ["same"], "an echo beside its word is written once, across both");
  see(D, foe({ page: "lies", words, fresh: { w: "new", at: 8.9, x: 200, y: 200 } })); assert.ok(!log.some(([k]) => k === "box"), "no slip of paper under the new word");
});
test("the words' places are papyrus in every picture they are shown in", () => {
  const paper = new Set(["212,172,106", "171,148,122", "150,108,108"]);
  for (const [n, list] of Object.entries(S.SHIFT)) { const { px, w } = read(n), C = S.STRIPS[n]; list.forEach((at, i) => at.forEach((to, q) => { if (!to) return; const [bx, by, bw, bh] = S.BANDS[q], x0 = bx + to[0], y0 = by + to[1]; let off = 0; for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const k = ((y0 + y) * w + i * C.w + x0 + x) * 4; if (!paper.has(`${px[k]},${px[k + 1]},${px[k + 2]}`)) off++; } assert.ok(off < 60, `${n} ${i} band ${q}: ${off} dots are not papyrus`); })); }
});
test("he comes as a scroll that unrolls, goes back onto his rod, and the closed scroll stays", () => {
  const { D } = screen(), at = (now, o = {}) => see(D, foe({ came: 9, now: 9 + (now - 1000) / 1000 }, o), now); assert.deepEqual([at(1000).strip, at(1000).i], ["entrance", 0]); assert.equal(at(1000 + S.WAKE_S * 990).i, 14); assert.equal(at(1000 + S.WAKE_S * 1010).strip, "idle");
  const own = screen().D, still = (rise) => see(own, foe({ page: "falls", t: 1, now: 0 }, { rise }), 1000 + (rise || 0) * 1000); assert.deepEqual([still(undefined).i, still(0.001).i], [0, 0]); assert.ok(still(0.9).i > 5); assert.equal(still(0.9).strip, "entrance", "in his own place he waits as a closed scroll");
  const early = screen().D; see(early, foe({ came: 9, now: 9 }), 1000); assert.equal(see(early, foe({ came: 9, now: 9.5 }, act("page_rub", 0.1)), 1500).strip, "cast", "an attack is never hidden by his coming");
  for (const lay of [false, true]) { let last = null; const { D: E } = screen(); see(E, foe({ page: lay ? "lies" : "stands" })); for (let t = 0; t <= 1; t += 0.02) { last = see(E, foe({ page: lay ? "lies" : "stands" }, { leaving: true, leaveT: t }), 6000 + t * 1200); if (t === 0) assert.equal(last.strip, lay ? "flat" : "beaten"); } assert.deepEqual([last.strip, last.i], ["beaten", 14]); }
  const a = { things: [], seq: 0, inst: { time: 9 } }, f = foe({ page: "lies" }); restSleeper(a, f); assert.deepEqual([a.things[0].rig, a.things[0].face, f.show.fell], ["page", -1, { x: 200, y: 200 }]); assert.equal(B.RESTS.page.i, 14);
});
test("the ring of the one aimed at goes round his head while he lies, never over the words; his warnings are the ground's", async () => {
  const { D } = screen(); assert.equal(D.aim(foe()), null); const [x, , r] = D.aim(foe({ page: "lies" }), 0, 0); assert.ok(x + r < S.SHEET.x - S.STRIPS.flat.at[0]); assert.equal(D.aim(foe(null)), null);
  const { takesMove } = await import("../../web/js/game/groundwarn.js"); for (const id of ["page_fold", "margin_lines", "page_rub", "page_half", "erase"]) assert.ok(takesMove(id), id); assert.ok(!takesMove("blank_out"));
});
test("going down: the heap, then the sheet over the floor, in the rule's own time", () => {
  let last = -1; for (let k = 0; k <= 1; k += 0.01) { const i = S.layPose(k); assert.ok(i >= last && i <= 9); last = i; } assert.equal(S.layPose(0), 0); assert.equal(S.layPose(0.999), 9);
  const tall = (t) => { const { D: E } = screen(), f = foe({ page: "falls", t, now: 9 }), fr = E.frame(f, 0); return E.picture(f, 0, fr, 200, 200); }; let was = 999; for (let t = 0; t < 1; t += 0.05) { const h = tall(t); assert.ok(h <= was && h > 0, "the arrow over him comes down with him"); was = h; }
  const { D } = screen(); see(D, foe({ page: "falls", t: 0.3, now: 9 }, { hp: 240 })); assert.ok(strips().some(([n]) => n === "fall")); see(D, foe({ page: "lies" }, { hp: 240 })); assert.ok(strips().some(([n]) => n === "flat"));
});
test("a gap opens, stays and closes as long as the rule keeps it; whole, frayed, torn as his health goes", () => {
  assert.deepEqual([0, 0.1, 0.2, 0.3, 11].map((t) => S.gapPose(t, 12 - t)), [0, 1, 2, 3, 4]); assert.equal(S.gapPose(11.7, 0.3), 5); assert.deepEqual([1, 0.7, 0.6, 0.34, 0.3, 0].map(S.wornAt), [0, 0, 1, 1, 2, 2]);
});
test("less movement: he stands still, and nothing rocks, blinks or flies", () => {
  calm = true; const { D } = screen(), a = see(D, foe(), 100), b = see(D, foe(), 1000); assert.deepEqual([a.i, b.i], [0, 0]); see(D, foe({ page: "lies", fold: { dx: 1, dy: 0, t: 0.1 } }), 7300); assert.ok(!log.some(([, f]) => f === `${DIR}scraps.png`)); assert.deepEqual(strips().filter(([n]) => n === "flat"), [["flat", 0]]); assert.equal(S.gapPose(0, 12, true), 3); calm = false;
});
test("today's fight has him too, with no words and his health on a bar; till his pictures are in all is as before", () => {
  const { D } = screen(), f = foe(null); assert.ok(see(D, f).own); assert.equal(D.bar(f), true); assert.equal(D.bar(foe()), false);
  const off = screen(() => false).D; assert.equal(see(off, f), null); assert.equal(off.noShadow(f), false); assert.equal(off.noShadow(foe({ page: "lies" })), true); assert.equal(off.stays(foe({ page: "lies" })), true);
});
test("his pictures are asked for as the mines open; in no other area", () => {
  const seen = (area) => { const { asked, D } = screen(); D.ground({ adv: { area, foes: [] } }, 0); return [...asked].filter((f) => f.startsWith(DIR)).length; }; assert.equal(seen("mines"), B.BOSS_ART.page.files.length); assert.equal(seen("shore"), 0);
});
