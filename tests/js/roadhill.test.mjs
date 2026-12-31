// The outsides that are one drawing each (switches geode_hall, nasnas_hall, static_hall, testigo_hall, mumbler_hall, ice_stairs, silat_hall): one gets away from them on every seed, and
// behind the crystal hill's top one can walk, through its rock never.
import { test } from "node:test";
import assert from "node:assert/strict";
import { HILLS, ROOMS } from "../../web/js/game/bossplaces.js";
const seeded = (n) => () => { n = (n * 1103515245 + 12345) & 0x7fffffff; return n / 0x7fffffff; };
for (const id of ["cleft_road", "marsh_gate_road", "ruin_road", "outcrop_road", "drain_road", "ice_road", "willow_road"]) test(`${id}: from the arrival to every road, the fire, the shop and the chests`, () => {
  let n = 0, behind = 0;
  for (let seed = 1; seed < 25; seed++) for (const on of [false, true]) {
    const cols = 60, r = ROOMS[id](cols, 24, seeded(seed), on), { p } = r, hx = Math.floor(r.hole.x / 16), hy = Math.floor(r.hole.y / 16), rock = new Set((r.solid || []).flatMap(([dy, a, b]) => Array.from({ length: b - a + 1 }, (_, k) => (hy + dy) * cols + hx + a + k)));
    r.lay(2); const props = new Set(p.props.flatMap((q) => Array.from({ length: q.w }, (_, k) => q.y * cols + q.x + k))), free = (i) => p.adv[i] && p.adv[i] !== p.fill && !rock.has(i) && !props.has(i), at = (q) => Math.floor(q.y / 16) * cols + Math.floor(q.x / 16);
    assert.ok(![...props].some((i) => rock.has(i)), "nothing stands inside the hill"); assert.ok(free(at(r.land)));
    const seen = new Set([at(r.land)]); for (const i of seen) for (const d of [1, -1, cols, -cols]) if (free(i + d)) seen.add(i + d);
    for (const q of [r.fire, r.shop, ...r.chests, ...r.forks[on ? 0 : 1]]) assert.ok(seen.has(at(q)), `${id} ${seed} ${JSON.stringify(q)}`);
    if (rock.size) { const top = hy + r.solid[0][0] - 1; n++; if ([...seen].some((i) => Math.floor(i / cols) === top && Math.abs((i % cols) - hx) < 6)) behind++; assert.ok(Object.values(HILLS).some((h) => h.solid === r.solid)); assert.ok(r.land.y > r.hole.y + 8, "one stands before the mouth, not in it"); }
  }
  assert.ok(!n || behind > n / 2, `${id}: one can go behind its top (${behind} of ${n}; the meadow's edge differs)`);
});
