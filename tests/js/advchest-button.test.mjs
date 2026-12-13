// Adventure chests on a phone (owner, 2026-12-12, v0.91.0: "chests don't work, tapping the button does nothing").
// The tap did work: with too few loose letters, use() said "25 loose letters needed" at the arena's top, ~440 px above
// the thumb, for 1.8 s, and the grey button gave the full price, so a short tap read as "nothing happens".
// Now the grey button says what's still missing, the line sits just above the button for 3 s, and the button shakes
// (a fade with reduce motion). Every card prompt in a run sits behind the one shield (a.seal / a.picking).
// The UI files need the page (app.js), so this reads their source, as adventure.test.mjs does.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../../web/js/game/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const UI = read("adventure-ui.js"), CHUI = read("advchests-ui.js"), AB = read("advbattle.js");

test("the grey chest button names how many more letters are needed, for every lettered chest", () => {
  // paint() hands the run's letters to the button text
  assert.match(UI, /CHUI\.buttonText\(near, adv\.letters\);/);
  // the shortfall only when letters (not cards or a fight) are what's missing
  assert.match(CHUI, /export function buttonText\(near, have = null\)/);
  assert.match(CHUI, /const short = !near\.can && near\.why === "letters" && have !== null && n > have \? n - have : 0;/);
  for (const line of ["Open the satchel · {0} more letters", "Open the big chest · {0} more letters + {1} cards",
    "Uncover the Muffle cart · {0} more letters", "Open the cloaked chest · {0} more letters"]) {
    assert.ok(CHUI.includes(`t("${line}"`), line);
  }
});

test("tapping a chest you can't afford yet: the line by the button says how many more, and the button shakes", () => {
  const use = UI.slice(UI.indexOf("async function use()"), UI.indexOf("async function use()") + 1400);
  const short = use.slice(use.indexOf("if (!near.can)"), use.indexOf("return;", use.indexOf("if (!near.can)")));
  assert.ok(short, "use() handles a chest that can't be opened yet");
  assert.match(short, /t\("\{0\} more loose letters needed: beat foes to find more\.", Math\.max\(1, near\.letters - a\.run\.letters\)\), 3000\)/);
  assert.match(short, /say\.classList\.add\("near"\); place\(\);/);
  assert.match(short, /btn\.classList\.remove\("short"\); void btn\.offsetWidth; btn\.classList\.add\("short"\);/);
  // place() puts a "near" line just above the button (it follows the button when the strip wraps or the relic shows)
  assert.match(UI, /say\.style\.top = say\.classList\.contains\("near"\) && !say\.hidden && !btn\.hidden \? `\$\{Math\.max\(0, btn\.offsetTop - say\.offsetHeight - 8\)\}px` : "";/);
  // any other line or item card goes back to its usual place
  assert.match(UI, /const speak = \(text, ms = 1800, icon = null\) => \{ say\.classList\.remove\("has-card", "near"\);/);
  assert.match(UI, /say\.classList\.remove\("near"\); say\.classList\.add\("has-card"\);/);
  // the shake, and only a fade with reduce motion (DESIGN.md)
  assert.match(UI, /\.adv-act\.short \{ animation: adv-short \.36s ease-in-out; \}/);
  assert.match(UI, /@media \(prefers-reduced-motion: reduce\) \{ \.adv-act\.short \{ animation: adv-short-fade \.6s ease-in-out; \} \}/);
  assert.match(UI, /@keyframes adv-short-fade \{ 50% \{ opacity: \.5; \} \}/);
});

test("every card prompt in a run is behind the same shield", () => {
  // satchel, every chest, the shrine and the Waystone open through openSeal (a.seal); a cart's or shrine's three
  // stay shielded while chosen from (a.picking); foes, hazards and logs all ask shielded(a)
  assert.match(AB, /const shielded = \(a\) => !!a\.seal \|\| !!a\.picking \|\| a\.inst\.time < a\.popUntil;/);
  assert.match(UI, /AB\.openSeal\(/);
  const hurts = AB.match(/LB\.hurtFrom\(a\.inst, "me"/g) || [];
  const guarded = AB.match(/if \(!shielded\(a\) && !\(m\.grace > 0\)\) events\.push\(\.\.\.LB\.hurtFrom\(a\.inst, "me"/g) || [];
  assert.ok(guarded.length >= 2, "logs and hazards check the shield");
  assert.ok(hurts.length >= guarded.length);
});
