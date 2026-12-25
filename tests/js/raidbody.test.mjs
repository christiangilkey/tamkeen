// A raid boss's body in parts (prototype "raid_fx", web/js/game/raidbody.js on bossrig.js): the same on every device
// whatever its frame rate, also for a player who joins late, and its hands where its attacks are.
import { test } from "node:test";
import assert from "node:assert/strict";
import { AFTER_S, BODIES, actAt, bodyOf, clockOf, hasBody, penAt } from "../../web/js/game/raidbody.js";
import { CUTS, cutPart } from "../../web/js/game/raidbody-draw.js";
import { solveRig } from "../../web/js/game/bossrig.js";
import { ACTS } from "../../web/js/game/raidfx.js";
import * as CB from "../../web/js/game/crowdbattle.js";
import { TILE, current } from "../../web/js/game/livebattle.js";
import { teamFrom } from "../../web/js/game/partylive.js";
import { newGenome } from "../../web/js/game/genome.js";
import { LOST_WORDS, RAID_BOSSES } from "../../web/js/game/raid.js";

const START = 20;
/** The battle's picture at time t: the boss walking slowly, and these attacks ({z, at: when it opens}). */
const picture = (t, zones = [], more = {}) => ({ raid: { boss: "forgetting", timeLeft: 600 - t }, foe: { id: "forgetting", x: 400 + Math.min(20, t) * 2, y: 300, face: -1, ...more },
  zones: zones.filter((q) => t >= q.at && t - q.at < q.z.warn + 0.5 + (q.z.stay || 0)).map((q) => ({ ...q.z, t: t - q.at, landed: t - q.at >= q.z.warn, waiting: false })) });
const zone = (move, o = {}) => ({ id: 1, move, kind: "circle", x: 460, y: 380, r: 24, warn: 1.2, step: 1, ...o });
function play({ dt = 1 / 60, from = 0, to = 24, zones = [], more, body = bodyOf("forgetting", { seed: 9 }) } = {}) { let rig; for (let t = from; t <= to + 1e-9; t += dt) rig = body.update(picture(t, zones, more)); return { rig, items: solveRig(rig), body }; }
const free = (r, id) => r.items.find((i) => i.free === id);

test("every device shows the same body: another frame rate, or joining in the middle of an attack", () => {
  const zones = [{ z: zone("garble_rain"), at: START }, { z: zone("oblivion", { id: 2, kind: "safe", r: 44, warn: 2.4 }), at: START + 2 }];
  for (const to of [START + 1, START + 1.5, START + 4]) {
    const a = play({ zones, to }), b = play({ zones, to, dt: 1 / 30 }), late = play({ zones, to, from: to - 0.6 });
    for (const [name, o] of [["30 frames", b], ["late", late]]) for (const it of a.items.filter((i) => i.free)) { const q = free(o, it.free); assert.ok(Math.hypot(q.x - it.x, q.y - it.y) <= (name === "late" ? 5 : 2), `${name} ${it.free} at ${to}: ${it.x},${it.y} and ${q.x},${q.y}`); }
  }
});

test("its hands do its work: a palm lands on the echo's spot, a finger writes along the word", () => {
  const spots = [zone("echo_fog", { id: 1, x: 430, y: 390 }), zone("echo_fog", { id: 2, x: 520, y: 360 })].map((z) => ({ z, at: START }));
  const r = play({ zones: spots, to: START + 1.2 + 0.18 });
  assert.ok(Math.hypot(free(r, "handL").x - 430, free(r, "handL").y - 394) < 14);
  assert.ok(Math.hypot(free(r, "handR").x - 520, free(r, "handR").y - 364) < 14);
  LOST_WORDS.forEach((g, i) => { const z = { x: 400, y: 300, cell: 32, glyph: i }; for (let k = 0; k <= 10; k++) { const [x, y] = penAt(z, k / 10); assert.ok(Math.abs(x - 400) <= (g.rows[0].length * 32) / 2 && Math.abs(y - 300) <= (g.rows.length * 32) / 2); } assert.notDeepEqual(penAt(z, 0), penAt(z, 1)); });
});

test("the attack that lands now goes first, and it lets go of it afterwards", () => {
  const q = [{ z: zone("garble_rain"), land: 10 }, { z: zone("babble_wave", { id: 2 }), land: 11 }];
  assert.equal(actAt(q, 9.9).move, "garble_rain"); assert.equal(actAt(q, 10.1).move, "garble_rain"); assert.equal(actAt(q, 10.5).move, "babble_wave");
  assert.equal(actAt(q, 11 + AFTER_S + 0.1), null);
  const rest = play({ to: 30 }), after = play({ to: 30, zones: [{ z: zone("garble_rain"), at: START }] });
  for (const id of ["handL", "handR", "hood"]) assert.ok(Math.hypot(free(rest, id).x - free(after, id).x, free(rest, id).y - free(after, id).y) <= 2, `${id} is back`);
});

test("beaten, its hands and hood come down on the heap; looking the other way mirrors where its hands are sent", () => {
  const up = play({ to: 24 }), down = play({ to: 24, more: { fainted: true } });
  for (const id of ["handL", "handR", "hood", "cloak"]) assert.ok(free(down, id).y > free(up, id).y + 8, id);
  const spot = [{ z: zone("echo_fog", { x: 430, y: 390 }), at: START }], m = play({ zones: spot, to: START + 1.38, more: { face: 1 } });
  assert.ok(Math.abs(2 * m.rig.x - free(m, "handL").x - 430) < 14);
});

