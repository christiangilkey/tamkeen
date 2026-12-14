// The owner, 2026-12-13 (adv-boss-crowd, B): once a guardian wakes, no new foes come; the foes already there stay.
// The foe director only spends its points while the area is being explored (advbattle.js director: a.phase "explore"),
// and waking the Waystone's guardian sets a.phase = "guardian". This keeps it so. A foe's own moves still act
// (the Word Collector's makings and jars are his attacks; a pack's first foe calls in its pack), so those are left out.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import * as LBX from "../../web/js/game/livebattle.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";

const askX = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const bossOwn = (f) => f.guardian || f.calledBy || f.jarOf || f.packOf || f.plantedBy;

test("a guardian awake: the foe director sends no new foes, and the foes already there stay", () => {
  for (const [area, seed] of [["willow", 3], ["ember", 17], ["fort", 29], ["archive", 3]]) {
    const a = AB.newArea({ area, team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask: askX, rand: rng(seed + 1), seed, auto: true });
    const way = a.things.find((t) => t.kind === "waystone");
    const m = LBX.current(a.inst, "me");
    m.x = way.x; m.y = way.y;
    AB.step(a, 0.02);
    assert.equal(AB.openSeal(a, way.id).ok, true, area);
    for (let i = 0, ms = 1e6; i < 40 && a.seal; i++) AB.sealAnswer(a, { redo: false, correct: true }, (ms += 7000));
    AB.closeSeal(a);
    assert.equal(a.phase, "guardian", `${area}: the guardian is awake`);
    const there = new Set(a.foes.filter((f) => !f.leave).map((f) => f.id));
    assert.ok(there.size > 1, `${area}: foes were about when it woke`);
    const seq = a.seq;
    for (let t = 0; t < 40 && !a.over && a.phase === "guardian"; t += 0.05) {
      AB.step(a, 0.05);
      const fresh = a.foes.filter((f) => f.id > seq && !bossOwn(f));
      assert.deepEqual(fresh.map((f) => f.kind), [], `${area}: no new foes after the guardian woke`);
    }
  }
});
