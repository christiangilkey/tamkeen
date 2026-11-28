// Run with: node --test tests/js/
// "Known" in Basics (prototype "course_known", web/js/components/courseknown.js). The owner, 2026-11-28: "There should be
// a check-as-known button on the frequency lists as well, and that should reflect in the progress bar on the section.
// Also maybe put a check-mark box at the top right of each one ... there should be a check on learning ... a random 20
// of them, and the user should get at least 80% correct to be able to mark all of them as known."
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PASS_SHARE, QUIZ_SECONDS, QUIZ_SIZE, needed, passed, quizFor } from "../../web/js/courseknowndata.js";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { CHECK_SECONDS } from "../../web/js/game/spotcheck.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const rng = (seed = 1) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const words = Array.from({ length: 50 }, (_, i) => ({ n: i + 1, word: `w${i + 1}`, meaning: `meaning ${i + 1}` }));

test("a prototype: only the owner's devices see it until he releases it", () => {
  assert.equal(PROTOTYPES.course_known.released, false);
  const panel = read("web/js/components/coursepanel.js");
  assert.match(panel, /const knownOn = \(\) => feature\("course_known"\);/);
  assert.match(panel, /\$\{knownOn\(\) \? `<button type="button" class="ghost cw-known"/, "the word's Known button");
  assert.match(panel, /if \(!knownOn\(\) \|\| !u\.ready\) \{ grid\.append\(tile\); continue; \}/, "the unit's box");
  assert.match(read("mobile/scripts/build-www.mjs"), /"js\/components\/courseknown\.js",/, "in the phones' and web app's build");
});

test("the check: up to 20 of the unit's words not known yet, each with its meaning and three others, all different", () => {
  assert.equal(QUIZ_SIZE, 20);
  assert.equal(PASS_SHARE, 0.8);
  assert.equal(QUIZ_SECONDS, CHECK_SECONDS, "a spot check's time");
  const known = new Set([1, 2, 3]);
  const qs = quizFor(words, known, words, rng(7));
  assert.equal(qs.length, 20);
  assert.ok(qs.every((q) => !known.has(q.w.n)), "never a word already known");
  assert.equal(new Set(qs.map((q) => q.w.n)).size, 20, "no word twice");
  for (const q of qs) {
    assert.equal(q.options.length, 4);
    assert.equal(q.options[q.answer], q.w.meaning);
    assert.equal(new Set(q.options).size, 4);
  }
  const few = quizFor(words.slice(0, 10), new Set([1, 2, 3, 4]), words, rng(3));
  assert.equal(few.length, 6, "fewer than 20 left: all of them");
  assert.equal(quizFor(words.slice(0, 5), new Set([1, 2, 3, 4, 5]), words).length, 0, "all known: no check");
});

test("80% right marks the whole unit; less marks nothing", () => {
  assert.equal(passed(16, 20), true);
  assert.equal(passed(15, 20), false);
  assert.equal(needed(20), 16);
  assert.equal(needed(6), 5);
  assert.equal(passed(5, 6), true);
  assert.equal(passed(0, 0), false);
  const ui = read("web/js/components/courseknown.js");
  assert.match(ui, /if \(ok\) \{[\s\S]*?Promise\.resolve\(onPass && onPass\(\)\)/, "only a pass marks it");
  assert.match(ui, /again\.onclick = \(\) => round\(\);/, "Try again: another set");
});

test("Known is the reader's mark (the words met), counts in a unit's progress, and pays nothing", () => {
  const ui = read("web/js/components/courseknown.js");
  assert.match(ui, /if \(on\) await markLexemes\(items\); else await forgetLexemes\(items\);/);
  const code = ui.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, ""); // (its comments say what it never does)
  assert.doesNotMatch(code, /reward|earn|coins|\bxp\b|glow/i, "no reward of any kind");
  const panel = read("web/js/components/coursepanel.js");
  assert.match(panel, /const doneIn = \(u\) => u\.words\.filter\(\(w\) => prog\.have\.has\(w\.n\) \|\| known\.has\(w\.n\)\)\.length;/);
  assert.match(panel, /<span class="cu-meter"><span style="width:\$\{u\.count \? Math\.round\(\(have \/ u\.count\) \* 100\) : 0\}%"><\/span><\/span>/, "the bar counts it");
  assert.doesNotMatch(read("web/js/game/glyph.js"), /courseknown|markLexemes/, "the Glyph stays words actually learned");
});
