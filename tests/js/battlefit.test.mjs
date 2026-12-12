// The live battle screen fits a phone held sideways (the owner, 2026-12-10: "fix the sideways phone thing"): at 844 x 390
// and 740 x 360 the bottom of the arena and the fourth move were cut off, because the moves' column made the arena's
// row taller than the screen. These read web/css/app.css; the pictures and the measuring are in the notes folder.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../../web/css/app.css", import.meta.url), "utf8");
const block = (head) => {
  const at = css.indexOf(head);
  assert.ok(at >= 0, `${head} is there`);
  let depth = 0;
  for (let i = css.indexOf("{", at); i < css.length; i++) {
    if (css[i] === "{") depth++;
    else if (css[i] === "}" && --depth === 0) return css.slice(at, i + 1);
  }
  return "";
};

test("a phone held sideways: the arena's row never grows past the screen, and the moves' column fits it", () => {
  const side = block("@media (orientation: landscape) and (max-height: 560px)");
  assert.match(side, /\.lb \{[^}]*grid-template-columns: minmax\(0, 1fr\) minmax\(200px, 32%\);[^}]*grid-template-rows: auto minmax\(0, 1fr\);/,
    "both tracks may shrink: the moves can't push the arena off the bottom, the canvas can't push it off the side");
  assert.match(side, /\.lb-stage \{ min-width: 0; min-height: 0; \}/);
  assert.match(side, /\.lb-side \{[^}]*min-height: 0;[^}]*container-type: size;/, "the moves' column is measured by its own height");
  assert.match(side, /@container \(max-height: 340px\) \{\s*\.lb-move \{ min-height: 0; \}/, "a short column: the moves shrink to their two lines");
});

test("move buttons (the owner's pick B, 2026-12-12): two lines, a charge track on moves that can be held, mirrored right to left", () => {
  const ui = readFileSync(new URL("../../web/js/game/livebattle-ui.js", import.meta.url), "utf8");
  assert.doesNotMatch(css + ui, /lb-tagline/, "no third line (ATK · Beam · Long) on the buttons");
  assert.doesNotMatch(ui, /"Power \{0\}"/, "the power is the number alone");
  assert.match(ui, /<span class="lb-charge" aria-hidden="true"><i><\/i><\/span>/, "the empty track, on moves that can be held");
  assert.match(css, /\.lb-charge > i \{[^}]*transform: scaleX\(var\(--hold, 0\)\)/, "it fills as the move is held");
  assert.match(css, /html\[dir="rtl"\] \.lb-move \{[^}]*clip-path: polygon\(0 0, 100% 0, 100% 100%, var\(--cut\) 100%\)/, "Arabic: the slant on the left");
  assert.doesNotMatch(css, /\.lb-move::after \{[^}]*scaleX/, "nothing slides over the words while a move waits");
  assert.match(css, /\.lb-move strong\.wrap \{[^}]*line-clamp: 2/, "a long name: two lines, not cut");
});

test("the ground line: its first sentence, the whole text a tap away (nothing cut on a small phone)", () => {
  const ui = readFileSync(new URL("../../web/js/game/livebattle-ui.js", import.meta.url), "utf8");
  assert.match(ui, /lb-ground-full/);
  assert.match(css, /\.lb-ground\.open \.lb-ground-full \{ display: block; \}/);
  assert.match(css, /\.lb-ground \{[^}]*height: 2\.8em/, "still two lines high: the arena above never moves");
  // translated whole, then its first sentence taken: the catalogs hold whole texts (in Arabic, "A little faster." showed
  // in English when the English was cut first)
  assert.match(ui, /trText = tr && tr\.text \? t\(tr\.text\) : ""/);
  assert.match(ui, /const full = trText,/);
});

test("every ground's name and text is in the Arabic and Russian catalogs (the ground line shows them translated)", async () => {
  const { TERRAIN } = await import("../../web/js/game/battlemap.js");
  for (const lang of ["ar", "ru"]) {
    const cat = JSON.parse(readFileSync(new URL(`../../web/i18n/${lang}.json`, import.meta.url), "utf8"));
    const missing = Object.values(TERRAIN).flatMap((tr) => [tr.name, tr.text].filter((s) => s && !cat[s]));
    assert.deepEqual(missing, [], `${lang}: grounds not translated`);
  }
});

test("no help paragraph under the moves, on any screen (the owner, 2026-12-12: \"unnecessary and feels cluttered\")", () => {
  assert.doesNotMatch(css, /\.lb-help\b/);
  assert.doesNotMatch(readFileSync(new URL("../../web/js/game/livebattle-ui.js", import.meta.url), "utf8"), /lb-help/);
});
