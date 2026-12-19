// The browser extension says what went wrong (extension/src/js/ext/stuck.js): which step it is stuck at,
// after how long, and that "Copy details" never carries a title, an account or an address.
import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

// (in the built extension js/ holds web/js too: ../i18n.js is the web app's)
registerHooks({ resolve(spec, ctx, next) {
  return spec === "../i18n.js" && /ext\/stuck\.js$/.test(ctx.parentURL || "")
    ? next(new URL("../../web/js/i18n.js", import.meta.url).href, ctx) : next(spec, ctx);
} });
const { browserName, detailsText, errorCode, netflixStep, playedClock, stepClock, stuckText } =
  await import("../../extension/src/js/ext/stuck.js");

const WATCH = { page: "watch", video: true, subs: { status: "chosen" } };
const WANT = { off: false, image: false };

test("the step Netflix's bar is waiting at", () => {
  assert.equal(netflixStep(null, 0, null), "player");
  assert.equal(netflixStep({ page: "browse" }, 0, null), "player");
  assert.equal(netflixStep({ ...WATCH, video: false }, 0, WANT), "video");
  assert.equal(netflixStep(WATCH, 0, WANT), "subtitles");
  assert.equal(netflixStep({ ...WATCH, subs: { status: "waiting" } }, 0, null), "subtitles", "still switching");
  assert.equal(netflixStep(WATCH, 20, WANT), "", "it has the lines");
  assert.equal(netflixStep({ ...WATCH, video: false }, 20, WANT), "");
  for (const want of [{ off: true }, { off: false, image: true }]) assert.equal(netflixStep(WATCH, 0, want), "", "has its own message");
  assert.equal(netflixStep({ ...WATCH, subs: { status: "none" } }, 0, null), "");
  assert.equal(netflixStep({ ...WATCH, error: "M7111" }, 0, WANT), "");
  assert.equal(netflixStep({ ...WATCH, prompt: "x" }, 0, WANT), "");
  for (const s of ["player", "video", "subtitles"]) assert.match(stuckText(s, "Arabic"), /reload/i, "says what to do next");
});

test("a step's time starts again when the step changes", () => {
  const c = stepClock();
  assert.equal(c.at("player", 1000), 0);
  assert.equal(c.at("player", 21000), 20000);
  assert.equal(c.at("subtitles", 22000), 0);
  assert.equal(c.at("", 90000), 0);
  assert.equal(c.at("", 99000), 0);
});

test("only film really played counts", () => {
  const c = playedClock();
  for (const s of [10, 11, 12]) c.see(s, false);
  assert.equal(c.seconds, 2);
  c.see(600, false); // a jump
  c.see(601, true);  // paused
  c.see(300, false); // back
  c.see(NaN, false);
  c.see(301, false);
  assert.equal(c.seconds, 2);
  c.reset();
  assert.equal(c.seconds, 0);
});

test("details: the browser and an error's code, never the words around it", () => {
  assert.equal(browserName("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/149.0.0.0 Safari/537.36 Edg/149.0.0.0"), "Edge 149 on Windows");
  assert.equal(browserName("Mozilla/5.0 (X11; CrOS x86_64 1) Chrome/148.0.0.0 Safari/537.36"), "Chrome 148 on ChromeOS");
  assert.equal(browserName(""), "another browser");
  assert.equal(errorCode("Whoops, something went wrong. M7111-1331-5059"), "M7111-1331-5059");
  assert.equal(errorCode("Too many people are using Sam's account"), "");
});

test("details: a title, a name, an address or a token can't get in", () => {
  const secret = "The Secret Show sam@example.com https://www.netflix.com/watch/80001001?token=abc";
  const text = detailsText({ version: "0.99.0", byHand: true, ua: secret, site: secret, step: "subtitles", learning: "ar",
    error: secret, facts: { Player: true, Lines: 0, Status: "waiting" } });
  assert.doesNotMatch(text, /Secret|sam|example|netflix\.com|80001001|token/i);
  for (const line of ["Tamkeen extension 0.99.0 (added by hand)", "Stuck at: subtitles", "Learning: ar", "Player: yes", "Lines: 0", "Status: waiting"]) {
    assert.ok(text.split("\n").includes(line), line);
  }
});
