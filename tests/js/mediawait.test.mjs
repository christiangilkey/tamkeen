// A video still loading says so (the owner, 2026-11-20: a YouTube video showed "a black screen for a while until it
// loads"): ytmedia.js reports when it is loading and keeps a play pressed too early; components/mediawait.js shows
// the spinner, never in front of YouTube's player.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = (f) => readFileSync(new URL(f, import.meta.url), "utf8");

/** YouTube's IFrame API, pretend: the test says when the player is ready and what state it is in. */
function fakeYouTube() {
  const made = [];
  class Player {
    constructor(where, opts) { this.where = where; this.opts = opts; this.calls = []; made.push(this); }
    playVideo() { this.calls.push("play"); }
    pauseVideo() { this.calls.push("pause"); }
    seekTo(t) { this.calls.push(`seek ${t}`); }
    getCurrentTime() { return 0; }
    getDuration() { return 60; }
    getPlaybackRate() { return 1; }
    setPlaybackRate() {}
    unloadModule() {}
    destroy() { this.calls.push("destroy"); }
    getIframe() { return null; }
    ready() { this.opts.events.onReady(); }
    state(n) { this.opts.events.onStateChange({ data: n }); }
  }
  globalThis.window = { YT: { Player } };
  globalThis.location = { origin: "http://localhost" };
  globalThis.document = { createElement: () => ({ id: "" }), getElementById: () => null };
  return made;
}

test("YouTube: loading until its player is ready, a play pressed before then is kept, buffering is loading (the owner, 2026-11-20)", async () => {
  const made = fakeYouTube();
  const { createYouTubeMedia } = await import("../../web/js/ytmedia.js");
  const parent = { append() {} };
  const media = createYouTubeMedia({ id: "yt-frame", parentNode: parent }, "abc", { start: 0, duration: 60 });
  const changes = [];
  media.addEventListener("loadingchange", () => changes.push(media.loading));
  assert.equal(media.loading, true, "from the start: the player itself is loading");
  assert.equal(media.ready, false);
  await new Promise((r) => setTimeout(r, 0));
  const p = made[0];
  await media.play(); // (it used to fail: "the YouTube player is still loading")
  assert.deepEqual(p.calls, [], "kept until the player can play");
  p.ready();
  assert.equal(media.ready, true);
  assert.deepEqual(p.calls, ["play"], "played as soon as it was ready");
  assert.equal(media.loading, true, "waiting for YouTube to say it is playing");
  p.state(1);
  assert.equal(media.loading, false, "playing");
  p.state(3);
  assert.equal(media.loading, true, "buffering");
  p.state(1);
  media.pause();
  p.state(2);
  assert.equal(media.loading, false);
  p.state(5);
  assert.equal(media.loading, false, "cued: ready to play");
  assert.deepEqual(changes, [false, true, false, true, false]);
  // Try again: a fresh player in the same place.
  media.retry();
  assert.equal(media.loading, true);
  assert.equal(media.ready, false);
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(made.length, 2, "a new player");
  assert.ok(p.calls.includes("destroy"), "the old one put away");
  media.dispose();
  delete globalThis.window; delete globalThis.document; delete globalThis.location;
});

