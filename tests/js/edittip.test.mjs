// Run with: node --test tests/js/edittip.test.mjs
// The reviewer's one tip, "Edit a card" (review/edittip.js, components/tour.js): only over a back, and not among a new
// player's first ten cards. (The owner, 2026-12-29: it lay over the front of the next card, where nothing can be edited.)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TIP_AFTER, answersIn, tipNow } from "../../web/js/review/edittip.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const logOf = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`w${i}`, [[i, 3, 1, 900]]]));

test("over a back it may show; over a front, or a card on its way, it may not", () => {
  const log = logOf(30);
  assert.equal(tipNow({ flipped: true, busy: false, log }), true);
  assert.equal(tipNow({ flipped: false, busy: false, log }), false, "the next card's front");
  assert.equal(tipNow({ flipped: true, busy: true, log }), false, "answered: the back is leaving");
});

test("a new player's first ten cards are left in peace", () => {
  for (const n of [0, 1, 9]) assert.equal(tipNow({ flipped: true, busy: false, log: logOf(n) }), false, `${n} answers`);
  assert.equal(tipNow({ flipped: true, busy: false, log: logOf(10) }), true);
  assert.equal(answersIn({ a: Array(4).fill([0, 1, 1, 1]), b: Array(3).fill([0, 3, 1, 1]) }), 7, "answers, not words");
  assert.equal(answersIn(logOf(5000)), TIP_AFTER);
  assert.equal(answersIn(null), 0);
});

test("the guide asks again when its wait is over, and only then is it marked as seen", () => {
  const src = read("web/js/components/tour.js");
  const first = src.slice(src.indexOf("export function firstVisitTour"), src.indexOf("/** For \"drag\""));
  const wait = first.slice(first.indexOf("setTimeout"));
  assert.match(wait, /!when\(\)\) return;/);
  assert.ok(wait.indexOf("!when()") < wait.indexOf("markSeen(page)"));
  assert.match(read("web/js/pages/review.js"), /when: \(\) => !closed && tipNow\(\{ flipped, busy, log \}\)/);
});

test("a guide of one step is a tip: no count, no Skip, one button", () => {
  const src = read("web/js/components/tour.js");
  assert.match(src, /tour-count"\)\.hidden = one;/);
  assert.match(src, /tour-skip"\)\.hidden = one;/);
  assert.match(src, /one \? "Got it"/);
  assert.doesNotMatch(read("web/js/pages/review.js"), /Put a card right/);
});
