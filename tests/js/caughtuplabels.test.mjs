// The reviewer's "All caught up" / "Session complete" panel (web/js/pages/review.js), on its own and docked under the
// pond and the farm: every label on it is in the app's language. The fishing chat's Arabic check, 2026-11-30: "words
// learned" still showed in English. Short lower-case labels like it pass the extractor's rules by (they read like
// class names), so they are listed in tools/i18n/extra.txt; the weekdays under "Coming back to you" are the app's
// language's too, not the browser's.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const LABELS = ["remembered first time", "nothing waiting", "chance of recalling a learned word", "words reviewed", "words learned",
  "new words started", "known for 3 weeks +", "best run", "new words waiting", "XP", "words in review"];

test("the caught-up panel's labels go through t(), and its weekdays are in the app's language", () => {
  const js = read("web/js/pages/review.js");
  const panel = js.slice(js.indexOf('panel.innerHTML = `<div class="rv-panel-body">'), js.indexOf('panel.querySelector(".rv-done")'));
  for (const k of LABELS) assert.ok(panel.includes(`t("${k}")`), k);
  assert.doesNotMatch(panel.replace(/t\("[^"]*"\)/g, ""), /\? "[a-z]/, "no bare lower-case label left in a ternary");
  assert.match(js, /toLocaleDateString\(uiLanguage\(\) \|\| undefined, \{ weekday: "short" \}\)/);
});

test("each of them is extracted and translated in every language", () => {
  const ids = new Map(JSON.parse(read("tools/i18n/strings.json")).map((x) => [x.k, x.id]));
  const langs = readdirSync(new URL("../../tools/i18n/tr/", import.meta.url));
  assert.equal(langs.length, 16);
  for (const k of LABELS) {
    assert.ok(ids.has(k), `${k} is in strings.json`);
    for (const l of langs) {
      const tr = JSON.parse(read(`web/i18n/${l}.json`));
      assert.ok(typeof tr[k] === "string" && tr[k].trim(), `${k} in ${l}`);
    }
  }
});
