// A file shown as its real pages (prototype file_pages): where each line of a page sits (web/js/pagelayout.js), and
// the wiring that keeps it a prototype on every version.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { blockAt, cutBlanks, dirOf, fieldsOf, findFields, findRules, fitLine, isWordy, joinRuns, keepFields, keepLines, lineText, linePitch, moveField, newField, nextFieldId, plainText, runsOf, scanLines, splitWide, zoomFor } from "../../web/js/pagelayout.js";
import { cleanLesson, cleanSheet } from "../../web/js/lessons.js";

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
  for (const f of ["js/pagelayout.js", "js/pagefiles.js", "js/pagestore.js", "js/components/pagesheet.js"]) assert.ok(shared.includes(`"${f}"`), f);
  // nothing leaves the device: the page store is IndexedDB, and no new network call is made
  for (const f of ["web/js/pagefiles.js", "web/js/pagestore.js", "web/js/components/pagesheet.js"]) {
    assert.doesNotMatch(read(f), /fetch\(|api\(|supabase|XMLHttpRequest/, f);
  }
  // PDF.js keeps running without eval
  assert.match(read("web/js/pagefiles.js"), /isEvalSupported: false/);
});

// ---------------------------------------------------------------- answer spaces
const run = (text, x, w, base = 100, size = 10) => ({ text, x, w, base, size, dir: dirOf(text) });

test("typed blanks are cut out of the text: whole runs, a blank inside a run, letters drawn one at a time; a full stop stays text", () => {
  let got = cutBlanks([run("Name: ________", 0, 140)]);
  assert.deepEqual(got.runs.map((r) => r.text), ["Name:"]);
  assert.equal(got.blanks.length, 1);
  assert.ok(Math.abs(got.blanks[0].x0 - 60) < 0.01 && got.blanks[0].x1 === 140);
  got = cutBlanks([...Array(8)].map((_, i) => run("_", 200 + i * 5, 5)));
  assert.equal(got.blanks.length, 1);
  assert.deepEqual([got.blanks[0].x0, got.blanks[0].x1], [200, 240]);
  got = cutBlanks([run("End", 0, 20), run(".", 21, 3), run("..........", 40, 60)]);
  assert.deepEqual(got.runs.map((r) => r.text), ["End", "."]);
  assert.equal(got.blanks.length, 1);
  // in a right-to-left run the blank's place is counted from the right
  got = cutBlanks([run("اكتب ____", 0, 90)]);
  assert.equal(got.runs[0].text, "اكتب");
  assert.ok(got.blanks[0].x1 <= 40, "the blank is at the left end of an Arabic run");
});

/** A blank page picture with some ink drawn on it. */
function page(w, h, draw) {
  const ink = new Uint8Array(w * h);
  const fill = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) ink[y * w + x] = 1; };
  draw(fill);
  return ink;
}

test("rules: thin lines with paper round them; a filled band and short strokes are not rules", () => {
  const ink = page(400, 300, (fill) => {
    fill(20, 50, 380, 51);   // a line to write on
    fill(20, 100, 380, 140); // a filled band
    fill(20, 200, 22, 260);  // an edge going down
    fill(300, 250, 302, 252); // a dot
  });
  const r = findRules(ink, 400, 300);
  assert.deepEqual(r.h.map((x) => [x.x0, x.x1, x.y]), [[20, 380, 50.5]]);
  assert.ok(r.v.some((v) => v.x === 21 && v.y0 === 200 && v.y1 === 260));
});

