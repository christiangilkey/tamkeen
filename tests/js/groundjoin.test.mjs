// How grounds meet on battle maps (groundjoin.js): every ground says how it meets others, and no map shows its base
// ground as a thin line between two other grounds (the owner, 2026-12-12: the sand line between shallow and deep water,
// between grass and dirt; "a helper system ... to help this to not happen again").
import { test } from "node:test";
import assert from "node:assert/strict";
import * as B from "../../web/js/game/battlemap.js";
import * as AR from "../../web/js/game/advareas.js";
import * as HZ from "../../web/js/game/advhazards.js";
import { floodCells } from "../../web/js/game/advhazards-draw.js";
import { KIND, BACK, PAIRS, SOLID, joinCell, unkinded } from "../../web/js/game/groundjoin.js";

const MAPS = [];
const maps = () => {
  if (MAPS.length) return MAPS;
  for (const theme of Object.keys(B.THEMES)) for (const seed of [1, 2, 3, 13]) MAPS.push([theme, B.generateMap(seed, { theme })]);
  for (const id of AR.AREA_IDS) {
    const a = AR.AREAS[id];
    for (const seed of [1, 2, 3]) MAPS.push([id, AR.dressMap(B.generateMap(seed, { theme: a.theme, cols: a.cols, rows: a.rows }), id, AR.seeded(seed), B)]);
  }
  return MAPS;
};
const corner = (map, cx, cy) => [[cx - 1, cy - 1], [cx, cy - 1], [cx - 1, cy], [cx, cy]].map(([x, y]) =>
  [Math.max(0, Math.min(map.cols - 1, x)), Math.max(0, Math.min(map.rows - 1, y))]);
const HOOKED = typeof B.cornerChains === "function";

test("every ground has a kind, every natural ground a place in BACK, and the rule table names only real grounds", () => {
  maps(); // (the Adventure areas' grounds are added to TERRAIN as they are dressed)
  assert.deepEqual(unkinded(Object.keys(B.TERRAIN)), [], "a ground without a KIND: say how it meets other grounds");
  assert.deepEqual(unkinded(AR.GROUND_IDS), [], "an Adventure ground without a KIND");
  const natural = Object.keys(KIND).filter((id) => KIND[id] === "ground");
  assert.deepEqual(natural.filter((id) => !BACK.includes(id)), [], "a natural ground without a place in BACK");
  assert.deepEqual(BACK.filter((id) => KIND[id] !== "ground"), [], "BACK holds only natural grounds");
  assert.equal(new Set(BACK).size, BACK.length, "each ground once in BACK");
  for (const [k, p] of Object.entries(PAIRS)) {
    const [a, b] = k.split("|");
    assert.ok(KIND[a] && KIND[b] && a < b, `pair ${k}: two known grounds, sorted`);
    assert.ok(p.under === a || p.under === b, `pair ${k}: runs one of the two under`);
  }
});

test("the blend only redraws: the same grounds, and walls, floors and overlays keep their own corners", () => {
  for (const [where, map] of maps()) {
    for (let cy = 0; cy <= map.rows; cy += 3) for (let cx = 0; cx <= map.cols; cx += 3) {
      const now = B.drawCorners(map, cx, cy);
      const chains = HOOKED ? B.cornerChains(map, cx, cy) : null;
      const out = HOOKED ? now : joinCell(map, now, chains);
      assert.deepEqual(out.map((l) => l.terrain).sort(), now.map((l) => l.terrain).sort(), `${where} ${cx},${cy}`);
      for (const l of out) if (KIND[l.terrain] !== "ground" && l.terrain !== map.base) {
        const was = now.find((n) => n.terrain === l.terrain);
        assert.equal(l.mask, was.mask, `${where} ${cx},${cy}: ${l.terrain} keeps its corners`);
      }
      // walls, floors, fountains, fields and overlays keep their places in the stack: no ground moves past one
      const fixed = (L) => L.map((l, k) => (KIND[l.terrain] !== "ground" || l.terrain === map.base ? `${k}:${l.terrain}` : null)).filter(Boolean);
      assert.deepEqual(fixed(out), fixed(now), `${where} ${cx},${cy}: the built and see-through layers stay put`);
    }
  }
});

