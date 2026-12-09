// Run with: node --test tests/js/
// Paste YouTube's transcript (prototype yt_paste, ytpaste.js): when YouTube won't share a video's captions with the web
// app, a learner on a computer copies the transcript from YouTube's own page and pastes it. What is pasted is read the
// way YouTube's transcript panel copies (checked on youtube.com, 2026-12-09), and a Share → Tamkeen of a YouTube link
// opens the video, not the article importer.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MIN_WORDS, timeOf, transcriptLines } from "../../web/js/ytpaste.js";
import { blockedOffer } from "../../web/js/ytblocked.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

// A copy of the panel as it comes from youtube.com: its own words, a chapter title, and per line the time, the label
// only screen readers see ("1 minute, 1 second"), then the words.
const PANEL = [
  "In this video", "Chapters", "Transcript", "Search transcript",
  "Chapter 1: The creativity crisis",
  "0:27", "27 seconds", "مرحبا بكم في حلقة جديدة من البرنامج",
  "0:35", "35 seconds", "اليوم نتحدث عن الكلاب في الشوارع",
  "1:00", "1 minute", "كيف تعيش الكلاب معنا منذ آلاف السنين",
  "Chapter 2: Why",
  "1:01", "1 minute, 1 second", "وماذا يمكن أن نفعل",
  "1:02:03", "1 hour, 2 minutes, 3 seconds", "هذه هي النهاية",
  "Sync to video time",
].join("\n");

test("times: m:ss and h:mm:ss, nothing else", () => {
  assert.equal(timeOf("0:00"), 0);
  assert.equal(timeOf("1:01"), 61);
  assert.equal(timeOf("1:02:03"), 3723);
  assert.ok(Number.isNaN(timeOf("1:75")));
  assert.ok(Number.isNaN(timeOf("hello")));
  assert.ok(Number.isNaN(timeOf("2024")));
});

test("YouTube's panel, as copied: its times kept, its labels, chapters and own words left out", () => {
  const r = transcriptLines(PANEL, { duration: 3730, study: "ar" });
  assert.equal(r.problem, "");
  assert.equal(r.timed, true);
  assert.equal(r.language, "ar");
  assert.deepEqual(r.lines.map((l) => [l.start, l.text]), [
    [27, "مرحبا بكم في حلقة جديدة من البرنامج"],
    [35, "اليوم نتحدث عن الكلاب في الشوارع"],
    [60, "كيف تعيش الكلاب معنا منذ آلاف السنين"],
    [61, "وماذا يمكن أن نفعل"],
    [3723, "هذه هي النهاية"],
  ]);
  for (const l of r.lines) {
    assert.ok(l.end > l.start, "each line takes some time");
    assert.ok(l.words.length && l.words[0][0] === l.start, "its words start with it");
    assert.ok(l.words.at(-1)[1] <= l.end + 1e-6, "and end in it");
  }
  // A pause stays a pause (the words don't crawl along it), and nothing runs past the video's end.
  assert.ok(r.lines[2].end <= 61);
  assert.ok(r.lines[3].end < 3723 && r.lines[3].end - r.lines[3].start < 30);
  assert.ok(r.lines.at(-1).end <= 3730);
});

test("a line that starts with a number is not taken for the time's label", () => {
  const r = transcriptLines("0:05\n5 seconds\n5 dogs were found in the street today\n0:09\n9 seconds\nand 9 cats as well, all of them hungry", { study: "en" });
  assert.deepEqual(r.lines.map((l) => l.text), ["5 dogs were found in the street today", "and 9 cats as well, all of them hungry"]);
});

test("times on the same line as the words (older copies) are read too", () => {
  const r = transcriptLines("0:00 hola a todos y bienvenidos\n0:04 hoy vamos a hablar de perros", { study: "es" });
  assert.equal(r.timed, true);
  assert.deepEqual(r.lines.map((l) => [l.start, l.text]), [[0, "hola a todos y bienvenidos"], [4, "hoy vamos a hablar de perros"]]);
});

