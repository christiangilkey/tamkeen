// A creature walking a way through a river's current (tap-to-walk, or a finger held on the arena, which sends the same
// place again as the camera follows) gets where it was sent. It used to be held by the push against a corner on its way
// out of the water: sent once it gave up and drifted downstream; sent again and again (its stuck count reset each time)
// it stood there for good (the items team's run sim, Willow falls, 2026-12-12). livebattle.js intoCurrent + setDest.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import * as LB from "../../web/js/game/livebattle.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";

const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
// (Willow falls: the creature on a current tile, the place it is sent to; each of these was held before the fix)
const CASES = [[1, 8, 184, 196, 86], [12, 776, 184, 755, 453], [15, 792, 168, 707, 358], [20, 584, 200, 587, 370], [22, 808, 216, 961, 73], [28, 904, 184, 1081, 350]];

for (const every of [0, 0.25]) {
  test(`out of the current to where it was sent (${every ? "sent every " + every + " s, a held finger" : "sent once"})`, () => {
    const late = [];
    for (const [seed, x, y, gx, gy] of CASES) {
      const a = AB.newArea({ area: "willow", team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask, rand: rng(seed + 1), seed, auto: false });
      a.foes = []; a.popUntil = 1e9;
      const m = LB.current(a.inst, "me");
      Object.assign(m, { x, y, vx: 0, vy: 0 });
      let t = 0, next = 0, got = false;
      while (t < 20 && !got) {
        if (t >= next) { LB.input(a.inst, { goTo: { x: gx, y: gy } }, "me"); next = every ? t + every : 1e9; }
        AB.step(a, 1 / 60); m.hp = m.max; t += 1 / 60;
        got = Math.hypot(m.x - gx, m.y - gy) < 8;
      }
      if (!got) late.push(`seed ${seed}: at ${Math.round(m.x)},${Math.round(m.y)}`);
    }
    assert.deepEqual(late, [], "held in the current");
  });
}

test("sent the same place again, it keeps its way (and its stuck count)", () => {
  const seed = 20;
  const a = AB.newArea({ area: "willow", team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask, rand: rng(seed + 1), seed, auto: false });
  const m = LB.current(a.inst, "me"), c = a.inst.ctl.me;
  Object.assign(m, { x: 584, y: 200 });
  LB.input(a.inst, { goTo: { x: 587, y: 370 } }, "me");
  const way = c.path; c.stuck = 0.3;
  LB.input(a.inst, { goTo: { x: 589, y: 368 } }, "me");
  assert.equal(c.path, way); assert.equal(c.stuck, 0.3);
  LB.input(a.inst, { goTo: { x: 640, y: 370 } }, "me"); // (somewhere else: a new way)
  assert.notEqual(c.path, way); assert.equal(c.stuck, 0);
});
