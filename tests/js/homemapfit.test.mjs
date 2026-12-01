// Content's Home map fits a phone's screen above the tab bar (the owner, 2026-11-29, on his phone: "This page gets cut
// off on mobile"). components/homemap.js needs a browser, so its wiring is read from the source; the real check was
// made in the phone build at 360x740, 390x844 and 360x640, with and without Continue (the building session's notes).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const map = read("web/js/components/homemap.js");

test("the room is measured: from the map's top to the tab bar or the page's bottom, on phones only", () => {
  assert.match(map, /const bar = document\.querySelector\("\.tabbar"\);/);
  assert.match(map, /const bottom = Math\.min\(vr\.bottom, innerHeight, br && br\.top > vr\.top \? br\.top : Infinity\);/);
  assert.match(map, /const fitH = fill \? fullRoom\(\) : small \? roomAbove\(\) : 0;/, "the computer's wide map scrolls as before (without map_fit)");
  assert.match(map, /if \(!W \|\| `\$\{W\}:\$\{fitH\}` === lastKey\) return;/, "drawn again when the height changes, not only the width");
  assert.match(map, /addEventListener\("resize", draw\);/);
  assert.match(map, /removeEventListener\("resize", draw\); cancelAnimationFrame\(frame\); searching\+\+; \};/, "stopped when the page goes");
});

test("shown at once, then fitted a step at a time between frames, never freezing the page; remembered for next time", () => {
  assert.match(map, /settle\(got\.bodies, fitH\);\n[\s\S]{0,900}if \(!fitH \|\| \(!fill && tall\(got\.bodies\) <= fitH\)\) \{ showReset\(\); return; \}/);
  assert.match(map, /if \(i < steps\.length\) setTimeout\(step, 0\);/, "one try per task");
  assert.match(map, /if \(search !== searching \|\| !map\.isConnected\) return;/);
  assert.match(map, /if \(set\) \{ saveFit\(sig, \{ shrink, turn \}\); glide\(set, fitH\); return; \}/);
  assert.match(map, /if \(known && known\.shrink\) \{ const set = fitWith\(known\.shrink, known\.turn\); if \(set\) \{ settle\(set, fitH\); return; \} \}/);
  assert.match(map, /return !overlaps\(set, W, roomH\)\.length && tall\(set\) <= fitH \? set : null;/, "a fit is clean and short enough");
});

test("smaller circles stay tappable and keep their names readable; words never shrink", () => {
  assert.match(map, /const least = \(b\) => \(b\.attach \? \(fill \? 12 : 14\) : below\.has\(b\.key\) \? \(fill \? 18 : 22\) : \(fill \? 26 : 42\)\);/);
  assert.match(map, /r: Math\.max\(Math\.min\(b\.r, least\(b\)\), Math\.round\(b\.r \* shrink\)\)/);
  assert.match(map, /const FIT_SHRINKS = \[1, 0\.92, 0\.85, 0\.78, 0\.72, 0\.66, 0\.6, 0\.54, 0\.48\];/);
});

test("where nothing fits, the page scrolls: up and down on a bubble scroll rather than drag it", () => {
  assert.match(map, /map\.classList\.toggle\("lh-scrolls", !fill && !!fitH && H > fitH\);/);
  assert.match(read("web/css/libraryhome.css"), /\.lh-physics\.lh-scrolls \.lh-b, \.lh-physics\.lh-scrolls \.lh-r \{ touch-action: pan-y; \}/);
});

// The owner, 2026-12-01: "it shouldnt be scrollable at all, it should fill the page, and each bubble should be dragable"
// (prototype "map_fit"). Checked in the phone build at 390x844 and 820x1180 (Arabic) and the computer at 1280x800.
test("map_fit: the stage is exactly the room at every size, bigger circles first, squeezed rather than scrolled", () => {
  assert.match(map, /const fill = feature\("map_fit"\);/);
  assert.match(map, /const sizes = fill \? \[1\.4, 1\.25, 1\.12, \.\.\.FIT_SHRINKS, 0\.42, 0\.36\] : FIT_SHRINKS;/, "bigger first, then smaller");
  assert.match(map, /if \(fill && fitH\) \{\n\s+const extra = Math\.max\(0, fitH - H\) \/ 2;/, "the map centred in a stage exactly the room");
  assert.match(map, /else \{ saveFit\(exact, \{ none: 1 \}\); if \(fill\) squeezeIn\(fitH\); \}/, "nothing fits: pressed down, never scrolled");
  assert.match(map, /reset\.onclick = \(\) => \{ forgetPlaced\(\); reset\.hidden = true; lastKey = ""; draw\(\); \};/, "Reset layout");
  const css = read("web/css/libraryhome.css");
  assert.match(css, /\.lib-main:has\(> #lib-home:not\(\[hidden\]\) \.lh-fill\) \{ padding-bottom: 0; \}/, "no room kept under the map");
  assert.match(css, /\.lh-fill \{ position: relative; overflow: hidden; \}/);
});