test("the spinner: in the video's place while YouTube's player loads (hidden under it), then on the band under the video; Try again after 20 s", () => {
  const wait = src("../../web/js/components/mediawait.js");
  assert.match(wait, /export const SLOW_MS = 20000;/);
  assert.match(wait, /const inScreen = \(on \|\| bad\) && !!cover && \(!yt \|\| !media\.ready\);/, "YouTube: in its place only until its player is there");
  assert.match(wait, /if \(screen\) screen\.classList\.toggle\("media-loading", yt && !media\.ready && !media\.errorMessage\);/);
  assert.match(wait, /t\("The video is taking a long time to load\. Check your connection\."\)/);
  assert.match(wait, /if \(yt\) \{ media\.retry\(\); paint\(\); return; \}/);
  assert.match(wait, /media\.load\(\);/, "a video of your own is loaded again, from where it was");
  const css = src("../../web/css/media.css");
  // Nothing in front of YouTube's player: the spinner is under it, and the player is hidden only until it has loaded.
  assert.match(css, /\.player\.yt \.media-wait \{ z-index: 0; background: var\(--media-black\); \}/);
  assert.match(css, /\.player\.yt \.screen iframe \{ position: relative; z-index: 1; \}/);
  assert.match(css, /\.player\.yt \.screen\.media-loading iframe \{ visibility: hidden; \}/);
  assert.match(css, /\.media-wait \{[^}]*pointer-events: none;/, "a tap on the video still plays or pauses it");
  const player = src("../../web/js/pages/player.js");
  assert.match(player, /const stopWait = yt \? mediaWait\(audio, \{ screen: \$\("#screen"\), band: \$\("#captions"\) \}\)/);
  assert.match(player, /: mediaWait\(audio, \{ screen: vid \? \$\("#screen"\) : null, band: vid \? null : \$\("\.seekrow"\), wanted: \(\) => wantPlay, errorText: loadFailed,\s*explain: \(\) => mediaProblem\(id\) \}\);/,
    "your own videos: over the picture; audio: beside the time bar");
  assert.match(player, /disposed = true;\s*stopWait\(\);/);
  assert.match(player, /if \(text && !action\) frame\.prepend\(h\(`<span class="spinner nf-spin"/, "Netflix: a spinner beside Opening Netflix…");
});

test("a long YouTube video: its player is made before the transcript is drawn, and the new words are worked out once it has loaded (the owner, 2026-11-20)", () => {
  const player = src("../../web/js/pages/player.js");
  const made = player.indexOf("const ytMedia = yt ? createYouTubeMedia(");
  assert.ok(made > 0 && made < player.indexOf('tr.innerHTML = parts.join("");'), "YouTube's player first, then the words");
  assert.match(player, /if \(ytMedia\) await null;/, "a moment for it to be made before the long drawing");
  assert.match(player, /const seen = seenWords\(\{ tokens: texts, lang, els: wordEls, wait: ytLoaded, start: startWord \}\);/);
  assert.match(player, /const audio = yt \? ytMedia\s*: nf \?/);
  // (since 2026-11-21, "it takes a long time for the purple words": the words on screen are coloured at once, and
  // only the rest, a piece at a time, waits for YouTube's player, for 1.5 s at most)
  const seen = src("../../web/js/lexicon/seen.js");
  assert.match(seen, /export function seenWords\(\{ tokens, lang, els, wait = null, start = 0 \}\)/);
  assert.match(seen, /if \(wait\) \{ await Promise\.race\(\[wait, new Promise\(\(r\) => setTimeout\(r, 1500\)\)\]\); wait = null; \}/);
  assert.match(seen, /else await new Promise\(\(r\) => setTimeout\(r, 0\)\); \/\/ \(the page stays free between pieces\)/);
});

test("new words: the list and dictionaries are read once the app is idle, so the first thing opened is coloured at once (the owner, 2026-11-21)", () => {
  const seen = src("../../web/js/lexicon/seen.js");
  assert.match(seen, /onStudyLanguage\(\(code\) => \{\s*if \(typeof document === "undefined"\) return;\s*warmSoon\(code\);/);
  assert.match(seen, /loadKnown\(\); dictionaries\(code\)\.catch/);
  // (a copy of the seen list in memory is used at once; the fresh one from the other devices repaints when it comes)
  // (the card shades, prototype card_shade, likewise: a copy of the cards is used at once, the fresh one repaints)
  assert.match(seen, /const \[dicts\] = await Promise\.all\(\[dictionaries\(lang\), hadList \? null : fresh, hadCards \? null : cardsNow\]\);/);
});

test("audio still loading (the owner, 2026-11-20: a podcast said 'Playback failed … aborted' and then worked): no error, it plays once it can", () => {
  const player = src("../../web/js/pages/player.js");
  assert.match(player, /if \(e && e\.name === "AbortError"\) \{\s*audio\.addEventListener\("canplay", \(\) => \{ if \(wantPlay && audio\.paused && !disposed\) audio\.play\(\)/,
    "a play turned down while loading plays once it can, unless paused meanwhile");
  assert.match(player, /const pause = \(\) => \{ wantPlay = false; audio\.pause\(\);/);
  // (Play: these, unless Type what you hear is open: then the check mark's way, dictation.test.mjs)
  assert.match(player, /const playPressed = \(\) => \{\n    if \(audio\.paused && dict && dict\.pressGo\(\)\) return;\n    clipEnd = null;\n    audio\.paused \? play\(\) : pause\(\);/);
  assert.match(player, /\$\("#play"\)\.onclick = playPressed;/);
  assert.match(player, /if \(!embed && audio\.error && audio\.error\.code !== 1\) \{ stopWait\.paint\?\.\(\); return; \}/, "a real failure is said in place, not twice");
  assert.match(player, /if \(disposed \|\| !embed\) return;/, "your own audio and videos: no message that goes away");
  const wait = src("../../web/js/components/mediawait.js");
  assert.match(wait, /const ABORTED = 1;/);
  assert.match(wait, /const failed = \(\) => !yt && !!media\.error && media\.error\.code !== ABORTED;/, "an interrupted load is no failure");
  assert.match(wait, /\(\(!media\.paused \|\| wanted\(\)\) && media\.readyState < 3\)/, "a paused one with its length is not 'loading' (a phone may load no more until play)");
  assert.match(wait, /t\("The audio is taking a long time to load\. Check your connection\."\)/);
});
