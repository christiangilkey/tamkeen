// Where an Adventure run starts (prototype "adv_starts"; the owner, 2026-12-23: "We should also have some variety in
// starting stages too, not the same on every time, we should create more"). The rule is advstarts.js, which has no
// screen code; the screen's use of it (adventure-ui.js) is read as source, as the other Adventure screen tests do.
import { ON as LIVE } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import * as ST from "../../web/js/game/advstarts.js";
import * as AR from "../../web/js/game/advareas.js";
import * as A from "../../web/js/game/adventure.js";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { rng } from "../../web/js/game/genome.js";
import * as battlemap from "../../web/js/game/battlemap.js";
import * as F from "../../web/js/game/advfoes.js";
import * as AB from "../../web/js/game/advbattle.js";
import * as L from "../../web/js/game/advlore.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";

const read = (p) => readFileSync(new URL(`../../web/js/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const UI = read("game/adventure-ui.js");
const ON = { feature: () => true }, OFF = { feature: (id) => id !== "adv_starts" };
const seq = (rand, open, n, fresh = false) => { const out = []; let last = null; for (let i = 0; i < n; i++) { last = ST.pickStart(rand, open, { last, fresh }); out.push(last); } return out; };

test("the switch is hidden, and names the owner's words", () => {
  const row = PROTOTYPES.adv_starts;
  assert.ok(row && LIVE.adv_starts);
  assert.match(row.name, /not the same on every time/);
});

test("every starting area is a first-tier row of the areas table; the first one ever is among them", () => {
  assert.ok(ST.STARTS.length >= 2);
  assert.equal(new Set(ST.STARTS).size, ST.STARTS.length);
  for (const id of ST.STARTS) assert.equal(AR.AREAS[id] && AR.AREAS[id].tier, 1, id);
  assert.ok(ST.STARTS.includes(ST.FIRST_EVER));
  assert.deepEqual(ST.STARTS.slice(0, 2), ["shore", "willow"], "the two there always were");
  assert.deepEqual([...AR.tierAreas(1, ON)].sort(), [...ST.STARTS].sort(), "every first-tier area that is open can start a run, and nothing else can");
});

test("never the same start twice in a row, and every open start comes up", () => {
  const open = ST.startsOpen(ON);
  const runs = seq(rng(7), open, 600);
  for (let i = 1; i < runs.length; i++) assert.notEqual(runs[i], runs[i - 1], `run ${i}`);
  const count = Object.fromEntries(open.map((id) => [id, runs.filter((x) => x === id).length]));
  for (const id of open) assert.ok(count[id] > 600 / open.length / 2, `${id}: ${count[id]} of 600`);
});

test("a brand-new player's first run starts at the friendliest; after a finished run it is like anyone's", () => {
  const open = ST.startsOpen(ON);
  for (let s = 1; s <= 40; s++) assert.equal(ST.pickStart(rng(s), open, { last: null, fresh: true }), ST.FIRST_EVER);
  assert.equal(ST.pickStart(rng(3), open, { last: ST.FIRST_EVER, fresh: true }), ST.FIRST_EVER, "still theirs until a run is finished");
  const later = new Set(); for (let s = 1; s <= 60; s++) later.add(ST.pickStart(rng(s), open, { last: ST.FIRST_EVER, fresh: false }));
  assert.ok(!later.has(ST.FIRST_EVER) && later.size === open.length - 1);
});

test("with one start open it is that one; with none, Willow falls; an unknown last start changes nothing", () => {
  assert.equal(ST.pickStart(rng(1), ["willow"], { last: "willow" }), "willow");
  assert.equal(ST.pickStart(rng(1), [], { last: "shore" }), "willow");
  assert.equal(ST.pickStart(rng(1), ["nowhere"], {}), "willow");
  assert.ok(ST.startsOpen(ON).includes(ST.pickStart(() => 0.999999, ST.startsOpen(ON), { last: "gone" })));
  assert.ok(ST.startsOpen(ON).includes(ST.pickStart(() => 1, ST.startsOpen(ON), {})), "a roll of exactly 1 still picks one");
});

test("with the switch off only the two old areas are open, the new rows are no start and no door", () => {
  assert.deepEqual(AR.tierAreas(1, OFF), ["shore", "willow"]);
  assert.deepEqual(ST.startsOpen(OFF), ["shore", "willow"]);
  for (const id of ST.STARTS.slice(2)) {
    assert.equal(AR.AREAS[id].flag, "adv_starts", id);
    assert.deepEqual(AR.lockOf(id, OFF), { flag: "adv_starts" });
  }
  for (let s = 1; s <= 200; s++) {
    const r = rng(s), first = AR.firstArea(r, OFF);
    assert.ok(first === "shore" || first === "willow");
    const run = A.newRun({ seed: s, first });
    run.cleared = 1; run.stage = "doors";
    for (const d of AR.doorsFor(run, r, OFF).doors) assert.notEqual(AR.AREAS[d.area].flag, "adv_starts");
  }
});

test("the last start rides on the run's own mark in the save: a saved run's first area, an ended run's `first`", () => {
  const run = A.newRun({ seed: 9, first: "shore" });
  A.enterArea(run, "ember");
  assert.equal(ST.lastStart(A.cleanRun(run)), "shore", "a run saved at a Waystone");
  assert.equal(ST.lastStart(A.endedRun(1000, "willow")), "willow");
  assert.deepEqual(A.endedRun(2000), { v: 1, over: true, at: 2 }, "without it the mark is written as it always was");
  assert.equal(ST.lastStart(A.endedRun(2000)), null, "an older version's mark: no memory, any start");
  for (const bad of [null, undefined, 3, "x", [], {}, { first: "nowhere" }, { seen: ["nowhere"] }, { first: 7 }]) assert.equal(ST.lastStart(bad), null);
  // two devices: the newer mark wins whole, its `first` with it; a run is still never brought back by an older save
  assert.equal(A.joinRuns(A.endedRun(Date.now() + 1e6, "shore"), A.cleanRun(run)), null);
  assert.equal(A.cleanRun({ ...A.endedRun(1, "shore") }), null, "an ended mark is no run to carry on, with or without it");
});

test("a run saved in an area this version doesn't know is not carried on, and breaks nothing", () => {
  const run = { ...A.newRun({ seed: 9, first: "shore" }), area: "an_area_from_later", seen: ["an_area_from_later"] };
  assert.equal(A.cleanRun(run), null);
  assert.equal(ST.lastStart(run), null);
});

test("the screen: the rule only with the switch, the old coin flip without it, and the mark written as before without it", () => {
  assert.match(UI, /const starts = feature\("adv_starts"\);\n {4}const first = starts \? ST\.pickStart\(Math\.random, ST\.startsOpen\(openOpts\(game\)\), \{ last: ST\.lastStart\(game\.advRun\), fresh: !\(cleanBook\(game\.adventure\)\.runs > 0\) \}\)\n {6}: AR\.firstArea\(Math\.random, openOpts\(game\)\);/);
  assert.match(UI, /game\.advRun = starts \? A\.endedRun\(Date\.now\(\), first\) : A\.endedRun\(\);/);
  assert.match(UI, /game\.advRun = feature\("adv_starts"\) \? A\.endedRun\(Date\.now\(\), run\.seen\[0\]\) : A\.endedRun\(\);/);
  assert.equal(UI.match(/A\.endedRun\(/g).length, 4);
});

// ---------- the starting areas made from what is already there ----------
const NEW = ST.STARTS.slice(2);
const DRESSED = NEW.filter((id) => !AR.AREAS[id].built); // (Cíbola is laid out by hand: tests/js/advcanyon.test.mjs)
const mapOf = (id, s) => { const a = AR.AREAS[id]; return AR.dressMap(battlemap.generateMap(s, { theme: a.theme, cols: a.cols, rows: a.rows }), id, AR.seeded(s), battlemap, AR.pickVariant(id, s, 0)); };

test("each new starting area is an existing map, dressed only in tiles and props the game already draws", () => {
  for (const id of DRESSED) {
    const a = AR.AREAS[id];
    assert.ok(battlemap.THEMES[a.theme], `${id}: its map`);
    assert.deepEqual([a.tier, a.flag, a.pond], [1, "adv_starts", null], id);
    for (let s = 1; s <= 6; s++) {
      const m = mapOf(id, s);
      assert.equal(m.area, id);
      for (const g of new Set(m.tiles)) assert.ok(battlemap.TERRAIN[g], `${id}: ground ${g}`);
      for (const p of m.props) assert.ok(battlemap.PROPS[p.id], `${id}: prop ${p.id}`);
      assert.ok(m.advProps.length >= 8, `${id}: ${m.advProps.length} of its own props`);
      for (const p of m.advProps) assert.equal(p.id, AR.AREA_PROPS[p.adv].drawn ? p.adv : AR.AREA_PROPS[p.adv].stand, `${id}: ${p.adv} is drawn as an existing prop until it has art, and as itself once it has`);
      if (id === "pass") assert.ok(m.advProps.some((p) => p.id === "frost_pine_big" || p.id === "frost_pine"), "High pass: frosted trees, not the summer map's pines");
    }
    for (const [pid] of a.props) assert.equal(!!(AR.AREA_PROPS[pid].drawn || AR.AREA_PROPS[pid].soon), existsSync(new URL(`../../web/game-art/battle/terrain/prop_${pid}.png`, import.meta.url)), `${id}: ${pid} claims art of its own exactly when its picture is there`);
    // a landmark and a ground of its own, both drawn as existing pieces for now
    assert.ok(AR.AREA_PROPS[a.landmark].landmark && battlemap.PROPS[AR.AREA_PROPS[a.landmark].stand], `${id}: its landmark`);
    // (nothing stands in as a village shop's sign: a tavern's mug in the snow or at a sand pit reads as a mistake)
    for (const [pid, p] of Object.entries(AR.AREA_PROPS)) if (p.area === id || a.props.some(([q]) => q === pid)) {
      assert.doesNotMatch(p.stand, /^sign_/, `${id}: ${pid} stands as ${p.stand}`);
      assert.ok(!AR.AREA_PROPS[p.stand] || AR.AREA_PROPS[p.stand].drawn, `${id}: ${pid} stands as a prop that has its picture (${p.stand})`);
    }
    const own = Object.values(AR.GROUND).filter((g) => g.area === id && g.stand !== "fence");
    assert.equal(own.length, 1, `${id}: one ground of its own`);
    assert.deepEqual([own[0].like, own[0].drawn], [own[0].stand, false], `${id}: ${own[0].id} walks as the ground it is drawn as`);
    assert.ok(mapOf(id, 3).advTiles.includes(own[0].id) && mapOf(id, 3).advProps.some((p) => p.landmark));
  }
});

test("High pass: the snow map's small trees go, and fewer frosted ones twice the size stand alone (the owner: \"twice as big\")", () => {
  const BIG = { frost_pine_big: [64, 128, 2], frost_spruce_big: [64, 160, 2], snow_ghost_big: [64, 96, 3], hoarfrost_tree_big: [96, 128, 2] };
  const ALL = { ...BIG, frost_sapling_big: [32, 64, 1], frost_log_big: [96, 64, 4] };
  for (const [id, [w, h, foot]] of Object.entries(ALL)) {
    const p = AR.AREA_PROPS[id];
    assert.deepEqual([...p.size, p.foot], [w, h, foot], `${id}: the size the art chat draws it at`);
    assert.equal(!!p.fade, !!BIG[id], `${id}: a big tree thins when something is behind it; a small piece never needs to`);
    assert.ok(AR.AREAS.pass.props.some(([q]) => q === id), `${id} stands in High pass`);
    // until its own picture lands (all six have, the bare tree's last, 2026-12-23) it is drawn as the small frosted tree of the same name, which is drawn (the winter village's too)
    const small = AR.AREA_PROPS[id.replace(/_big$/, "")];
    assert.equal(p.stand, id.replace(/_big$/, ""), id);
    assert.ok(small.drawn && !small.fade && small.size[0] * 2 === w && small.size[1] * 2 === h, `${id}: twice its small one`);
    assert.ok(existsSync(new URL(`../../web/game-art/battle/terrain/prop_${p.stand}.png`, import.meta.url)), `prop_${p.stand}.png`);
    assert.equal(existsSync(new URL(`../../web/game-art/battle/terrain/prop_${id}.png`, import.meta.url)), !!p.drawn, `${id}: said to be drawn exactly when its picture is there`);
  }
  const old = AR.AREAS.pass.clear;
  assert.deepEqual([...old].sort(), ["pine", "pine_dead", "pine_snowy", "pine_tall", "tree_bare_snowy"]);
  for (let s = 1; s <= 8; s++) {
    const a = AR.AREAS.pass, base = battlemap.generateMap(s, { theme: a.theme, cols: a.cols, rows: a.rows });
    const were = base.props.filter((p) => old.includes(p.id)).length;
    const m = mapOf("pass", s);
    assert.equal(m.props.filter((p) => !p.adv && old.includes(p.id)).length, 0, `seed ${s}: none of the map's own small trees is left`);
    for (let i = 0; i < m.propTiles.length; i++) if (m.propTiles[i]) assert.ok(m.props.some((p) => p.y === Math.floor(i / m.cols) && i % m.cols >= p.x && i % m.cols < p.x + p.w), `seed ${s}: tile ${i} is still held by a tree that went`);
    const big = m.advProps.filter((p) => BIG[p.adv]);
    assert.ok(big.length >= 18 && big.length <= were / 2, `seed ${s}: ${big.length} big trees where ${were} small ones stood`);
    for (const p of big) {
      assert.ok(p.fade, `${p.adv}: marked to thin`);
      assert.ok(p.y >= Math.ceil(BIG[p.adv][1] / 16) - 1, `seed ${s}: ${p.adv} would hang off the top at its full size (row ${p.y})`);
      for (const q of big) if (q !== p) assert.ok(Math.abs(q.x - p.x) >= 4 || Math.abs(q.y - p.y) >= 3, `seed ${s}: two big crowns side by side at ${p.x},${p.y} and ${q.x},${q.y}`);
    }
  }
  // no other area clears anything or marks a prop to thin: they are dressed exactly as before
  for (const [id, a] of Object.entries(AR.AREAS)) if (id !== "pass") assert.equal(a.clear, undefined, id);
  for (const [id, a] of Object.entries(AR.AREAS)) if (id !== "pass" && !a.built) for (const [pid] of a.props) assert.ok(!AR.AREA_PROPS[pid].fade && !AR.AREA_PROPS[pid].apart, `${id}: ${pid}`);
  // the screen thins only a prop that is marked
  const LBUI = read("game/livebattle-ui.js");
  assert.match(LBUI, /if \(p\.fade\) ctx\.globalAlpha = crownAlpha\(p, cx, bottom, fw, img\.height\);/);
});

