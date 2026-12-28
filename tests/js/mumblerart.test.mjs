// The Mumbler in his drawn pictures (prototypes adv_boss_ideas and adv_boss_art; web/js/game/advboss-mumbler-draw.js): his
// strips, which picture when, what he hears shown, and his coming and going. (Its own file: a switch is read once, at the start.)
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { pngPixels } from "./pngpixels.mjs";

globalThis.localStorage = { getItem: (k) => (k === "tamkeenPrototype" ? "1" : null), setItem() {}, removeItem() {} };
let calm = false; globalThis.matchMedia = () => ({ get matches() { return calm; } });
const puts = [], dots = [], pen = () => new Proxy({ canvas: { width: 400, height: 400 }, globalAlpha: 1, fillStyle: "", drawImage: (img, ...a) => puts.push([img && img.file, ...a]), fillRect(...a) { dots.push([this.fillStyle, ...a]); } }, { get: (o, k) => (k in o ? o[k] : k === "getImageData" ? () => ({ data: new Uint8ClampedArray(4) }) : k === "measureText" ? () => ({ width: 10 }) : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
globalThis.document = { createElement: () => ({ width: 1, height: 1, getContext: pen }) };
const B = await import("../../web/js/game/bossart.js"), M = await import("../../web/js/game/advboss-mumbler-draw.js"), H = await import("../../web/js/game/advboss-mumbler.js");
const { bossDress } = await import("../../web/js/game/advboss-dress.js"), { HIT_R } = await import("../../web/js/game/crowdbattle.js");
const read = (f) => pngPixels(fs.readFileSync(new URL(`../../web/game-art/${f}`, import.meta.url))), DIR = "boss/mumbler_long/";
const FRAMES = { idle: 4, move: 8, listen: 6, warn: 7, attack_slam: 10, attack_rush: 8, attack_murmur: 8, turn: 1, open: 7, idle2: 8, move2: 8, tilt2: 7, slam2: 12, rush2: 8, murmur2: 8, ache: 8, rise: 8, rest: 8 };

test("his strips are cut as the code reads them, a clear edge round every picture, his feet on the ground", () => {
  for (const [n, count] of Object.entries(FRAMES)) {
    const { px, w, h } = read(`${DIR}${n}.png`); assert.deepEqual([w, h], [M.CELL.w * count, M.CELL.h], n); const low = new Array(count).fill(0);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3]) { const cx = x % M.CELL.w; assert.ok(cx > 0 && y > 0 && cx < M.CELL.w - 1 && y < h - 1, `${n} ${x},${y}`); low[Math.floor(x / M.CELL.w)] = y; }
    for (const y of low) assert.ok(Math.abs(y - M.CELL.at[1]) <= 14, `${n}: his lowest dot at ${y}`);
  }
});
const show = (o = {}) => ({ hears: "listens", ear: null, chains: [], streak: 0, came: 0, now: 5, ...o });
test("a picture for every moment, in step with the warning, in both halves", () => {
  for (const hears of ["listens", "ears"]) for (const { id: move } of H.HEAR_MOVES) {
    const s = show({ hears }), seen = []; for (let u = 0; u < 1; u += 0.02) seen.push(M.mumblerPose({ show: s, u, move }, 0)); for (let t = 0; t < M.REST_S; t += 0.02) seen.push(M.mumblerPose({ show: s, move, since: t }, t * 1000));
    for (const p of seen) { assert.ok(p.i < FRAMES[p.strip], `${move} ${p.strip} ${p.i}`); if (hears === "ears") assert.match(p.strip, /2$/, "four ears stay four"); }
    assert.match(M.mumblerPose({ show: s, move, since: M.REST_S + 0.1 }, 0).strip, /^idle/);
  }
  assert.equal(M.mumblerPose({ show: show({ openAt: 4.8 }) }, 0).strip, "open"); assert.equal(M.mumblerPose({ show: show({ ache: { at: 4.9 } }) }, 0).strip, "ache");
  const heard = (what, hears = "listens", at = 4.8) => M.mumblerPose({ show: show({ hears, ear: { x: 0, y: 0, at, what } }) }, 0).strip;
  assert.equal(heard("blow"), "listen"); assert.equal(heard("chain", "ears"), "tilt2"); assert.equal(heard("step", "ears"), "idle2", "a step doesn't lift his head each time"); assert.equal(heard("blow", "listens", 3), "idle");
  assert.equal(new Set([0, 150, 420, 900].map((ms) => M.mumblerPose({ show: show() }, ms, true).i)).size, 1, "less movement: he keeps still");
});
function screen(have = () => true) {
  const asked = new Set(), want = (f) => { asked.add(f); const n = f.split("/").pop().slice(0, -4); return have(f) ? { file: f, width: (FRAMES[n] || 5) * M.CELL.w, height: M.CELL.h } : null; };
  return { asked, D: bossDress({ ctx: pen(), strip: () => null, want }) };
}
const foe = (o = {}, s = {}) => ({ id: 1, boss: "mumbler", x: 200, y: 200, face: -1, hp: 620, max: 620, act: null, show: show(s), ...o });
const file = (fr) => fr.img.file.split("/").pop();
test("he gets up from the floor, and lies down again beaten: with the ears he has", () => {
  const { D } = screen(); assert.deepEqual([file(D.frame(foe({}, { came: undefined }), 0)), D.frame(foe({}, { came: undefined }), 0).i], ["rise.png", 0]);
  assert.equal(D.frame(foe({}, { came: 4.5 }), 0).i, 3); assert.ok(B.SCENES.mumbler.in <= 1.2, "up before his first attack may start");
  const end = (hears, leaveT) => D.falls(foe({ leaving: true, leaveT }, { hears }), 0); assert.deepEqual([file(end("listens", 1)), end("listens", 1).i], ["rise.png", 0]); assert.deepEqual([file(end("ears", 1)), end("ears", 1).i, end("ears", 0).i], ["rest.png", 0, 7]);
});
test("all his pictures are asked for as the dungeon opens; in no other area", () => {
  const seen = (area) => { const { asked, D } = screen(); D.ground({ adv: { area, foes: [] } }, 0); return [...asked].filter((f) => f.startsWith(DIR)).length; };
  assert.equal(seen("dungeon"), B.bossArtFiles("mumbler").length); assert.equal(seen("storm"), 0);
});
test("a rush carries him over the ground in the drawing, not in one jump; he stands where he is at once with less movement", () => {
  const { D } = screen(), f = foe({ act: { move: "mumbler_rush", t: 0.5, warnEnd: 1.35 } }); D.frame(f, 1000); f.act = null; D.frame(f, 1100); f.x = 320;
  const a = D.frame(f, 1200).dx, b = D.frame(f, 1280).dx; assert.equal(a, -120); assert.ok(b > a && b < 0); assert.ok(D.frame(f, 1400).dx === 0); f.x = 200; assert.equal(D.frame(f, 3000).dx, 0, "anything else moves him at once");
});
test("what he hears is seen: rings where it was, arcs to his ears; loud is bigger; the same with less movement, still", () => {
  let under = 0; const { D } = screen(), run = (what, now) => { const f = foe({ id: `${what}${now}` }, { ear: { x: 100, y: 230, at: 4.99, what } }), v = { me: { x: 0, y: 0 }, adv: { area: "dungeon", foes: [f] }, zones: [] }; D.ground(v, now); D.fx(v, now); dots.length = 0; D.ground(v, now + 250); under = dots.length; D.fx(v, now + 250); return dots.filter(([c]) => c === (what === "splash" ? "#c7dcd0" : "#f9c22b")); };
  const loud = run("blow", 0), soft = run("splash", 0); assert.ok(loud.length > 20 && soft.length > 10);
  const wide = (l) => Math.max(...l.map(([, x]) => x).filter((x) => x < 170)) - Math.min(...l.map(([, x]) => x)); assert.ok(wide(loud) > 0); assert.ok(loud.some(([, x]) => x > 118) , "an arc is on its way to him");
  calm = true; const still = [0, 5000].map((n) => JSON.stringify(run("blow", n))); calm = false; assert.equal(still[0], still[1]);
});
test("the slam's dust stays where it hurts; he and the place he listens to are lit in the dark", () => {
  const slam = read(`${DIR}slam_dust.png`); let m = 0; for (let y = 0; y < slam.h; y++) for (let x = 0; x < slam.w; x++) if (slam.px[(y * slam.w + x) * 4 + 3]) m = Math.max(m, Math.abs((x % 64) + 0.5 - 32)); assert.ok(m <= H.HEAR_MOVES.find((q) => q.id === "mumbler_slam").zone.r + HIT_R);
  const { D } = screen(), v = { adv: { shine: [], foes: [foe({}, { ear: { x: 100, y: 230, at: 0, what: "blow" } })] }, zones: [] }; D.fx(v, 0); assert.deepEqual(v.adv.shine.map((l) => l.x), [194, 100]);
});
test("the rings of a noise lie on the floor, so a warning lies over them; only the ready chain nearest you shows its ring", () => {
  const { D } = screen(), chain = (x, ready = true) => ({ x, y: 300, at: -99, state: "hangs", ready }), v = (chains, ear = null) => ({ me: { x: 300, y: 300 }, zones: [], adv: { area: "dungeon", foes: [foe({ id: 77 }, { hears: "ears", near: 64, off: 40, chains, ear })] } });
  const xs = (w) => { dots.length = 0; D.ground(w, 0); return dots.map(([, x]) => x); };
  const got = xs(v([chain(40), chain(260, false), chain(420), chain(700)])); assert.ok(got.length > 20 && got.every((x) => x > 350 && x < 490)); assert.equal(xs(v([chain(260, false)])).length, 0);
  const w = v([], { x: 100, y: 230, at: 4.99, what: "blow" }); D.ground(w, 0); dots.length = 0; D.fx(w, 100); assert.ok(!dots.some(([c, x, y]) => c === "#f9c22b" && y > 226 && x < 90), "none of it over everything");
});
test("his health bar goes up over his head as he rears, not across his face", () => {
  const { D } = screen(), f = foe({ act: { move: "mumbler_slam", t: 0.6, warnEnd: 1.35 } }, { hears: "ears" }); D.picture(f, 0, D.frame(f, 0), 200, 200); assert.equal(D.picture(f, 500, D.frame(f, 500), 200, 200), M.REARED);
});
test("he doesn't spin round while his ears ache", () => {
  const { D } = screen(), f = foe({ id: 5 }); D.frame(f, 0); f.face = 1; f.show = show({ ache: { x: 0, y: 0, at: 4.9 } }); assert.equal(D.frame(f, 100).flip, false); f.show = show(); assert.equal(D.frame(f, 900).flip, true);
});
test("he never hides the player behind him, nor ground there that is about to be struck", () => {
  const f = foe(), slam = (y) => ({ kind: "circle", x: 200, y, r: 36, landed: false });
  assert.equal(M.covers(f, { me: { x: 190, y: 160 } }), true); assert.equal(M.covers(f, { me: { x: 190, y: 230 } }), false);
  assert.equal(M.covers(f, { me: { x: 400, y: 200 }, zones: [slam(150)] }), true); assert.equal(M.covers(f, { me: { x: 400, y: 200 }, zones: [slam(240)] }), false, "in front of him it is seen anyway");
});
test("a chain: bright when it can be rattled, dark till then, a heap when it has fallen", () => {
  const { D } = screen(), put = (c) => { puts.length = 0; const [t] = [{ kind: "hear_chain", c: { x: 100, y: 100, at: -99, state: "hangs", ready: true, ...c }, now: 5 }], out = []; D.things({ adv: { foes: [foe({}, { chains: [t.c] })] } }, (y, o, q) => out.push(q), () => true); D.thing(out[0], 0); return puts[0]; };
  assert.deepEqual(put({}).slice(0, 3), [`${DIR}chain.png`, 120, 0]); assert.equal(put({ ready: false })[2], 118); assert.equal(put({ state: "down", at: 1 })[0], `${DIR}chain_heap.png`); assert.notEqual(put({ at: 4.8 })[1], 120, "it swings");
});
test("till his pictures are in he is drawn as before", () => { const { D } = screen((f) => !f.includes("mumbler_long")); const fr = D.frame(foe(), 0); assert.ok(!fr || !fr.own); });
