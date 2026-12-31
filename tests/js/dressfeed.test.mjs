// Dress up and Feed, easy to find (prototype "dress_feed", 2026-11-28). The owner: "I feel like there should be an easier way
// to see how to dress up and how to feed your creature", and his pick: "tapping the creature shows three boxes to the right of
// it showing Feed, Dress up and Pat".
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const ui = read("web/js/game/dressfeed-ui.js");
const habitat = read("web/js/game/habitat.js");
const css = read("web/css/app.css");

test("a prototype row (released for everyone in v0.80.0, the owner's say-so), checked by feature()", async () => {
  const { PROTOTYPES } = await import("../../web/js/prototype.js");
  assert.ok(PROTOTYPES.dress_feed, "the row is there, released or not");
  assert.match(ui, /export const dressFeedOn = \(\) => feature\("dress_feed"\);/);
});

test("tapping the creature opens the boxes beside it: Feed, Dress up and Pat (no Feed for an egg)", () => {
  assert.match(habitat, /if \(dressFeedOn\(\) && \(pressed \|\| onBody\(x, y\)\)/);
  assert.match(habitat, /<div class="hab-acts" role="menu" hidden><\/div>/);
  assert.match(ui, /if \(!isEggNow\(c\)\) list\.push\(\{ id: "feed", word: "Feed"/);
  assert.match(ui, /list\.push\(\{ id: "dress", word: "Dress up", pic: "nav_wardrobe" \}, \{ id: "pat", word: "Pat", pic: "heart_full" \}\);/);
  // on its right, or its left where the scene ends; a door still goes straight through
  assert.match(habitat, /const left = x \+ gap \+ w <= W - 2 \? x \+ gap : Math\.max\(2, x - gap - w\);/);
  assert.match(habitat, /!\(inRoom\(\) && !pressed && tapIn\(x, y\) === "door"\)/);
  assert.match(habitat, /if \(!acts\.hidden\) \{ closeActs\(\); return; \}/, "a tap anywhere else puts them away");
  // a pat says a word over its head in every scene (the owner, 2026-11-30: "petting your creature anywhere should have
  // the word thing pop up above his head, like it does in the cottage now"); the line under its name tag is the cottage's
  assert.match(habitat, /sfx\("pet"\);\n\s*sayWord\(\);\n\s*if \(!outside\(\)\) showAbout\(\);\n\s*\}/);
  assert.match(habitat, /const top = look\.stage === "egg" \? 36 : beastHeight\(look\) \* creatureScale\(\) - 4;/, "over its head at its size outside too");
});

test("the dresser and the Hungry tag open the same sheets", () => {
  assert.match(habitat, /if \(dressFeedOn\(\)\) dressSheet\(\); else go\("mine"\);/);
  assert.match(habitat, /if \(hungryNow && dressFeedOn\(\)\) hungryTag\.firstElementChild\.onclick = /);
});

test("Dress up keeps the wearing rules: an egg a hat and a back item only, a winged creature nothing on its back", () => {
  assert.match(ui, /export const slotsFor = \(c\) => \(isEggNow\(c\) \? \["hat", "back"\] : ORDER\);/);
  assert.match(ui, /return wearProblem\(c, \{ id: `\$\{slot\}\/x`, slot \}\);/, "a whole slot by the same rules (wings; no place for a shirt)");
  assert.match(ui, /const cant = worn \? "" : wearProblem\(c, it\);/, "every item is checked by rules.wearProblem");
  assert.match(ui, /reshape\(game, index, \{ variant: o\.id \}\);/, "colourings through rules.reshape");
});

test("Feed lists every food: the baker's, the farm's crops and the basket's fish, the favourites first", () => {
  assert.match(ui, /kind: "food"/);
  assert.match(ui, /kind: "crop"/);
  assert.match(ui, /kind: "fish"/);
  assert.match(ui, /feedCrop\(game, e\.key, null, now, FEEDS_PER_DAY\)/);
  assert.match(ui, /feedFish\(game, i, now\)/);
  assert.match(ui, /sort\(\(a, b\) => \(b\[0\]\.loved - a\[0\]\.loved\) \|\| a\[1\] - b\[1\]\)/);
  assert.match(ui, /marketStall\("baker"\); go\("market"\);/);
});

test("a colouring not earned yet opens a popup in the sheet's own look with how to earn it; one it has is put on with a tap", () => {
  // (the owner, 2026-11-29: "it should have a pop-up in the same style as this screen is that shows you how to unlock each costume")
  assert.match(ui, /if \(!o\.open\) \{ lockedColouring\(c, o\); return; \}/);
  assert.match(ui, /reshape\(game, index, \{ variant: o\.id \}\);/, "an earned one: one tap, as before");
  assert.match(ui, /const \{ body, close \} = sheet\(title, "nav_wardrobe", \{ over: true \}\);/, "over the Dress up sheet, the same panel");
  assert.ok(ui.includes("portrait(o.look || { ...outOfSkin(c), show: null, variant: o.id }, 144)"), "it on this creature, big");
  assert.ok(ui.includes("textContent: o.line ? o.line : `${t(o.why)}.`"), "the game's own rule (data.VARIANTS how, through rules.variantOptions)");
  assert.match(ui, /bar\.querySelector\("span"\)\.textContent = progressText\(o\);/, "how far it has got, for a feat");
  assert.match(ui, /const prize = prizeOf\(o\.id\);/, "and the thing to wear that comes with it");
  assert.doesNotMatch(ui, /toast\(t\(o\.why\)\)/, "no fleeting toast any more");
  assert.match(ui, /cant \? \(\) => cantWear\(c, it, cant\)/, "a thing it can't wear says why the same way");
  assert.match(css, /\.df-pop \{ width: min\(380px, 100%\); \}/);
});

test("the skin for beating the Word Collector is a tile among the colourings, in Dress up and on the creature's page (Chris, 2026-12-30)", () => {
  const read = (f) => readFileSync(new URL(`../../web/js/game/${f}`, import.meta.url), "utf8"), page = read("creatures.js"), own = read("halo-ui.js");
  for (const src of [ui, page]) { assert.match(src, /const skin = skinOption\((c|g)\)/); assert.ok(src.includes("...(skin ? [skin] : [])]) {"), "the last tile of the same grid"); }
  assert.match(own, /export function lettersPlace[^\n]*\n  if \(!feature\("run_end"\) \|\| asSkin\(\)/, "no row of its own any more");
  assert.match(own, /open: hasHalo\(c\), on: inSkin\(c\)/, "earned by each creature, stored as before");
});

test("the boxes are the game's raised pixel buttons", () => {
  assert.match(css, /\.hab-act \{[^}]*background: var\(--game-night-3\)/);
  assert.match(css, /\.habitat-scene:has\(\.hab-acts:not\(\[hidden\]\)\) \.hab-hungry \{ visibility: hidden; \}/);
});

test("a pat's word over its head moves the Hungry tag aside while it shows", () => {
  assert.match(css, /\.habitat-scene:has\(\.pet-word:not\(\.muffle-say\):not\(\[hidden\]\)\) \.hab-hungry \{ visibility: hidden; \}/);
});
