// The Adventure's ground layer lies under the creatures in every light (2026-12-13). In a lit area the marks are drawn
// after the light, so the ground layer drawn with them (footbridges, ink trails, fairy rings, the tide, the secrets'
// floors) came after the creatures and lay over them.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const s = readFileSync(new URL("../../web/js/game/livebattle-ui.js", import.meta.url), "utf8");

test("the Adventure's ground layer is drawn before the creatures, lit area or not, and not with the marks", () => {
  const marks = s.slice(s.indexOf("function drawMarks("), s.indexOf("\n  }\n", s.indexOf("function drawMarks(")));
  assert.ok(marks.length > 100, "drawMarks found");
  assert.doesNotMatch(marks, /ADVDRAW\.ground\(/, "not with the marks (after the creatures where the light is on)");
  const at = s.indexOf("ADVDRAW.ground(v, now)"), things = s.indexOf("drawThings(now, ox, oy, seen)");
  assert.ok(at > 0 && things > 0 && at < things, "before the props and creatures");
  const line = s.slice(s.lastIndexOf("\n", at) + 1, s.indexOf("\n", at));
  assert.doesNotMatch(line, /litNow/, "whatever the light");
  assert.ok(at < s.indexOf("if (!litNow) drawMarks(now);"), "and under the marks where they come first");
});
