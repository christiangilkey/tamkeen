// Run with: node --test tests/js/
// Words in your cards fade as they are learned (prototype card_shade, lexicon/cardshade.js; the owner, 2026-12-07:
// "Add a gradient for words you kindve gets more white the more you've reviewed it", his pick B; the steps: "up to
// reviewed 5 times and they should look visually distinct enough but still a fade").
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { SHADE_STEPS, cardShades, rememberedRun, shadeStep } from "../../web/js/lexicon/cardshade.js";
import { AGAIN, GOOD } from "../../web/js/review/fsrs.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const read = (path) => readFileSync(fileURLToPath(new URL(`../../${path}`, import.meta.url)), "utf8");

// a review log entry: [time, rating, day, ms]
const e = (day, rating = GOOD) => [day * 86400000 + 43200000, rating, day, 3000];

test("a new card, or one missed last time, is full teal (step 0)", () => {
  assert.equal(shadeStep(null), 0);
  assert.equal(shadeStep(undefined), 0);
  assert.equal(shadeStep([]), 0);
  assert.equal(shadeStep([e(100, AGAIN)]), 0);
  assert.equal(shadeStep([e(100), e(103, AGAIN)]), 0);
});

test("one step per review remembered, up to 5 (the owner: \"up to reviewed 5 times\")", () => {
  const log = [];
  const steps = [];
  for (let n = 0; n < 8; n++) { log.push(e(1000 + n * 4)); steps.push(shadeStep(log)); }
  assert.deepEqual(steps, [1, 2, 3, 4, 5, 5, 5, 5]);
  assert.equal(SHADE_STEPS, 6, "new, then 1 to 5 times");
});

test("remembering it again the same day doesn't count twice", () => {
  assert.equal(rememberedRun([e(10), e(10), e(10)]), 1);
  assert.equal(rememberedRun([e(10), e(11), e(11)]), 2);
  // missed, then remembered that same day: one
  assert.equal(rememberedRun([e(10), e(14, AGAIN), e(14)]), 1);
});

test("a miss sends a well-known card back to the start until it is remembered again", () => {
  const log = [e(1), e(3), e(9), e(30), e(90)];
  assert.equal(shadeStep(log), 5);
  log.push(e(200, AGAIN));
  assert.equal(shadeStep(log), 0);
  log.push(e(200));
  assert.equal(shadeStep(log), 1);
  // answers taken back or malformed don't count; out of order ones are put in order
  assert.equal(shadeStep([e(5), ["x", GOOD, 6], e(3)]), 2);
});

test("the card words of one language, keyed as the texts are", () => {
  const logs = { a: [e(1), e(2), e(3)], b: [e(1)], d: [e(1), e(2)] };
  const cards = [
    { uid: "a", text: "Gato", language: "es" },
    { uid: "b", text: "gato", language: "es" },          // the same word again: the less known one wins
    { uid: "c", text: "casa", language: "es", deleted: 1 }, // deleted: left out
    { uid: "d", text: "perro", language: "fr" },          // another language
    { uid: "e", text: "buenos días", language: "es" },    // a phrase: its words are not coloured on their own
    { uid: "f", text: "⟦libro⟧", language: "es" },        // never answered: step 0
  ];
  const map = cardShades(cards, { lang: "es", keyOf: (t) => `es|${t.toLowerCase()}`, logOf: (c) => logs[c.uid] });
  assert.deepEqual([...map].sort(), [["es|gato", 1], ["es|libro", 0]]);
});

test("a card with no language goes by the language it is written in", () => {
  const map = cardShades([{ uid: "x", text: "كتاب" }], { lang: "ar", keyOf: (t) => `ar|${t}`, logOf: () => null, langOf: () => "ar" });
  assert.equal(map.get("ar|كتاب"), 0);
});

test("it is released for everyone, still through its feature switch (v0.89.2, the owner: \"Star looks good, releae\")", () => {
  assert.ok(PROTOTYPES.card_shade, "a card_shade row in prototype.js");
  assert.equal(PROTOTYPES.card_shade.released, true);
  assert.match(read("web/js/lexicon/seen.js"), /feature\("card_shade"\)/);
});

test("every screen's words are painted by the one helper, and every step has its colour in both themes", () => {
  const seen = read("web/js/lexicon/seen.js");
  assert.match(seen, /el\.dataset\.cs = String\(step\)/);
  const css = read("web/css/app.css");
  for (let s = 1; s < SHADE_STEPS; s++) assert.match(css, new RegExp(`\\.w\\[data-cs="${s}"\\] \\{ --cs-p: \\d+%; --cs-u: \\d+%; \\}`));
  // the owner's pick B: no underline in the readers; on a file's real page (see-through text) the underline never vanishes
  const last = css.match(/\.w\[data-cs="5"\] \{ --cs-p: (\d+)%; --cs-u: (\d+)%; \}/);
  assert.ok(Number(last[2]) >= 40, "the last step's underline on a real page is still clearly there");
  assert.match(css, /\.w\[data-cs\] \{ --cs-from: var\(--brand-teal\); --cs-to: var\(--ink\); --cs-p: 100%; --cs-u: 100%; \}/);
  assert.doesNotMatch(css.match(/\.w\[data-cs\] \{[^}]*\}/)[0], /text-decoration/);
  assert.ok(Number(last[1]) > 0, "a well-known card is almost plain, not exactly plain");
  // each step clearly apart from the last (the owner: "visually distinct enough but still a fade"): five even gaps, and the last step keeps a clear tint
  // (further from plain text than the steps are from each other: the owner wants it still told apart from known words)
  const p = [100];
  for (let n = 1; n < SHADE_STEPS; n++) p.push(Number(css.match(new RegExp(`\\.w\\[data-cs="${n}"\\] \\{ --cs-p: (\\d+)%`))[1]));
  for (let n = 1; n < p.length; n++) assert.equal(p[n - 1] - p[n], p[0] - p[1], `even steps: ${p}`);
  assert.ok(p[0] - p[1] >= 15, `each step clearly apart: ${p}`);
  assert.ok(p[p.length - 1] > p[0] - p[1], `the last step is further from plain than a step: ${p}`);
  assert.match(css, /color: color-mix\(in oklab, var\(--cs-from\) var\(--cs-p\), var\(--cs-to\)\)/);
  // the owner: saved words in the brand teal (unknown ones stay the new-word purple, known ones plain); over a video
  // (always dark) the media's teal fading toward its white, on pages toward the theme's ink
  assert.match(css, /\.captions \.w\[data-cs\], \.reel-words \.w\[data-cs\] \{ --cs-from: var\(--media-teal\); --cs-to: var\(--media-ink\); \}/);
  assert.match(css, /--brand-teal: var\(--teal\)/);
  assert.match(css, /--media-teal: #2bb8c6;/);
  // a file's real page keeps its text see-through: only the fading underline shows
  assert.match(css, /\.pv-keep \.w\[data-cs\]:not\(\.cur\) \{ color: transparent;\s+text-decoration: underline color-mix\(in srgb, var\(--cs-from\) var\(--cs-u\), transparent\)/);
  // every screen with tappable words colours them through seenWords (the one place that sets data-cs)
  for (const page of ["web/js/pages/player.js", "web/js/pages/reader.js", "web/js/pages/book.js", "web/js/pages/reels.js", "web/js/components/lessonwords.js"])
    assert.match(read(page), /seenWords\(/, page);
});
