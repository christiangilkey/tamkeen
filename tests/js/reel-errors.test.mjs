// Run with: node --test tests/js/
// "Instagram won't play that reel any more" showed on many reels that were fine (the owner, 2026-12-14). Two causes:
// reels with a song from Instagram's music library have no video on their official embed page (Instagram marks them
// copyright_blocked and plays them only on its own site or app), and a slow phone took longer than the 12 seconds the
// embed page was given. Both were called broken and skipped. Now only Instagram's own "may be broken" page is.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { reelErrorStep } from "../../web/js/reelerror.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

// reel-embed.js runs inside Instagram's page; its reelKind is set on `window` before it checks where it is.
function embedKind() {
  const window = { top: {} };
  new Function("window", "document", read("web/js/reel-embed.js"))(window, {});
  return window.__tkReelKind;
}
const kind = embedKind();
// What a music reel's embed page carries (seen 2026-12-14 on a public reel, in Chromium and WebKit): its details, no file.
const MUSIC = String.raw`{"contextJSON":"{\"context\":{\"media\":{\"is_video\":true,\"copyright_blocked\":true}}}"}`;
const NORMAL = String.raw`{"contextJSON":"{\"context\":{\"media\":{\"is_video\":true,\"video_url\":\"https://x\"}}}"}`;

test("the embed page: a video is fine, Instagram's 'may be broken' page truly won't play", () => {
  assert.equal(kind({ video: true, waited: 0 }), "ok");
  assert.equal(kind({ broken: true, waited: 500 }), "novideo");
});

test("the embed page: a music reel is 'music' at once, not broken", () => {
  assert.equal(kind({ ctx: MUSIC, loaded: true, waited: 900 }), "music");
  assert.equal(kind({ ctx: MUSIC, loaded: true, waited: 60000 }), "music");
});

test("the embed page: a slow reel waits, then is 'unreachable' (tried again), never 'novideo'", () => {
  for (const waited of [3000, 12500, 20000, 39000]) {
    assert.equal(kind({ ctx: NORMAL, waited }), "", `still waiting at ${waited}`);
    assert.equal(kind({ ctx: "", loaded: false, waited }), "", `still loading at ${waited}`);
  }
  assert.equal(kind({ ctx: NORMAL, loaded: true, waited: 41000 }), "unreachable");
  assert.equal(kind({ ctx: "", loaded: false, waited: 41000 }), "unreachable");
  // A page that finished loading with nothing about a reel in it at all: won't play.
  assert.equal(kind({ ctx: "", loaded: true, waited: 16000 }), "novideo");
});

test("the player: phones try the ordinary page for music and for 'may be broken'", () => {
  assert.equal(reelErrorStep({ error: "music" }, "embed"), "page");
  assert.equal(reelErrorStep({ error: "novideo" }, "embed"), "page");
});

test("the player: on the ordinary page, only a reel the embed page called broken is skipped as broken", () => {
  assert.equal(reelErrorStep({ error: "novideo" }, "page", "novideo"), "gone");
  assert.equal(reelErrorStep({ error: "novideo" }, "page", ""), "again", "a music reel shown nothing in time: Try again");
  assert.equal(reelErrorStep({ error: "signin" }, "page"), "signin");
});

test("the player: in the web app a music reel is offered on Instagram, not skipped or called broken", () => {
  assert.equal(reelErrorStep({ error: "music", web: true }, "embed"), "music");
  assert.equal(reelErrorStep({ error: "unreachable", web: true }, "embed"), "again");
  assert.equal(reelErrorStep({ error: "novideo", web: true }, "embed"), "app"); // (age-restricted or removed: offered on Instagram, not skipped)
});

test("the player: no error, or one the reel gets over, does nothing", () => {
  for (const error of ["", "video", "blocked"]) assert.equal(reelErrorStep({ error }, "embed"), "");
  assert.equal(reelErrorStep(null, "embed"), "");
});

test("the web app: reelTrouble tells a music reel from a broken one", () => {
  const src = read("mobile/src/js/web-reels.js");
  const body = /export function reelTrouble\(info\) \{([\s\S]*?)\n\}/.exec(src)[1];
  const reelTrouble = new Function("info", body);
  assert.equal(reelTrouble(null), "novideo");
  assert.equal(reelTrouble({ video: false, src: "" }), "novideo");
  assert.equal(reelTrouble({ video: true, src: "" }), "music");
  assert.equal(reelTrouble({ video: true, src: "https://x" }), "");
});

test("the ordinary page waits longer before giving up (a slow phone)", () => {
  assert.match(read("web/js/reel-page.js"), /Date\.now\(\) - started > 25000\) error = "novideo";/);
  assert.doesNotMatch(read("web/js/reel-embed.js"), /> 12000\) error = "novideo"/);
});

// The owner, 2026-12-14: "make sure age restriction isn't blocking me from being able to see Instagram reels". Tamkeen's
// own 16+ question (onlineage.js) is for Friends and other online parts only: nothing that finds, lists or plays reels
// may read it.
test("Tamkeen's own age question never touches reels", () => {
  const files = ["web/js/pages/reels.js", "web/js/reel-page.js", "web/js/reel-embed.js", "web/js/reelerror.js",
    "mobile/src/js/web-reels.js", "web/js/libsort.js", "web/js/watched.js"];
  for (const f of files) {
    assert.doesNotMatch(read(f), /onlineage|online_from|onlineStatus|requireOnlineAge|agegate/, f);
  }
});

// Instagram's own age limit: in the web app (embed page only, signed out) an age-restricted reel looks just like a
// removed one. It is offered on Instagram, with Next, never skipped by itself or called broken.
test("web app: Instagram's \"may be broken\" page offers the reel on Instagram", () => {
  const page = read("web/js/pages/reels.js");
  assert.match(page, /step === "music" \|\| step === "app"/);
  assert.match(page, /Instagram only shows this reel in its own app\./);
  assert.match(page, /Open on Instagram/);
});
