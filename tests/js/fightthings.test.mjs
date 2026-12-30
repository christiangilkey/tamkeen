// What a boss's fight lays out goes with the fight, for every boss there is (web/js/game/advtidy.js; Chris, 2026-12-30): after the Berberoka its fish lay there with rings and arrows, and nothing to do with them.
// Run with: node --test tests/js/fightthings.test.mjs
import { test } from "node:test";
import { AB, HINTS, assert, far, go, open, place, play } from "./bosshints-kit.mjs";

const STAYS = ["boss_rest", "sleeping_boss", "horn_stone", "miner_lamp", "pool_bed", "sealed_door", "road"];
const near = (G) => { const f = G.f; if (far(G.me(), f) > 90) go(G, (x, y) => far({ x, y }, f) < 80, f, 50); };
const clean = (G, when) => {
  const { a, f, boss } = G, left = a.things.filter((t) => t.of === f.id && !t.slab), name = `${boss}, ${when}`;
  assert.deepEqual(left.filter((t) => !STAYS.includes(t.kind)).map((t) => t.kind), [], name);
  assert.ok(left.every((t) => !t.blue && !(t.kind === "horn_stone" && t.hits < 2)), `${name}: nothing marked`);
  assert.equal(a.zones.filter((z) => z.foe === f.id && !z.landed).length, 0, name); assert.equal(a.foes.filter((o) => o.of === f.id && !o.leave).length, 0, `${name}: its helpers`);
  const v = G.H.view(); assert.deepEqual([v.use.length, v.open], [0, null], `${name}: light, arrow, sign`);
  const b = AB.nearThing(a); assert.ok(!b || b.kind !== "trick", name);
};
for (const boss of Object.keys(HINTS)) test(`${boss}: as it is beaten, whenever that is, all it laid out goes`, () => {
  for (const secs of [6, 13, 21, 34]) for (const half of [false, true]) {
    const G = open(boss, 5), { a, f } = G; let laid = 0;
    play(G, secs, () => { near(G); if (half) f.hp = Math.min(f.hp, f.max * 0.45); laid = Math.max(laid, a.things.filter((t) => t.of === f.id).length); });
    if (f.leave) continue; // (El Testigo may be read to rest)
    f.hidden = false; f.under = false; f.worn = false; a.finish = false; const ev = []; for (let k = 0; k < 40 && !f.leave; k++) AB.hurtFoe(a, f, f.max * 9, ev, { self: true });
    assert.ok(f.leave, boss); a.over = false; G.H.hear(ev); G.H.tick(); clean(G, `beaten at ${secs} s`);
    for (let k = 0; k < 60; k++) { const more = AB.step(a, 1 / 30); G.H.hear(more); G.H.tick(); } clean(G, `2 s after, beaten at ${secs} s`);
  }
});

test("left behind, a mini boss goes home, and nothing of the fight stays lying about", () => {
  for (const boss of Object.keys(HINTS).filter((b) => HINTS[b].mini)) for (const secs of [8, 17]) {
    const G = open(boss, 5), { a, f } = G, home = a.things.filter((t) => t.of === f.id).map((t) => t.kind).sort();
    play(G, secs, () => near(G)); const x = f.x > a.width / 2 ? 30 : a.width - 30, y = f.y > a.height / 2 ? 30 : a.height - 30;
    play(G, 3, () => { Object.assign(G.me(), { x, y }); });
    if (f.adv.mode !== "rest") continue; // (one that keeps no leash)
    assert.deepEqual(a.things.filter((t) => t.of === f.id && !["gold_lump", "horn_stone"].includes(t.kind)).map((t) => t.kind).sort(), home.filter((k) => !["gold_lump", "horn_stone"].includes(k)), `${boss} ${secs}`); assert.equal(a.zones.filter((z) => z.foe === f.id && !z.landed).length, 0, boss); assert.equal(G.H.view().use.length, 0, boss);
  }
});
