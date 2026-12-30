// Adventure's new water (prototype adv_new_water; newwater.js the look, softwater.js the maps; the owner chose the look on
// 2026-12-28). It only draws. Light water is where one can walk and deep blue is where one can't, the line between them on
// the real rule; every pixel is one of the game's 68 colours; the loop closes; the same map gives the same pixels in any
// pieces; and the module works from a plain mask, for the fishing spots, the farm and the village later.
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as AB from "../../web/js/game/advbattle.js";
import * as battlemap from "../../web/js/game/battlemap.js";
import * as SG from "../../web/js/game/softground.js";
import * as NW from "../../web/js/game/newwater.js";
import * as SW from "../../web/js/game/softwater.js";
import { AREAS } from "../../web/js/game/advareas.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const T = 16, src = (f) => readFileSync(new URL(`../../web/js/game/${f}`, import.meta.url), "utf8");
const NEW = { jump: true, high: true, floors: true, moments: true, levelArt: true, looks: true };
const area = (id, seed, o = {}) => AB.newArea({ area: id, team: fighters(null, wildTeam(rng(seed), 3)), cards: 0, ask: () => null, rand: rng(seed + 1), seed, auto: false, ...o,
  run: { v: 1, seed, level: 1, area: id, seen: [id], cleared: 0, minutes: 0, letters: 0, items: {}, relic: null, cards: 0, beaten: {}, hp: [], loop: 0 } });
const world = (map, o = {}) => { const plan = SG.softPlan(map, battlemap); return SW.worldOf({ map, BM: battlemap, plan, tex: {}, ...o }); };
/** The 256 x 256 px round the most mixed water of a map: its corner. */
function wettest(w) { let best = [0, 0], bs = -1; for (let y = 0; y + 256 <= w.h; y += 128) for (let x = 0; x + 256 <= w.w; x += 128) { let a = 0, b = 0; for (let j = 8; j < 256; j += 16) for (let i = 8; i < 256; i += 16) { const q = w.kinds[w.codes(x + i, y + j, 1, 1)[0]].water; if (q && q.deep) a++; else if (q) b++; } const s = Math.min(a, 60) + Math.min(b, 60); if (s > bs) { bs = s; best = [x, y]; } } return best; }
const DEEP = new Set(["484a77", "4d65b4", "4d9be6"]), name = (k) => NW.COLOURS[(k & 127) - 1].toString(16).padStart(6, "0");

