// "Practise again" (prototype practice_again, 2026-12-08): a round over a set of cards that changes nothing in the
// schedule and earns nothing (review/practice.js), and that the reviewer, the Vocab page and the docked game are wired
// to keep it so (pages/review.js, pages/vocab.js, game/reviewplay.js, the pond and the farm).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PRACTICE_GAP, answeredOn, practiceAgain, practiceChoices, practiceDeck, roundSummary, shuffled, todaysCards } from "../../web/js/review/practice.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const card = (uid, folders = [], meaning = `meaning ${uid}`) => ({ uid, id: uid, text: `word${uid}`, meaning, folders });
/** A seeded stand-in for Math.random. */
const seeded = (n) => () => { n = (n * 16807) % 2147483647; return (n - 1) / 2147483646; };

test("a round holds each card that can be shown once, shuffled, and every one of them", () => {
  const words = [card("a"), card("b"), card("c"), card("a"), card("x", [], ""), { ...card("d"), deleted: true }];
  const deck = practiceDeck(words, seeded(7));
  assert.deepEqual(deck.map((v) => v.uid).sort(), ["a", "b", "c"], "no copies, none without a meaning, none deleted");
  const many = Array.from({ length: 30 }, (_, i) => card(`w${i}`));
  const a = practiceDeck(many, seeded(3)).map((v) => v.uid), b = practiceDeck(many, seeded(11)).map((v) => v.uid);
  assert.notDeepEqual(a, many.map((v) => v.uid), "shuffled");
  assert.notDeepEqual(a, b, "a new order each round");
  assert.deepEqual(shuffled([1, 2, 3], () => 0.5).sort(), [1, 2, 3]);
  assert.deepEqual(practiceDeck(null), []);
});

test("Not remembered brings the card back a few cards later in the same round, or last", () => {
  const rest = ["b", "c", "d", "e", "f"];
  assert.equal(practiceAgain(rest, "a").indexOf("a"), PRACTICE_GAP);
  assert.deepEqual(practiceAgain(["b"], "a"), ["b", "a"]);
  assert.deepEqual(practiceAgain([], "a"), ["a"], "the last card missed comes straight back");
  assert.ok(PRACTICE_GAP >= 2 && PRACTICE_GAP <= 5);
});

test("today's cards are those answered today, not those taken back or answered another day", () => {
  const log = { a: [[1, 3, 100, 2000]], b: [[1, 1, 100, 2000]], c: [[1, 0, 100, 2000]], d: [[1, 3, 99, 2000]] };
  assert.equal(answeredOn(log.a, 100), true);
  assert.equal(answeredOn(log.b, 100), true, "a miss counts as reviewed");
  assert.equal(answeredOn(log.c, 100), false, "taken back");
  assert.equal(answeredOn(log.d, 100), false, "yesterday");
  assert.equal(answeredOn(undefined, 100), false);
  assert.deepEqual(todaysCards([card("a"), card("b"), card("c"), card("d")], log, 100).map((v) => v.uid), ["a", "b"]);
});

test("Practise again offers the folder open first, then each folder reviewed today (all its cards), then all of today's", () => {
  const words = [card("a", ["ch1"]), card("b", ["ch1"]), card("c", ["ch2"]), card("d", ["ch3"]), card("e")];
  const folders = [{ uid: "ch1", name: "Chapter 1" }, { uid: "ch2", name: "Chapter 2" }, { uid: "ch3", name: "Chapter 3" }];
  const log = { a: [[1, 3, 100, 1]], c: [[1, 1, 100, 1]], e: [[1, 3, 100, 1]] };
  const got = practiceChoices({ words, log, folders, day: 100, first: { title: "Chapter 3", words: [words[3]] } });
  assert.deepEqual(got.map((c) => c.key), ["first", "ch1", "ch2", "none", "today"]);
  assert.deepEqual(got[1].words.map((v) => v.uid), ["a", "b"], "the whole chapter, not only the card reviewed today");
  assert.deepEqual(got.at(-1).words.map((v) => v.uid), ["a", "c", "e"]);
  assert.equal(got[1].own, true, "a folder's name is the learner's own");
  assert.equal(got.at(-1).own, false);
  // the same cards twice are offered once
  const one = practiceChoices({ words: [card("a", ["ch1"])], log: { a: [[1, 3, 100, 1]] }, folders, day: 100 });
  assert.deepEqual(one.map((c) => c.key), ["ch1"]);
  // nothing answered today and no folder open: nothing to offer
  assert.deepEqual(practiceChoices({ words, log: {}, folders, day: 100 }), []);
  // a folder open with nothing answered today is still offered
  assert.deepEqual(practiceChoices({ words, log: {}, folders, day: 100, first: { title: "Chapter 1", words: words.slice(0, 2) } }).map((c) => c.key), ["first"]);
});

