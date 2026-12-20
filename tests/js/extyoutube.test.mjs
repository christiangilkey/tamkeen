// YouTube's captions by the browser extension (prototype extension_youtube): what crosses the bridge, which captions
// are taken, and that nothing of it runs while the prototype is off. In a browser: extension/test/youtube-e2e.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { APP, EXT, TYPES, VIDEO_KEY, cleanAck, cleanPending, cleanSettings, cleanVideo, cleanVideoId, keysToForget, pendingFrom } from "../../web/js/extbridge.js";
import { captionChoices } from "../../web/js/ytcaptions.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const read = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
const VIDEO = { id: "SmxSCZzV7j0", title: "T", channel: "C", duration: 61, language: "ja", auto: false, at: 2000,
  lines: [{ words: [[0, 2, "こんにちは"]] }, { words: [[2, 4, "さようなら"]] }] };
const track = (languageCode, kind = "") => ({ languageCode, kind, baseUrl: "page", name: { simpleText: languageCode }, isTranslatable: true });
const best = (tracks, lang) => captionChoices(tracks, lang, [], { translate: false }).find((c) => c.language === lang);

test("a video from YouTube's page: cleaned; a broken id, no language or no lines is dropped", () => {
  const v = cleanVideo({ ...VIDEO, evil: "<script>" });
  assert.equal(v.id, VIDEO.id);
  assert.equal(v.lines.length, 2);
  assert.equal(v.evil, undefined);
  assert.equal(cleanVideo({ ...VIDEO, auto: "yes" }).auto, false, "only true means automatic");
  for (const bad of [null, "x", { ...VIDEO, id: "../../etc" }, { ...VIDEO, language: "" }, { ...VIDEO, lines: [] }]) assert.equal(cleanVideo(bad), null);
  assert.equal(cleanVideoId("SmxSCZzV7j0&t=1"), "");
});

test("it waits in the extension until the web app has kept that very copy", () => {
  const items = { [VIDEO_KEY + VIDEO.id]: cleanVideo(VIDEO), [VIDEO_KEY + "bad"]: { id: "bad" } };
  const p = cleanPending(pendingFrom(items));
  assert.deepEqual(p.videos.map((v) => v.id), [VIDEO.id]);
  assert.deepEqual(keysToForget(items, cleanAck({ videos: [{ id: VIDEO.id, at: 1000 }] })), [], "an older copy was kept: this one goes again");
  assert.deepEqual(keysToForget(items, cleanAck({ videos: [{ id: VIDEO.id, at: 2000 }, { id: "nope", at: 9 }] })), [VIDEO_KEY + VIDEO.id]);
});

test("only the web app can say a video is wanted", () => {
  assert.ok(TYPES[APP].includes("want"));
  assert.ok(!TYPES[EXT].includes("want"));
});

test("a person's captions in the study language first, then automatic ones in it, never a translation or another language", () => {
  assert.equal(best([track("ar", "asr"), track("en"), track("ar")], "ar").auto, false);
  assert.equal(best([track("en"), track("ar", "asr")], "ar").auto, true);
  assert.equal(best([track("en"), track("fr")], "ar"), undefined, "translatable English is not Arabic");
  assert.equal(best([track("en", "asr")], "ja"), undefined);
  assert.equal(best([], "ar"), undefined);
  assert.match(read("extension/src/background.js"), /t\.dubbed !== true/, "a machine-dubbed voice's captions are a translation");
  assert.match(read("extension/src/background.js"), /captionChoices\(list, lang, \[\], \{ translate: false \}\)/);
});

test("a prototype the extension respects: off unless the web app says so; the site is asked for, never taken at install", () => {
  assert.equal(PROTOTYPES.extension_youtube.released, false);
  assert.equal(cleanSettings({}).youtube_captions, false);
  assert.equal(cleanSettings({ youtube_captions: "true" }).youtube_captions, false);
  assert.equal(cleanSettings({ youtube_captions: true }).youtube_captions, true);
  assert.match(read("mobile/src/js/web-extension.js"), /youtube_captions: feature\("extension_youtube"\)/);
  const m = JSON.parse(read("extension/manifest.json"));
  assert.doesNotMatch(JSON.stringify([m.host_permissions, m.content_scripts]), /youtube/);
  assert.ok(m.optional_host_permissions.includes("https://www.youtube.com/*"));
});

test("the page's script sends no request of its own, copies no token and skips no advert", () => {
  const code = read("extension/src/content/youtube-main.js").replace(/\/\*[\s\S]*?\*\/|(^|\s)\/\/.*$/gm, "");
  assert.doesNotMatch(code, /\bfetch\s*\(|new XMLHttpRequest|["'`&?]pot=|skipAd/);
});
