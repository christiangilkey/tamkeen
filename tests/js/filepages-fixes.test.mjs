// Your files as real pages (file_pages, released in v0.89.0): the owner's two bugs of 2026-12-07, "The page reader is
// missing text" (a page of the Arabic Basic Course, its print moved and doubled) and "The word popup doesn't work only
// in files". web/js/pagefiles.js, web/js/pagelayout.js and the page's lines in web/css/app.css.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { drawnOps } from "../../web/js/pagefiles.js";
import { findFields, joinRuns, lineText } from "../../web/js/pagelayout.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const SHADDA = String.fromCharCode(0x651), TANWEEN = String.fromCharCode(0x64b);
const run = (text, x, w, base = 100, size = 20) => ({ text, x, w, base, size, dir: "rtl" });

test("the page without its print skips the letters in the list PDF.js draws, not in page.getOperatorList's", () => {
  // getOperatorList's list is made without PDF.js's joining of operations (a Word underline, "save, move, box,
  // restore", is one when drawn): after each, its places were out by three and the wrong operations were skipped
  const src = read("web/js/pagefiles.js");
  const draw = src.slice(src.indexOf("async function drawPdf"), src.indexOf("export async function pdfPage"));
  assert.ok(!draw.includes("getOperatorList"), "no second list");
  assert.ok(draw.includes("operationsFilter = (i) => { const ops = drawnOps(task); return !(ops && text.has(ops.fnArray[i])); };"));
  assert.ok(draw.includes("task = page.render({ canvasContext: ctx, viewport, annotationMode: mode, operationsFilter });"));
  // the render task's own list, where this PDF.js keeps it (a new PDF.js that moves it fails here, not on a page)
  const ops = { fnArray: [1, 2, 3] };
  assert.equal(drawnOps({ _internalRenderTask: { operatorList: ops } }), ops);
  assert.equal(drawnOps(null), null);
  assert.equal(drawnOps({}), null);
  const pdfjs = read("web/js/vendor/pdfjs/pdf.min.mjs");
  assert.ok(pdfjs.includes("class RenderTask{_internalRenderTask=null;"));
  assert.ok(pdfjs.includes("this.operatorList=s;"));
  assert.ok(pdfjs.includes("this.gfx.executeOperatorList(this.operatorList,this.operatorListIdx,this._continueBound,this.stepper,this._operationsFilter)"));
});

test("a line's pieces begun apart are one line, and an underline under two of them is no place to write", () => {
  // the pieces a hair apart in height: the right one, then the left one (too far to join yet), then the middle one
  const lines = joinRuns([run("الأنفية التي", 600, 200, 100), run("مخاطية", 100, 100, 100.1), run("تصاحبها إفرازات", 210, 380, 100.2)]);
  assert.deepEqual(lines.map((l) => l.text), ["الأنفية التي تصاحبها إفرازات مخاطية"]);
  assert.deepEqual([lines[0].x0, lines[0].x1], [100, 800]);
  // two pieces of one line with an underline under the words across both: an underline, not a blank to write on
  const two = [{ text: "عادة تصاحبها إفرازات", dir: "rtl", x0: 257, x1: 809, base: 765, size: 30 },
               { text: "مخاطية", dir: "rtl", x0: 197, x1: 251, base: 765, size: 30 }];
  assert.deepEqual(findFields({ lines: two, hr: [{ x0: 200, x1: 310, y: 770 }], w: 1000, h: 1400 }), []);
  // a rule with no words over it still is one
  assert.equal(findFields({ lines: two, hr: [{ x0: 200, x1: 600, y: 840 }], w: 1000, h: 1400 }).length, 1);
});

test("a shadda drawn on its own goes with its word; pieces lying over each other read in order", () => {
  // (a browser's PDF: the shadda's own piece sits 0.42 of a letter below the line's baseline)
  const lines = joinRuns([run("ت", 515, 8, 588, 30), run("ص", 489, 26, 588, 30), run("ل", 484, 6, 588, 30), run(SHADDA, 499, 0, 600.6, 30),
                          run("ر", 490, 10, 640.5, 30)]);
  assert.deepEqual(lines.map((l) => l.text), [`تص${SHADDA}ل`, "ر"], "no line of a mark alone");
  // "فوراً": "ور" given from where the alef after it begins, the tanween a piece of its own
  assert.equal(lineText([run("ف", 212.2, 4), run("ور", 199.7, 12.4), run("ا", 200.3, 3.1), run(TANWEEN, 200.2, 0)], "rtl"), `فورا${TANWEEN}`);
});

test("a justified Arabic line keeps its narrow spaces; a word's letters stay together", () => {
  // gaps of 0.14 of a letter between words, 0.03 inside them (after a letter that doesn't join)
  const t = lineText([run("و", 810, 13, 175, 36), run("ق", 800, 12, 175, 36), run("د", 784, 15, 175, 36), run("ا", 771, 8, 175, 36),
                      run("عتادت", 700, 70, 175, 36)], "rtl");
  assert.equal(t, "وقد اعتادت");
  // left to right text keeps the old rule
  assert.equal(lineText([{ text: "ab", x: 0, w: 20, base: 1, size: 20, dir: "ltr" }, { text: "cd", x: 23, w: 20, base: 1, size: 20, dir: "ltr" }]), "abcd");
});

test("on a page only the words take a tap: a line's box over another line's word doesn't", () => {
  const css = read("web/css/app.css");
  const line = css.slice(css.indexOf(".pv-line { position: absolute;"), css.indexOf(".pv-t {"));
  assert.ok(line.includes("pointer-events: none; }"));
  assert.ok(line.includes(".pv-line .w { pointer-events: auto; }"));
});
