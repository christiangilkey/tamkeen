// A beaten foe's loose letters fly to the player from anywhere (the owner, 2026-12-25; advbattle.js LETTER_FLY).
import { test } from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";

const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const area = (seed = 7) => { const rand = rng(seed); return AB.newArea({ team: fighters(null, wildTeam(rand, 3)), cards: 400, ask, rand, seed }); };
const me = (a) => a.inst.mine[a.inst.me];
const far = (a) => a.foes.filter((f) => !f.leave).map((f) => ({ f, d: Math.hypot(f.x - me(a).x, f.y - me(a).y) })).sort((p, q) => q.d - p.d)[0];
const ours = (a) => a.drops.filter((d) => d.fly);
const run = (a, s) => { const ev = []; for (let i = 0; i < s * 60 && !a.over; i++) ev.push(...AB.step(a, 1 / 60)); return ev; };

test("a foe beaten far away: every letter reaches the player, standing still, across whatever lies between", () => {
  for (const seed of [3, 7, 11, 19]) {
    const a = area(seed), { f, d } = far(a);
    assert.ok(d > AB.MAGNET_R * 3, `far enough to mean something: ${Math.round(d)}`);
    AB.hurtFoe(a, f, 1e9, []);
    const n = ours(a).reduce((t, l) => t + l.n, 0), had = a.run.letters;
    assert.ok(n > 0);
    run(a, 6);
    assert.equal(ours(a).length, 0, "none left on the way");
    assert.ok(a.run.letters >= had + n, "and all of them counted");
  }
});

test("they scatter for a moment first, and never pass the player by", () => {
  const a = area(5), { f } = far(a);
  AB.hurtFoe(a, f, 1e9, []);
  const was = ours(a).map((d) => [d.id, d.x, d.y]);
  run(a, 0.3);
  for (const [id, x, y] of was) { const d = a.drops.find((o) => o.id === id); assert.deepEqual([d.x, d.y], [x, y]); }
  let last = new Map();
  for (let i = 0; i < 60 * 6 && ours(a).length; i++) {
    AB.step(a, 1 / 60);
    for (const d of ours(a)) { const r = Math.hypot(d.x - me(a).x, d.y - me(a).y); if (last.has(d.id)) assert.ok(r <= last.get(d.id) + 4, "always nearer"); last.set(d.id, r); }
  }
  assert.equal(ours(a).length, 0);
});

test("letters lying in the world stay where they are until the player comes near", () => {
  const a = area(9), m = me(a);
  a.drops.push({ id: 90001, kind: "letters", n: 5, x: m.x + 400, y: m.y, t: 1, shape: 0 });
  a.foes = [];
  run(a, 2);
  const d = a.drops.find((o) => o.id === 90001);
  assert.ok(d && d.x === a.drops.find((o) => o.id === 90001).x && Math.abs(d.x - (m.x + 400)) < 60);
});

test("an area won with letters still on the way: they are the player's; an area lost pays nothing extra", () => {
  for (const won of [true, false]) {
    const a = area(13), { f } = far(a);
    AB.hurtFoe(a, f, 1e9, []);
    const n = ours(a).reduce((t, l) => t + l.n, 0), had = a.run.letters;
    if (won) a.phase = "cleared";
    AB.quit(a);
    assert.equal(a.won, won);
    assert.equal(a.run.letters, won ? had + n : had);
  }
});
