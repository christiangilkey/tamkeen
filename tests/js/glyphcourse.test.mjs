// Run with: node --test tests/js/
// Words added from Content → Words (the Frequency lists of a Basics course) count toward the Glyph colouring as saved
// words do (the owner, 2026-11-30: "the words I've added from the frequency list haven't counted towards the words for
// the glyph skin on my creature"): each one as it is added (rules.earn "basics"), and the ones added before the fix
// once, when the vocab is to hand (rules.countCourseCards). Known ticks are no cards and earn nothing (courseknown.js:
// rewards come from studying, never from fast taps), so a word ticked Known and added too counts once, as its card.
import { test } from "node:test";
import assert from "node:assert/strict";
import { featCount, newGenome } from "../../web/js/game/genome.js";
import { BASICS_DAY_CAP, countCourseCards, earn, newState, normalize } from "../../web/js/game/rules.js";
import { cardOf } from "../../web/js/coursedata.js";
import { rowKey } from "../../web/js/courseknowndata.js";
import { combine } from "../../web/js/game/merge.js";

const now = new Date("2026-11-30T10:00:00");
const course = { title: "Arabic words" };
const words = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => ({ n: from + i, word: `w${from + i}`, meaning: "m" }));
/** The cards the Frequency list makes for `list` (coursedata.cardOf, as the vocab gives them back). */
const cardsOf = (list, title = course.title, extra = {}) => list.map((w, i) => ({ id: `${title}-${w.n}-${i}`, language: "ar", ...cardOf(w, { title }), ...extra }));
/** A state whose main creature has hatched. */
function hatched() {
  const s = newState(7);
  s.creature.growth = 0.35;
  return s;
}
const glyph = (s) => featCount(s.creature, "words");

test("each word added from a Frequency list counts toward the Glyph colouring, past the day's XP cap too", () => {
  const s = hatched();
  earn(s, { type: "basics", keys: words(1, 50).map((w) => `ar:${w.n}`) }, { now });
  assert.equal(glyph(s), 50);
  // (over the cap: no XP, but the words still count, as saving words past the day's fade does)
  const r = earn(s, { type: "basics", keys: words(51, 60).map((w) => `ar:${w.n}`) }, { now });
  assert.equal(r, null, `the day's ${BASICS_DAY_CAP}-word cap still pays nothing`);
  assert.equal(glyph(s), 60);
  assert.equal(s.stats.courseCards, 60);
  // (one Add sends a word once; the same key twice in one event is one word)
  earn(s, { type: "basics", keys: ["ar:61", "ar:61"] }, { now });
  assert.equal(glyph(s), 61);
});

test("the 200th word added earns the Glyph colouring, and says so", () => {
  const s = hatched();
  for (let day = 0; day < 3; day++) earn(s, { type: "basics", keys: words(day * 66 + 1, day * 66 + 66).map((w) => `ar:${w.n}`) }, { now });
  assert.equal(glyph(s), 198);
  const r = earn(s, { type: "basics", keys: ["ar:500", "ar:501"] }, { now: new Date("2026-12-01T10:00:00") });
  assert.equal(glyph(s), 200);
  assert.equal(r.colouring, "glyph");
});

test("words added before the fix count once, when the vocab is in view; never twice", () => {
  const s = hatched();
  // The owner's game: 120 words added from the Arabic list and 30 from the Levantine one (under its old title too),
  // plus words saved elsewhere, a DLI deck's words and a deleted card, none of which is a Frequency card.
  const vocab = [
    ...cardsOf(words(1, 120)),
    ...cardsOf(words(1, 20), "Levantine words"), ...cardsOf(words(21, 30), "Levantine basics"),
    ...cardsOf(words(1, 5), "Levantine basics"), // (the same five words, added again after the course was renamed)
    { id: "a", text: "كتاب", source: "BBC Arabic", language: "ar" },
    { id: "b", text: "بيت", source: "DLI Arabic · Chapter 1 (Unit 1) · word 209", language: "ar" },
    { id: "c", text: "w999", source: "Arabic words · word 999", language: "ar", deleted: true },
  ];
  const r = countCourseCards(s, vocab);
  assert.deepEqual(r, { added: 150, colouring: null });
  assert.equal(glyph(s), 150);
  assert.equal(countCourseCards(s, vocab), null, "counted once");
  assert.equal(glyph(s), 150);
  // Added since: counted as they are added, so the next look at the vocab adds nothing more.
  earn(s, { type: "basics", keys: words(121, 170).map((w) => `ar:${w.n}`) }, { now });
  assert.equal(glyph(s), 200);
  assert.equal(countCourseCards(s, [...vocab, ...cardsOf(words(121, 170))]), null);
  assert.equal(glyph(s), 200);
});

test("an Add made before the vocab is looked at still leaves the older words to the recount", () => {
  const s = hatched();
  const old = cardsOf(words(1, 80));
  earn(s, { type: "basics", keys: words(81, 85).map((w) => `ar:${w.n}`) }, { now }); // (5 added on the new version first)
  assert.equal(glyph(s), 5);
  countCourseCards(s, [...old, ...cardsOf(words(81, 85))]);
  assert.equal(glyph(s), 85, "the 80 older words, once");
});

test("a word ticked Known is no card: the tick earns nothing; ticked and added, it counts once", () => {
  const s = hatched();
  // A Known tick is a key in the reader's seen list (courseknowndata.rowKey), never a card in the vocab: the game never
  // sees one, so it can't count it, alone or beside the word's own card.
  const ticked = rowKey("ar", 7);
  assert.equal(ticked, "course|ar|7");
  assert.equal(countCourseCards(s, [{ id: ticked, text: ticked, source: ticked, language: "ar" }]), null);
  assert.equal(glyph(s), 0);
  const card = cardsOf(words(7, 7));
  earn(s, { type: "basics", keys: ["ar:7"] }, { now });
  assert.equal(countCourseCards(s, card), null);
  assert.equal(glyph(s), 1);
});

test("the count of course words that have counted survives a save and a merge of two copies", () => {
  const a = hatched();
  countCourseCards(a, cardsOf(words(1, 40)));
  const saved = normalize(JSON.parse(JSON.stringify(a)));
  assert.equal(saved.stats.courseCards, 40);
  assert.equal(normalize(JSON.parse(JSON.stringify(newState(3)))).stats.courseCards, 0, "a new game starts at 0");
  // Both copies counted the same 40 apart: the combined game has counted them once.
  const b = JSON.parse(JSON.stringify(a));
  a.xp = 10; b.xp = 5; a.clock = { d1: 2 }; b.clock = { d2: 2 };
  const both = combine(a, b);
  assert.equal(both.stats.courseCards, 40);
  assert.equal(countCourseCards(both, cardsOf(words(1, 40))), null);
});

test("an egg or a creature counts it, whichever is out; no game, no count", () => {
  const s = newState(7); // (an egg is out)
  assert.equal(countCourseCards(s, cardsOf(words(1, 3))).added, 3);
  assert.equal(featCount(s.creature, "words"), 3);
  assert.equal(countCourseCards(null, cardsOf(words(1, 3))), null);
  const other = newGenome(5, "tide");
  assert.equal(featCount(other, "words"), 0);
});
