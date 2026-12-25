// Adventure foes (prototype "adventure"): all 35 foes, their foe-only moves, behaviours, elites, guardians and the
// Word Collector (web/js/game/advfoes.js and advfoemoves.js; game/ADVENTURE-PLAN.md 6.3, 6.5, 6.6, 10).
import { test } from "node:test";
import assert from "node:assert/strict";

import { MOVES } from "../../web/js/game/data.js";
import { BOSS_MOVES, bossMove } from "../../web/js/game/raid.js";
import { isMove } from "../../web/js/game/remote.js";
import * as F from "../../web/js/game/advfoes.js";
import * as FM from "../../web/js/game/advfoemoves.js";
import * as AB from "../../web/js/game/advbattle.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";

const AREAS = ["shore", "willow", "ember", "storm", "grotto", "mistmere", "dungeon", "fort", "mines", "archive"];
const BUILT_AFTER = new Set(["hop", "roll", "fan", "heal"]); // (advbattle.js landed: the engine's own)
const BUILT_ROLES = new Set(["chase", "kite", "plant", "leap"]); // (advbattle.js foeThink: no role entry, its own chase)
const moveOrBoss = (id) => F.foeMove(id) || bossMove(id);

test("foe moves never become creature moves: none in data.js MOVES, none arrives on a friend's team", () => {
  const ids = F.FOE_MOVES.map((m) => m.id);
  assert.ok(ids.length >= 90);
  assert.equal(new Set(ids).size, ids.length, "no move twice");
  const creature = new Set(MOVES.map((m) => m.id));
  for (const id of ids) {
    assert.ok(!creature.has(id), `${id} is a creature move`);
    assert.ok(!isMove(id), `${id} would pass a friend's team check`);
    assert.ok(!BOSS_MOVES.some((b) => b.id === id), `${id} is also a raid boss move`);
  }
  for (const m of F.FOE_MOVES) assert.equal(m.foeOnly, true, m.id);
});

test("all 35 foes: 6 makings and 29 locals, each with its plain hit, its signature, and an area", () => {
  assert.equal(F.COMMON_FOES.length, 35);
  assert.equal(F.MAKINGS.length, 6);
  assert.equal(F.COMMON_FOES.filter((k) => F.FOES[k].family === "local").length, 29);
  for (const k of F.FOE_IDS) {
    const f = F.FOES[k];
    assert.ok([32, 48, 64].includes(f.size) || (f.part && f.nameless && f.size === 96), `${k} size`); // (the Nasnas's other half is as large as the guardian it is half of)
    assert.ok(f.hp > 0 && f.def > 0 && (f.speed > 0 || (f.speed === 0 && f.rooted)), `${k} stats (only a rooted foe has speed 0: it never walks)`);
    if (f.part && f.moves.length === 0) continue; // (a banner, a jar: things to break)
    assert.ok(f.moves.length >= 2, `${k} has a plain hit and a signature`);
    for (const id of f.moves) assert.ok(F.foeMove(id), `${k}: ${id}`);
    if (f.family === "local" && !f.fresh) assert.ok(AREAS.includes(f.area), `${k} area`); // (`fresh`: the second set, whose areas are advfoes2.js NATIVES)
  }
  for (const area of AREAS) {
    const locals = F.COMMON_FOES.filter((k) => F.FOES[k].area === area);
    assert.equal(locals.length, area === "archive" ? 2 : 3, area);
  }
});

test("every move warns first with a shape the engine draws, and what follows it exists", () => {
  for (const m of F.FOE_MOVES) {
    assert.ok(FM.FOE_ZONE_KINDS.includes(m.zone.kind), `${m.id}: ${m.zone.kind}`);
    assert.ok(m.warn >= 0.3, `${m.id} warns`);
    assert.ok(!m.then || ["slow", "stun", "burn"].includes(m.then), `${m.id}: then ${m.then}`);
    if (m.after) assert.ok(BUILT_AFTER.has(m.after) || FM.AFTER[m.after], `${m.id}: after ${m.after}`);
    if (m.zone.kind === "circle") assert.ok(!m.zone.at || ["target", "self", "front", "sides"].includes(m.zone.at), m.id);
    if (m.zone.kind === "ring") assert.ok(m.zone.gap > 0 || m.zone.r0 >= 30, `${m.id}: a ring has a gap, or room inside`);
    assert.ok(typeof m.text === "string" && m.text.length > 10, `${m.id} says how to dodge it`);
  }
});

