// The Muffles walk steadily (Chris, 2026-12-29: "The muffles walks are like super jittery and weird"): game/mufflewalk.js, and
// those who walk an Adventure run with you as tools/game_sim/muffle-steady.mjs measures them.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { GAIT, STROLL, WALKS, gaitShown, gaitTick, newGait, sheetOf, steadyAt, stripFile, stroll, walkFile } from "../../web/js/game/mufflewalk.js";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { fightAt } from "../../web/js/game/snowfight.js";
import { measure } from "../../tools/game_sim/muffle-steady.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url)), H = 1 / 60;

test("behind you: no standing and walking by turns, no trembling, the feet by the ground covered", async () => {
  for (const fps of [60, 30]) for (const v of [60, 95]) for (const w of (await measure(root, { fps, v })).who) {
    const say = `${w.kind}, ${fps} frames, ${v} px a second: ${JSON.stringify(w)}`, [least, most] = w.stride.split(" to ").map(Number);
    assert.ok(w.starts <= 1, say); assert.ok(w.turns <= 1, say); assert.ok(w.poses <= 2, say); assert.ok(w.shakes <= 1, say); // (before: 11 to 42 starts, 12 to 36 shakes)
    assert.ok(least >= 4 && most <= least * 2, say);
  }
});

test("it stays with you: never far behind, and stands once you do", async () => {
  const { frames } = await measure(root, { v: 95 });
  for (const f of frames.slice(120)) for (const o of f.list) assert.ok(Math.hypot(o.rx - f.me.x, o.ry - f.me.y) < 130);
});

test("a turn takes some pixels that way; a step to and fro is none", () => {
  const g = newGait(1);
  for (let i = 0; i < 60; i++) gaitTick(g, 1, 0, H);
  for (let i = 0; i < 40; i++) { gaitTick(g, i % 2 ? 1 : -1, 0, H); assert.equal(g.look, 1); }
  let gone = 0; while (g.look === 1 && gone < 40) { gaitTick(g, -1, 0, H); gone++; }
  assert.ok(gone >= 6 && gone <= 8, `${gone} px`);
});

test("stopped: the way it went for a moment, then facing you; one leap is no walk", () => {
  const g = newGait(1);
  for (let i = 0; i < 30; i++) gaitTick(g, 0, -1, H);
  assert.deepEqual([gaitShown(g).walk, [6, 7, 8].includes(gaitShown(g).frame)], [true, true]);
  let t = 0; while (g.walking) { gaitTick(g, 0, 0, H); t += H; }
  assert.ok(t < 0.4); assert.equal(gaitShown(g).frame, 6);
  for (t = 0; t < GAIT.hold; t += H) gaitTick(g, 0, 0, H);
  assert.deepEqual(gaitShown(g), { frame: 0, row: -1, dir: 1, walk: false });
  gaitTick(g, 300, 0, H); assert.equal(g.walking, false);
});

