// Run with: node --test tests/js/
// Live battles with more than two people (web/js/game/partylive.js): several links on a stand-in for the Realtime
// channel, with a stand-in battle engine (the real one, crowdbattle.js, comes from the Classroom session and keeps
// the same calls). Meeting, checked teams and controls, each player's own questions, a quiet player standing still,
// dropping out and coming back, the host handing over, and a class game whose host can't be replaced.
import { test } from "node:test";
import assert from "node:assert/strict";
import { newGenome } from "../../web/js/game/genome.js";
import { HANDOVER_S, HELLO_S, STALL_S, partyLink, snapHzFor, teamFrom } from "../../web/js/game/partylive.js";

const DT = 1 / 30;
const genome = (seed, type, loadout = ["tackle"]) => ({ ...newGenome(seed, type), growth: 0.9, loadout });
const asker = () => { let n = 0; return () => ({ uid: `w${++n}`, prompt: "palabra", sentence: "", options: ["right", "b", "c", "d"], answer: 0, reverse: false }); };

/** A stand-in engine: creatures on a line, a boss with health; an attack opens that player's question. */
function fakeEngine() {
  let qid = 0;
  const close = (b, id, correct) => {
    const q = b.quizzes[id];
    if (!q) return [];
    delete b.quizzes[id];
    const ev = [{ kind: "answer", player: id, correct }];
    if (correct) { b.boss -= 10; if (b.boss <= 0 && !b.over) { b.over = true; ev.push({ kind: "end", won: true }); } }
    return ev;
  };
  return {
    newCrowdBattle: ({ players, ask }) => ({ width: 200, height: 100, t: 0, boss: 30, over: false, quizzes: {}, ask, inputs: [], out: [], back: [], took: false,
      players: Object.fromEntries(players.map((p, i) => [p.id, { x: 10 + i * 10, vx: 0, moves: p.team[0] ? p.team[0].moves : ["tackle"], attack: null, team: p.team }])) }),
    input: (b, cmd, id) => {
      const f = b.players[id];
      if (!f) return;
      b.inputs.push([id, cmd]);
      if ("move" in cmd) f.vx = cmd.move ? cmd.move.x * 30 : 0;
      if (cmd.attack) f.attack = cmd.attack;
    },
    step: (b, dt) => {
      const ev = [];
      b.t += dt;
      for (const [id, f] of Object.entries(b.players)) {
        if (f.out) continue;
        f.x += f.vx * dt;
        if (f.attack && !b.quizzes[id]) { b.quizzes[id] = { id: ++qid, move: f.attack, role: "attack", timeLeft: 5 }; f.attack = null; ev.push({ kind: "quiz", player: id }); }
      }
      for (const [id, q] of Object.entries(b.quizzes)) { q.timeLeft -= dt; if (q.timeLeft < -0.5) ev.push(...close(b, id, false)); }
      return ev;
    },
    answer: (b, id, choice) => close(b, id, choice === 0),
    remoteAnswer: (b, id, correct) => close(b, id, correct),
    snapshot: (b) => ({ t: b.t, boss: b.boss, players: Object.fromEntries(Object.entries(b.players).map(([id, f]) => [id, { x: f.x, out: !!f.out }])) }),
    applySnapshot: (b, s) => { b.t = s.t; b.boss = s.boss; for (const [id, p] of Object.entries(s.players)) if (b.players[id]) { b.players[id].x = p.x; b.players[id].out = p.out; } },
    takeOver: (b) => { b.took = true; },
    removePlayer: (b, id, why) => { b.players[id].out = true; b.out.push([id, why]); return [{ kind: "out", player: id }]; },
    addPlayer: (b, p) => { b.players[p.id].out = false; b.back.push(p.id); return [{ kind: "back", player: p.id }]; },
    movesOf: (b, id) => (b.players[id] ? b.players[id].moves : []),
  };
}

/** Links for `ids` on one stand-in channel and one clock; `host` runs it (may be someone not fighting). */
function party({ ids = ["a", "b", "c"], host = "a", teams = {}, handover = true, kind = "raid", rejoinS = 30 } = {}) {
  const clock = { t: 100 };
  const devices = host && !ids.includes(host) ? [...ids, host] : ids;
  const ears = {}, queues = {}, cut = {}, reports = {}, closed = {}, hostSeen = {};
  for (const d of devices) { queues[d] = []; reports[d] = []; closed[d] = []; hostSeen[d] = []; }
  const transport = (me) => ({
    send: (m) => { if (cut[me]) return; for (const d of devices) if (d !== me) queues[d].push(JSON.parse(JSON.stringify(m))); },
    onMessage: (f) => { ears[me] = f; }, joined: () => true, close: () => {},
  });
  const engine = fakeEngine();
  const links = {};
  for (const d of devices) {
    links[d] = partyLink({ me: d, host, members: ids.map((id) => ({ id, username: `user_${id}` })), kind, seed: 7, team: teams[d] || [genome(d.charCodeAt(0), "ember")],
      cards: 100, transport: transport(d), engine, makeMap: () => ({}), handover, rejoinS, now: () => clock.t, rand: () => 0.5,
      report: async (said) => { reports[d].push(said); } });
    links[d].attach({ close: (why) => closed[d].push(why), host: (id) => hostSeen[d].push(id) });
  }
  const deliver = () => { for (const d of devices) for (const m of queues[d].splice(0)) if (!cut[d]) ears[d](m); };
  const inject = (to, m) => ears[to]({ v: 1, ...m });
  const p = { ids, devices, links, clock, cut, reports, closed, hostSeen, deliver, inject, b: {} };
  p.connect = async () => {
    const all = Promise.all(devices.map((d) => links[d].connect()));
    for (let i = 0; i < 6; i++) { deliver(); clock.t += 0.1; await Promise.resolve(); }
    const got = await all;
    for (const d of devices) p.b[d] = links[d].start({ ask: asker() });
    return got;
  };
  p.run = (secs, each = () => {}) => {
    for (let t = 0; t < secs - 1e-9; t += DT) {
      clock.t += DT;
      each();
      for (const d of devices) { deliver(); if (!cut[d]) links[d].engine.step(p.b[d], DT); }
    }
  };
  p.stop = () => { for (const d of devices) links[d].stop(); };
  return p;
}

