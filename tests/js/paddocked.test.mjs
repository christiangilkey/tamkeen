// A controller on the cards docked beside a game (the farm, the fishing pond: game/reviewplay.js), and the button
// guide's words. The game's page is a dialog to screen readers, but to the controller it is the reviewer's screen:
// A turns the card and the answer buttons are mapped as in the plain reviewer (the owner, 2026-11-30: the docked cards
// got no card buttons, A pressed whatever was highlighted). The guide said "Select" in English in Arabic.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const read = (p) => readFileSync(join(root, p), "utf8");
const pad = read("web/js/gamepad.js");
const review = read("web/js/pages/review.js");

test("a game's page with the reviewer docked in it is not a box over the page", () => {
  assert.match(pad, /filter\(\(el\) => el\.getClientRects\(\)\.length && !dockedIn\(el\)\)/);
  assert.match(pad, /function dockedIn\(el\) \{ return el\.classList\.contains\("live-wrap"\) && !!el\.querySelector\("\.rv\.rv-docked"\); \}/);
  // the game pages are still dialogs (so a page without the cards docked stays a box), and the reviewer docks in them
  assert.match(read("web/js/game/farmpage.js"), /class="live-wrap farm-wrap" role="dialog"/);
  assert.match(read("web/js/game/fishing-ui.js"), /class="live-wrap fish-wrap" role="dialog"/);
  assert.match(review, /class="rv\$\{dock \? " rv-docked" : ""\}"/);
  // the highlight still reaches the game's own buttons beside the cards
  assert.match(pad, /rv\.classList\.contains\("rv-docked"\) && rv\.closest\("\.live-wrap"\)/);
});

test("a game's choice box over the docked cards is still a box (Y opens it, B closes only it)", () => {
  assert.match(read("web/js/game/cue-ui.js"), /class="cue-box game-sheet" role="dialog"/);
  assert.match(pad, /choice: \{ can: \(\) => !!choices && !!choices\.can\(\)/);
});

test("while a spot check covers the docked cards, A is the check's and the cards wait", () => {
  assert.match(review, /const padReady = \(\) => [^\n]*&& !hold\(\);/);
  assert.match(review, /turn: \{\n\s+can: \(\) => !!showing \|\| !hold\(\),/);
});

test("the button guide's Select and Options are translated in every language", () => {
  const codes = ["ar", "ca", "ceb", "de", "es", "fa", "fr", "hi", "it", "ja", "ko", "pt", "ru", "th", "tl", "zh"];
  for (const c of codes) {
    const d = JSON.parse(read(`web/i18n/${c}.json`));
    assert.ok(d.Select && d.Select !== "Select", `${c}: Select`);
    assert.ok(d.Options, `${c}: Options`);
    if (c !== "fr") assert.notEqual(d.Options, "Options", `${c}: Options`);
  }
  // a name printed on a controller is never put through the translator (Options on a PlayStation pad stays Options)
  assert.match(pad, /<b class="pl-key\$\{colour\}" translate="no">/);
});
