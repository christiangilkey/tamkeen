// Muffles who walk an Adventure run with you, prototype adv_crew (the owner, 2026-12-23: "I also want the ability for
// them to recruit muffles, but like different types of muffles with different weapons, move around in different ways and
// attack in different ways"): hidden; off, every area is as before. On: found caged or buried, freed with real cards, two
// at most walking with you, helping with the foe you fight and never taking it below its floor.
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import * as CW from "../../web/js/game/advcrew.js";
import * as AB from "../../web/js/game/advbattle.js";
import * as A from "../../web/js/game/adventure.js";
import * as UI from "../../web/js/game/advcrew-ui.js";
import * as P from "../../web/js/game/advprogress.js";
import { crewDrawer } from "../../web/js/game/advcrew-draw.js";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";

const DT = 1 / 30;
const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const run0 = (more = {}) => ({ v: 1, seed: 1, level: 1, area: "willow", seen: ["willow"], cleared: 0, minutes: 0, letters: 0, items: {}, relic: null, cards: 0, beaten: {}, hp: [], loop: 0, ...more });
const area = (seed, { id = "willow", crew = true, run = {}, auto = false, ...more } = {}) => AB.newArea({ area: id, team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask,
  rand: rng(seed + 1), seed: seed * 977, auto, v2: true, breakProps: true, cardMode: true, roles: true, finds: true, run: run0({ area: id, ...run }), ...(crew ? { crew: true } : {}), ...more });
const me = (a) => a.inst.mine[a.inst.me];
const put = (a, x, y) => { Object.assign(me(a), { x, y, vx: 0, vy: 0 }); AB.input(a, { move: null, goTo: null }); };
const steps = (a, n, each = null) => { const out = []; for (let i = 0; i < n; i++) { if (each) each(i); out.push(...AB.step(a, DT)); } return out; };
const clearFoes = (a) => { a.foes.length = 0; a.zones.length = 0; a.points = -1e9; };
const answerAll = (a, right) => { const ev = []; let now = Date.now(); while (a.seal && a.seal.got < a.seal.need) { now += 5000; ev.push(...AB.sealAnswer(a, { remembered: right, correct: right }, now)); } ev.push(...AB.closeSeal(a)); return ev; };
/** An area holding a Muffle found the given way. */
const withThing = (kind, opts = {}) => { for (let s = 1; s < 40; s++) { const a = area(s, opts), t = a.things.find((x) => x.kind === kind); if (t) return { a, t }; } throw new Error(`no ${kind} in 40 areas`); };

test("the switch is there and off, and with it off an area is exactly as before", () => {
  assert.equal(ON.adv_crew, true);
  for (const id of ["willow", "storm", "dungeon"]) {
    const a = area(3, { id, crew: false }), b = area(3, { id, crew: false, run: { crew: ["till", "biel"] } }); // (a run saved with Muffles, played with the switch off)
    for (const x of [a, b]) { assert.equal(x.crewOn, false); assert.ok(!x.crew && !x.things.some(CW.isCrew)); assert.equal(AB.view(x).adv.crew, undefined); assert.ok(!("crew" in AB.result(x))); }
    steps(a, 300); steps(b, 300);
    assert.deepEqual(a.foes.map((f) => [f.kind, f.x, f.y, f.hp]), b.foes.map((f) => [f.kind, f.x, f.y, f.hp]));
  }
  // the run's save carries nothing new until there is a Muffle in it
  assert.ok(!("crew" in A.cleanRun(run0({ stage: "area" }))) && !("crewHome" in A.cleanRun(run0({ stage: "area" }))));
});

test("on, nothing the area had moves: the Muffles are placed with their own random numbers", () => {
  const off = area(5, { crew: false }), on = area(5);
  const old = (a) => a.things.filter((t) => !CW.isCrew(t)).map((t) => [t.kind, t.x, t.y]);
  assert.deepEqual(old(on), old(off));
});

