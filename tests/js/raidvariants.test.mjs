// Raid bosses unlike Adventure's (prototype "raid_variants"; the owner's raid decisions 1-7, 2026-12-13).
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import * as V from "../../web/js/game/raidvariants.js";
import * as CB from "../../web/js/game/crowdbattle.js";
import { BOSS_LOOK, BOSS_MOVES, RAID_BOSSES, bossMove, moveBoss } from "../../web/js/game/raid.js";
import { GUARDIANS } from "../../web/js/game/advfoes.js";
import { newGenome } from "../../web/js/game/genome.js";
import { TILE, current } from "../../web/js/game/livebattle.js";

const field = () => {
  const cols = 60, rows = 40;
  return { seed: 1, theme: "meadow", cols, rows, width: cols * TILE, height: rows * TILE, base: "grass", tiles: Array(cols * rows).fill("grass"),
    props: [], propTiles: Array(cols * rows).fill(null), starts: { me: { x: 10 * TILE + 8, y: 20 * TILE + 8 }, foe: { x: 30 * TILE + 8, y: 20 * TILE + 8 } } };
};
const g = (s) => ({ ...newGenome(s, "ember"), growth: 0.9, loadout: ["tackle"] });
const battle = (opts = {}, n = 2) => CB.newCrowdBattle({ players: Array.from({ length: n }, (_, i) => ({ id: "p" + i, team: [g(3 + i)], cards: 50 })), map: field(), boss: "marid", me: "p0", ...opts });
const seedFor = (want) => { for (let s = 1; s < 5000; s++) if (V.moodFor(s) === want) return s; throw new Error(want); };

test("the mood and the colour version come from the raid's seed: the same on every device, every mood and version turning up (decisions 1-4, 6 A)", () => {
  const moods = new Map(), looks = new Map();
  for (let s = 1; s <= 6000; s++) {
    assert.equal(V.moodFor(s), V.moodFor(s));
    const m = V.moodFor(s) || "calm";
    moods.set(m, (moods.get(m) || 0) + 1);
    const l = V.lookFor("ifrit", s);
    looks.set(l, (looks.get(l) || 0) + 1);
  }
  assert.deepEqual([...moods.keys()].sort(), ["calm", ...V.MOOD_IDS].sort());
  const calm = moods.get("calm") / 6000;
  assert.ok(calm > 0.13 && calm < 0.2, `about one raid in six is calm (${calm})`);
  assert.deepEqual([...looks.keys()].sort(), ["base", ...Object.keys(V.LOOKS.ifrit)].sort(), "today's colours are one of the versions");
  assert.equal(V.lookFor("forgetting", 7), "base", "The Forgetting has no Adventure twin: today's colours");
});

