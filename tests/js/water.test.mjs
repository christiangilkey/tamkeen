// The creature never walks on water (the owner, 2026-11-28: "The creature shouldn't be able to walk on the water"):
// the village's pond and harbour (the shallows were walked on), the Wellspring Trail's stream (only its bridge crosses),
// the glyph cave's pool (its far half was walked on), and the steam boat's deep water east of the longer pier.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { cellKey, findPath } from "../../web/js/game/room.js";
import { WATER, YARD_DOOR_SPOT, yardBlocked, yardMap, yardWalk } from "../../web/js/game/yard.js";
import { CAVE_IN, CAVE_WALK, POOL, TRAIL_IN, TRAIL_WALK, caveBlocked, trailBlocked, trailMap } from "../../web/js/game/glyphcave.js";

const CELL = 6; // (room.js: the walking grid's squares)
/** Every square of the walking grid over `A`, with its point. */
const grid = (A) => {
  const out = [];
  for (let r = 0; r <= Math.floor((A.y1 - A.y0) / CELL); r++) for (let c = 0; c <= Math.floor((A.x1 - A.x0) / CELL); c++) out.push({ c, r, x: A.x0 + c * CELL, y: A.y0 + r * CELL });
  return out;
};
const tileWet = (m) => (x, y) => WATER.has(m.tiles[Math.floor(y / 16) * m.cols + Math.floor(x / 16)]);
// the cave's pool: its water's pixels in either frame (game/art-src/cave/plans/pool_f1.txt, pool_f2.txt)
const poolRows = (f) => readFileSync(new URL(`../../game/art-src/cave/plans/pool_f${f}.txt`, import.meta.url), "utf8")
  .split("\n").filter((l) => l.length === POOL.w && /^[.A-Za-z0-9]+$/.test(l));
const POOL_ROWS = [poolRows(1), poolRows(2)];
const poolWet = (x, y) => {
  const px = Math.floor(x) - (POOL.x - POOL.w / 2), py = Math.floor(y) - (POOL.y - POOL.h);
  return px >= 0 && py >= 0 && px < POOL.w && py < POOL.h && POOL_ROWS.some((rows) => "dmlgCw".includes(rows[py][px]));
};

/** Every place it walks, with what's water there, where it comes in, and the blocked squares. */
function places() {
  const out = [];
  for (const trophy of [false, true]) for (const boat of [false, true]) for (const trail of [false, true]) {
    const A = yardWalk(boat);
    out.push({ name: `village (trophy ${trophy}, boat ${boat}, trail ${trail})`, A, wet: tileWet(yardMap(trophy, boat, trail)), from: YARD_DOOR_SPOT,
      blocked: yardBlocked((p) => cellKey(p, A), new Set(), trophy, boat, trail) });
  }
  out.push({ name: "the Wellspring Trail", A: TRAIL_WALK, wet: tileWet(trailMap()), from: TRAIL_IN, blocked: trailBlocked((p) => cellKey(p, TRAIL_WALK)) });
  for (const minis of [[], [0, 1, 2, 3, 4]]) {
    out.push({ name: `the glyph cave (${minis.length} mini glyphs)`, A: CAVE_WALK, wet: poolWet, from: CAVE_IN, blocked: caveBlocked((p) => cellKey(p, CAVE_WALK), minis) });
  }
  return out;
}

test("no square it can walk on is water, nor within 2 px of it, anywhere (the village, the trail, the cave)", () => {
  for (const p of places()) {
    const squares = grid(p.A);
    assert.ok(squares.some((s) => p.wet(s.x, s.y)), `${p.name}: there is water in the walking area (the check means something)`);
    for (const s of squares) {
      if (p.blocked.has(`${s.c},${s.r}`)) continue;
      for (const dx of [-2, 0, 2]) for (const dy of [-2, 0, 2]) {
        assert.ok(!p.wet(s.x + dx, s.y + dy), `${p.name}: the square at ${s.x},${s.y} is walked on, with water at ${s.x + dx},${s.y + dy}`);
      }
    }
  }
});

/** Every point along a walk (from `a` through each of `path`'s points), 1 px apart. */
const along = (a, path) => {
  const out = [];
  let from = a;
  for (const q of path) {
    const n = Math.max(1, Math.ceil(Math.hypot(q.x - from.x, q.y - from.y)));
    for (let i = 1; i <= n; i++) out.push({ x: from.x + ((q.x - from.x) * i) / n, y: from.y + ((q.y - from.y) * i) / n });
    from = q;
  }
  return out;
};

test("a tap on the water walks it to the nearest bank, never onto the water nor across it", () => {
  const all = places();
  const at = (name) => all.find((p) => p.name === name);
  const taps = [
    [at("village (trophy false, boat false, trail false)"), { x: 272, y: 24 }, "the pond's deep middle"],
    [at("village (trophy false, boat false, trail false)"), { x: 258, y: 56 }, "the pond's shallows"],
    [at("village (trophy true, boat true, trail true)"), { x: 805, y: 40 }, "the harbour's shallows by the shore"],
    [at("village (trophy true, boat true, trail true)"), { x: 930, y: 130 }, "the deep water past the longer pier"],
    [at("the Wellspring Trail"), { x: 352, y: 60 }, "the stream"],
    [at("the Wellspring Trail"), { x: 340, y: 130 }, "the stream's shallows below the bridge"],
    [at("the glyph cave (0 mini glyphs)"), { x: 70, y: 124 }, "the pool"],
  ];
  for (const [p, tap, what] of taps) {
    assert.ok(p.wet(tap.x, tap.y), `${what}: the tap is on water`);
    const path = findPath(p.from, tap, p.blocked, p.A);
    for (const q of along(p.from, path)) assert.ok(!p.wet(q.x, q.y), `${what}: the walk goes over water at ${q.x.toFixed(1)},${q.y.toFixed(1)}`);
    const end = path[path.length - 1];
    assert.ok(Math.hypot(end.x - tap.x, end.y - tap.y) < 48, `${what}: it stops at the bank (${end.x},${end.y}), not far off`);
  }
});

test("a spot it can't reach (a corner cut off by water and posts): as near as it can get, never in a straight line over the water", () => {
  const p = places().find((q) => q.name === "village (trophy true, boat true, trail true)");
  // the grass behind the hall, north of the trophy deck: the hall's wall west, the harbour east, the lamp, banner and post south
  const cutOff = { x: 782, y: 22 };
  const pier = { x: 852, y: 100 };
  const path = findPath(pier, cutOff, p.blocked, p.A);
  for (const q of along(pier, path)) {
    assert.ok(!p.wet(q.x, q.y), `over the water at ${q.x.toFixed(1)},${q.y.toFixed(1)}`);
    assert.ok(!p.blocked.has(cellKey(q, p.A)), `through something in the way at ${q.x.toFixed(1)},${q.y.toFixed(1)}`);
  }
  const end = path[path.length - 1];
  assert.ok(end.y > 64, `it stops on its own side, south of the deck's posts (${end.x},${end.y})`);
});
