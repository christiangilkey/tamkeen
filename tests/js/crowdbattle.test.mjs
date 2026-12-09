// Run with: node --test tests/js/
// A raid with several players against one boss (web/js/game/crowdbattle.js): each player's own battle against a
// stand-in, one shared boss, its danger zones and dodge questions, players leaving and coming back, pictures for the
// other devices, and the whole thing carried by partylive.js between three devices on a stand-in channel.
import { test } from "node:test";
import assert from "node:assert/strict";
import { newGenome } from "../../web/js/game/genome.js";
import { TILE, current } from "../../web/js/game/livebattle.js";
import * as CB from "../../web/js/game/crowdbattle.js";
import { BOSS_MOVES, LOST_WORDS, RAID_BOSSES, ZONE_HIT, bossMove, isBossMove, raidHealth } from "../../web/js/game/raid.js";
import { partyLink, teamFrom } from "../../web/js/game/partylive.js";

const DT = 1 / 30;
const field = () => {
  const cols = 40, rows = 20;
  return { seed: 1, theme: "meadow", cols, rows, width: cols * TILE, height: rows * TILE, base: "grass",
           tiles: Array(cols * rows).fill("grass"), props: [], propTiles: Array(cols * rows).fill(null),
           starts: { me: { x: 6 * TILE + 8, y: 10 * TILE + 8 }, foe: { x: 34 * TILE + 8, y: 10 * TILE + 8 } } };
};
const genome = (seed, type) => ({ ...newGenome(seed, type), growth: 0.9, loadout: ["tackle"] });
const team = (seed) => teamFrom([genome(seed, "ember"), genome(seed + 1, "tide")]);
const asker = () => { let n = 0; return () => ({ uid: `w${++n}`, prompt: "palabra", sentence: "", options: ["right", "b", "c", "d"], answer: 0, reverse: false }); };
const players = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, username: `user${i}`, cards: 300, team: team(10 + i * 3) }));
const make = (n = 3, opts = {}) => CB.newCrowdBattle({ players: players(n), map: field(), boss: "forgetting", me: "p0", ask: asker(), rand: () => 0.5, ...opts });
const run = (b, secs, each = () => {}) => { const ev = []; for (let t = 0; t < secs - 1e-9; t += DT) { each(); ev.push(...CB.step(b, DT)); } return ev; };
const near = (b, id) => { const f = current(b.byId.get(id).inst, "me"); f.x = b.boss.x - 40; f.y = b.boss.y; return f; };

test("one boss for everyone, its health a share per player; nobody's creature has a boss move", () => {
  const b = make(3);
  assert.equal(b.players.length, 3);
  assert.equal(b.boss.max, raidHealth(players(3)));
  assert.ok(b.boss.x > 0 && b.boss.y > 0);
  for (const p of b.players) {
    assert.equal(p.inst.map, b.map, "one arena");
    assert.ok(!CB.movesOf(b, p.id).some(isBossMove));
    assert.ok(current(p.inst, "me").hp > 0);
  }
  const v = CB.view(b, "p1");
  assert.equal(v.foe.boss, true);
  assert.equal(v.allies.length, 2);
  assert.deepEqual(v.raid.players.map((x) => x.id), ["p0", "p1", "p2"]);
});

