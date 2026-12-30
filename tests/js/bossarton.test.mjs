// El Testigo with his drawn pictures switched on (prototype adv_boss_art): every pose, attack and moment is drawn from the
// files and asks for no others. (A test of its own: the switch is read once, as the game opens.)
import { test } from "node:test";
import assert from "node:assert/strict";

const { newRig, stepTo } = await import("../../web/js/game/bossrig.js");
const { WITNESS_DRAWN } = await import("../../web/js/game/advboss-witness.js");
const kept = new Map([["tamkeenPrototype", "1"]]);
globalThis.localStorage = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem() {}, removeItem() {} };
globalThis.matchMedia = () => ({ matches: false });
const puts = [], ctx = new Proxy({ canvas: { width: 400, height: 400 }, globalAlpha: 1, drawImage: (img, ...a) => puts.push([img && img.file, ...a]) }, { get: (o, k) => (k in o ? o[k] : k === "createImageData" ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === "measureText" ? () => ({ width: 10 }) : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
globalThis.document = { createElement: () => ({ width: 1, height: 1, getContext: () => ({ ...{ globalCompositeOperation: "", fillStyle: "" }, drawImage() {}, fillRect() {}, putImageData() {}, createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) }) }) };
const { rigDrawer } = await import("../../web/js/game/advboss-draw.js");
const { bossArtFiles, hasArt } = await import("../../web/js/game/bossart.js");
const { BOSS_FOE_MOVES } = await import("../../web/js/game/advboss-moves.js");
const asked = new Set(), want = (f) => { asked.add(f); return { file: f, width: 1440, height: 96 }; };
const D = rigDrawer({ ctx, want });
const files = () => puts.map((p) => p[0]).filter(Boolean);
const run = (show, act, zones, id, n = 40) => { const seen = []; for (let i = 0; i < n; i++) { puts.length = 0; const T = i / n, f = { id, x: 100, y: 100, face: 1, hurt: i === 5, act: act ? { move: act, t: T, warnEnd: 0.7 } : null, show: { rig: "witness", pose: null, limb: null, still: [], stuck: null, disc: true, now: T, t: T, ...show } }; const v = { zones: zones(T), me: { x: 60, y: 130 }, adv: { foes: [f], things: [] } }; D.foe(f, 1000 + i * 33, v); D.fx(v, 1000 + i * 33); seen.push([...puts]); } return seen; };
const cellOf = (frame, part) => frame.filter((p) => p[0] === `boss/stone_witness/parts/${part}.png` && p.length > 5).map((p) => p[1] / p[3]);

test("each attack is drawn with its own picture; nothing outside the list is asked for", () => {
  let id = 0;
  for (const m of BOSS_FOE_MOVES.filter((q) => q.id !== "witness_disc_back")) {
    const kind = m.zone.kind === "row" ? "circle" : m.zone.kind, seen = run({ roll: m.id === "witness_disc" ? { x: 80, y: 100, turn: 1 } : null }, m.id === "witness_crack" ? null : m.id, (T) => [{ id: 1, foe: id, move: m.id, kind, x: 90, y: 130, dx: 1, dy: 0, half: 1, r: 20, len: 200, w: 24, t: T * 1.4, warn: 1, landed: T * 1.4 >= 1, element: "stone", flight: { ux: 1, uy: 0, i: 2 } }], ++id).flat().map((p) => p[0]);
    const pic = { witness_stamp: "stamp_burst", witness_crack: "crack", witness_sweep: "sweep_dust", witness_disc: "disc_dust", witness_rocks: "steps" }[m.id];
    assert.ok(seen.includes(`boss/stone_witness/${pic}.png`), m.id);
  }
  run({ still: ["br", "bl", "fr", "fl"], foldAt: 0 }, null, () => [], 40); run({ pose: "wake" }, null, () => [], 41);
  D.thing({ kind: "sleeping_boss" }).draw(ctx, { id: 3, x: 50, y: 50 }, 1000);
  for (const [t, cell] of [[{ secret: true }, 0], [{}, 1], [{ secret: true, heard: true, word: "agua" }, 2]]) { puts.length = 0; D.thing({ kind: "stone", look: "limb", slab: true }).draw(ctx, { x: 50, y: 50, ...t }, 1000, 1, null); assert.deepEqual(puts[0], ["boss/stone_witness/court_stone.png", cell * 64, 0, 64, 42, 18, 9, 64, 42]); }
  D.thing({ kind: "stone", look: "limb" }).draw(ctx, { x: 50, y: 50, hand: true }, 1000);
  for (const f of asked) if (f.startsWith("boss/")) assert.ok(hasArt(f), f);
  assert.deepEqual(bossArtFiles("witness").filter((f) => !asked.has(f)), []);
});
test("the disc leaves his chest for his hand before he bowls it; his hand is sunk while it is stuck; his head is bowed at the end", () => {
  const none = () => [], bowl = run({}, "witness_disc", none, 20);
  assert.equal(cellOf(bowl[2], "block_chest")[0], 0); assert.equal(cellOf(bowl[20], "block_chest")[0], 1); assert.ok(bowl[20].some((p) => p[0] === "boss/stone_witness/disc.png"));
  assert.ok(cellOf(run({ stuck: { limb: "fr", x: 130, y: 120 } }, null, none, 21)[30], "limb_foot").includes(2));
  assert.equal(cellOf(run({ pose: "bow", still: ["br", "bl", "fr", "fl"] }, null, none, 22)[30], "block_head")[0], 4);
  assert.ok([1, 2, 3].includes(cellOf(run({}, null, none, 23)[30], "block_head")[0]));
});
test("a front limb folded away lies behind his head", () => {
  const f = run({ still: ["br", "bl", "fr", "fl"], pose: "bow" }, null, () => [], 30)[39].map((p) => p[0] && p[0].split("/").pop()), head = f.indexOf("block_head.png");
  assert.ok(head > 0 && f.lastIndexOf("limb_upper_lit.png") < head && f.indexOf("block_cap.png") > head && f.indexOf("block_chest.png") < f.lastIndexOf("limb_upper_lit.png"));
});
test("a limb whose words were read fills with gold from the end up, once, and stays; dust once as it folds and as he wakes", () => {
  const seen = run({ still: ["br", "bl", "fr"], foldAt: 0 }, null, () => [], 50, 60).map((fr) => (fr.find((p) => p[0] === "boss/stone_witness/parts/limb_upper_lit.png") || [0, null])[1]).filter((x) => x != null).map((x) => x / 96);
  assert.ok(seen.length > 10 && seen.at(-1) === 4); seen.forEach((k, i) => assert.ok(!i || k >= seen[i - 1], "only ever brighter"));
  const of = (f) => f.flat().map((p) => p[0]);
  assert.ok(of(run({ still: ["br"], foldAt: 0.1 }, null, () => [], 51)).includes("boss/stone_witness/fold_dust.png"));
  assert.ok(of(run({ pose: "wake" }, null, () => [], 52)).includes("boss/stone_witness/wake_dust.png"));
});
test("a limb at the back turns to stone where it stands, beside him: folded away he would hide it; a pillar again, all four are folded", () => {
  const rig = (pose) => { const r = newRig(WITNESS_DRAWN, { x: 0, y: 0, pose: "stand" }); for (let i = 1; i < 90; i++) stepTo(r, i / 30, { x: 0, y: 0, pose, show: { still: ["br", "fr"] } }); return r.limbs; };
  const up = rig("stand");
  assert.equal(up.br.fold, 0); assert.equal(up.fr.fold, 1); assert.ok(up.br.x > 50);
  assert.equal(rig("rest").br.fold, 1);
});
