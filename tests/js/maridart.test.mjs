// The Marid in his drawn pictures (prototypes adv_boss_ideas and adv_boss_art; web/js/game/advboss-marid-draw.js): his
// strips, which picture when, his coming and going, and his lamp words. (Its own file: a switch is read once, at the start.)
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { pngPixels } from "./pngpixels.mjs";

globalThis.localStorage = { getItem: (k) => (k === "tamkeenPrototype" ? "1" : null), setItem() {}, removeItem() {} };
let calm = false; globalThis.matchMedia = () => ({ matches: calm });
const puts = [], pen = () => new Proxy({ canvas: { width: 400, height: 400 }, globalAlpha: 1, drawImage: (img, ...a) => puts.push([img && img.file, ...a]) }, { get: (o, k) => (k in o ? o[k] : k === "getImageData" ? () => ({ data: new Uint8ClampedArray(4) }) : k === "measureText" ? () => ({ width: 10 }) : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
globalThis.document = { createElement: () => ({ width: 1, height: 1, getContext: pen }) };
const B = await import("../../web/js/game/bossart.js"), M = await import("../../web/js/game/advboss-marid-draw.js"), S = await import("../../web/js/game/advboss-marid.js");
const { bossDress } = await import("../../web/js/game/advboss-dress.js"), { HIT_R } = await import("../../web/js/game/crowdbattle.js");
const ART = new URL("../../web/game-art/", import.meta.url), read = (f) => pngPixels(fs.readFileSync(new URL(f, ART)));
const FRAMES = { idle: 8, move: 8, warn: 7, attack_bolt: 7, attack_call: 8, attack_rod: 7, tear_rods: 8, hurt: 7, rise: 12 };

test("his strips are cut as the code reads them, a clear edge round every picture for the pale line", () => {
  for (const [n, count] of Object.entries(FRAMES)) {
    const { px, w, h } = read(`boss/marid_lamp/${n}.png`), rows = n === "rise" ? 2 : 6;
    assert.deepEqual([w, h], [M.CELL.w * count, M.CELL.h * rows], n);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3]) { const cx = x % M.CELL.w, cy = y % M.CELL.h; assert.ok(cx > 0 && cy > 0 && cx < M.CELL.w - 1 && cy < M.CELL.h - 1, `${n} ${x},${y}`); }
  }
});
test("his lamp never moves as he turns, and his smoke starts at the hole in its spout", () => {
  for (const n of ["idle", "move", "attack_call", "hurt"]) {
    const { px, w } = read(`boss/marid_lamp/${n}.png`), at = (i, row, x, y) => { const q = ((row * M.CELL.h + y) * w + i * M.CELL.w + x) * 4; return px[q + 3] ? [px[q], px[q + 1], px[q + 2]].join() : ""; };
    const teal = new Set(["11,94,101", "11,138,143", "14,175,155", "48,225,185"]);
    for (let i = 0; i < FRAMES[n]; i++) for (const row of [0, 3]) {
      for (let x = 4; x < 48; x++) for (const y of [108, 112, 120]) assert.equal(!!at(i, row, x, y), !!at(0, 0, x, y), `${n} ${i} row ${row}: the lamp at ${x},${y}`);
      let near = false; for (let y = 86; y < 100; y++) for (let x = M.CELL.at[0] - 9; x <= M.CELL.at[0] + 7; x++) near ||= teal.has(at(i, row, x, y));
      assert.ok(near, `${n} ${i} row ${row}: smoke at the hole`);
    }
  }
});
test("what lands is never wider than what it hurts", () => {
  const wide = (f, w, h, ax) => { const o = read(f); let m = 0; for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) if (o.px[(y * o.w + x) * 4 + 3]) m = Math.max(m, Math.abs((x % w) + 0.5 - ax)); return m; };
  const call = S.STORM_MOVES.find((m) => m.id === "marid_call").zone.r, bolt = S.STORM_MOVES.find((m) => m.id === "marid_bolt").zone.w / 2;
  assert.ok(wide("boss/marid_lamp/burst.png", 48, 48, 24) <= call + HIT_R); assert.ok(wide("boss/marid_lamp/burst_small.png", 28, 28, 14) <= bolt + HIT_R);
  const o = read("boss/marid_lamp/bolt.png"); let m = 0; for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) if (o.px[(y * o.w + x) * 4 + 3]) m = Math.max(m, Math.abs(y + 0.5 - 16)); assert.ok(m <= bolt + HIT_R, `the bolt ${m}`);
});
test("a picture for every moment, in step with the warning; the strike shows only once it has landed", () => {
  const show = { storm: "well", now: 5, came: 0 }, pose = (o, ms = 0, c = false) => M.maridPose({ show, ...o }, ms, c);
  for (const move of S.STORM_MOVES.map((m) => m.id)) {
    const seen = []; for (let u = 0; u < 1; u += 0.02) seen.push(pose({ u, move })); for (let t = 0; t < M.REST_S; t += 0.02) seen.push(pose({ move, since: t }));
    for (const p of seen) assert.ok(p.i < FRAMES[p.strip], `${move} ${p.strip} ${p.i}`);
    assert.equal(pose({ move, since: M.REST_S + 0.1 }).strip, "idle");
  }
  for (let u = 0; u < 0.86; u += 0.05) assert.equal(pose({ u, move: "marid_bolt" }).strip, "warn");
  assert.equal(pose({ move: "marid_bolt", since: 0 }).i, 2);
  assert.equal(new Set([0, 200, 400, 900].map((ms) => pose({}, ms, true).i)).size, 1, "less movement: he keeps still");
  assert.equal(M.maridPose({ show: { ...show, storm: "jolt", back: { at: 5 } } }, 0).strip, "hurt"); assert.equal(M.maridPose({ show: { ...show, pull: { at: 4.5, rods: [] } } }, 0).strip, "tear_rods");
  assert.deepEqual([1, 0.6, 0.5, 0.3, 0.25, 0.01].map((k) => M.wearOf({ hp: k * 650, max: 650 })), [0, 0, 1, 1, 2, 2]);
});
test("his coming and his going: one strip, on and back; the lamp before and after; over before his first attack", () => {
  const A = B.SCENES.marid, on = [], back = [];
  assert.equal(B.sceneFrame(A, {}), 0, "not woken: his lamp");
  for (let t = 0; t < A.in; t += 0.05) on.push(B.sceneFrame(A, { came: 0, now: t })); assert.equal(B.sceneFrame(A, { came: 0, now: A.in }), null);
  for (let t = 0; t <= 1; t += 0.02) back.push(B.sceneFrame(A, { came: 0, now: 50, leaveT: t }));
  on.forEach((k, i) => assert.ok(!i || k >= on[i - 1])); back.forEach((k, i) => assert.ok(!i || k <= back[i - 1])); assert.equal(on[0], 0); assert.equal(on.at(-1), 11); assert.equal(back[0], 11); assert.equal(back.at(-1), 0);
  assert.ok(A.in <= 1.4, "his first attack may start 1.4 s after he comes");
  for (let t = 0; t < A.in; t += 0.05) assert.ok(A.calm.includes(B.sceneFrame(A, { came: 0, now: t }, true)));
});
function screen(have = () => true) {
  const asked = new Set(), want = (f) => { asked.add(f); const n = f.split("/").pop().slice(0, -4); return have(f) ? { file: f, width: (FRAMES[n] || 4) * M.CELL.w, height: 762 } : null; };
  return { asked, D: bossDress({ ctx: pen(), strip: () => null, want }) };
}
const foe = (o = {}, show = {}) => ({ id: 1, boss: "marid", x: 200, y: 200, face: -1, hp: 650, max: 650, act: null, show: { storm: "well", rods: [], back: null, came: 0, now: 5, ...show }, ...o });
test("on the screen: his own pictures, all asked for at once; the row for the way he faces and how worn he is", () => {
  const { asked, D } = screen(), cellOf = (f) => { puts.length = 0; const fr = D.frame(f, 1000); assert.equal(D.picture(f, 1000, fr, 200, 200), M.CELL.tall); const p = puts.find((q) => q[0] && q[0].startsWith("boss/marid_lamp/") && q[4] === M.CELL.h); return [p[0].split("/").pop(), p[1] / M.CELL.w, p[2] / M.CELL.h, p[5], p[6]]; };
  assert.deepEqual(cellOf(foe()).slice(2), [0, 136, 76]); assert.equal(cellOf(foe({ face: 1 }))[2], 3); assert.equal(cellOf(foe({ face: 1, hp: 100 }))[2], 5); assert.equal(cellOf(foe({ hp: 300 }))[2], 1);
  for (const f of B.bossArtFiles("marid").filter((q) => !/burst|sky|bolt\.png|dust/.test(q))) assert.ok(asked.has(f), f);
  assert.deepEqual(cellOf(foe({}, { came: undefined })).slice(0, 3), ["rise.png", 0, 0]);
  const gone = foe({ leaving: true, leaveT: 1 }), fr = D.falls(gone, 1000); assert.ok(fr.own && fr.i === 0);
  D.fx({ adv: { foes: [foe()] }, zones: S.STORM_MOVES.map((m, i) => ({ id: i, foe: 1, move: m.id, kind: "line", x: 220, y: 230, dx: 1, dy: 0, len: 90, r: 21, t: 1.5, warn: 1.4, landed: true })) }, 1000);
  assert.deepEqual(B.bossArtFiles("marid").filter((f) => !asked.has(f)), []);
});
test("his pictures are asked for as his area opens, and in no other", () => {
  const seen = (area) => { const { asked, D } = screen(); D.ground({ adv: { area, foes: [] } }, 0); return [...asked].filter((f) => f.includes("marid_lamp")).length; };
  assert.equal(seen("storm"), B.bossArtFiles("marid").length); assert.equal(seen("willow"), 0);
});
test("till his pictures are in he is drawn as before", () => {
  const { D } = screen((f) => !f.includes("marid_lamp")), fr = D.frame(foe({ act: { move: "marid_throw", t: 0.5, warnEnd: 1.4 } }), 1000);
  assert.ok(fr && !fr.own && fr.name === "throw");
});
test("a lamp, not a bottle: no word of his shown with the switch on says bottle, cork or stopper", async () => {
  const { BOSS_MOVES } = await import("../../web/js/game/raid.js"), V = await import("../../web/js/game/raidvariants.js"), { ITEMS } = await import("../../web/js/game/advitems.js"), bad = /bottle|stopper|cork/i;
  const ids = ["crackle", "spilled_words", "stopper_slam", "bottled_storm", "bottle_grid", "bottle_undertow", "storm_stripes", "spilled_spiral", "chain_lightning"], said = [];
  for (const id of ids) { const m = Array.isArray(BOSS_MOVES) ? BOSS_MOVES.find((q) => q.id === id) : BOSS_MOVES[id]; assert.ok(m, id); said.push(m.name, m.text); }
  said.push(...Object.values(V.TRICK_TEXT.bottle), ...S.STORM_MOVES.flatMap((m) => [m.name, m.text]));
  const lid = Array.isArray(ITEMS) ? ITEMS.find((q) => q.id === "marid_stopper") : ITEMS.marid_stopper; said.push(lid.name, lid.lore);
  for (const s of said) assert.ok(typeof s === "string" && !bad.test(s), s);
});
