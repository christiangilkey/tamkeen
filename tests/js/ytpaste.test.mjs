// Run with: node --test tests/js/
// Paste YouTube's transcript (prototype yt_paste, ytpaste.js): when YouTube won't share a video's captions with the web
// app, a learner on a computer copies the transcript from YouTube's own page and pastes it (since 2026-12-10 the whole
// page: Ctrl+A, Ctrl+C, and Tamkeen picks the transcript out). What is pasted is read the
// way YouTube's transcript panel copies (checked on youtube.com, 2026-12-09), and a Share → Tamkeen of a YouTube link
// opens the video, not the article importer.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MIN_WORDS, htmlRows, timeOf, transcriptLines } from "../../web/js/ytpaste.js";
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

// The whole watch page copied with Ctrl+A, Ctrl+C (the owner, 2026-12-10: fewer clicks), as a real copy in Edge comes
// (checked 2026-12-10): as plain text each transcript line runs its time, its spoken label and its words together;
// around it, the title, the description (with its own chapter times), other videos with their lengths, an advert.
const PAGE = [
  "Skip navigation", "Sign in", "قصة الكلاب في المدينة | برنامج", "Subscribe", "25,174,091 views  Jan 6, 2007",
  "0:00 Intro", "1:00 Why dogs", "Show transcript", "In this video", "Chapters", "Transcript", "Search transcript",
  "Chapter 1: Introduction",
  "0:000 secondsمرحبا بكم في حلقة جديدة من البرنامج",
  "0:2727 secondsاليوم نتحدث عن الكلاب في الشوارع",
  "1:001 minuteكيف تعيش الكلاب معنا منذ آلاف السنين",
  "Chapter 2: Why",
  "1:011 minute, 1 secondوماذا يمكن أن نفعل",
  "1:111 minute, 11 seconds(ضحك) هذا سؤال صعب",
  "2:272 minutes, 27 secondsلكن الجواب بسيط",
  "3:273 minutes, 27 secondsنحن نحب الكلاب",
  "1:02:031 hour, 2 minutes, 3 seconds12 كلبا في كل شارع",
  "39:49", "Be Braggalicious: Why Bragging Helps", "Sponsored",
  "17:55", "Bring on the learning revolution!", "TED", "794K", "11y ago",
].join("\n");
const PAGE_LINES = [
  [0, "مرحبا بكم في حلقة جديدة من البرنامج"], [27, "اليوم نتحدث عن الكلاب في الشوارع"],
  [60, "كيف تعيش الكلاب معنا منذ آلاف السنين"], [61, "وماذا يمكن أن نفعل"], [71, "(ضحك) هذا سؤال صعب"],
  [147, "لكن الجواب بسيط"], [207, "نحن نحب الكلاب"], [3723, "12 كلبا في كل شارع"],
];
// The same page as the copy's HTML: each line's time, label and words in elements of their own.
const seg = (t, label, words) => `<div><macro-markers-panel-item-view-model role="button"><transcript-segment-view-model>`
  + `<div aria-hidden="true" class="ytwTranscriptSegmentViewModelTimestamp">${t}</div>`
  + `<div class="ytwTranscriptSegmentViewModelTimestampA11yLabel">${label}</div>`
  + `<span class="ytAttributedStringHost" role="text">${words}</span></transcript-segment-view-model></macro-markers-panel-item-view-model></div>`;
const PAGE_HTML = `<html><body><style>.x{color:red}</style><h1><span>قصة الكلاب في المدينة | برنامج</span></h1>`
  + `<div id="description"><a href="/watch?v=Rjw1319nwrQ&amp;t=0s">0:00</a> Intro<br><a href="/watch?v=Rjw1319nwrQ&amp;t=60s">1:00</a> Why dogs</div>`
  + `<div>Transcript</div><div>Search transcript</div><div>Chapter 1: Introduction</div>`
  + seg("0:00", "0 seconds", "مرحبا بكم في حلقة جديدة من البرنامج")
  + seg("0:27", "27 seconds", "اليوم نتحدث عن <b>الكلاب</b> في الشوارع")
  + seg("1:00", "1 minute", "كيف تعيش الكلاب معنا منذ آلاف السنين")
  + `<div>Chapter 2: Why</div>`
  + seg("1:01", "1 minute, 1 second", "وماذا يمكن أن نفعل")
  + seg("1:11", "1 minute, 11 seconds", "(ضحك) هذا سؤال صعب")
  + seg("2:27", "2 minutes, 27 seconds", "لكن الجواب بسيط")
  + seg("3:27", "3 minutes, 27 seconds", "نحن نحب الكلاب")
  + seg("1:02:03", "1 hour, 2 minutes, 3 seconds", "12 كلبا في كل شارع")
  + `<div><div>39:49</div><span>Be Braggalicious: Why Bragging Helps</span><div>Sponsored</div></div>`
  + `<a href="/watch?v=abcdefghijk"><div>17:55</div><div>Bring on the learning revolution!</div></a></body></html>`;