test("a right answer here, or another device's right verdict, hurts the one boss", () => {
  const b = make(3, { boss: "forgetting" });
  b.nextBossAt = 1e9; // (the boss holds its fire for this test)
  near(b, "p0");
  const full = b.boss.hp;
  CB.input(b, { attack: "tackle" }, "p0");
  run(b, 0.1);
  assert.ok(b.byId.get("p0").inst.quiz, "p0 is asked one of its own words");
  assert.equal(b.quizzes.p0.role, "attack");
  CB.answer(b, "p0", 0);
  CB.input(b, { fire: true }, "p0"); // (the aim moment: fired at once, at the boss)
  run(b, 1.5);
  const after = b.boss.hp;
  assert.ok(after < full, "p0's tackle hurt the boss");
  near(b, "p1");
  CB.input(b, { attack: "tackle" }, "p1");
  run(b, 0.1);
  assert.equal(b.byId.get("p1").inst.quiz.q.far, true, "p1's question is on p1's device");
  CB.remoteAnswer(b, "p1", true);
  CB.input(b, { fire: true }, "p1");
  run(b, 1.5);
  assert.ok(b.boss.hp < after, "p1's verdict counted");
  CB.input(b, { attack: "tackle" }, "p2");
  run(b, 0.1);
  CB.remoteAnswer(b, "p2", false);
  const before = b.boss.hp;
  run(b, 1);
  assert.equal(b.boss.hp, before, "a wrong answer misses");
});

test("the boss's danger zone: caught, the hit lands at once, in full; no question (it is dodged by moving)", () => {
  // (the owner, 2026-12-09: "they can just move outve the way": a raid has no dodge question)
  const hit = (dodges, zoneHit = 1) => {
    const b = make(2, { dodges, zoneHit });
    b.nextBossAt = 1e9;
    const f = near(b, "p0");
    b.zones.push({ id: 99, move: "garble_rain", element: "dusk", kind: "circle", x: f.x, y: f.y - 4, r: 20, t: 0, warn: 0.5, landed: false, hit: [] });
    const hp = f.hp;
    run(b, 0.6);
    return { b, f, hp, lost: hp - f.hp };
  };
  const now = hit(false);
  assert.equal(now.b.quizzes.p0, undefined, "no dodge question");
  const tuned = hit(false, ZONE_HIT); // (what a raid uses: tools/raid-sim.mjs set it)
  assert.ok(Math.abs(tuned.lost - now.lost * ZONE_HIT) <= 1, `ZONE_HIT of the hit: ${tuned.lost} of ${now.lost}`);
  assert.ok(!CB.view(now.b, "p0").quiz);
  assert.ok(now.lost > 0, "the hit lands at once");
  const old = hit(true); // (the old way, kept behind an option: a question, its answer halving the hit)
  assert.equal(old.b.quizzes.p0.role, "dodge");
  assert.equal(old.lost, 0, "the old way: nothing until the answer");
  CB.answer(old.b, "p0", 0);
  assert.ok(Math.abs(now.lost / 2 - (old.hp - old.f.hp)) <= 1, "and a right answer halves it");
});

test("a question doesn't stop the player: their creature goes on moving while they answer (attack or stone)", () => {
  const b = make(2);
  b.nextBossAt = 1e9;
  b.nextMeaningAt = 1e9;
  const f = near(b, "p0");
  CB.input(b, { attack: "tackle" }, "p0");
  run(b, 0.1);
  assert.ok(CB.view(b, "p0").quiz, "the attack's question is open");
  const at = { x: f.x, y: f.y };
  CB.input(b, { move: { x: 0, y: 1 } }, "p0");
  run(b, 0.5);
  assert.ok(Math.hypot(f.x - at.x, f.y - at.y) > 5, "it walked while the question was open");
  assert.ok(CB.view(b, "p0").quiz, "and the question is still there");
  const hp = b.boss.hp;
  CB.answer(b, "p0", 0);
  CB.input(b, { fire: true }, "p0");
  run(b, 1.5);
  assert.ok(b.boss.hp < hp, "a right answer still sets the move off");
});

