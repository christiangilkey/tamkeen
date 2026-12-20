// Prototype yt_key_or_extension (the owner, 2026-12-20): in the web app YouTube videos open with the learner's own
// Gemini key or the Chrome extension, and the go-between server is not asked for captions.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { neededOffer, ownCaptionsOnly } from "../../web/js/ytblocked.js";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { MAX_SECONDS } from "../../web/js/ytgemini.js";
import { settingsHref } from "../../web/js/fixes.js";

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const every = [];
for (const hasKey of [false, true]) for (const phone of [false, true]) for (const seconds of [0, 600, MAX_SECONDS + 1]) {
  for (const paste of [false, true]) every.push(neededOffer({ hasKey, phone, seconds, maxSeconds: MAX_SECONDS, paste }));
}

test("it is a hidden prototype, and only ever on in the web app", () => {
  assert.equal(PROTOTYPES.yt_key_or_extension.released, false);
  const had = { window: globalThis.window, localStorage: globalThis.localStorage };
  const store = new Map();
  globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  try {
    globalThis.window = { TAMKEEN_WEB: true, addEventListener() {}, dispatchEvent() {} };
    assert.equal(ownCaptionsOnly(), false); // the web app, prototypes off: as before
    store.set("tamkeenPrototype", "1");
    assert.equal(ownCaptionsOnly(), true);
    delete globalThis.window.TAMKEEN_WEB; // an installed app, prototypes on
    assert.equal(ownCaptionsOnly(), false);
  } finally { Object.assign(globalThis, had); }
});

test("without a key: the key first, then the extension on a computer or the app on a phone", () => {
  const pc = neededOffer({});
  assert.equal(pc.primary, "key");
  assert.equal(pc.alt, "extension");
  assert.equal(pc.showAlt, true);
  assert.match(pc.title, /Gemini key/);
  assert.match(pc.text, /Chrome extension/);
  const phone = neededOffer({ phone: true });
  assert.equal(phone.primary, "key");
  assert.equal(phone.alt, "app");
  assert.doesNotMatch(phone.text, /extension/i);
  assert.match(phone.text, /Tamkeen app/);
});

test("with a key: Gemini, and the other way only when it can't", () => {
  const o = neededOffer({ hasKey: true, seconds: 600 });
  assert.equal(o.primary, "gemini");
  assert.equal(o.showAlt, false);
  assert.deepEqual(o.others, ["gemini"]);
});

test("a video over an hour is not sent to Gemini, key or not, and says why", () => {
  assert.equal(neededOffer({ hasKey: true, seconds: MAX_SECONDS, maxSeconds: MAX_SECONDS }).long, false);
  for (const hasKey of [false, true]) {
    const o = neededOffer({ hasKey, seconds: MAX_SECONDS + 1, maxSeconds: MAX_SECONDS });
    assert.equal(o.primary, null);
    assert.equal(o.showAlt, true);
    assert.deepEqual(o.others, []);
    assert.match(o.text, /up to an hour/);
  }
});

test("never calls the key free, and pasting is never the main way", () => {
  for (const o of every) {
    assert.doesNotMatch([o.title, o.text, o.more].join(" "), /free/i);
    assert.notEqual(o.primary, "paste");
  }
  // (Gemini's own "limit reached" words speak of a free allowance: replaced on this path)
  assert.match(read("web/js/youtube.js"), /e\.code === "quota"\) throw new Error\("You've reached Gemini's limit for now\. Try again later\."\)/);
});

test("everything that asks YouTube's player question through the go-between stops under it", () => {
  const yt = read("web/js/youtube.js");
  const start = yt.slice(yt.indexOf("export async function importVideo("));
  assert.ok(start.indexOf("if (ownCaptionsOnly()) return importOwnWay(id, opts);") > 0);
  assert.ok(start.indexOf("importOwnWay(id, opts)") < start.indexOf("readVideo(id)")); // before YouTube is asked
  const own = yt.slice(yt.indexOf("async function importOwnWay("), yt.indexOf("/** The learner closed the offer"));
  assert.doesNotMatch(own, /readVideo|fetchCaptions|ytRequest/);
  assert.ok(own.indexOf("offerExtensionCaptions(") < own.indexOf("await offerGeminiCaptions(")); // the extension first
  assert.match(yt, /dubbedTrack\(ep\) \{\n  if \(ownCaptionsOnly\(\)\) return null;/);
  assert.match(yt, /if \(on && !ownCaptionsOnly\(\)\)/);
  assert.match(read("mobile/src/js/web-youtube.js"), /function tagCards\(cards, lang\) \{\n  if \(ownCaptionsOnly\(\)\) return;/);
  assert.match(read("web/js/components/dualline.js"), /!own\.code \|\| ownCaptionsOnly\(\)\) return null/);
  assert.match(read("web/js/pages/player.js"), /retry = !ownCaptionsOnly\(\);/);
});

test("the extension's button uses the shared address setting, not one written here", () => {
  const box = read("web/js/components/geminicaptions.js");
  assert.match(box, /ext\.href = extensionLink\(navigator\.userAgent, uiLanguage\(\)\)/);
  assert.doesNotMatch(box, /chromewebstore|chrome\.google\.com/);
});

test("the key button opens Gemini's key box, whichever provider explains words", () => {
  assert.equal(settingsHref("words", "key", "gemini"), "#/settings?s=words&show=key&provider=gemini");
  assert.equal(settingsHref("words", "key"), "#/settings?s=words&show=key");
  assert.match(read("web/js/components/geminicaptions.js"), /settingsHref\("words", "key", "gemini"\)/);
  for (const page of ["web/js/pages/settings.js", "mobile/src/js/pages/settings.js"]) { // (two copies: the web app has the second)
    assert.match(read(page), /BUILD\[id\]\(body,( status,)? query\)/, page);
    assert.match(read(page), /ask: \(query && query\.get\("provider"\)\)/, page);
  }
  const setup = read("web/js/components/aisetup.js");
  assert.match(setup, /value = asked \|\| chosen\(\)/);
  // A key added this way only becomes the one for words when words had none.
  assert.match(setup, /asked && key && prov\(\) !== chosen\(\) && !cur\(\)/);
});

test("no Try again when Gemini can't have the video", () => {
  assert.match(read("web/js/components/geminicaptions.js"), /go\.hidden = !!e && \(e\.code === "private" \|\| e\.code === "long"\)/);
});