test("three day looks and a night one for later loops, and the same area twice is not the same place", () => {
  for (const id of NEW) {
    const v = AR.AREAS[id].variants, day = v.filter((x) => !x.loop);
    assert.ok(day.length >= 3, `${id}: ${day.length} day looks`);
    assert.equal(new Set(v.map((x) => x.id)).size, v.length);
    assert.ok(v.some((x) => x.loop && x.light === "night"), `${id}: a night look`);
    const seen = new Set(); for (let s = 0; s < 6; s++) seen.add(AR.pickVariant(id, s, 0).id);
    assert.equal(seen.size, day.length, `${id}: every day look comes up`);
    assert.equal(AR.pickVariant(id, 3, 1).light, "night");
    if (!AR.AREAS[id].built) assert.notDeepEqual(mapOf(id, 11).tiles, mapOf(id, 12).tiles, `${id}: a new map each run`);
    const looks = day.filter((x) => x.look);
    assert.ok(looks.length >= 1, `${id}: one look changes the ground itself`);
  }
});

test("its foes: three borrowed first-area locals in a mix no other area has, and the first areas' makings", () => {
  const key = (list) => [...list].sort().join(",");
  const mixes = new Set([key(F.AREA_FOES.shore.locals), key(F.AREA_FOES.willow.locals)]);
  for (const id of NEW) {
    const pool = F.AREA_FOES[id];
    assert.equal(F.AREA_TIER[id], 1, id);
    assert.equal(pool.locals.length, 3, id);
    assert.equal(new Set(pool.locals).size, 3);
    for (const k of pool.locals) { assert.equal(F.FOES[k].family, "local", `${id}: ${k}`); assert.ok(["shore", "willow"].includes(F.FOES[k].area), `${id}: ${k} is a first-area foe`); }
    assert.deepEqual(AR.LOCALS[id], pool.locals, `${id}: the areas table names the same three`);
    assert.ok(!mixes.has(key(pool.locals)), `${id}: a mix of its own`);
    mixes.add(key(pool.locals));
    assert.deepEqual(pool.makings, F.AREA_FOES.shore.makings);
  }
  assert.deepEqual(Object.keys(F.BORROWED).sort(), [...NEW].sort(), "borrowed foes for the new starting areas only");
});

