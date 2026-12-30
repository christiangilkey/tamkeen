// The new art of ten Adventure levels (prototype adv_level_art; the owner, 2026-12-24: "get the art made for all these
// different levels that we have"): the rows marked `soon` in advareas.js show with the switch on, and only then.
// (The pictures' own gate: artgate.test.mjs.)
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as AB from "../../web/js/game/advbattle.js";
import * as AR from "../../web/js/game/advareas.js";
import * as battlemap from "../../web/js/game/battlemap.js";
import { waitingArt } from "../../web/js/game/artgate.js";
import { KIND } from "../../web/js/game/groundjoin.js";
import { arenaLights } from "../../web/js/game/lighting.js";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { FLOOR_AREAS } from "../../web/js/game/advfloors.js";
import { HIGH_AREAS } from "../../web/js/game/advheight.js";

const T = battlemap.TILE, LEVELS = ["storm", "grotto", "mistmere", "dungeon", "fort", "mines", "archive", "market", "pass", "steps"];
const src = (f) => fs.readFileSync(new URL(`../../web/js/game/${f}`, import.meta.url), "utf8");
const png = (f) => { const b = fs.readFileSync(new URL(`../../web/game-art/battle/terrain/${f}.png`, import.meta.url)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
const area = (id, seed, o = {}) => AB.newArea({ area: id, team: fighters(null, wildTeam(rng(seed), 3)), cards: 0, v2: true, level: 1, ask: () => null, rand: rng(seed + 1), seed: seed * 977, auto: false, levelArt: true, ...o,
  run: { v: 1, seed, level: 1, area: id, seen: [id], cleared: 0, minutes: 0, letters: 0, items: {}, relic: null, cards: 0, beaten: {}, hp: [], loop: seed % 3 } });

test("a hidden switch, handed to the area it starts", () => {
  assert.equal(ON.adv_level_art, true);
  assert.match(src("adventure-ui.js"), /levelArt: feature\("adv_level_art"\)/);
  assert.match(src("advbattle.js"), /levelArt = false\b[^{}]*?\} = \{\}\)/);
});

test("every `soon` row's pictures are in, in the size the game cuts them up as", () => {
  for (const g of Object.values(AR.GROUND)) if (g.soon) {
    assert.deepEqual(png(g.id), [64, 64], g.id);
    const [w, h] = png(`${g.id}_fill`); assert.ok(w >= 64 && w % 64 === 0 && h === 16, `${g.id}_fill`);
    if (g.anim) { assert.deepEqual(png(`${g.id}_anim`), [256, 64], g.id); assert.deepEqual(png(`${g.id}_fill_anim`), [64, 64], g.id); }
    assert.ok(KIND[g.id], `${g.id}: how it meets the others`);
  }
  for (const p of Object.values(AR.AREA_PROPS)) if (p.soon) assert.deepEqual(png(`prop_${p.id}`), [p.size[0] * (p.frames || 1) * (p.variants || 1) * (p.alt ? 2 : 1), p.size[1]], p.id);
  for (const d of Object.values(AR.AREA_DECALS)) if (d.soon) assert.deepEqual(png(`decal_${d.id}`), [64, 16], d.id);
});

test("no picture was forgotten: each ground, prop and decal picture has a row that shows it", () => {
  const shown = (row) => !!row && (row.soon || row.drawn); // (Cíbola's are `drawn`: its own switch, adv_starts, is the gate's)
  const left = waitingArt().filter((f) => f.startsWith("battle/terrain/")).map((f) => f.slice(15, -4)).filter((n) => {
    if (n.startsWith("prop_")) return !shown(AR.AREA_PROPS[n.slice(5)]) && !["prop_arch_leg", "prop_temple_shrine", "prop_kiln_fire"].includes(n); // (advcanyon-draw.js draws the first two, battlemap.js litCell the small kiln's fire)
    if (n.startsWith("decal_")) return !shown(AR.AREA_DECALS[n.slice(6)]);
    const g = n.replace(/(_v)?(_fill)?(_anim)?$/, ""); // (boardwalk_v: the boardwalk running north to south)
    return !shown(AR.GROUND[g]) && !n.startsWith("ornament_") && !battlemap.SHEETS[g];
  });
  assert.deepEqual(left, ["archive_lower_floor", "archive_lower_floor_fill"], "(the Archive's darker boards: the lighter ones were picked)");
});