test("every role, choice and what-it-leaves a foe names is in advfoemoves.js", () => {
  for (const k of F.FOE_IDS) {
    const f = F.FOES[k];
    assert.ok(BUILT_ROLES.has(f.role) || FM.ROLES[f.role], `${k}: role ${f.role}`);
    if (f.choose) assert.ok(FM.CHOOSE[f.choose], `${k}: choose ${f.choose}`);
    if (f.beaten) assert.ok(FM.BEATEN[f.beaten], `${k}: beaten ${f.beaten}`);
    if (f.splitInto) assert.ok(F.FOES[f.splitInto] && F.FOES[f.splitInto].part, `${k} splits into a part`);
  }
});

test("each area's pool: its own locals, and only the makings of its tier; parts never come by themselves", () => {
  for (const area of AREAS) {
    const pool = F.AREA_FOES[area];
    assert.ok(pool && pool.locals.length && pool.makings.length, area);
    for (const k of pool.locals) assert.equal(F.FOES[k].area, area);
    for (const k of [...pool.locals, ...pool.makings]) assert.ok(!F.FOES[k].part, `${area}: ${k}`);
    for (const k of pool.makings) assert.ok(F.FOES[k].tier <= F.AREA_TIER[area], `${area}: ${k}`);
  }
  assert.deepEqual(F.AREA_FOES.willow.makings, ["inkling", "page_wisp"]);
  assert.ok(F.AREA_FOES.archive.makings.includes("quill_knight"));
  assert.ok(!F.AREA_FOES.shore.makings.includes("quill_knight"));
  assert.ok(F.makingShare(3, "archive") > F.makingShare(3, "fort"));
});

test("guardians: one for every area, every move a foe or raid boss move, phases in order; the Collector last", () => {
  for (const area of AREAS) {
    const g = F.GUARDIANS[area];
    assert.ok(g, area);
    assert.ok(g.moves.length === 4, `${area}: three moves and the one below half health`);
    for (const id of g.moves) assert.ok(moveOrBoss(id), `${area}: ${id}`);
    let at = 2;
    for (const p of g.phases) {
      assert.ok(p.at < at, `${area}: phases go down`);
      at = p.at;
      for (const id of [...p.moves, ...(p.open ? [p.open] : [])]) assert.ok(moveOrBoss(id), `${area}: ${id}`);
    }
    assert.equal(AB.guardianKey(area), area);
  }
  const c = F.GUARDIANS.archive;
  assert.equal(c.boss, "word_collector");
  assert.equal(c.phases.length, 3);
  assert.ok(c.phases.every((p) => p.open === "set_jars"), "each act begins with his jars");
  assert.ok(c.phases[2].moves.includes("the_collection") && !c.phases[0].moves.includes("the_collection"));
  assert.ok(F.FOES.collector_jar && F.FOES.collector_jar.part);
  assert.ok(c.letters > Math.max(...AREAS.filter((a) => a !== "archive").map((a) => F.GUARDIANS[a].letters)));
});

test("elites: none before the fog reaches \"Fog\", six crowns, cost x6, tougher and richer", () => {
  assert.equal(F.ELITE_IDS.length, 6);
  const always = () => 0;
  assert.equal(F.rollElite(always, 1.5, "inkling"), null);
  assert.ok(F.ELITE_IDS.includes(F.rollElite(always, 1.7, "inkling")));
  assert.equal(F.rollElite(always, 3, "wax_drip"), null, "parts are never crowned");
  assert.equal(F.rollElite(() => 0.99, 3, "inkling"), null);
  assert.ok(Math.abs(F.foeCost("inkling", true) - F.foeCost("inkling") * 6) <= 6, "an elite costs six times as much");
  for (const id of F.ELITE_IDS) {
    const e = F.ELITES[id];
    assert.ok(e.hp > 1 && e.atk > 1 && e.letters > 1 && e.name && e.look.tint, id);
  }
  assert.ok(F.foeCost("grate_rats") > F.foeCost("inkling"), "a pack costs for each");
});

