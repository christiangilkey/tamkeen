// (tests/js/exitquiz.test.mjs) The battle's X and pause work with a question on screen (the owner, v0.94.0: "Sometimes the X button doesn't bring
// up the menu to leave. It can take like 4 to 5 times pressing it sometimes"). The X did nothing while a question was
// up, and in a busy Adventure fight one nearly always is; the pause button in an Adventure run threw instead of
// pausing (its "leave" answer hid the X's leave function). Checked with real taps in headless Edge at 390 px as well.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../../web/js/game/livebattle-ui.js", import.meta.url), "utf8");
const fn = (name) => {
  const at = src.indexOf(`function ${name}(`);
  assert.ok(at >= 0, name);
  return src.slice(at, src.indexOf("\n  }\n", at));
};

test("the X opens the leave box with a question up: no early return on a question", () => {
  const leave = fn("leave");
  assert.doesNotMatch(leave, /if \(quizShown\) return/);
  assert.doesNotMatch(leave, /b\.quiz\) return/);
  assert.match(leave, /pausedBy\+\+/, "the battle (and the question's seconds) stop while the box is up");
  assert.match(leave, /hideQuiz\(\)/, "the question goes out of sight, so the box is no time to study it");
  assert.match(leave, /unhide\(\);/, "Carry on brings it back");
});

test("pause works with a question up, and in an Adventure run", () => {
  const pause = fn("pause");
  assert.doesNotMatch(pause, /\|\| b\.quiz\) return/);
  assert.match(pause, /if \(!HOLDS\) \{ if \(!help\) leave\(\); return; \}/, "only a battle against a person can't be paused");
  assert.match(src, /const HOLDS = !NET \|\| ADV \|\| \(SAME && FORM\.pause\);/, "(and with battle_same a raid whose others are helpers can)");
  assert.doesNotMatch(pause, /const leave\b/, "a local named leave would hide the X's leave() called above it (Cannot access 'leave' before initialization)");
  assert.match(pause, /hideQuiz\(\)/);
});

test("the hidden question can't be answered under the box; its clock is battle time, stopped while paused", () => {
  assert.match(fn("choose"), /\|\| paused\(\)\) return;/);
  const hide = fn("hideQuiz");
  assert.match(hide, /quizShown \? \$\("\.lb-quiz"\) : null/);
  assert.match(hide, /visibility = "hidden"/);
  assert.match(src, /if \(!paused\(\) && \(arenaIn \|\| NET\)/, "frames don't step the battle (or the question's timeLeft) while paused");
});

test("the X and pause are built once in the top bar and wired once (never redrawn under a finger)", () => {
  assert.equal((src.match(/class="ghost icon lb-exit"/g) || []).length, 1);
  assert.equal((src.match(/\$\("\.lb-exit"\)\.onclick = /g) || []).length, 1);
  assert.equal((src.match(/\$\("\.lb-pause"\)\.onclick = /g) || []).length, 1);
});
