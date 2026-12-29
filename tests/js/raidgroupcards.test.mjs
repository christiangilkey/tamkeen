// A group raid with everybody's own flashcards (prototype raid_cards; the owner, 2026-12-28): the raid goes on round an
// open card, whose player stands still under a shield for 12 seconds; how a card was marked never leaves the device; one
// app without it and the whole raid keeps its questions. The devices are raidlive.js's own links on a stand-in channel.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { GROUP_TUNE, formOf } from "../../web/js/game/battleform.js";
import * as CB from "../../web/js/game/crowdbattle.js";
import { newGenome, rng } from "../../web/js/game/genome.js";
import * as LB from "../../web/js/game/livebattle.js";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { raidNet } from "../../web/js/game/raidlive.js";
import { groupTrials } from "../../tools/game_sim/raid-cards.mjs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const TILE = 16, field = () => { const cols = 44, rows = 30, tiles = Array(cols * rows).fill("grass"); return { seed: 1, theme: "meadow", cols, rows, width: cols * TILE, height: rows * TILE, base: "grass", tiles, props: [], propTiles: tiles.map(() => null), solid: tiles.map(() => false), starts: { me: { x: 100, y: 200 }, foe: { x: 500, y: 200 } } }; };
const DT = 1 / 30;
const genome = (seed) => ({ ...newGenome(seed, "ember"), growth: 0.9, loadout: ["tackle"] });

/** Three devices in one raid; `has`: whose app fights with cards. `sent`: every message that went over the channel. */
async function party(has = { a: true, b: true, c: true }) {
  const ids = Object.keys(has), clock = { t: 100 }, ears = {}, queues = Object.fromEntries(ids.map((d) => [d, []])), cut = {}, sent = [], nets = {}, face = {}, asked = [];
  for (const d of ids) {
    nets[d] = raidNet({ raid: { raid: "r", boss: "forgetting", seed: 7, opener: "a", members: ids.map((id) => ({ id, username: `user_${id}` })) }, me: d, team: [genome(d.charCodeAt(0)), genome(d.charCodeAt(0) + 50)], cards: 90, ownCards: has[d],
      focus: true, makeMap: field, now: () => clock.t, rand: rng(5), online: () => true, report: async () => null,
      transport: { send: (m) => { if (cut[d]) return; sent.push([d, m]); for (const o of ids) if (o !== d) queues[o].push(JSON.parse(JSON.stringify(m))); }, onMessage: (f) => { ears[d] = f; }, joined: () => true, close() {} } });
    nets[d].attach({});
  }
  const deliver = () => { for (const d of ids) for (const m of queues[d].splice(0)) if (!cut[d]) ears[d](m); };
  const all = Promise.all(ids.map((d) => nets[d].connect()));
  for (let i = 0; i < 8; i++) { deliver(); clock.t += 0.2; await new Promise((r) => setTimeout(r, 0)); }
  await all;
  for (const d of ids) face[d] = nets[d].start({ ask: () => { asked.push(d); return { uid: `w-${d}`, prompt: "p", sentence: "", options: ["x", "y", "z", "q"], answer: 0 }; } });
  const p = { ids, nets, face, cut, sent, asked, clock, crowd: () => nets.a.battle };
  p.run = (s) => { const ev = Object.fromEntries(ids.map((d) => [d, []])); for (let t = 0; t < s; t += DT) { clock.t += DT; deliver(); for (const d of ids) if (!cut[d]) ev[d].push(...nets[d].engine.step(face[d], DT)); } return ev; };
  p.creature = (d) => LB.current(p.crowd().byId.get(d).inst, "me");
  p.quiet = () => { p.crowd().nextBossAt = 1e9; p.crowd().nextMeaningAt = 1e9; };
  p.press = (d) => { const f = p.creature(d); f.x = p.crowd().boss.x - 34; f.y = p.crowd().boss.y; f.cd = {}; nets[d].engine.input(face[d], { attack: "tackle" }); return p.run(0.6); };
  p.quiet();
  open.push(p);
  return p;
}
const open = [];
test.after(() => { for (const p of open) for (const d of p.ids) p.nets[d].stop(); }); // (their heartbeats would keep the tests running)

