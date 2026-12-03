// Run with: node --test tests/js/
// Netflix's subtitles as the browser extension now catches them (2026-12): WebVTT besides TTML, telling a
// subtitle file from anything else Netflix's page downloads, and the title's list of subtitles from
// Netflix's manifest in both known shapes (before and after June 2026).
import { test } from "node:test";
import assert from "node:assert/strict";
import { captionLines, looksLikeSubtitles, manifestTracks, parseSubtitles, parseVtt, TEXT_PROFILES, tracksToFetch } from "../../web/js/netflix-ttml.js";

const VTT = `WEBVTT

NOTE made by hand

1
00:00:01.500 --> 00:00:03.000 position:50% align:middle
<c.bg_transparent>‏- مرحبا</c>
<c.bg_transparent>- أهلا [موسيقى]</c>

2
00:00:04.000 --> 00:00:05.250
&lrm;كيف حالك؟

00:01:02.000 --> 00:01:03.000
<i>Fine</i> &amp; you?
`;

test("WebVTT: times, styling tags, speaker dashes, sound labels and invisible marks", () => {
  const { lang, cues } = parseVtt(VTT);
  assert.equal(lang, "");
  assert.deepEqual(cues, [[1.5, 3, "مرحبا أهلا"], [4, 5.25, "كيف حالك؟"], [62, 63, "Fine & you?"]]);
  assert.throws(() => parseVtt("<tt></tt>"), /isn't a subtitle file/);
  const lines = captionLines(cues);
  assert.equal(lines.length, 3);
  assert.equal(lines[0].words.length, 2);
});

test("any of Netflix's subtitle files reads the same way", () => {
  const ttml = `<?xml version="1.0" encoding="UTF-8"?><tt xmlns="http://www.w3.org/ns/ttml" xmlns:ttp="http://www.w3.org/ns/ttml#parameter"
    ttp:tickRate="10000000" xml:lang="ar-LB"><body><div><p begin="15000000t" end="30000000t">مرحبا<br/>يا صديقي</p></div></body></tt>`;
  assert.deepEqual(parseSubtitles(ttml), { lang: "ar-LB", cues: [[1.5, 3, "مرحبا يا صديقي"]] });
  assert.equal(parseSubtitles("﻿" + VTT).cues.length, 3);
});

test("a subtitle file is told apart from the rest of what Netflix's page downloads", () => {
  assert.ok(looksLikeSubtitles(VTT));
  assert.ok(looksLikeSubtitles(`﻿  <?xml version="1.0"?>\n<tt xmlns="http://www.w3.org/ns/ttml">`));
  assert.ok(looksLikeSubtitles(`<tt:tt xmlns:tt="http://www.w3.org/ns/ttml">`));
  assert.ok(!looksLikeSubtitles(`<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg"></svg>`), "pictures");
  assert.ok(!looksLikeSubtitles(`{"result": {}}`), "Netflix's answers");
  assert.ok(!looksLikeSubtitles("\u0000\u0000\u0000\u0018ftypmp42"), "video pieces");
  assert.ok(!looksLikeSubtitles(""));
});

const HOST = "https://ipv4-c001-xyz001-ix.1.oca.nflxvideo.net";

test("Netflix's manifest since June 2026 (textTracks, downloadables, urls): only the ready tracks have an address", () => {
  const manifest = { result: { movieId: 81946364, textTracks: [
    { id: "T:ar-LB", language: "ar-LB", languageDescription: "Arabic (Lebanon)", trackType: "PRIMARY", rawTrackType: "subtitles", hydrated: true,
      isNoneTrack: false, isForcedNarrative: false,
      downloadables: { "nflx-cmisc": { urls: [{ cdnId: 1, url: `${HOST}/?o=pics` }] }, "imsc1.1": { urls: [{ cdnId: 1, url: `${HOST}/?o=ar-imsc` }] },
        "dfxp-ls-sdh": { urls: [{ cdnId: 1, url: `${HOST}/?o=ar-dfxp` }] } } },
    { id: "T:ar", language: "ar", languageDescription: "Arabic", trackType: "PRIMARY", rawTrackType: "subtitles", hydrated: false, downloadables: {} },
    { id: "T:en", language: "en", languageDescription: "English [CC]", trackType: "ASSISTIVE", rawTrackType: "closedcaptions", hydrated: true,
      downloadables: { "webvtt-lssdh-ios8": { urls: [{ cdnId: 1, url: `${HOST}/?o=en-vtt` }] } } },
    { id: "T:ar-f", language: "ar", languageDescription: "Arabic (forced)", isForcedNarrative: true, hydrated: true,
      downloadables: { "dfxp-ls-sdh": { urls: [{ url: `${HOST}/?o=forced` }] } } },
    { id: "T:off", language: "ar-LB", languageDescription: "Off", isNoneTrack: true, downloadables: {} },
    { id: "T:ja", language: "ja", languageDescription: "Japanese", hydrated: true, downloadables: { "nflx-cmisc": { urls: [{ url: `${HOST}/?o=ja-pics` }] } } },
    { id: "T:evil", language: "ar", languageDescription: "Arabic", hydrated: true, downloadables: { "dfxp-ls-sdh": { urls: [{ url: "https://evil.example/x" }] } } },
  ] } };
  const got = manifestTracks(manifest);
  assert.equal(got.movieId, "81946364");
  const by = Object.fromEntries(got.tracks.map((t) => [t.id, t]));
  assert.deepEqual([by["T:ar-LB"].url, by["T:ar-LB"].profile], [`${HOST}/?o=ar-imsc`, "imsc1.1"], "a text format, never the pictures");
  assert.deepEqual([by["T:ar"].url, by["T:ar"].hydrated], ["", false], "not ready yet: no address");
  assert.deepEqual([by["T:en"].url, by["T:en"].cc, by["T:en"].name], [`${HOST}/?o=en-vtt`, true, "English [CC]"]);
  assert.equal(by["T:ja"].image, true, "only pictures");
  assert.equal(by["T:evil"].url, "", "addresses only on Netflix's own servers");
  assert.deepEqual(tracksToFetch(got.tracks, ["ar"]).map((t) => t.id), ["T:ar-LB"], "Arabic, ready, not forced or Off");
  assert.deepEqual(tracksToFetch(got.tracks, ["en", "ja"]).map((t) => t.id), ["T:en"]);
  assert.deepEqual(tracksToFetch(got.tracks, [""]), []);
});

test("Netflix's older manifest (timedtexttracks, ttDownloadables, downloadUrls, new_track_id)", () => {
  const got = manifestTracks({ result: { movieId: "80002001", timedtexttracks: [
    { new_track_id: "N1", language: "es", languageDescription: "Spanish", rawTrackType: "subtitles", trackType: "PRIMARY",
      ttDownloadables: { "dfxp-ls-sdh": { downloadUrls: { 12: `${HOST}/?o=es` } }, simplesdh: { downloadUrls: { 12: `${HOST}/?o=es-simple` } } } },
  ] } });
  assert.deepEqual(got.tracks.map((t) => [t.id, t.bcp47, t.url, t.profile, t.hydrated]), [["N1", "es", `${HOST}/?o=es`, "dfxp-ls-sdh", true]]);
  assert.equal(manifestTracks({ result: { movieId: 1 } }), null, "not a manifest");
  assert.equal(manifestTracks(null), null);
  assert.deepEqual(TEXT_PROFILES.includes("nflx-cmisc"), false);
});
