// Run with: node --test tests/js/
// The word popup's rows (Dictionary form, Form, Also…): the owner's picture, 2026-12-28, of "vi era": a long text started
// beside its label but its next lines ran back under the label. Each now has a column of its own.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("every row of the popup is a label and one value, so the value's lines stay together", () => {
  const src = read("web/js/components/wordbubble.js");
  const rows = src.split('<div class="wb-row').slice(1).map((r) => r.slice(0, r.indexOf("</div>")));
  assert.ok(rows.length >= 9, `${rows.length} rows found`);
  for (const row of rows) {
    assert.equal(row.split('class="wb-label"').length, 2, `one label: ${row}`);
    assert.match(row, /<\/span>\s*<span class="wb-val/, `its text in one element: ${row}`);
    assert.match(row, /<\/span>$/, `nothing after it: ${row}`);
  }
});

test("the two are columns; on a narrow phone the label stands above its text", () => {
  const css = read("web/css/app.css");
  assert.match(css, /\.wb-row \{[^}]*display: grid; grid-template-columns: 108px minmax\(0, 1fr\);/);
  assert.match(css, /@media \(max-width: 380px\) \{ \.wb-row \{ display: block;/);
});
