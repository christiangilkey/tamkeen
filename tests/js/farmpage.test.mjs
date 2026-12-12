// The farm page (prototype "farm_page", web/js/game/farmpage.js; the owner, 2026-11-27: "tapping on the farm icon ...
// should just pop open a farming page", "each interaction with them should require a question answered").
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PROTOTYPES } from "../../web/js/prototype.js";

const src = (f) => readFileSync(new URL(`../../web/js/game/${f}`, import.meta.url), "utf8");

test("released for everybody in v0.78.0; the code still asks its switch", () => {
  assert.equal(PROTOTYPES.farm_page.released, true, "released for everybody in v0.78.0");
  const h = src("habitat.js");
  assert.match(h, /feature\("farm_page"\) \? tile\("garden", "farm\/seedstand", "Farming"\)/, "Home's Garden tile is Farming with it (the owner's word)");
  assert.match(h, /if \(feature\("farm_page"\)\) openFarm\(/, "and opens the farm page");
  assert.match(h, /if \(feature\("farm_page"\) && inPen\(x, y, fw, fh\)\) \{ sfx\("tick"\); openFarm\(/, "so does a tap anywhere in the village's farm pen");
});

test("the docked cards do the jobs (no question panel of the page's own since 2026-11-28); a growing plant can be dug up from its card", () => {
  // The owner, 2026-11-28: no Quick play ("That entire option shouldn't be available"), and "Yes, add the way to dig up
  // plants if the user selects it": a tap on a growing (or resting) plant opens its card with Dig up; its seed comes back
  // (farm.js digUp, as before); an empty or ripe plot waits for the cards.
  const p = src("farmpage.js");
  assert.doesNotMatch(p, /async function ask\(|farmp-ask|pickQuestion|answerQuestion/, "no question panel left");
  // (and since 2026-11-28 the farm loop: an empty plot's tap, or the plant card's "Next crop", opens what grows there next)
  assert.match(p, /if \(s && s\.ripe\) return;\n {4}flash = \{ key, until: performance\.now\(\) \+ 420 \};\n {4}sfx\("tick"\);\n {4}const plan = loopOn\(\) \? \(\) => openPlotPlan\(key, \{ changed: \(\) => paint\(\) \}\) : null;\n {4}if \(!s\) \{ if \(plan\) plan\(\); return; \}\n {4}plantCard\(key, \{ dig: \(\) => digPlot\(key\), plan \}\);/);
  assert.match(p, /const err = digUp\(game, key\);\n {4}finish\("dig", key, s\.crop, true, err \|\| \{ stage: s\.wilted \? WILTED : s\.stage \}\);/, "dug up, its moment played, the seed back");
  assert.match(src("farm-ui.js"), /buttons: \[\.\.\.\(dig && !s\.ripe \? \[\{ word: "Dig up"/, "the card's Dig up (never on a ripe plant)");
});

test("no watering chain (the owner, 2026-11-30: \"it takes up space for no reason\"); nothing pays for speed; the harvest gets its rarity reveal", () => {
  const p = src("farmpage.js");
  assert.doesNotMatch(p, /coins|gems|\.glow \+=|glow \+=/, "no pay anywhere on the page");
  assert.doesNotMatch(p, /farmp-chain|CHAIN_MAX|chain\+\+/, "no chain: no bar, no count, no rising note");
  assert.match(p, /sfx\("chain1"\); \} \/\/ \(one note: no rising chain\)/, "a right watering still makes its one sound");
  assert.match(p, /const field = \$\("\.farmp-field"\);\n\s+const shown = reveal\(r\.tier >= EPIC \? null : field, \{ rolled: true, tier: r\.tier, reward: null \}/, "a big find over the whole screen, where it fits");
  // (a chip is never wider than where it plays: reveal.js fits its words to that, so none run off a phone's edges)
  assert.match(src("reveal.js"), /const maxWidth = opts\.maxWidth \?\? \(opts\.left == null && opts\.right == null && roomW > 0 \? roomW : null\);/);
  assert.match(src("game.js"), /\/\^chain\[1-9\]\$\/\.test\(kind\)/, "the chain's rising note");
});

test("big plots: at most about four columns across a phone, never under a fingertip; a near miss counts", () => {
  const p = src("farmpage.js");
  assert.match(p, /const cell = Math\.max\(rp \? 24 : 44, Math\.min\(W \/ \(Math\.min\(w, 4\.2\) \+ \(EDGE \* 2\) \/ CELL\), \(H \/ fieldH\(\)\) \* CELL, \(\(H - TOP_CHIPS - BOTTOM_CHIPS\) \/ plotsH\) \* CELL, 120\)\);/,
    "the plots always between the chips on the field's grass");
  assert.match(p, /const k = Math\.max\(1, Math\.floor\(\(cell \/ CELL\) \* dpr\)\) \/ dpr;/, "whole screen pixels to an art pixel: crisp");
  assert.match(p, /return bd < CELL \? best : null;/);
});

test("a wider field than the screen scrolls to its first plots whenever its size changes (as when the cards beside it close)", () => {
  // (the bug: closing the docked cards made the field bigger but left it scrolled to its empty western end)
  const p = src("farmpage.js");
  assert.match(p, /if \(canvas\.style\.width !== was\) toStart\(\);/, "fit() re-anchors on any new size");
  assert.match(p, /function toStart\(\) \{\n {4}const field = \$\("\.farmp-field"\);\n {4}field\.scrollLeft = getComputedStyle\(field\)\.direction === "rtl" \? 0 : field\.scrollWidth;/);
  // (since 2026-11-28 the cards never close on their own page: Done closes the farm, so there is nothing to refit)
  assert.match(p, /ended: \(\) => \{ rp = null; close\(\); \}/, "Done at the end of the cards closes the farm");
});

test("in the village, a tap anywhere in the farm's pen (plots, paths, its fence) opens the farm page; no plot's sheet opens there", async () => {
  const { FIELD, fieldLeft, inPen, spotXY } = await import("../../web/js/game/farmmap.js");
  for (const [w, hh] of [[3, 3], [12, 6]]) {
    for (let r = 0; r < hh; r++) for (let c = 0; c < w; c++) assert.ok(inPen(spotXY(c, r).x, spotXY(c, r).y, w, hh), `plot ${c},${r}`);
    assert.ok(inPen((fieldLeft(w) - 1) * 16 + 4, (FIELD.y + 1) * 16, w, hh), "the fence on its west side");
    assert.ok(inPen((FIELD.right + 1) * 16 + 12, (FIELD.y + hh) * 16 + 8, w, hh), "the fence's corner by the gap");
    assert.ok(!inPen((FIELD.right + 3) * 16, (FIELD.y + 1) * 16, w, hh), "the grass beyond it walks");
  }
  const h = src("habitat.js");
  assert.ok(h.indexOf('if (feature("farm_page") && inPen(x, y, fw, fh))') < h.indexOf("const sp = plotAt(x, y, fw, fh);"), "the pen is asked first");
  assert.match(src("farmpage.js"), /openFence\(\{ changed: \(\) => \{ fit\(\); paint\(\); \} \}\)/, "the fence is on the farm page: growing the field");
});

test("outdoor pictures never stay missing after a failed load: the scenes' caches ask again (render.artCache)", () => {
  const r = src("render.js");
  const fn = r.slice(r.indexOf("export function artCache("), r.indexOf("/** A picture from game-art/ written straight into the page"));
  assert.match(fn, /else failed\.set\(file, Date\.now\(\)\)/, "a failed load is remembered with its time");
  assert.match(fn, /Date\.now\(\) - when > FORGET_MS \+ 1000/, "and asked for again once loadImage forgets the failure");
  const h = src("habitat.js");
  assert.doesNotMatch(h, /in decorArt\)\) \{ decorArt\[[^\]]+\] = null; loadImage/, "decorations: no ask-once cache");
  assert.doesNotMatch(h, /if \(!\(p in yardImgs\)\)/, "the yard's and farm's pictures: no ask-once cache");
  assert.match(h, /else setTimeout\(\(\) => \{ if \(!disposed\) loadArt\(k, f\); \}, 21000\)/, "the scene's own art asks again too");
  assert.doesNotMatch(src("farmpage.js") + src("farm-ui.js"), /const pics = \{\};/, "the farm page and its card too");
});

test("after an answer, the right word is said (as battles and the pond say it), on the farm page and the farm's card", () => {
  const ui = src("farm-ui.js");
  const fn = ui.slice(ui.indexOf("export function sayAnswer("), ui.indexOf("// ---------- the farm's question card"));
  assert.match(fn, /s\.game_sound === false\) return;/, "game sound off: not said");
  assert.match(fn, /cardSayer\(snippetPlayer\(\)\.playSnippet, \{ popup: false \}\)/, "the shared sayer: the card's recording, the voice settings, the device");
  assert.match(fn, /farmPlayer\.said\(v, answerPart\(v, getGame\(\)\)\)/, "the word, or its sentence (answersay.js)");
  assert.match(ui, /answerQuestion\(game, q\.uid, correct\);\n {6}sayAnswer\(q, vocab\);/);
});

test("watering plays the splash the owner picked (farm/splash.png, with its Aseprite source) on the farm page and the farm's card", () => {
  for (const f of ["farmpage.js", "farm-ui.js"]) assert.match(src(f), /pic\("farm\/splash\.png"\)/, f);
  assert.ok(readFileSync(new URL("../../game/art-src/terrain/aseprite/farm_splash.aseprite", import.meta.url)).length > 0);
  assert.ok(readFileSync(new URL("../../web/game-art/farm/splash.png", import.meta.url)).length > 0);
});

test("ripe crops sparkle one at a time, taking turns slowly, on the yard's farm and the farm page (the owner, 2026-11-28)", () => {
  // "I feel like there's way too much sparkling happening here with all the plants"
  const h = src("habitat.js");
  assert.match(h, /const TWINKLE_MS = 4 \* 170, TWINKLE_EVERY = TWINKLE_MS \+ 2000;/, "a twinkle, then about 2 s of quiet");
  assert.match(h, /const twinkling = due\.length && phase < TWINKLE_MS \? due\[Math\.floor\(now \/ TWINKLE_EVERY\) % due\.length\] : null;/);
  assert.match(h, /if \(st\.ripe && art\.ready && twinkling === sp\.key\) drawSheet/, "a ripe crop only in its turn");
  assert.match(h, /if \(art\.ready && twinkling === `b\$\{b\.i\}`\) drawSheet/, "and a building with glow waiting shares the turns");
  const p = src("farmpage.js");
  // (the ripe plots counted, then the turn's one found among them in order: no new list each frame)
  assert.match(p, /if \(ripeN && now % 2800 < 800\) \{ let n = Math\.floor\(now \/ 2800\) % ripeN;/);
  assert.match(p, /if \(s && s\.ripe && !m && twinkling === key\)/);
  assert.doesNotMatch(p, /Math\.floor\(now \/ 400 \+ p\.x\) % 3 === 0/, "no longer a third of them at once");
});

test("the harvest card sits over the field, not at the top of the page over the title (the owner, 2026-11-29)", async () => {
  const { readFileSync } = await import("node:fs");
  const read = (f) => readFileSync(new URL(`../../web/${f}`, import.meta.url), "utf8");
  // the shared reveal sits at the top of its host, which must be positioned: the field was not, so the card went to
  // the top of the page
  assert.match(read("css/app.css"), /\n\.farmp-field \{ position: absolute; inset: 0; overflow-x: auto;/); // (positioned: absolute in the stage since layout B)
  const js = read("js/game/farmpage.js");
  assert.match(js, /reveal\(r\.tier >= EPIC \? null : field, \{ rolled: true, tier: r\.tier, reward: null \}/, "a big find still takes the whole screen");
  assert.match(js, /card\.style\.left = `\$\{Math\.round\(field\.scrollLeft \+ field\.clientWidth \/ 2\)\}px`;/, "in the middle of what is on screen, however far a wide field is scrolled");
});

test("layout B (the owner, 2026-11-30): the field fills the room above the cards, its meadow round it, the chips on its grass", () => {
  const p = src("farmpage.js");
  assert.match(p, /<div class="farmp-stage">\n\s+<div class="farmp-field"><canvas[^>]*><\/canvas><\/div>\n\s+<div class="farmp-today"><\/div>\n\s+<div class="farmp-tools">/);
  assert.match(p, /<\/div>\n {4}<div class="farmp-foot"><\/div>/, "the cards' line under the field, the cards themselves untouched");
  assert.match(p, /const sceneW = \(\) => fieldW\(\) \+ padX \* 2, sceneH = \(\) => fieldH\(\) \+ padT \+ padB;/, "the meadow is in the picture: the light and rain cover it");
  assert.match(p, /x: padX \+ EDGE \+ \(w - 1 - c\) \* CELL \+ CELL \/ 2, y: padT \+ EDGE \+ 14 \+ r \* CELL \+ CELL \/ 2/);
  const css = readFileSync(new URL("../../web/css/app.css", import.meta.url), "utf8");
  assert.match(css, /\.farmp-stage \{ position: relative; flex: 1 1 auto;/);
  assert.match(css, /\.farmp-tools \{ position: absolute; inset-inline: var\(--s-8\); bottom: var\(--s-8\);/);
  assert.doesNotMatch(css, /\.farmp-chain/);
});