// ---------- the behaviours, played in the engine ----------
const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
/** An area whose foes are all `kind` (the director picks only it). */
function areaOf(kind, seed = 11) {
  const area = F.FOES[kind].area || "willow", keep = F.AREA_FOES[area];
  F.AREA_FOES[area] = { locals: [kind], makings: [kind] };
  try {
    const rand = rng(seed);
    const a = AB.newArea({ area, team: fighters(null, wildTeam(rand, 3)), cards: 400, ask, rand, seed, auto: true });
    a.points = -1e12; // (no more foes come)
    a.inst.ai.me = null; // (the creature stands where the test puts it)
    return a;
  } finally { F.AREA_FOES[area] = keep; }
}
const me = (a) => a.inst.mine[a.inst.me];
const alive = (a, kind) => a.foes.filter((f) => !f.leave && (!kind || f.kind === kind));
const stepFor = (a, s) => { for (let i = 0; i < s * 30; i++) AB.step(a, 1 / 30); };
/** Puts the player's creature `d` px from foe `f`, on ground it can stand on (or as near as the map allows). */
function standNear(a, f, d) {
  for (let k = 0; k < 24; k++) {
    const ang = (k / 24) * Math.PI * 2, x = f.x + Math.cos(ang) * d, y = f.y + Math.sin(ang) * d;
    if (a.ground.canStand(a.map, x, y, { type: "grove" })) { Object.assign(me(a), { x, y }); return; }
  }
  Object.assign(me(a), { x: f.x + d, y: f.y });
}

test("a Wax seal splits in two when beaten, and each small seal into two drips", () => {
  const a = areaOf("wax_seal");
  a.foes = alive(a, "wax_seal").slice(0, 1);
  const seal = a.foes[0];
  assert.ok(seal);
  AB.hurtFoe(a, seal, 1e6, []);
  assert.equal(alive(a, "wax_seal_small").length, 2);
  AB.hurtFoe(a, alive(a, "wax_seal_small")[0], 1e6, []);
  assert.equal(alive(a, "wax_drip").length, 2);
});

test("a Bog maw sleeps where it lies until the creature comes close, then wakes", () => {
  const a = areaOf("bog_maw");
  a.foes = a.foes.filter((f) => f.kind === "bog_maw").slice(0, 1);
  const maw = a.foes[0];
  standNear(a, maw, 150);
  const at = { x: maw.x, y: maw.y };
  stepFor(a, 2);
  assert.equal(maw.mark, "sleeping");
  assert.ok(maw.hidden, "under the water: only its bubbles show, and it can't be hit");
  assert.ok(Math.hypot(maw.x - at.x, maw.y - at.y) < 3, "it doesn't move while asleep");
  standNear(a, maw, 70);
  stepFor(a, 1);
  assert.ok(maw.adv && maw.adv.awake && !maw.mark && !maw.hidden);
});

test("Grate rats come as a pack: the first calls the others in", () => {
  const a = areaOf("grate_rats");
  a.foes = alive(a, "grate_rats").slice(0, 1);
  standNear(a, a.foes[0], 100);
  a.foes[0].state = "chase";
  stepFor(a, 0.5);
  const n = alive(a, "grate_rats").length;
  assert.ok(n >= 2 && n <= 3, `pack of ${n}`);
});

test("a planted banner makes the foes in its ring harder to hurt; a Shield guard blocks from the front", () => {
  const banner = { id: 2, kind: "banner", x: 130, y: 100 }, friend = { id: 1, kind: "inkling", x: 100, y: 100, def: 10 }, far = { id: 4, kind: "inkling", x: 400, y: 100, def: 10 };
  const api = (list) => ({ foes: () => list, event() {}, mark() {} });
  FM.TICK[F.FOES.banner.tick]({ f: banner, info: F.FOES.banner, api: api([banner, friend, far]) });
  assert.ok(friend.def >= 16, "tougher inside the ring");
  assert.equal(far.def, 10);
  FM.BEATEN[F.FOES.banner.beaten]({ f: banner, info: F.FOES.banner, api: api([friend, far]) });
  assert.equal(friend.def, 10);
  const guard = { id: 3, kind: "shield_guard", x: 100, y: 100, adv: { ang: 0 } }; // (facing east)
  const front = { f: guard, info: F.FOES.shield_guard, dmg: 10, from: { x: 160, y: 100 }, api: api([guard]) };
  FM.HURT.shield_guard(front);
  assert.ok(front.dmg < 3, "from the front: blocked");
  const back = { f: guard, info: F.FOES.shield_guard, dmg: 10, from: { x: 40, y: 100 }, api: api([guard]) };
  FM.HURT.shield_guard(back);
  assert.equal(back.dmg, 10, "from behind: the full blow");
});

