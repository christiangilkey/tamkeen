// The game's clocks wait while a box covers the play (the owner, 2026-11-30: "Opening the seed stand should pause the
// countdown of the game"): a spot check's and a Keep playing question's 8 seconds (spotcheck.js clockWhile, used by
// game/reviewplay.js), and the cards' own countdown (pages/review.js holdFacts), for the same boxes.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { clockWhile } from "../../web/js/game/spotcheck.js";

const src = (f) => readFileSync(new URL(`../../web/${f}`, import.meta.url), "utf8");

test("a question's clock stops while a box is open and goes on from where it was", () => {
  let now = 0, covered = false;
  const ran = clockWhile(() => now, () => covered);
  now = 3000; assert.equal(ran(), 3000);
  covered = true; // (the seed stand opens)
  now = 4000; assert.equal(ran(), 3000);
  now = 60000; assert.equal(ran(), 3000, "a minute in the stand costs nothing");
  covered = false; // (closed)
  now = 61000; assert.equal(ran(), 4000);
});

test("the spot check and Keep playing use it, for the same boxes as the cards' countdown, the choice box included", () => {
  const rp = src("js/game/reviewplay.js");
  assert.equal((rp.match(/const ran = playClock\(\);/g) || []).length, 2, "the spot check and the practice question");
  assert.doesNotMatch(rp, /CHECK_SECONDS - \(performance\.now\(\)/, "no clock that runs on regardless");
  const covers = /const COVERS = "([^"\n]*(?:\\"[^"\n]*)*)";/.exec(rp)[1];
  for (const box of [".modal-back", ".game-sheet-wrap", ".tour", ".cue-box"]) assert.ok(covers.includes(box), box);
  const review = src("js/pages/review.js");
  assert.match(review, /overlay: [^\n]*\.modal-back[^\n]*\.cue-box/, "the cards' countdown waits for a choice box too");
  // the seed stand, the barn and the pond's boxes are all the app's modal (a .modal-back)
  assert.match(src("js/game/screenparts.js"), /openModal\(\{ title: "", cls: "gs-detail-back" \}\)/);
  assert.match(src("js/game/fishing-ui.js"), /function luckBox\(\) \{\n    const m = openModal\(/);
});

test("a game step that goes wrong is logged with a tag, not swallowed; the cards go on (v0.83.1)", () => {
  const rp = src("js/game/reviewplay.js");
  assert.match(rp, /export function stepFailed\(kind, e\) \{\n\s+try \{ console\.warn\(`\[game step: \$\{kind\}\]`/);
  assert.equal((rp.match(/\.catch\(\(e\) => stepFailed\(kind, e\)\)/g) || []).length, 4, "the card's step, practice's step, a practice-again answer's and a practice card's");
  assert.doesNotMatch(rp, /catch\(\(\) => \{ \/\* a moment that went wrong/, "no silent catch left");
});

test("in the games a missing voice is a message, never the fix popup over the play (v0.83.2: Safari on a Mac froze practice)", () => {
  // The popup came up over the pond or the farm when the browser had no voice for the study language: it dimmed the
  // game, stopped the practice clock and took the keys, so Review looked frozen (reproduced in WebKit).
  const vp = readFileSync(new URL("../../web/js/voiceplay.js", import.meta.url), "utf8");
  assert.match(vp, /export function cardSayer\(playSnippet, \{ popup = true \} = \{\}\)/);
  assert.match(vp, /const el = toast\(text, \{ timeout: 9000, fix: popup \}\);/, "popup false: a plain message");
  assert.equal((vp.match(/calm\([^;]*, popup\);/g) || []).length, 2, "both of the sayer's notes follow it");
  for (const f of ["game/reviewplay.js", "game/fishing-ui.js", "game/livebattle-ui.js", "game/farm-ui.js"]) {
    assert.match(src(`js/${f}`), /cardSayer\(.*playSnippet, \{ popup: false \}\)/, f);
  }
});
