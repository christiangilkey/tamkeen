// Run with: node --test tests/js/
// The word popup (components/wordbubble.js), everywhere it is used: the owner, 2026-11-25, of a reel: "If I select a
// selection which is too big, it often will not allow me to see any of the definition. So my solution would be to just
// have the entire pop-up card scrollable." Only the definition used to scroll, between a heading and a line of points
// that never gave way, so a short popup with a long selection had no room left for it. Now the whole popup scrolls as
// one, its heading and buttons row staying put, and a long selection's heading is cut to two lines (a tap shows it all).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

// The owner, 2026-12-28: "it doesn't scroll the bottom part where I can save ... they should scroll separately ... I should
// still be able to scroll the bottom part". Two parts now: that card, and under it the buttons.
test("two parts, each scrolling by itself: what it says, its heading held at the top, and the buttons, always there", () => {
  const css = read("web/css/media.css");
  assert.match(css, /\.word-bubble \{ display: flex; flex-direction: column; overflow: hidden; \}/);
  assert.match(css, /\.wb-main, \.word-bubble > \.wb-actions \{ overflow-x: hidden; overflow-y: auto; overscroll-behavior: contain;/);
  assert.match(css, /\.wb-main \{[^}]*flex: 0 9999 auto; min-height: var\(--wb-lines, 0px\);/, "the text gives way first, down to a few lines");
  assert.match(css, /\.word-bubble > \.wb-actions \{ flex: 0 1 auto; min-height: 44px;/, "the buttons only after it, and never to nothing");
  assert.match(css, /\.wb-main > \.wb-head \{ flex: none; position: sticky; top: 0;/);
  assert.match(css, /\.wb-main > \.wb-body \{ flex: none; \}/, "the definition is never squeezed away");
  assert.match(css, /\.wb-main > \.wb-head:has\(\.wb-phrase\.open\), \.wb-low > \.wb-main > \.wb-head \{ position: static; \}/, "a long selection shown whole scrolls away");
  const bubble = read("web/js/components/wordbubble.js");
  assert.match(bubble, /el\.append\(main, acts\);/, "the buttons are beside the scrolling part, not in it");
  assert.match(bubble, /main\.append\(xpSlot\);/);
});

test("it is placed again when it grows and when the window changes", () => {
  const bubble = read("web/js/components/wordbubble.js");
  assert.match(bubble, /new ResizeObserver\(again\)\.observe\(el\)/);
  assert.match(bubble, /addEventListener\("toggle", again, true\)/, "Sentence translation opened");
  assert.match(bubble, /for \(const w of \[window, window\.visualViewport\]\) if \(w\) w\.addEventListener\("resize", onWindow\)/);
});

test("a reel's popup, short under the words, scrolls as a whole card, heading and all; its buttons strip stays", () => {
  const css = read("web/css/reels.css");
  assert.match(css, /\.reel-pop \.wb-main \{ flex: 1 1 auto; min-height: 0; margin-inline: 0; padding-inline: 0; \}/);
  assert.match(css, /\.reel-pop \.wb-main > \.wb-head \{ flex: none; padding: var\(--s-8\) var\(--s-12\) var\(--s-4\); position: static; box-shadow: none; \}/);
  assert.match(css, /background: var\(--media-2\); border-top: 1px solid var\(--media-line\);\n\s*box-shadow: none;/, "nothing painted over the reel's controls under the strip");
  assert.match(css, /\.reel-pop \.wb-main > \.wb-body \{ flex: 1 0 auto; padding: 0 var\(--s-12\) var\(--s-8\); \}/);
  assert.match(css, /\.reel-pop \.wb-word\.wb-phrase \{ font-size: var\(--fs-16\); \}/, "a long selection's two lines a little smaller there");
  assert.match(css, /\.reel-pop \.word-bubble > \.wb-actions \{\n\s*position: absolute; left: 0; right: 0; bottom: 0;/);
});

test("a long selection's heading is two lines at most, and a tap shows it all until the next word", () => {
  const css = read("web/css/app.css");
  assert.match(css, /\.wb-word\.wb-phrase \{ font-size: var\(--fs-20\); line-height: var\(--lh-head\); display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2;\n\s*line-clamp: 2; overflow: hidden; cursor: pointer; \}/);
  assert.match(css, /\.wb-word\.wb-phrase\.open \{ display: block; -webkit-line-clamp: none; line-clamp: none; overflow: visible; \}/);
  const bubble = read("web/js/components/wordbubble.js");
  assert.match(bubble, /class="wb-word ar\$\{phrase\(\) \? ` wb-phrase\$\{phraseOpen \? " open" : ""\}` : ""\}"/, "drawn again (the answer came) as it was");
  assert.match(bubble, /const whole = e\.target\.closest\("\.wb-phrase"\);\n\s*if \(whole\) \{ phraseOpen = !phraseOpen; whole\.classList\.toggle\("open", phraseOpen\); return; \}/);
  const show = bubble.slice(bubble.indexOf("function show(anchorEl, context"), bubble.indexOf("// The quick / detailed switch was flipped"));
  assert.match(show, /phraseOpen = false;/, "folded again for the next word");
});

test("a controller scrolls whichever part scrolls: the whole popup now", () => {
  const pad = read("web/js/gamepad.js");
  const fn = pad.slice(pad.indexOf("function popupScroll(dir)"), pad.indexOf("const POPUP = {"));
  assert.match(fn, /\[b\.querySelector\("\.wb-main"\), b, b\.querySelector\("\.wb-body"\)\]\.find\(\(x\) => x && x\.scrollHeight > x\.clientHeight \+ 1\) \|\| b/);
  // And the "Explain words with" menu is still scrolled into sight inside whichever part scrolls.
  assert.match(read("web/js/components/wordbubble.js"), /const box = m && main\.scrollHeight > main\.clientHeight \? main : null;/);
});

test("where the page sets the popup's height (a small phone under a video), the answer gives way before the buttons are cut off", () => {
  const bubble = read("web/js/components/wordbubble.js"), css = read("web/css/media.css");
  assert.match(bubble, /if \(left < Math\.min\(FEW_LINES, main\.scrollHeight\)\) el\.style\.setProperty\("--wb-lines"/);
  const position = bubble.slice(bubble.indexOf("  function position() {"), bubble.indexOf("// The popup grew"));
  assert.equal(position.match(/fewerLines\(\);\n/g).length, 2, "a phone's sheet, and the bar under a video");
  assert.match(position, /if \(brought !== current\.state && el\.getBoundingClientRect\(\)\.bottom > window\.innerHeight \+ 1\) el\.scrollIntoView/);
  assert.match(css, /\.player\.yt \.word-bubble\.docked \{\n\s*position: static; width: auto; flex: none; max-height: clamp\(min\(220px, 60vh\), 40vh, 360px\);/);
});