test("with every app in it, an attack opens the player's own card; the raid goes on, and the others play", async () => {
  const p = await party();
  for (const d of p.ids) { assert.equal(p.nets[d].ownCards, true); assert.equal(formOf({ mode: "raid", net: p.nets[d] }).question, "card"); assert.equal(formOf({ mode: "raid", net: p.nets[d] }).pause, false); }
  for (const d of ["b", "a"]) {
    assert.ok(p.press(d)[d].some((e) => e.kind === "card-open"), `${d}'s card`);
    assert.ok(p.face[d].quiz.card);
  }
  assert.ok(!p.run(0.2).c.some((e) => e.kind === "card-open"), "nobody else's screen opens one");
  const t = p.crowd().time, was = p.creature("b").x, c = p.creature("c").x;
  p.nets.b.engine.input(p.face.b, { move: { x: 1, y: 0 } }); p.nets.c.engine.input(p.face.c, { move: { x: 1, y: 0 } });
  p.run(1);
  assert.ok(p.crowd().time > t + 0.9, "the clock runs");
  assert.ok(Math.abs(p.creature("b").x - was) < 3, "the one reading stands still");
  assert.ok(p.creature("c").x > c + 5, "the others walk");
  assert.deepEqual(p.asked, [], "no question is made up for anybody");
});

test("a guest's card and the host's do the same, however they are marked, and the mark never leaves the device", async () => {
  const dealt = async (d, remembered) => {
    const p = await party(); p.press(d); p.run(1);
    const hp = p.crowd().boss.hp;
    p.nets[d].engine.cardAnswer(p.face[d], { remembered, ms: 3000 }); assert.equal(p.face[d].quiz && p.face[d].quiz.card, null);
    p.run(4); // (the host has its aim moment first)
    assert.equal(p.face[d].answers.cards, 1, "counted on its own screen");
    assert.equal(CB.result(p.crowd(), d).right + CB.result(p.crowd(), d).wrong, 0);
    assert.ok(!/remembered|w-/.test(JSON.stringify(p.sent.filter(([, m]) => m.t !== "s"))), "how, and which word, stay here");
    assert.ok(!/remembered/.test(JSON.stringify(p.sent.map(([, m]) => m.events || []))), "nor in the host's pictures");
    return hp - p.crowd().boss.hp;
  };
  for (const d of ["a", "b"]) { const x = await dealt(d, true), y = await dealt(d, false); assert.ok(x > 0, d); assert.equal(x, y, d); }
});

test("put away: nothing goes off, and the attack isn't used up", async () => {
  for (const d of ["a", "b"]) {
    const p = await party(); p.press(d); const hp = p.crowd().boss.hp;
    p.nets[d].engine.cardCancel(p.face[d]); p.nets[d].engine.cancelWait(p.face[d]); p.run(1.2);
    assert.equal(p.crowd().boss.hp, hp);
    assert.equal(p.face[d].answers.cards, 0);
    assert.ok(p.press(d)[d].some((e) => e.kind === "card-open"), "and again");
  }
});

test("the shield holds 12 seconds, then the card stays open without it", async () => {
  const p = await party(); p.press("b");
  const hit = () => { const b = p.crowd(), f = p.creature("b"), hp = f.hp; b.zones.push({ id: ++b.seq, move: "echo_fog", element: "dusk", kind: "circle", t: 0, warn: 0.2, landed: false, x: f.x, y: f.y - 8, r: 30, hit: [], born: b.time }); p.run(0.5); const lost = hp - p.creature("b").hp; return lost; };
  assert.equal(hit(), 0);
  assert.ok(p.nets.b.view().focus > 10 && p.nets.b.view().focus <= CB.CARD_SHIELD_S, "drawn on its own screen");
  p.run(12);
  assert.equal(p.nets.b.view().focus, 0);
  assert.ok(p.face.b.quiz.card, "no time runs out on the card");
  p.run(20);
  assert.ok(p.face.b.quiz && p.face.b.quiz.card);
  assert.ok(hit() > 0);
});

