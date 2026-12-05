// Run with: node --test tests/js/
// Adding a reel on the phone or in the web app (mobile/src/js/reels-phone.js) never sits for ever: each step says what it
// is doing, moves a bar with a time estimate, has its own time limit and can be cancelled (the owner, 2026-12-04: "This
// link add feature just gets stuck and there is no progeess bar"). The file needs a phone or a browser to load, so its
// pure pieces are taken from its source, as reels-phone-retry.test.mjs does.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const SOURCE = read("mobile/src/js/reels-phone.js");
const PAGE = read("web/js/pages/reels.js");

function pieces() {
  const take = (re) => re.exec(SOURCE)[0].replace(/^export /, "");
  const code = [
    take(/const GUESSED_SPEED = \{[^}]+\};/),
    take(/export function leftText\(seconds\) \{[\s\S]*?\n\}/),
    take(/export function writingSeconds\(seconds[\s\S]*?\n\}/),
    take(/export const writingLimit = [^\n]+/),
    `const NOT_OUTSIDE = ${/const NOT_OUTSIDE = ("[^"]+");/.exec(SOURCE)[1]};`,
    take(/export function canRetry\(why\) \{[\s\S]*?\n\}/),
  ].join("\n");
  return new Function("localSpeed", "localTier", `${code}; return { leftText, writingSeconds, writingLimit, canRetry };`)(() => 0, () => "");
}

test("the time left is said plainly", () => {
  const { leftText } = pieces();
  assert.equal(leftText(0), "");
  assert.equal(leftText(20), "less than a minute left");
  assert.equal(leftText(75), "about 1 min left");
  assert.equal(leftText(200), "about 3 min left");
});

test("writing a reel down here is expected from this device's measured speed, else a guess for the model's size", () => {
  const { writingSeconds, writingLimit } = pieces();
  assert.equal(writingSeconds(30, 1.5, "turbo"), 20, "measured: 30 s of speech at 1.5 times real time");
  assert.equal(writingSeconds(30, 0, "small-cpu"), 120, "not measured yet: the guess for Better on a phone's processor");
  assert.equal(writingSeconds(30, 0, "base"), 30);
  assert.equal(writingSeconds(1, 2, "base"), 3, "never under 3 s");
  // The limit: four times the estimate and a minute, never under 2 minutes or over 15.
  assert.equal(writingLimit(30, 1.5, "turbo"), 140);
  assert.equal(writingLimit(10, 5, "turbo"), 120);
  assert.equal(writingLimit(240, 0.1, "small-cpu"), 900);
});

test("a step that ran out of time on this device, a provider that didn't answer, or a reel the web can't have is not tried again", () => {
  const { canRetry } = pieces();
  for (const why of ["writing it down took too long on this device. A smaller size of the listening model (Settings → Listening & transcripts) is quicker",
    "the listening model took too long to start on this device. Try again, or choose a smaller size in Settings → Listening & transcripts",
    "its sound took too long to read on this device", "Groq didn't answer within 3 minutes. Try again later",
    "Instagram doesn't show this reel publicly", "Instagram doesn't show this reel publicly (it may be private or removed)",
    "it only plays for people signed in to Instagram (most reels with a song from Instagram's music library), so it can only be added in the Tamkeen app"]) {
    assert.equal(canRetry(why), false, why);
  }
  for (const why of ["the video took too long to download", "Instagram didn't answer in time", "Couldn't reach Instagram. Check your connection",
    "took over 15 minutes"]) {
    assert.equal(canRetry(why), true, why);
  }
});

