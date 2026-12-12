// Run with: node --test tests/js/
// Finding the collections reads through the saves (Instagram's website has no list of them), and each
// page of saves carries its posts. Those are kept for a while, so a collection chosen right after is
// listed from them instead of being read from Instagram a second time: fromWalk on the phone
// (mobile/src/js/reels-phone.js; the computer's twin, reels.from_walk, is tested in tests/test_reels.py).
// The phone's file needs the phone to load, so its function is taken from the source.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const SOURCE = readFileSync(new URL("../../mobile/src/js/reels-phone.js", import.meta.url), "utf8");

const fromWalk = (() => {
  const keep = /const WALK_KEEP = ([^;]+);/.exec(SOURCE)[1];
  const body = /export function fromWalk\(w, collection, at, limit = LIST_LIMIT\) \{[\s\S]*?\n\}/.exec(SOURCE)[0].replace("export ", "");
  return new Function(`const ALL_SAVED = "all", LIST_LIMIT = 80, WALK_KEEP = ${keep}; ${body}; return fromWalk;`)();
})();

const posts = (n, tag = "P") => Array.from({ length: n }, (_, i) => ({ code: `${tag}${String(i).padStart(8, "0")}` }));
const T = 1_000_000;

test("a collection the walk saw whole is listed from it, with no second read of Instagram", () => {
  const w = { at: T, complete: false, all: posts(80), lists: { "17900000000000001": posts(80, "A"), "17900000000000002": posts(5, "B") },
              whole: { "17900000000000003": posts(3, "C") } };
  assert.equal(fromWalk(w, "17900000000000001", T + 60).length, 80, "a full list's worth: enough to show");
  assert.equal(fromWalk(w, "all", T + 60).length, 80);
  assert.deepEqual(fromWalk(w, "17900000000000003", T + 60).map((p) => p.code), ["C00000000", "C00000001", "C00000002"],
    "its own answer said it had no more");
  assert.equal(fromWalk(w, "17900000000000002", T + 60), null, "only 5 seen and the walk stopped early: older ones may be missing, so ask");
  assert.equal(fromWalk(w, "17900000000000009", T + 60), null);
});

test("when every save was read, what the walk saw is the whole collection", () => {
  const w = { at: T, complete: true, all: posts(12), lists: { "17900000000000002": posts(5, "B") }, whole: {} };
  assert.equal(fromWalk(w, "17900000000000002", T + 60).length, 5);
  assert.equal(fromWalk(w, "all", T + 60).length, 12);
  assert.deepEqual(fromWalk(w, "17900000000000009", T + 60), [], "a collection none of the saves is in is empty");
});

test("an old walk, or none, is not trusted", () => {
  const w = { at: T, complete: true, all: posts(3), lists: {}, whole: {} };
  assert.equal(fromWalk(w, "all", T + 15 * 60 + 1), null, "videos' addresses expire: after 15 minutes Instagram is asked again");
  assert.equal(fromWalk(w, "all", T - 5), null);
  assert.equal(fromWalk({ at: 0, complete: true, all: [], lists: {}, whole: {} }, "all", T), null, "no walk yet");
});

test("the phone keeps what the walk read and lists from it without opening Instagram", () => {
  assert.match(SOURCE, /walked = \{ at: now\(\), complete, \.\.\.seen \};/);
  assert.match(SOURCE, /const ready = fromWalk\(walked, collection, now\(\)\);/);
  assert.match(SOURCE, /\}, \{ instagram: !ready \}\);/);
  assert.match(SOURCE, /if \(instagram\) ig = await signedInInstagram\(\);/);
});
