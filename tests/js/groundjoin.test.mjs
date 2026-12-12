// How grounds meet on battle maps (groundjoin.js): every ground says how it meets others, and no map shows its base
// ground as a thin line between two other grounds (the owner, 2026-12-12: the sand line between shallow and deep water,
// between grass and dirt; "a helper system ... to help this to not happen again").
import { test } from "node:test";
import assert from "node:assert/strict";
import * as B from "../../web/js/game/battlemap.js";
import * as AR from "../../web/js/game/advareas.js";
import { KIND, BACK, PAIRS, joinCell, unkinded } from "../../web/js/game/groundjoin.js";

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
