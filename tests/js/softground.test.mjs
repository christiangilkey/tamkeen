// The ground of an Adventure area drawn as one landscape (prototype adv_soft_ground, softground.js; the owner, 2026-12-27:
// "the world itself shouldn't look like a grid", "but still count the tiles they stand on as a grid system"). It only
// draws: the maps and what each tile does are untouched, a drawn border stays near the real one, the same map gives the
// same pixels in whatever pieces it is laid, and every pixel it makes is one of the game's 68 colours.
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as AB from "../../web/js/game/advbattle.js";
import * as battlemap from "../../web/js/game/battlemap.js";
import * as SG from "../../web/js/game/softground.js";
import { AREAS } from "../../web/js/game/advareas.js";
import { BACK, KIND } from "../../web/js/game/groundjoin.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const T = 16, src = (f) => readFileSync(new URL(`../../web/js/game/${f}`, import.meta.url), "utf8");
const area = (id, seed, o = {}) => AB.newArea({ area: id, team: fighters(null, wildTeam(rng(seed), 3)), cards: 0, ask: () => null, rand: rng(seed + 1), seed, auto: false, ...o,
  run: { v: 1, seed, level: 1, area: id, seen: [id], cleared: 0, minutes: 0, letters: 0, items: {}, relic: null, cards: 0, beaten: {}, hp: [], loop: 0 } });
const NEW = { jump: true, high: true, floors: true, moments: true, levelArt: true, looks: true };
const PAL = [...SG.PALETTE];
/** Made-up pictures in palette colours: a strip of four tiles for a still ground, four frames of four for a moving one. */
function pictures(plan) {
  const tex = {};
  for (const [k, id] of [...SG.needs(plan), SG.BITS].entries()) {
    const moves = id !== SG.BITS && battlemap.TERRAIN[id].anim, w = id === SG.BITS ? 256 : 64, h = id === SG.BITS ? 48 : moves ? 64 : 16, data = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i++) { const c = PAL[(k * 7 + (i % 11 ? 0 : 1 + (i % 3))) % PAL.length]; data.set([c >> 16, (c >> 8) & 255, c & 255, id === SG.BITS && i % 3 ? 0 : 255], i * 4); }
    const im = { width: w, height: h, data }; tex[id] = id === SG.BITS ? im : SG.texture(id, moves ? { fill: im, anim: im } : { fill: im });
  }
  return tex;
}