test("the first area always holds one; each stands where the player can walk, clear of everything else", () => {
  const seen = { crew_cage: 0, crew_buried: 0 };
  for (const id of ["willow", "shore", "storm", "dungeon", "mines"]) for (let s = 1; s <= 6; s++) {
    const a = area(s, { id }), mine = a.things.filter(CW.isCrew);
    assert.ok(mine.length >= 1 && mine.length <= 2, `${id} ${s}: ${mine.length}`);
    assert.equal(new Set(mine.map((t) => t.who)).size, mine.length, "never the same Muffle twice");
    for (const t of mine) {
      seen[t.kind]++;
      const spot = a.ground.safeSpotNear(a.map, t.x, t.y, { type: "grove", species: null }, { from: a.inst.starts.me });
      assert.ok(spot && Math.hypot(spot.x - t.x, spot.y - t.y) < 24, `${id} ${s}: reachable`);
      for (const o of a.things) if (o !== t) assert.ok(Math.hypot(o.x - t.x, o.y - t.y) > 40, `${id} ${s}: clear of the ${o.kind}`);
      if (t.kind === "crew_cage") assert.equal(t.ready, !a.foes.some((f) => f.guard === t.id), "caged: watched by its guards");
    }
  }
  assert.ok(seen.crew_cage > 5 && seen.crew_buried > 5, JSON.stringify(seen));
});

test("caged: no button while a guard stands; the last one gone, it asks for its cards and the secrets' lines stay out of it", () => {
  const { a, t } = withThing("crew_cage");
  const guards = a.foes.filter((f) => f.guard === t.id);
  assert.ok(guards.length >= 1);
  put(a, t.x, t.y + 14);
  assert.ok(!(AB.nearThing(a) || {}).who);
  const ev = [];
  guards.forEach((g) => AB.hurtFoe(a, g, 1e6, ev));
  assert.equal(ev.filter((e) => e.kind === "crew-ready").length, 1);
  assert.ok(!ev.some((e) => e.kind === "secret"), "not taken for one of the area's secrets");
  put(a, t.x, t.y + 14);
  assert.deepEqual({ ...AB.nearThing(a) }, { thing: t.id, kind: "crew", who: t.who, letters: 0, cards: CW.CREW.cards, can: true, why: null });
});

test("buried: told of when near, dug up only by standing still on it", () => {
  const { a, t } = withThing("crew_buried");
  clearFoes(a);
  put(a, t.x + 60, t.y);
  assert.ok(steps(a, 5).some((e) => e.kind === "crew-near" && e.how === "buried"));
  steps(a, 90);
  assert.equal(t.ready, false, "beside it, nothing happens");
  put(a, t.x, t.y);
  const ev = steps(a, 90);
  assert.ok(t.ready && ev.some((e) => e.kind === "crew-ready" && e.how === "buried"));
});

test("freeing one: the cards count the same right or wrong, the ones answered are kept, and it walks with the run after", () => {
  for (const right of [true, false]) {
    const { a, t } = withThing("crew_buried");
    clearFoes(a); t.ready = true; t.need = 5; // (one card since 2026-12-29: the keeping is tried with the five it had)
    put(a, t.x, t.y + 10);
    assert.ok(AB.openSeal(a, t.id).ok);
    let now = Date.now();
    for (let i = 0; i < 2; i++) AB.sealAnswer(a, { remembered: right, correct: right }, (now += 5000));
    AB.closeSeal(a); // walked off after two
    assert.equal(t.got, 2);
    const near = AB.nearThing(a);
    assert.deepEqual([near.cards, near.kept, near.of], [t.need - 2, 2, t.need]);
    AB.openSeal(a, t.id);
    assert.deepEqual([a.seal.got, a.seal.need], [2, t.need]);
    const task = P.taskOf(a);
    assert.deepEqual([task.got, task.need, task.left], [2, t.need, t.need - 2]);
    assert.notEqual(P.titleOf(task), P.titleOf({ kind: "satchel" }));
    const letters = a.run.letters, ev = answerAll(a, right);
    assert.ok(ev.some((e) => e.kind === "crew-joined" && e.who === t.who));
    assert.equal(a.run.letters, letters, "no letters for it");
    assert.equal(a.run.cards, t.need);
    assert.deepEqual(a.run.crew, [t.who]);
    assert.ok(!(AB.nearThing(a) || {}).who, "and it asks nothing more");
    // on to the next area, through the save
    const run = A.cleanRun(JSON.parse(JSON.stringify(A.areaDone({ ...run0(), stage: "area" }, { ...AB.result(a), won: true }))));
    assert.deepEqual(run.crew, [t.who]);
    const b = area(8, { id: "storm", run });
    assert.deepEqual(b.crew.map((c) => c.kind), [t.who]);
    assert.ok(!b.things.some((x) => x.who === t.who), "not there to be found again");
  }
});

