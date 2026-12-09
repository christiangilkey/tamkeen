// The owner, 2026-12-07: a student opened the web app in Chrome, went to YouTube, tapped a video, and it "just said
// getting captions popup and did nothing". YouTube refuses the web app's go-between for some videos; the list then
// shows the "This needs the Tamkeen app" popup, which after Dismiss keeps quiet for 20 s (fixes.js QUIET_MS), so the
// next refused video showed "Getting captions…" and then nothing at all. And no request to YouTube had a time limit.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { QUIET_MS, fixGate } from "../../web/js/fixes.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("a popup kept quiet after Dismiss is skipped: the caller is told, so it can still say something", () => {
  const gate = fixGate();
  assert.equal(gate.ask("getapp", 0), "show");
  gate.closed("getapp", "dismissed", 1000);
  assert.equal(gate.ask("getapp", 1000 + QUIET_MS - 1), "skip", "quiet for a while after Dismiss");
  assert.equal(gate.ask("getapp", 1000 + QUIET_MS + 1), "show");
  const fixit = read("web/js/components/fixit.js");
  assert.match(fixit, /const verdict = gate\.ask\(cause, Date\.now\(\), item\);\s+if \(verdict === "show"\) show\(item\);\s+else if \(verdict === "skip" && typeof opts\.onSkip === "function"\) opts\.onSkip\(\);/);
});

test("the web app's YouTube list: a refused video always says so, and other failures are said plainly", () => {
  const src = read("mobile/src/js/web-youtube.js");
  // (since 2026-12-08 a refused video ("confirm you're not a bot") opens the shared Gemini/app popup from youtube.js
  // importVideo, which no quiet time holds back: it shows on every tap; tests/js/ytblocked.test.mjs)
  const yt = read("web/js/youtube.js");
  assert.match(yt, /e\.code === "blocked"/);
  assert.doesNotMatch(yt.slice(yt.indexOf("export async function importVideo(")), /offerFix\(/, "not a fix popup, so never kept quiet");
  assert.match(src, /if \(!e\.quiet\) toast\(e\.message \|\| "Couldn't open this video\.", \{ error: true, fix: false \}\);/);
  assert.match(src, /card\.disabled = false;/, "the card can be tapped again");
});

test("every request to YouTube from the web app has a time limit, and says so when it runs out", () => {
  const app = read("mobile/src/js/app.js");
  assert.match(app, /export const YT_WAIT_MS = 20000;/);
  const yt = app.slice(app.indexOf("export async function ytRequest("), app.indexOf("if (!isNative) throw new Error(\"Adding YouTube videos"));
  assert.match(yt, /setTimeout\(\(\) => stop\.abort\(\), YT_WAIT_MS\)/);
  assert.match(yt, /signal: stop \? stop\.signal : undefined/);
  assert.match(yt, /throw new Error\("YouTube took too long to answer\. Try again in a minute\."\)/);
  assert.match(yt, /clearTimeout\(timer\);/);
});
