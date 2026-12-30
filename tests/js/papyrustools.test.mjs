// Everything a review card can do in Vocab it can do on the papyrus card of an attack (the owner, 2026-12-28: "I want to
// ensure that the cards still have the full functionality that they did before, to where like you could scroll down and add
// mnemonics, add to folder"). The card is the same reviewer, dressed, so what could go missing is: a part hidden by the
// papyrus rules, a part taken out by the dressing, or something the Vocab page hands the reviewer that a battle doesn't.
// A new button, box or tool on the card fails here until it is added to KNOWN, and tried on the papyrus card in a fight.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TOOLS } from "../../web/js/review/vocabedit.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const REVIEW = read("web/js/pages/review.js"), PLAY = read("web/js/game/reviewplay.js"), PAPER = read("web/js/game/cardpaper.js"), SHOW = read("web/js/game/papyruscard.js"), VOCAB = read("web/js/pages/vocab.js");
const CSS = ["app", "review", "gamelook"].map((f) => read(`web/css/${f}.css`)).join("\n").replace(/\/\*[\s\S]*?\*\//g, "");

const KNOWN = {
  front: ["rv-show"],
  back: ["notes", "rv-paste", "memo", "rv-trash", "rv-no", "rv-yes"],
  lines: ["rv-word", "rv-ans-meaning", "rv-ans-sentence", "rv-ans-trans", "rv-trans-ask", "rv-pic", "rv-pic-tip", "rv-listen", "rv-tools", "rv-tool-panel", "rv-source"],
  listen: ["play-word", "play-sent"],
  top: ["rv-x", "rv-newwords", "rv-streak", "rv-undo", "rv-gear"],
  tools: ["mnemonic", "sentence", "record", "folders", "important"],
};
const body = (name) => { const i = REVIEW.indexOf(`  function ${name}(v) {`); return REVIEW.slice(i, REVIEW.indexOf("\n  }\n", i)); };
const pressed = (html) => [...html.matchAll(/<(?:button|textarea|select|input)\b[^>]*?class="([\w-]+)/g)].map((m) => m[1]);

test("the list of what a card can do is whole: each button and box of its front and back, each line, each tool", () => {
  assert.deepEqual(pressed(body("front")), KNOWN.front);
  assert.deepEqual(pressed(body("back")), KNOWN.back);
  assert.deepEqual(pressed(body("paintListen")), KNOWN.listen);
  assert.match(body("paintListen"), /practiseButton\(/);
  for (const c of KNOWN.lines) assert.match(body("back"), new RegExp(`class="[^"]*\\b${c}\\b`), c);
  const head = REVIEW.slice(REVIEW.indexOf('<header class="rv-top">'), REVIEW.indexOf("</header>"));
  assert.deepEqual(pressed(head), KNOWN.top);
  assert.deepEqual(TOOLS.map((x) => x[0]), KNOWN.tools);
});

test("no rule of the papyrus card, or of a battle, hides one of them", () => {
  const may = [/\.rv-kind$/, /\[hidden\]$/, /\.pc-/, /::/, /\.rv-progress\.rv-nobar$/]; // (what the card is, new or a review: in the band at its head)
  // (the bar has nothing to tell for an attack, which is one card, nor in practice, which has no end: Chris, 2026-12-29. It is there for a thing of several cards)
  assert.match(REVIEW, /classList\.toggle\("rv-nobar", inGame && !c && \(going \|\| !!cardMoves\)\);/);
  const all = [...Object.values(KNOWN).flat(), "say-it", "vi-tool", "vi-panel", "rv-field", "rv-details", "rv-answer", "rv-back", "rv-front", "rv-meaning", "rv-sentence", "rv-settings", "rv-progress", "rv-clock", "rv-left", "rv-timer", "nm-mic", "folder-chip", "rv-mnemo", "vi-sent", "vi-rec"];
  // (in a fight: closing is the battle's own; its luck, streak and time boosts have no place there, as in Adventure since 2026-12-18)
  const known = ["rv-x", "rv-streak"];
  for (const [, sel, rule] of CSS.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!/display:\s*none|visibility:\s*hidden|pointer-events:\s*none/.test(rule) || !/papyrus|rv-docked|card-fight|lb-same|cards-hand|rp-dock/.test(sel)) continue;
    if (/\.pc-away|\.pc-gone|\.rp-held/.test(sel)) continue; // (marked and flying, or a spot check on top)
    for (const one of sel.replace(/:is\(([^()]*)\)/g, (_, list) => ` ${list.split(",").map((x) => x.trim()).join("|")} `).split(",")) {
      if (may.some((m) => m.test(one.trim()))) continue;
      for (const c of all) if (!known.includes(c)) assert.doesNotMatch(one, new RegExp(`\\.${c}(?![\\w-])[^ >+~]*\\s*$`), `${c} is hidden by ${one.trim()}`);
    }
  }
});

test("dressing the card only adds the sheet, the band and the arrow: nothing of the reviewer is taken out or drawn again", () => {
  assert.doesNotMatch(PAPER, /\.remove\(\)|replaceChildren|replaceWith|\.innerHTML\s*=/);
  assert.match(PAPER, /card\.prepend\(sheet\);/); assert.match(PAPER, /card\.append\(band, down\);/);
  assert.doesNotMatch(SHOW, /querySelector\("\.rv-(?:scroll|details|tools|back)[^"]*"\)\.(?:remove|replace|innerHTML)/);
});

test("a battle hands the reviewer all that Vocab does", () => {
  const at = (s, from) => { const i = s.indexOf("openReview({", from), cut = s.slice(i, s.indexOf("\n    });", i) > 0 ? s.indexOf("\n    });", i) : undefined); return cut; };
  const vocab = at(VOCAB, VOCAB.indexOf("function startReview(")), play = PLAY.slice(PLAY.indexOf("handle = openReview({"), PLAY.indexOf("if (!handle)"));
  const names = [...vocab.matchAll(/(?:^|[{,]\s*|\n\s*)(\w+)(?=[:,](?!:))/g)].map((m) => m[1]);
  for (const k of ["words", "allWords", "log", "playSnippet", "say", "onDelete", "folders", "setFolder", "newFolder", "onClose", "chooseFolder", "practiceFirst", "stopAudio"]) {
    assert.ok(names.includes(k), `Vocab: ${k}`);
    assert.match(play, new RegExp(`(?:^|[\\s{,])${k}(?=[:,])`), `a battle: ${k}`);
  }
});

test("more below: a sign while there is, none at the end, and nothing under it is kept from a finger", () => {
  assert.match(PAPER, /scrollHeight - face\.clientHeight - face\.scrollTop > 6/);
  assert.match(CSS, /\.pc-down \{[^}]*pointer-events: none/);
});

test("a notes box is as high as its text and its own edges: it never scrolls itself, so the wheel and a finger move the card", () => {
  const src = readFileSync(new URL("../../web/js/pages/review.js", import.meta.url), "utf8"), body = /function fit\(box\) \{([\s\S]*?)\n  \}/.exec(src)[1];
  const fit = new Function("box", body);
  for (const edge of [1, 2, 3]) { const box = { tagName: "TEXTAREA", scrollHeight: 48, clientHeight: 20, offsetHeight: 20 + 2 * edge, style: {} }; fit(box); assert.equal(box.style.height, `${48 + 2 * edge}px`); }
});
