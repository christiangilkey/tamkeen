// Your files as real pages (prototype file_pages), the owner's third round: several files in one lesson (10B) with
// photos as pages (5A), the page's answers and the Text view's as one (17B, own lessons only) and the pages with
// their answers as a PDF (8B). web/js/pagelayout.js, web/js/pageprint.js and the wiring around them.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fieldsOf, findRules, linkFields, renumber } from "../../web/js/pagelayout.js";
import { pdfOf } from "../../web/js/pageprint.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("several files in one lesson (10B, 5A): pages numbered across them, places renumbered with their page", () => {
  const pg = { n: 1, w: 10, h: 20, kind: "photo", lines: [], fields: [{ id: "1.1", kind: "line" }, { id: "1.4", kind: "tick" }] };
  assert.deepEqual(renumber(pg, 3).fields.map((f) => f.id), ["3.1", "3.4"]);
  assert.equal(renumber(pg, 3).n, 3);
  assert.equal(renumber({ n: 2, w: 1, h: 1 }, 5).fields, undefined);
  assert.deepEqual(fieldsOf({ kind: "text", name: "notes.docx", text: [{ t: "x" }] }, {}), [], "a Word file among the pages has nowhere to answer");
  const lf = read("web/js/lessonfiles.js");
  assert.ok(lf.includes('isLessonDoc(file) || (feature("file_pages") && isLessonPhoto(file))'), "photos only with the prototype");
  const lib = read("web/js/pages/library.js");
  assert.ok(lib.includes("files.some(isLessonInput)"));
  assert.ok(lib.includes('id="my-files-pick" accept="${myFilesAccept()}"'));
  const panel = read("web/js/components/lessonpanel.js");
  assert.ok(panel.includes("if (pagesOn) await keepPages(rec, read.parts, scans, photos, step);"));
});

test("17B: a page's places belong to the question printed above them", () => {
  const L = (t, y0, x0 = 100, x1 = 900) => ({ t, x0, x1, y0, y1: y0 + 20, size: 20 });
  const F = (id, kind, y0, x0 = 100, x1 = 900) => ({ id, kind, x0, x1, y0, y1: y0 + 25, lines: 1 });
  const pages = [
    { n: 1, w: 1000, h: 1400, lines: [L("Worksheet: at the market", 20), L("1. Where did Sara go?", 100), L("2. Which is a fruit?", 300),
      L("apple", 340, 150, 300), L("bread", 380, 150, 300)],
      fields: [F("1.1", "line", 140), F("1.2", "tick", 340, 100, 130), F("1.3", "tick", 380, 100, 130)] },
    { kind: "text", name: "notes.docx", text: [{ t: "hello" }] },
    { n: 2, w: 1000, h: 1400, lines: [L("3. Write about your day, and what you", 50), L("bought at the market.", 75)], fields: [F("2.1", "box", 110)] },
  ];
  const qs = [
    { id: "q1", kind: "text", prompt: "Where did Sara go?", options: [] },
    { id: "q2", kind: "choice", prompt: "Which is a fruit?", options: [{ id: "a", text: "apple" }, { id: "b", text: "bread" }] },
    { id: "q3", kind: "text", prompt: "Write about your day, and what you bought at the market.", options: [] },
    { id: "q4", kind: "text", prompt: "Not on the page at all", options: [] },
  ];
  assert.deepEqual(Object.fromEntries(linkFields(pages, qs)),
    { "1.1": { qid: "q1" }, "1.2": { qid: "q2", opt: "a" }, "1.3": { qid: "q2", opt: "b" }, "2.1": { qid: "q3" } });
  // Arabic, with Arabic-Indic numbering
  const ar = [{ n: 1, w: 1000, h: 1400, lines: [L("١. أين ذهبت سارة؟", 100)], fields: [F("1.1", "line", 140)] }];
  assert.deepEqual(linkFields(ar, [{ id: "q1", kind: "text", prompt: "أين ذهبت سارة؟", options: [] }]).get("1.1"), { qid: "q1" });
  // more boxes than options: each option's box is the one beside its words
  const extra = structuredClone(pages[0]);
  extra.fields.push(F("1.9", "tick", 600, 100, 130));
  extra.lines.push(L("tick if done", 600, 150, 400));
  const g2 = linkFields([extra], qs.slice(0, 2));
  assert.deepEqual(g2.get("1.2"), { qid: "q2", opt: "a" });
  assert.deepEqual(g2.get("1.3"), { qid: "q2", opt: "b" });
  assert.equal(g2.get("1.9"), undefined);
  // the places changed by hand count, not the ones found
  assert.equal(linkFields(pages, qs, { 1: [] }).get("1.1"), undefined);
  // on every lesson, a class lesson's too (the owner's 27A): Hand in sends the answers, written on the page or in Text
  const lv = read("web/js/components/lessonview.js");
  assert.ok(lv.includes("const links = linkFields(pages, rec.questions, placed);"));
  assert.ok(lv.includes("saveWork(rec.from.lesson, rec.answers, true)"));
});

test("8B: the pages as a PDF, written here with each page a JPEG picture", () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 1, 2, 3, 0xff, 0xd9]);
  const pdf = pdfOf([{ w: 1600, h: 2263, jpeg }, { w: 1600, h: 1200, jpeg }]);
  const text = new TextDecoder("latin1").decode(pdf);
  assert.ok(text.startsWith("%PDF-1.4\n"));
  assert.ok(text.endsWith("%%EOF\n"));
  assert.ok(text.includes("/Type /Pages /Count 2 /Kids [3 0 R 6 0 R]"));
  assert.ok(text.includes("/MediaBox [0 0 595 841.55]"));
  assert.ok(text.includes("/Width 1600 /Height 1200 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length 7 >>"));
  // every object where the table says it is
  const xref = Number(text.split("startxref\n")[1].split("\n")[0]);
  assert.ok(text.slice(xref).startsWith("xref\n0 9\n0000000000 65535 f \n"));
  const rows = text.slice(xref).split("\n").slice(3, 11);
  for (const [k, row] of rows.entries()) {
    assert.equal(row.length, 19);
    assert.ok(text.slice(Number(row.slice(0, 10))).startsWith(`${k + 1} 0 obj`), `object ${k + 1}`);
  }
  assert.ok(read("app/desktop.py").includes("def save_bytes(self, filename: str, data: str)"));
  for (const app of ["web/js/app.js", "mobile/src/js/app.js"]) assert.ok(read(app).includes("export async function saveFile(blob, filename)"), app);
  assert.ok(read("web/js/components/lessonview.js").includes("Print or save as PDF"));
});

test("5A: a line drawn a little aslant (a photo of a page) is one line, not a row of short pieces", () => {
  const w = 600, h = 80;
  const ink = new Uint8Array(w * h);
  for (let x = 20; x < 580; x++) for (let t = 0; t < 3; t++) ink[(30 + Math.floor((x - 20) / 50) + t) * w + x] = 1; // (11 rows down over its length)
  const { h: rules } = findRules(ink, w, h);
  assert.equal(rules.length, 1);
  assert.ok(rules[0].x0 <= 21 && rules[0].x1 >= 578, JSON.stringify(rules));
  // two lines side by side with paper between them stay two
  const two = new Uint8Array(w * h);
  for (let x = 20; x < 580; x++) if (x < 280 || x > 320) for (let t = 0; t < 3; t++) two[30 * w + t * w + x] = 1;
  assert.equal(findRules(two, w, h).h.length, 2);
});