test("answer spaces: lines to write on (several as one), a box, table cells, a tick box, a typed blank and room after a question", () => {
  const q = (text, x0, x1, base, dir = "ltr") => ({ text, x0, x1, base, size: 20, dir });
  const lines = [q("1. What did she buy?", 100, 500, 100), q("2. Why?", 100, 300, 300), q("Word", 120, 200, 560), q("3. Tick:", 100, 300, 700),
    q("4. Last question?", 100, 400, 900)];
  const hr = [{ x0: 100, x1: 900, y: 150 }, { x0: 100, x1: 900, y: 190 }, { x0: 100, x1: 900, y: 230 }, // three lines
    { x0: 100, x1: 900, y: 330 }, { x0: 100, x1: 900, y: 480 },                                        // a box
    { x0: 100, x1: 500, y: 520 }, { x0: 100, x1: 500, y: 570 }, { x0: 100, x1: 500, y: 620 },          // a table
    { x0: 100, x1: 124, y: 720 }, { x0: 100, x1: 124, y: 744 },                                        // a tick box
    { x0: 100, x1: 400, y: 104 }];                                                                     // the question underlined
  const vr = [{ x: 100, y0: 330, y1: 480 }, { x: 900, y0: 330, y1: 480 },
    { x: 100, y0: 520, y1: 620 }, { x: 300, y0: 520, y1: 620 }, { x: 500, y0: 520, y1: 620 },
    { x: 100, y0: 720, y1: 744 }, { x: 124, y0: 720, y1: 744 }];
  const blanks = [{ x0: 320, x1: 480, base: 300, size: 20 }];
  const fields = findFields({ lines, blanks, hr, vr, w: 1000, h: 1414 });
  const kinds = fields.map((f) => `${f.kind}${f.lines > 1 ? f.lines : ""}`);
  assert.deepEqual(kinds, ["line3", "line", "box4", "cell", "cell", "cell", "tick", "gap3"]);
  // the empty table cells are the right-hand column and the empty lower-left cell; the cell with "Word" is left out
  const cells = fields.filter((f) => f.kind === "cell").map((f) => [f.x0, f.y0]);
  assert.deepEqual(cells.sort((a, b) => a[1] - b[1] || a[0] - b[0]), [[300, 520], [100, 570], [300, 570]]);
  assert.ok(fields.find((f) => f.kind === "line" && f.lines === 1).ruled, "a typed blank draws its line again");
  const kept = keepFields(fields, 1000, 1414, 3);
  assert.equal(kept[0].id, "3.1");
  assert.ok(kept.every((f) => f.x1 <= 1000 && f.y1 <= 1000));
});

test("answers on the pages are kept with the lesson: field ids, text only, capped", () => {
  assert.equal(cleanSheet(null), null);
  assert.deepEqual(cleanSheet({ a: { "1.2": "an answer", "1.3": "x", bad: "no", "2.1": 5, "2.2": "" } }), { a: { "1.2": "an answer", "1.3": "x" } });
  assert.equal(cleanSheet({ a: { "1.1": "y".repeat(5000) } }).a["1.1"].length, 2000);
  const rec = cleanLesson({ id: "abcdef12", updated: 5, title: "Sheet", sheet: { a: { "1.1": "جواب" } } });
  assert.deepEqual(rec.sheet, { a: { "1.1": "جواب" } });
  assert.equal(cleanLesson({ id: "abcdef12", updated: 5 }).sheet, undefined);
});

test("a bracket drawn on its own in right-to-left text is the mirror of the one meant; a mark after a full stop goes back", () => {
  const r = (text, x, w) => ({ text, x, w, size: 10, dir: dirOf(text) });
  assert.equal(lineText([r("(", 0, 4), r("جمل", 5, 20), r("ثلاث", 28, 25), r(")", 54, 4)], "rtl"), "(ثلاث جمل)");
  assert.equal(plainText("مزدحما.ً"), "مزدحماً.");
});