test("pictures a second: fewer for more players", () => {
  assert.deepEqual([2, 3, 4, 5, 6, 8].map(snapHzFor), [8, 8, 5, 5, 4, 4]);
});

test("they meet: the host tells everyone who fights, each team checked as a friend's, no boss moves", async () => {
  const p = party({ teams: { b: [genome(5, "tide", ["splash", "oblivion", "babble_wave"])] } });
  try {
    const got = await p.connect();
    for (const g of got) assert.deepEqual(g.players.map((x) => x.id), ["a", "b", "c"]);
    for (const d of p.ids) assert.deepEqual(Object.keys(p.b[d].players), ["a", "b", "c"]);
    const sent = teamFrom([genome(5, "tide", ["splash", "oblivion", "babble_wave"])]);
    assert.ok(!sent[0].moves.includes("oblivion") && !sent[0].moves.includes("babble_wave"), "boss moves never arrive");
    assert.ok(p.b.c.players.b.moves.every((m) => m !== "oblivion"));
  } finally { p.stop(); }
});

test("a guest's controls reach the host checked; strangers and moves it doesn't have are ignored", async () => {
  const p = party();
  try {
    await p.connect();
    p.links.b.engine.input(p.b.b, { move: { x: 5, y: 0 } });
    p.run(0.5);
    assert.ok(p.b.a.players.b.x > 20, "the host moved b's creature");
    assert.ok(p.b.c.players.b.x > 20, "and c sees it");
    assert.deepEqual(p.b.a.inputs.find(([id]) => id === "b")[1].move, { x: 1, y: 0 }, "clamped");
    p.inject("a", { from: "b", t: "in", attack: "oblivion" });
    p.inject("a", { from: "zed", t: "in", move: { x: 1, y: 0 } });
    p.run(0.2);
    assert.ok(!p.b.a.inputs.some(([id, c]) => c.attack === "oblivion"), "a move it doesn't have");
    assert.ok(!p.b.a.inputs.some(([id]) => id === "zed"), "not a member");
  } finally { p.stop(); }
});

test("a guest's Auto / Manual aim switch reaches the host, checked: a yes or no, and a wait kept in range", async () => {
  const p = party();
  try {
    await p.connect();
    p.links.b.engine.input(p.b.b, { aimMoment: false, aimWait: 3 });
    p.run(0.3);
    const got = p.b.a.inputs.filter(([id]) => id === "b").map(([, c]) => c);
    assert.ok(got.some((c) => c.aimMoment === false), "Auto: the aim moment off");
    assert.ok(got.some((c) => c.aimWait === 3), "the wait as sent");
    p.inject("a", { from: "b", t: "in", aimMoment: "yes", aimWait: 99 });
    p.inject("a", { from: "b", t: "in", aimWait: -4 });
    p.inject("a", { from: "b", t: "in", aimWait: "long" });
    p.run(0.2);
    const later = p.b.a.inputs.filter(([id]) => id === "b").map(([, c]) => c).slice(got.length);
    assert.ok(!later.some((c) => "aimMoment" in c), "only true or false");
    assert.deepEqual(later.filter((c) => "aimWait" in c).map((c) => c.aimWait), [6, 0.75], "kept between 0.75 and 6 seconds; not a number: left out");
  } finally { p.stop(); }
});

test("each player answers their own question; a right answer hurts the boss for everyone", async () => {
  const p = party();
  try {
    await p.connect();
    p.links.c.engine.input(p.b.c, { attack: "tackle" });
    p.run(0.4);
    const q = p.b.c.quizzes.c;
    assert.ok(q && q.q && q.q.options.length === 4, "c is asked its own word");
    assert.ok(!p.b.b.quizzes.c || !p.b.b.quizzes.c.q, "b is not asked c's question");
    const ev = p.links.c.engine.answer(p.b.c, 0);
    assert.equal(ev[0].correct, true);
    p.run(0.4);
    assert.equal(p.b.a.boss, 20);
    assert.equal(p.b.b.boss, 20, "everyone sees the boss hurt");
    // the host's own player answers on the host
    p.links.a.engine.input(p.b.a, { attack: "tackle" });
    p.run(0.2);
    p.links.a.engine.answer(p.b.a, 0);
    p.run(0.4);
    assert.equal(p.b.c.boss, 10);
  } finally { p.stop(); }
});

