// Where an Adventure run starts (prototype "adv_starts"; the owner, 2026-12-23: "We should also have some variety in
// starting stages too, not the same on every time, we should create more"). The rule is advstarts.js, which has no
// screen code; the screen's use of it (adventure-ui.js) is read as source, as the other Adventure screen tests do.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as ST from "../../web/js/game/advstarts.js";
import * as AR from "../../web/js/game/advareas.js";
import * as A from "../../web/js/game/adventure.js";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { rng } from "../../web/js/game/genome.js";

const read = (p) => readFileSync(new URL(`../../web/js/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const UI = read("game/adventure-ui.js");
const ON = { feature: () => true }, OFF = { feature: (id) => id !== "adv_starts" };
const seq = (rand, open, n, fresh = false) => { const out = []; let last = null; for (let i = 0; i < n; i++) { last = ST.pickStart(rand, open, { last, fresh }); out.push(last); } return out; };

test("the switch is hidden, and names the owner's words", () => {
  const row = PROTOTYPES.adv_starts;
  assert.ok(row && row.released === false);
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
