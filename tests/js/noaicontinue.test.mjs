// Prototype "no_ai_continue" (web/js/components/wordbuilder.js): the owner, 2026-12-08: "there should be a button to ask
// me to continue with our other non ai source instead so I can continue making cards". When the AI can't be used in
// Add words (no connection to it, no credit, the provider down), each card it failed for offers "Continue without AI".
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../../web/js/components/wordbuilder.js", import.meta.url), "utf8");

test("an AI failure marks its cards with the button, behind the prototype", () => {
  assert.match(src, /setStatus\(r, \{ kind: "error", text, noAi: feature\("no_ai_continue"\) \}\)/);
  assert.match(src, /if \(row\.status\.noAi\) box\.append\(noAiButton\(/);
});

test("Continue without AI: no AI until Add words closes, and those cards filled in again", () => {
  assert.match(src, /let skipAi = false;/);
  assert.match(src, /const aiReady = \(\) => [^\n]*&& !skipAi;/, "the AI isn't asked again");
  const at = src.indexOf("function noAiButton(");
  const body = src.slice(at, src.indexOf("\n  }\n", at));
  assert.match(body, /t\("Continue without AI"\)/);
  assert.match(body, /skipAi = true;/);
  assert.match(body, /rows\.filter\(\(r\) => r\.status && r\.status\.noAi\)/);
  assert.match(body, /await fill\(waiting\)/);
});

test("Always do this: kept on this device, and goes on without asking", () => {
  assert.match(src, /const ALWAYS_FREE_KEY = "tk_ai_fallback";/);
  assert.match(src, /if \(feature\("no_ai_continue"\) && alwaysFree\(\)\) \{ skipAi = true; withoutAi\.push\(\.\.\.group\); return; \}/);
  assert.match(src, /if \(withoutAi\.length\) \{\s+paintOptions\(\);\s+await fill\(withoutAi\);/);
  assert.match(src, /cb-askfirst/, "a way to undo it");
});

test("released for everyone (the owner, 2026-12-10)", async () => {
  const { PROTOTYPES } = await import("../../web/js/prototype.js");
  assert.equal(PROTOTYPES.no_ai_continue.released, true);
});