test("a round's summary counts cards, not answers", () => {
  assert.deepEqual(roundSummary({ answered: 7, tried: 5, firstTry: 4 }), { answered: 7, cards: 5, firstTry: 4, share: 0.8 });
  assert.equal(roundSummary({}).share, null);
});

test("it is released (the owner, 2026-12-08: \"Release it for practice again\"), still behind its feature check", () => {
  assert.equal(PROTOTYPES.practice_again.released, true);
  for (const f of ["web/js/pages/review.js", "web/js/pages/vocab.js", "web/js/game/reviewplay.js"]) {
    assert.match(read(f), /feature\("practice_again"\)/, `${f} asks for the prototype`);
  }
});

/** The body of `function name(` in `src` (up to the next line that closes at the same indent). */
function body(src, name, indent = "  ") {
  const start = src.indexOf(`${indent}async function ${name}(`) >= 0 ? src.indexOf(`${indent}async function ${name}(`) : src.indexOf(`${indent}function ${name}(`);
  assert.ok(start >= 0, `${name} is there`);
  const end = src.indexOf(`\n${indent}}\n`, start);
  return src.slice(start, end);
}

test("a practice answer sends nothing, moves no memory state and pays nothing (pages/review.js)", () => {
  const src = read("web/js/pages/review.js");
  const answer = body(src, "practiseAnswer");
  for (const banned of ["send(", "recordAnswer", "noteAnswer", "reward(", "rollCard", "saveRecord", "speedAnswered", "cards.set", "log["]) {
    assert.ok(!answer.includes(banned), `a practice answer must not call ${banned}`);
  }
  assert.match(answer, /practiceAgain\(todo\.slice\(1\), word\)/, "a miss comes back within the round");
  assert.match(answer, /again: true/, "a game beside it hears that it is practice");
  // grade hands every answer of a round to it before anything is recorded
  const grade = body(src, "grade");
  assert.ok(grade.indexOf("practiseAnswer") >= 0 && grade.indexOf("practiseAnswer") < grade.indexOf("recordAnswer"));
  // Undo of a practice answer sends nothing either
  const undo = body(src, "takeBack");
  assert.ok(undo.indexOf("last.practice") < undo.indexOf("send("), "a practice answer is undone before any send");
  // no study-time pay, no luck chip, no speed streak, no boss cards, no spot check regrade in a round
  assert.match(src, /trackStudy\("read", \(\) => panel\.hidden && !practising/);
  assert.match(body(src, "paintLuck"), /if \(practising\) \{ chip\.hidden = true; return; \}/);
  assert.match(src, /const streaking = \(\) => !practising &&[^\n]*\n  const counting = \(\) => streaking\(\) && !check;/);
  assert.match(src, /const bossWord = \(v\) => !practising &&/);
  assert.match(body(src, "regrade"), /closed \|\| \(practising && !practising\.going\)/);
  // its summary has no cheer, burst or XP
  const end = body(src, "finishPractice");
  for (const banned of ["SOUND.cheer", "burst(", "XP", "finds"]) assert.ok(!end.includes(banned), `the practice summary has no ${banned}`);
});

test("the game keeps to its chosen folders when nothing is due, and practice moments give nothing", () => {
  const dock = read("web/js/game/reviewplay.js");
  assert.match(dock, /const practiseChosen = Boolean\(chosen && !waiting && !KEEP\)/);
  assert.match(dock, /practice: practiseChosen \? chosen : null/);
  assert.match(dock, /if \(!only && chosen\) only = chosen\.words\.map/, "Review asks the chosen words");
  const answered = body(dock, "answered");
  const early = answered.slice(0, answered.indexOf("if (!a.redo) {\n      const luck"));
  assert.match(early, /if \(a\.again\) \{[\s\S]*return;/, "a practice answer returns before act, luck and spot checks");
  const pond = body(read("web/js/game/fishing-ui.js"), "againCast");
  for (const banned of ["land(", "saveGame", "rollTier", "shareCatch", "reviewCatch"]) assert.ok(!pond.includes(banned), `the pond's practice cast must not ${banned}`);
  const farm = body(read("web/js/game/farmpage.js"), "againLook");
  for (const banned of ["harvest(", "water(", "plantFor", "makeRoom", "saveGame", "keepPlan"]) assert.ok(!farm.includes(banned), `the farm's practice look must not ${banned}`);
});

test("a practice round hides the spot checks' luck meter beside the game (it gives no luck)", () => {
  const src = read("web/js/game/reviewplay.js");
  assert.match(src, /let practising = practiseChosen;/);
  const paint = body(src, "paintCalls");
  assert.match(paint, /b\.hidden = practising;/);
  assert.match(paint, /if \(practising\) return;/);
  const ans = body(src, "answered");
  assert.match(ans, /if \(a\.again\) \{[^]*?if \(!practising\) \{ practising = true; paintCalls\(\); \}/);
});