test("two hidden switches; without the first nothing of it runs, and the engine never hears of it", () => {
  for (const id of ["adv_soft_ground", "adv_ground_calm"]) { assert.equal(ON[id], true); assert.match(PROTOTYPES[id].name, /the owner, 2026-12-27/); }
  const ui = src("livebattle-ui.js");
  assert.match(ui, /const SOFTLY = SOFTG \? softDrawer\(/); assert.equal(ON.new_ground, true);
  assert.match(ui, /NEWGROUND = feature\("new_ground"\), SOFTG = typeof arena\.drawCorners === "function" && \(NEWGROUND \|\| \(ADV && feature\("adv_soft_ground"\)\)\)/); // (every fight with "new_ground", only Adventure without)
  for (const line of ui.split("\n").filter((l) => /SOFTLY\b/.test(l) && !/const SOFTLY/.test(l) && !/^\s*\/\//.test(l))) assert.match(line, /SOFTLY && SOFTLY\./, line.trim()); // (off: every hook is skipped)
  assert.match(src("advhazards-draw.js"), /const soft = SOFT\.get\(t\.map\); if \(soft && /);
  for (const f of ["advbattle.js", "battlemap.js", "advhazards.js", "livebattle.js", "advareas.js"]) assert.doesNotMatch(src(f), /softground/, `${f}: rules don't read the picture`);
});

test("every ground knows its family, and every natural one has a place in the order", () => {
  for (const id of BACK) assert.ok(SG.famOf(id));
  const wet = Object.keys(battlemap.TERRAIN).filter((id) => KIND[id] === "ground" && battlemap.TERRAIN[id].anim && !["lava", "coals"].includes(id));
  for (const id of wet) assert.equal(SG.famOf(id), "water", id);
  for (const k of Object.keys(SG.MEET)) for (const part of k.split(">")) assert.ok(part === "*" || KIND[part] || ["water", "hot", "plant", "earth", "sand", "stone", "raised", "veil"].includes(part), k);
});

test("every area, as today and with the hidden levels: it only reads the map, and a border keeps within its reach of the tiles", () => {
  for (const id of Object.keys(AREAS)) for (const o of [{}, NEW]) {
    const m = area(id, 5, o).map, before = JSON.stringify([m.tiles, m.under, m.props.length, m.decals.length]), plan = SG.softPlan(m, battlemap), N = plan.ids.length;
    const W = Math.min(384, m.cols * T), H = Math.min(320, m.rows * T), x0 = Math.max(0, (m.cols * T - W) >> 5 << 4), y0 = Math.max(0, (m.rows * T - H) >> 5 << 4), g = SG.grounds(plan, x0, y0, W, H).low;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const X = x0 + x, Y = y0 + y, tx = X >> 4, ty = Y >> 4, own = plan.low[ty * m.cols + tx], got = g[y * W + x];
      if (own === 255 || got === own) continue;
      let near = 99;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = tx + i, b = ty + j; if (a < 0 || b < 0 || a >= m.cols || b >= m.rows || plan.low[b * m.cols + a] !== got) continue; near = Math.min(near, Math.hypot(i < 0 ? (X & 15) + 0.5 : i ? 15.5 - (X & 15) : 0, j < 0 ? (Y & 15) + 0.5 : j ? 15.5 - (Y & 15) : 0)); }
      if (near > plan.reachOf[own * N + got]) assert.fail(`${id}: ${plan.ids[got]} drawn ${near.toFixed(1)} px into ${plan.ids[own]} at ${X}, ${Y}`);
    }
    assert.equal(JSON.stringify([m.tiles, m.under, m.props.length, m.decals.length]), before, id);
  }
  assert.ok(SG.REACH.hard <= 5 && SG.REACH.soft <= 8);
});

test("where it matters the reach is the short one: water, lava, healing ground, the high ground", () => {
  const m = area("shore", 8).map, plan = SG.softPlan(m, battlemap), N = plan.ids.length, r = (a, b) => plan.reachOf[plan.ids.indexOf(a) * N + plan.ids.indexOf(b)];
  assert.equal(r("sand", "deep_water"), SG.REACH.hard); assert.equal(r("sand", "shallows"), SG.REACH.hard); assert.equal(r("grass", "high"), SG.REACH.hard); assert.equal(r("wet_sand", "rock_pool"), SG.REACH.hard);
  assert.equal(r("sand", "grass"), SG.REACH.soft);
});

test("a finished piece: every pixel one of the game's 68 colours, all four frames, edges, tufts, stones and foam included; laid in any pieces it is the same", () => {
  for (const [id, seed] of [["shore", 8], ["willow", 8], ["ember", 3], ["storm", 3]]) {
    const m = area(id, seed).map, plan = SG.softPlan(m, battlemap), tex = pictures(plan), W = 256, H = 256, x0 = 512, y0 = 256;
    for (let f = 0; f < 4; f++) { const out = SG.paint(plan, tex, x0, y0, W, H, f); for (let i = 0; i < out.length; i += 4) { assert.equal(out[i + 3], 255); const c = (out[i] << 16) | (out[i + 1] << 8) | out[i + 2]; if (!SG.PALETTE.has(c)) assert.fail(`${id}: #${c.toString(16)} at ${(i / 4) % W}, ${Math.floor(i / 4 / W)}`); } }
    const whole = SG.paint(plan, tex, x0, y0, W, H, 1), again = SG.paint(SG.softPlan(m, battlemap), tex, x0, y0, W, H, 1);
    assert.deepEqual(whole, again);
    for (const [px, py] of [[0, 0], [128, 0], [0, 128], [128, 128]]) { const part = SG.paint(plan, tex, x0 + px, y0 + py, 128, 128, 1); for (let y = 0; y < 128; y++) assert.deepEqual(part.subarray(y * 512, y * 512 + 512), whole.subarray(((py + y) * W + px) * 4, ((py + y) * W + px + 128) * 4), `${id}: row ${y} of the piece at ${px}, ${py}`); }
    // the next frame laid over the last one is the frame laid alone
    const g = SG.grounds(plan, x0 - SG.EDGE, y0 - SG.EDGE, W + 2 * SG.EDGE, H + 2 * SG.EDGE), over = SG.paint(plan, tex, x0, y0, W, H, 0, undefined, g); SG.paint(plan, tex, x0, y0, W, H, 1, over, g, true);
    assert.deepEqual(over, whole, `${id}: frame 1 over frame 0`);
  }
});

test("the shades of a border are on the palette even where a ground's own picture is not", () => {
  const data = new Uint8ClampedArray(16 * 16 * 4).fill(255); for (let i = 0; i < 256; i++) data.set([200 - (i % 60), 150 - (i % 40), 91], i * 4);
  const t = SG.texture("sand", { fill: { width: 16, height: 16, data } });
  for (const k of ["light", "dark", "mid", "low", "shade", "deep"]) assert.ok(SG.PALETTE.has(t[k]), k);
  const gpl = readFileSync(new URL("../../game/palette-resurrect64.gpl", import.meta.url), "utf8").match(/#[0-9a-f]{6}/g).map((c) => parseInt(c.slice(1), 16));
  assert.equal(gpl.length, 68); assert.deepEqual([...SG.PALETTE].sort(), gpl.sort(), "the drawing's palette is the game's palette file");
  // the calmer set: whatever picture comes in, it is laid on the palette, the original's moving water too
  for (const id of ["shallows", "deep_water", "spring"]) { const im = SG.texture(id, { fill: { width: 16, height: 16, data }, snap: true }).img; for (let i = 0; i < im.data.length; i += 4) assert.ok(SG.PALETTE.has((im.data[i] << 16) | (im.data[i + 1] << 8) | im.data[i + 2])); }
});

test("no tile line shows: along the sides of the tiles a border is no straighter than elsewhere", () => {
  const m = area("willow", 8).map, plan = SG.softPlan(m, battlemap), W = m.cols * T, H = m.rows * T, g = SG.grounds(plan, 0, 0, W, H).low; let on = 0, all = 0;
  for (let y = 0; y < H; y++) for (let x = 1; x < W; x++) if (g[y * W + x] !== g[y * W + x - 1]) { all++; if (x % T === 0) on++; }
  assert.ok(on / all < 0.16, `${((100 * on) / all).toFixed(1)} % of the upright borders lie on a tile's side (evenly spread: 6 %; tiles: 100 %)`);
});

test("bits: tufts on grass, stones by stone, foam on water; the pictures are in, each the size it is cut at", () => {
  const png = (f) => { const b = readFileSync(new URL(`../../web/game-art/${f}`, import.meta.url)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
  assert.deepEqual(png(SG.BITS), [256, 48]);
  for (const id of [...SG.SURFACES, "cliff", "lava_crust"]) for (const cave of [false, true]) for (const f of SG.surfacesOf(id, cave) || []) { const [w, h] = png(f); assert.ok(w >= 64 && h >= 64 && w % T === 0 && h % T === 0, f); }
  for (const id of ["shallows", "deep_water", "spring"]) assert.ok(!SG.SURFACES.has(id), `${id}: moving water keeps its frames`);
  const m = area("shore", 8).map, plan = SG.softPlan(m, battlemap), bits = SG.bitsOf(plan, 0, 0, m.cols * T, m.rows * T), by = [0, 1, 2].map((r) => bits.filter((b) => b.row === r).length);
  assert.ok(by.every((n) => n > 20), by.join());
  for (const b of bits) assert.equal(SG.famOf(plan.ids[b.g]) === "water", b.row === 2);
});

test("the hook for a new water: which tiles, how deep, how far from which shore; once a map, in every area", () => {
  for (const id of Object.keys(AREAS)) for (const o of [{}, NEW]) {
    const m = area(id, 5, o).map, plan = SG.softPlan(m, battlemap), t0 = performance.now(), w = SG.waterOf(plan), ms = performance.now() - t0, wet = (c) => plan.low[c] !== 255 && plan.fam[plan.low[c]] === "water";
    assert.ok(ms < 200, `${id}: ${ms.toFixed(0)} ms`); assert.equal(SG.waterOf(plan), w, "worked out once");
    assert.equal(w.cells.length, [...plan.low].filter((_, c) => wet(c)).length);
    for (let c = 0; c < plan.low.length; c++) if (!wet(c)) assert.equal(w.kind[c] + w.depth[c] + w.shore[c] + w.touch[c], 0);
    for (const c of w.cells.filter((_, k) => k % 7 === 0)) { // (checked against every tile of the map)
      const x = c % m.cols, y = Math.floor(c / m.cols); let best = SG.SHORE_FAR;
      for (let q = 0; q < plan.low.length; q++) if (!wet(q)) best = Math.min(best, Math.hypot(Math.max(0, Math.abs(q % m.cols - x) * T - 8), Math.max(0, Math.abs(Math.floor(q / m.cols) - y) * T - 8)));
      assert.equal(w.shore[c], Math.round(best), `${id} ${x}, ${y}`); assert.equal(w.touch[c] > 0, best < 12);
      assert.equal(plan.ids[w.kind[c]], plan.ids[plan.low[c]]); assert.ok(w.depth[c] >= 1 && w.depth[c] <= 3);
      if (battlemap.TERRAIN[plan.ids[w.kind[c]]].walk === false) assert.equal(w.depth[c], 3, plan.ids[w.kind[c]]);
    }
  }
  const m = area("shore", 8).map, plan = SG.softPlan(m, battlemap), w = SG.waterOf(plan), g = SG.grounds(plan, 0, 0, 640, 320).low;
  for (let y = 0; y < 320; y += 3) for (let x = 0; x < 640; x += 3) { const k = g[y * 640 + x]; assert.equal(w.at(x, y), plan.fam[k] === "water" ? k : 0); }
});

test("a pool of one tile stays a pool: near its real size, whatever lies round it", () => {
  const all = [];
  for (const [id, seed] of [["shore", 9], ["shore", 8], ["willow", 9], ["mistmere", 9]]) {
    const m = area(id, seed).map, plan = SG.softPlan(m, battlemap), w = SG.waterOf(plan);
    for (const c of w.cells) if (![-1, 1, -m.cols, m.cols].some((d) => plan.low[c + d] === undefined || plan.low[c + d] === 255 || w.kind[c + d])) {
      const x = (c % m.cols) * T, y = Math.floor(c / m.cols) * T, g = SG.grounds(plan, x - 8, y - 8, 32, 32).low; let px = 0; for (const k of g) if (k === w.kind[c]) px++;
      all.push(px); assert.ok(px > 110, `${id} ${x / T}, ${y / T}: ${px} px of a tile's 256`);
    }
  }
  const mid = all.sort((a, b) => a - b)[all.length >> 1]; assert.ok(all.length > 5 && mid > 200 && mid < 300, `${all.length} pools, the middle one ${mid} px of a tile's 256`);
});

test("flower fields have their flowers back: as lively as today's tiles, in clumps, on the palette, the same from either side of a seam; dusk's shadow has soft borders", async () => {
  const S = await import("../../web/js/game/softground.js"), BM = await import("../../web/js/game/battlemap.js");
  const COLS = 24, ROWS = 24, mapOf = (id) => ({ cols: COLS, rows: ROWS, base: "grass", tiles: Array.from({ length: COLS * ROWS }, (_, i) => { const x = i % COLS, y = Math.floor(i / COLS); return x > 3 && y > 3 && x < 20 && y < 20 ? id : "grass"; }), props: [], decals: [], propTiles: [] });
  const flat = (rgb, w = 256) => { const data = new Uint8ClampedArray(w * w * 4); for (let i = 0; i < w * w; i++) data.set([rgb >> 16, (rgb >> 8) & 255, rgb & 255, 255], i * 4); return { width: w, height: w, data }; };
  const tex = { grass: S.texture("grass", { fill: flat(0x2a6a3c) }), flowers: S.texture("flowers", { fill: flat(0x2a6a3c) }), shadow: S.texture("shadow", { fill: { width: 64, height: 16, data: new Uint8ClampedArray(64 * 16 * 4).fill(90) } }) };
  const plan = S.softPlan(mapOf("flowers"), BM), all = S.paint(plan, tex, 0, 0, 384, 384), at = (d, w, x, y) => { const o = (y * w + x) * 4; return (d[o] << 16) | (d[o + 1] << 8) | d[o + 2]; };
  let n = 0; const tiles = [], GREEN = new Set([0x2a6a3c, tex.grass.shade, tex.grass.light, tex.flowers.light, tex.flowers.shade, 0x165a4c]);
  for (let ty = 6; ty < 18; ty++) for (let tx = 6; tx < 18; tx++) { let k = 0; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const c = at(all, 384, tx * 16 + x, ty * 16 + y); assert.ok(S.PALETTE.has(c), c.toString(16)); if (!GREEN.has(c)) k++; } tiles.push(k); n += k; }
  assert.ok(n / (144 * 256) > 0.14, `${n / (144 * 256)} of it in flower (today's tiles: 0.14)`); assert.ok(Math.max(...tiles) > 3 * Math.min(...tiles), "thick and thin");
  const right = S.paint(plan, tex, 128, 0, 128, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) assert.equal(at(right, 128, x, y), at(all, 384, x + 128, y));
  const dusk = S.softPlan(mapOf("shadow"), BM); assert.ok(dusk.over.some((k) => dusk.ids[k] === "shadow"));
  for (let y = 0; y <= ROWS; y++) for (let x = 0; x <= COLS; x++) assert.ok(!dusk.kept(x, y).some((l) => l.terrain === "shadow"), "none of it left in tiles");
  const d = S.paint(dusk, tex, 0, 0, 384, 384); for (let i = 0; i < d.length; i += 4) assert.ok(d[i] + d[i + 1] + d[i + 2] > 0x2e + 0x22 + 0x2f, "never black");
});
