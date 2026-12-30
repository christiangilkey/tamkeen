// Run with: node --test tests/js/
// The web app's "What's new" list (web/js/whatsnew.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { compareVersions, isMajor, majorSince, whatsNew } from "../../web/js/whatsnew.js";

test("versions compare as numbers", () => {
  assert.ok(compareVersions("0.35.10", "0.35.9") > 0);
  assert.equal(compareVersions("0.36.0", "0.36.0"), 0);
});

test("the list covers every version since the last one seen, newest first", () => {
  const both = whatsNew("0.34.2", "0.36.0", 99);
  const only36 = whatsNew("0.35.0", "0.36.0", 99);
  assert.ok(both.length > only36.length);
  assert.deepEqual(both.slice(0, only36.length), only36, "the newest version's lines come first");
  assert.ok(whatsNew("0.34.2", "0.36.0").length <= 12, "kept short");
  assert.deepEqual(whatsNew("0.36.0", "0.36.0"), []);
});

test("only a major release is announced (the owner, 2026-12-24)", () => {
  assert.equal(isMajor("0.99.5"), true, "everything up to 0.99.5 was announced");
  assert.equal(isMajor("0.99.6"), false);
  assert.equal(majorSince("0.99.5", "0.99.6"), false, "a small release says nothing");
  assert.equal(majorSince("0.99.4", "0.99.6"), true, "someone who skipped an announced one still hears of it");
  const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
  assert.match(read("web/js/versionbanner.js"), /last === version \|\| !majorSince\(last, version\)\) return null;/);
  assert.match(read(".github/workflows/release.yml"), /make_latest: \$\{\{ steps\.major\.outputs\.latest \}\}/, "the installed apps offer only GitHub's latest");
});