test("the whole YouTube page copied: only the transcript is kept, from its plain text or its HTML", () => {
  for (const [how, r] of [["text", transcriptLines(PAGE, { duration: 3730, study: "ar" })],
    ["html", transcriptLines("", { duration: 3730, study: "ar", html: PAGE_HTML })],
    ["both", transcriptLines(PAGE, { duration: 3730, study: "ar", html: PAGE_HTML })]]) {
    assert.equal(r.problem, "", how);
    assert.equal(r.timed, true, how);
    assert.deepEqual(r.lines.map((l) => [l.start, l.text]), PAGE_LINES, how);
  }
});

test("labels run together with the words: the unit word is learnt from the paste, whatever the case of the words", () => {
  // Lower-case words straight after "seconds" (Spanish captions), a singular "second", words that start alike.
  const rows = [];
  const words = ["hola a todos", "hoy hablamos de perros", "son muy buenos amigos", "the end of the show is near",
    "There's a raft of research", "The second is that", "y también de gatos", "sí claro que sí"];
  const times = ["0:05", "0:15", "0:25", "1:05", "1:15", "1:25", "2:01", "3:01"];
  const labels = ["5 seconds", "15 seconds", "25 seconds", "1 minute, 5 seconds", "1 minute, 15 seconds",
    "1 minute, 25 seconds", "2 minutes, 1 second", "3 minutes, 1 second"];
  times.forEach((t, i) => rows.push(`${t}${labels[i]}${words[i]}`));
  const r = transcriptLines(rows.join("\n"), { study: "es" });
  assert.deepEqual(r.lines.map((l) => l.text), words);
});

test("YouTube's page in Arabic, Spanish or French: every line is kept, not only the first minute's", () => {
  // The labels as a real Ctrl+A, Ctrl+C gave them on 2026-12-19: Arabic says one and two without a number and joins
  // with "و", Spanish joins with "y", French with "et" (13 of 335 lines were kept before this).
  const pages = {
    ar: [["0:00", "0 ثانية"], ["0:07", "7 ثوان"], ["0:14", "14 ثانية"], ["1:00", "دقيقة"], ["1:01", "دقيقة وثانية"],
      ["1:09", "دقيقة و9 ثوان"], ["1:17", "دقيقة و17 ثانية"], ["2:05", "دقيقتان و5 ثوان"], ["3:02", "3 دقائق وثانيتان"],
      ["10:01", "10 دقائق وثانية"], ["18:00", "18 دقيقة"], ["36:17", "36 دقيقة و17 ثانية"], ["1:02:03", "ساعة ودقيقتان و3 ثوان"]],
    es: [["0:07", "7 segundos"], ["0:13", "13 segundos"], ["0:21", "21 segundos"], ["1:01", "1 minuto y 1 segundo"],
      ["1:13", "1 minuto y 13 segundos"], ["2:07", "2 minutos y 7 segundos"], ["14:57", "14 minutos y 57 segundos"]],
    fr: [["0:07", "7@secondes"], ["0:13", "13@secondes"], ["0:21", "21@secondes"], ["1:01", "1 minute et 1@seconde"],
      ["1:13", "1 minute et 13@secondes"], ["3:00", "3 minutes"], ["4:07", "4 minutes et 7@secondes"]]
      .map(([t, label]) => [t, label.replace("@", String.fromCharCode(160))]),
  };
  const words = { ar: "ما قصر الكرفان اليوم", es: "Este programa es para ustedes", fr: "Merci beaucoup pour cette journée" };
  for (const [lang, rows] of Object.entries(pages)) {
    const want = rows.map(([t]) => [timeOf(t), words[lang]]);
    const after = ["Universidad Stanford", "52:15", "كيف يعيش المسلمون"];
    const got = (text, html = "") => transcriptLines(text, { duration: 7200, study: lang, html }).lines.map((l) => [l.start, l.text]);
    assert.deepEqual(got([...rows.map(([t, label]) => `${t}${label}${words[lang]}`), ...after].join("\n")), want, `${lang}, text`);
    assert.deepEqual(got(rows.flatMap(([t, label]) => [t, label, words[lang]]).concat(after).join("\n")), want, `${lang}, rows`);
    assert.deepEqual(got("", rows.map(([t, label]) => seg(t, label, words[lang])).join("") + "<div>Universidad Stanford</div>"), want, `${lang}, html`);
  }
  // By YouTube's own tags the label's language doesn't matter at all.
  const odd = transcriptLines("", { study: "ar", html: seg("0:05", "pět sekund", words.ar) + seg("1:02", "minuta a dvě", words.ar) });
  assert.deepEqual(odd.lines.map((l) => l.text), [words.ar, words.ar]);
});

