// The first visit: nothing covers the games. The three labels that point at the tabs keep off the page
// (components/firstlines.js), and a language's dictionaries are offered after the first round, not over a first card or a
// first battle (lexicon/offertime.js). Both ask components/ordinary.js whether the learner is in the middle of something.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { BUSY, busyScreen, ordinaryScreen } from "../../web/js/components/ordinary.js";
import { answeredIn, offerHold } from "../../web/js/lexicon/offertime.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const lines = read("web/js/components/firstlines.js");
const seen = read("web/js/lexicon/seen.js");
const css = read("web/css/app.css");

/** A page with these things on it: {selector: {hidden, paused}}. */
const page = (on = {}, { focus = null, player = false } = {}) => {
  const body = { classList: { contains: (c) => player && c === "in-player" } };
  return {
    hidden: false, body, activeElement: focus ? { matches: () => true } : body,
    querySelectorAll: (list) => list.split(", ").filter((s) => on[s])
      .map((s) => ({ getClientRects: () => (on[s].hidden ? [] : [1]), paused: on[s].paused, ended: false })),
  };
};
const at = (hash, on, how) => ordinaryScreen({ doc: page(on, how), hash, reading: !!(how && how.reading) });

// ----- an ordinary screen -----
test("a review, a battle, the pond, the farm, a game's sheet or a popup is not an ordinary screen", () => {
  for (const s of [".rv", ".live-wrap", ".battle-wrap", ".game-sheet-wrap", ".lore-cover", ".st-join", ".modal-back", ".tour", '[role="dialog"]']) {
    assert.ok(BUSY.split(", ").includes(s), s);
    assert.equal(at("#/", { [s]: {} }), false, s);
    assert.equal(busyScreen(page({ [s]: {} })), true, s);
  }
  assert.equal(at("#/", {}), true);
  assert.equal(at("#/vocab", { ".rv": { hidden: true } }), true, "there, but not shown");
});

test("the classes it goes by are the ones the games and reviews are drawn with", () => {
  assert.match(read("web/js/pages/review.js"), /class="rv[ "$]/);
  for (const c of ["live-wrap", "game-sheet-wrap", "lore-cover", "cue-box", "st-reveal", "st-join"]) {
    assert.match(css, new RegExp(`\\.${c}\\b`), c);
    assert.ok(BUSY.includes(`.${c}`), c);
  }
});

test("nor is a page being read, watched, typed in or listened to; the first questions never are", () => {
  for (const hash of ["#/episode/3", "#/books/2", "#/reels/play", "#/chat/1", "#/welcome", "#/setup"]) assert.equal(at(hash, {}), false, hash);
  for (const hash of ["", "#/", "#/library", "#/vocab", "#/settings"]) assert.equal(at(hash, {}), true, hash);
  assert.equal(at("#/episode/3", {}, { reading: true }), true, "they tapped a word there");
  assert.equal(at("#/welcome", {}, { reading: true }), false);
  assert.equal(at("#/episode/3", { '[role="dialog"]': {} }, { reading: true }), false, "once the word's popup has gone");
  assert.equal(at("#/", { video: { paused: false } }), false);
  assert.equal(at("#/", { video: { paused: true } }), true);
  assert.equal(at("#/vocab", {}, { focus: true }), false);
});

// ----- have they answered anything? -----
test("an answered card, battle, pond or farm question counts, in this language only", () => {
  const words = [{ id: 1, uid: "a", language: "ar" }, { id: 2, uid: "s", language: "es" }];
  assert.equal(answeredIn("ar", { words }), false, "words added, nothing answered");
  assert.equal(answeredIn("ar", { words, log: { a: [[1, 3, 0, 900]] } }), true, "a flashcard");
  assert.equal(answeredIn("ar", { words, log: { a: [] } }), false);
  assert.equal(answeredIn("ar", { words, game: { a: [1, 20000, 1, 0] } }), true, "a battle question, right");
  assert.equal(answeredIn("ar", { words, game: { a: [0, 20000, 0, 1] } }), true, "or wrong");
  assert.equal(answeredIn("ar", { words, log: { s: [[1, 3, 0, 900]] } }), false, "another language's card");
  assert.equal(answeredIn("ar", { words: [{ id: 7, language: "ar" }], log: { 7: [[1, 3, 0, 900]] } }), true, "an old card, by its id");
});

