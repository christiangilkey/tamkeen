// Run with: node --test tests/js/
// A Basics unit always has its way back to the units (components/coursepanel.js). The owner, 2026-11-28: "In the
// frequency vocab viewer, there should be an easy back button at all times, which will bring you back to the frequency
// lists." The unit's bar (back + the unit's name) stays at the top of the screen while its words scroll, just under the
// library's own sticky bar, and back comes to the same place in the list of units.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const src = read("web/js/components/coursepanel.js");
const css = read("web/css/app.css");

test("the unit's bar holds the way back and stays on screen", () => {
  assert.match(src, /<div class="cu-bar">\s*<button type="button" class="ghost cu-back">\$\{icon\("chevronLeft", 18\)\} <span>All Frequencies<\/span><\/button>/);
  assert.match(src, /bar\.querySelector\("\.cu-back"\)\.onclick = \(\) => \{ if \(closeDict\) closeDict\(\); player\.pause\(\); drawCourse\(n\); \};/);
  assert.match(css, /\.cu-bar \{ position: sticky; top: var\(--cu-top, 0px\);/);
  assert.match(src, /querySelector\("\.lib-bar"\)/, "under the library's own sticky bar");
  assert.match(src, /if \(underBar\) underBar\.disconnect\(\);/, "tidied up with the panel");
});

test("back comes to the same place in the list of units", () => {
  assert.match(src, /if \(s && box\.querySelector\("\.course-units"\)\) unitsAt = s\.scrollTop;/);
  assert.match(src, /if \(unitsAt !== null\) s\.scrollTop = unitsAt;\s*else grid\.children\[from - 1\]\?\.scrollIntoView\(\{ block: "center" \}\);/);
});