test("a hidden switch that needs the soft ground; the rules never hear of the picture", () => {
  assert.equal(ON.adv_new_water, true);
  assert.match(src("livebattle-ui.js"), /water: WATERG \? \{/); assert.match(src("livebattle-ui.js"), /WATERG = SOFTG && \(NEWGROUND \|\| feature\("adv_new_water"\)\)/);
  assert.match(src("softground.js"), /const AQUA = water \? waterLayer\(/);
  for (const f of ["advbattle.js", "battlemap.js", "advhazards.js", "livebattle.js", "advareas.js"]) assert.doesNotMatch(src(f), /newwater|softwater/, f);
  assert.doesNotMatch(src("newwater.js"), /^import /m, "the module stands on its own");
});

test("its colours are the game's 68, in the palette file's own words", () => {
  assert.equal(NW.COLOURS.length, 68); for (const c of NW.COLOURS) assert.ok(SG.PALETTE.has(c), c.toString(16));
  for (const r of Object.values(NW.RAMPS)) for (const k of [...r.beach, ...r.bank, ...r.deep, r.edge]) assert.ok(k >= 1 && k <= 68);
});

test("every kind of water a map can have is known here", () => {
  for (const id of Object.keys(battlemap.TERRAIN)) if (SG.famOf(id) === "water") assert.ok(NW.WATERS[id], id);
});

test("every area, today's levels and the hidden ones: light is where one walks, deep blue where one can't, within some 5 px of the real tiles", () => {
  let most = 0;
  for (const id of Object.keys(AREAS)) for (const o of [{}, NEW]) {
    const m = area(id, 9, o).map, before = JSON.stringify([m.tiles, m.under]), w = world(m), [x0, y0] = wettest(w), S = 256, code = w.codes(x0, y0, S, S);
    const low = w.plan.low, deepTile = (x, y) => { const k = low[Math.max(0, Math.min(m.rows - 1, y)) * m.cols + Math.max(0, Math.min(m.cols - 1, x))]; return k !== 255 && SG.famOf(w.plan.ids[k]) === "water" && battlemap.TERRAIN[w.plan.ids[k]].walk === false; }; // (under a bridge: the water it crosses)
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const X = x0 + x, Y = y0 + y, tx = X >> 4, ty = Y >> 4, q = w.kinds[code[y * S + x]].water; if (w.plan.low[ty * m.cols + tx] === 255) continue;
      const is = !!(q && q.deep), real = deepTile(tx, ty); if (is === real) continue;
      let near = 99; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (deepTile(tx + i, ty + j) === is) near = Math.min(near, Math.hypot(i < 0 ? (X & 15) + 1 : i > 0 ? 16 - (X & 15) : 0, j < 0 ? (Y & 15) + 1 : j > 0 ? 16 - (Y & 15) : 0));
      most = Math.max(most, near); if (near > 5.5) assert.fail(`${id}: ${is ? "deep" : "light"} water drawn ${near.toFixed(1)} px off at ${X}, ${Y}`);
    }
    assert.equal(JSON.stringify([m.tiles, m.under]), before, id);
  }
  assert.ok(most > 0);
});

test("the deep tones lie only on deep water, the shallow ones never look like it", () => {
  const w = world(area("shore", 8).map), [x0, y0] = wettest(w), p = NW.finish(NW.bake(w, x0, y0, 256, 256)), code = w.codes(x0, y0, 256, 256), N = p.rows * p.w; let deep = 0, light = 0;
  for (let t = 0; t < p.n; t++) for (let i = 0; i < N; i++) { const k = p.data[t * N + i]; if (!k) continue; const q = w.kinds[code[p.top * p.w + i]].water; if (!q) continue; if (q.deep) deep++; else { light++; assert.ok(!DEEP.has(name(k)), name(k)); } }
  assert.ok(deep > 20000 && light > 20000);
});

test("16 frames that close: the step from the last to the first is no bigger than the others", () => {
  for (const id of ["shore", "willow"]) {
    const w = world(area(id, 8).map), [x0, y0] = wettest(w), p = NW.finish(NW.bake(w, x0, y0, 256, 256)), N = p.rows * p.w, diff = [];
    assert.equal(p.n, 16); for (let t = 0; t < 16; t++) { let d = 0; const u = ((t + 1) % 16) * N; for (let i = 0; i < N; i++) if (p.data[t * N + i] !== p.data[u + i]) d++; diff.push(d); }
    const rest = diff.slice(0, 15), top = Math.max(...rest); assert.ok(diff[15] <= top * 1.1, `${id}: ${diff}`); assert.ok(Math.min(...diff) > 0);
    assert.ok(top < N * 0.35, "nothing flashes: at most a third of the pixels change at a step");
  }
});

test("the same pixels in one piece or in many, and on every run", () => {
  for (const id of ["shore", "willow"]) {
    const w = world(area(id, 8).map), [x0, y0] = wettest(w), at = (p, x, y, t) => { if (!p) return 0; const r = y - p.y0 - p.top; return r < 0 || r >= p.rows ? 0 : p.data[(t * p.rows + r) * p.w + x - p.x0]; };
    const whole = NW.finish(NW.bake(w, x0, y0, 256, 256)), parts = [0, 1, 2, 3].map((k) => NW.finish(NW.bake(w, x0 + (k & 1) * 128, y0 + (k >> 1) * 128, 128, 128)));
    let off = 0; for (const t of [0, 7]) for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) if (at(whole, x0 + x, y0 + y, t) !== at(parts[(x >> 7) + 2 * (y >> 7)], x0 + x, y0 + y, t)) off++;
    assert.equal(off, 0, id);
  }
});

test("less movement: one still frame, with the foam and the line of light in it", () => {
  const w = world(area("shore", 8).map, { rain: true }), [x0, y0] = wettest(w), p = NW.finish(NW.bake(w, x0, y0, 256, 256, null, null, 1)); assert.equal(p.n, 1); assert.equal(p.data.length, p.rows * p.w);
  assert.ok(p.data.some((k) => k === NW.WHITE)); assert.ok(p.data.some((k) => k & 128 && name(k) === "8ff8e2"));
});