test("no times: phrases spread over the video's length", () => {
  const text = "Bonjour à tous. Aujourd'hui nous parlons des chiens des rues et de leur histoire avec nous depuis des milliers d'années, une longue histoire vraiment.";
  const r = transcriptLines(text, { duration: 120, study: "fr" });
  assert.equal(r.timed, false);
  assert.equal(r.problem, "");
  assert.equal(r.lines[0].text, "Bonjour à tous.");
  assert.ok(r.lines.every((l) => l.words.length <= 14), "at most 14 words a line");
  assert.equal(r.lines[0].start, 0);
  assert.equal(r.lines.at(-1).end, 120);
  for (let i = 1; i < r.lines.length; i++) assert.equal(r.lines[i].start, r.lines[i - 1].end);
});

test("what can't make a lesson says why", () => {
  assert.equal(transcriptLines("", { study: "ar" }).problem, "empty");
  assert.equal(transcriptLines("Transcript\nSync to video time", { study: "ar" }).problem, "empty");
  assert.equal(transcriptLines("0:00\n0 seconds\nمرحبا", { study: "ar" }).problem, "short");
  assert.ok(MIN_WORDS > 1);
  // An English transcript for someone learning Arabic (YouTube shows the video's own captions; some have no Arabic).
  const en = transcriptLines("0:00\n0 seconds\nHello my dear viewers and welcome to a new episode of the show", { study: "ar" });
  assert.equal(en.problem, "language");
  assert.equal(en.language, "en");
});

test("the offer in the web app: pasting first on a computer, a short message on a phone", () => {
  const pick = (o) => ({ primary: o.primary, secondary: o.secondary });
  assert.deepEqual(pick(blockedOffer({ web: true, paste: true, hasKey: false, seconds: 600 })), { primary: "paste", secondary: null });
  assert.deepEqual(pick(blockedOffer({ web: true, paste: true, hasKey: true, seconds: 600 })), { primary: "paste", secondary: "gemini" });
  // Pasting has no length limit; Gemini's hour still holds.
  assert.deepEqual(pick(blockedOffer({ web: true, paste: true, hasKey: true, seconds: 7200, maxSeconds: 3600 })), { primary: "paste", secondary: null });
  assert.match(blockedOffer({ web: true, paste: true }).text, /paste it here/);
  assert.match(blockedOffer({ web: true, paste: true }).text, /doesn't try to get around/);
  const phone = blockedOffer({ web: true, phone: true, hasKey: false, seconds: 600 });
  assert.ok(phone.text.length < blockedOffer({ web: true }).text.length, "shorter than before");
  assert.doesNotMatch(phone.text, /paste|transcript/i, "no pasting on a phone");
  // An installed app ignores both.
  assert.equal(blockedOffer({ web: false, paste: true, hasKey: true }).primary, "gemini");
});

test("a prototype, on a computer only, and kept as YouTube's own captions", () => {
  assert.equal(PROTOTYPES.yt_paste.released, false);
  const yt = read("web/js/youtube.js");
  assert.match(yt, /blocked && web && !phone && feature\("yt_paste"\)/);
  assert.match(yt, /kind: "manual"/);
  const popup = read("web/js/components/geminicaptions.js");
  assert.match(popup, /Paste YouTube's transcript/);
  assert.match(popup, /youtube\.com\/watch\?v=\$\{encodeURIComponent\(video\.videoId\)\}/, "opens the video on YouTube's own page");
  // The phone and web builds copy web/js files by name: a missing one stops the popup from opening at all.
  assert.match(read("mobile/scripts/build-www.mjs"), /"js\/ytpaste\.js"/);
});

test("Share → Tamkeen with a YouTube link opens the video, not the article importer", () => {
  const imp = read("mobile/src/js/web-import.js");
  const shared = imp.slice(imp.indexOf("export async function importShared"), imp.indexOf("export async function openSharedYouTube"));
  assert.ok(shared.indexOf("isYouTubeAddress(url)") > 0 && shared.indexOf("isYouTubeAddress(url)") < shared.indexOf("await importAddress(url)"));
  assert.match(imp, /watchVideo\(id, null, \{ beforeOffer: done \}\)/);
  assert.match(imp, /#\/youtube\?u=/, "a channel's link opens its videos");
});
