// Run with: node --test tests/js/cardmarks.test.mjs
// What a move card says before it is pressed (prototype card_marks: game/cardmarks.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { DARK, cardsFor, darkOf, linesOf } from "../../web/js/game/cardrules.js";
const src = readFileSync(new URL("../../web/js/game/livebattle-ui.js", import.meta.url), "utf8");
const attack = { kind: "attack" }, guard = { kind: "guard" };

test("how many flashcards a press asks", () => {
  assert.equal(cardsFor(attack, { own: true, free: true }), 0, "Adventure's attacks are free");
  assert.equal(cardsFor(guard, { own: true, free: true }), 1);
  assert.equal(cardsFor(attack, { own: true }), 1, "a battle on cards asks one for every move");
  assert.equal(cardsFor({ ...attack, finish: true }, { own: true, free: true, fin: { got: 1, need: 4 } }), 1, "no move is ever more than one card");
  assert.equal(cardsFor(attack, { own: false }), 0, "a battle between people promises none");
});

test("where a foe is worn down", () => {
  assert.deepEqual(linesOf(null), []);
  assert.deepEqual(linesOf({ fin: { line: 0.3 } }), [0.3]);
  assert.ok(linesOf({ boss: true, fin: { line: 0.3 } }).length > 1);
});

test("a card too far away is drawn in the palette's dark colours only", () => {
  for (const c of [[255, 255, 255], [212, 172, 106], [145, 219, 105], [46, 34, 47], [249, 194, 43]]) assert.ok(DARK.includes(darkOf(c)));
  assert.notDeepEqual(darkOf([212, 172, 106]), darkOf([46, 34, 47]), "the paper stays lighter than its outline");
});

test("pressed too far away, nothing goes off: the press ends before the battle hears of it, held or not", () => {
  const use = src.slice(src.indexOf("  function use(slot, heavy = false, again = false) {"));
  assert.ok(use.indexOf("tooFar(s)") > 0 && use.indexOf("tooFar(s)") < use.indexOf("E.input(b,"));
  const press = src.slice(src.indexOf("  function press(slot, via) {"), src.indexOf("  function stopHold() {"));
  assert.ok(press.indexOf("tooFar(s)") > 0 && press.indexOf("tooFar(s)") < press.indexOf("E.input(b,"));
  assert.match(src, /const tooFar = \(s\) => !!\(marks && s\.ready && s\.inRange === false && !marks\.nobody\(\)\);/, "only with the switch on, and never with no foe about");
});
