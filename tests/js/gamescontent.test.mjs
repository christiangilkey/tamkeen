// Home is "Games" and Library is "Content" (prototype "games_content"; the owner, 2026-11-27: "maybe we should rename
// the home page to games", "Library can be renamed to content", and "I also don't think the good morning thing in the
// home page is necessary"), and "Continue" moves from Home to the Library's Home (with "library_home": "have the last
// thing we listened to/used be on the library home page"). The pages need a browser, so most of this reads the source.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { tabName } from "../../web/js/tabnames.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("released for everybody in v0.78.0: Home is Games and Library is Content", () => {
  assert.equal(PROTOTYPES.games_content.released, true, "released for everybody in v0.78.0");
  assert.equal(tabName("home", "Home"), "Games");
  assert.equal(tabName("library", "Library"), "Content");
  assert.equal(tabName("vocab", "Vocab"), "Vocab");
  const tabs = read("web/js/tabnames.js");
  assert.match(tabs, /key === "home" \? t\("Games"\) : key === "library" \? t\("Content"\) : name/);
});

test("the tabs are renamed in every version, their addresses unchanged", () => {
  for (const f of ["web/js/app.js", "mobile/src/js/app.js"]) assert.match(read(f), /applyTabNames\(\); \/\/ \(Home → Games, Library → Content/, f);
  // (the pages' own HTML says so too, so the bar shows the right names, and the game's icon, before the code has run:
  // the owner's phone, 2026-12-05, showed "Home · Library" on the empty page while the web app loaded)
  assert.match(read("web/index.html"), /<a href="#\/" data-nav="home">Games<\/a>/, "the address stays #/");
  assert.match(read("web/index.html"), /<a href="#\/library" data-nav="library">Content<\/a>/);
  assert.match(read("mobile/src/index.html"), /<a href="#\/" data-nav="home"><span class="ico" data-icon="game"><\/span>Games<\/a>/);
  assert.match(read("mobile/src/index.html"), /<a href="#\/library" data-nav="library"><span class="ico" data-icon="library"><\/span>Content<\/a>/);
  const build = read("mobile/scripts/build-www.mjs");
  for (const f of ["js/tabnames.js", "js/components/continuecard.js"]) assert.ok(build.includes(`"${f}"`), f);
  assert.match(read("web/js/padmap.js"), /get title\(\) \{ return tabName\("home", "Home"\); \}/, "Settings → Controller too");
});

test("Home: no greeting with the prototype; Continue goes to the Library's Home", () => {
  const home = read("web/js/pages/home.js");
  assert.match(home, /const greet = !feature\("games_content"\);/);
  assert.match(home, /\$\{greet \? `<div><div class="hero-ar ar"/);
  assert.match(home, /const moved = feature\("library_home"\);\s*if \(!moved && await continueInto\(main, more, 3\)\)/);
  // On Content's Home it is part of the map (the owner picked the "orbit" design: "I like A more"): what is in progress,
  // each beside its section's bubble (components/homemap.js), with no card block above the map any more.
  const library = read("web/js/pages/library.js");
  assert.match(library, /const going = await inProgress\(3\)/);
  assert.match(library, /section: sectionOf\(it\)/);
  assert.match(library, /homeMap\(box\.querySelector\("\.lh-mapbox"\), \{ kinds, uses: byTime \? spent : homeUsage\(cards\),[^}]*rings, lang: courseLang, resume \}\)/);
  assert.ok(!library.includes("lh-continue") && !library.includes("lhResume"), "no old block, no trial switch");
  const map = read("web/js/components/homemap.js");
  assert.match(map, /const going = kinds\.length \? resume : \[\];/, "nothing in progress: the map as before");
  assert.match(map, /const biggest = \[\.\.\.nodes\]\.sort\(\(a, b\) => b\.r - a\.r\)\[0\];/);
  assert.match(map, /attach: sections\.has\(it\.section\) \? it\.section : biggest\.key/, "no section bubble: beside the biggest");
  assert.ok(!map.includes("resumeStrip") && !read("web/css/libraryhome.css").includes("lh-strip"), "the other design is gone");
});
