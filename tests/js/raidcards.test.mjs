// The practice raid with the player's own flashcards (prototype battle_same, step 5): everybody waits while a card is
// open, a marked card always counts, however it was marked, and without the option a raid is as it was.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { RAID_TUNE, formOf } from "../../web/js/game/battleform.js";
import * as CB from "../../web/js/game/crowdbattle.js";
import { rng } from "../../web/js/game/genome.js";
import * as LB from "../../web/js/game/livebattle.js";
import { practiceNet } from "../../web/js/game/raidlive.js";
import { raidTrials } from "../../tools/game_sim/raid-cards.mjs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const TILE = 16, field = () => { const cols = 44, rows = 30, tiles = Array(cols * rows).fill("grass"); return { seed: 1, theme: "meadow", cols, rows, width: cols * TILE, height: rows * TILE, base: "grass", tiles, props: [], propTiles: tiles.map(() => null), starts: { me: { x: 280, y: 240 }, foe: { x: 420, y: 240 } } }; };
const team = (n) => fighters(null, wildTeam(rng(n), 2));
function raid(o = {}) {
  const b = CB.newCrowdBattle({ players: [{ id: "me", team: team(1), cards: 90 }, { id: "ally0", username: "Helper", team: team(2), cards: 90, auto: true }], map: field(), seed: 3, me: "me", rand: rng(9), autoAnswer: { right: 0.75, delay: 2.2 },
    ask: () => { if (!o.asks) throw new Error("no question is asked"); return { uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0 }; }, cardMode: true, ...o });
  b.nextBossAt = 1e9; b.nextMeaningAt = 1e9;
  for (const f of b.byId.get("me").inst.mine) f.moves = ["tackle"];
  return b;
}
const run = (b, s) => { const ev = []; for (let t = 0; t < s; t += 1 / 60) ev.push(...CB.step(b, 1 / 60)); return ev; };
const beside = (b) => { const f = LB.current(b.byId.get("me").inst, "me"); f.x = b.boss.x - 34; f.y = b.boss.y; f.cd = {}; };
const press = (b) => { beside(b); CB.input(b, { attack: "tackle" }); return run(b, 0.05); };

test("an attack opens a card and the whole raid waits for it: the clock, the boss, the helpers", () => {
  const b = raid();
  run(b, 0.5);
  assert.ok(press(b).some((e) => e.kind === "card-open"));
  assert.ok(CB.cardOpen(b));
  const was = JSON.stringify([b.time, b.boss.x, b.boss.hp, b.players.map((p) => { const f = LB.current(p.inst, "me"); return [f.x, f.y, f.hp]; })]);
  assert.deepEqual(run(b, 5), []);
  assert.equal(JSON.stringify([b.time, b.boss.x, b.boss.hp, b.players.map((p) => { const f = LB.current(p.inst, "me"); return [f.x, f.y, f.hp]; })]), was);
});

test("remembered or not, the attack lands the same; too quick doesn't count; put away, nothing goes off", () => {
  const dealt = (remembered) => { const b = raid(); b.byId.get("ally0").out = true; run(b, 0.2); press(b); const hp = b.boss.hp; assert.equal(CB.cardAnswer(b, { remembered, ms: 200 })[0].kind, "card-fast"); assert.ok(CB.cardOpen(b)); CB.cardAnswer(b, { remembered, ms: 3000 }); CB.input(b, { fire: true }); run(b, 1.5); return hp - b.boss.hp; };
  assert.ok(dealt(true) > 0);
  assert.equal(dealt(true), dealt(false));
  const b = raid(), hp = b.boss.hp; b.byId.get("ally0").out = true;
  press(b); assert.equal(CB.cardCancel(b)[0].kind, "card-cancel"); run(b, 1.5);
  assert.equal(b.boss.hp, hp);
  assert.equal(CB.result(b).cards, 0);
});

test("a word stone opens a card too, and any mark lights it", () => {
  for (const remembered of [true, false]) {
    const b = raid(); b.byId.get("ally0").out = true;
    b.boss.hp = b.boss.max * 0.5;
    run(b, 0.05);
    assert.ok(b.shield, "the shield is up");
    const f = LB.current(b.byId.get("me").inst, "me"), st = b.shield.stones[0];
    f.x = st.x; f.y = st.y;
    assert.ok(run(b, 0.1).some((e) => e.kind === "card-open" && e.move === "word_stone"));
    CB.cardCancel(b); assert.ok(!run(b, 0.5).some((e) => e.kind === "card-open"), "not again at once");
    b.byId.get("me").stoneWait = 0; f.x = st.x; f.y = st.y; run(b, 0.1);
    const ev = CB.cardAnswer(b, { remembered, ms: 3000 });
    assert.ok(ev.some((e) => e.kind === "stone-lit") && !ev.some((e) => e.kind === "answer"));
    assert.ok(st.lit);
    assert.equal(CB.result(b).cards, 1);
    assert.equal(CB.result(b).right + CB.result(b).wrong, 0, "nothing is counted right or wrong");
  }
});

test("a practice raid with the switch only; a group raid only when every app in it has raid_cards (raidgroupcards.test.mjs)", () => {
  const net = (o) => practiceNet({ boss: "forgetting", team: team(4), makeMap: field, seed: 7, ...o });
  assert.equal(formOf({ mode: "raid", net: net({ cardMode: true }) }).question, "card");
  assert.equal(formOf({ mode: "raid", net: net({}) }).question, "walk");
  assert.equal(formOf({ mode: "raid", net: { raid: true } }).question, "walk");
  const n = net({ cardMode: true, tune: RAID_TUNE }), face = n.start({ ask: () => null });
  assert.equal(n.battle.zoneHit, RAID_TUNE.zoneHit);
  LB.current(n.battle.byId.get("me").inst, "me").moves = ["tackle"]; n.battle.nextBossAt = 1e9; beside(n.battle);
  n.engine.input(face, { attack: "tackle" }); n.engine.step(face, 0.05);
  assert.ok(face.quiz && face.quiz.card);
  assert.equal(n.engine.cardAnswer(face, { ms: 3000 })[0].kind, "card-answer");
  assert.equal(face.answers.cards, 1);
  assert.match(read("web/js/game/raid-ui.js"), /cardMode: feature\("battle_same"\), tune: feature\("battle_same"\) \? RAID_TUNE : \{\}/);
  assert.match(read("web/js/game/livebattle-ui.js"), /const CARDS = SAME && \(!NET \|\| !!\(NET\.raid && NET\.ownCards\)\) && FORM\.question === "card";/);
  assert.ok(!/cardMode/.test(read("web/js/game/partylive.js")), "nobody's world waits in a group raid");
});

test("a raid without the option asks as before", () => {
  const b = raid({ cardMode: false, asks: true });
  press(b);
  assert.ok(b.byId.get("me").inst.quiz.q && !CB.cardOpen(b));
  const t = b.time; run(b, 0.5);
  assert.ok(b.time > t, "and nothing waits");
});

test("about as hard as with questions (a small trial; the big one is tools/game_sim/raid-cards.mjs)", () => {
  const q = raidTrials("ifrit", { n: 6 }), c = raidTrials("ifrit", { n: 6, cards: true });
  assert.ok(Math.abs(q.won - c.won) <= 0.5, `${q.won} and ${c.won}`);
  assert.ok(c.asked < q.asked * 1.25, `${q.asked} questions, ${c.asked} cards`);
});
