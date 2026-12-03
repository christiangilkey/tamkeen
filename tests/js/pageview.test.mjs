// A file shown as its real pages (prototype file_pages): where each line of a page sits (web/js/pagelayout.js), and
// the wiring that keeps it a prototype on every version.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirOf, fitLine, isWordy, joinRuns, keepLines, lineText, plainText, runsOf, scanLines, splitWide } from "../../web/js/pagelayout.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("a PDF's shaped Arabic letters become plain letters, without the space NFKC leaves before a lone mark", () => {
  assert.equal(plainText("ﻓﻲ ﺍﻟﺴﻮﻕ"), "في السوق");
  assert.equal(plainText("ﻻ"), "لا");
  assert.equal(plainText("ﻣﺰﺩﺣﻤﺎﹰ"), "مزدحماً"); // (U+FE70 is " ً" after NFKC)
  assert.equal(plainText("a  \n b"), "a b");
});

test("direction: right-to-left letters, other letters, or neither", () => {
  assert.equal(dirOf("في"), "rtl");
  assert.equal(dirOf("ﻓﻲ"), "rtl");
  assert.equal(dirOf("Hello"), "ltr");
  assert.equal(dirOf("привет"), "ltr");
  assert.equal(dirOf("١."), ""); // (Arabic-Indic digits run left to right, like any number)
  assert.equal(dirOf("3."), "");
});

// a run per letter, as Chrome's printing writes Arabic: x goes right to left, each letter its own item
const glyphs = (word, right, y, size = 20, adv = 9) => [...word].map((ch, i) => ({ str: ch, transform: [size, 0, 0, size, right - (i + 1) * adv, y], width: adv }));
const ID = [1, 0, 0, -1, 0, 800]; // a viewport that turns PDF y (up) into the screen's (down)

test("letter-by-letter Arabic runs join into one line in reading order, with spaces only at gaps", () => {
  const items = [...glyphs("ﻓﻲ", 500, 700), ...glyphs("ﺍﻟﺴﻮﻕ", 470, 700)];
  const lines = joinRuns(runsOf(items, ID, 1));
  assert.equal(lines.length, 1);
  assert.equal(lines[0].text, "في السوق");
  assert.equal(lines[0].dir, "rtl");
  assert.ok(Math.abs(lines[0].base - 100) < 0.01, "screen y");
});

test("a line read in drawn order is put in reading order: words, letters, numbers and mixed lines", () => {
  const run = (text, x, w, dir = dirOf(text)) => ({ text, x, w, size: 10, dir });
  // whole words drawn left to right in a right-to-left line
  assert.equal(lineText([run("السوق", 0, 30), run("في", 35, 12)]), "في السوق");
  // a number drawn a digit at a time inside Arabic, and a list number given as one piece in drawn order
  assert.equal(lineText([run("سنة", 50, 20), run("2", 10, 5), run("0", 15, 5), run("0", 20, 5), run("9", 25, 5), run("م", 0, 6)]), "م 2009 سنة".split(" ").reverse().join(" "));
  assert.equal(lineText([run("ماذا", 0, 30), run(".١", 34, 8)]), "١. ماذا");
  // an English cell beside an Arabic one keeps each in its own order, the Arabic first (the line runs right to left)
  assert.equal(lineText([run("crowded", 0, 40), run("مزدحم", 300, 30)]), "مزدحم crowded");
  // a left-to-right line stays as drawn
  assert.equal(lineText([run("Hello", 0, 30), run("world", 34, 30)]), "Hello world");
});

test("a full stop on its own run goes with the line beside it; lines far apart stay apart; turned text is left out", () => {
  const items = [
    { str: "Hello", transform: [12, 0, 0, 12, 100, 700], width: 30 },
    { str: "world", transform: [12, 0, 0, 12, 134, 700], width: 30 },
    { str: ".", transform: [12, 0, 0, 12, 164, 700], width: 3 },
    { str: "Next line", transform: [12, 0, 0, 12, 100, 680], width: 50 },
    { str: "Margin", transform: [0, 12, -12, 0, 20, 400], width: 40 },
    { str: "   ", transform: [12, 0, 0, 12, 300, 700], width: 10 },
  ];
  const lines = joinRuns(runsOf(items, ID, 1));
  assert.deepEqual(lines.map((l) => l.text), ["Hello world.", "Next line"]);
});

test("two columns on one baseline stay two lines", () => {
  const items = [
    { str: "Left column", transform: [12, 0, 0, 12, 50, 700], width: 60 },
    { str: "Right column", transform: [12, 0, 0, 12, 300, 700], width: 70 },
  ];
  assert.equal(joinRuns(runsOf(items, ID, 1)).length, 2);
});

