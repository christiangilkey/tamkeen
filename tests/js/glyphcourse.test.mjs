// Run with: node --test tests/js/
// The Frequency words of the Basics courses (Content → Words) count toward the Glyph colouring and the Wellspring Glyph:
//   - added as cards (the owner, 2026-11-30: "the words I've added from the frequency list haven't counted towards the
//     words for the glyph skin on my creature"), and
//   - ticked Known (the owner, 2026-12-01, his pick "A": the Glyph said 10 of 3,000 while his decks 1-10 said Done;
//     "they should count as known").
// Each word once (rules.countCourseCards, kept per course in stats): a word ticked and added, a tick undone and made
// again, a card deleted and added again never counts twice, and what v0.85-0.86 counted by cards never counts again.
import { test } from "node:test";
import assert from "node:assert/strict";
import { featCount, newGenome } from "../../web/js/game/genome.js";
import { BASICS_DAY_CAP, countCourseCards, courseStem, earn, newState, normalize } from "../../web/js/game/rules.js";
import { glyphCount } from "../../web/js/game/glyph.js";
import { cardOf } from "../../web/js/coursedata.js";
import { combine } from "../../web/js/game/merge.js";

const now = new Date("2026-11-30T10:00:00");
const course = { title: "Arabic words" };
const words = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => ({ n: from + i, word: `w${from + i}`, meaning: "m" }));
const nums = (from, to) => words(from, to).map((w) => w.n);
/** The cards the Frequency list makes for `list` (coursedata.cardOf, as the vocab gives them back). */
const cardsOf = (list, title = course.title) => list.map((w, i) => ({ id: `${title}-${w.n}-${i}`, language: "ar", ...cardOf(w, { title }) }));
/** A state whose main creature has hatched. */
function hatched() {
  const s = newState(7);
  s.creature.growth = 0.35;
  return s;
}
const glyph = (s) => featCount(s.creature, "words");

test("words added from a Frequency list count toward the Glyph colouring once they are in the cards, past the day's XP cap too", () => {
  const s = hatched();
  // The Add pays its XP (capped a day) and nothing toward the colouring: the cards count, once they are in view.
  const r = earn(s, { type: "basics", keys: nums(1, 60).map((n) => `ar:${n}`) }, { now });
  assert.equal(r.words, BASICS_DAY_CAP);
  assert.equal(glyph(s), 0);
  assert.equal(earn(s, { type: "basics", keys: ["ar:61"] }, { now }), null, `past the day's ${BASICS_DAY_CAP}-word cap: no XP`);
  assert.deepEqual(countCourseCards(s, cardsOf(words(1, 61))), { added: 61, colouring: null });
  assert.equal(glyph(s), 61);
  assert.equal(s.stats.courseCards, 61);
  assert.equal(countCourseCards(s, cardsOf(words(1, 61))), null, "counted once");
});

test("the 200th word earns the Glyph colouring, and says so", () => {
  const s = hatched();
  countCourseCards(s, cardsOf(words(1, 150)));
  assert.equal(countCourseCards(s, cardsOf(words(1, 199))).colouring, null);
  assert.equal(glyph(s), 199);
  const r = countCourseCards(s, cardsOf(words(1, 199)), { "Arabic words": [200] });
  assert.equal(glyph(s), 200);
  assert.equal(r.colouring, "glyph");
});

test("words ticked Known count, each once: ticked and added, untick and tick again, a course's ticks out of view", () => {
  const s = hatched();
  const vocab = cardsOf(words(1, 10));
  // The owner's game (2026-12-01): decks 1-10 Done, 10 words as cards, the other 490 ticked Known.
  assert.deepEqual(countCourseCards(s, vocab, { "Arabic words": nums(11, 500) }), { added: 500, colouring: "glyph" });
  assert.equal(glyph(s), 500);
  // ticked and added as a card too: still one word
  assert.equal(countCourseCards(s, [...vocab, ...cardsOf(words(11, 20))], { "Arabic words": nums(11, 500) }), null);
  // a tick taken off and made again: nothing more
  assert.equal(countCourseCards(s, vocab, { "Arabic words": nums(12, 500) }), null);
  assert.equal(countCourseCards(s, vocab, { "Arabic words": nums(11, 500) }), null);
  // the habitat sees the cards alone (no ticks to hand): they never reach past what the course has counted
  assert.equal(countCourseCards(s, vocab), null);
  // another course's ticks count on their own; its title under " basics" (before 2026-11-29) is the same course
  assert.equal(countCourseCards(s, vocab, { "Levantine words": [1, 2, 3] }).added, 3);
  assert.equal(countCourseCards(s, cardsOf(words(1, 3), "Levantine basics")), null, "the same three words, as cards");
  assert.equal(glyph(s), 503);
  assert.equal(s.stats.courseCards, 503);
  assert.equal(courseStem("Levantine basics"), "Levantine");
  assert.equal(courseStem("Arabic words"), "Arabic");
});