test("every attack of a boss in parts has a pose of its own; the others keep their one picture", () => {
  const src = bodyOf.toString() + Object.keys(BODIES);
  for (const id of Object.keys(BODIES)) assert.ok(RAID_BOSSES[id]);
  const at = (move) => { const r = play({ zones: [{ z: zone(move, move === "lost_word" ? { kind: "word", glyph: 0, cell: 32 } : {}), at: START }], to: START + 0.9 }); return ["handL", "handR", "hood"].map((i) => { const f = free(r, i); return [f.x, f.y]; }); };
  const own = ["garble_rain", "babble_wave", "fog_bank", "oblivion", "lost_word", "word_lattice", "forgotten_mandala", "echo_fog", "closing_fog"], seen = own.map(at);
  for (const m of own) assert.ok(ACTS[m]);
  for (let i = 0; i < own.length; i++) for (let j = 0; j < i; j++) assert.ok(seen[i].some((p, k) => Math.hypot(p[0] - seen[j][k][0], p[1] - seen[j][k][1]) > 5), `${own[i]} and ${own[j]}`);
  assert.equal(hasBody("marid"), false); assert.equal(bodyOf("marid"), null); void src;
  assert.ok(clockOf({ raid: { timeLeft: 10 } }) > clockOf({ raid: { timeLeft: 11 } }));
});

test("the stand-ins cut from today's picture cover all of it, and no part takes another's", () => {
  // (a sheet that is all one colour but the dark of the hood: every pixel of the figure's middle is in some part)
  const W = 384, S = 96, data = new Uint8ClampedArray(W * S * 4).fill(200); for (let i = 3; i < data.length; i += 4) data[i] = 255;
  data.set([20, 10, 38, 255], (50 * W + 42) * 4);
  const parts = Object.keys(CUTS.forgetting).filter((k) => CUTS.forgetting[k].poly || CUTS.forgetting[k].box), cut = parts.map((p) => cutPart("forgetting", p, { data, width: W }));
  assert.deepEqual(parts, ["heap", "cloak", "hood", "eyes", "handL", "handR"]);
  cut.forEach((c, i) => { let n = 0; for (let k = 3; k < c.data.length; k += 4) if (c.data[k]) n++; assert.ok(n > 40, `${parts[i]}: ${n} pixels`); assert.equal(c.h, S); });
  const has = (i, x, y) => cut[i].data[(y * cut[i].w + x) * 4 + 3] > 0;
  for (const [x, y] of [[48, 80], [50, 58], [50, 40], [40, 46], [10, 55], [84, 36]]) assert.ok(cut.some((_, i) => has(i, x, y)), `${x},${y}`);
});

test("two players of one real raid, the second joining late over the network's pictures, see the same body", () => {
  const cols = 60, rows = 40, field = () => ({ seed: 1, theme: "meadow", cols, rows, width: cols * TILE, height: rows * TILE, base: "grass", tiles: Array(cols * rows).fill("grass"), props: [], propTiles: Array(cols * rows).fill(null), starts: { me: { x: 400, y: 400 }, foe: { x: 560, y: 300 } } });
  const team = (i) => teamFrom([{ ...newGenome(30 + i, "tide"), growth: 0.9 }]), players = ["p0", "p1"].map((id, i) => ({ id, username: id, cards: 300, team: team(i) }));
  let n = 7; const rand = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const make = (me) => CB.newCrowdBattle({ players, map: field(), boss: "forgetting", me, ask: null, rand, variants: true, look: "whiteout", seed: 5 });
  const host = make("p0"), guest = make("p1"), a = bodyOf("forgetting", { seed: 5 }), b = bodyOf("forgetting", { seed: 5 });
  const JOIN = 14, off = []; let sent = 0, ra, rb;
  for (let i = 0; i < 45 * 60; i++) {
    CB.step(host, 1 / 60); for (const p of host.players) { const f = current(p.inst, "me"); f.hp = f.max; } host.boss.hp = host.boss.max;
    ra = a.update(CB.view(host, "p0"));
    if (host.time < JOIN) continue;
    // (the host's picture ten times a second; in between the guest's own clock runs on, 30 frames a second)
    if (host.time - sent >= 0.1) { sent = host.time; CB.applySnapshot(guest, JSON.parse(JSON.stringify(CB.snapshot(host))), "p1"); } else CB.glide(guest, 1 / 60, "p1");
    if (i % 2) continue;
    rb = b.update(CB.view(guest, "p1"));
    if (host.time > JOIN + 3) { const A = solveRig(ra).filter((q) => q.free), B = solveRig(rb).filter((q) => q.free); off.push(Math.max(...A.map((q, k) => Math.hypot(q.x - B[k].x, q.y - B[k].y)))); }
  }
  off.sort((x, y) => x - y);
  assert.ok(off.length > 200 && off[Math.floor(off.length / 2)] <= 3, `usually ${off[Math.floor(off.length / 2)]} px apart`);
  assert.ok(off[Math.floor(off.length * 0.95)] <= 16, `19 of 20 times within ${off[Math.floor(off.length * 0.95)]} px`);
});
