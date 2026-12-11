// Your own video won't play: the reason, said plainly (web/js/mediaproblem.js; the owner, 2026-12-09: an MP4 in the web
// app on a work computer only said "check your connection"). The app asks Drive for the file's first bytes and these
// words come from what came back.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
const { explainMediaProblem, looksLikeMedia, videoCodec } = await import("../../web/js/mediaproblem.js");

const bytes = (...parts) => {
  const out = [];
  for (const p of parts) for (const c of typeof p === "string" ? [...p].map((ch) => ch.charCodeAt(0)) : p) out.push(c);
  return new Uint8Array(out);
};
// An MP4's start: its file-type box (which lists "avc1" among its brands whatever the video is), then its index.
const ftyp = bytes([0, 0, 0, 28], "ftypisom", [0, 0, 2, 0], "isomiso2avc1mp41");
const mp4 = (entry) => bytes(ftyp, [0, 0, 0, 40], "moov", [0, 0, 0, 32], "stsd", [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 16], entry, [0, 0, 0, 0]);

test("a file's first bytes: video or sound, or a network's page in its place", () => {
  assert.equal(looksLikeMedia(mp4("avc1")), true);
  assert.equal(looksLikeMedia(bytes([0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0])), true, "WebM, MKV");
  assert.equal(looksLikeMedia(bytes("ID3", [3, 0, 0, 0])), true, "MP3");
  assert.equal(looksLikeMedia(bytes("<!DOCTYPE html><html>Blocked by your administrator")), false);
  assert.equal(looksLikeMedia(bytes('{"error":{"code":403}}')), false);
});

test("the kind of video, from its index (not from the brands at the very start)", () => {
  assert.equal(videoCodec(mp4("hvc1")), "hevc");
  assert.equal(videoCodec(mp4("hev1")), "hevc");
  assert.equal(videoCodec(mp4("av01")), "av1");
  assert.equal(videoCodec(mp4("avc1")), "h264");
  assert.equal(videoCodec(ftyp), "", "the brands' avc1 says nothing about the video");
  assert.equal(videoCodec(bytes(ftyp, [0, 0, 0, 8], "mdat")), "", "an index at the end: not known from the start");
  assert.equal(videoCodec(new Uint8Array(0)), "");
});

test("what's said: blocked, signed out, gone, refused, a network's page, a format this browser can't play", () => {
  const blocked = explainMediaProblem({ thrown: true });
  assert.match(blocked, /network or browser settings stopped the file coming from Google Drive \(www\.googleapis\.com\)/);
  assert.match(blocked, /Work and school computers often block video downloads/);
  assert.match(explainMediaProblem({ status: 401 }), /sign-in has run out/);
  assert.match(explainMediaProblem({ status: 404 }), /isn't in your Google Drive any more/);
  assert.match(explainMediaProblem({ status: 403, type: "application/json", reason: "downloadQuotaExceeded" }), /too many downloads/);
  assert.match(explainMediaProblem({ status: 403, type: "application/json", reason: "insufficientFilePermissions" }), /refused to send this file \(insufficientFilePermissions\)/);
  assert.match(explainMediaProblem({ status: 403, type: "text/html" }), /network blocked the file/, "a 403 that isn't Google's: the network's");
  assert.match(explainMediaProblem({ status: 407, type: "text/html" }), /network blocked the file/, "a proxy asking for its own sign-in");
  assert.match(explainMediaProblem({ status: 200, type: "text/html", bytes: bytes("<html>Access denied</html>") }), /sent a page of its own in place of the file/);
  assert.match(explainMediaProblem({ status: 206, type: "video/mp4", bytes: mp4("hvc1") }, { codec: "hevc" }), /HEVC \(H\.265\), which this browser can't play/);
  // In plain words (the owner, 2026-12-10): the phone's setting, never "save it as H.264".
  for (const codec of ["hevc", "av1", "h264"]) {
    const said = explainMediaProblem({ status: 206, type: "video/mp4", bytes: mp4("hvc1") }, { codec });
    assert.match(said, /Settings > Camera > Formats > Most Compatible\) and add the video again\./);
    assert.doesNotMatch(said, /H\.264|AAC/);
  }
  assert.match(explainMediaProblem({ status: 206, type: "video/mp4", bytes: mp4("av01") }, { codec: "av1" }), /this kind of video \(AV1\)/);
  assert.match(explainMediaProblem({ status: 206, type: "video/mp4", bytes: mp4("avc1") }, { codec: "h264" }), /downloads fine from Google Drive, but this browser can't play its format/);
  assert.match(explainMediaProblem({ status: 503, type: "application/json" }), /isn't answering properly just now \(503\)/);
  assert.match(explainMediaProblem(null, { offline: true }), /You're offline/);
  assert.equal(explainMediaProblem(null), "", "nothing found: the player's usual line");
});

test("wiring: the player asks for the reason when your own video fails; each version answers", () => {
  const wait = src("../../web/js/components/mediawait.js");
  assert.match(wait, /if \(bad && explain && !asked\) \{/, "asked once a failure");
  assert.match(wait, /const say = bad \? reason \|\| \(looking \? t\("Couldn't load it\. Finding out why…"\) : errorText\)/,
    "the reason; while it's looked for, says so; else the usual line");
  // The usual line guesses nothing (the owner was signed in when it told him to check that, 2026-12-09).
  const player = src("../../web/js/pages/player.js");
  assert.doesNotMatch(player, /that you're signed in/);
  assert.match(player, /t\("Couldn't load the video\. Press Try again, or play it on your phone\."\)/);
  assert.match(wait, /function again\(\) \{\n    clearTimeout\(slowTimer\);\n    reason = "";\n    asked = false;/, "Try again starts over");
  assert.match(src("../../web/js/pages/player.js"), /explain: \(\) => mediaProblem\(id\)/);
  assert.match(src("../../web/js/app.js"), /export async function mediaProblem\(\) \{ return ""; \}/, "the computer plays its own copy");
  const phone = src("../../mobile/src/js/app.js");
  assert.match(phone, /export async function mediaProblem\(uid\) \{/);
  assert.match(phone, /try \{ res = await get\("bytes=0-65535"\); \} catch \{ return explainMediaProblem\(\{ thrown: true \}\); \}/);
  assert.match(phone, /get\("bytes=-2097152"\)/, "an MP4 whose index is at its end: its kind of video read from there");
  assert.ok(src("../../mobile/scripts/build-www.mjs").includes(`"js/mediaproblem.js"`), "the phones and web app carry it");
});
