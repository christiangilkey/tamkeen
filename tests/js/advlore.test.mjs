// Adventure's story and door words (web/js/game/advlore.js, advwords.js; game/WORLD-BIBLE.md 12).
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  AREA_IDS, GUARDIAN_IDS, FLAGS, flagsOf, setFlag, AREA_LINES, areaLine, START_LINES, startLine, WAYSTONE_LINES,
  wayLine, DOOR_LINES, endLine, COLLECTOR, collectorLine, flagsFor, pick,
} from "../../web/js/game/advlore.js";
import { DOOR_WORDS, DOOR_LANGS, doorWord, GATE_SIGN, gateSign } from "../../web/js/game/advwords.js";
import { SCRIPT_LANGS, fits } from "../../web/js/game/muffle-script.js";

test("door words: every road has one word in every study language", () => {
  assert.deepEqual([...DOOR_LANGS].sort(), [...SCRIPT_LANGS].sort());
  for (const area of [...AREA_IDS, "market", "steps"]) {
    const row = DOOR_WORDS[area];
    assert.ok(row, `no door word for ${area}`);
    assert.equal(row.length, DOOR_LANGS.length, area);
    for (const w of row) assert.ok(typeof w === "string" && w.trim() && w.length <= 12, `${area}: "${w}"`);
  }
  // No two roads share a word in any language (choosing a road is a piece of reading).
  DOOR_LANGS.forEach((_, i) => {
    const words = Object.values(DOOR_WORDS).map((r) => r[i]);
    assert.equal(new Set(words).size, words.length, `two roads share a word in ${DOOR_LANGS[i]}`);
  });
});

test("doorWord: the study language's word, the app language's meaning", () => {
  assert.deepEqual(doorWord("ember", "ar", "en"), { word: "نار", meaning: "fire" });
  assert.deepEqual(doorWord("shore", "es", "de"), { word: "mar", meaning: "Meer" });
  assert.equal(doorWord("ember", "ko", "xx").meaning, "fire");
  assert.equal(doorWord("nowhere", "ar"), null);
});

test("advlore's areas are the engine's areas, id for id (advareas.js AREAS)", async () => {
  const { AREAS } = await import("../../web/js/game/advareas.js");
  // (a starting area of prototype adv_starts is never a road on, so it has no door word, and the story doesn't follow it yet)
  const made = (a) => AREAS[a].flag === "adv_starts";
  const ids = Object.keys(AREAS).filter((a) => a !== "market" && a !== "steps" && !made(a));
  assert.deepEqual([...AREA_IDS].sort(), [...ids].sort());
  for (const a of Object.keys(AREAS)) if (!made(a)) assert.ok(DOOR_WORDS[a], `no door word for ${a}`);
});

test("advlore's guardians are the foes team's guardians, id for id (advfoes.js GUARDIANS)", async () => {
  const { GUARDIANS } = await import("../../web/js/game/advfoes.js");
  const bosses = Object.values(GUARDIANS).map((g) => g.boss).filter((b) => b !== "word_collector"); // (his flags: collector-N)
  assert.deepEqual([...GUARDIAN_IDS].sort(), [...new Set(bosses)].sort()); // (the Si'lat has two rows: today's, and prototype adv_boss_ideas)
  for (const b of bosses) assert.deepEqual(flagsFor("guardian", b), [`guardian-${b}`], b);
  assert.ok(fits("adv guardian-tide_leviathan", { adv: new Set(["guardian-tide_leviathan"]) }), "ids with _ work in when-words");
});

test("area, start, Waystone, door and end lines are all there", () => {
  for (const a of AREA_IDS) assert.ok(areaLine(a).length > 0, a);
  assert.equal(areaLine("nowhere"), "");
  for (const l of [...Object.values(AREA_LINES), ...START_LINES, ...WAYSTONE_LINES, ...Object.values(DOOR_LINES)])
    assert.ok(typeof l === "string" && l.length > 0 && l.length <= 140, l);
  assert.ok(START_LINES.includes(startLine(7)));
  assert.ok(WAYSTONE_LINES.includes(wayLine(-3)));
  assert.equal(endLine({ won: true }).head.length > 0, true);
  const lost = endLine({ won: false, seed: 5 });
  assert.ok(lost.head && lost.after);
  assert.equal(pick(["a", "b", "c"], -1), "c");
  assert.equal(pick(["a", "b", "c"], "x"), "a");
});

test("the Word Collector's lines follow the player's words and wins", () => {
  assert.equal(collectorLine("appear", { known: 0, wins: 0 }), COLLECTOR.first);
  assert.equal(collectorLine("appear", { known: 1600, wins: 1 }), "So many. And still you say them every day. Why?");
  assert.equal(collectorLine("appear", { known: 3000, wins: 3 }), COLLECTOR.wins3);
  assert.equal(collectorLine("appear", { known: 3000, wins: 12 }), COLLECTOR.wins10);
  assert.equal(collectorLine("escape", { wins: 0 }), COLLECTOR.escape);
  assert.equal(collectorLine("escape", { wins: 4 }), COLLECTOR.escape3);
  assert.equal(collectorLine("escape", { wins: 10 }), COLLECTOR.escape10);
  assert.equal(collectorLine("oneThird", { wins: 3 }), COLLECTOR.oneThirdLate);
  assert.ok(COLLECTOR.jar.includes(collectorLine("jar", { n: 2 })));
  assert.equal(collectorLine("nonsense"), "");
});

test("flagsFor names only known flags, and setFlag keeps them once", () => {
  assert.deepEqual(flagsFor("enter", "ember"), ["seen-ember"]);
  assert.deepEqual(flagsFor("enter", "market"), ["market"]);
  assert.deepEqual(flagsFor("waystone", "storm"), ["clear-storm"]);
  assert.deepEqual(flagsFor("guardian", "ifrit"), ["guardian-ifrit"]);
  assert.deepEqual(flagsFor("collector", 3), ["collector-1", "collector-3"]);
  assert.deepEqual(flagsFor("collector", 0), []);
  assert.deepEqual(flagsFor("enter", "nowhere"), []);
  for (const a of AREA_IDS) for (const ev of ["enter", "waystone"]) for (const f of flagsFor(ev, a)) assert.ok(FLAGS.includes(f), f);
  for (const g of GUARDIAN_IDS) for (const f of flagsFor("guardian", g)) assert.ok(FLAGS.includes(f), f);
  const game = {};
  assert.equal(setFlag(game, "seen-ember"), true);
  assert.equal(setFlag(game, "seen-ember"), false);
  assert.equal(setFlag(game, "made-up"), false);
  assert.deepEqual([...flagsOf(game)], ["seen-ember"]);
  assert.equal(flagsOf({ advFlags: ["nonsense", 5, "market"] }).size, 1);
});

test("the gate sign: one line in every study language", () => {
  assert.equal(GATE_SIGN.length, DOOR_LANGS.length);
  for (const s of GATE_SIGN) assert.ok(typeof s === "string" && s.trim() && s.length <= 80, s);
  assert.equal(gateSign("en"), "Past here: the fog. Come home safe.");
  assert.equal(gateSign("xx"), GATE_SIGN[0]);
});