test("aiming as in any battle: a right answer opens the aim moment, the creature walks on, the move goes at the aim", () => {
  // (the owner, 2026-12-09: "you can't aim in raid battles like you can in normal battles")
  const b = make(2);
  b.nextBossAt = 1e9;
  b.nextMeaningAt = 1e9;
  const f = near(b, "p0");
  const p0 = b.byId.get("p0").inst;
  assert.equal(p0.aimMode, true, "the player's aim points the moves");
  CB.input(b, { attack: "tackle" }, "p0");
  run(b, 0.1);
  CB.answer(b, "p0", 0);
  assert.ok(p0.aiming, "the aim moment is open");
  assert.equal(CB.view(b, "p0").aiming.move, "tackle");
  const at = { x: f.x, y: f.y };
  CB.input(b, { move: { x: 0, y: 1 } }, "p0");
  run(b, 0.5);
  assert.ok(Math.hypot(f.x - at.x, f.y - at.y) > 5, "it walked through the aim moment");
  assert.ok(p0.aiming, "still aiming");
  const pic = CB.snapshot(b);
  assert.equal(pic.players.p0.aiming.move, "tackle", "the other devices see it");
  const guest = make(2, { me: "p0" });
  CB.applySnapshot(guest, JSON.parse(JSON.stringify(pic)), "p0");
  assert.equal(guest.byId.get("p0").inst.aiming.move, "tackle", "the player's own device shows it");
  const aim = { x: f.x, y: f.y - 80 }; // (straight up: away from the boss, which is to the right)
  CB.input(b, { aim, fire: true }, "p0");
  assert.equal(p0.aiming, null, "fired at once");
  CB.input(b, { aim: null }, "p0"); // (the finger let go: the aim it fired at still counts)
  const ev = run(b, 0.1);
  const shot = ev.find((e) => e.kind === "projectile" && e.move === "tackle" && e.player === "p0");
  assert.ok(shot, "the move went off, told in the next step");
  assert.deepEqual(shot.dir, { x: 0, y: -1 }, "where it was aimed (up), not at the boss (to the right)");
  CB.input(b, { attack: "tackle" }, "p0");
  run(b, 0.1);
  CB.answer(b, "p0", 0);
  run(b, 1.6);
  assert.equal(p0.aiming, null, "not fired: it goes by itself when the moment runs out");
  const bot = make(2, { players: [{ id: "p0" }, { id: "p1", auto: true }].map((x, i) => ({ ...players(2)[i], ...x })) });
  assert.equal(bot.byId.get("p1").inst.aimMoment, false, "the computer's helpers fire at once");
});

test("the boss attacks on its own, with its own moves only", () => {
  const b = make(4);
  const ev = run(b, 12);
  const used = ev.filter((e) => e.kind === "boss-move").map((e) => e.move);
  assert.ok(used.length >= 2);
  for (const m of used) assert.ok(BOSS_MOVES.some((x) => x.id === m));
  assert.ok(ev.some((e) => e.kind === "zone"));
});

test("someone leaves: the boss loses their share; back again, it gets it back", () => {
  const b = make(4);
  b.boss.hp = Math.round(b.boss.max * 0.8);
  const hp = b.boss.hp, max = b.boss.max;
  CB.removePlayer(b, "p3", "dropped");
  assert.ok(b.byId.get("p3").out);
  assert.equal(b.boss.hp, hp - Math.floor(hp / 4));
  assert.equal(b.boss.max, max - Math.round(max / 4));
  CB.input(b, { move: { x: 1, y: 0 } }, "p3");
  CB.addPlayer(b, { id: "p3" });
  assert.equal(b.boss.hp, hp);
  assert.equal(b.boss.max, max);
});

test("the end: the boss down is a win for everyone; everyone down or the clock out is a loss", () => {
  const b = make(2);
  b.boss.hp = 0;
  const ev = run(b, 0.1);
  assert.ok(b.over && b.won);
  assert.ok(ev.some((e) => e.kind === "end" && e.won));
  assert.equal(CB.result(b, "p0").mode, "raid");
  const c = make(2, { timeLimit: 1 });
  c.nextBossAt = 1e9;
  run(c, 1.2);
  assert.ok(c.over && c.won === false);
});