test("two walk with you at most: a third goes home, leaves letters, and is not met again", () => {
  const a = area(2, { run: { crew: ["till", "biel"] } });
  clearFoes(a);
  let t = a.things.find(CW.isCrew);
  if (!t) { t = { id: 9999, kind: "crew_buried", who: "siraj", x: me(a).x, y: me(a).y, need: CW.CREW.cards, got: 0 }; a.things.push(t); }
  assert.equal(t.who, "siraj");
  t.ready = true;
  put(a, t.x, t.y + 10);
  AB.openSeal(a, t.id);
  const ev = answerAll(a, true);
  assert.ok(ev.some((e) => e.kind === "crew-home" && e.letters > 0));
  assert.equal(a.crew.length, CW.CREW.most);
  assert.deepEqual(AB.result(a).crewHome, ["siraj"]);
  assert.ok(a.drops.some((d) => d.kind === "letters"));
  assert.ok(!area(4, { run: { crew: ["till", "biel"], crewHome: ["siraj"] } }).things.some(CW.isCrew));
});

test("a save from anywhere is checked: only Muffles there are, each once, no more than may walk with you", () => {
  assert.deepEqual(CW.cleanCrew(["till", "till", "nobody", 7, null, "__proto__", "constructor", "biel", "siraj"]), ["till", "biel"]);
  assert.deepEqual(CW.cleanCrew("till"), []);
  assert.deepEqual(A.cleanRun(run0({ stage: "area", crew: ["siraj", "x"] })).crew, ["siraj"]);
});

test("they never finish a foe, nor take it below its floor; only the player's own blows do", () => {
  for (const guardian of [false, true]) {
    const a = area(6, { run: { crew: ["till", "biel"] } });
    a.things = a.things.filter((t) => !CW.isCrew(t));
    const f = a.foes.find((x) => !x.fly) || a.foes[0];
    a.foes = [f]; a.points = -1e9;
    if (guardian) f.guardian = "willow";
    const m = me(a);
    let low = 1;
    const ev = steps(a, 30 * 60, () => { Object.assign(f, { x: m.x + 60, y: m.y, state: "chase", act: null, nextAt: 1e9, leave: 0 }); a.engaged = f.id; a.zones.length = 0; low = Math.min(low, f.hp / f.max); });
    const floor = guardian ? CW.CREW.guardFloor : CW.CREW.floor;
    assert.ok(low < 1, "they do help");
    assert.ok(low >= floor - 1e-6, `${guardian}: ${low}`);
    assert.ok(!ev.some((e) => e.kind === "foe-down") && a.run.letters === 0);
    const hp = f.hp;
    AB.hurtFoe(a, f, 1e6, ev);
    assert.ok(hp > 0 && f.leave > 0);
  }
});

test("they hold still while the shield is up, and leave a foe the player is not fighting alone", () => {
  const a = area(6, { run: { crew: ["till", "biel"] } }), m = me(a), f = a.foes[0];
  a.foes = [f]; a.points = -1e9;
  a.seal = { thing: -1, kind: "satchel", need: 5, got: 0, last: 0 };
  steps(a, 300, () => Object.assign(f, { x: m.x + 60, y: m.y, state: "chase", nextAt: 1e9 }));
  assert.equal(f.hp, f.max);
  a.seal = null;
  steps(a, 300, () => Object.assign(f, { x: m.x + 280, y: m.y, state: "wander", nextAt: 1e9 }));
  assert.equal(f.hp, f.max);
});

test("Siraj hits nothing: the foe fought is dazzled, so its next attack misses, and hidden things nearby show", () => {
  const a = area(6, { run: { crew: ["siraj"] } }), m = me(a), f = a.foes.find((x) => !x.guardian);
  a.foes = [f]; a.points = -1e9;
  const ev = steps(a, 200, () => { Object.assign(f, { x: m.x + 60, y: m.y, state: "chase", nextAt: 1e9 }); a.engaged = f.id; });
  assert.equal(f.hp, f.max);
  assert.ok(f.dazed && ev.some((e) => e.kind === "dazzled" && e.crew === "siraj"));
  a.things.push({ id: 9001, kind: "cloaked", x: a.crew[0].x + 100, y: a.crew[0].y, found: false, open: false }, { id: 9002, kind: "cloaked", x: a.crew[0].x + 900, y: a.crew[0].y, found: false, open: false });
  assert.ok(CW.view(a).glints.some((g) => g.x === a.crew[0].x + 100) && !CW.view(a).glints.some((g) => g.x === a.crew[0].x + 900));
});

