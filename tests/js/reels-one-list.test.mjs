// Run with: node --test tests/js/
// One list of reels (the owner, 2026-12-13): the Add reels page (#/reels) only adds reels; the reels themselves are
// listed in Content's Reels tab (#/library?show=reels), with watched and not watched. Every way out of the reel
// player lands there, not on the Add reels page.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const PAGE = read("web/js/pages/reels.js");

// cameFromPlayer is a plain function: taken out of the page's source (the page itself imports the whole app).
const cameFromPlayer = new Function(`${/export function cameFromPlayer\([\s\S]*?\n\}/.exec(PAGE)[0].replace(/^export /, "")}; return cameFromPlayer;`)();

test("the Add reels page has no list of reels, only the way to Content's list", () => {
  for (const gone of ['id="reel-list"', 'id="reel-watch"', 'id="reel-count"', "reel-row", "drawList", "holdMenu(", "arrange("]) {
    assert.ok(!PAGE.includes(gone), `reels.js still has ${gone}`);
  }
  assert.match(PAGE, /export const YOUR_REELS = "#\/library\?show=reels";/);
  assert.match(PAGE, /<a class="btn ghost" id="reel-yours" href="\$\{YOUR_REELS\}">/);
  // Adding still works: the saves picker, the pasted link, and the web app's card.
  for (const kept of ["function drawGet()", "function drawWeb(box)", "function drawSaved(card, busy)", "const addLink = (text)"]) {
    assert.ok(PAGE.includes(kept), kept);
  }
  assert.ok(!read("web/css/reels.css").includes(".reel-row"));
});

test("every way out of the reel player goes to Content's Reels tab", () => {
  // The ← button, also for "Watch these reels" (it went to the reels feed's own page before).
  assert.match(PAGE, /<a class="btn ghost" href="\$\{YOUR_REELS\}" title="Back to your reels">←<\/a>/);
  assert.ok(!/href="\$\{chosen\.length/.test(PAGE));
  // Back (browser, Android's back gesture and button: history.back()) that would open the Add reels page straight
  // out of the player is turned to Content's list, without a history entry of its own.
  assert.match(PAGE, /if \(cameFromPlayer\(leftPlayerAt\)\) \{ leftPlayerAt = 0; location\.replace\(YOUR_REELS\); return undefined; \}/);
  assert.match(PAGE, /disposed = true;\n\s*leftPlayerAt = Date\.now\(\);/);
  // Watch all with no reel named starts at the first not watched yet.
  assert.match(PAGE, /let index = asked >= 0 \? asked : Math\.max\(0, reels\.findIndex\(\(ep\) => !seenBefore\.has\(String\(ep\.id\)\)\)\);/);
});

test("cameFromPlayer: only just after the player closed", () => {
  assert.equal(cameFromPlayer(0, 5000), false);        // never opened
  assert.equal(cameFromPlayer(4000, 4300), true);      // straight out of it
  assert.equal(cameFromPlayer(4000, 9000), false);     // the + button long after
});

test("Content's Reels tab still has what the old list had: watched label, counts, open, delete, hold menu", () => {
  const lib = read("web/js/pages/library.js");
  assert.match(lib, /watchedPill\(\)/);
  assert.match(lib, /href="#\/reels\/play" title="Play every reel, one after another"/);
  assert.match(lib, /Remove “\{0\}” from your reels\?/);
  assert.match(lib, /holdMenu\(/);
});