test("pictures: a second device that applies them sees the same raid; a bad picture is refused", () => {
  const host = make(3);
  run(host, 6);
  const guest = make(3, { me: "p1" });
  CB.applySnapshot(guest, JSON.parse(JSON.stringify(CB.snapshot(host))), "p1");
  assert.equal(guest.boss.hp, host.boss.hp);
  assert.equal(guest.zones.length, host.zones.length);
  // (where the host has it, or gliding there: the creatures go on moving now, a hit knocks them back)
  for (const id of ["p0", "p1", "p2"]) {
    const g = guest.byId.get(id), x = g.glide ? g.glide.x : current(g.inst, "me").x;
    assert.ok(Math.abs(x - current(host.byId.get(id).inst, "me").x) < 1e-6, `${id} where the host has it`);
  }
  assert.throws(() => CB.applySnapshot(guest, { time: "x" }));
  const bad = JSON.parse(JSON.stringify(CB.snapshot(host)));
  bad.boss.hp = 1e12;
  bad.zones = [{ move: "not_a_move", x: 1, y: 1, t: 0, warn: 1 }, { move: "fog_bank", x: Infinity, y: 0, t: 0, warn: 1 }];
  CB.applySnapshot(guest, bad, "p1");
  assert.ok(guest.boss.hp <= guest.boss.max, "health kept in range");
  assert.equal(guest.zones.length, 0, "unknown moves and broken numbers dropped");
  CB.takeOver(guest);
  run(guest, 2); // (runs on as the host)
});

test("three devices: partylive carries the raid; a guest's right answer hurts the boss on every screen", async () => {
  const clock = { t: 100 };
  const ids = ["p0", "p1", "p2"];
  const ears = {}, queues = Object.fromEntries(ids.map((d) => [d, []]));
  const links = {}, bs = {};
  for (const d of ids) {
    links[d] = partyLink({ me: d, host: "p0", members: ids.map((id) => ({ id, username: id })), kind: "raid", seed: 3, team: [genome(d.charCodeAt(1) * 5, "ember")], cards: 300,
      transport: { send: (m) => { for (const o of ids) if (o !== d) queues[o].push(JSON.parse(JSON.stringify(m))); }, onMessage: (f) => { ears[d] = f; }, joined: () => true, close: () => {} },
      engine: CB, makeMap: field, battleOpts: { boss: "forgetting" }, now: () => clock.t, rand: () => 0.5 });
  }
  const deliver = () => { for (const d of ids) for (const m of queues[d].splice(0)) ears[d](m); };
  const all = Promise.all(ids.map((d) => links[d].connect()));
  for (let i = 0; i < 6; i++) { deliver(); await Promise.resolve(); }
  await all;
  for (const d of ids) bs[d] = links[d].start({ ask: asker() });
  bs.p0.nextBossAt = 1e9;
  const tick = (secs) => { for (let t = 0; t < secs; t += DT) { clock.t += DT; for (const d of ids) { deliver(); links[d].engine.step(bs[d], DT); } } };
  tick(0.5);
  const f = current(bs.p0.byId.get("p2").inst, "me");
  f.x = bs.p0.boss.x - 40; f.y = bs.p0.boss.y;
  const full = bs.p0.boss.hp;
  links.p2.engine.input(bs.p2, { attack: "tackle" });
  tick(0.5);
  const v = CB.view(bs.p2, "p2");
  assert.ok(v.quiz && v.quiz.q.options[0] === "right", "p2 sees its own word");
  links.p2.engine.answer(bs.p2, 0);
  tick(2);
  assert.ok(bs.p0.boss.hp < full, "the host's boss is hurt");
  assert.equal(bs.p1.boss.hp, bs.p0.boss.hp, "p1 sees it");
  assert.equal(bs.p2.boss.hp, bs.p0.boss.hp, "p2 sees it");
  for (const d of ids) links[d].stop();
});

// ---------- the puzzles (the owner's picks, 2026-12-03: "Find the meaning", then the word stones) ----------
import { MEANING_EVERY_S, MEANING_S, SHIELD_AT, STONES, STONE_RETRY_S, STUN_S, patchLabels } from "../../web/js/game/raid.js";