test("every step has its own time limit; the model is stopped when one passes or Stop is pressed", () => {
  for (const name of ["INFO_SECONDS", "DOWNLOAD_SECONDS", "DECODE_SECONDS", "MODEL_SECONDS", "PROVIDER_SECONDS"]) {
    assert.match(SOURCE, new RegExp(`const ${name} = \\d+;`), name);
  }
  assert.match(SOURCE, /bounded\(ig\.ask\("info", \{ code \}\), INFO_SECONDS,/, "asking Instagram");
  assert.match(SOURCE, /bounded\(fetchWholeB64\(url\), DOWNLOAD_SECONDS\)/, "each download");
  assert.match(SOURCE, /bounded\(decodeTo16k\(new Blob\(\[b64ToBytes\(file\.b64\)\], \{ type: file\.type \}\)\), DECODE_SECONDS,/, "reading the sound");
  assert.match(SOURCE, /bounded\(loadTier\(tier,[\s\S]*?MODEL_SECONDS,/, "starting the listening model");
  assert.match(SOURCE, /bounded\(transcribeLocal\(samples, study0\), writingLimit\(length\),/, "writing it down here");
  assert.match(SOURCE, /bounded\(postAudio\(cfg, f, job\), PROVIDER_SECONDS,/, "the provider's answer");
  assert.match(SOURCE, /if \(e instanceof TookTooLong \|\| e instanceof Stopped\) stopLocal\(e\.message\);/, "a busy model is ended");
  assert.match(read("web/js/localstt.js"), /export function stopLocal\(message = "Stopped\."\) \{ if \(worker\) workerLost\(message\); \}/);
});

test("the status carries a bar (0-100) and the time left; one reel ends with what happened to it, in full", () => {
  assert.match(SOURCE, /bar: Math\.max\(0, Math\.min\(99, Math\.round\(100 \* fraction\)\)\), left/);
  assert.match(SOURCE, /reelLine = list\.length === 1 \? "Adding the reel"/);
  assert.match(SOURCE, /`Couldn't add the reel: \$\{why \|\| "it didn't work"\}\.`/);
  assert.match(SOURCE, /The reel wasn't added\./);
  // The page draws the bar while busy, with a Cancel in place of Add, and says a failure in the danger colour.
  assert.match(PAGE, /\$\{busy && st\.bar != null \? reelBar\(st\) : ""\}/);
  assert.match(PAGE, /<button type="button" id="reel-cancel" \$\{busy \? "" : "hidden"\}>Cancel<\/button>/);
  assert.match(PAGE, /api\("\/reels\/cancel", \{ method: "POST" \}\)\.then\(onStatus\)/);
  assert.match(PAGE, /classList\.toggle\("reel-failed", !busy && st\.state === "error"\)/);
  assert.match(read("web/css/reels.css"), /#reel-status\.reel-failed \{ color: var\(--danger\); \}/);
});

test("when nothing here can write reels down, every message names both ways and where to choose", () => {
  assert.match(SOURCE, /export const NOT_SET_UP = "Choose how reels are written down first, in Settings → Listening & transcripts: “This device” "/);
  assert.match(SOURCE, /if \(!hereOn\(\)\) throw new Error\(NOT_SET_UP\);/);
  const messages = PAGE.match(/<strong>This device<\/strong>[\s\S]{0,200}?<strong>A cloud provider<\/strong>/g) || [];
  assert.equal(messages.length, 2, "the phone app's card and the web app's card");
  assert.ok(!/Turn on <a href="#\/settings\?s=listening&show=who">Cloud transcription in Settings<\/a>/.test(PAGE), "no message names only the cloud");
  assert.match(read("web/js/fixes.js"), /Turn on cloud transcription in Settings\|Choose how reels are written down first/);
});

test("prototype reel_share: a reel shared to the installed web app is added on the Reels page, not imported as a page", async () => {
  const { PROTOTYPES } = await import("../../web/js/prototype.js");
  assert.equal(PROTOTYPES.reel_share.released, false);
  const imp = read("mobile/src/js/web-import.js");
  assert.match(imp, /if \(feature\("reel_share"\) && \/\(\^\|\\\.\)instagram\\\.com\$\/i\.test\(hostOf\(url\)\) && reelCode\(url\)\) \{ await addSharedReel\(reelCode\(url\)\); return; \}/);
  assert.match(imp, /api\("\/reels\/saved\/send", \{ method: "POST", body: \{ codes: \[code\] \} \}\)/);
  assert.match(PAGE, /feature\("reel_share"\)\s*\? " Or, with Tamkeen installed/);
});
