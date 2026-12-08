// Run with: node --test tests/js/
// Words in your cards fade as they are learned (prototype card_shade, lexicon/cardshade.js; the owner, 2026-12-07:
// "Add a gradient for words you kindve gets more white the more you've reviewed it", his pick B).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { SHADE_STEPS, cardShades, shadeStep } from "../../web/js/lexicon/cardshade.js";
import { AGAIN, GOOD, answer } from "../../web/js/review/fsrs.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const read = (path) => readFileSync(fileURLToPath(new URL(`../../${path}`, import.meta.url)), "utf8");

test("a new card, or one missed last time, is full purple (step 0)", () => {
  assert.equal(shadeStep(null), 0);
  assert.equal(shadeStep(undefined), 0);
  assert.equal(shadeStep({ known: false, learning: true, s: 0.2 }), 0);
  const missed = answer(answer(null, GOOD, 100), AGAIN, 103);
  assert.equal(missed.learning, true);
  assert.equal(shadeStep(missed), 0);
});

test("about one step per good review, on time, up to almost plain (step 4)", () => {
  let card = null, day = 1000;
  const steps = [];
  for (let n = 0; n < 6; n++) {
    card = answer(card, GOOD, day);
    steps.push(shadeStep(card));
    day = card.due;
  }
  assert.deepEqual(steps.slice(0, 4), [1, 2, 3, 4], `steps went ${steps}`);
  assert.equal(steps[5], SHADE_STEPS - 1, "it stays at the last step");
  for (let i = 1; i < steps.length; i++) assert.ok(steps[i] >= steps[i - 1], "never paler then darker without a miss");
});

test("a miss sends a well-known card back to the start until it is remembered again", () => {
  let card = null, day = 1;
  for (let n = 0; n < 5; n++) { card = answer(card, GOOD, day); day = card.due; }
  assert.equal(shadeStep(card), 4);
  card = answer(card, AGAIN, day);
  assert.equal(shadeStep(card), 0);
  card = answer(card, GOOD, day);
  assert.ok(shadeStep(card) >= 1);
});

test("the card words of one language, keyed as the texts are", () => {
  const states = new Map([["a", { known: true, s: 20 }], ["b", { known: true, s: 2 }], ["d", { known: true, s: 90 }]]);
  const cards = [
    { uid: "a", text: "Gato", language: "es" },
    { uid: "b", text: "gato", language: "es" },          // the same word again: the less known one wins
    { uid: "c", text: "casa", language: "es", deleted: 1 }, // deleted: left out
    { uid: "d", text: "perro", language: "fr" },          // another language
    { uid: "e", text: "buenos días", language: "es" },    // a phrase: its words are not coloured on their own
    { uid: "f", text: "⟦libro⟧", language: "es" },        // never answered: step 0
  ];
  const map = cardShades(cards, { lang: "es", keyOf: (t) => `es|${t.toLowerCase()}`, stateOf: (c) => states.get(c.uid) });
  assert.deepEqual([...map].sort(), [["es|gato", 1], ["es|libro", 0]]);
});

test("a card with no language goes by the language it is written in", () => {
  const map = cardShades([{ uid: "x", text: "كتاب" }], { lang: "ar", keyOf: (t) => `ar|${t}`, stateOf: () => null, langOf: () => "ar" });
  assert.equal(map.get("ar|كتاب"), 0);
});

test("it waits behind its prototype", () => {
  assert.ok(PROTOTYPES.card_shade, "a card_shade row in prototype.js");
  assert.equal(PROTOTYPES.card_shade.released, false);
  assert.match(read("web/js/lexicon/seen.js"), /feature\("card_shade"\)/);
});

test("every screen's words are painted by the one helper, and every step has its colour in both themes", () => {
  const seen = read("web/js/lexicon/seen.js");
  assert.match(seen, /el\.dataset\.cs = String\(step\)/);
  const css = read("web/css/app.css");
  for (let s = 1; s < SHADE_STEPS; s++) assert.match(css, new RegExp(`\\.w\\[data-cs="${s}"\\] \\{ --cs-p: \\d+%; --cs-u: \\d+%; \\}`));
  // the owner's pick B: no underline in the readers; on a file's real page (see-through text) the underline never vanishes
  const last = css.match(/\.w\[data-cs="4"\] \{ --cs-p: (\d+)%; --cs-u: (\d+)%; \}/);
  assert.ok(Number(last[2]) >= 40, "the last step's underline on a real page is still clearly there");
  assert.match(css, /\.w\[data-cs\] \{ --cs-from: var\(--plum-600\); --cs-to: var\(--ink\); --cs-p: 100%; --cs-u: 100%; \}/);
  assert.doesNotMatch(css.match(/\.w\[data-cs\] \{[^}]*\}/)[0], /text-decoration/);
  assert.ok(Number(last[1]) > 0, "a well-known card is almost plain, not exactly plain");
  // over a video (always dark) it fades toward the media's white, on pages toward the theme's ink
  assert.match(css, /\.captions \.w\[data-cs\], \.reel-words \.w\[data-cs\] \{ --cs-from: var\(--media-new\); --cs-to: var\(--media-ink\); \}/);
  assert.match(css, /--cs-from: var\(--plum-600\); --cs-to: var\(--ink\);/);
  // a file's real page keeps its text see-through: only the fading underline shows
  assert.match(css, /\.pv-keep \.w\[data-cs\]:not\(\.cur\) \{ color: transparent;\s+text-decoration: underline color-mix\(in srgb, var\(--cs-from\) var\(--cs-u\), transparent\)/);
  // every screen with tappable words colours them through seenWords (the one place that sets data-cs)
  for (const page of ["web/js/pages/player.js", "web/js/pages/reader.js", "web/js/pages/book.js", "web/js/pages/reels.js", "web/js/components/lessonwords.js"])
    assert.match(read(page), /seenWords\(/, page);
});