test("raid-only things are new: no Adventure guardian's move, colour or picture is changed (agreed with the foes chat)", () => {
  const guardianMoves = new Set(Object.values(GUARDIANS).flatMap((x) => x.moves));
  for (const m of BOSS_MOVES.filter((x) => x.mood)) {
    assert.ok(!guardianMoves.has(m.id), `${m.id} is no guardian's`);
    assert.equal(moveBoss(m.id), null, "no boss has a mood's move in its own moves");
  }
  for (const boss of Object.keys(V.LOOKS)) {
    assert.ok(RAID_BOSSES[boss] && BOSS_LOOK[boss], boss);
    for (const look of Object.keys(V.LOOKS[boss])) {
      assert.ok(V.lookColours(boss, look), `${boss}/${look} has its own colours, under a new key`);
      for (const [from, to] of Object.entries(V.LOOKS[boss][look].swap)) assert.match(from + to, /^#[0-9a-f]{6}#[0-9a-f]{6}$/);
    }
  }
  assert.equal(V.lookColours("marid", "base"), null, "today's colours are BOSS_LOOK's, unchanged");
  for (const boss of Object.keys(V.LOOKS)) assert.ok(existsSync(new URL(`../../web/game-art/boss/${boss}/idle.png`, import.meta.url)), "today's drawing stays where it is");
});

test("off (the prototype not on): no mood, today's colours; on: the seed's", () => {
  const off = battle({ seed: seedFor("enraged") });
  assert.equal(off.mood, null);
  assert.equal(off.look, "base");
  const s = seedFor("enraged");
  const on = battle({ seed: s, variants: true });
  assert.equal(on.mood, "enraged");
  assert.equal(on.look, V.lookFor("marid", s));
  assert.equal(on.boss.max, Math.round(off.boss.max * V.MOODS.enraged.hp), "Enraged: less health");
  assert.equal(CB.view(on, "p0").raid.mood, "enraged");
});

test("the host's picture carries the mood and the colours; a guest takes them, and a bad one is ignored", () => {
  const host = battle({ seed: seedFor("echoing"), variants: true });
  const guest = battle({ seed: seedFor("swarming") });
  const snap = JSON.parse(JSON.stringify(CB.snapshot(host)));
  CB.applySnapshot(guest, snap, "p1");
  assert.equal(guest.mood, "echoing");
  assert.equal(guest.look, host.look);
  CB.applySnapshot(guest, { ...snap, mood: "lava_lord", look: "../../etc" }, "p1");
  assert.equal(guest.mood, null);
  assert.equal(guest.look, host.look);
  const calm = battle({ seed: seedFor(null) });
  CB.applySnapshot(guest, JSON.parse(JSON.stringify(CB.snapshot(calm))), "p1");
  assert.equal(guest.mood, null, "a host without the prototype: no mood");
});

const run = (b, s) => { const ev = []; for (let t = 0; t < s; t += 0.05) ev.push(...CB.step(b, 0.05)); return ev; };

test("Swarming: every so often a chaser after each player, in the boss's element; Restless: it jumps", () => {
  const sw = battle({ seed: seedFor("swarming"), variants: true });
  sw.nextBossAt = 1e9; sw.nextMeaningAt = 1e9;
  run(sw, V.MOODS.swarming.every + 0.2);
  const chasers = sw.zones.filter((z) => z.move === "swarm_chaser");
  assert.equal(chasers.length, 2, "one each");
  assert.ok(chasers.every((z) => z.element === "spark"), "the Marid's element");
  assert.ok(bossMove("swarm_chaser").homing);
  const re = battle({ seed: seedFor("restless"), variants: true });
  re.nextBossAt = 1e9; re.nextMeaningAt = 1e9;
  const at = { x: re.boss.x, y: re.boss.y };
  const ev = run(re, V.MOODS.restless.every + 0.2);
  const hop = ev.find((e) => e.kind === "boss-hop");
  assert.ok(hop, "it jumps");
  assert.deepEqual({ x: hop.x0, y: hop.y0 }, at);
  assert.ok(Math.hypot(re.boss.x - at.x, re.boss.y - at.y) > 10);
});

test("Echoing: an attack can land again on the same spot a moment later; Frostbound: longer warnings, slower, harder hits", () => {
  const ec = battle({ seed: seedFor("echoing"), variants: true, rand: () => 0 });
  CB.openZones(ec, "stopper_slam");
  const [first, again] = ec.zones;
  assert.ok(again && again.echo, "an echo");
  assert.equal(again.x, first.x);
  assert.equal(first.t - again.t, V.MOODS.echoing.after);
  const fr = battle({ seed: seedFor("frostbound"), variants: true });
  CB.openZones(fr, "stopper_slam");
  const plain = battle({});
  CB.openZones(plain, "stopper_slam");
  assert.equal(fr.zones[0].warn, plain.zones[0].warn + V.MOODS.frostbound.warn);
  // its hit: Frostbound's share harder
  const hit = (b) => { const p = b.byId.get("p0"), f = current(p.inst, "me"); const before = f.hp; b.zones = []; CB.openZones(b, "stopper_slam"); Object.assign(b.zones[0], { x: f.x, y: f.y - 4, t: b.zones[0].warn }); b.boss.atk = 25; run(b, 0.05); return before - f.hp; };
  const a = hit(battle({ seed: seedFor("frostbound"), variants: true }, 3)), c = hit(battle({}, 3));
  assert.ok(a > c, `harder: ${a} > ${c}`);
  assert.equal(hit(battle({ seed: seedFor("frostbound"), variants: true })), hit(battle({})), "not for 1 or 2 players (a solo raid stays about as winnable)");
});

// ---------- each boss's own trick at half health (decision 5 A) ----------
const tricky = (boss, n = 2, variants = true) => {
  const b = CB.newCrowdBattle({ players: Array.from({ length: n }, (_, i) => ({ id: "p" + i, team: [g(3 + i)], cards: 50 })), map: field(), boss, me: "p0", seed: 5, variants, ask: () => ({ uid: "x", prompt: "", sentence: "", options: ["a", "b", "c", "d"], answer: 1 }) });
  b.nextBossAt = 1e9; b.nextMeaningAt = 1e9;
  b.boss.hp = Math.floor(b.boss.max * 0.49);
  CB.step(b, 0.05);
  return b;
};
/** Stand player `id` by spot k and answer its question (right or wrong). */
const answerAt = (b, id, k, right = true) => {
  const p = b.byId.get(id), f = current(p.inst, "me"), st = b.shield.stones[k];
  Object.assign(f, { x: st.x, y: st.y }); p.stoneWait = 0;
  CB.step(b, 0.05);
  assert.ok(p.stone, `${id} is asked at spot ${k}`);
  return CB.answer(b, id, right ? p.stone.q.answer : (p.stone.q.answer + 1) % p.stone.q.options.length);
};

test("each boss its own trick with the prototype on; the word stones for all without it, and for The Forgetting", () => {
  assert.deepEqual(Object.fromEntries(Object.keys(V.TRICKS).map((k) => [k, tricky(k).shield.kind])), V.TRICKS);
  for (const k of Object.keys(V.TRICKS)) assert.equal(tricky(k, 2, false).shield.kind, "stones", k);
  assert.equal(tricky("ifrit").shield.stones.length, 3);
  assert.equal(tricky("marid").shield.stones.length, 1);
  assert.equal(tricky("nasnas").shield.stones.length, 2);
  for (const k of Object.keys(V.TRICK_TEXT)) for (const w of ["start", "who", "ok", "lit", "guard", "help"]) assert.ok(V.TRICK_TEXT[k][w], `${k}.${w}`);
});

test("lanterns: all three lit at once break the fire; a lantern goes out after its time", () => {
  const b = tricky("ifrit", 3);
  answerAt(b, "p0", 0); answerAt(b, "p1", 1);
  assert.deepEqual(b.shield.stones.map((s) => s.lit), [true, true, false]);
  let ev = [];
  for (let t = 0; t < V.TRICK.lanterns.lasts + 0.2; t += 0.05) ev.push(...CB.step(b, 0.05));
  assert.ok(ev.some((e) => e.kind === "stone-out"), "they go out");
  assert.ok(b.shield.stones.every((s) => !s.lit));
  answerAt(b, "p0", 0); answerAt(b, "p1", 1); ev = answerAt(b, "p2", 2);
  assert.ok(ev.some((e) => e.kind === "shield-break") && !b.shield && b.stunUntil > b.time);
});

test("the bottle: enough right answers in time seal it; too slow and it bursts, starting over", () => {
  const b = tricky("marid", 2);
  const need = b.shield.need;
  assert.equal(need, V.TRICK.bottle.need(2));
  answerAt(b, "p0", 0); answerAt(b, "p1", 0);
  assert.equal(b.shield.n, 2);
  let ev = [];
  for (let t = 0; t < V.TRICK.bottle.window * V.TRICK.bottle.few + 0.5; t += 0.05) ev.push(...CB.step(b, 0.05));
  assert.ok(ev.some((e) => e.kind === "bottle-fail") && ev.some((e) => e.kind === "boss-move" && e.move === "bottled_storm"), "it bursts");
  assert.equal(b.shield.n, 0);
  answerAt(b, "p1", 0, false);
  assert.equal(b.shield.n, 0, "a wrong answer doesn't count");
  for (let i = 0; i < need; i++) ev = answerAt(b, i % 2 ? "p1" : "p0", 0);
  assert.ok(ev.some((e) => e.kind === "shield-break") && !b.shield);
});

test("the shadows: one is real, known to the host alone; a right answer by a false one clears it, by the real one breaks it", () => {
  const b = tricky("silat", 2);
  const real = b.shieldReal, fake = (real + 1) % 3;
  assert.ok(!JSON.stringify(CB.snapshot(b)).includes("Real"), "not in the picture the guests get");
  let ev = answerAt(b, "p0", fake);
  assert.ok(ev.some((e) => e.kind === "copy-fake") && b.shield.stones[fake].lit);
  ev = answerAt(b, "p1", real);
  assert.ok(ev.some((e) => e.kind === "shield-break") && !b.shield);
});

test("the two halves: both lit at once; the guests get the trick, its count and its times", () => {
  const b = tricky("nasnas", 2);
  const [a, c] = b.shield.stones;
  assert.ok(Math.hypot(a.x - c.x, a.y - c.y) > 200, "far apart");
  answerAt(b, "p0", 0);
  const guest = tricky("nasnas", 2, false);
  CB.applySnapshot(guest, JSON.parse(JSON.stringify(CB.snapshot(b))), "p1");
  assert.equal(guest.shield.kind, "halves");
  assert.ok(guest.shield.stones[0].lit && guest.shield.stones[0].until > guest.time);
  assert.equal(CB.view(guest, "p1").raid.trick, "halves");
  const ev = answerAt(b, "p1", 1);
  assert.ok(ev.some((e) => e.kind === "shield-break"));
  CB.applySnapshot(guest, { ...JSON.parse(JSON.stringify(CB.snapshot(tricky("marid", 2)))) }, "p1");
  assert.equal(guest.shield.kind, "bottle");
  CB.applySnapshot(guest, { ...JSON.parse(JSON.stringify(CB.snapshot(b))), shield: { kind: "lava", stones: [{ x: 1, y: 1 }] } }, "p1");
  assert.equal(guest.shield.kind, "stones", "an unknown trick: the stones");
});