test("a plain mask is enough (the fishing spots, the farm, the village later)", () => {
  const w = 160, h = 120, mask = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = Math.hypot(x - 80, (y - 60) * 1.4); mask[y * w + x] = d < 34 ? 2 : d < 66 ? 1 : 0; }
  const p = NW.finish(NW.bake(NW.maskWorld({ w, h, mask }), 0, 0, w, h)), N = p.rows * w, seen = new Set(); for (let i = 0; i < N; i++) { const k = p.data[i], m = mask[p.top * w + i]; assert.equal(k > 0, m > 0); if (k) seen.add(name(k)); }
  for (const c of ["4d65b4", "0eaf9b", "ffffff", "8ff8e2"]) assert.ok(seen.has(c), c);
});

test("built floors at the water's edge are worn round too, and a wall stays a wall", () => {
  const m = area("dungeon", 9, NEW).map, plan = SG.softPlan(m, battlemap), sp = SW.shorePlan(m, battlemap, plan); assert.equal(sp.floors, true); let floors = 0;
  for (let i = 0; i < m.tiles.length; i++) { if (sp.low[i] === 255) assert.ok(!SW.FLOORS.has(m.tiles[i]) || plan.low[i] === 255); else if (plan.low[i] === 255) { assert.ok(SW.FLOORS.has(m.tiles[i]), m.tiles[i]); assert.notEqual(battlemap.TERRAIN[m.tiles[i]].walk, false); floors++; } else assert.equal(sp.low[i], plan.low[i]); }
  assert.ok(floors > 100);
});

test("no water is black: Mistmere's lakes and rivers are misty blue-teal, only its small bog holes brown", async () => {
  const N = await import("../../web/js/game/newwater.js"), W = await import("../../web/js/game/softwater.js"), S = await import("../../web/js/game/softground.js"), BM = await import("../../web/js/game/battlemap.js"); await import("../../web/js/game/advareas.js");
  for (const [id, r] of Object.entries(N.RAMPS)) for (const k of [...r.beach, ...r.bank, ...r.deep, r.edge]) assert.notEqual(N.COLOURS[k - 1], 0x2e222f, id);
  const cols = 30, rows = 20, tiles = Array.from({ length: cols * rows }, (_, i) => { const x = i % cols, y = Math.floor(i / cols); return x > 2 && x < 14 && y > 2 && y < 12 ? "deep_water" : "grass"; });
  const map = { cols, rows, base: "grass", tiles, props: [], decals: [], propTiles: [], theme: "night" }, plan = S.softPlan(map, BM), w = W.worldOf({ map, BM, plan, tex: {} });
  assert.equal(w.ramp, "mist"); assert.ok(W.BOG > 9);
});

test("Mistmere's lake is calm: one blue-teal over most of its deep part in every frame, soft violet swells hardly lighter, few glints, no pink", async () => {
  const N = await import("../../web/js/game/newwater.js"), S = 256, hex = (c) => parseInt(c, 16), light = (c) => ((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11;
  assert.ok(Math.abs(light(hex("0b5e65")) - light(hex("484a77"))) < 12, "one step apart");
  const p = N.finish(N.bake(N.maskWorld({ w: S, h: S, mask: new Uint8Array(S * S).fill(2), sand: false, ramp: "mist" }), 0, 0, S, S, null, null)), size = p.rows * p.w; let swells = 0;
  for (let t = 0; t < p.n; t++) {
    const n = {}; for (let i = 0; i < size; i++) { const c = N.COLOURS[(p.data[t * size + i] & 127) - 1]; n[c] = (n[c] || 0) + 1 / size; }
    assert.ok(n[hex("0b5e65")] > 0.6 && n[hex("0b5e65")] < 0.9, JSON.stringify(n)); assert.ok((n[hex("8ff8e2")] || 0) < 0.02); swells += n[hex("484a77")];
    assert.deepEqual(Object.keys(n).filter((c) => ![hex("0b5e65"), hex("484a77"), hex("8ff8e2")].includes(+c)), []);
  }
  assert.ok(swells / p.n > 0.15 && swells / p.n < 0.36, `${swells / p.n}`);
});
