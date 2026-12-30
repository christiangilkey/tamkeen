// How hard Adventure's foes hit (Chris, 2026-12-30: "during this entire run, I didn't feel threatened at all. Like maybe
// attack should do like twice as much damage"): advbattle.js DANGER. The whole runs it was tuned by: tools/game_sim/adventure-run-sim.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { areaDone, newRun } from "../../web/js/game/adventure.js";
import { wantOf } from "../../web/js/game/advnear.js";
import * as AB from "../../web/js/game/advbattle.js";
import { HIT_UP } from "../../web/js/game/crowdbattle.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";

const DT = 1 / 30, ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
/** What one blow of `atk` takes, as a share of the creature's health, after `cleared` areas with `n` creatures. */
function blow({ cleared = 0, n = 1, atk = 20, items = {} } = {}) {
  const a = AB.newArea({ area: "willow", team: fighters(null, wildTeam(rng(4), n)), cards: 400, ask, rand: rng(5), seed: 977, auto: false, foes: ["inkling"],
    run: { v: 1, seed: 4, level: 1, area: "willow", seen: ["willow"], cleared, minutes: 0, letters: 0, items, relic: null, cards: 0, beaten: {}, hp: [], loop: 0 } });
  for (let i = 0; i < 90; i++) AB.step(a, DT);
  const m = a.inst.mine[a.inst.me], f = a.foes[0];
  for (const o of a.foes) { o.x = 40; o.y = 40; o.nextAt = 1e9; o.state = "wander"; }
  a.zones = []; m.hp = m.max; f.atk = atk; m.def = 20;
  a.zones.push({ id: ++a.seq, kind: "circle", x: m.x, y: m.y - HIT_UP, r: 30, move: "ink_nip", element: "dusk", foe: f.id, t: 0, warn: 0.1, landed: false, hit: false, look: null, after: null, high: true });
  for (let i = 0; i < 6; i++) AB.step(a, DT);
  assert.ok(m.hp < m.max, "it landed");
  return (m.max - m.hp) / m.max;
}
const near = (x, y, msg) => assert.ok(Math.abs(x - y) < 0.12 * y, `${msg}: ${x.toFixed(3)}, not ${y.toFixed(3)}`);

test("the first two areas are milder, every later one twice what it was tuned for", () => {
  const by = AB.DANGER.ease, team = AB.DANGER.by; // (a creature alone; a team)
  assert.ok(team[0] < team[1] && team[1] < team[2] && by[1] <= team[1]);
  assert.ok(by[0] <= by[1] && by[1] < by[2] && by.length === 3 && by[2] === 2);
  for (const [cleared, x] of [[0, by[0]], [1, by[1]], [2, by[2]], [5, by[2]]]) assert.equal(AB.dangerOf({ cleared }), x);
  assert.equal(AB.dangerOf(null), by[0]);
  near(blow({ cleared: 2, atk: 60 }) / blow({ cleared: 0, atk: 60 }), by[2] / by[0], "the blows themselves");
});

test("a bigger team is hit harder, since it stands up again", () => {
  assert.equal(AB.dangerOf({ cleared: 2 }, 3), 2 * (1 + 2 * AB.DANGER.team));
  assert.ok(AB.dangerOf({ cleared: 2 }, 3) / 3 < 2, "but a team is still worth having: three healths, never three times the blow");
});

test("no blow takes more than its share of the health, so none ends a creature from full", () => {
  for (const n of [1, 3]) for (const cleared of [0, 3]) assert.ok(blow({ cleared, n, atk: 9000 }) <= AB.DANGER.most + 0.01, `${n} creatures, ${cleared} areas done`);
  assert.ok(AB.DANGER.most <= 0.4);
});

test("a guardian hits a creature that is all alone half as hard again at most; teams and ordinary foes as before", () => {
  for (const cleared of [0, 1, 2, 4]) {
    assert.equal(AB.dangerOf({ cleared }, 1, true), Math.min(1.5, AB.dangerOf({ cleared })), `${cleared} areas done`);
    for (const n of [2, 3]) assert.equal(AB.dangerOf({ cleared }, n, true), AB.dangerOf({ cleared }, n));
  }
});

test("a creature that is all alone is let in gently: milder blows, a better rest after the first two areas, two foes at once until it handles them well", () => {
  const { alone, ease, by } = AB.DANGER;
  assert.ok(ease[0] < by[0] && ease[1] < by[1] && ease[2] === by[2] && alone < by[2]);
  const rest = (hp, cleared) => { const run = newRun({ first: "willow", level: 1 }); run.cleared = cleared; areaDone(run, { won: true, hp, items: {}, beaten: {} }); return run.hp; };
  assert.deepEqual(rest([0.2], 0).map((x) => +x.toFixed(2)), [0.8]);
  assert.deepEqual(rest([0.2], 2).map((x) => +x.toFixed(2)), [0.45], "from the third area on as everyone");
  assert.deepEqual(rest([0.2, 0], 0).map((x) => +x.toFixed(2)), [0.45, 0.25], "a team: as before");
  const near = (n, cleared, hand) => wantOf({ phase: "explore", run: { cleared, hand }, inst: { mine: Array.from({ length: n }, () => ({ hp: 100, max: 100 })) } });
  assert.deepEqual([near(1, 0, 1), near(1, 1, 1), near(3, 0, 1)], [2, 2, 3]);
  assert.ok(near(1, 0, 1.2) >= 3, "one that wins its fights easily meets as many as a team");
  assert.equal(near(1, 2, 1), near(3, 2, 1));
});