test("Find the meaning: patches round each player, my own word's meanings on them, the right patch clear, the boss holds its fire", () => {
  const b = make(2);
  b.nextBossAt = 1e9;
  b.nextMeaningAt = 0.05;
  const ev = run(b, 0.1);
  assert.ok(ev.some((e) => e.kind === "meaning" && e.player === "p0"));
  const m0 = b.byId.get("p0").meaning, m1 = b.byId.get("p1").meaning;
  assert.ok(m0 && m1, "everyone gets their own patches");
  const f0 = current(b.byId.get("p0").inst, "me");
  for (const s of m0.spots) assert.ok(Math.hypot(s.x - f0.x, s.y - f0.y) < 60, "round their own creature");
  const v = CB.view(b, "p0");
  assert.equal(v.meaning.labels[m0.right], "right", "the right meaning lies on the right patch");
  assert.equal(v.meaning.labels.length, 4);
  assert.equal(v.meaning.right, undefined, "the screen isn't told which one is right");
  assert.equal(CB.view(b, "p1").meaning.labels, null, "another device's word isn't known here");
  // p0 stands on the right patch, p1 on a wrong one
  b.nextBossAt = 0;
  const f1 = current(b.byId.get("p1").inst, "me");
  const hp0 = f0.hp, hp1 = f1.hp;
  const keep = () => { Object.assign(f0, m0.spots[m0.right]); Object.assign(f1, m1.spots[(m1.right + 1) % 4]); };
  const done = run(b, MEANING_S + 0.2, keep);
  assert.ok(!done.some((e) => e.kind === "boss-move"), "no boss attack while the fog rolls in");
  assert.ok(done.some((e) => e.kind === "meaning-done" && e.player === "p0" && e.correct && e.uid));
  assert.ok(done.some((e) => e.kind === "meaning-done" && e.player === "p1" && !e.correct));
  assert.equal(f0.hp, hp0, "the right patch: no damage");
  assert.ok(f1.hp < hp1, "a wrong patch: hit");
  assert.equal(CB.result(b, "p0").right, 1, "a right patch counts as a right answer");
  assert.ok(b.nextMeaningAt >= MEANING_EVERY_S - 1);
});

test("patchLabels: the right meaning on its patch, the others round it, missing ones blank", () => {
  assert.deepEqual(patchLabels({ options: ["a", "b", "c", "d"], answer: 2 }, 0), ["c", "a", "b", "d"]);
  assert.deepEqual(patchLabels({ options: ["a", "b"], answer: 0 }, 3), ["b", "", "", "a"]);
});