test("the pop-up says that copying the whole page is fine", () => {
  assert.match(read("web/js/components/geminicaptions.js"), /It copies the whole page\. That's fine: Tamkeen keeps only the transcript\./);
});

test("a page copied with the transcript closed, and another video's page, are told apart from a transcript", () => {
  const closed = PAGE.split("\n").filter((row) => !/^(?:\d+:)?\d+:\d\d\d/.test(row) && !/^Chapter/.test(row)).join("\n");
  assert.equal(transcriptLines(closed, { duration: 3730, study: "ar" }).problem, "closed");
  // (the copy's HTML says it is a YouTube page: its description's chapter times don't pass for a transcript)
  const closedHtml = PAGE_HTML.replace(/<div><macro-markers[\s\S]*?<\/macro-markers-panel-item-view-model><\/div>/g, "");
  assert.equal(transcriptLines(closed, { duration: 3730, study: "ar", html: closedHtml }).problem, "closed");
  assert.equal(transcriptLines("", { duration: 3730, study: "ar", html: closedHtml }).problem, "closed");
  // HTML to rows: elements apart, text inside a line together, marks decoded, scripts and styles gone.
  assert.deepEqual(htmlRows("<div>a &amp; <b>b</b></div><div>&#1605;&#x0631;</div><script>x</script>").split("\n").map((r) => r.trim()).filter(Boolean),
    ["a & b", "مر"]);
  const popup = read("web/js/components/geminicaptions.js");
  assert.match(popup, /That's another video's page/);
});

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
  const pick = (o) => ({ primary: o.primary, others: o.others });
  assert.deepEqual(pick(blockedOffer({ web: true, paste: true, hasKey: false, seconds: 600 })), { primary: "paste", others: ["watch"] });
  assert.deepEqual(pick(blockedOffer({ web: true, paste: true, hasKey: true, seconds: 600 })), { primary: "paste", others: ["watch", "gemini"] });
  // Pasting has no length limit; Gemini's hour still holds.
  assert.deepEqual(pick(blockedOffer({ web: true, paste: true, hasKey: true, seconds: 7200, maxSeconds: 3600 })), { primary: "paste", others: ["watch"] });
  assert.match(blockedOffer({ web: true, paste: true }).text, /paste them here/);
  assert.match(blockedOffer({ web: true, paste: true }).text, /doesn't try to get around/);
  const phone = blockedOffer({ web: true, hasKey: false, seconds: 600 });
  assert.ok(phone.text.length < 140, "a short message");
  assert.doesNotMatch(phone.text, /paste|transcript/i, "no pasting on a phone");
  // An installed app ignores it.
  assert.equal(blockedOffer({ web: false, paste: true, hasKey: true }).primary, "gemini");
});

test("released (the owner, 2026-12-10), on a computer only, and kept as YouTube's own captions", () => {
  assert.equal(PROTOTYPES.yt_paste.released, true);
  const yt = read("web/js/youtube.js");
  assert.match(yt, /blocked && web && !phone && feature\("yt_paste"\)/);
  assert.match(yt, /kind: "manual"/);
  const popup = read("web/js/components/geminicaptions.js");
  assert.match(popup, /youtube\.com\/watch\?v=\$\{encodeURIComponent\(video\.videoId\)\}/, "opens the video on YouTube's own page");
  // As few clicks as can be (the owner, 2026-12-10): the main button opens YouTube, the whole page is copied, and a
  // Ctrl+V anywhere in the popup (no box to click into) makes the lesson at once; the listeners go with the popup.
  assert.match(popup, /Open the video on YouTube/);
  assert.match(popup, /window\.open\(url, "_blank", "noopener"\)/);
  assert.match(popup, /\$\{key\}A<\/b>, then <b>\$\{key\}C/);
  assert.match(popup, /document\.addEventListener\("paste", onPaste\)/);
  assert.match(popup, /document\.removeEventListener\("paste", onPaste\)/);
  assert.doesNotMatch(popup, /<textarea/, "no box to paste into");
  // Read by itself only when the learner has let Tamkeen read the clipboard, and only this video's page.
  assert.match(popup, /state === "granted"/);
  assert.match(popup, /if \(quiet && !ours\) return;/);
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
