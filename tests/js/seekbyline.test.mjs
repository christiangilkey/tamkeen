// The players' back and forward buttons step by line (the owner, 2026-11-30: "back one would go to the line that was
// shown previously, and forward one would show the next line"). Media with no lines keeps the 5-second skip.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lineBack, lineNext, RESTART_AFTER } from "../../web/js/sentencestart.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const starts = [2, 6, 11.5, 18];

test("back: more than 1.5 s into a line, its start; sooner, the line before", () => {
  assert.equal(RESTART_AFTER, 1.5);
  assert.equal(lineBack(starts, 9), 6, "well into the second line: its start");
  assert.equal(lineBack(starts, 6), 2, "a second tap (now at its start): the line before");
  assert.equal(lineBack(starts, 7.2), 2, "within 1.5 s: the line before");
  assert.equal(lineBack(starts, 7.6), 6);
  assert.equal(lineBack(starts, 5.9), 2, "landed a moment before a line's start: still that line");
});

test("back at the first line and before any: never breaks", () => {
  assert.equal(lineBack(starts, 2.5), 2, "the first line: its own start");
  assert.equal(lineBack(starts, 30), 18, "the last line: its start");
  assert.equal(lineBack(starts, 1), 0, "before the first line: the very start");
  assert.equal(lineBack([], 4), 0);
  assert.equal(lineBack([1, 4, 4, 9], 4.2), 1, "two lines starting together count as one");
});

test("forward: the next line's start; after the last, nothing", () => {
  assert.equal(lineNext(starts, 0), 2, "before the first line: the first");
  assert.equal(lineNext(starts, 3), 6);
  assert.equal(lineNext(starts, 6), 11.5, "just jumped to a line: the one after it");
  assert.equal(lineNext(starts, 5.9), 11.5, "landed a moment early: still past it");
  assert.equal(lineNext(starts, 19), null, "the last line: stays");
  assert.equal(lineNext([], 3), null);
});

test("the main player: line icons where there are lines, the 5-second skip where there are none; keys and the phone's skip buttons alike", () => {
  const p = read("web/js/pages/player.js");
  assert.match(p, /const byLine = data\.segments\.length > 0;/);
  assert.match(p, /\$\{byLine \? `<button type="button" id="back5" class="by-line" title="Previous line \(←\)" aria-label="Previous line">\$\{icon\("lineprev", 18\)\}<\/button>`\n\s+: `<button type="button" id="back5" title="Back 5 seconds \(←\)">⟲ 5s<\/button>`\}/);
  assert.match(p, /id="fwd5" class="by-line" title="Next line \(→\)" aria-label="Next line">\$\{icon\("linenext", 18\)\}/);
  assert.match(p, /const stepBack = \(\) => \(byLine \? seekTo\(lineBack\(lineStarts, audio\.currentTime\), false\) : seekTo\(audio\.currentTime - 5, false\)\);/);
  assert.match(p, /const to = lineNext\(lineStarts, audio\.currentTime\);\n\s+if \(to !== null\) seekTo\(to, false\);/);
  assert.match(p, /\$\("#back5"\)\.onclick = \(\) => \(dict \? dict\.back\(\) : stepBack\(\)\);/, "typing what you hear: still by the piece");
  assert.match(p, /\$\("#fwd5"\)\.onclick = \(\) => \(dict \? dict\.next\(\) : stepFwd\(\)\);/);
  assert.match(p, /e\.key === "ArrowLeft"\) \{ e\.preventDefault\(\); stepBack\(\); \}/);
  assert.match(p, /e\.key === "ArrowRight"\) \{ e\.preventDefault\(\); stepFwd\(\); \}/);
  assert.match(p, /setActionHandler\("seekbackward", stepBack\);/);
  assert.match(p, /setActionHandler\("seekforward", stepFwd\);/);
  assert.match(p, /back5: \(\) => \(dict \? dict\.back\(\) : seekTo\(audio\.currentTime - 5, false\)\),/, "the controller's LT stays 5 seconds, as its settings say");
});

test("the reel player: by line for a reel with words, 5 seconds for one without, painted for each reel", () => {
  const r = read("web/js/pages/reels.js");
  assert.match(r, /jumpTo\(ls\.length \? lineBack\(ls, last\.t\) : last\.t - 5\);/);
  assert.match(r, /if \(!ls\.length\) \{ jumpTo\(last\.t \+ 5\); return; \}\n\s+const to = lineNext\(ls, last\.t\);/);
  assert.match(r, /const byLine = !!\(cur && cur\.starts\.length\);/);
  assert.match(r, /paintSteps\(\); \/\/ \(before typing opens again/);
  assert.ok(r.indexOf("const lineStartsNow = () =>") < r.indexOf("const stepBack = () =>"), "defined before the buttons use it");
});

test("the icons exist", () => {
  const ic = read("web/js/icons.js");
  assert.match(ic, /\n  lineprev: `/);
  assert.match(ic, /\n  linenext: `/);
});