test("the word stones: at half health the fog shields the boss; four right answers on the stones break it and stun it", () => {
  const b = make(2);
  b.nextBossAt = 1e9;
  b.nextMeaningAt = 1e9;
  b.boss.hp = Math.floor(b.boss.max * SHIELD_AT);
  const ev = run(b, 0.05);
  assert.ok(ev.some((e) => e.kind === "shield"));
  assert.equal(b.shield.stones.length, STONES);
  for (const s of b.shield.stones) assert.ok(Math.hypot(s.x - b.boss.x, s.y - b.boss.y) > 60, "round the boss, a run away");
  // shielded: an attack takes nothing off
  const hp = b.boss.hp;
  near(b, "p1");
  CB.input(b, { attack: "tackle" }, "p1");
  run(b, 0.4);
  const p1 = b.byId.get("p1");
  if (p1.inst.quiz) CB.remoteAnswer(b, "p1", true);
  run(b, 1.5);
  assert.equal(b.boss.hp, hp, "the fog takes the hit");
  // p0 lights the stones: a wrong answer waits, right answers light them
  const p0 = b.byId.get("p0"), f = current(p0.inst, "me");
  const stand = (k) => Object.assign(f, { x: b.shield.stones[k].x, y: b.shield.stones[k].y });
  stand(0);
  run(b, 0.05);
  assert.ok(p0.stone, "standing at a stone asks a word");
  assert.equal(CB.view(b, "p0").quiz.stone, true);
  CB.answer(b, "p0", 1);
  assert.equal(b.shield.stones[0].lit, false);
  run(b, 0.5, () => stand(0));
  assert.equal(p0.stone, null, "a new word only after a wait");
  run(b, STONE_RETRY_S, () => stand(0));
  assert.ok(p0.stone);
  CB.answer(b, "p0", 0);
  assert.equal(b.shield.stones[0].lit, true);
  let broke = [];
  for (let k = 1; k < STONES; k++) { stand(k); run(b, 0.05); broke = CB.answer(b, "p0", 0); }
  assert.ok(broke.some((e) => e.kind === "shield-break"));
  assert.equal(b.shield, null);
  assert.ok(b.shieldDone);
  // stunned: the boss neither walks nor attacks, and takes half as much again
  assert.ok(CB.view(b, "p0").raid.stunned);
  b.nextBossAt = 0;
  const at = { x: b.boss.x, y: b.boss.y };
  const quiet = run(b, 1);
  assert.ok(!quiet.some((e) => e.kind === "boss-move"));
  assert.deepEqual({ x: b.boss.x, y: b.boss.y }, at);
  run(b, STUN_S);
  assert.ok(!CB.view(b, "p0").raid.stunned);
  b.boss.hp = Math.floor(b.boss.max * 0.3);
  run(b, 0.1);
  assert.equal(b.shield, null, "the shield comes once");
});

test("pictures carry the puzzles: the guest's own word lands on its patches; the stones and the shield", () => {
  const host = make(2);
  host.nextBossAt = 1e9;
  host.nextMeaningAt = 0.05;
  run(host, 0.1);
  host.boss.hp = Math.floor(host.boss.max * SHIELD_AT);
  run(host, 0.05);
  const guest = make(2, { me: "p1" });
  CB.applySnapshot(guest, JSON.parse(JSON.stringify(CB.snapshot(host))), "p1");
  const m = host.byId.get("p1").meaning;
  const v = CB.view(guest, "p1");
  assert.ok(v.meaning && v.meaning.labels, "the guest lays its own word on its patches");
  assert.equal(v.meaning.labels[m.right], "right");
  assert.deepEqual(v.meaning.spots, m.spots);
  assert.equal(v.stones.length, STONES);
  assert.equal(v.raid.shield, true);
  host.byId.get("p0").dodged.right = 3;
  CB.applySnapshot(guest, JSON.parse(JSON.stringify(CB.snapshot(host))), "p1");
  const team = CB.view(guest, "p1").raid.players;
  assert.equal(team.find((x) => x.id === "p0").right, 3, "the victory picture's right answers reach every device");
  assert.ok(team.every((x) => x.look), "with each player's creature");
  const bad = JSON.parse(JSON.stringify(CB.snapshot(host)));
  bad.players.p1.meaning = { id: 9, spots: [{ x: 1, y: 1 }], right: 7, t: 0, warn: 5 };
  bad.shield = { stones: [{ x: "a", y: 0 }] };
  CB.applySnapshot(guest, bad, "p1");
  assert.equal(guest.byId.get("p1").meaning, null, "a broken patch set is dropped");
  assert.equal(guest.shield, null, "broken stones are dropped");
});

