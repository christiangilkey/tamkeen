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
const P = await import("../../web/js/game/advboss-page.js"), { inside, HIT_R } = await import("../../web/js/game/crowdbattle.js");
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
  assert.deepEqual([sizes.gap, sizes.scraps, sizes.stand].map((s) => [s.width, s.height]), [[480, 80], [64, 16], [144, 144]]); for (const n of ["wear_frayed", "wear_torn", "wear_torn_cut"]) { assert.equal(sizes[n].width, 144); }
  for (const [n, list] of Object.entries(S.SHIFT)) assert.equal(list.length, S.STRIPS[n].n, n);
});
test("a picture for every moment, in step with the warning; to his right he has pictures of his own, never mirrored", () => {
  for (const move of ["page_fold", "margin_lines", "page_rub", "erase", "blank_out"]) for (const aimed of [true, false]) for (const right of [true, false]) {
    const seen = [], o = { move, aimed, right }; for (let u = 0; u < 1; u += 0.02) seen.push(S.serpentPose({ u, ...o }, 0)); for (let t = 0; t < 2; t += 0.02) seen.push(S.serpentPose({ since: t, ...o }, t * 1000));
    for (const p of seen) { assert.ok(p.i >= 0 && p.i < S.STRIPS[p.strip].n, `${p.strip} ${p.i}`); assert.equal(p.strip.endsWith("_r"), right); }
    const used = new Set(seen.map((p) => p.strip.replace("_r", ""))); assert.equal(used.has("attack"), move === "page_fold" && aimed); assert.equal(used.has("slap"), move === "margin_lines" && aimed); assert.ok(used.has("idle"));
  }
  assert.equal(S.serpentPose({ moving: true, right: true }, 0).strip, "glide_r"); assert.equal(S.serpentPose({ moving: true }, 0, true).strip, "idle", "less movement");
  assert.deepEqual([S.serpentPose({ u: 0.99, move: "page_fold" }, 0).i, S.serpentPose({ move: "page_fold", since: 0 }, 0).i], [4, 5], "drawn back till it lands, then the bite");
  assert.deepEqual([S.serpentPose({ u: 0.99, move: "margin_lines" }, 0).i, S.serpentPose({ move: "margin_lines", since: 0 }, 0).i], [2, 3]);
  assert.equal(S.serpentPose({ hit: 0.05 }, 0).strip, "hit"); assert.equal(S.serpentPose({ hit: 0.05, u: 0.5, move: "erase" }, 0).strip, "cast", "a warning is never lost to a blow");
  const { D } = screen(), f = foe({}, act("page_fold", 0.5)), cone = (dx) => [{ foe: 1, move: "page_fold", kind: "cone", x: 200, y: 196, dx, dy: 0, r: 160, half: 0.5 }];
  assert.equal(see(D, f, 5000, cone(-1)).strip, "attack"); assert.equal(see(screen().D, f, 5000, cone(1)).strip, "attack_r"); assert.equal(see(screen().D, f, 5000, [{ ...cone(1)[0], dx: 0, dy: 1 }]).strip.replace("_r", ""), "cast", "straight up or down: he rears up");
});
test("the lanes lie where the rule has them, and only the lane he lifts hurts: with feet on it, not beside it", () => {
  const { px, w, h } = read("lie"), [cx, cy] = S.STRIPS.lie.at, solid = (x, y) => px[((cy + y) * w + cx + x) * 4 + 3] > 0;
  PAGE.lanes.forEach((l, i) => { for (let x = l.x + 2; x < l.x + l.w - 2; x += 3) for (const y of [-9, 0, 9]) assert.ok(solid(x, l.y + y), `lane ${i} at ${x},${y}`); });
  const f = { x: 300, y: 300 }; let on = 0;
  PAGE.lanes.forEach((l, i) => { const z = { kind: "line", t: 9, warn: 1.7, ...P.laneZone(f, i) }; for (let y = -70; y <= 70; y++) for (let x = -100; x <= 80; x += 2) { const hurt = inside(z, { x: f.x + x, y: f.y + y }, null); if (hurt) { on++; assert.ok(P.onLane(f, i, f.x + x, f.y + y), `lane ${i} hurts at ${x},${y}`); } else assert.ok(!P.onLane(f, i, f.x + x, f.y + y, -1), `lane ${i} is safe at ${x},${y}`); } for (const o of [0, 1, 2]) if (o !== i) assert.ok(!inside(z, { x: f.x, y: f.y + PAGE.lanes[o].y }, null)); });
  assert.ok(on > 1000);
});
test("the lane that will come down is seen rising within half a second, stays up till it lands, and leaves time to step off", () => {
  for (const lane of [0, 1, 2]) {
    let last = 0; for (let u = 0; u < 1; u += 0.01) { const p = S.liftPose(lane, u); assert.equal(p.strip, `lie_lift${lane}`); assert.ok(p.i >= last && p.i >= 1 && p.i <= 7); last = p.i; if (u * PAGE.foldWarn > 0.6) assert.ok(p.i >= 6, "held high"); }
    assert.equal(S.liftPose(lane, null, 0).i, 8, "it lands as it hurts"); assert.equal(S.liftPose(lane, null, 0.58).i, 12); assert.equal(S.liftPose(lane, 0.1, null, true).i, 7);
    const { D } = screen(); see(D, foe({ page: "lies", half: { lane } }, act("page_half", 0.6))); assert.ok(strips().some(([n, i]) => n === `lie_lift${lane}` && i >= 6));
  }
  assert.ok(PAGE.foldWarn > 1.5 && PAGE.deep / 2 + 5 < 20, "a small step, and time for it"); assert.equal(PAGE_MOVES.find((m) => m.id === "page_half").warn, PAGE.foldWarn);
});
const cutPen = { wide: (q, size) => (q ? Math.ceil(Array.from(q).length * size * 0.62) : 30), fit: (q, size, room) => { const c = Array.from(q || ""); if (!q || cutPen.wide(q, size) <= room) return q; while (cutPen.wide(`${c.join("")}…`, size) > room) c.pop(); return `${c.join("")}…`; } };
test("words: one size, at least 11 px on a phone, never on top of each other, the newest always there", () => {
  assert.ok(S.WORD >= 11); const all = ["sea", "to remember", "مدرسة", "Donaudampfschifffahrt", "a", "bridge", "honey", null, "friend", "the sea", "morning"];
  for (const rows of [S.LINES, S.BANDS.map(([x, y, w, h]) => ({ x, y: y + h / 2, w }))]) for (let n = 1; n <= 40; n++) {
    const words = Array.from({ length: n }, (_, i) => word(all[(i * 7) % all.length])), got = S.flow(words, rows, cutPen), newest = cutPen.fit(words.at(-1).w, S.WORD, 999);
    assert.ok(got.length); assert.ok(got.some((o) => o.w === newest || (o.w || "").endsWith("…")), `${n}`);
    for (const a of got) { const R0 = rows[a.row]; assert.ok(a.x >= R0.x - 0.01 && a.x + a.wide <= R0.x + R0.w + 0.01, `${a.w} inside its lane`); for (const b of got) if (a !== b && a.row === b.row) assert.ok(a.x + a.wide + 8 <= b.x || b.x + b.wide + 8 <= a.x, `${a.w} | ${b.w}`); }
  }
  assert.equal(S.flow([word("sea"), word("sea"), word("sea", { echo: true })], S.LINES, cutPen).length, 2, "one attack's word once, its echo once more");
  for (const rows of [S.LINES]) for (let i = 1; i < rows.length; i++) assert.ok(rows[i].y - rows[i - 1].y > S.WORD + 4);
});
test("words are ink straight on the papyrus, no field behind them; none on the lane that is up, none on the one rubbed bare", () => {
  const written = () => log.filter(([k]) => k === "word").map(([, w]) => w), { D } = screen(), words = ["sea", "bridge", "honey", "friend", "morning", "garden"].map((w) => word(w));
  see(D, foe({ words: words.slice(0, 2) })); assert.deepEqual(written(), ["sea", "bridge"]); assert.ok(!log.some(([k]) => k === "box"), "no box under a word");
  see(D, foe({ page: "lies", words })); const all = written(); assert.ok(all.includes("garden") && all.length >= 5); assert.ok(!log.some(([k]) => k === "box"));
  for (const lane of [0, 1, 2]) { const mine = S.laneWords({ words }, -1, cutPen).filter((q) => q.row === lane).length; assert.ok(mine > 0); assert.equal(S.laneWords({ words }, lane, cutPen).length, S.laneWords({ words }, -1, cutPen).length - mine); assert.equal(S.laneWords({ words, clean: { lane, left: 4 } }, -1, cutPen).some((q) => q.row === lane), false); }
});
test("the words' places are papyrus in every picture they are shown in", () => {
  const paper = new Set(["212,172,106", "171,148,122", "150,108,108"]), is = (px, w, x, y) => { const k = (y * w + x) * 4; return paper.has(`${px[k]},${px[k + 1]},${px[k + 2]}`); };
  for (const [n, list] of Object.entries(S.SHIFT)) { const { px, w } = read(n), C = S.STRIPS[n], right = n.endsWith("_r"); list.forEach((at, i) => at.forEach((to, q) => { if (!to) return; const [bx, by, bw, bh] = S.BANDS[q], x0 = (right ? 144 - bx - bw : bx) + to[0], y0 = by + to[1]; let off = 0; for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) if (!is(px, w, i * C.w + x0 + x, y0 + y)) off++; assert.ok(off < 60, `${n} ${i} band ${q}: ${off} dots are not papyrus`); })); }
  for (const n of ["lie", "lie_rest", "lie_lift0", "lie_lift1", "lie_lift2"]) { const { px, w } = read(n), C = S.STRIPS[n]; for (let i = 0; i < C.n; i++) S.LINES.forEach((l, lane) => { if (n === `lie_lift${lane}` && i > 0 && i < 11) return; let off = 0; for (let y = -7; y <= 7; y++) for (let x = 0; x < l.w; x++) if (!is(px, w, i * C.w + C.at[0] + l.x + x, C.at[1] + l.y + y)) off++; assert.ok(off < 60 || n !== "lie_rest" && n !== "lie", `${n} ${i} lane ${lane}: ${off}`); }); }
});
test("he comes as a scroll that unrolls, goes back onto his rod, and the closed scroll stays", () => {
  const { D } = screen(), at = (now, o = {}) => see(D, foe({ came: 9, now: 9 + (now - 1000) / 1000 }, o), now); assert.deepEqual([at(1000).strip, at(1000).i], ["entrance", 0]); assert.equal(at(1000 + S.WAKE_S * 990).i, 14); assert.equal(at(1000 + S.WAKE_S * 1010).strip, "idle");
  const own = screen().D, still = (rise) => see(own, foe({ page: "falls", t: 1, now: 0 }, { rise }), 1000 + (rise || 0) * 1000); assert.deepEqual([still(undefined).i, still(0.001).i], [0, 0]); assert.ok(still(0.9).i > 5); assert.equal(still(0.9).strip, "entrance", "in his own place he waits as a closed scroll");
  const early = screen().D; see(early, foe({ came: 9, now: 9 }), 1000); assert.equal(see(early, foe({ came: 9, now: 9.5 }, act("page_rub", 0.1)), 1500).strip, "cast", "an attack is never hidden by his coming");
  for (const lay of [false, true]) { let last = null; const { D: E } = screen(); see(E, foe({ page: lay ? "lies" : "stands" })); for (let t = 0; t <= 1; t += 0.02) { last = see(E, foe({ page: lay ? "lies" : "stands" }, { leaving: true, leaveT: t }), 6000 + t * 1200); if (t === 0) assert.equal(last.strip, lay ? "lie_rest" : "beaten"); } assert.deepEqual([last.strip, last.i], ["beaten", 14]); }
  const a = { things: [], seq: 0, inst: { time: 9 } }, f = foe({ page: "lies" }); restSleeper(a, f); assert.deepEqual([a.things[0].rig, a.things[0].face, f.show.fell], ["page", -1, { x: 200, y: 200 }]); assert.equal(B.RESTS.page.i, 14);
});
test("the ring of the one aimed at goes round his head while he lies, never over the words; his warnings are the ground's", async () => {
  const { D } = screen(); assert.equal(D.aim(foe()), null); const [x, , r] = D.aim(foe({ page: "lies" }), 0, 0); assert.ok(x + r < S.LINES[0].x); assert.equal(D.aim(foe(null)), null);
  const { takesMove } = await import("../../web/js/game/groundwarn.js"); for (const id of ["page_fold", "margin_lines", "page_rub", "page_half", "erase"]) assert.ok(takesMove(id), id); assert.ok(!takesMove("blank_out"));
});
test("going down: the heap, then the strip uncoils lane by lane; he is where the rule has him all the way, and at rest before he can strike", () => {
  let last = -1; for (let t = 0; t <= S.LAY_S; t += 0.01) { const i = S.layPose(t); assert.ok(i >= last && i <= 11); last = i; } assert.equal(last, 11); assert.ok(S.LAY_S < PAGE.layS + 1.4);
  assert.deepEqual([S.layAt(0), S.layAt(11)], [[150, 166], [156, 130]]); for (let i = 1; i < 12; i++) assert.ok(S.layAt(i - 1)[1] - S.layAt(i)[1] < 7);
  const { D } = screen(); see(D, foe({ page: "falls", t: 0, now: 9 }), 1000); assert.ok(strips().some(([n, i]) => n === "lie_fall" && i === 0)); see(D, foe({ page: "falls", t: 0.8, now: 9.9 }), 1900); assert.ok(strips().some(([n]) => n === "lie_fall")); assert.equal(see(D, foe({ page: "lies" }), 2300).strip, "lie_fall"); see(D, foe({ page: "lies" }), 2700); assert.ok(strips().some(([n]) => n === "lie_rest"));
});
test("a gap opens, stays and closes as long as the rule keeps it; whole, frayed, torn as his health goes", () => {
  assert.deepEqual([0, 0.1, 0.2, 0.3, 11].map((t) => S.gapPose(t, 12 - t)), [0, 1, 2, 3, 4]); assert.equal(S.gapPose(11.7, 0.3), 5); assert.deepEqual([1, 0.7, 0.6, 0.34, 0.3, 0].map(S.wornAt), [0, 0, 1, 1, 2, 2]);
});
test("less movement: he stands still, and nothing rocks, blinks or flies", () => {
  calm = true; const { D } = screen(), a = see(D, foe(), 100), b = see(D, foe(), 1000); assert.deepEqual([a.i, b.i], [0, 0]); see(D, foe({ page: "lies", fold: { lane: 1, t: 0.1 } }), 7300); assert.ok(!log.some(([, f]) => f === `${DIR}scraps.png`)); assert.deepEqual(strips().filter(([n]) => n === "lie_rest"), [["lie_rest", 0]]); assert.equal(S.gapPose(0, 12, true), 3); calm = false;
});
test("today's fight has him too, with no words and his health on a bar; till his pictures are in all is as before", () => {
  const { D } = screen(), f = foe(null); assert.ok(see(D, f).own); assert.equal(D.bar(f), true); assert.equal(D.bar(foe()), false);
  const off = screen(() => false).D; assert.equal(see(off, f), null); assert.equal(off.noShadow(f), false); assert.equal(off.noShadow(foe({ page: "lies" })), true); assert.equal(off.stays(foe({ page: "lies" })), true);
});
test("his pictures are asked for as the mines open; in no other area", () => {
  const seen = (area) => { const { asked, D } = screen(); D.ground({ adv: { area, foes: [] } }, 0); return [...asked].filter((f) => f.startsWith(DIR)).length; }; assert.equal(seen("mines"), B.BOSS_ART.page.files.length); assert.equal(seen("shore"), 0);
});
test("the rule and the fight's hitbox agree on how wide a creature is", () => { assert.equal(PAGE.lanes[0].w - P.laneZone({ x: 0, y: 0 }, 0).len, 2 * HIT_R); });
test("the lifted lane's arch hides the word behind it, and the word just written shows above the strip, never across it", () => {
  const words = ["to remember", "garden path", "honey"].map((w) => word(w)), rows = (o) => { const { D } = screen(); see(D, foe({ page: "lies", words, ...o.show }, o.act)); return log.filter(([k]) => k === "word"); };
  const calm = rows({ show: {} }).length, up = rows({ show: { half: { lane: 1 } }, act: act("page_half", 0.7) }).length; assert.ok(calm >= 3 && up === calm - 2, `${calm} ${up}`);
  for (const big of [15, 22]) for (const up of [26, 42]) for (let y = -100; y <= 130; y += 5) for (let x = -90; x <= 70; x += 20) {
    const f = foe({ page: "lies" }), top = S.freshTop(f, { x: f.x + x, y: f.y + y }, up, big) - f.y, low = top + big, half = PAGE.deep / 2;
    assert.ok(PAGE.lanes.every((l) => low < l.y - half || top > l.y + half), `written from ${x},${y}: ${top} to ${low}`);
  }
  assert.equal(S.freshTop(foe({}), { x: 200, y: 200 }, 26, 15), 147); for (const n of ["advboss-dress", "advboss-page-draw"]) assert.equal(fs.readFileSync(new URL(`../../web/js/game/${n}.js`, import.meta.url), "utf8").split("at = freshSpot(f, q, up, big, w, v && v.adv && v.adv.cardBox)").length, 2, n);
});
