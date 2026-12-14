// (tests/js/freshpress.test.mjs) One tap can't both choose a move and answer its question (the owner, 2026-12-14:
// "when I tap a move the same tap often picks the answer that comes up there"). The move goes off as the finger lifts
// and the question is drawn under it; the phone's click for that tap came a moment later and landed on an answer.
// An answer now takes only a press that began on it. Checked with real touch taps in Playwright WebKit (iPhone) and
// Chromium (Pixel) as well.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { freshPress, GUARD_MS } from "../../web/js/game/freshpress.js";

/** A stand-in button: keeps its listeners, fires events at them. */
function fakeButton() {
  const on = {};
  return {
    addEventListener: (type, fn) => { (on[type] ||= []).push(fn); },
    fire: (type, e) => { for (const fn of on[type] || []) fn(e); },
  };
}
const tap = (id = 1) => ({ pointerId: id });
const click = { detail: 1 };

test("the click of a tap that began on a move (no press on the answer) is ignored", () => {
  const btn = fakeButton();
  const ok = freshPress(btn, { pointerEvents: true });
  assert.equal(ok(click), false);
});

test("a tap on the answer itself counts, and again for the next tap", () => {
  const btn = fakeButton();
  const ok = freshPress(btn, { pointerEvents: true });
  btn.fire("pointerdown", tap(7));
  btn.fire("pointerup", tap(7));
  assert.equal(ok(click), true);
  assert.equal(ok(click), false, "one press, one click");
  btn.fire("pointerdown", tap(8));
  assert.equal(ok(click), true);
});

test("a press cancelled (scrolled away) doesn't count", () => {
  const btn = fakeButton();
  const ok = freshPress(btn, { pointerEvents: true });
  btn.fire("pointerdown", tap(3));
  btn.fire("pointercancel", tap(3));
  assert.equal(ok(click), false);
});

test("the keyboard and code (detail 0: Enter, Space, the controller, btn.click()) always count", () => {
  const ok = freshPress(fakeButton(), { pointerEvents: true });
  assert.equal(ok({ detail: 0 }), true);
  assert.equal(ok(undefined), true);
});

test("with no pointer events, a short guard after it appears instead", () => {
  let t = 1000;
  const ok = freshPress(fakeButton(), { pointerEvents: false, now: () => t });
  t += 50;
  assert.equal(ok(click), false);
  t += GUARD_MS;
  assert.equal(ok(click), true);
});

test("the battle's answer buttons go through it", () => {
  const src = readFileSync(new URL("../../web/js/game/livebattle-ui.js", import.meta.url), "utf8");
  assert.match(src, /import \{ freshPress \} from "\.\/freshpress\.js";/);
  assert.match(src, /const fresh = freshPress\(btn\);\s*btn\.addEventListener\("click", \(e\) => \{ if \(fresh\(e\)\) choose\(i\); \}\);/);
  assert.doesNotMatch(src, /btn\.addEventListener\("click", \(\) => choose\(i\)\)/);
});