// Boss patterns (decisions 85-89): every boss's three, in two steps, each step with a way out in its warning's time.
const big = () => { const m = field(); const cols = 90, rows = 54; return { ...m, cols, rows, width: cols * TILE, height: rows * TILE, tiles: Array(cols * rows).fill("grass"), propTiles: Array(cols * rows).fill(null) }; };
const patternZones = (boss, id, r = 0.5, lang = null) => {
  const b = make(3, { boss, map: big(), rand: () => r, lang });
  b.players.forEach((p, i) => { const f = current(p.inst, "me"); f.x = b.boss.x + 60 + i * 30; f.y = b.boss.y + 40 - i * 25; });
  const ev = CB.openZones(b, id);
  const fs = b.players.map((p) => current(p.inst, "me"));
  const mid = { x: fs.reduce((t, f) => t + f.x, 0) / fs.length, y: fs.reduce((t, f) => t + f.y, 0) / fs.length };
  return { b, mid, zones: b.zones.slice(-ev[0].zones) };
};
const SLOWEST = 66; // px a second: about the slowest creature ((60 + spd * 2.5) * 0.78 with spd near 0)
const ROOM = 8;     // a safe spot counts only with this much safe ground round it
// (CB.inPattern's default is the real hitbox: HIT_R round a point HIT_UP above the feet, as zonesTick judges a hit)
function wayOut(z) { // the farthest any spot of the zone (within 150 px of its middle, where the players are) is from a roomy safe spot
  const roomy = [], ext = 240;
  for (let x = -ext; x <= ext; x += 4) for (let y = -ext; y <= ext; y += 4) {
    const px = z.x + x, py = z.y + y;
    if (CB.inPattern(z, px, py)) continue;
    let ok = true;
    for (let k = 0; k < 8 && ok; k++) ok = !CB.inPattern(z, px + Math.cos((k * Math.PI) / 4) * ROOM, py + Math.sin((k * Math.PI) / 4) * ROOM);
    if (ok) roomy.push([px, py]);
  }
  let worst = 0, inside = 0;
  for (let x = -150; x <= 150; x += 8) for (let y = -150; y <= 150; y += 8) {
    const d = Math.hypot(x, y);
    if (d > 150 || !CB.inPattern(z, z.x + x, z.y + y)) continue;
    inside++;
    let best = Infinity;
    for (const [qx, qy] of roomy) best = Math.min(best, Math.hypot(qx - z.x - x, qy - z.y - y));
    worst = Math.max(worst, best);
  }
  return { worst, inside, roomy };
}

test("boss patterns: two steps, the second shown as the first lands; every spot has a way out in the warning's time", () => {
  for (const [boss, def] of Object.entries(RAID_BOSSES)) {
    assert.equal(def.patterns.length, 3, `${boss} has three patterns`);
    for (const id of def.patterns) {
      assert.ok(bossMove(id).pattern, id);
      const runs = bossMove(id).zone.kind === "word" ? LOST_WORDS.map((w) => [0.5, w.id]) : [[0.13], [0.87]]; // (every word)
      for (const [r, lang] of runs) {
        const { zones, mid } = patternZones(boss, id, r, lang);
        if (bossMove(id).zone.kind === "trail") { // numbered spots landing one after another
          assert.deepEqual(zones.map((z) => z.n), [1, 2, 3, 4], id);
          assert.ok(zones[0].warn >= 1.3 && zones.every((z, i) => !i || z.warn > zones[i - 1].warn), `${id}: in turn`);
          continue;
        }
        assert.equal(zones.length, 2, id);
        const [one, two] = zones;
        // centred on the players, not the boss: the whole shape shows on a phone (the owner, 2026-12-07)
        assert.ok(Math.hypot(one.x - mid.x, one.y - mid.y) < 0.01 && Math.hypot(two.x - mid.x, two.y - mid.y) < 0.01, `${id}: centred on the players`);
        assert.ok(CB.inPattern(one, mid.x, mid.y) || CB.inPattern(two, mid.x, mid.y), `${id}: no calm eye where the players stand`);
        assert.ok(one.warn >= 1.3 && two.warn >= 1.3, `${id}: at least 1.3 s of warning each`);
        assert.equal(two.t, -one.warn, `${id}: step 2 waits, then shows as step 1 lands`);
        const ways = zones.map(wayOut);
        for (const [i, z] of zones.entries()) {
          const w = ways[i];
          assert.ok(w.inside > 100, `${id}: the shape covers ground`);
          assert.ok(w.worst <= SLOWEST * z.warn * 0.95, `${id} step ${z.step || 1}: out in ${w.worst.toFixed(0)} px, the warning allows ${(SLOWEST * z.warn).toFixed(0)}`);
        }
        // step 2 covers what step 1 left (in the band round the middle, where the players are)
        const left = ways[0].roomy.filter(([x, y]) => { const d = Math.hypot(x - one.x, y - one.y); return d >= 32 && d <= 120; });
        const share = left.filter(([x, y]) => CB.inPattern(two, x, y)).length / left.length;
        const around = ["petals", "cross"].includes(one.kind); // these turn, so wedges between the arms stay calm both times
        // (The Lost Word fogs only its own box in step 2: running right out of it is the other way out)
        const least = around ? 0.4 : one.kind === "word" ? 0.75 : 0.9;
        assert.ok(share >= least, `${id}${lang ? ` (${lang})` : ""}: step 2 covers ${(share * 100).toFixed(0)}% of what step 1 left`);
      }
    }
  }
});

