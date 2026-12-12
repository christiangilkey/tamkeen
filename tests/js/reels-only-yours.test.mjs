// Run with: node --test tests/js/
// Reels come only from the user (the owner, 2026-12-11): "lets get rid of the popular in language button, I want it to
// only pull from saves or from sending it to the tamkeen app or pasting the link in", and "Get rid of the Which reels
// selecter, it will only pull the saved or sent reels". So there is no "Which reels?" choice, no "Popular in ...", no
// "Only my creators" or "A mix", no creators list and no "How many?": the Reels page goes straight to the user's saves,
// with a box to paste a reel's link, and a reel shared to Tamkeen still arrives as before.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const PAGE = read("web/js/pages/reels.js");
const CSS = read("web/css/reels.css");
const PHONE = read("mobile/src/js/reels-phone.js");

test("the Reels page has no choice of which reels, no creators and no popular ones", () => {
  for (const gone of ["Which reels?", "reel-mode", "Popular in", "Only my creators", "A mix of both", "My creators", "reel-popular",
    "How many?", "reel-n-want", "/reels/batch", "reels:count", "info.selected"]) {
    assert.ok(!PAGE.includes(gone), `reels.js still has ${gone}`);
  }
  assert.ok(!/info\.mode\b/.test(PAGE), "reels.js still reads info.mode");
  for (const gone of [".reel-modes", ".reel-chip", ".reel-drop", ".reel-howmany", ".reel-count "]) assert.ok(!CSS.includes(gone), gone);
  assert.ok(!/mode: "saved"|modes:|popular:|mine: \[\]/.test(PHONE), "the phone's view sends no choice either");
});

test("it goes straight to the user's saves, with a box to paste a reel's link", () => {
  assert.ok(PAGE.includes("<strong>Reels from my Instagram saves</strong>"));
  assert.ok(!PAGE.includes("<strong>Choose a collection</strong>"), "no heading over the drop-down, which says it already");
  assert.ok(!/title: "\d\. /.test(PAGE), "no step numbers in the tour");
  assert.ok(PAGE.includes(`<form class="row reel-paste" id="reel-link">`), "the app on the computer and the phone");
  assert.ok(PAGE.includes(`<form class="row" id="reel-link" style="gap:8px">`), "the web app's link box");
  // Both boxes add the pasted reel the way a ticked save is added.
  const add = /const addLink = \(text\) => \{[\s\S]*?start\("\/reels\/saved\/send", \{ codes: \[m\[1\]\] \}\);/.exec(PAGE);
  assert.ok(add, "addLink sends the one reel");
  assert.equal(PAGE.match(/addLink\(e\.target\.querySelector\("input"\)\.value\)/g).length, 2);
});

test("the empty list says where reels come from, never 'Get reels'", () => {
  assert.ok(!/Get 10 reels|press “Get reels”|Choose which reels you want/.test(PAGE));
});
