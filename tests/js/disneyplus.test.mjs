// Run with: node --test tests/js/
// Disney+, the light way (prototype "disney_plus": web/js/disney-common.js, web/js/disneyplus.js): the browser
// extension reads the subtitle line Disney+'s player shows on screen, and the title's name, from the page; a saved
// word goes to the Vocab with where it came from (web/js/extbridge.js). Read from sample markup written in the
// shape of the player (tests/js/fixtures/disneyplus/), never from Disney's live site. And the extension only
// ever works on Disney+ after the viewer allows it there: disneyplus.com is an optional permission.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse } from "./fixtures/tinydom.mjs";
import { DISNEY_NAME, cleanDisneyId, disneyNote, disneySetupLink, disneySource, disneyTitleId, isDisneyHost, readDisneyCaption,
  readDisneyTitle } from "../../web/js/disneyplus.js";
import { WORD_KEY, cleanWord, pendingFrom, savedDisneyWord } from "../../web/js/extbridge.js";
import { primeUse } from "../../web/js/libraryhome.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const SAMPLE = readFileSync(new URL("./fixtures/disneyplus/player.html", import.meta.url), "utf8");
const lib = () => globalThis.__tamkeenDisneyLib;
const LINE = /<span class="hive-subtitle-renderer-line">[^<]*<\/span>/g;

test("the subtitle line on screen is read from the player's lines, joined, the speaker's dash and sound cues left out", () => {
  assert.deepEqual(readDisneyCaption(parse(SAMPLE)), { text: "مرحبا يا صديقي، كيف حالك اليوم؟", image: false });
});

test("between lines there is nothing to read", () => {
  assert.deepEqual(readDisneyCaption(parse(SAMPLE.replace(LINE, ""))), { text: "", image: false });
  assert.deepEqual(readDisneyCaption(null), { text: "", image: false });
});

test("the older player's lines and a Shaka player's text box (outside the US) are read too", () => {
  const older = parse(SAMPLE.replaceAll("hive-subtitle-renderer", "dss-subtitle-renderer").replace("TimedTextOverlay", "dss-hls-subtitle-overlay"));
  assert.equal(readDisneyCaption(older).text, "مرحبا يا صديقي، كيف حالك اليوم؟");
  const shaka = parse(`<div class="btm-media-player"><video></video><div class="shaka-text-container"><div><span>أنا بخير،</span></div><div><span>شكرا.</span></div></div></div>`);
  assert.equal(readDisneyCaption(shaka).text, "أنا بخير، شكرا.");
  const renamed = parse(SAMPLE.replaceAll("hive-subtitle-renderer-line", "hive2-subtitle-renderer-line"));
  assert.equal(readDisneyCaption(renamed).text, "مرحبا يا صديقي، كيف حالك اليوم؟");
});

test("the title and the episode line come from the player's top bar, else from the tab's name", () => {
  assert.deepEqual(readDisneyTitle(parse(SAMPLE)), { title: "بيت الأحلام", episode: "S1:E3 العودة" });
  const bare = parse(SAMPLE.replace(/<div class="controls__header">[\s\S]*?<\/div>\s*<\/div>/, ""));
  bare.title = "Watch بيت الأحلام | Disney+";
  assert.deepEqual(readDisneyTitle(bare), { title: "بيت الأحلام", episode: "" });
  bare.title = "Disney+";
  assert.deepEqual(readDisneyTitle(bare), { title: "", episode: "" });
});

test("the player is open when its element holds a video; the video is found", () => {
  const doc = parse(SAMPLE);
  assert.equal(lib().playerOpen(doc), true);
  assert.equal(lib().playerVideo(doc).tagName, "VIDEO");
  assert.equal(lib().playerOpen(parse(`<div class="home"><img src="poster.jpg"></div>`)), false);
});

