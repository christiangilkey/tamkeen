// Sideways chip rows with a mouse (the owner, 2026-11-29, of Content's row of kinds on a computer: "You should be able to
// click and drag this bar in the content section on desktop, because as it stands, you can't go past the far left").
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const js = read("web/js/scrollhint.js");
const css = read("web/css/media.css");

test("a mouse drags the row, and the click that ends a drag opens nothing; touch is left to swipe", () => {
  assert.match(js, /if \(e\.pointerType !== "mouse" \|\| e\.button !== 0 \|\| !overflows\(row\)\) return;/);
  assert.match(js, /row\.scrollLeft = down\.left - dx;/);
  assert.match(js, /row\.addEventListener\("click", \(e\) => \{ if \(dragged\) \{ e\.preventDefault\(\); e\.stopPropagation\(\); dragged = false; \} \}, true\);/);
});

test("the wheel scrolls the row sideways until its end, then the page as before", () => {
  assert.match(js, /row\.addEventListener\("wheel", \(e\) => \{/);
  assert.match(js, /if \(\(d < 0 && row\.scrollLeft <= 0\) \|\| \(d > 0 && row\.scrollLeft >= max - 1\)\) return;/);
  assert.match(js, /\}, \{ passive: false \}\);/);
});

test("arrows at the ends with more beyond, for a mouse only; the chosen chip and a Tab-focused one come into view", () => {
  assert.match(js, /arrows\[0\]\.classList\.toggle\("on", left\); arrows\[1\]\.classList\.toggle\("on", right\);/);
  assert.match(css, /@media \(hover: hover\) and \(pointer: fine\) \{\n\s*\.hs-arrow\.on \{/);
  assert.match(js, /row\.addEventListener\("focusin", \(e\) => bringIntoView\(row, e\.target\)\);/);
  assert.ok(js.includes("if (p && (p !== picked || !seen)) { picked = p; seen = bringIntoView(row, p, true); }"), "the chosen chip, until it has been in full view");
  assert.match(read("web/js/pages/library.js"), /list\.scrollLeft \+ chosen\.getBoundingClientRect\(\)\.left - list\.getBoundingClientRect\(\)\.left - 40/);
});