test("on: each level lies on its own ground with its own things, everything can be reached, nothing stands in a wall", () => {
  for (const id of LEVELS) for (let seed = 1; seed <= 14; seed++) {
    const a = area(id, seed), m = a.map, at = (x, y) => m.tiles[Math.floor(y / T) * m.cols + Math.floor(x / T)];
    const own = new Set(m.advTiles.filter((g) => AR.GROUND[g] && AR.GROUND[g].soon));
    assert.ok(own.size || id === "steps", `${id}, seed ${seed}: its own ground`);
    for (const p of m.advProps) if (AR.AREA_PROPS[p.adv].soon) assert.equal(p.id, p.adv, `${id}: ${p.adv}`);
    for (const d of m.decals) if (d.adv && AR.AREA_DECALS[d.adv].soon) assert.equal(d.id, d.adv);
    // walked from the start: every thing one must come to
    const walk = (i) => battlemap.TERRAIN[m.tiles[i]].walk && !m.propTiles[i], seen = new Uint8Array(m.tiles.length), s = m.starts.me;
    const todo = [Math.floor(s.y / T) * m.cols + Math.floor(s.x / T)]; seen[todo[0]] = 1;
    while (todo.length) { const i = todo.pop(), x = i % m.cols; for (const [j, ok] of [[i - 1, x > 0], [i + 1, x < m.cols - 1], [i - m.cols, true], [i + m.cols, true]]) if (ok && j >= 0 && j < seen.length && !seen[j] && walk(j)) { seen[j] = 1; todo.push(j); } }
    const by = (t) => { const c = Math.floor(t.x / T), r = Math.floor(t.y / T); for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (c + dx >= 0 && c + dx < m.cols && seen[(r + dy) * m.cols + c + dx]) return true; return false; };
    for (const t of a.things) if (["waystone", "satchel", "big", "vault", "shrine", "cart", "road"].includes(t.kind) && !t.hidden && !t.secret) assert.ok(by(t), `${id}, seed ${seed}: ${t.kind} at ${t.x}, ${t.y} on ${at(t.x, t.y)}`);
    for (const f of a.foes) if (f.kind !== "bog_maw") assert.ok(battlemap.TERRAIN[at(f.x, f.y)].walk || f.fly, // (the maw waits in the black water, as today)
      `${id}: ${f.kind} on ${at(f.x, f.y)}`);
  }
});

test("the new water counts as water, so no fenced plot is laid in it", () => {
  for (const id of LEVELS) area(id, 1);
  for (const g of Object.values(AR.GROUND)) if (g.soon && g.watery) assert.ok(battlemap.WATERY.has(g.id), g.id);
});

test("after a level with the art on, one with it off is what it was, tile for tile", () => {
  const pick = (a) => JSON.stringify([a.map.tiles, a.map.under, a.map.base, a.map.props, a.map.decals, arenaLights(a.map)]);
  for (const id of LEVELS) { // (the grounds are known to the game by now: the row itself says no)
    const off = area(id, 5, { levelArt: false }), known = new Set(Object.values(AR.GROUND).filter((g) => g.soon).map((g) => g.id));
    for (const g of off.map.tiles) assert.ok(!known.has(g), `${id}: ${g}`);
    for (const p of off.map.props) assert.ok(!(AR.AREA_PROPS[p.id] || {}).soon, `${id}: ${p.id}`);
    for (const d of off.map.decals) assert.ok(!(AR.AREA_DECALS[d.id] || {}).soon, `${id}: ${d.id}`);
    area(id, 5);
    assert.equal(pick(area(id, 5, { levelArt: false })), pick(off));
  }
});

test("the lamps and glowing things that are now drawn as themselves still give light", () => {
  for (const [id, prop] of [["mines", "hook_lantern"], ["dungeon", "drowned_candles"], ["grotto", "glow_thread"], ["mistmere", "blue_caps"]]) {
    let n = 0;
    for (let seed = 1; seed <= 8; seed++) { const m = area(id, seed).map, p = m.props.find((q) => q.id === prop); if (p) { n++; assert.ok(arenaLights(m).some((l) => l[0] === (p.x + 0.5) * T), prop); } }
    assert.ok(n, `${id}: a ${prop}`);
  }
});

test("the snow levels fence the jump's plot in their own snowed-in rails", () => {
  for (const id of ["pass", "steps"]) { let n = 0; for (let seed = 1; seed <= 6; seed++) { const m = area(id, seed, { jump: true }).map; assert.ok(!m.tiles.includes("fence"), id); n += m.tiles.includes("snow_fence"); } assert.ok(n, id); }
});

