// "What's new" as a small living card and a page (web/js/notescard.js; Chris, 2026-12-30: "more flashy and non intrusive").
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { linesOf, newestMajor, whatsNew } from "../../web/js/whatsnew.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const js = read("web/js/notescard.js"), css = read("web/css/notescard.css");

test("behind its switch, and only for a major release: today's bar stays without it", () => {
  const bar = read("web/js/versionbanner.js");
  assert.match(bar, /const card = feature\("notes_card"\) \?/);
  assert.ok(bar.indexOf("!majorSince(last, version)) return null;") < bar.indexOf("if (card) { card(last); return null; }"));
  assert.match(bar, /return showVersionBanner\(version, whatsNew\(last, version\)\);/);
});

test("it comes at a calm moment, once, and goes by itself", () => {
  assert.match(js, /export const STAY_MS = 12000;/);
  assert.match(js, /busyReason\(doc\)/, "no card, fight, popup, typing or playing (webupdate.js BUSY)");
  assert.match(js, /querySelector\("\.vc-full, /, "nor a call");
  assert.match(js, /calm\(\) && quiet\(\) \? showCard/, "nor while something is being touched: the page's lower edge moves when it comes");
  assert.match(js, /if \(left <= 0 && quiet\(\)\) go\(\);/, "nor does it go under a finger");
  assert.match(js, /if \(!card\) return;\n\s*clearInterval\(timer\);\n\s*try \{ store\.removeItem\(WAITS\);/, "seen once, forgotten");
  const main = new RegExp(/const MAIN = \/(.+)\/;/.exec(js)[1]);
  for (const h of ["", "#/", "#/library", "#/vocab", "#/friends"]) assert.ok(main.test(h), h);
  for (const h of ["#/episode/3", "#/chat/a", "#/welcome", "#/reels/play", "#/books"]) assert.ok(!main.test(h), h);
});

test("its pictures and styles come only when it shows, and every version of the app carries them", () => {
  for (const page of ["web/index.html", "mobile/src/index.html"]) assert.ok(!read(page).includes("notescard"), page);
  for (const f of ["game-art/notes/boss.png", ...["scene", "main", "combat", "textures"].map((n) => `screenshots/notes/${n}.webp`)]) assert.ok(existsSync(new URL(`../../web/${f}`, import.meta.url)), f);
  const build = read("mobile/scripts/build-www.mjs");
  assert.ok(build.includes('"js/notescard.js"') && build.includes('"css/notescard.css"'));
});

test("less movement: it stands still", () => {
  assert.match(css, /prefers-reduced-motion: reduce\) \{ \.nc-place, \.nc-boss \{ animation: none; \} \}/);
  assert.match(js, /if \(!still\(\)\) sparkle\(top\);/);
});

test("1.0.0's first three lines are Chris's, whole, and their pictures stand beside them", () => {
  assert.equal(newestMajor(), "1.0.0");
  assert.deepEqual(linesOf("1.0.0"), whatsNew("0.99.11", "1.0.0"), "opened from the Changelog: this version's lines only");
  const l = whatsNew("0.99.11", "1.0.0");
  assert.equal(l[0], "A fully built true main game with 12 unique bosses all with different mechanics, 8 mini bosses, and tons of new enemies.");
  assert.equal(l[1], "Completely rebuilt combat system. (More fun features building on this being worked on)");
  assert.equal(l[2], "A mountain of new textures. (Many more being worked on and will release soon)");
});
