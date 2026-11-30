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
  assert.match(map, /const fitH = small \? roomAbove\(\) : 0;/, "the computer's wide map scrolls as before");
  assert.match(map, /if \(!W \|\| `\$\{W\}:\$\{fitH\}` === lastKey\) return;/, "drawn again when the height changes, not only the width");
  assert.match(map, /addEventListener\("resize", draw\);/);
  assert.match(map, /removeEventListener\("resize", draw\); cancelAnimationFrame\(frame\); searching\+\+; \};/, "stopped when the page goes");
});

test("shown at once, then fitted a step at a time between frames, never freezing the page; remembered for next time", () => {
  assert.match(map, /settle\(got\.bodies, fitH\);\n[\s\S]{0,900}if \(!fitH \|\| tall\(got\.bodies\) <= fitH\) return;/);
  assert.match(map, /if \(i < steps\.length\) setTimeout\(step, 0\);/, "one try per task");
  assert.match(map, /if \(search !== searching \|\| !map\.isConnected\) return;/);
  assert.match(map, /if \(set\) \{ saveFit\(sig, \{ shrink, turn \}\); glide\(set, fitH\); return; \}/);
  assert.match(map, /if \(known && known\.shrink\) \{ const set = fitWith\(known\.shrink, known\.turn\); if \(set\) \{ settle\(set, fitH\); return; \} \}/);
  assert.match(map, /return !overlaps\(set, W, roomH\)\.length && tall\(set\) <= fitH \? set : null;/, "a fit is clean and short enough");
});

test("smaller circles stay tappable and keep their names readable; words never shrink", () => {
  assert.match(map, /const least = \(b\) => \(b\.attach \? 14 : below\.has\(b\.key\) \? 22 : 42\);/);
  assert.match(map, /r: Math\.max\(Math\.min\(b\.r, least\(b\)\), Math\.round\(b\.r \* shrink\)\)/);
  assert.match(map, /const FIT_SHRINKS = \[1, 0\.92, 0\.85, 0\.78, 0\.72, 0\.66, 0\.6, 0\.54, 0\.48\];/);
});

test("where nothing fits, the page scrolls: up and down on a bubble scroll rather than drag it", () => {
  assert.match(map, /map\.classList\.toggle\("lh-scrolls", !!fitH && H > fitH\);/);
  assert.match(read("web/css/libraryhome.css"), /\.lh-physics\.lh-scrolls \.lh-b, \.lh-physics\.lh-scrolls \.lh-r \{ touch-action: pan-y; \}/);
});
