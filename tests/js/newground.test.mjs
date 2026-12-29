// The new ground everywhere (prototype new_ground; the owner, 2026-12-28: "raids, the paper snake's place and other areas
// still show the grid"): groundrules.js, landlook.js, newprops.js groundDecals. Drawing only, the same in any pieces.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as BM from "../../web/js/game/battlemap.js";
import * as SG from "../../web/js/game/softground.js";
import * as NP from "../../web/js/game/newprops.js";
import * as NW from "../../web/js/game/newwater.js";
import { HOME, clearHome, landOf } from "../../web/js/game/landlook.js";
import { COTTAGE, yardMap } from "../../web/js/game/yard.js";
import { farmMap } from "../../web/js/game/farmmap.js";
import { SPOTS, spotMap } from "../../web/js/game/pondscenes.js";
import { newLookAt } from "../../web/js/game/pondwater.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

globalThis.document ??= { createElement: () => ({ getContext: () => ({}) }) };
const art = (f) => new URL(`../../web/game-art/${f}`, import.meta.url), src = (f) => fs.readFileSync(new URL(`../../web/js/game/${f}`, import.meta.url), "utf8");
const size = (f) => { const b = fs.readFileSync(art(f)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
const on = (f) => { const p = PROTOTYPES.new_ground; p.released = true; try { return f(); } finally { p.released = false; } };
const THEMES = Object.keys(BM.THEMES || {}).length ? Object.keys(BM.THEMES) : ["meadow", "desert", "snow", "beach", "forest", "swamp", "cave", "volcano", "village", "ruins", "night", "dungeon", "fortress"];
const pal = [...SG.PALETTE];
const pictures = (plan) => { const tex = {}; [...SG.needs(plan), ...SG.extras(plan), SG.BITS].forEach((id, k) => { const bits = id === SG.BITS, moves = !bits && !SG.surfacesOf(id) && BM.TERRAIN[id] && BM.TERRAIN[id].anim, w = bits ? 256 : 64, h = bits ? 48 : moves ? 64 : 16, data = new Uint8ClampedArray(w * h * 4); for (let i = 0; i < w * h; i++) { const c = pal[(k * 7 + (i % 11 ? 0 : 1 + (i % 3))) % pal.length]; data.set([c >> 16, (c >> 8) & 255, c & 255, bits && i % 3 ? 0 : 255], i * 4); } const im = { width: w, height: h, data }; tex[id] = bits ? im : SG.texture(id, moves ? { fill: im, anim: im } : { fill: im }); });
  const g = { width: 8, height: 8, data: new Uint8ClampedArray(256).fill(255) }; tex[SG.TALL] = Array(6).fill(g); return tex; };

test("off by itself, and the rules never hear of it", () => {
  assert.equal(PROTOTYPES.new_ground.released, false); assert.equal(NP.pieceOf("table"), null);
  for (const id of Object.keys(SPOTS)) assert.equal(newLookAt(id), false, id);
  for (const f of ["battlemap.js", "advbattle.js", "livebattle.js", "advareas.js", "yard.js", "farmmap.js", "pondscenes.js", "snowmap.js", "raid.js"]) assert.doesNotMatch(src(f), /groundrules|landlook|new_ground|newprops/, f);
  assert.match(src("habitat.js"), /if \(newLand\(\) && !inHall\(\) && drawLand\(now\)\) return;/);
});

test("in every battle theme: the map untouched, every picture there, the same in any pieces", () => {
  for (const theme of THEMES) {
    const m = BM.generateMap(77, { theme }), before = JSON.stringify([m.tiles, m.under, m.props, m.decals]), plan = SG.softPlan(m, BM, true), tex = pictures(plan);
    for (const id of [...SG.needs(plan), ...SG.extras(plan)]) for (const f of SG.surfacesOf(id, SG.isCave(m)) || []) assert.ok(fs.existsSync(art(f)), f);
    const whole = SG.paint(plan, tex, 128, 128, 256, 128, 0);
    for (const px of [0, 128]) { const part = SG.paint(plan, tex, 128 + px, 128, 128, 128, 0); let bad = 0; for (let y = 0; y < 128; y++) for (let i = 0; i < 512; i++) if (part[y * 512 + i] !== whole[(y * 256 + px) * 4 + i]) bad++; assert.equal(bad, 0, `${theme}: piece at ${px}`); }
    assert.equal(JSON.stringify([m.tiles, m.under, m.props, m.decals]), before, theme);
  }
});

test("rock by place: natural walls in the caves, built ones in dungeon, fort and ruins", () => {
  for (const [theme, wild] of [["cave", true], ["dungeon", false], ["fortress", false]]) { const m = BM.generateMap(5, { theme }), plan = SG.softPlan({ ...m, tiles: m.tiles.map((t, i) => (i % 9 ? t : "dungeon_wall")) }, BM, true); assert.equal(plan.ids.includes("cave_rock"), wild, theme); }
});

test("flower beds and mushroom groups lie only where a small thing lay, never moved, and the choice is settled", () => on(() => {
  let n = 0;
  for (const theme of ["meadow", "forest", "village"]) { const m = BM.generateMap(9, { theme }), a = NP.groundDecals(m), b = NP.groundDecals(m); assert.deepEqual([...a], [...b]); for (const [d, q] of a) { assert.ok(m.decals.includes(d)); if (q) { n++; assert.ok(fs.existsSync(art(q.file)), q.file); assert.notEqual(BM.KIND ? BM.KIND[m.tiles[(d.y >> 4) * m.cols + (d.x >> 4)]] : "", "built"); } } }
  assert.ok(n > 3, `${n}`);
}));

test("the shallow-to-deep step has its numbers in one place", () => {
  assert.equal(NW.STEP_DOWN, NW.STEPS.line, "the softer step waits for the owner's yes");
  assert.ok(NW.STEPS.soft && NW.STEPS.soft !== NW.STEPS.line);
});

test("the yard, the village and the farm: pictures there, the map untouched; the cottage on its old footprint and door", () => on(() => {
  for (const m of [yardMap(), farmMap(4, 3)]) { const before = JSON.stringify(m), L = landOf({ map: m, want: () => null }); for (const f of L.files()) assert.ok(fs.existsSync(art(f)), f); assert.equal(JSON.stringify(m), before); }
  const m = yardMap(), was = JSON.stringify(m), c = clearHome(m, COTTAGE); assert.equal(JSON.stringify(m), was); assert.ok(!c.tiles.slice(0, m.cols * 4).some((t, i) => i % m.cols < 8 && ["house_wall", "wood_floor"].includes(t)));
  assert.deepEqual(size(HOME.file), [HOME.w, HOME.h]); assert.deepEqual(size(HOME.snow), [HOME.w, HOME.h]); assert.equal(HOME.y + HOME.h, HOME.foot); assert.equal(HOME.x + 52, COTTAGE.door.tx * 16 + 8);
  for (const id of Object.keys(SPOTS)) { assert.ok(newLookAt(id)); const plan = SG.softPlan(spotMap(id), BM, true); for (const t of SG.needs(plan)) for (const f of SG.surfacesOf(t, false) || []) assert.ok(fs.existsSync(art(f)), f); }
}));