test("one app without it: questions for everybody, as before", async () => {
  const p = await party({ a: true, b: true, c: false });
  for (const d of p.ids) { assert.equal(p.nets[d].ownCards, false); assert.equal(formOf({ mode: "raid", net: p.nets[d] }).question, "walk"); }
  assert.equal(p.crowd().cardLive, false);
  p.press("b");
  assert.ok(p.face.b.quiz.q && !p.face.b.quiz.card);
  assert.deepEqual([...new Set(p.asked)], ["b"]);
});

test("the host gone: another device carries on with cards, and the count of cards is kept", async () => {
  const p = await party(); p.press("c"); p.run(0.8); p.nets.c.engine.cardAnswer(p.face.c, { ms: 3000 }); p.run(1);
  assert.equal(p.face.c.answers.cards, 1);
  p.press("c"); p.cut.a = true;
  p.run(14);
  const host = ["b", "c"].find((d) => !p.nets[d].guest);
  assert.ok(host, "somebody took over");
  assert.equal(p.face.c.answers.cards, 1);
  const f = LB.current(p.nets[host].battle.byId.get("c").inst, "me"), b = p.nets[host].battle;
  b.nextBossAt = 1e9; b.nextMeaningAt = 1e9;
  if (p.face.c.quiz) p.nets.c.engine.cardCancel(p.face.c);
  p.run(2.5); f.x = b.boss.x - 34; f.y = b.boss.y; f.cd = {};
  p.nets.c.engine.input(p.face.c, { attack: "tackle" }); p.run(0.8);
  assert.ok(p.face.c.quiz && p.face.c.quiz.card);
  p.nets.c.engine.cardAnswer(p.face.c, { ms: 3000 }); p.run(1);
  assert.equal(p.face.c.answers.cards, 2);
});

test("at a word stone: a card, and the lights wait while somebody reads one there", () => {
  const b = CB.newCrowdBattle({ players: ["a", "b"].map((id, i) => ({ id, team: fighters(null, wildTeam(rng(i + 1), 2)), cards: 90 })), map: field(), seed: 3, boss: "ifrit", me: "a", rand: rng(9), variants: true, cardLive: true, ...GROUP_TUNE });
  const run = (s) => { const ev = []; for (let t = 0; t < s; t += DT) ev.push(...CB.step(b, DT)); return ev; };
  b.nextBossAt = 1e9; b.nextMeaningAt = 1e9; b.boss.hp = b.boss.max * 0.5; run(0.1);
  const stand = (id, k) => { const f = LB.current(b.byId.get(id).inst, "me"); f.x = b.shield.stones[k].x; f.y = b.shield.stones[k].y; };
  stand("a", 0); run(0.1); CB.cardAnswer(b, { ms: 3000 }, "a");
  assert.ok(b.shield.stones[0].lit);
  LB.current(b.byId.get("a").inst, "me").x = 40;
  const left = b.shield.stones[0].until - b.time;
  stand("b", 1); run(5);
  assert.ok(Math.abs(b.shield.stones[0].until - b.time - left) < 0.2, "it waited");
  assert.ok(CB.remoteAnswer(b, "b", true, false).some((e) => e.kind === "stone-lit"));
});

test("hidden, and never without battle_same", () => {
  const row = (Array.isArray(PROTOTYPES) ? PROTOTYPES.find((x) => x.id === "raid_cards") : PROTOTYPES.raid_cards);
  assert.equal(row.released, false);
  assert.match(read("web/js/game/raid-ui.js"), /ownCards: feature\("battle_same"\) && feature\("raid_cards"\)/);
});

test("about 25 cards a player, 3 to 4 minutes (a small trial; the big one is tools/game_sim/raid-cards.mjs --group)", () => {
  for (const size of [2, 3]) {
    const r = groupTrials("ifrit", { n: 3, size });
    assert.ok(r.cards > 18 && r.cards < 32, `${size}: ${r.cards} cards`);
    assert.ok(r.seconds > 140 && r.seconds < 270, `${size}: ${r.seconds} s`);
    assert.ok(r.won > 0.6);
  }
});
