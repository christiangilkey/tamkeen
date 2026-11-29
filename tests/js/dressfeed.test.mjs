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
  // a pat outside shows it is pleased, with no word popup (the owner's rule for outside)
  assert.match(habitat, /if \(outside\(\)\) emote\("love", 1\.6\);\n\s*else \{ sayWord\(\); showAbout\(\); \}/);
});

test("the dresser and the Hungry tag open the same sheets", () => {
  assert.match(habitat, /if \(dressFeedOn\(\)\) dressSheet\(\); else go\("mine"\);/);
  assert.match(habitat, /if \(hungryNow && dressFeedOn\(\)\) hungryTag\.firstElementChild\.onclick = /);
});

test("Dress up keeps the wearing rules: an egg a hat and a back item only, a winged creature nothing on its back", () => {
  assert.match(ui, /export const slotsFor = \(c\) => \(isEggNow\(c\) \? \["hat", "back"\] : ORDER\);/);
  assert.match(ui, /return wearProblem\(c, anyBack\) === "wings" \? "wings" : "";/);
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

test("the boxes are the game's raised pixel buttons", () => {
  assert.match(css, /\.hab-act \{[^}]*background: var\(--game-night-3\)/);
  assert.match(css, /\.habitat-scene:has\(\.hab-acts:not\(\[hidden\]\)\) \.hab-hungry \{ visibility: hidden; \}/);
});