test("boss patterns travel to the other devices: the new keys and kinds, and step 2 still waiting", () => {
  const { b: host } = patternZones("marid", "storm_stripes");
  const guest = make(3, { me: "p1", boss: "marid", map: big() });
  CB.applySnapshot(guest, JSON.parse(JSON.stringify(CB.snapshot(host))), "p1");
  const keys = ["kind", "angle", "period", "off", "w", "warn", "t", "step"];
  assert.equal(guest.zones.length, 2);
  guest.zones.forEach((z, i) => { for (const k of keys) typeof z[k] === "number" ? assert.ok(Math.abs(z[k] - host.zones[i][k]) < 0.01, k) : assert.deepEqual(z[k], host.zones[i][k], k); });
  assert.equal(guest.sincePattern, host.sincePattern);
  const v = CB.view(guest, "p1").zones;
  assert.ok(v.some((z) => z.waiting), "step 2 isn't drawn until step 1 lands");
});

// The hitbox (the owner, 2026-12-07: "small enough to actually dodge those attacks"): small, at the feet, well inside
// the drawn creature; a creature standing visibly in a gap is never hit, and one standing on the shape always is.
test("the hitbox: a creature drawn clear of every pattern's shape is never hit; one on it always is", () => {
  assert.ok(CB.HIT_R <= 6 && CB.HIT_UP + CB.HIT_R <= 10, "small, at the feet");
  // the least of a creature that shows round its feet: its lower body, 16 px wide, from 12 px above the feet to its
  // shadow 2 px below (the smallest creatures, drawn at two thirds, are about 27 px wide)
  const FOOT = [];
  for (let x = -8; x <= 8; x += 2) for (let y = -12; y <= 2; y += 2) FOOT.push([x, y]);
  let clear = 0, on = 0;
  for (const [boss, def] of Object.entries(RAID_BOSSES)) {
    for (const id of def.patterns) {
      const { zones } = patternZones(boss, id, 0.37);
      for (const z of zones) {
        const drawn = (x, y) => (z.kind === "circle" ? Math.hypot(x - z.x, y - z.y) <= z.r : CB.inPattern(z, x, y, 0));
        for (let x = -160; x <= 160; x += 6) for (let y = -160; y <= 160; y += 6) {
          const f = { x: z.x + x, y: z.y + y }; // its feet
          const hit = CB.inside(z, f);
          if (FOOT.every(([a, c]) => !drawn(f.x + a, f.y + c))) { clear++; assert.ok(!hit, `${id}: clear of the shape at ${x},${y} but hit`); }
          if (drawn(f.x, f.y - CB.HIT_UP)) { on++; assert.ok(hit, `${id}: on the shape at ${x},${y} but not hit`); }
        }
      }
    }
  }
  assert.ok(clear > 5000 && on > 5000, `both kinds of spot tried (${clear} clear, ${on} on)`);
});
