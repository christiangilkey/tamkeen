// The drawn pictures of the bosses built from parts (prototype adv_boss_art; web/js/game/bossart.js): the files, the gate,
// the colours, that no attack's picture is wider than what it hurts, and what the screen asks for with the switch off.
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { pngPixels } from "./pngpixels.mjs";

const kept = new Map();
globalThis.localStorage = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
const B = await import("../../web/js/game/bossart.js");
const { artSwitches, artWaits } = await import("../../web/js/game/artgate.js");
const { PROTOTYPES } = await import("../../web/js/prototype.js");
const { STRIPS, WITNESS, WITNESS_DRAWN } = await import("../../web/js/game/advboss-witness.js");
const { BOSS_FOE_MOVES } = await import("../../web/js/game/advboss-moves.js");
const { STORM_MOVES } = await import("../../web/js/game/advboss-marid.js");
const { HEAR_MOVES } = await import("../../web/js/game/advboss-mumbler.js");
const { HALVES_MOVES } = await import("../../web/js/game/advboss-nasnas.js");
const { JUNK_MOVES } = await import("../../web/js/game/advboss-static.js");
const { FOE_MOVES } = await import("../../web/js/game/advfoemoves.js");
const { HIT_R } = await import("../../web/js/game/crowdbattle.js");
const { newRig, stepRig } = await import("../../web/js/game/bossrig.js");
const { BOSS_GROUND } = await import("../../web/js/game/groundwarn.js");

const ART = new URL("../../web/game-art/", import.meta.url), read = (f) => pngPixels(fs.readFileSync(new URL(f, ART)));