test("they keep up in every area: across water, cliffs and jumps, on no ground they had to work out", () => {
  for (const [id, more] of [["willow", { jump: true, high: true }], ["storm", { jump: true, high: true }], ["ember", {}], ["dungeon", {}], ["mines", { jump: true, floors: true }]]) for (const s of [1, 2]) {
    const a = area(s, { id, run: { crew: ["till", "biel"] }, ...more }), m = me(a), r = rng(s * 31);
    let far = 0, n = 0;
    steps(a, 30 * 60, (i) => {
      m.hp = m.max; a.foes.length = 0; a.zones.length = 0; a.points = -1e9;
      if (i % 60 === 0) AB.input(a, { goTo: { x: 40 + r() * (a.width - 80), y: 40 + r() * (a.height - 80) } });
      if (more.jump && i % 97 === 0) AB.input(a, { jump: true });
      for (const c of a.crew) { n++; if (Math.hypot(c.x - m.x, c.y - m.y) > 150) far++; assert.ok(Number.isFinite(c.x) && Number.isFinite(c.y)); }
    });
    assert.ok(far / n < 0.02, `${id} ${s}: ${(100 * far / n).toFixed(1)}% of the time more than 150 px off`);
    steps(a, 60, () => { AB.input(a, { move: null, goTo: null }); a.foes.length = 0; a.zones.length = 0; });
    for (const c of a.crew) assert.ok(Math.hypot(c.x - m.x, c.y - m.y) < 110, `${id} ${s}: beside the creature once it stands`);
    // (not where the walk happened to end in a river's current: Willow falls' flowing water carries a Muffle along, hills or none)
    const adrift = (p) => { const t = a.ground.TERRAIN[a.map.tiles[Math.floor(p.y / 16) * a.map.cols + Math.floor(p.x / 16)]]; return !!(t && t.flow); };
    const still = ![m, ...a.crew].some(adrift);
    const at = a.crew.map((c) => [c.x, c.y]);
    steps(a, 30, () => { a.foes.length = 0; a.zones.length = 0; });
    if (still) a.crew.forEach((c, i) => assert.ok(Math.hypot(c.x - at[i][0], c.y - at[i][1]) < 20, `${id} ${s}: and stands still there`));
  }
});

test("a danger mark: a Muffle runs out of it, is drawn faint while on it, and one that is caught only sits a while", () => {
  const a = area(6, { run: { crew: ["till"] } });
  clearFoes(a); a.things = [];
  steps(a, 20, () => { a.foes.length = 0; });
  const c = a.crew[0], zone = (warn) => ({ id: ++a.seq, kind: "circle", x: c.x, y: c.y - 8, r: 26, move: "ink_nip", element: "dusk", foe: -1, t: 0, warn, landed: false, hit: false });
  a.zones = [zone(1)];
  assert.equal(CW.view(a).list[0].dim, true);
  let ev = steps(a, 36);
  assert.ok(!ev.some((e) => e.kind === "crew-winded"), "a second's warning is enough");
  a.zones = [zone(0.05)];
  ev = steps(a, 10);
  assert.ok(ev.some((e) => e.kind === "crew-winded") && CW.view(a).list[0].winded);
  steps(a, Math.ceil(CW.CREW.winded / DT) + 5, () => { a.zones.length = 0; a.foes.length = 0; });
  assert.equal(CW.view(a).list[0].winded, false);
  assert.equal(a.crew.length, 1, "never lost");
});

test("cheap to run on an old phone: no path is ever worked out for them, and the ground is asked about only a few times a step", () => {
  let asked = 0, paths = 0;
  const a = area(6, { run: { crew: ["till", "biel"] }, auto: true });
  steps(a, 60);
  const api = a.crewApi, stand = api.stand, G = a.ground;
  api.stand = (x, y) => { asked++; return stand(x, y); };
  a.ground = { ...G, findPath: (...x) => { paths++; return G.findPath(...x); } };
  a.foes.length = 0; a.points = -1e9;
  let n = 0;
  steps(a, 900, (i) => { a.foes.length = 0; n++; if (i % 90 === 0) AB.input(a, { goTo: { x: 100 + (i * 7) % (a.width - 200), y: 100 + (i * 3) % (a.height - 200) } }); });
  assert.equal(paths, 0);
  assert.ok(asked / n < 12, `${(asked / n).toFixed(1)} a step`);
});