// ----- holding the offer -----
function held(o = {}) {
  const s = { screen: true, answered: false, reads: 0, shown: [], running: false, ...o };
  s.hold = offerHold({
    ordinary: (needed) => (needed && s.needScreen !== undefined ? s.needScreen : s.screen),
    answered: async (lang) => { s.reads++; return s.answered === true || s.answered === lang; },
    offer: async (lang, ok) => { if (s.late) { s.late(); s.late = null; } if (!ok()) return false; s.shown.push(lang); return true; },
    start: () => { s.running = true; return 1; }, stop: () => { s.running = false; },
  });
  s.look = async (n = 4) => { for (let i = 0; i < n; i++) await s.hold.tick(); };
  return s;
}

test("held until the first round is finished and they are back on an ordinary screen", async () => {
  const s = held();
  s.hold.hold("ar");
  await s.look();
  assert.deepEqual(s.shown, [], "a new learner on the Games screen");
  assert.equal(s.reads, 1, "the words are read once, not at every look");
  s.screen = false; s.answered = true; // a battle, its questions answered
  await s.look(10);
  assert.deepEqual(s.shown, [], "never in the middle of it");
  s.screen = true;
  await s.look(1);
  assert.deepEqual(s.shown, [], "not in the moment between two screens");
  await s.look();
  assert.deepEqual(s.shown, ["ar"], "and once only");
  assert.equal(s.running, false, "nothing left running");
});

test("a round left without an answer doesn't bring it", async () => {
  const s = held();
  s.hold.hold("ar");
  s.screen = false; await s.look(); s.screen = true; await s.look();
  assert.deepEqual(s.shown, []);
  assert.equal(s.running, true);
});

test("a game opened while the offer was being made ready: held again, for afterwards", async () => {
  const s = held({ answered: true });
  s.late = () => { s.screen = false; };
  s.hold.hold("ar");
  await s.look();
  assert.deepEqual(s.shown, []);
  s.screen = true;
  await s.look();
  assert.deepEqual(s.shown, ["ar"]);
});

test("a tapped word that needs the dictionaries brings it without a round, once the word's popup has gone", async () => {
  const s = held({ screen: false, needScreen: false });
  s.hold.hold("ar");
  s.hold.need("ar");
  await s.look();
  assert.deepEqual(s.shown, [], "the popup is open");
  s.needScreen = true;
  await s.look();
  assert.deepEqual(s.shown, ["ar"]);
  assert.equal(s.reads, 0);
});

test("another language chosen, or the dictionaries here by another way: no offer", async () => {
  const s = held({ answered: true });
  s.hold.hold("ar"); s.hold.drop(); s.hold.hold("ko");
  await s.look();
  assert.deepEqual(s.shown, ["ko"]);
  s.hold.need("ar"); s.hold.drop("ar");
  await s.look();
  assert.deepEqual(s.shown, ["ko"]);
  assert.equal(s.running, false);
});

test("every language's automatic offer is held; only a tap that asks for the dictionaries shows it at once", () => {
  const calls = seen.split("\n").filter((l) => /offerDictionaries\(/.test(l) && !/export async function/.test(l));
  assert.deepEqual(calls.map((l) => l.trim()), ["offer: (lang, ok) => offerDictionaries(lang, false, ok),"]);
  assert.match(seen, /if \(view\.missing && !declined\(view\.lang\)\) offers\.need\(view\.lang\);/);
  // The browser extension uses seen.js: the game hands its record over, it is not imported (the whole game would come).
  assert.doesNotMatch(seen, /game\/game\.js/);
  assert.match(readFileSync(new URL("../../web/js/game/game.js", import.meta.url), "utf8"), /^gameRecord\(\(\) => getGame\(\)\.review\);/m);
  assert.match(read("web/js/components/courseknown.js"), /offerDictionaries\(lang, true\)/);
});

// ----- the three labels -----
test("the labels wait for every game, review and popup, and go at once when one opens", () => {
  assert.equal((lines.match(/busyScreen\(\)/g) || []).length, 2);
  assert.match(lines, /if \(busyScreen\(\)\) \{ layer\.remove\(\); close\(\); interrupted\(\); \}/);
});

test("the labels show one at a time in the tab bar's own place, about four seconds in all, and take no tap", () => {
  const total = 3 * Number(/const EACH = (\d+);/.exec(lines)[1]);
  assert.ok(total >= 4000 && total <= 5000, "the three together");
  assert.match(css, /\.first-lines \{[^}]*pointer-events: none/);
  assert.match(css, /\.fl-label \{[^}]*visibility: hidden/, "only the one whose turn it is");
  assert.match(lines, /tab\.bottom \+ 4/, "under the tab's icon, where the names are");
  assert.match(css, /body\.fl-tabs \.tabbar a \{ color: transparent; \}/, "which make way");
  assert.match(lines, /classList\.remove\("fl-tabs"\)/, "and come back");
});