test("kept lines are thousandths of the page, with their colour", () => {
  const [l] = keepLines([{ text: "x", dir: "ltr", x0: 100, x1: 300, base: 200, size: 20 }], 1000, 2000, () => "#123456");
  assert.deepEqual(l, { t: "x", dir: "ltr", x0: 100, x1: 300, y0: 91, y1: 103, size: 10, color: "#123456" });
});

test("a scan's lines: the reader's boxes, and the lines it wasn't sure of kept as print", () => {
  const ocr = [
    { text: "سأل أخوها", x0: 100, x1: 400, y0: 50, y1: 80, height: 30, conf: 91, least: 80 },
    { text: "ضحك البائع", x0: 120, x1: 400, y0: 100, y1: 130, height: 30, conf: 55, least: 20 },
    { text: "—", x0: 10, x1: 20, y0: 10, y1: 12, height: 2, conf: 95, least: 95 },
    { text: "", x0: 0, x1: 5, y0: 0, y1: 5, height: 5, conf: 99, least: 99 },
  ];
  const lines = scanLines(ocr);
  assert.equal(lines.length, 3);
  assert.equal(lines[0].dir, "rtl");
  assert.ok(!lines[0].unsure);
  assert.ok(lines[1].unsure, "a weak line keeps its print");
  assert.ok(lines[2].unsure, "a lone mark is never replaced");
  const kept = keepLines(lines, 1000, 1000);
  assert.equal(kept[0].y0, 50);
  assert.equal(kept[0].y1, 80);
  assert.equal(kept[1].unsure, 1);
});

test("a scanned table row read as one line is cut at its wide gap, each piece in its own direction", () => {
  const w = (text, x0, x1, conf = 90) => ({ text, x0, x1, y0: 100, y1: 120, conf });
  const row = { text: "crowded مزدحم", x0: 50, x1: 600, y0: 100, y1: 120, height: 20, conf: 80, least: 70,
    words: [w("crowded", 50, 130, 95), w("مزدحم", 520, 600, 60)] };
  const parts = splitWide([row]);
  assert.deepEqual(parts.map((p) => [p.text, p.x0, p.x1, p.conf]), [["crowded", 50, 130, 95], ["مزدحم", 520, 600, 60]]);
  const phrase = { ...row, text: "بدون ثمن", words: [w("ثمن", 520, 550), w("بدون", 556, 600)] };
  assert.equal(splitWide([phrase])[0], phrase, "an ordinary line stays whole");
  const two = splitWide([{ ...row, words: [w("ثمن", 300, 330), w("بدون", 336, 380), w("free", 50, 80), w("for", 10, 40)] }]);
  assert.deepEqual(two.map((p) => p.text), ["for free", "بدون ثمن"]);
  assert.equal(scanLines([row]).length, 2);
});

test("a line is stretched up to 30% to fill its box, beyond that its letters shrink", () => {
  assert.deepEqual(fitLine(110, 100), { stretch: 1.1, shrink: 1 });
  assert.deepEqual(fitLine(50, 100), { stretch: 0.7, shrink: 50 / 100 / 0.7 });
  assert.deepEqual(fitLine(200, 100), { stretch: 1.3, shrink: 1 });
  assert.deepEqual(fitLine(0, 100), { stretch: 1, shrink: 1 });
  assert.ok(isWordy("مرحبا") && !isWordy("12") && !isWordy("—"));
});

test("a prototype: hidden behind file_pages, its files in the phone build, kept on the device only", () => {
  assert.match(read("web/js/prototype.js"), /file_pages: \{[^}]*released: false/);
  const panel = read("web/js/components/lessonpanel.js");
  assert.match(panel, /feature\("file_pages"\)/);
  assert.match(read("web/js/components/lessonview.js"), /feature\("file_pages"\)/);
  const shared = read("mobile/scripts/build-www.mjs");
  for (const f of ["js/pagelayout.js", "js/pagefiles.js", "js/pagestore.js", "js/components/pageview.js"]) assert.ok(shared.includes(`"${f}"`), f);
  // nothing leaves the device: the page store is IndexedDB, and no new network call is made
  for (const f of ["web/js/pagefiles.js", "web/js/pagestore.js", "web/js/components/pageview.js"]) {
    assert.doesNotMatch(read(f), /fetch\(|api\(|supabase|XMLHttpRequest/, f);
  }
  // PDF.js keeps running without eval
  assert.match(read("web/js/pagefiles.js"), /isEvalSupported: false/);
});