test("the Word Collector takes a sliver while a jar stands, and his phases open with his jars", () => {
  const c = { id: 9, kind: "word_collector", hp: 1000, max: 1000, x: 0, y: 0 };
  const said = [];
  const api = (list) => ({ foes: () => list, event: (e) => said.push(e), mark() {}, rand: () => 0 });
  const hit = { f: c, info: F.GUARDIANS.archive, dmg: 100, api: api([c, { kind: "collector_jar" }]) };
  FM.HURT[F.GUARDIANS.archive.hurt](hit);
  assert.equal(Math.round(hit.dmg), Math.round(100 * F.GUARDIANS.archive.guarded));
  assert.ok(F.GUARDIANS.archive.guarded <= 0.5, "a jar standing still guards him well");
  const free = { f: c, info: F.GUARDIANS.archive, dmg: 100, api: api([c]) };
  FM.HURT.collector(free);
  assert.equal(free.dmg, 100);
  const pick = (hp) => { c.hp = hp; return FM.CHOOSE.guardian({ f: c, info: F.GUARDIANS.archive, api: api([c]) }); };
  assert.equal(pick(1000), "set_jars");
  assert.equal(c.stage, 0, "his act is kept on him, for the drawing");
  assert.notEqual(pick(1000), "set_jars");
  assert.equal(pick(600), "set_jars", "act 2 opens with jars");
  assert.equal(c.stage, 1);
  assert.equal(pick(300), "set_jars", "act 3 too");
  assert.equal(c.stage, 2);
  assert.ok(said.filter((e) => e.kind === "say").length === 3);
  const last = { f: { ...c, hp: 10 }, info: F.GUARDIANS.archive, dmg: 50, api: api([c]) };
  FM.HURT.collector(last);
  assert.ok(said.some((e) => e.flee), "at the last blow he flees");
});

test("the Word Collector's jars: set out round him, each a thing to break", () => {
  const out = [];
  const f = { id: 1, x: 300, y: 300 };
  const api = { foes: () => out, rand: () => 0.5, spawn: (kind, at) => { const o = { kind, x: at.x, y: at.y }; out.push(o); return [o]; } };
  FM.AFTER.jars.landed({ f, mv: F.foeMove("set_jars"), api });
  assert.equal(out.filter((o) => o.kind === "collector_jar").length, 4);
  FM.AFTER.jars.landed({ f, mv: F.foeMove("set_jars"), api });
  assert.equal(out.filter((o) => o.kind === "collector_jar").length, 4, "never more than his count");
  assert.ok(out.every((o) => Math.abs(Math.hypot(o.x - 300, o.y - 300) - 90) < 1));
});

test("an area of every foe kind plays a minute without error, never more than 8 awake", () => {
  for (const kind of F.COMMON_FOES) {
    const a = areaOf(kind, 5);
    for (let i = 0; i < 60 * 30; i++) {
      const m = me(a);
      const f = alive(a)[0];
      if (f && i % 30 === 0) AB.input(a, { goTo: { x: f.x, y: f.y } });
      if (i % 20 === 0) AB.input(a, { attack: m.moves[0] });
      if (a.inst.quiz) AB.answer(a, a.inst.quiz.q.answer);
      if (a.inst.aiming) AB.fire(a);
      AB.step(a, 1 / 30);
    }
    assert.ok(alive(a).length <= AB.MAX_FOES, `${kind}: at most ${AB.MAX_FOES} awake`);
  }
});

test("elites: a Grove crown never heals a guardian (no ring beside one; the commons by it still mend)", () => {
  const rings = [], time = { t: 0 };
  const guard = { id: 1, guardian: "grotto", x: 100, y: 100, hp: 500, max: 1000 }, ink = { id: 2, x: 130, y: 100, hp: 10, max: 40 };
  const f = { id: 3, elite: "grove", x: 110, y: 100, hp: 50, max: 50 }, foes = [guard, ink, f];
  const api = { get time() { return time.t; }, foes: () => foes, ring: (...r) => rings.push(r) };
  FM.ELITES.grove.tick({ f, api });
  assert.equal(rings.length, 0, "no ring beside a guardian");
  assert.equal(guard.hp, 500, "the guardian is not healed");
  assert.ok(ink.hp > 10, "the inkling beside it mends");
  foes.shift(); time.t = 5; FM.ELITES.grove.tick({ f, api });
  assert.equal(rings.length, 1, "with no guardian near, the ring is laid as before");
});

