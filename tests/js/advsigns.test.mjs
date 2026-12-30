// Run with: node --test tests/js/advsigns.test.mjs
// The ways out of an area (game/advsigns.js): a signpost in the world, the words on the button under the window, nothing over the
// picture (Chris, 2026-12-30: "This 3 constant floating image thing ... is just obnoxious").
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SEAL_STEP, drawPost, sealFrame, wayWords } from "../../web/js/game/advsigns.js";

const read = (f) => readFileSync(new URL(`../../web/js/game/${f}`, import.meta.url), "utf8");

test("a way's words: the word learned, its meaning, the place and its chests; a sealed door's two lines", () => {
  assert.deepEqual(wayWords({ kind: "arch", title: "نار", word: true, ar: true, sub: "fire", name: "Ember ridge", chests: 4 }), { word: "نار", first: "fire", second: "Ember ridge · 4 chests" });
  assert.deepEqual(wayWords({ kind: "arch", title: "Ember ridge", word: false, sub: null, name: null, chests: 1 }), { word: "", first: "Ember ridge", second: "1 chest" });
  assert.deepEqual(wayWords({ kind: "sealed", title: "Sealed door", sub: "Secret place · 1 flashcard", chests: null }), { word: "", first: "Sealed door", second: "Secret place · 1 flashcard" });
  assert.deepEqual(wayWords({ kind: "fog", title: "Road under fog", sub: "You can't see where it leads", chests: 3 }).second, "You can't see where it leads · 3 chests");
  assert.equal(wayWords(null), null);
});

test("nothing is written over the picture: the signpost has a picture and no words, and nobody draws signs above it", () => {
  const did = [], g = new Proxy({}, { get: (_, k) => (...q) => did.push([k, ...q]), set: () => true });
  drawPost(g, 100.4, 50, { element: "ember" }, (f) => f);
  assert.ok(did.some((d) => d[0] === "drawImage" && d[1] === "icon/type_ember.png"));
  assert.ok(!did.some((d) => d[0] === "fillText"));
  for (const d of did.filter((x) => x[0] === "drawImage")) assert.ok(d.slice(2).every(Number.isInteger), "whole pixels");
  assert.doesNotMatch(read("adventure-draw.js"), /drawSigns/);
  assert.match(read("adventure-ui.js"), /near\.label && wayWords\(near\.label\)/);
});

test("the four pegs of a shop that never stood there are gone", () => {
  assert.doesNotMatch(read("bossplaces.js"), /things\.push\([^;]*shop_place/);
});

test("what the signs say: nothing that isn't so, and the number from the rules", () => { // (advdoors-ui.js needs a page to run in: its text)
  const ui = readFileSync(new URL("../../web/js/game/advdoors-ui.js", import.meta.url), "utf8");
  assert.match(ui, /title: t\("Road under fog"\), sub: t\("You can't see where it leads"\), chests: chestsIn\(/);
  assert.match(ui, /title: t\("Sealed door"\), sub: sealedSub\(sealed\.cards\)/);
  assert.doesNotMatch(ui, /harder guardian"/);
  for (const f of ["advdoors-ui", "adventure-ui", "advitems"]) assert.doesNotMatch(readFileSync(new URL(`../../web/js/game/${f}.js`, import.meta.url), "utf8"), /"[^"\n]*\breal cards?\b[^"\n]*"/i, f);
});

test("three seals break one after the other, then the door opens", () => {
  assert.deepEqual([0, SEAL_STEP, 2 * SEAL_STEP, 3 * SEAL_STEP, 3 * SEAL_STEP + 300].map(sealFrame), [1, 2, 3, 4, 5]);
});

