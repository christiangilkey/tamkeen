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
