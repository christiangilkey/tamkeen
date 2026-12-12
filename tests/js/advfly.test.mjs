// Adventure: a flying foe that backs off or idles never stops over ground a walker can't stand on (a wall, deep water),
// where nothing could reach it (the items team's run sim, 2026-12-12: a hush moth sat over the Archive's wall for 7
// minutes at full health). Crossing over a wall on its way somewhere is still fine.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import * as LB from "../../web/js/game/livebattle.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";

const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });

test("a flying kiter backing off from the team ends on open ground, never over a wall", () => {
  let tried = 0, overAtEnd = 0;
  for (const [area, seed] of [["archive", 3], ["archive", 11], ["grotto", 5], ["willow", 7]]) {
    const a = AB.newArea({ area, team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask, rand: rng(seed + 1), seed, auto: false });
    const open = (x, y) => a.ground.canStand(a.map, x, y, { type: "dusk", species: null });
    const f = a.foes[0], m = LB.current(a.inst, "me");
    a.foes = [f]; a.popUntil = 1e9;
    // spots on open ground with a wall or water within a back-off step behind them, away from the team
    const spots = [];
    for (let i = 0; i < a.map.tiles.length && spots.length < 6; i += 7) {
      const x = (i % a.map.cols) * 16 + 8, y = Math.floor(i / a.map.cols) * 16 + 8;
      if (x < 80 || y < 80 || x > a.width - 80 || y > a.height - 80 || !open(x, y) || !open(x - 40, y)) continue;
      if (!open(x + 24, y)) spots.push({ x, y });
    }
    for (const s of spots) {
      tried++;
      Object.assign(f, { kind: "hush_moth", fly: true, x: s.x, y: s.y, state: "chase", act: null, dizzy: 0, leave: 0, hp: 1e6, max: 1e6, path: null, nextAt: 1e9 });
      for (let i = 0; i < 240; i++) { m.x = s.x - 40; m.y = s.y; m.hp = m.max; AB.step(a, 1 / 60); } // (the team keeps close on its west: it backs off east)
      if (!open(f.x, f.y)) overAtEnd++;
    }
  }
  assert.ok(tried >= 4, `found spots to try: ${tried}`);
  assert.equal(overAtEnd, 0, `${overAtEnd} of ${tried} moths ended over a wall or water`);
});