test("a Thornhog's bramble line follows the ground: brambles on soil, a ripple on water, a scuff on stone, nothing on lava", () => {
  const T = (id) => ({ id, walk: !["lava", "deep_water", "wall"].includes(id), status: id === "shallows" ? "wet" : undefined, burn: id === "lava" ? 0.06 : 0 });
  const row = ["grass", "shallows", "cobbles", "lava", "wall", "forest_floor"]; // 16 px tiles along x
  const a = { map: { cols: 6, rows: 1, propTiles: [] }, ground: { terrainAt: (m, x) => T(row[Math.min(5, Math.floor(x / 16))]) } };
  const marks = AB.brambleMarks(a, 4, 4, 92, 4);
  const at = (x) => marks[Math.round((x - 4) / 88 * (marks.length - 1))];
  assert.equal(at(8), "b"); assert.equal(at(24), "w"); assert.equal(at(40), "s"); assert.equal(at(56), "-"); assert.equal(at(72), "-"); assert.equal(at(88), "b");
  assert.equal(AB.brambleMarks({ map: null, ground: {} }, 0, 0, 30, 0), "bbbbb", "no map: brambles as before");
  const area = (id) => ({ map: { cols: 6, rows: 1, propTiles: [] }, ground: { terrainAt: () => ({ id, walk: true }) } });
  assert.equal(AB.brambleMarks(area("peat"), 0, 0, 7, 0)[0], "b", "an area's mud (peat) is soil");
  assert.equal(AB.brambleMarks(area("tarn_shallows"), 0, 0, 7, 0)[0], "w", "an area's shallows ripple");
  assert.equal(AB.brambleMarks(area("slate_shelf"), 0, 0, 7, 0)[0], "s", "an area's rock is scuffed");
});

test("guardians: a foe's moss ring never heals one, and its health grows with the Haze half as fast as its hits", () => {
  const rand = rng(77);
  const a = AB.newArea({ area: "willow", team: fighters(null, wildTeam(rand, 3)), cards: 400, ask, rand, seed: 77, auto: true });
  a.foes = []; a.points = -1e12;
  const m = a.inst.mine[a.inst.me], way = a.things.find((t) => t.kind === "waystone");
  Object.assign(m, { x: way.x, y: way.y });
  AB.openSeal(a, way.id);
  for (let c = 1; c <= 30 && a.seal; c++) AB.sealAnswer(a, { remembered: true }, Date.now() + 10000 + 3000 * c);
  AB.closeSeal(a);
  const g = a.foes.find((f) => f.guardian);
  assert.ok(g, "the guardian woke");
  assert.ok(g.max <= Math.round(F.GUARDIANS.willow.hp * (1 + (g.atk / F.GUARDIANS.willow.atk - 1) * AB.GUARD_HP_FOG)) + 1, "health takes half the Haze's growth");
  const puff = { id: 9999, kind: "puffcap", x: g.x + 10, y: g.y, home: { x: g.x + 10, y: g.y }, hp: 10, max: 40, atk: 1, def: 1, type: "grove", state: "wander", path: null, replan: 0,
    wanderTo: null, wanderAt: 0, nextAt: 99, act: null, face: -1, hurt: 0, dizzy: 0, leave: 0, burn: null, level: 1, fly: false, elite: null };
  a.foes.push(puff);
  g.hp = Math.round(g.max / 2);
  const before = g.hp;
  a.rings.push({ id: 9998, foe: puff.id, x: g.x, y: g.y - 4, r: 200, until: a.inst.time + 8, heal: 8, mine: false });
  Object.assign(m, { x: g.x + 400, y: g.y }); // (the creature far off: nothing hurts the guardian meanwhile)
  for (let i = 0; i < 10; i++) AB.step(a, 0.1);
  assert.ok(g.hp <= before, `the guardian is not healed by the ring (${before} -> ${g.hp})`);
  assert.ok(puff.hp > 10, "the Puffcap in its own ring still mends");
});

test("guardians: each takes about 12 hits, not dozens (the owner, 2026-12-13: health barely moving)", () => {
  for (const [id, g] of Object.entries(F.GUARDIANS)) assert.ok(g.hp <= 650, `${id}: ${g.hp} health`);
  assert.ok(AB.GUARD_HP_FOG <= 0.5);
});
