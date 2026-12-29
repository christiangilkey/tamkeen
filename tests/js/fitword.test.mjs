// The review card's big word fitted to the card's width (review/fitword.js, 2026-12-12): on the owner's phone the
// docked card drew "despedir" at 76 px and broke it as "desped / ir". The word is now made smaller until its longest
// word fits; a phrase may still wrap between its words, never inside one.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MIN, fittedSize } from "../../web/js/review/fitword.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("a word that fits keeps its size; one that doesn't is made smaller until it fits", () => {
  assert.equal(fittedSize(57.6, [250], 296), 57.6);                 // despedir on a normal card at 360 px: fits
  const docked = fittedSize(76, [330], 296);                         // the same word, docked at 76 px: 330 px wide
  assert.ok(docked < 76 && (330 * docked) / 76 <= 296, `fits: ${docked}`);
  assert.equal(docked, Math.floor(76 * 296 / 330 * 0.97));
  assert.equal(fittedSize(40, [120, 300, 90], 240), Math.floor(40 * 240 / 300 * 0.97), "a phrase: its widest word decides");
});

test("never smaller than the least size, and nothing changes without room to measure", () => {
  assert.equal(fittedSize(76, [5000], 296), MIN);
  assert.equal(fittedSize(76, [5000], 296, 24), 24);
  assert.equal(fittedSize(76, [330], 0), 76);
  assert.equal(fittedSize(76, [], 296), 76);
});

test("the review card fits its big word and its front's meaning, again on resize, vowels and late fonts", () => {
  const src = read("web/js/pages/review.js");
  assert.match(src, /import \{ fitWidth \} from "\.\.\/review\/fitword\.js";/);
  assert.match(src, /addReadings\(word, studyOf\(v\)\);[^\n]*\n\s+fitWidth\(word\);/, "the back's word, after its readings");
  assert.match(src, /const fitBig = \(\) => \{ fitCheck\(face\); for \(const big of face\.querySelectorAll\("\.rv-back \.rv-word, \.rv-front \.rv-meaning"\)\) fitWidth\(big\); \};/);
  assert.match(src, /const onResize = \(\) => \{ fitBig\(\);/, "a resize or a phone turned");
  assert.match(src, /vowelled = shown; drawLit\(v, "sentence"\); fitBig\(\);/, "vowels added to the word");
  assert.match(src, /document\.fonts\.addEventListener\("loadingdone", onFonts\)/, "a font that arrived late");
  assert.match(src, /document\.fonts\.removeEventListener\("loadingdone", onFonts\)/, "and let go when the reviewer closes");
  // (the phone and the web app carry the whole review folder)
  assert.ok(read("mobile/scripts/build-www.mjs").includes('"js/review"'));
});