test("every file is there, is listed, waits for its switch, and has only the palette's colours", () => {
  assert.equal(ON.adv_boss_art, true);
  const listed = B.bossArtFiles(), there = Object.values(B.BOSS_ART).flatMap(({ dir }) => fs.readdirSync(new URL(dir, ART), { recursive: true }).map((f) => dir + String(f).replaceAll("\\", "/")).filter((f) => f.endsWith(".png")));
  assert.deepEqual(there.sort(), [...listed].sort());
  const pal = new Set(fs.readFileSync(new URL("../../game/palette-resurrect64.gpl", import.meta.url), "utf8").split(/\r?\n/).map((l) => l.match(/^\s*(\d+)\s+(\d+)\s+(\d+)/)).filter(Boolean).map((m) => `${+m[1]},${+m[2]},${+m[3]}`));
  for (const f of listed) {
    assert.deepEqual(artSwitches(f), f === "boss/papyrus_serpent/stand.png" || /^boss\/(marid_lamp|ifrit_mane|silat_willow)\//.test(f) ? ["adv_boss_art", "raid_boss_art"] : ["adv_boss_art"], f); assert.ok(artWaits(f), f);
    const { px } = read(f); for (let i = 0; i < px.length; i += 4) if (px[i + 3]) assert.ok(px[i + 3] === 255 && pal.has(`${px[i]},${px[i + 1]},${px[i + 2]}`), f);
  }
});
test("the strips are cut as the code reads them", () => {
  const frames = { block_head: 5, block_chest: 2, limb_foot: 3 };
  for (const [part, S] of Object.entries(STRIPS)) { const f = `boss/stone_witness/parts/${part}.png`; if (!B.hasArt(f)) continue; const l = `boss/stone_witness/parts/${part}_lit.png`; if (B.hasArt(l)) { const o = read(l); assert.deepEqual([o.w, o.h], [S.cell * 5, S.cell], l); } const { w, h } = read(f); assert.deepEqual([w, h], [S.cell * (S.n || frames[part] || 1), S.cell], part); }
  for (const A of [...Object.values(B.ATTACK_ART), ...Object.values(B.TRAIL_ART)]) { const { w, h } = read(A.file), n = Math.max(...A.frames, ...(A.falls || [])) + 1; assert.deepEqual([w, h], [A.w * n, A.h * (A.rows || 1)], A.file); }
});
test("an attack's picture is never wider than the place it hurts, and starts and ends with the hit", () => {
  for (const [id, A] of Object.entries(B.ATTACK_ART)) {
    const { px, w } = read(A.file), radii = id === "witness_rocks" ? [21, 18, 14] : id === "spark_spits" ? [20, 20, 20] : [[...BOSS_FOE_MOVES, ...STORM_MOVES, ...HEAR_MOVES, ...HALVES_MOVES, ...JUNK_MOVES, ...FOE_MOVES].find((m) => m.id === id).zone.r];
    radii.forEach((r, row) => { for (const i of A.frames) for (let y = 0; y < A.h; y++) for (let x = 0; x < A.w; x++) if (px[((row * A.h + y) * w + i * A.w + x) * 4 + 3]) assert.ok(Math.abs(x + 0.5 - A.at[0]) <= r + HIT_R + 1, `${id} row ${row} frame ${i}: ${x - A.at[0]} from its middle, it hurts to ${r + HIT_R}`); });
    assert.equal(B.frameAt(A, 0), A.frames[0]); assert.equal(B.frameAt(A, 0.999), A.frames.at(-1));
    assert.equal(new Set([0, 0.3, 0.6, 0.99].map((k) => B.frameAt(A, k, true))).size, 1, "less movement: one still picture");
  }
});
test("a big body that is hit goes one step lighter, once, in its own colours, its outline as it was", () => {
  assert.ok(B.lightAt(0) && !B.lightAt(200) && !B.lightAt(-1));
  const pal = fs.readFileSync(new URL("../../game/palette-resurrect64.gpl", import.meta.url), "utf8").split(/\r?\n/).map((l) => l.match(/^\s*(\d+)\s+(\d+)\s+(\d+)/)).filter(Boolean).map((m) => m.slice(1, 4).map((v) => (+v).toString(16).padStart(2, "0")).join(""));
  const sum = (h) => [0, 2, 4].reduce((n, k) => n + parseInt(h.slice(k, k + 2), 16), 0);
  for (const [a, b] of Object.entries(B.LIGHTER)) assert.ok(pal.includes(a) && pal.includes(b) && sum(b) > sum(a), a);
  assert.deepEqual([...B.lighten(new Uint8ClampedArray([0x9e, 0x45, 0x39, 255, 0x2e, 0x22, 0x2f, 255, 0x9e, 0x45, 0x39, 0]))], [0xcd, 0x68, 0x3d, 255, 0x2e, 0x22, 0x2f, 255, 0x9e, 0x45, 0x39, 0]);
  assert.ok(B.HIT_GAP >= 1000);
});
test("its body for the drawn parts: the same joints and poses, only the folded limbs further out; the stand-in's as before", () => {
  assert.equal(WITNESS_DRAWN.poses, WITNESS.poses); assert.equal(WITNESS.foldOut, undefined);
  const feet = (def) => { const r = newRig(def, { x: 0, y: 0, pose: "statue" }); for (let i = 0; i < 60; i++) stepRig(r, { x: 0, y: 0, pose: "statue" }, 1 / 60); return Object.fromEntries(Object.entries(r.limbs).map(([k, l]) => [k, Math.round(l.x)])); };
  assert.deepEqual(feet(WITNESS), { bl: -25, br: 25, fl: -27, fr: 27 }); assert.deepEqual(feet(WITNESS_DRAWN), { bl: -31, br: 31, fl: -33, fr: 33 });
});
test("a stone of his court goes see-through in front of the player and of a warning, and only then", () => {
  const t = { x: 100, y: 100 }, z = { kind: "circle", x: 100, y: 80, r: 20, landed: false };
  assert.ok(B.hides(t, 56, 42, { x: 100, y: 80 })); assert.ok(!B.hides(t, 56, 42, { x: 100, y: 110 })); assert.ok(!B.hides(t, 56, 42, { x: 180, y: 80 }));
  assert.ok(B.hides(t, 56, 42, null, [z])); assert.ok(!B.hides(t, 56, 42, null, [{ ...z, landed: true }])); assert.ok(!B.hides(t, 56, 42, null, [{ ...z, x: 160 }]));
  assert.ok(B.hides(t, 56, 42, null, [{ kind: "line", x: 0, y: 80, dx: 1, dy: 0, len: 200, w: 24 }])); assert.ok(!B.hides(t, 56, 42, null, [{ kind: "line", x: 0, y: 130, dx: 1, dy: 0, len: 200, w: 24 }]));
});
test("every attack of his warns on the ground too", () => { for (const m of [...BOSS_FOE_MOVES, ...STORM_MOVES, ...HEAR_MOVES, ...HALVES_MOVES, ...JUNK_MOVES]) assert.ok(m.id in BOSS_GROUND, m.id); });

/** One battle's drawer with every picture there, writing down the files it asks for. */
async function drawn() {
  const asked = new Set(), ctx = new Proxy({ canvas: { width: 400, height: 400 }, globalAlpha: 1 }, { get: (o, k) => (k in o ? o[k] : k === "getTransform" ? () => ({ a: 1, d: 1, e: 0, f: 0 }) : k === "createImageData" ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === "measureText" ? () => ({ width: 10 }) : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
  globalThis.document = { createElement: () => ({ width: 1, height: 1, getContext: () => ctx }) }; globalThis.matchMedia = () => ({ matches: false });
  const { rigDrawer } = await import(`../../web/js/game/advboss-draw.js`);
  const D = rigDrawer({ ctx, want: (f) => { asked.add(f); return null; } });
  const f = { id: 1, x: 100, y: 100, face: 1, hurt: true, act: null, show: { rig: "witness", pose: null, still: ["br"], disc: true, now: 5 } }, zones = BOSS_FOE_MOVES.map((m, i) => ({ id: i, foe: 1, move: m.id, kind: "circle", x: 90, y: 120, r: 20, t: 1.1, warn: 1, landed: true, element: "stone", dx: 1, dy: 0, half: 1 }));
  for (let i = 0; i < 5; i++) { D.foe(f, 1000 + i * 30, { zones, me: { x: 60, y: 120 } }); D.fx({ zones, adv: { foes: [f], things: [] } }, 1000 + i * 30); }
  D.thing({ kind: "sleeping_boss" }).draw(ctx, { id: 3, x: 50, y: 50 }, 1000);
  return [...asked];
}
test("switched off: not one of his pictures is asked for", async () => { assert.deepEqual((await drawn()).filter((f) => f.startsWith("boss/")), []); });
test("switched off: his court's floor and the Marid's words and drawing are today's", async () => {
  assert.equal((await import("../../web/js/game/advcanyon-draw.js")).COURT_CALM, null);
  assert.equal((await import("../../web/js/game/lampwords.js")).LAMP, false);
  const { BOSS_MOVES } = await import("../../web/js/game/raid.js"), { TRICK_TEXT } = await import("../../web/js/game/raidvariants.js"), { ITEMS } = await import("../../web/js/game/advitems.js");
  const move = (id) => (Array.isArray(BOSS_MOVES) ? BOSS_MOVES.find((m) => m.id === id) : BOSS_MOVES[id]).name, lid = Array.isArray(ITEMS) ? ITEMS.find((q) => q.id === "marid_stopper") : ITEMS.marid_stopper;
  assert.deepEqual(["stopper_slam", "bottled_storm", "bottle_grid", "bottle_undertow"].map(move), ["Stopper Slam", "Bottled Storm", "Bottle Grid", "Bottle Undertow"]);
  assert.deepEqual([TRICK_TEXT.bottle.who, lid.name], ["Seal the bottle", "Marid stopper"]);
});
test("switched off: his bottle and its stopper are asked for by their old names; each has a lamp of the same size waiting", async () => {
  const { shownFile } = await import("../../web/js/game/artgate.js"); assert.equal(Object.keys(B.LAMP_FOR).length, 6);
  for (const [old, now] of Object.entries(B.LAMP_FOR)) { assert.equal(shownFile(old), old); const a = read(old), b = read(now); assert.deepEqual([b.w, b.h], [a.w, a.h], now); }
});