test("what v0.85-0.86 counted by cards never counts again; the rest of the cards and the ticks do", () => {
  const s = hatched();
  s.stats.courseCards = 120; // (counted by cards before: 120 Arabic Frequency cards)
  const vocab = [
    ...cardsOf(words(1, 130)), // (10 added since, on a copy that didn't count them)
    { id: "a", text: "كتاب", source: "BBC Arabic", language: "ar" },
    { id: "b", text: "بيت", source: "DLI Arabic · Chapter 1 (Unit 1) · word 209", language: "ar" },
    { id: "c", text: "w999", source: "Arabic words · word 999", language: "ar", deleted: true },
  ];
  assert.equal(countCourseCards(s, vocab).added, 10);
  assert.equal(s.stats["course:Arabic"], 130);
  assert.equal(countCourseCards(s, vocab, { "Arabic words": nums(100, 140) }).added, 10, "ticks past the cards: 131-140");
  assert.equal(glyph(s), 20);
  // a game with nothing yet counts it all, once
  const t = hatched();
  assert.equal(countCourseCards(t, [], {}), null);
  assert.equal(countCourseCards(t, cardsOf(words(1, 5))).added, 5);
});

test("the count of course words that have counted survives a save and a merge of two copies", () => {
  const a = hatched();
  countCourseCards(a, cardsOf(words(1, 40)), { "Arabic words": nums(41, 60) });
  const saved = normalize(JSON.parse(JSON.stringify(a)));
  assert.equal(saved.stats.courseCards, 60);
  assert.equal(saved.stats["course:Arabic"], 60);
  assert.equal(normalize(JSON.parse(JSON.stringify(newState(3)))).stats.courseCards, 0, "a new game starts at 0");
  // Both copies counted the same 60 apart: the combined game has counted them once.
  const b = JSON.parse(JSON.stringify(a));
  a.xp = 10; b.xp = 5; a.clock = { d1: 2 }; b.clock = { d2: 2 };
  const both = combine(a, b);
  assert.equal(both.stats["course:Arabic"], 60);
  assert.equal(countCourseCards(both, cardsOf(words(1, 40)), { "Arabic words": nums(41, 60) }), null);
});

test("an egg or a creature counts it, whichever is out; no game, no count", () => {
  const s = newState(7); // (an egg is out)
  assert.equal(countCourseCards(s, cardsOf(words(1, 3)), { "Arabic words": [4] }).added, 4);
  assert.equal(featCount(s.creature, "words"), 4);
  assert.equal(countCourseCards(null, cardsOf(words(1, 3))), null);
  assert.equal(featCount(newGenome(5, "tide"), "words"), 0);
});

test("the Wellspring Glyph counts a word ticked Known as known, and says where its number comes from", () => {
  const c = { lang: "es", title: "Spanish words", words: words(1, 12).map((w) => ({ ...w, word: `palabra${w.n}` })) };
  const card = (n, uid) => ({ uid, text: `palabra${n}` });
  const cards = [card(1, "u1"), card(2, "u2"), card(3, "u3"), card(5, "u5")];
  const isKnown = (v) => v.uid === "u1" || v.uid === "u2"; // (remembered in the flashcards)
  const ticked = new Set([2, 4, 6, 7]); // (2 is both)
  const g = glyphCount(c, cards, isKnown, ticked);
  assert.equal(g.known, 5, "1 and 2 by their cards, 4, 6 and 7 ticked");
  assert.equal(g.learned, 2);
  assert.equal(g.marked, 3);
  assert.equal(g.waiting, 2, "3 and 5: in the cards, not remembered yet");
  assert.equal(g.inCards, 4);
  assert.deepEqual(g.marks.known.slice(0, 8), [true, true, false, true, false, true, true, false]);
  // without ticks, as before: the cards alone
  assert.equal(glyphCount(c, cards, isKnown).known, 2);
});