test("no map shows its base ground as a line between two grounds", { skip: !HOOKED && "waiting for battlemap.drawCorners to call joinCell (cornerChains)" }, () => {
  const bad = new Map();
  for (const [where, map] of maps()) {
    for (let cy = 0; cy <= map.rows; cy++) for (let cx = 0; cx <= map.cols; cx++) {
      const L = B.drawCorners(map, cx, cy);
      const chains = B.cornerChains(map, cx, cy);
      const top = chains.map((c) => { for (let k = c.length - 1; k >= 0; k--) if (KIND[c[k]] === "ground" && c[k] !== map.base) return c[k]; return null; });
      // along each side whose two corners hold two different natural grounds, one natural ground drawn covers both
      for (const [i, j] of [[0, 1], [2, 3], [0, 2], [1, 3]]) {
        const a = top[i], b = top[j];
        if (!a || !b || a === b) continue;
        const both = (1 << i) | (1 << j);
        if (L.some((l) => l.terrain !== map.base && KIND[l.terrain] === "ground" && (l.mask & both) === both)) continue;
        const k = [a, b].sort().join("|");
        bad.set(k, (bad.get(k) || new Set()).add(where));
      }
    }
  }
  assert.deepEqual([...bad].map(([k, w]) => `${k} (${[...w].join(", ")})`), [], "pairs that still show the base between them");
});

test("a natural ground runs on under what is solid: no ring of sand round a rock in the sea, no gap at a wall or a cliff", { skip: !HOOKED && "waiting for battlemap.drawCorners to call joinCell" }, () => {
  const bad = new Map();
  let sides = 0, kept = 0;
  for (const [where, map] of maps()) {
    // lava that runs off a cliff, a pond up on one: on that map it keeps its own edge by every cliff, the same in each
    // cell (over the cliff in one and under it in the next, there was a square step)
    const lies = new Set();
    map.tiles.forEach((id, i) => { const c = [...(map.under?.[i] || []), id]; c.forEach((s, k) => { if (SOLID.has(s)) for (const g of c.slice(k + 1)) lies.add(g + ">" + s); }); });
    for (let cy = 0; cy <= map.rows; cy++) for (let cx = 0; cx <= map.cols; cx++) {
      const L = B.drawCorners(map, cx, cy), chains = B.cornerChains(map, cx, cy);
      const seen = (c) => c.filter((id) => id !== map.base && (SOLID.has(id) || KIND[id] === "ground")).pop() || null;
      const top = chains.map(seen);
      for (const [i, j] of [[0, 1], [2, 3], [0, 2], [1, 3]]) {
        if (!top[i] || !top[j] || SOLID.has(top[i]) === SOLID.has(top[j])) continue;
        const [g, w] = SOLID.has(top[i]) ? [top[j], top[i]] : [top[i], top[j]];
        if (lies.has(g + ">" + w)) { kept++; continue; }
        sides++;
        const both = (1 << i) | (1 << j);
        // (or the solid one covers both: a pond lying on a cliff)
        if (L.some((l) => l.terrain !== map.base && (SOLID.has(l.terrain) || KIND[l.terrain] === "ground") && (l.mask & both) === both)) continue;
        const k = [top[i], top[j]].sort().join("|");
        bad.set(k, (bad.get(k) || new Set()).add(where));
      }
    }
  }
  assert.ok(sides > 1000 && kept > 0, "the maps tried have such sides");
  assert.deepEqual([...bad].map(([k, w]) => `${k} (${[...w].join(", ")})`), [], "pairs that still show the base between them");
});

test("high tide joins the sea with nothing dry between: no bank or sand where every corner is under water", () => {
  const WET = new Set(["shallows", "deep_water", "kelp_bed", "rock_pool"]);
  let cells = 0;
  for (const seed of [1, 2, 3, 11, 12, 13]) {
    const a = AR.AREAS.shore, map = AR.dressMap(B.generateMap(seed, { theme: a.theme, cols: a.cols, rows: a.rows }), "shore", AR.seeded(seed), B);
    const low = HZ.newHazard("shore", map, AR.seeded(seed)).parts.tide.low;
    for (const { cx, cy, layers, rim } of floodCells(map, low)) {
      const at = corner(map, cx, cy).map(([x, y]) => y * map.cols + x);
      at.forEach((i, k) => { if (low.has(i)) assert.ok(rim & (1 << k), `${seed} ${cx},${cy}: a low tile under water`); });
      if (!at.every((i) => low.has(i) || WET.has(map.tiles[i]))) continue;
      cells++;
      assert.deepEqual([layers[0].terrain, layers[0].mask, rim], ["shallows", 15, 15], `${seed} ${cx},${cy}: water all over`);
      for (const l of layers) assert.ok(WET.has(l.terrain), `${seed} ${cx},${cy}: ${l.terrain} in the water`);
    }
  }
  assert.ok(cells > 500, "the tides tried meet the sea");
});