test("page answers travel with the lessons: a change to them alone changes what is synced, and the newer copy wins", async () => {
  const { cleanState, mergeStates } = await import("../../web/js/lessons.js");
  const one = cleanState({ abcdef12: { id: "abcdef12", updated: 10, sheet: { a: { "1.1": "first" } } } });
  const two = cleanState({ abcdef12: { id: "abcdef12", updated: 11, sheet: { a: { "1.1": "second", "1.4": "x" } } } });
  assert.notEqual(JSON.stringify(one), JSON.stringify(two));
  assert.deepEqual(mergeStates(one, two).abcdef12.sheet, { a: { "1.1": "second", "1.4": "x" } });
  // the phones count lesson_state in their "has anything changed" check (sync.js content), as the computer does
  assert.match(read("mobile/src/js/sync.js"), /lessons: cleanLessons\(l\.lessons\)/);
  assert.match(read("app/sync/engine.py"), /content\["lessons"\] = clean_lessons/);
});

test("answer spaces changed by hand: a page's own list wins, new ones are a line high in the middle, moved and sized on the page", () => {
  const pg = { n: 2, fields: [{ id: "2.1", kind: "line", x0: 100, x1: 500, y0: 100, y1: 130, lines: 1 }, { id: "2.3", kind: "tick", x0: 10, x1: 30, y0: 10, y1: 25, lines: 1 }],
    lines: [{ dir: "rtl", size: 20 }, { dir: "rtl", size: 20 }, { dir: "ltr", size: 30 }] };
  assert.equal(fieldsOf(pg, {}), pg.fields);
  assert.deepEqual(fieldsOf(pg, { 2: [] }), [], "every place taken off stays taken off");
  assert.equal(linePitch(pg), 34);
  assert.equal(nextFieldId(2, pg.fields, [{ id: "2.7" }, { id: "3.9" }]), "2.8");
  const f = newField(pg, 500, 600, []);
  assert.deepEqual(f, { id: "2.4", kind: "box", x0: 300, x1: 700, y0: 583, y1: 617, lines: 1, dir: "rtl", own: 1 });
  assert.equal(newField(pg, 980, 999, []).x1, 1000, "kept on the page");
  const moved = moveField(f, 500, -900);
  assert.deepEqual([moved.x0, moved.x1, moved.y0, moved.y1], [600, 1000, 0, 34]);
  const tall = moveField(f, -100, 68, { size: true, pitch: 34 });
  assert.deepEqual([tall.x1, tall.y1, tall.lines, tall.ruled], [600, 685, 3, 1], "a taller box takes as many lines as fit");
  assert.equal(moveField(tall, 0, -68, { size: true, pitch: 34 }).ruled, undefined);
  assert.equal(moveField(pg.fields[1], 0, 200, { size: true }).lines, 1, "a tick box stays one");
  assert.equal(moveField(f, -900, -900, { size: true }).x1, 315, "at least a little box");
});

test("the places changed by hand travel with the answers, cleaned", () => {
  const f = { "2": [{ id: "2.1", kind: "box", x0: 1, x1: 900, y0: 5, y1: 40, lines: 2, dir: "rtl", ruled: 1, own: 1, extra: "no" },
    { id: "3.1", kind: "box", x0: 1, x1: 9, y0: 1, y1: 9 }, { id: "2.2", kind: "odd", x0: 50, x1: 40, y0: 1, y1: 9 }], "7": [], bad: [{ id: "1.1" }] };
  const out = cleanSheet({ a: { "2.1": "جواب" }, f });
  assert.deepEqual(out, { a: { "2.1": "جواب" }, f: { "2": [{ id: "2.1", kind: "box", x0: 1, x1: 900, y0: 5, y1: 40, lines: 2, dir: "rtl", ruled: 1, own: 1 }], "7": [] } });
  assert.deepEqual(cleanSheet({ f: { "1": [] } }), { f: { "1": [] } }, "places with no answers yet are kept");
  assert.equal(cleanSheet({ a: {}, f: {} }), null);
});

