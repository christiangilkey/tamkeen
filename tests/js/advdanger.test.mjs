// How hard Adventure's foes hit (Chris, 2026-12-30: "during this entire run, I didn't feel threatened at all. Like maybe
// attack should do like twice as much damage"): advbattle.js DANGER. The whole runs it was tuned by: tools/game_sim/adventure-run-sim.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { areaDone, newRun } from "../../web/js/game/adventure.js";
import { wantOf } from "../../web/js/game/advnear.js";
import { readFileSync } from "node:fs";
import { whoHurt, worstOf } from "../../web/js/game/whohurt.js";
import * as AB from "../../web/js/game/advbattle.js";
import * as LB from "../../web/js/game/livebattle.js";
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
  const by = new Map();
  for (let i = 0; i < 6; i++) whoHurt(by, AB.step(a, DT), a.foes);
  assert.equal(worstOf(by), f.guardian || f.kind, "the battle's own events tell who it was");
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
  for (const n of [1, 3]) for (const cleared of [0, 3]) assert.ok(blow({ cleared, n, atk: 9000 }) <= AB.DANGER.most * AB.DANGER.all + 0.01, `${n} creatures, ${cleared} areas done`);
  assert.ok(AB.DANGER.most <= 0.4);
});

test("everything that hurts the player's creature takes a quarter less than it did, by one number; its own blows, healing and shields don't ask it", () => {
  // (Chris, 2026-12-30: "I think now the game's a little bit too hard. ... It should be like 25% less damage")
  assert.equal(AB.DANGER.all, 0.75);
  const at = (all, f) => { const was = AB.DANGER.all; AB.DANGER.all = all; try { return f(); } finally { AB.DANGER.all = was; } };
  for (const o of [{ cleared: 0, atk: 60 }, { cleared: 4, atk: 60 }, { cleared: 2, n: 3, atk: 40 }, { cleared: 3, atk: 9000 }]) near(at(0.75, () => blow(o)) / at(1, () => blow(o)), 0.75, JSON.stringify(o));
  const straight = (harm, opts) => { const b = LB.newLiveBattle({ mine: fighters(null, wildTeam(rng(4), 1)), theirs: fighters(null, wildTeam(rng(5), 1)), rand: rng(6) }); if (harm) b.harm = harm; const f = LB.current(b, opts.side), hp = f.hp; LB.hurtFrom(b, opts.side, 40, opts); return hp - f.hp; };
  assert.deepEqual([straight(0.5, { side: "me" }), straight(0.5, { side: "me", whole: true }), straight(0.5, { side: "foe" }), straight(null, { side: "me" })], [20, 40, 40, 40], "pits, steam and logs; counted already; a foe; every other battle");
  const src = readFileSync(new URL("../../web/js/game/livebattle.js", import.meta.url), "utf8");
  assert.equal(src.split("harmOf(b, ").length - 1, 4, "a blow from outside, the spikes, an axe, the burning ground");
});

test("what a Stone-crowned foe throws back keeps to the same limit, however hard the hit was", () => {
  const thrown = (dmg) => {
    const a = AB.newArea({ area: "willow", team: fighters(null, wildTeam(rng(4), 1)), cards: 400, ask, rand: rng(5), seed: 977, auto: false, foes: ["inkling"],
      run: { v: 1, seed: 4, level: 1, area: "willow", seen: ["willow"], cleared: 3, minutes: 0, letters: 0, items: {}, relic: null, cards: 0, beaten: {}, hp: [], loop: 0 } });
    for (let i = 0; i < 90; i++) AB.step(a, DT);
    const m = a.inst.mine[a.inst.me], f = a.foes[0], ev = []; m.hp = m.max; m.grace = 0; a.popUntil = 0; a.zones = []; a.foes = [f]; f.elite = "stone"; f.hp = f.max = 1e6;
    AB.hurtFoe(a, f, dmg, ev); const lost = (m.max - m.hp) / m.max; assert.ok(lost > 0, "it does throw some back"); return lost;
  };
  assert.ok(thrown(60) < 0.2);
  assert.ok(thrown(5000) <= AB.DANGER.most * AB.DANGER.all + 0.01, String(thrown(5000)));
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

test("a lost run says what took the most health: the foe by its kind, or the ground", () => {
  const foes = [{ id: 1, kind: "inkling" }, { id: 2, guardian: "fire_out", kind: "boss" }], by = new Map(), hit = (foe, dmg, more = {}) => ({ kind: "hit", target: "me", foe, dmg, ...more });
  assert.equal(worstOf(by), null);
  whoHurt(by, [hit(1, 5), hit(1, 6), hit(2, 9), hit(77, 90), { kind: "hit", target: "foe", foe: 1, dmg: 99 }], foes);
  assert.equal(worstOf(by), "inkling");
  whoHurt(by, [{ kind: "terrain-tick", side: "me", dmg: 8 }, { kind: "terrain-tick", side: "me", heal: 50 }, { kind: "trap", side: "me", dmg: 7 }], foes);
  assert.equal(worstOf(by), "ground");
  assert.equal(worstOf(whoHurt(new Map(), [hit(2, 3)], foes)), "fire_out");
  const src = readFileSync(new URL("../../web/js/game/adventure-ui.js", import.meta.url), "utf8");
  assert.ok(src.includes("(hints && hints.lost()) || worstSaid(hurtBy)"));
});