test("a title's id comes from its player address; only Disney+'s own hosts count", () => {
  assert.equal(disneyTitleId("https://www.disneyplus.com/play/f63db666-b097-4c61-99c1-b778de2d4ae1"), "f63db666-b097-4c61-99c1-b778de2d4ae1");
  assert.equal(disneyTitleId("https://www.disneyplus.com/en-gb/video/0a1b2c3d-4e5f"), "0a1b2c3d-4e5f");
  assert.equal(disneyTitleId("https://www.disneyplus.com/browse/entity-123"), "");
  assert.equal(disneyTitleId("not a url"), "");
  assert.equal(lib().playerPath("https://www.disneyplus.com/play/abcdef12"), true);
  assert.equal(isDisneyHost("www.disneyplus.com"), true);
  assert.equal(isDisneyHost("disneyplus.com.evil.example"), false);
  assert.equal(cleanDisneyId(" abc-123-def "), "abc-123-def");
  assert.equal(cleanDisneyId("<script>"), "");
});

test("a word saved in Disney+ carries where it came from, and waits like a Prime Video word", () => {
  assert.equal(disneySource("بيت الأحلام", "S1:E3 العودة"), "Disney+ · بيت الأحلام · S1:E3 · العودة");
  assert.equal(disneySource(), DISNEY_NAME);
  const w = savedDisneyWord({ titleId: "f63db666-b097", word: "صديقي", lang: "ar", sentence: "مرحبا يا صديقي",
    source: disneySource("بيت الأحلام", "S1:E3 العودة"), def: { meaning: "my friend" } }, 1700000000000, "abcdefgh12");
  assert.equal(w.service, "disney");
  assert.equal(w.title_id, "f63db666-b097");
  assert.equal(w.source, "Disney+ · بيت الأحلام · S1:E3 · العودة");
  assert.equal(w.text, "صديقي");
  assert.equal(cleanWord({ ...w, title_id: "<bad>" }).title_id, "");
  assert.equal(cleanWord({ ...w, source: "" }).source, "Disney+");
  assert.equal(cleanWord({ ...w, text: "" }), null);
  const pending = pendingFrom({ [WORD_KEY + w.uid]: w });
  assert.equal(pending.words.length, 1);
  assert.equal(pending.words[0].service, "disney");
});

test("words saved in Disney+ count towards Movies/TV's bubble, as Prime Video's do", () => {
  const now = 1700000000000;
  const use = primeUse([{ source: "Disney+ · بيت الأحلام · S1:E3", created_at: now / 1000 }, { source: "Disneyland trip" }], now);
  assert.deepEqual(use, { items: 1, recent: 1 });
});

test("the web app links to the extension's own Disney+ page only at an extension's address", () => {
  const doc = (v) => ({ documentElement: { dataset: v === undefined ? {} : { tamkeenDisney: v } } });
  assert.equal(disneySetupLink(doc("chrome-extension://abcdefghijklmnopabcdefghijklmnop/disney-setup.html")),
    "chrome-extension://abcdefghijklmnopabcdefghijklmnop/disney-setup.html");
  assert.equal(disneySetupLink(doc("moz-extension://1234-abcd/disney-setup.html")), "moz-extension://1234-abcd/disney-setup.html");
  assert.equal(disneySetupLink(doc("https://evil.example/disney-setup.html")), "");
  assert.equal(disneySetupLink(doc("javascript:alert(1)")), "");
  assert.equal(disneySetupLink(doc()), "");
  assert.equal(disneySetupLink(null), "");
  assert.match(disneyNote(false), /Disney\+/);
  assert.match(disneyNote(true), /computer/);
});

test("Disney+ is released (the owner, 2026-12-10), and the extension never asks for it unless the viewer allows it", () => {
  assert.equal(PROTOTYPES.disney_plus.released, true);
  const m = JSON.parse(readFileSync(new URL("../../extension/manifest.json", import.meta.url), "utf8"));
  const everywhere = JSON.stringify([m.host_permissions, m.content_scripts.map((c) => c.matches)]);
  assert.doesNotMatch(everywhere, /disneyplus/); // (asked for at install: never)
  assert.deepEqual(m.optional_host_permissions, ["https://www.disneyplus.com/*", "https://disneyplus.com/*", "https://www.youtube.com/*"]);
  // Only permissions the browser adds without a new warning (an update must not switch the extension off for anyone).
  assert.deepEqual(m.permissions, ["storage", "unlimitedStorage", "webRequest", "scripting"]);
});
