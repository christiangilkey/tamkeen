// The opening mark: the logo, a spinner and "Opening Tamkeen…" from the page itself, until the first screen takes its
// place (decision 67 A, the owner, 2026-12-05: "Decision 67, I agree. It should be pick A."; his phone showed an empty
// dark page while the web app loaded).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("both pages show the mark before any code runs, and the first screen replaces it", () => {
  for (const f of ["web/index.html", "mobile/src/index.html"]) {
    assert.match(read(f), /<main id="view" tabindex="-1"><div class="boot-mark" role="status"><img src="icons\/icon-192\.png" width="72" height="72" alt=""><span class="spinner"><\/span><p>Opening Tamkeen…<\/p><\/div><\/main>/, f);
  }
  const css = read("web/css/app.css");
  assert.match(css, /\.boot-mark img \{ border-radius: var\(--r-s\); \}/, "a picture's corner");
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{ \.boot-mark \.spinner \{ animation: none; \} \}/);
  const app = read("mobile/src/js/app.js");
  assert.match(app, /const opening = !!view\.querySelector\(":scope > \.boot-mark"\);\n\s+if \(!opening\) view\.innerHTML = "";/);
  assert.match(app, /if \(turn !== routeTurn\) return; \/\/ left while its files were arriving\n\s+if \(opening\) view\.innerHTML = "";/,
    "kept while the first screen's files arrive, not an empty page");
  for (const l of ["ar", "es", "zh"]) assert.ok(JSON.parse(read(`web/i18n/${l}.json`))["Opening Tamkeen…"], l);
});