test("a phone's double-tap zooms the block of text there to the screen's width", () => {
  const L = (x0, x1, y0, y1) => ({ x0, x1, y0, y1, size: y1 - y0 });
  const lines = [L(100, 900, 50, 70), L(300, 800, 200, 220), L(300, 820, 225, 245), L(300, 700, 250, 270), L(100, 900, 600, 620)];
  assert.deepEqual(blockAt(lines, 500, 230), { x0: 300, x1: 820, y0: 200, y1: 270 }, "its paragraph, not the lines far above and below");
  assert.equal(blockAt(lines, 500, 450), null);
  assert.ok(Math.abs(zoomFor({ x0: 300, x1: 820 }) - 1000 / 560) < 1e-9);
  assert.equal(zoomFor({ x0: 0, x1: 1000 }), 1.5);
  assert.equal(zoomFor({ x0: 500, x1: 520 }), 4);
  assert.equal(zoomFor(null), 2);
  // phones only (21A); on the whole page a word's popup waits for a second tap (20A); zoomed, at once; a way back (19B)
  const src = read("web/js/components/pagesheet.js");
  assert.match(src, /matchMedia\("\(pointer: coarse\)"\)\.matches\) && Math\.min\(screen\.width, screen\.height\) < 600/);
  assert.match(src, /if \(!word \|\| zoom > 1\) return;/);
  assert.match(src, /t\("Whole page"\)/);
});

// The name matters (the main chat, 2026-12-06, v0.88.4): from v0.88.1 this file was "components/pageview.js", and the
// owner's phone (Firefox) never loaded it: "error loading dynamically imported module: …/js/components/pageview.js",
// even with fresh files. Ad and tracker blockers block a script whose address looks like a visit counter
// ("pageview.js", "analytics.js", "tracking.js", "/ads/" …), and that took the whole Content tab with it. No code file
// of the app may be named like one.
// The "annoyance" lists block by name too (the main chat, 2026-12-06): "agegate.js", the age check every start loads
// (app.js > dliclass.js > agegate.js), matched Fanboy's Annoyance list ("/agegate.js"), so with that list on the web
// app couldn't open at all; it is onlineage.js now. Age gates, cookie and consent notices, newsletter and other popups
// are named in those lists. (Checked against the real lists: side-session notes game-freeze/blockcheck.py.)
test("no code file is named like an ad, a visit counter or an annoyance (blockers stop such files)", () => {
  const all = [];
  const walk = (d) => { for (const e of readdirSync(d, { withFileTypes: true })) { const p = `${d}/${e.name}`; if (e.isDirectory()) walk(p); else if (/\.m?js$/.test(e.name)) all.push(p.split(String.fromCharCode(92)).join("/")); } };
  walk(fileURLToPath(new URL("../../web/js", import.meta.url)));
  walk(fileURLToPath(new URL("../../mobile/src/js", import.meta.url)));
  walk(fileURLToPath(new URL("../../webapp/site", import.meta.url))); // (the front page and its sign-in page)
  const ADS = /(^|[\/_.-])(page-?views?|analytics?|tracking|tracker|telemetry|beacon|pixel|ads?|adverts?|advertising|banners?-?ads?|sponsors?|affiliates?|popunders?|metrics)([\/_.-]|$)/i;
  const ANNOYANCES = /(^|[\/_.-])(age-?gates?|age-?verif[a-z]*|cookie-?(consent|notice|banner|law|bar)s?|consents?|gdpr|newsletters?|popups?|interstitials?)([\/_.-]|$)/i;
  const name = (p) => p.replace(/^.*?\/(js|site)\//, "/");
  assert.deepEqual(all.filter((p) => ADS.test(name(p))), []);
  assert.deepEqual(all.filter((p) => ANNOYANCES.test(name(p))), []);
  assert.ok(ANNOYANCES.test("/agegate.js") && ANNOYANCES.test("/cookie-consent.js") && !ANNOYANCES.test("/onlineage.js"), "(the pattern itself)");
  assert.ok(all.some((p) => p.endsWith("/web/js/onlineage.js")), "the age check, under its new name");
});
