// A small moment in a first area (prototype "adv_starts"; the owner, 2026-12-23: "I want our worlds in adventure mode
// to feel more like alive"). The rule is advmoments.js; the moment itself is a secret kind (advsecrets.js), laid over
// one of the area's own satchels by advbattle.js layMoments. The screen's part is read as source.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as MO from "../../web/js/game/advmoments.js";
import * as ST from "../../web/js/game/advstarts.js";
import * as SX from "../../web/js/game/advsecrets.js";
import * as AB from "../../web/js/game/advbattle.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { HIT_UP } from "../../web/js/game/crowdbattle.js";
import { AREA_SWITCHES } from "../../tools/game_sim/real-rules.mjs";

const read = (p) => readFileSync(new URL(`../../web/js/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const area = (id, seed, more = {}) => { const rand = rng(seed); return AB.newArea({ area: id, team: fighters(null, wildTeam(rand, 3)), cards: 400, ask, rand, seed, auto: true, v2: true, cardMode: true, roles: true, ...more }); };
function quiet(id, seed, more = {}) {
  const a = area(id, seed, more);
  a.foes = []; a.popUntil = 1e9; a.points = -1e12; a.nextLog = 1e9; a.inst.ai.me = null;
  const m = a.inst.mine[a.inst.me], ev = [];
  return { a, m, ev, run: (n) => { for (let i = 0; i < n; i++) ev.push(...AB.step(a, 1 / 30)); }, stand: (p) => Object.assign(m, { x: p.x, y: p.y + HIT_UP, vx: 0, vy: 0 }) };
}
const satchels = (a) => a.things.filter((t) => t.kind === "satchel" && !t.free);

test("the list: two moments for each first area, each with its lines and its sign", () => {
  assert.deepEqual(Object.keys(MO.MOMENTS).sort(), [...ST.STARTS].sort(), "the first areas, and only they");
  assert.equal(new Set(MO.MOMENT_IDS).size, MO.MOMENT_IDS.length);
  const draw = read("game/advsecrets-draw.js");
  for (const [areaId, list] of Object.entries(MO.MOMENTS)) {
    assert.equal(list.length, 2, areaId);
    for (const m of list) {
      const K = SX.SECRET_KINDS[m.id], L = SX.SECRET_LINES[m.id];
      assert.ok(K && K.tick && K.touch && K.near, `${m.id}: a secret kind`);
      for (const k of ["step", "near", "open"]) assert.ok(L && L[k] && L[k].length > 12 && L[k].length <= 80 && !/[!]{2}|\u2014/.test(L[k]), `${m.id}: its ${k} line`);
      assert.equal(MO.signOf(m.id), m.sign);
      assert.ok(draw.includes(`sign === "${m.sign}"`), `${m.id}: its sign "${m.sign}" is drawn`);
    }
  }
  assert.match(draw, /\.\.\.Object\.fromEntries\(MOMENT_IDS\.map\(\(id\) => \[id, momentSign\]\)\)/);
});

test("the roll: one moment a visit, two in about a third, by the seed alone; never the area's last satchel", () => {
  let two = 0;
  const seen = new Set();
  for (let seed = 1; seed <= 400; seed++) {
    const r = MO.rollMoments("shore", seed, 4);
    assert.deepEqual(r, MO.rollMoments("shore", seed, 4), "the same visit, the same moments");
    assert.ok(r.length === 1 || r.length === 2);
    if (r.length === 2) { two++; assert.notEqual(r[0].id, r[1].id); assert.ok(r[1].at >= r[0].at + r[0].lasts + MO.MOMENT.gap[0] - 1, "the second begins well after the first has ended"); }
    assert.ok(r[0].at >= MO.MOMENT.first[0] && r[0].at <= MO.MOMENT.first[1], `seed ${seed}: begins ${r[0].at} s in`);
    for (const m of r) { assert.equal(m.lasts, MO.MOMENT.lasts); seen.add(m.id); }
  }
  assert.ok(two > 100 && two < 180, `${two} of 400 visits with two`);
  assert.deepEqual([...seen].sort(), ["gull_circle", "shore_lamp"]);
  assert.deepEqual(MO.rollMoments("shore", 7, 1), [], "one satchel: it stays");
  assert.equal(MO.rollMoments("shore", 7, 2).length, 1, "two satchels: one may be held");
  assert.deepEqual(MO.rollMoments("ember", 7, 4), [], "not a first area: none");
  assert.deepEqual(MO.rollMoments("nowhere", 7, 4), []);
});

test("without the option nothing is laid; with it the area is the same but for one or two satchels held back", () => {
  for (const id of ST.STARTS) for (const seed of [3, 8, 21]) {
    const off = area(id, seed), on = area(id, seed, { moments: true });
    assert.ok(!off.things.some((t) => t.moment), `${id}: none without the option`);
    const mo = on.things.filter((t) => t.moment);
    assert.ok(mo.length >= 1 && mo.length <= 2, `${id} seed ${seed}: ${mo.length} moments`);
    for (const t of mo) assert.ok(MO.MOMENTS[id].some((m) => m.id === t.kind) && t.secret && !t.on && t.until === t.from + MO.MOMENT.lasts);
    // everything else stands exactly where it stood
    const plain = (a) => a.things.filter((t) => !t.moment).map((t) => [t.kind, Math.round(t.x), Math.round(t.y)]);
    assert.deepEqual(plain(on), plain(off), `${id} seed ${seed}: nothing else moved`);
    assert.deepEqual(on.foes.map((f) => [f.kind, Math.round(f.x), Math.round(f.y)]), off.foes.map((f) => [f.kind, Math.round(f.x), Math.round(f.y)]));
    assert.equal(on.rand(), off.rand(), "and the area's own random numbers go on as they were");
    // each moment holds one ordinary satchel, at its own spot; at least one satchel is there to find from the start
    assert.equal(satchels(on).length, satchels(off).length, "no satchel more, none fewer");
    for (const t of mo) {
      const held = on.things.filter((s) => s.in === t.id);
      assert.deepEqual(held.map((s) => [s.kind, s.hidden, s.x, s.y]), [["satchel", true, t.x, t.y]]);
    }
    assert.ok(satchels(on).some((s) => !s.hidden), "something to find at once");
  }
});

test("a moment: nothing until its time, then a line and a sign; walk to it and its satchel is yours to open", () => {
  for (const id of ST.STARTS) {
    const { a, ev, run, stand } = quiet(id, 5, { moments: true });
    const t = a.things.find((x) => x.moment), s = a.things.find((x) => x.in === t.id);
    stand(t); run(5);
    assert.ok(!t.on && !t.open && s.hidden && !ev.some((e) => e.what === t.kind), `${id}: standing on the spot early finds nothing`);
    assert.ok(!AB.nearThing(a) || AB.nearThing(a).thing !== s.id, "the held satchel can't be opened yet");
    stand({ x: t.x + 200, y: t.y }); // (wherever that is: only its distance matters)
    t.from = a.inst.time + 0.1; t.until = t.from + MO.MOMENT.lasts;
    run(8);
    assert.ok(t.on && !t.open && s.hidden, `${id}: it has begun`);
    assert.equal(ev.filter((e) => e.kind === "secret-step" && e.what === t.kind && e.moment).length, 1, "told once that it began");
    stand({ x: t.x + MO.MOMENT.reach - 4, y: t.y }); run(3);
    assert.ok(t.open && !s.hidden, `${id}: found`);
    assert.ok(ev.some((e) => e.kind === "secret" && e.what === t.kind));
    stand(s); run(1);
    const near = AB.nearThing(a);
    assert.equal(near && near.thing, s.id, "its satchel opens as any satchel does");
  }
});

test("not reached in time, or the guardian woken first: the satchel is simply left there", () => {
  for (const how of ["late", "guardian"]) {
    const { a, m, ev, run } = quiet("pass", 9, { moments: true });
    const t = a.things.find((x) => x.moment), s = a.things.find((x) => x.in === t.id);
    Object.assign(m, { x: t.x > a.width / 2 ? 60 : a.width - 60, y: m.y });
    if (how === "late") { t.from = a.inst.time + 0.1; t.until = t.from + 1; run(45); } else { a.phase = "guardian"; run(3); }
    assert.ok(t.open && !s.hidden, `${how}: the satchel shows by itself`);
    assert.equal(ev.filter((e) => e.kind === "secret" && e.what === t.kind).length, 1);
    if (how === "guardian") assert.ok(!ev.some((e) => e.kind === "secret-step" && e.what === t.kind), "no word of a moment beginning in the middle of the fight");
  }
});

test("the screen: the option comes from the starts' switch, the sims know it, and the mini-map shows a moment going on", () => {
  const ui = read("game/adventure-ui.js");
  assert.match(ui, /moments: feature\("adv_starts"\)/);
  assert.equal(AREA_SWITCHES.moments, "adv_starts");
  assert.match(read("game/adventure-draw.js"), /else if \(t\.moment && t\.on && !t\.open\) out\.push\(/);
  assert.match(read("../../tools/game_sim/adventure-run-sim.mjs"), /moments: STARTS && !bool\("--no-moments"\)/);
});