test("every kind has its words and draws, still too with reduce motion", () => {
  const calls = [];
  const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (...x) => { calls.push([k, ...x]); }), set: (o, k, v) => { o[k] = v; return true; } });
  ctx.globalAlpha = 1;
  const d = crewDrawer({ ctx, want: () => null });
  for (const id of CW.CREW_IDS) {
    assert.ok(UI.joinLine(id).startsWith(CW.KINDS[id].name));
    for (const kind of ["crew-near", "crew-ready", "crew-joined", "crew-home"]) for (const how of ["cage", "buried"]) { const [text, ms] = UI.eventLine({ kind, how, who: id, letters: 5 }); assert.ok(text.length > 8 && !/\{\d\}/.test(text) && ms > 1000); assert.ok(!/\b(he|she|his|her|him)\b/i.test(text), text); }
    const a = area(6, { run: { crew: [id] } });
    a.things = ["crew_cage", "crew_buried"].flatMap((kind, i) => [{}, { ready: true }, { ready: true, done: true }].map((s, j) => ({ id: 50 + i * 3 + j, kind, who: id, x: 100, y: 100, need: 5, got: 2, dig: 0.4, ...s })));
    for (const act of [null, 0.1, 0.5, 0.9]) for (const now of [0, 333, 5000]) {
      const v = AB.view(a);
      Object.assign(v.adv.crew.list[0], { act });
      const put = []; d.things(v.adv, (y, k, o) => put.push(o), () => true);
      assert.equal(put.length, 1);
      for (const o of [...put, ...v.adv.things]) assert.equal(d.draw(o, now, v), true);
      for (const calm of [false, true]) { d.ground(v.adv, v.me, now, calm); d.fx(v.adv, now, calm); }
    }
    assert.equal(d.draw({ kind: "satchel", id: 1 }, 0, AB.view(a)), false);
  }
  assert.ok(calls.length > 100);
  for (const c of calls) for (const x of c) if (typeof x === "number") assert.ok(Number.isFinite(x), JSON.stringify(c));
});

test("a cage whose guards are gone some other way opens too: wiped from a save, or sent off as the boss fell (the owner, 2026-12-29: \"How do I open this dude\")", () => {
  for (const how of ["wiped", "sent off"]) {
    const { a, t } = withThing("crew_cage");
    if (how === "wiped") clearFoes(a); else { a.points = -1e9; for (const f of a.foes) f.leave = 1e-6; } // (as roadsRise does)
    t.ready = false; // (as an old save has it)
    put(a, t.x, t.y + 14);
    const ev = steps(a, 3);
    assert.ok(t.ready, how); assert.ok(ev.some((e) => e.kind === "crew-ready"), how);
    put(a, t.x, t.y + 14);
    const near = AB.nearThing(a);
    assert.equal(near && near.who, t.who, how);
    assert.ok(AB.openSeal(a, t.id).ok); answerAll(a, true);
    assert.ok(t.done && a.run.crew.includes(t.who), `${how}: five cards free it`);
  }
});

test("beside a cage still watched, it says what to do for as long as the player stands there, and where the guard is", () => {
  const { a, t } = withThing("crew_cage"), g = a.foes.find((f) => f.guard === t.id);
  put(a, t.x, t.y + 14);
  const w = AB.view(a).adv.guarded;
  assert.equal(w.thing, t.id); assert.ok(Number.isFinite(w.foe.x) && w.foe.type);
  put(a, t.x + 400, t.y); assert.equal(AB.view(a).adv.guarded, null, "not from afar");
  put(a, t.x, t.y + 14); for (const f of a.foes.filter((x) => x.guard === t.id)) AB.hurtFoe(a, f, 1e6, []);
  put(a, t.x, t.y + 14); assert.equal(AB.view(a).adv.guarded, null); assert.ok(AB.view(a).adv.near.who, "then the button");
  assert.equal(UI.guardedText(), "Beat its guards first"); assert.ok(g);
});

test("a guarded secret whose guards are gone some other way opens as the player comes near", () => {
  let n = 0;
  for (const id of ["willow", "pass", "ember", "storm", "mines", "fort"]) for (let s = 1; s < 8; s++) {
    let a; try { a = area(s, { id }); } catch { continue; }
    for (const t of a.things.filter((x) => x.secret && a.foes.some((f) => f.guard === x.id))) {
      steps(a, 2); assert.ok(!t.open, "watched");
      clearFoes(a); put(a, t.x, t.y + 10); steps(a, 3);
      assert.ok(t.open, `${id} ${t.kind}`); n++; break;
    }
  }
  assert.ok(n >= 6, `${n}`);
});