test("a walk of its own: as many pictures as the file is wide, every one shown, the same ground for one whole step", () => {
  for (const n of [6, 8]) {
    const g = newGait(1), seen = new Set(); for (let i = 0; i < 200; i++) { gaitTick(g, 0.5, 0, H); const s = gaitShown(g, n); if (s.walk) { seen.add(s.frame); assert.equal(s.row, 0); } }
    assert.equal(seen.size, n);
  }
  for (const id of WALKS) { // (packed by tools/pack_muffle.py)
    const size = (f) => { const b = readFileSync(new URL(`../../web/game-art/${f}`, import.meta.url)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
    assert.deepEqual(size(walkFile(id, true)), [320, 160]); assert.deepEqual(size(stripFile(id, true)), size(stripFile(id)));
    assert.deepEqual([walkFile(id), stripFile(id)], [null, `muffle/${id}.png`], "the switch off: the Muffles of today");
  }
  assert.equal(walkFile("nobody", true), null);
  assert.equal(PROTOTYPES.muffles_new.released, WALKS.size >= 24, "on for everyone once all 24 are drawn");
});

test("in the window it moves by whole pixels and keeps its place; standing it is fixed to the ground", () => {
  const p = {}, out = []; for (let i = 0; i < 120; i++) { const x = 100.3 + i * 1.58, q = steadyAt(p, x, 50, { x: x - 80.45, y: 0.2 }, true); assert.ok(Number.isInteger(q.x)); out.push(q.x - Math.round(x - 80.45)); }
  assert.equal(new Set(out).size, 1);
  assert.deepEqual(steadyAt(p, 10.4, 20.6, { x: 3.3, y: 1 }, false), { x: 10, y: 21 });
});

test("the village and the cove: a stroll with a soft start and stop, never a tiny one, always inside its box", () => {
  let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const f = { x: 400, y: 118, walk: [368, 114, 496, 122], rest: 0.5, v: 0 }, g = newGait(); let starts = 0, was = false, fastest = 0;
  for (let i = 0; i < 60 * 120; i++) { const x = f.x, y = f.y, v = f.v; stroll(f, H, { rand }); gaitTick(g, f.x - x, f.y - y, H); fastest = Math.max(fastest, f.v); if (f.to) assert.ok(f.v - v < 1); if (g.walking !== was) { starts++; was = g.walking; } assert.ok(f.x >= 368 && f.x <= 496); }
  assert.ok(fastest <= STROLL.speed && fastest > 10); assert.ok(starts > 4 && starts < 60, String(starts));
  const src = readFileSync(new URL("../../web/js/game/habitat.js", import.meta.url), "utf8"); assert.match(src, /stroll\(f, dt, \{ left \}\);\n\s+gaitTick\(f\.gait/);
});

test("beside a creature that stands between walls it does not go to and fro", async () => {
  const CW = await import("../../web/js/game/advcrew.js");
  const m = { x: 600, y: 500, type: "ember" }, a = { inst: { time: 0 }, run: { crew: ["till", "siraj"], crewHome: [] }, things: [], zones: [], foes: [], calm: true, engaged: null, rand: Math.random, stillFor: 0 };
  const api = { me: () => m, stand: (x, y) => Math.abs(x - 598) < 7 && Math.abs(y - 502) < 5, level: () => true, blocked: () => false, shielded: () => false, focused: () => false, hurt() {}, rooted: () => false };
  CW.begin(a, 1, api);
  const last = a.crew.map(() => 0), back = a.crew.map(() => 0);
  for (let i = 0; i < 180; i++) {
    const was = a.crew.map((c) => c.y); a.inst.time += H; CW.tick(a, H, [], api);
    a.crew.forEach((c, k) => { const s = Math.sign(c.y - was[k]); if (s && last[k] === -s) back[k]++; if (s) last[k] = s; });
  }
  assert.ok(Math.max(...back) <= 1, `turned back ${back} times in 3 s`); // (before: nearly every frame)
});

test("two behind you never read as one body: a body's room between them, walking and standing", async () => {
  for (const kinds of [["till", "siraj"], ["siraj", "till"], ["biel", "siraj"]]) for (const v of [60, 95]) {
    const { frames } = await measure(root, { v, kinds });
    let over = 0, run = 0, longest = 0;
    for (const { list: [p, q] } of frames) { const o = Math.abs(p.rx - q.rx) < 22 && Math.abs(p.ry - q.ry) < 26; over += o; run = o ? run + 1 : 0; longest = Math.max(longest, run); }
    assert.ok(over / frames.length < 0.25 && longest < 90, `${kinds} at ${v}: ${Math.round((100 * over) / frames.length)}% of the time, ${longest} frames on end`); // (only as you walk back through them; before: 99%)
  }
});

test("standing, one drawn anew breathes: four pictures by turns; the old strip stands", () => {
  const g = newGait(1), has = sheetOf({ width: 320, height: 160 }), at = (now) => gaitShown(g, has.frames, has.breath, now);
  assert.deepEqual([0, 1, 2, 3, 4].map((i) => at(i * GAIT.breath).frame), [0, 1, 2, 3, 0]);
  assert.equal(at(0).row, 3);
  assert.deepEqual([gaitShown(g).frame, gaitShown(g).row, sheetOf(null).breath], [0, -1, 0]);
});

test("the snowball fight's children: a shuffle of a few px turns nobody round", () => {
  for (let ms = 0; ms < 200000; ms += 50) {
    const a = fightAt(ms).folk, b = fightAt(ms + 50).folk;
    a.forEach((f, i) => { if (f.pose === "walk" && f.dir !== { child1: 1, child2: 1, basket: -1 }[f.id]) assert.ok(b[i].pose !== "walk" || b[i].dir === f.dir); });
  }
});

test("the snowball children keep still in the window while it glides: no pixel to and fro", async () => {
  const src = readFileSync(new URL("../../web/js/game/theme-ui.js", import.meta.url), "utf8");
  assert.match(src, /steadyAt\(fightPlaces\.get\(f\.id\), f\.at\.x, f\.at\.y, \{ x: camX, y: 0, at: \{ x: view\[0\], y: 0 \} \}, f\.pose === "walk"\)/);
  let shakes = 0; const p = {}; let last = null, was = null;
  for (let i = 0; i < 1800; i++) {
    const ms = i * 16.7, cam = 400 + 60 * Math.sin(ms / 900), f = fightAt(ms).folk[0], q = steadyAt(p, f.at.x, f.at.y, { x: cam, y: 0 }, f.pose === "walk"), x = (f.pose === "walk" ? q.x : f.x) - Math.round(cam);
    if (was !== null && f.pose === "walk" && x !== was) { const d = Math.sign(x - was); if (last && last.d === -d && i - last.i <= 6) shakes++; last = { d, i }; }
    was = x;
  }
  assert.ok(shakes <= 3, `${shakes} in 30 s`);
});
