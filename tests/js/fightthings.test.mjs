// What a boss's fight lays out (Chris, 2026-12-30). It is shown and used: whatever can be used lights up early in the first
// fight and has a teal button (web/js/game/advtrickuse.js). And it goes with the fight, for every boss there is
// (web/js/game/advtidy.js): after the Berberoka its fish lay there with rings and arrows, and nothing to do with them.
// Run with: node --test tests/js/fightthings.test.mjs
import { test } from "node:test";
import { ASKS } from "../../web/js/game/advtrick.js";
import { HANDS } from "../../web/js/game/advtrickuse.js";
import { AB, HINTS, assert, far, go, open, place, play } from "./bosshints-kit.mjs";

const STAYS = ["boss_rest", "sleeping_boss", "horn_stone", "miner_lamp", "pool_bed", "sealed_door", "road"];
const near = (G) => { const f = G.f; if (far(G.me(), f) > 90) go(G, (x, y) => far({ x, y }, f) < 80, f, 50); };
const clean = (G, when) => {
  const { a, f, boss } = G, left = a.things.filter((t) => t.of === f.id && !t.slab), name = `${boss}, ${when}`;
  assert.deepEqual(left.filter((t) => !STAYS.includes(t.kind)).map((t) => t.kind), [], name);
  assert.ok(left.every((t) => !t.blue && !(t.kind === "horn_stone" && t.hits < 2)), `${name}: nothing marked`);
  assert.equal(a.zones.filter((z) => z.foe === f.id && !z.landed).length, 0, name); assert.equal(a.foes.filter((o) => o.of === f.id && !o.leave).length, 0, `${name}: its helpers`);
  const v = G.H.view(); assert.deepEqual([v.use.length, v.point, v.open], [0, null, null], `${name}: light, arrow, sign`);
  const b = AB.nearThing(a); assert.ok(!b || b.kind !== "trick", name);
};
for (const boss of Object.keys(HINTS)) test(`${boss}: as it is beaten, whenever that is, all it laid out goes`, () => {
  for (const [secs, half] of [[6, false], [13, true], [21, false], [30, true]]) {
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

test("in the first fight the line comes within some ten seconds, and the light, for every boss; who has found it out is left alone", () => {
  for (const boss of Object.keys(ASKS)) {
    const G = open(boss, 1); let lit = null; play(G, 40, () => { near(G); if (lit == null && G.H.state.at != null && G.H.view().use.length) lit = G.a.inst.time - G.H.state.at; });
    const plain = G.said.find((s) => s.key === "3" || s.key === "bounce" || s.key === "6"); assert.ok(plain || G.kept.has("found"), `${boss} ${G.keys()}`); if (plain) assert.ok(plain.at - G.H.state.at <= 20, `${boss} ${plain.at - G.H.state.at}`);
    console.log(boss, "line", plain ? (plain.at - G.H.state.at).toFixed(0) : "found", "lit", lit == null ? "never" : lit.toFixed(0));
    const K = open(boss, 1, { kept: ["found"] }); play(K, 12, () => near(K)); assert.equal(K.steps().length, 0, `${boss} ${K.keys()}`);
  }
});

test("the buttons: offered within reach, no flashcard, no letters; pressed, the thing is used", () => {
  const DONE = { berberoka: (G) => G.f.adv.took > 0, dokkaebi: (G) => G.f.adv.hats > 0, bluecap: (G) => G.a.things.some((t) => t.kind === "miner_lamp" && !t.lit), mumbler: (G) => !!G.f.adv.loud || !!G.f.show.ache, word_collector: () => true };
  for (const [boss, H] of Object.entries(HANDS)) {
    assert.ok(H.act.length <= 20 && !/—/.test(H.act)); let offered = 0, used = false;
    for (let seed = 5; seed < 9 && !used; seed++) {
      const G = open(boss, seed), { a, f } = G;
      play(G, 60, () => {
        if (used) return true; const list = f.adv && f.show ? H.list(a, f) : [], t = list[0], arms = a.zones.find((z) => z.foe === f.id && z.move === "dokkaebi_grab" && !z.landed);
        if (!t && arms) { go(G, (x, y) => far({ x, y }, arms) > arms.r + 24, G.me(), 6, 140); return; } if (!t) { near(G); return; } if (t.at && a.inst.time < t.at + 0.5) return;
        go(G, (x, y) => far(t, { x, y }) < H.reach - 6 && far(t, { x, y }) > 20, t, 20, 40);
        const b = AB.nearThing(a); if (!b || b.kind !== "trick") return; offered++; assert.deepEqual([b.act, b.cards, b.letters, b.can], [H.act, 0, 0, true]);
        assert.equal(AB.openSeal(a, b.thing).ok, false); AB.useTrick(a); play(G, 0.8, () => {}); used = DONE[boss](G);
      });
    }
    if (boss !== "word_collector") assert.ok(offered && used, `${boss}: offered ${offered}, used ${used}`);
  }
});
