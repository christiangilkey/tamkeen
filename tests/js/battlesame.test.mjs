// Every battle on the same screen (prototype battle_same; the owner, 2026-12-27: "They should all be running the same,
// like, look, style, button layout, all that stuff ... PvP specifically matches should be multiple choice"). The template
// is Adventure. With the switch off every battle is as it was: each new rule waits for a class only the switch adds.
import { ON } from "./fixtures/before-new-year.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { CHOICE, formOf, kindOf } from "../../web/js/game/battleform.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const css = read("web/css/app.css"), LIVE = read("web/js/game/livebattle-ui.js"), ADV = read("web/js/game/adventure-ui.js");
const HEAD = "every battle on Adventure's screen (prototype battle_same)";
const from = css.indexOf(HEAD), next = css.indexOf("/* ---------- ", from), part = css.slice(from, next < 0 ? undefined : next);

test("it waits for the owner behind one switch", () => {
  assert.equal(ON.battle_same, true);
  assert.match(LIVE, /const SAME = feature\("battle_same"\);/);
  assert.match(LIVE, /if \(SAME\) el\.classList\.add\("lb-same"\);/);
});

test("off, the stylesheet is as before: each new rule needs a class only the switch adds", () => {
  assert.ok(from > 0);
  const rules = part.slice(part.indexOf("*/") + 2).replace(/\/\*[\s\S]*?\*\//g, "");
  let seen = 0;
  for (const m of rules.matchAll(/([^{}]+)\{[^{}]*\}/g)) {
    for (const one of m[1].trim().split(/,(?![^(]*\))/)) { seen++; assert.match(one, /\.lb-same|\.lb-foot|\.lb-line/, one.trim()); }
  }
  assert.ok(seen > 25);
  assert.doesNotMatch(css.slice(0, from), /\.lb-same|\.lb-foot|\.lb-line/);
  // (the line under the picture is made with the switch only)
  assert.match(LIVE, /const lineEl = SAME && !ADV \? h\(/);
});

test("what each battle asks: people's matches four answers, everything else the card, a raid its own question for now", () => {
  const q = (setup) => formOf(setup).question;
  assert.deepEqual([...CHOICE].sort(), ["class", "friend", "practice", "ranked"]);
  for (const mode of ["wild", "gym", "rental"]) assert.equal(q({ mode }), "card", mode);
  for (const setup of [{ mode: "ranked", net: {} }, { mode: "class", net: {} }, { mode: "friend" }, { mode: "rental", practice: true }]) assert.equal(q(setup), "choice", JSON.stringify(setup));
  assert.equal(q({ mode: "adventure", net: { raid: true, adventure: true } }), "card");
  assert.equal(q({ mode: "raid", net: { raid: true } }), "walk");
  assert.equal(kindOf({ mode: "rental", practice: true }), "practice");
});

test("a pause wherever nobody else is in the battle", () => {
  const p = (setup) => formOf(setup).pause;
  for (const setup of [{ mode: "wild" }, { mode: "gym" }, { mode: "rental" }, { mode: "friend" }, { mode: "adventure", net: { raid: true, adventure: true } }, { mode: "raid", net: { raid: true, practice: true } }]) assert.equal(p(setup), true, JSON.stringify(setup));
  for (const setup of [{ mode: "ranked", net: {} }, { mode: "class", net: {} }, { mode: "raid", net: { raid: true, practice: false } }]) assert.equal(p(setup), false, JSON.stringify(setup));
  assert.match(LIVE, /const HOLDS = !NET \|\| ADV \|\| \(SAME && FORM\.pause\);/, "off: as before");
});

test("the measures are Adventure's own", () => {
  // half and half on a computer, the same columns; the moves' rows, on a phone and on a computer
  const flat = (s) => s.replace(/\s+/g, " ");
  const cols = "grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr) auto;";
  assert.ok(flat(ADV).includes(cols) && flat(part).includes(cols));
  for (const row of ["--row: min(10.5vh, 84px); flex: 0 1 auto; min-height: 0; max-height: none; grid-auto-rows: minmax(var(--s-48), var(--row));", "--row: min(10.5vh, 112px);"])
    assert.equal(flat(css).split(row).length - 1, 2, row);
  assert.ok(flat(part).includes("height: min(100%, 520px)") && flat(ADV).includes("height: min(100%, 520px)"));
});

test("the slim buttons and the Jump bar come with it", () => {
  assert.match(LIVE, /const SLIM = SAME \|\| feature\("slim_moves"\);/);
  assert.match(ADV, /const BAR = JUMPS && \(feature\("slim_moves"\) \|\| feature\("battle_same"\)\);/);
});

test("a phone held sideways: the card beside the picture, not a sliver under it", () => {
  const at = part.indexOf("@media (orientation: landscape) and (max-height: 560px) {\n  .live-wrap.lb-same.rp-on { flex-direction: row; }");
  assert.ok(at > 0);
  assert.match(part.slice(at), /\.live-wrap\.lb-same\.rp-on > \.rp-dock \{ order: 2; flex: 1 1 0; min-width: 0; \}/);
});

test("a match's four answers stand in the card's place, on the card's frame, with the fight in view", () => {
  assert.match(LIVE, /const DOCKED = SAME && !WALK;/, "off, the question lies over the fight as before; a raid's own waits for its card");
  assert.match(LIVE, /if \(DOCKED\) \{ \$\("\.lb-quiz"\)\.classList\.add\("rp-dock", "lb-choice"\); el\.append\(\$\("\.lb-quiz"\)\); \}/);
  // every way the box goes away gives the picture its place back
  assert.equal((LIVE.match(/\$\("\.lb-quiz"\)\.hidden = true/g) || []).length, 1, "in one place, shutQuiz");
  assert.match(LIVE, /if \(DOCKED\) \{ el\.classList\.remove\("rp-on"\);/);
  // the frame is the card's own picture, light and dark
  const review = read("web/css/review.css");
  for (const pic of ["panel_step.png", "panel_step_dark.png"]) assert.ok(part.includes(pic) && review.includes(pic), pic);
  // each part has a row of its own, so the verdict never moves the answers
  for (const [cls, row] of [["bar", 2], ["ask", 3], ["q", 4], ["options", 5], ["foot", 6]]) assert.match(part, new RegExp(`\\.lbq-${cls} \\{ grid-area: ${row} / 1 / ${row + 1} / -1;`), cls);
});

test("the names in the bars are measured again while the battle runs, and a lone Done is as wide as its card", () => {
  assert.match(LIVE, /if \(SAME && now - namesAt > 500\) \{ namesAt = now; .*w\.scrollWidth > w\.clientWidth\) \{ fitted\.delete\(w\); fitOne\(w\); \}/);
  assert.match(part, /\.lb-same \.lb-end-buttons > \[hidden\] \+ button \{ grid-column: 1 \/ -1; \}/);
});
