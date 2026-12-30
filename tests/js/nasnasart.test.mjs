// The Nasnas in its drawn pictures (prototypes adv_boss_ideas and adv_boss_art; web/js/game/advboss-nasnas-draw.js): its
// strips, which picture when, its leap, the two joined, and its coming and going. (Its own file: a switch is read once, at the start.)
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { pngPixels } from "./pngpixels.mjs";

globalThis.localStorage = { getItem: (k) => (k === "tamkeenPrototype" ? "1" : null), setItem() {}, removeItem() {} };
let calm = false; globalThis.matchMedia = () => ({ get matches() { return calm; } });
const puts = [], dots = [], pen = () => new Proxy({ canvas: { width: 400, height: 400 }, globalAlpha: 1, fillStyle: "", drawImage: (img, ...a) => puts.push([img && img.file, ...a]), fillRect(...a) { dots.push([this.fillStyle, ...a]); } }, { get: (o, k) => (k in o ? o[k] : k === "getImageData" ? () => ({ data: new Uint8ClampedArray(4) }) : k === "measureText" ? () => ({ width: 10 }) : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
globalThis.document = { createElement: () => ({ width: 1, height: 1, getContext: pen }) };
const B = await import("../../web/js/game/bossart.js"), M = await import("../../web/js/game/advboss-nasnas-draw.js"), N = await import("../../web/js/game/advboss-nasnas.js");
const { bossDress } = await import("../../web/js/game/advboss-dress.js"), { HIT_R, inside, HIT_UP } = await import("../../web/js/game/crowdbattle.js"), { restSleeper } = await import("../../web/js/game/advboss-moves.js");
const DIR = "boss/nasnas_reed/", read = (f) => pngPixels(fs.readFileSync(new URL(`../../web/game-art/${DIR}${f}.png`, import.meta.url)));
const FRAMES = { reed_idle: 8, reed_hop: 8, reed_warn: 5, reed_swipe: 8, reed_hurt: 7, fog_idle: 8, fog_hop: 8, fog_warn: 4, fog_leap: 4, fog_reach: 8, fog_hurt: 7, whole: 6, join: 4, stuck: 8, rise: 9 };
const move = (id) => N.HALVES_MOVES.find((m) => m.id === id);

test("its strips are cut as the code reads them", () => {
  for (const [n, count] of Object.entries(FRAMES)) { const { w, h } = read(n), C = M.CELLS[n.split("_")[0]]; assert.deepEqual([w, h], [C.w * count, C.h], n); }
  for (const [n, w, h] of [["edge_reed", 12, 104], ["edge_fog", 18, 104], ["ropes", 480, 104], ["burst", 460, 92], ["glow", 68, 34], ["sweep_reed", 960, 3072], ["sweep_fog", 960, 3072], ["trail_reed", 3904, 244], ["trail_fog", 3904, 244]]) { const p = read(n); assert.deepEqual([p.w, p.h], [w, h], n); }
});
test("a picture for every moment of both halves, in step with the warning", () => {
  for (const fog of [false, true]) for (const m of ["nas_leap", "nas_claw", ...(fog ? ["nas_drops"] : [])]) {
    const seen = []; for (let u = 0; u < 1; u += 0.02) seen.push(M.halfPose({ fog, u, move: m }, 0)); for (let t = 0; t < 2; t += 0.02) seen.push(M.halfPose({ fog, move: m, since: t }, t * 1000));
    for (const p of seen) { assert.ok(p.i >= 0 && p.i < FRAMES[p.strip], `${p.strip} ${p.i}`); assert.ok(p.strip.startsWith(fog ? "fog" : "reed")); }
    assert.match(M.halfPose({ fog, move: m, since: 1 }, 0).strip, /_idle$/);
  }
  assert.equal(M.halfPose({ fog: false, move: "nas_claw", since: 0 }, 0).strip, "reed_swipe"); assert.equal(M.halfPose({ fog: true, u: 0.99, move: "nas_leap" }, 0).strip, "fog_leap");
  for (let t = 0; t < 4; t += 0.03) { const p = M.wholePose(t, 4 - t); assert.ok(p.i < FRAMES[p.strip]); }
  assert.deepEqual([0.11, 0.18, 0.25, 0.32, 0.4].map((t) => { const p = M.wholePose(t, 4); return `${p.strip} ${p.i}`; }), ["join 0", "join 1", "join 2", "join 3", "stuck 0"], "the halves of its mask close, click, and are one"); assert.deepEqual(M.wholePose(3.99, 0.01), { strip: "whole", i: 0 }, "it comes loose before it splits");
});
test("the sweep of its arm stays inside what the claw hurts, whichever way it swings", () => {
  const z = move("nas_claw").zone; for (const n of ["sweep_reed", "sweep_fog"]) { const { px, w } = read(n); let seen = 0;
    for (let d = 0; d < 16; d++) { const a = (d * Math.PI) / 8, zone = { ...z, x: 0, y: 0, dx: Math.cos(a), dy: Math.sin(a), t: 1.4, warn: 1.4, kind: "cone", half: (z.deg * Math.PI) / 360 }; for (let k = 0; k < 5; k++) for (let y = 0; y < 192; y++) for (let x = 0; x < 192; x++) if (px[((d * 192 + y) * w + k * 192 + x) * 4 + 3]) { seen++; assert.ok(inside(zone, { x: x - 95.5, y: y - 95.5 + HIT_UP }, null), `${n} ${d} ${k} ${x},${y}`); } }
    assert.ok(seen > 20000); }
});
function screen(have = () => true) {
  const size = { reed: 100, fog: 90, whole: 146, join: 146, stuck: 128, rise: 128 }, asked = new Set(), want = (f) => { asked.add(f); const n = f.split("/").pop().slice(0, -4); return have(f) ? { file: f, width: (FRAMES[n] || 1) * (size[n.split("_")[0]] || 100), height: 128 } : null; };
  return { asked, D: bossDress({ ctx: pen(), strip: () => null, want }) };
}
const reed = (o = {}, s = {}) => ({ id: 1, boss: "nasnas", x: 200, y: 200, face: -1, hp: 620, max: 620, act: null, show: { halves: "flesh", t: 0, came: 0, now: 5, side: 1, ...s }, ...o });
const fogHalf = (o = {}, s = {}) => ({ id: 2, boss: null, kind: "nasnas_half", x: 80, y: 200, face: 1, hp: 620, max: 620, act: null, show: { halves: "fog", t: 0, ...s }, ...o });
const leap = (u) => ({ act: { move: "nas_leap", t: u * 0.8, warnEnd: 0.8 } }), line = (o = {}) => ({ id: 9, foe: 2, move: "nas_leap", kind: "line", x: 80, y: 200 - HIT_UP, dx: 1, dy: 0, len: 176, w: 26, warn: 1.4, t: 0, landed: false, ...o });
const go = (D, foes, zones, now, me = { x: 140, y: 150 }) => { D.ground({ me, zones, adv: { area: "mistmere", foes } }, now); return foes.map((f) => D.frame(f, now)); };

test("all its pictures are asked for as Mistmere opens; in no other area", () => {
  const seen = (area) => { const { asked, D } = screen(); D.ground({ adv: { area, foes: [] } }, 0); return [...asked].filter((f) => f.startsWith(DIR)).length; };
  assert.equal(seen("mistmere"), B.bossArtFiles("nasnas").length); assert.equal(seen("dungeon"), 0);
});
test("a leap that will reach the other half is told: both seams glow, the one that waits turns, and it is flown, not jumped", () => {
  const { D } = screen(), at = (u, now) => go(D, [reed(), fogHalf(leap(u))], [line({ t: u * 1.4 })], now);
  at(0.1, 0); let [r, f] = at(0.12, 20); assert.ok(r.p.glow && f.p.glow); assert.equal(r.p.ext, -1); assert.equal(f.p.x, 80);
  for (let k = 0; k <= 10; k++) [r, f] = at(0.88 + k * 0.011, 1000 + k * 15); assert.equal(r.p.ext, 1, "its open side to the one that comes"); assert.ok(f.p.x > 120 && f.p.x < 200, `on its way: ${f.p.x}`); assert.match(f.p.strip, /fog_leap/);
  const aside = screen().D, off = (u, now) => go(aside, [reed({ y: 260 }), fogHalf(leap(u))], [line({ t: u * 1.4 })], now); off(0.1, 0); const [r2, f2] = off(0.5, 20); assert.ok(!r2.p.glow && !f2.p.glow, "one that will miss it promises nothing");
});
test("the glow asks the same as the rule", () => {
  const z = { x: 0, y: 0, dx: 1, dy: 0, len: 176 }; assert.ok(M.meets(z, { x: 120, y: HIT_UP + N.HALVES.meet })); assert.ok(!M.meets(z, { x: 120, y: HIT_UP + N.HALVES.meet + 1 })); assert.ok(!M.meets(z, { x: 20, y: HIT_UP })); assert.ok(!M.meets(z, { x: 197, y: HIT_UP }));
});
test("after a leap that meets nothing it comes down where the drawing took it, and ends on its own place", () => {
  const { D } = screen(), other = reed({ y: 300 }); let f; for (let k = 0; k <= 7; k++) { const u = 0.86 + k * 0.0199; [, f] = go(D, [other, fogHalf(leap(u))], [line({ t: u * 1.4 })], k * 28); }
  const xs = []; for (let t = 0; t < 700; t += 20) { const [, g] = go(D, [other, fogHalf({ x: t < 100 ? 80 : 80 + 120 * Math.min(1, (t - 100) / 250) })], [], 210 + t); xs.push(g.p.x); }
  for (let k = 1; k < xs.length; k++) assert.ok(Math.abs(xs[k] - xs[k - 1]) < 20 && xs[k] >= xs[k - 1] - 1, `${k}: ${xs[k - 1]} ${xs[k]}`); assert.ok(Math.abs(xs.at(-1) - 200) < 1);
});
test("whole: drawn as one, the way they met; then the halves come apart where they stood", () => {
  const { D } = screen(), f = reed({}, { halves: "whole", t: 0.3, metAt: 4, met: null }); puts.length = 0; const fr = D.frame(f, 0); assert.equal(fr.kind, "whole"); assert.equal(D.picture(f, 0, fr, 200, 200), M.CELLS.whole.tall); assert.ok(puts.some(([n]) => n === `${DIR}stuck.png`), "stuck and reeling, one split mask");
  puts.length = 0; const m = reed({}, { halves: "whole", t: 0.05, metAt: 4.7, met: { at: 4.7 } }); D.picture(m, 0, D.frame(m, 0), 200, 200); const at = (n) => puts.findIndex(([q]) => q === `${DIR}${n}.png`); assert.ok(at("burst") >= 0 && at("join") > at("burst"), "the burst is behind them: the mask is seen to close");
  const s = reed({}, { halves: "splits", t: 0.99, metAt: 1 }), g = D.frame(s, 100); puts.length = 0; D.picture(s, 100, g, 200, 200); assert.ok(puts.some(([n]) => n === `${DIR}ropes.png`));
  const [, b] = go(D, [reed(), fogHalf({ x: 198 })], [], 120); assert.ok(Math.abs(b.p.x - (200 - 10 - 44 * 0.99)) < 2, `it sets off from where it was torn away: ${b.p.x}`);
});
test("it comes up out of the marsh before it may attack; beaten, its two faces stay there side by side", () => {
  const { D } = screen(); assert.equal(D.frame(reed({}, { halves: "splits", came: undefined }), 0).i, 0); assert.equal(D.frame(reed({}, { halves: "splits", came: 4.7 }), 0).i, 3); assert.ok(B.SCENES.nasnas.in <= 0.6, "up as its halves part");
  go(D, [reed(), fogHalf()], [], 0); const end = (t) => D.falls(reed({ leaving: true, leaveT: t }), 0); const v = { me: { x: 0, y: 0 }, zones: [], adv: { shine: [], foes: [reed({ leaving: true, leaveT: 0.5 })] } }; D.marks(v, 0); D.picture(v.adv.foes[0], 0, D.falls(v.adv.foes[0], 0), 200, 200); assert.equal(v.adv.shine.length, 1, "seen in the dark as it goes"); assert.equal(end(0.1).kind, "home", "its other half comes to it first"); assert.deepEqual([end(0.3).kind, end(1).i], ["scene", 0]);
  const a = { things: [], seq: 0, inst: { time: 9 } }; restSleeper(a, reed()); assert.deepEqual([a.things[0].kind, a.things[0].rig, a.things[0].face], ["boss_rest", "nasnas", 1]);
});
test("the fog that comes back stays off the place where it lies, in the drawing alone", () => {
  const { D } = screen(), banks = [{ x: 220, y: 200, w: 160, h: 100 }, { x: 700, y: 200, w: 160, h: 100 }], hazard = { banks }, rest = { kind: "boss_rest", rig: "nasnas", x: 200, y: 200 };
  assert.deepEqual(D.clearFog({ hazard, foes: [], things: [rest] }).banks, [banks[1]]); assert.equal(D.clearFog({ hazard, foes: [reed({ leaving: true })], things: [] }).banks.length, 1); assert.equal(D.clearFog({ hazard, foes: [reed()], things: [] }), hazard);
});
test("what is drawn into a warning lies inside what hurts", () => {
  const { D } = screen(), cases = [line({ foe: 1, x: 300, y: 300, dx: 0.6, dy: 0.8 }), { id: 3, foe: 1, move: "nas_claw", kind: "cone", x: 300, y: 300, dx: 0.8, dy: -0.6, half: (35 * Math.PI) / 180, r: 84, warn: 1.4 }, { id: 4, foe: 1, move: "nas_drops", kind: "circle", x: 300, y: 300, r: 22, warn: 1.4 }];
  for (const z of cases) { dots.length = 0; D.marks({ me: { x: 0, y: 0 }, zones: [{ ...z, t: 1.39 }], adv: { foes: [reed()] } }, 0); assert.ok(dots.length > 20, z.move); for (const [, x, y] of dots) assert.ok(inside({ ...z, t: z.warn }, { x, y: y + HIT_UP }, null), `${z.move} ${x},${y}`); }
  const drop = read("splat"); for (let y = 0; y < drop.h; y++) for (let x = 0; x < drop.w; x++) if (drop.px[(y * drop.w + x) * 4 + 3]) assert.ok(Math.hypot((x % 48) + 0.5 - 24, y + 0.5 - 24) <= 22 + HIT_R);
});
test("with less movement: it stands still, is where the rule has it, and nothing flies", () => {
  calm = true; const { D } = screen(); go(D, [reed(), fogHalf()], [], 0); const [r, f] = go(D, [reed(), fogHalf({ x: 160 })], [], 20); calm = false;
  assert.deepEqual([r.p.i, f.p.i, f.p.x, f.p.lift, f.p.trail], [0, 0, 160, 0, null]);
});
test("till its pictures are in it is drawn as before", () => { const { D } = screen((f) => !f.includes("nasnas_reed")); const fr = D.frame(reed(), 0); assert.ok(!fr || !fr.own); });
test("on dark ground the half of reeds, legs and all, wears the dark creatures' rim; the fog and light ground do not", () => {
  const rims = (halves, night) => { const { D } = screen(), f = halves === "fog" ? fogHalf() : reed({}, { halves, metAt: 1, now: 5, t: 0.3 }), v = { me: { x: 0, y: 0 }, zones: [], adv: { area: "mistmere", foes: [f], darkBoss: () => night } }; D.marks(v, 0); D.ground(v, 0); const fr = D.frame(f, 0); puts.length = 0; D.picture(f, 0, fr, f.x, f.y); return puts.filter((p) => p.length === 9).length; };
  assert.equal(rims("flesh", true), rims("flesh", false) + 1); assert.equal(rims("whole", true), rims("whole", false) + 1); assert.equal(rims("fog", true), rims("fog", false));
});
test("standing where its next leap would end in the other half, both open sides are gold; one step out and it goes", () => {
  const { D } = screen(), at = (me, now, zones = [], sits = false) => go(D, [reed(), fogHalf({}, { sits })], zones, now, me).map((f) => f.p.gold), mid = { x: 140, y: 200 }, out = { x: 140, y: 250 };
  at(mid, 0); assert.deepEqual(at(mid, 1000), [1, 1]); const [a] = at(out, 1080); assert.ok(a > 0 && a < 1, `it fades: ${a}`); assert.deepEqual(at(out, 1400), [0, 0]);
  at(mid, 2000); at(mid, 2400); assert.deepEqual(at(mid, 3000, [{ id: 5, foe: 1, move: "nas_claw", kind: "cone", x: 200, y: 180, dx: -1, dy: 0, half: 0.6, r: 84, warn: 1.4, t: 0.2 }]), [0, 0], "not under its arm: there one has to go");
  assert.deepEqual(at(out, 4000, [line({ t: 0.5 })]).length, 2); assert.ok(M.stoodRight({ me: mid, zones: [], adv: { foes: [reed(), fogHalf({}, { sits: true })] } })); assert.ok(!M.stoodRight({ me: mid, zones: [], adv: { foes: [reed()] } }));
  for (let k = 0; k < 400; k++) { // (it promises what the rule does)
    const me = { x: 60 + (k * 37) % 170, y: 140 + (k * 53) % 120 }, r = reed(), f = fogHalf({}, { sits: true }), dx = me.x - r.x, dy = me.y - r.y, n = Math.hypot(dx, dy) || 1;
    if (M.stoodRight({ me, zones: [], adv: { foes: [r, f] } })) assert.ok(M.meets({ x: r.x, y: r.y - HIT_UP, dx: dx / n, dy: dy / n, len: N.HALVES.len }, f));
  }
  puts.length = 0; const [r] = go(D, [reed(), fogHalf()], [], 6000, mid); go(D, [reed(), fogHalf()], [], 7000, mid); const fr = D.frame(reed(), 7001); D.picture(reed(), 7001, fr, 200, 200); assert.ok(puts.filter(([n]) => n === `${DIR}edge_reed.png`).length >= 12, "all its open side, not two glints");
});
