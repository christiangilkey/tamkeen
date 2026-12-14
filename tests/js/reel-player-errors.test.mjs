// Run with: node --test tests/js/
// The web app's reel player (mobile/src/js/web-reels.js webReelSurface, web/js/pages/reels.js) and the word popup
// (web/js/components/wordbubble.js). The owner, 2026-12-04, on learntamkeen.com/app in Spanish: "Instagram won't play that
// reel any more ... Skipping it." stayed on screen while his reels played, and a tapped word sat on "Looking up…" for ever.
// A connection that failed for a moment read as a broken reel, so the player skipped reel after reel, putting the same
// message up again each time. The files need a browser (a <video>, the page), so these read their source, as
// reels-progress.test.mjs does.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const SURFACE = read("mobile/src/js/web-reels.js");
const PAGE = read("web/js/pages/reels.js");
const BUBBLE = read("web/js/components/wordbubble.js");

test("a reel page that couldn't be read (no connection, an error, no answer in time) is 'unreachable', not 'novideo'", () => {
  assert.match(SURFACE, /export const PLAYER_INFO_SECONDS = \d+;/);
  assert.match(SURFACE, /info = await Promise\.race\(\[reelInfo\(reelCode\(url\)\), late\]\);/);
  assert.match(SURFACE, /\} catch \(e\) \{\s+if \(mine !== turn\) return;\s+error = "unreachable";/);
  assert.ok(!/try \{ info = await reelInfo\(reelCode\(url\)\); \} catch \{ info = null; \}/.test(SURFACE), "a failed fetch no longer reads as no video");
  // Only a page without a video, or a video file Instagram refuses twice, is "novideo"; a music reel is "music"
  // (reelTrouble, tests/js/reel-errors.test.mjs).
  assert.match(SURFACE, /const trouble = reelTrouble\(info\);\s+if \(trouble\) \{ error = trouble; tell\(\); return; \}/);
  assert.match(SURFACE, /paused: !video \|\| video\.paused, ends, nav: "", error, page, why, web: true \};/);
});

test("a video that stops is loaded again once; then it is called broken only when its file's server answers", () => {
  // A download that never connects is a "format error" to the browser too (seen in Edge, 2026-12-04), so the code alone can't tell.
  const has = (text, why) => assert.ok(SURFACE.includes(text), why || text);
  has(`await fetch(src, { method: "HEAD", mode: "no-cors", cache: "no-store", signal: stop.signal }); return true;`);
  // (Its file's address can run out while a reel waits paused, and Instagram then refuses it: loaded again first, with a
  // fresh address, since 2026-12-14.)
  has(`if (!mended) { mended = true; start(address, at); return; }
        const answered = code !== 2 && code !== 3 && await fileAnswers(`);
  has(`if (answered) error = "novideo";
        else { error = "unreachable";`);
  has(`if (url !== address) mended = false;`, "each reel gets its own second try");
  has(`if (at) video.addEventListener("loadedmetadata", () => { if (mine === turn) video.currentTime = `);
});

test("the player offers Try again for an unreachable reel, and neither skips it nor calls it broken", () => {
  const branch = /if \(step === "again"\) \{[\s\S]*?\n {4}\}/.exec(PAGE);
  assert.ok(branch, "the try-again branch");
  assert.match(branch[0], /askAgain\(\$\("#reel-pop"\), \$\("#reel-n"\), \{ why: s\.why, retry: \(\) => show\(index\), skip: next/);
  assert.ok(!/toast\(|failsInRow|viaPage/.test(branch[0]), "no toast, not counted as a failure, no other address");
  assert.ok(PAGE.indexOf('step === "again"') < PAGE.indexOf('step === "gone"'), "checked before the broken-reel branch");
  assert.match(PAGE, /<p><strong>Couldn't load this reel just now\.<\/strong><\/p>/);
});

test("skipping several broken reels in a row says so once (the same message again kept it on screen)", () => {
  assert.match(PAGE, /if \(failsInRow === 1\) toast\("Instagram won't play that reel any more \(removed, private or age-restricted\)\. Skipping it\."\);/);
});

test("a word lookup that doesn't answer gives up with a clear message and Try again", () => {
  assert.match(BUBBLE, /export const LOOKUP_SECONDS = 45;/);
  assert.match(BUBBLE, /const LOOKUP_LATE = `No meaning came back within \$\{LOOKUP_SECONDS\} seconds\. Check your connection and tap Try again\.`;/);
  assert.match(BUBBLE, /const d = await Promise\.race\(\[actions\.fetch\(ctx, refresh, \{ quick \}\), late\]\);/);
  assert.match(BUBBLE, /\} finally \{\s+clearTimeout\(limit\);\s+\}/);
  // The error view has Try again.
  assert.match(BUBBLE, /state === "error"\) \{\s+body = `<p class="wb-error">\$\{esc\(message\)\}<\/p>\s+<div class="row"><button type="button" data-act="retry">Try again<\/button>/);
  // And the web app ends a request its AI provider never answers.
  assert.match(read("mobile/src/js/define-service.js"), /signal: stop\.signal/);
});
