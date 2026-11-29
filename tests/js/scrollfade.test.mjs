// A soft fade where a column that scrolls cuts its content off (the owner, 2026-11-29, of the Session complete screen:
// "where it cuts off the UI that's scrollable, it should show like a fading, so that way the user knows it's
// scrollable"), and the pixel font without its broken "fi" ligature ("first time" read "Arst time").
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("a column fades at the bottom while there is more below, at the top once scrolled, and not at all at the ends", async () => {
  globalThis.getComputedStyle = (el) => ({ overflowY: el.oy || "auto" });
  const { shadeColumn } = await import("../../web/js/scrollhint.js");
  const col = (scrollTop, clientHeight, scrollHeight, oy) => {
    const cls = new Set();
    return { scrollTop, clientHeight, scrollHeight, oy, cls, classList: { toggle: (c, on) => (on ? cls.add(c) : cls.delete(c)) } };
  };
  const at = (...a) => { const c = col(...a); shadeColumn(c); return [...c.cls].sort().join(" "); };
  assert.equal(at(0, 300, 800), "vs-more", "the top: more below");
  assert.equal(at(200, 300, 800), "vs-back vs-more", "the middle: both");
  assert.equal(at(500, 300, 800), "vs-back", "the bottom: only the top fades");
  assert.equal(at(0, 300, 300), "", "everything fits: no fade");
  assert.equal(at(0, 300, 800, "visible"), "", "a column that doesn't scroll: no fade");
});

test("the Session complete screen and the sheets, popups and lists are watched; the fade is a mask, not a bar", () => {
  const js = read("web/js/scrollhint.js");
  assert.match(js, /const COLUMNS = "\.vscroll, \.rv-docked \.rv-panel-body, \.rv-panel, \.game-sheet-body, \.modal-body,/);
  assert.match(js, /if \(node\.matches\(COLUMNS\)\) attachColumn\(node\);/);
  const css = read("web/css/media.css");
  assert.match(css, /\.vs-more \{ -webkit-mask-image: linear-gradient\(to bottom, #000 calc\(100% - 48px\), transparent\); mask-image:/);
  assert.match(css, /\.vs-back \{ -webkit-mask-image: linear-gradient\(to bottom, transparent, #000 32px\);/);
});

test("the pixel font has no ligatures wherever it is set (its fi read as a wrong letter)", () => {
  for (const p of ["web/css/app.css", "web/css/review.css"]) {
    const css = read(p);
    const set = css.match(/font-family: var\(--fun-font\);[^;]*;?/g) || [];
    assert.ok(set.length > 0, p);
    for (const rule of set) assert.match(rule, /font-variant-ligatures: none/, `${p}: ${rule}`);
  }
});
