// The Vocab page with nothing left to do and a goal that wants new words that aren't there (web/js/pages/vocab.js):
// the Review banner turns the brand's purple and its blue "Get words" button opens the Library's Words course;
// the long-term goal card no longer says it too. And the web app's Settings has "Get the app" as a section of its own.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("no new words left for the goal: the Review banner's Get words asks which way (Content, or Words on the next unit)", () => {
  const vocab = read("web/js/pages/vocab.js");
  assert.match(vocab, /getWords = !ready && o\.askable && noneLeft;/);
  assert.match(vocab, /banner\.classList\.toggle\("out", getWords\)/);
  assert.match(vocab, /getWords \? "Get words"/);
  assert.match(vocab, /if \(getWords\) openGetWords\(\); else startReview\(\);/);
  // (the owner, 2026-11-28: "ask if you want to find content to sentence mine ... or send you to the Words tab in Content")
  assert.match(vocab, /<strong>Learn from what you watch and read<\/strong>/);
  assert.match(vocab, /<strong>Learn the most common words<\/strong>/);
  assert.match(vocab, /location\.hash = empty \? "#\/library\?show=youtube" : "#\/library";/, "with nothing in Content, a kind that points at the + button");
  assert.match(vocab, /location\.hash = "#\/library\?show=courses&unit=next";/);
  const panel = read("web/js/components/coursepanel.js");
  assert.match(panel, /if \(openNext\) \{/);
  assert.match(panel, /if \(next\) \{ drawUnit\(next\.n\); return; \}/);
  const css = read("web/css/review.css");
  // (DESIGN.md, 2026-11-27: no purple banner; the same plain surface, its Get words button the screen's main, teal button)
  assert.match(css, /\.review-banner\.out[^{]*\{ border-color: var\(--line\); \}/);
  assert.match(css, /\.review-banner \.rb-go \{[^}]*background: var\(--teal\); color: var\(--teal-ink\);/);
  const goal = read("web/js/review/longgoalview.js");
  assert.doesNotMatch(goal, /No new words are waiting|lg-course|lg-add/, "the goal card leaves it to the banner");
});

test("the web app's Settings: Get the app is a section of its own, with a download for each device", async () => {
  const ui = read("web/js/components/settingsui.js");
  const list = ui.slice(ui.indexOf("export const SECTIONS = ["));
  assert.match(list, /^[^{]*\{ id: "getapp"/, "first in the list");
  assert.match(ui, /\{ s: "getapp", id: "getapp", label: "Get the app"[^}]*on: \["web"\] \}/);
  const phone = read("mobile/src/js/pages/settings.js");
  assert.match(phone, /hide: isWeb \? \[\] : \["getapp"\]/);
  for (const f of ["Windows-Setup.exe", "macOS-AppleSilicon.dmg", "Linux-x86_64.AppImage", "Android.apk", "iPhone.ipa"]) assert.ok(phone.includes(f), f);
  assert.match(read("web/js/pages/settings.js"), /hide: \["getapp"\]/);
  // (the names match the files the release attaches: the desktop updater's and the phone builds')
  const names = read("app/updates.py") + read(".github/workflows/android.yml") + read(".github/workflows/ios.yml");
  for (const f of ["Windows-Setup.exe", "macOS-AppleSilicon.dmg", "Linux-x86_64.AppImage", "Android.apk", "iPhone.ipa"]) assert.ok(names.includes(f), f);
});