test("its guardian is borrowed from a first area, and the roads on are the second tier's, as from any first area", () => {
  for (const id of NEW) {
    assert.ok(["shore", "willow"].includes(AB.guardianKey(id)), `${id}: ${AB.guardianKey(id)}`);
    for (let s = 1; s <= 30; s++) {
      const run = A.newRun({ seed: s, first: id });
      run.cleared = 1; run.stage = "doors";
      const d = AR.doorsFor(run, rng(s), ON).doors;
      assert.ok(d.length >= 1);
      for (const x of d) assert.equal(AR.AREAS[x.area].tier, 2, `${id}: on to ${x.area}`);
    }
  }
  // and it is never a road on itself, even where the doors fall back on any area left: it has no door word
  for (let s = 1; s <= 60; s++) {
    const run = { ...A.newRun({ seed: s, first: "shore" }), cleared: 2, stage: "doors", area: "ember", seen: ["shore", "ember", "storm"] };
    const only = { feature: (f) => f === "adventure" || f === "adv_starts" }; // (nothing past the first areas is open: the doors fall back)
    for (const x of AR.doorsFor(run, rng(s), only).doors) assert.notEqual(AR.AREAS[x.area].flag, "adv_starts");
  }
});

test("a plain name of its own, and a line as you walk in", () => {
  const names = Object.values(AR.AREAS).map((a) => a.name);
  assert.equal(new Set(names).size, names.length);
  for (const id of NEW) {
    const name = AR.AREAS[id].name;
    assert.ok(name.length <= 16 && /^\p{Lu}\p{Ll}+( \p{Ll}+)?$/u.test(name), `${id}: "${name}"`); // (a name from the app's languages may carry an accent: Cíbola)
    assert.ok(L.areaLine(id).length > 10, `${id}: its line`);
  }
});

test("the engine plays each one from its start, by the rules it plays every area", () => {
  const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
  for (const id of NEW) {
    const rand = rng(31), a = AB.newArea({ area: id, team: fighters(null, wildTeam(rand, 3)), cards: 400, ask, rand, seed: 31, auto: true, v2: true, cardMode: true, roles: true });
    assert.equal(a.area, id);
    assert.equal(a.map.area, id);
    const pool = new Set([...F.AREA_FOES[id].locals, ...F.AREA_FOES[id].makings]);
    for (let i = 0; i < 1800; i++) AB.step(a, 1 / 30);
    assert.ok(a.foes.length > 0, `${id}: foes about`);
    for (const f of a.foes) assert.ok(pool.has(f.kind) || F.FOES[f.kind].part, `${id}: ${f.kind}`);
    assert.ok(a.things.some((t) => t.kind === "waystone"), `${id}: a Waystone`);
    assert.ok(a.things.filter((t) => t.kind === "satchel").length >= 2, `${id}: satchels`);
  }
});