test("Mistmere's boardwalks run both ways, over its own black water, and the level keeps none of the old water", () => {
  const seen = new Set();
  // (its stream runs north to south today, so its walks run east to west; a walk the other way is laid by hand)
  area("mistmere", 1);
  const hand = { ...battlemap.generateMap(3, { theme: "night", cols: 12, rows: 12 }) };
  hand.tiles = hand.tiles.map((_, i) => (Math.floor(i / 12) >= 4 && Math.floor(i / 12) <= 7 ? (i % 12 === 5 || i % 12 === 6 ? "boardwalk" : "black_water") : "marsh"));
  for (let y = 0; y <= 12; y++) for (let x = 0; x <= 12; x++) for (const l of battlemap.drawCorners(hand, x, y)) seen.add(l.terrain);
  assert.ok(seen.has("boardwalk_v"));
  for (let seed = 1; seed <= 20; seed++) { const m = area("mistmere", seed, { jump: true }).map; assert.ok(!m.tiles.includes("deep_water") && !m.tiles.includes("bridge")); for (let y = 0; y <= m.rows; y++) for (let x = 0; x <= m.cols; x++) for (const l of battlemap.drawCorners(m, x, y)) seen.add(l.terrain); }
  assert.ok(seen.has("boardwalk") && seen.has("black_water"));
});

test("one water, and one marsh: no rim of the old bright ground round a bank, a bridge or a patch of reeds", () => {
  for (const [id, water] of [["mistmere", "black_shallows"], ["storm", "tarn_shallows"], ["grotto", "still_pool"]]) for (let seed = 1; seed <= 10; seed++) {
    const m = area(id, seed, { jump: true }).map;
    let mine = 0;
    for (let y = 0; y <= m.rows; y++) for (let x = 0; x <= m.cols; x++) for (const l of battlemap.drawCorners(m, x, y)) { assert.notEqual(l.terrain, "shallows", `${id}, seed ${seed}: today's shallows at ${x}, ${y}`); mine += l.terrain === water; }
    assert.ok(mine, `${id}: ${water}`);
    if (id !== "mistmere") continue;
    // where only reeds and marsh meet, the marsh fills the whole cell
    let met = 0;
    for (let y = 1; y < m.rows; y++) for (let x = 1; x < m.cols; x++) {
      const four = [[x - 1, y - 1], [x, y - 1], [x - 1, y], [x, y]].map(([c, r]) => m.tiles[r * m.cols + c]);
      if (!four.includes("reed_bed") || !four.includes("marsh") || four.some((g) => g !== "reed_bed" && g !== "marsh")) continue;
      met++;
      assert.equal(battlemap.drawCorners(m, x, y).find((l) => l.terrain === "marsh").mask, 15, `seed ${seed}: marsh all through the cell at ${x}, ${y}`);
    }
    assert.ok(met > 20);
  }
});

test("hills and second floors with the new art on, every switch at once: no level has both, and hills keep the area's own water and fence", () => {
  assert.deepEqual(Object.keys(FLOOR_AREAS).filter((id) => HIGH_AREAS[id]), []);
  assert.deepEqual([Object.keys(FLOOR_AREAS).length, Object.keys(HIGH_AREAS).length], [4, 7]);
  const every = { jump: true, high: true, floors: true, looks: true, foesNew: true, bossesNew: true, secrets2: true, shops: true, big: false };
  for (const id of new Set([...LEVELS, ...Object.keys(HIGH_AREAS)])) for (let seed = 1; seed <= 4; seed++) {
    const a = area(id, seed, every), m = a.map;
    assert.equal(!!m.floors, !!FLOOR_AREAS[id], `${id}, seed ${seed}: floors`);
    assert.ok(!(m.high && m.floors), `${id}: one or the other`);
    if (HIGH_AREAS[id]) assert.ok(m.high && m.high.hills.length, `${id}, seed ${seed}: its hills`);
    if (id === "mistmere") assert.ok(!m.tiles.includes("shallows") && !m.tiles.includes("deep_water"));
    // every hill tile that is cliff is the ground the path finder reads as cliff, not the snow levels' own fence
    if (m.high) m.high.kind.forEach((k, i) => { if (k === 2 || k === 3) assert.equal(m.tiles[i], "fence", `${id}, seed ${seed}: cliff at ${i}`); });
    const way = a.things.find((t) => t.kind === "waystone");
    if (way) assert.ok(a.ground.canStand(m, way.x, way.y, { type: "grove", species: null }), `${id}: its Waystone on open ground`);
  }
});