test("what they do is seen (Chris, 2026-12-30: \"It's not clear to me what having the muffle following you even does\"): a hit says who and how much, a foe at its floor is left to the player once, and each has how far it is till it acts", () => {
  const a = area(3, { run: { crew: ["till", "siraj"] } }), m = me(a), f = a.foes[0], seen = [];
  a.foes = [f]; a.zones.length = 0; a.points = -1e9;
  for (let i = 0; i < 30 * 40; i++) { m.hp = m.max; f.nextAt = 1e9; f.act = null; f.state = "fight"; a.engaged = f.id; Object.assign(f, { x: m.x + 30, y: m.y }); const was = f.hp, ev = AB.step(a, DT), hit = ev.find((e) => e.kind === "crew-hit"); if (hit) assert.ok(Math.abs(was - f.hp - hit.dmg) <= 1 && hit.who === "till" && hit.foe === f.id); seen.push(...ev.filter((e) => /^crew-|dazzled/.test(e.kind))); }
  assert.ok(seen.filter((e) => e.kind === "crew-hit").length >= 3, JSON.stringify(seen.map((e) => e.kind))); assert.equal(seen.filter((e) => e.kind === "crew-stops").length, 1, "once a fight");
  assert.ok(seen.some((e) => e.kind === "dazzled" && e.crew === "siraj"));
  for (const c of CW.view(a).list) assert.ok(c.ready >= 0 && c.ready <= 1);
});

test("on the screen: a Muffle's hit has a teal number with its face, a dazzled foe's attack says Miss!, and a foe built from parts wears the mark as well", async () => {
  const { readFileSync } = await import("node:fs"), src = readFileSync(new URL("../../web/js/game/advcrewshow-ui.js", import.meta.url), "utf8");
  const body = src.slice(src.indexOf("export function crewFx"), src.indexOf("/** Their lines")).replace("export ", ""), numbers = [], said = [], drawn = [];
  const fx = new Function("t", "TEAL", "fileOf", `${body}; return crewFx;`)((s) => s, "#30e1b9", (w) => w), o = { numbers, play: (k) => drawn.push(k), sfx() {}, float: (s) => said.push(s), face: (f) => f };
  assert.ok(fx({ kind: "crew-hit", who: "till", dmg: 16 }, 10, 90, o) && fx({ kind: "dazzle-miss" }, 10, 90, o) && fx({ kind: "crew-stops", who: "till" }, 10, 90, o) && fx({ kind: "dazzled", crew: "siraj" }, 10, 90, o));
  assert.deepEqual([numbers.length, numbers[0].text, numbers[0].color, numbers[0].face], [1, "-16", "#30e1b9", "till"]); assert.deepEqual(said, ["Miss!", "Finish it!"]);
  const draw = readFileSync(new URL("../../web/js/game/adventure-draw.js", import.meta.url), "utf8"), rig = draw.slice(draw.indexOf("function rigFoe("), draw.indexOf("function guardian("));
  assert.match(rig, /f\.dazed && !worn\) dazzle\(/);
});

test("each of them acts as a fight begins (Chris, 2026-12-30): within about a second, a lighter blow than later ones, and never past the floor", () => {
  for (const who of CW.CREW_IDS) {
    const a = area(3, { run: { crew: [who] } }), m = me(a), f = a.foes[0]; a.foes = [f]; a.zones.length = 0; a.points = -1e9; a.engaged = null; steps(a, 60, () => { a.engaged = null; f.nextAt = 1e9; f.state = "wander"; });
    const got = []; let t0 = null;
    for (let i = 0; i < 30 * 9; i++) { m.hp = m.max; f.nextAt = 1e9; f.act = null; f.state = "chase"; a.engaged = f.id; Object.assign(f, { x: m.x + 30, y: m.y }); t0 ??= a.inst.time; const was = f.hp, ev = AB.step(a, DT); if (ev.some((e) => e.kind === "crew-hit" || (e.kind === "dazzled" && e.crew))) got.push([a.inst.time - t0, (was - f.hp) / f.max]); }
    assert.ok(got.length && got[0][0] <= 1.2, `${who}: ${JSON.stringify(got)}`);
    if (CW.KINDS[who].first) { assert.ok(Math.abs(got[0][1] - CW.KINDS[who].first) < 0.01, `${who} ${got[0][1]}`); assert.ok(got[1] && got[1][1] > got[0][1], who); }
  }
});
