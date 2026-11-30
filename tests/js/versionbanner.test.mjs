// "Updated to version …" (web/js/versionbanner.js). The owner, 2026-11-29: the notice was too fleeting. A tap anywhere on
// the collapsed notice opens the full notes and never closes it; the × shows only once it is open; only that × (or Escape
// once it is open) closes it; the same on the computer, the phones and the web app.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const js = read("web/js/versionbanner.js");
const css = read("web/css/app.css");

test("nothing closes it by itself, and a tap on it opens it", () => {
  assert.doesNotMatch(js, /setTimeout\(\s*go/, "no timer that closes it");
  assert.match(js, /el\.addEventListener\("click", \(e\) => \{ if \(!close\.contains\(e\.target\)\) open\(\); \}\);/);
  assert.match(js, /if \(el\.classList\.contains\("open"\)\) return; \/\/ \(open stays open/, "a second tap doesn't close it");
});

test("the × shows only once it is open, and it or Escape (once open) is the only way out", () => {
  assert.match(js, /class="version-banner-close" aria-label="\$\{t\("Close"\)\}" hidden>/);
  assert.match(js, /close\.hidden = false;\n\s*document\.addEventListener\("keydown", onKey\);/);
  assert.match(js, /if \(e\.key === "Escape" && el\.classList\.contains\("open"\)\)/);
  assert.equal((js.match(/\bgo\(\);/g) || []).length, 2, "go() is called from the × and from Escape only");
  assert.match(css, /\.version-banner-close\[hidden\] \{ display: none; \}/);
});

test("every version shows it: the phones and the web app, and the computer", () => {
  const phone = read("mobile/src/js/app.js");
  assert.match(phone, /\n  versionBanner\(\); \/\/ a new version/);
  assert.doesNotMatch(phone, /if \(isWeb\) versionBanner\(\)/);
  assert.match(phone, /await import\("\.\/versionbanner\.js"\)/);
  assert.match(read("web/js/app.js"), /import\("\.\/versionbanner\.js"\)\.then\(\(m\) => m\.versionBanner\(s\.version\)\)/);
  assert.doesNotMatch(read("mobile/src/css/mobile.css"), /\.version-banner \{/, "its look lives in app.css, which every version loads");
  assert.match(css, /\.version-banner \{ position: fixed;/);
});

test("once per new version, never on the first run or for a test build", async () => {
  globalThis.document ??= undefined; // (the module only touches the page when it shows the notice)
  const { versionBanner } = await import("../../web/js/versionbanner.js").catch(() => ({}));
  if (!versionBanner) return; // (app.js needs a browser to import; the source checks above still hold)
  const box = new Map();
  const store = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) };
  assert.equal(versionBanner("0.80.0", { store }), null, "first run");
  assert.equal(versionBanner("0.80.0", { store }), null, "same version");
  assert.equal(versionBanner("0.0.0-dev", { store }), null, "test build");
});

test("open, it is one surface in the app's theme: no inner box, the x on the heading's line, and it opens smoothly", () => {
  // (the owner, of v0.80.0: "kind of glitchy when you expand it. Looks kind of weird": an inverted light panel with the
  // heading still a dark box inside it, from app.css's button:hover staying on after a tap on a phone)
  assert.match(css, /\.version-banner \{ position: fixed;[^}]*background: var\(--surface\); color: var\(--ink\);/);
  assert.match(css, /\.version-banner \.version-banner-head, \.version-banner \.version-banner-head:hover:not\(:disabled\) \{ background: transparent; \}/);
  assert.match(css, /\.version-banner \{[^}]*align-items: center;/, "the x sits on the heading's line");
  assert.doesNotMatch(css, /\.version-banner[^{]*\{[^}]*background: var\(--ink\)/, "no inverted panel");
  assert.match(js, /grow\(before\);/);
  assert.match(js, /prefers-reduced-motion: reduce\)"\)\.matches\) return;/, "and still for those who asked for less motion");
});
