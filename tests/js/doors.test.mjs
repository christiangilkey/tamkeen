// Content as doors (prototype "content_doors"): web/js/doors.js, components/doorspage.js, pages/library.js.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DOORS, bigCover, doorHref, doorOf, doorsFor, isDoorAll, lineOf } from "../../web/js/doors.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const library = read("web/js/pages/library.js");
const kindsText = library.slice(library.indexOf("const KINDS = ["), library.indexOf("];", library.indexOf("const KINDS = [")));
const kinds = [...kindsText.matchAll(/key: "(\w+)"/g)].map((m) => m[1]);

test("content_doors is a prototype until the owner says otherwise", () => assert.equal(PROTOTYPES.content_doors.released, false));

test("every section of Content is behind exactly one door, and every door leads to sections there are", () => {
  for (const k of kinds) {
    if (k === "home" || isDoorAll(k)) continue;
    assert.equal(DOORS.filter((d) => d.kinds.includes(k)).length, 1, k);
  }
  for (const d of DOORS) for (const k of [...d.kinds, ...(d.holds || []), ...(d.all ? [d.key] : [])]) assert.ok(kinds.includes(k), `${d.key}: ${k}`);
});

test("the five doors the owner chose come first, and there are never more than eight", () => {
  assert.deepEqual(DOORS.slice(0, 5).map((d) => d.key), ["learn", "watch", "listen", "read", "speak"]);
  assert.ok(DOORS.length <= 8);
});

test("a door with nothing for this learner isn't shown (no class, no class door)", () => {
  const mine = doorsFor((k) => !["classroom", "dli", "netflix"].includes(k));
  assert.ok(!mine.some((d) => d.key === "class"));
  assert.deepEqual(mine.find((d) => d.key === "watch").kinds, ["youtube", "reels", "videos"]);
});

test("somebody with a class or DLI material finds its door first; the others keep the owner's order", () => {
  assert.deepEqual(doorsFor((k) => k !== "netflix").map((d) => d.key), ["class", "learn", "watch", "listen", "read", "speak", "files", "saved"]);
  assert.deepEqual(doorsFor((k) => !["netflix", "dli", "classroom"].includes(k)).map((d) => d.key), ["learn", "watch", "listen", "read", "speak", "files", "saved"]);
});

// (the owner, 2026-12-28, of the podcasts list: "its not supper clear which are" ready)
test("as doors, a row says where its words stand in one place of one height, and Test waits for them", () => {
  const css = read("web/css/libraryhome.css"), paint = library.slice(library.indexOf("function paintState("), library.indexOf("const stopWriting"));
  assert.match(css, /\.dr-state \{[^}]*height: 44px/);
  for (const word of ["Ready", "Failed", "Transcribe", "Retry", "Write it here"]) assert.ok(paint.includes(`"${word}"`), word);
  assert.match(paint, /platform === "desktop" && ep\.has_audio/); // (elsewhere has_audio only means a copy in Google Drive)
  assert.match(library, /feature\("content_test"\) && ep\.status === "done"/);
  assert.match(library, /if \(doors && card && !isNetflix\(ep\)\) \{ paintState\(row\); return; \}/);
});

test("Movies/TV, unfinished, is never offered by a door", () => {
  assert.match(library, /key: "netflix",[^\n]*when: \(\) => feature\("movies_tv"\)/);
  assert.match(library, /movies: has\("netflix"\)/);
});

test("old links show their section under its door", () => {
  assert.equal(doorOf("youtube").key, "watch");
  assert.equal(doorOf("watch").key, "watch");
  assert.equal(doorOf("home"), null);
  assert.equal(doorHref(DOORS[0]), "#/library?show=courses");
  assert.equal(doorHref(DOORS[1]), "#/library?show=watch");
});

test("each door has its colour, white is readable on it (4.5:1), and the stylesheet types no colour", () => {
  const app = read("web/css/app.css"), css = read("web/css/libraryhome.css");
  const lum = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  for (const d of DOORS) {
    const hex = app.match(new RegExp(`--door-${d.key}: (#[0-9a-f]{6});`));
    assert.ok(hex, d.key);
    assert.ok(1.05 / (lum(hex[1]) + 0.05) >= 4.5, `${d.key} ${hex[1]}`);
    assert.ok(css.includes(`--door: var(--door-${d.key})`), d.key);
  }
  assert.ok(!/#[0-9a-f]{3,8}\b/i.test(css.slice(css.indexOf("Content as doors")).replace(/#[a-z]+-[a-z-]+/g, "")));
});

test("small things: the line joins names, YouTube's picture is the big one", () => {
  assert.equal(lineOf(["Words", "Grammar"], "en"), "Words, Grammar");
  assert.equal(bigCover("https://i.ytimg.com/vi/abc_-1/mqdefault.jpg"), "https://i.ytimg.com/vi/abc_-1/hqdefault.jpg");
  assert.equal(bigCover("https://example.test/a.jpg"), "https://example.test/a.jpg");
});

test("the phone apps get the new files, and Content opens on the doors", () => {
  const build = read("mobile/scripts/build-www.mjs");
  for (const f of ["js/doors.js", "js/components/doorspage.js"]) assert.ok(build.includes(`"${f}"`), f);
  assert.match(library, /if \(doorsOn\(\)\) return "home";/);
});