test("a quiet player stands still, then is out of the battle; heard again, back in", async () => {
  const p = party({ rejoinS: 5 });
  try {
    await p.connect();
    p.links.b.engine.input(p.b.b, { move: { x: 1, y: 0 } });
    p.run(0.3);
    p.cut.b = true;
    p.run(STALL_S + 0.5);
    assert.deepEqual(p.b.a.inputs.at(-1), ["b", { move: null, goTo: null }], "stands still");
    p.run(5);
    assert.deepEqual(p.b.a.out, [["b", "dropped"]]);
    assert.ok(p.links.a.players.find((x) => x.id === "b").out);
    p.cut.b = false;
    p.run(1.5);
    assert.deepEqual(p.b.a.back, ["b"], "back in when heard again");
  } finally { p.stop(); }
});

test("leaving on purpose: out at once, reported as quit", async () => {
  const p = party();
  try {
    await p.connect();
    await p.links.c.quit();
    p.run(0.3);
    assert.deepEqual(p.b.a.out, [["c", "quit"]]);
    assert.deepEqual(p.reports.c, ["quit"]);
  } finally { p.stop(); }
});

test("the host goes quiet: the next member in joining order runs the battle on, and the others follow", async () => {
  const p = party();
  try {
    await p.connect();
    p.links.c.engine.input(p.b.c, { attack: "tackle" });
    p.run(0.4);
    p.links.c.engine.answer(p.b.c, 0);
    p.run(0.4);
    p.cut.a = true;
    p.run(HANDOVER_S + 1);
    assert.equal(p.links.b.host, "b");
    assert.ok(p.b.b.took, "b's battle took over from the last picture");
    assert.equal(p.links.c.host, "b", "c follows b");
    p.links.c.engine.input(p.b.c, { move: { x: 1, y: 0 } });
    const before = p.b.c.players.c.x;
    p.run(1);
    assert.ok(p.b.c.players.c.x > before + 10, "c's controls work through the new host");
    assert.equal(p.b.b.boss, 20, "the boss's health carried over");
    // the old host comes back: it steps down
    p.cut.a = false;
    p.run(0.5);
    assert.equal(p.links.a.isHost(), false);
  } finally { p.stop(); }
});

test("after a handover a guest sends its Auto / Manual aim switch again, so the new host has it", async () => {
  const p = party();
  try {
    await p.connect();
    p.links.c.engine.input(p.b.c, { aimMoment: false, aimWait: 2 });
    p.run(0.4);
    assert.ok(p.b.a.inputs.some(([id, c]) => id === "c" && c.aimMoment === false), "the first host has it");
    p.cut.a = true;
    p.run(HANDOVER_S + 1);
    assert.equal(p.links.c.host, "b", "c follows b");
    p.run(0.5);
    const got = p.b.b.inputs.filter(([id]) => id === "c").map(([, c]) => c);
    assert.ok(got.some((c) => c.aimMoment === false && c.aimWait === 2), "sent again to the new host, unasked");
  } finally { p.stop(); }
});

test("a class game: the teacher's device hosts without fighting, and can't be replaced", async () => {
  const p = party({ ids: ["s1", "s2", "s3"], host: "teacher", handover: false, kind: "class" });
  try {
    const got = await p.connect();
    assert.deepEqual(got[0].players.map((x) => x.id), ["s1", "s2", "s3"], "the teacher is not a fighter");
    assert.ok(!("teacher" in p.b.teacher.players));
    p.links.s2.engine.input(p.b.s2, { move: { x: 1, y: 0 } });
    p.run(0.5);
    assert.ok(p.b.s1.players.s2.x > 20);
    p.cut.teacher = true;
    p.run(HANDOVER_S + 2);
    for (const s of ["s1", "s2", "s3"]) { assert.deepEqual(p.closed[s], ["lost"]); assert.deepEqual(p.reports[s], ["broken"]); }
  } finally { p.stop(); }
});

test("meeting: someone who never turns up is left out once enough are here", async () => {
  const p = party({ ids: ["a", "b", "c"] });
  p.cut.c = true;
  try {
    const all = Promise.all(["a", "b"].map((d) => p.links[d].connect()));
    for (let i = 0; i < 20; i++) { p.deliver(); p.clock.t += HELLO_S / 30; await Promise.resolve(); }
    await new Promise((ok) => setTimeout(ok, 800)); // (the hello timer runs on the real clock)
    for (let i = 0; i < 5; i++) { p.deliver(); await Promise.resolve(); }
    const got = await all;
    assert.deepEqual(got[0].players.map((x) => x.id), ["a", "b"]);
  } finally { p.stop(); }
});
