// Your files as real pages (prototype file_pages), the owner's 27A: a class lesson's pages travel with it from the
// teacher (web/js/pagepack.js, dlilessons.js sendLesson) to each student's device (lessonstore.js takeAssigned), so
// an answer written on a page is its question's answer and goes with Hand in.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { packPages, pagePartName, pageParts, unpackPages } from "../../web/js/pagepack.js";
import { gunzipText, gzipText } from "../../web/js/sharetext.js";
import { linkFields } from "../../web/js/pagelayout.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 9, 8, 7, 0xff, 0xd9]);
const L = (t, y0, x0 = 100, x1 = 900) => ({ t, dir: "ltr", x0, x1, y0, y1: y0 + 20, size: 20, color: "#112233" });
const F = (id, kind, y0, x0 = 100, x1 = 900) => ({ id, kind, x0, x1, y0, y1: y0 + 25, lines: 1, dir: "ltr" });

function teacherPages() {
  return [
    { n: 1, w: 1000, h: 1400, kind: "pdf", img: new Blob([JPEG], { type: "image/jpeg" }),
      lines: [L("1. Where did Sara go?", 100), L("2. Which is a fruit?", 300), L("apple", 340, 150, 300), L("bread", 380, 150, 300)],
      fields: [F("1.1", "line", 140), F("1.2", "tick", 340, 100, 130), F("1.3", "tick", 380, 100, 130)] },
    { kind: "text", name: "notes.docx", text: [{ t: "Read this first", heading: 1 }] },
    { n: 2, w: 1000, h: 1400, kind: "photo", img: new Blob([JPEG], { type: "image/jpeg" }), lines: [L("3. Write about your day.", 50)], fields: [F("2.1", "box", 110)] },
  ];
}

test("27A: the teacher's pages, packed and gzipped, arrive on the student's device as they were", async () => {
  // the teacher moved a place on page 2 by hand: the student gets it where the teacher put it
  const edits = { 2: [F("2.1", "box", 500)] };
  const parts = await packPages(teacherPages(), edits);
  assert.equal(parts.length, 1);
  assert.equal(parts[0].format, "tamkeen-pages");
  const arrived = [];
  for (const p of parts) arrived.push(await gunzipText(await gzipText(p)));
  const pages = unpackPages(arrived);
  assert.equal(pages.length, 3);
  assert.deepEqual(pages.map((p) => p.n), [1, undefined, 2]);
  assert.deepEqual(pages[1], { kind: "text", name: "notes.docx", text: [{ t: "Read this first", heading: 1 }] });
  assert.equal(pages[2].fields[0].y0, 500);
  assert.deepEqual(new Uint8Array(await pages[0].img.arrayBuffer()), JPEG);
  assert.equal(pages[0].img.type, "image/jpeg");
  assert.equal(pages[0].lines[0].t, "1. Where did Sara go?");
  // the places link to the lesson's questions on the student's side as on the teacher's
  const qs = [
    { id: "q1", kind: "text", prompt: "Where did Sara go?", options: [] },
    { id: "q2", kind: "choice", prompt: "Which is a fruit?", options: [{ id: "a", text: "apple" }, { id: "b", text: "bread" }] },
  ];
  assert.deepEqual(Object.fromEntries(linkFields(pages, qs)), { "1.1": { qid: "q1" }, "1.2": { qid: "q2", opt: "a" }, "1.3": { qid: "q2", opt: "b" } });
  // nothing to send when no page has a picture (a Word file alone)
  assert.deepEqual(await packPages([{ kind: "text", name: "a.docx", text: [] }]), []);
});

test("27A: pages that arrive are checked before they are kept", () => {
  const b64 = (bytes) => btoa(String.fromCharCode(...bytes));
  const good = { n: 7, w: 800, h: 1100, kind: "scan", jpg: b64(JPEG), lines: [], fields: [] };
  const pack = (pages) => [{ format: "tamkeen-pages", v: 1, part: 1, of: 1, pages }];
  assert.equal(unpackPages([{ format: "something else", v: 1, pages: [good] }]), null);
  assert.equal(unpackPages([{ format: "tamkeen-pages", v: 9, pages: [good] }]), null);
  assert.equal(unpackPages(pack([{ ...good, jpg: b64([0x3c, 0x73, 0x76, 0x67]) }])), null, "a picture that isn't a JPEG (an SVG here) is left out");
  assert.equal(unpackPages(pack([{ ...good, jpg: "not base64 !!" }])), null);
  assert.equal(unpackPages(pack([{ ...good, w: 0 }])), null);
  assert.equal(unpackPages(pack([{ kind: "text", name: "x", text: [{ t: "only text" }] }])), null, "pages without a picture aren't pages");
  const [pg] = unpackPages(pack([{
    ...good, kind: "<b>", extra: "dropped",
    lines: [{ t: "<img src=x onerror=alert(1)>", x0: -50, x1: 5000, y0: 10, y1: 30, size: 20, color: "red;background:url(x)", dir: "sideways", evil: 1 },
            { t: "   ", x0: 1, x1: 2, y0: 1, y1: 2 }, { t: "flat", x0: 5, x1: 5, y0: 1, y1: 2 }],
    fields: [{ id: "9.4", kind: "tick", x0: 10, x1: 40, y0: 10, y1: 40, onclick: "x" }, { id: "bad", kind: "box", x0: 1, x1: 9, y0: 1, y1: 9 },
             { id: "9.5", kind: "line", x0: 50, x1: 10, y0: 1, y1: 9 }],
  }]));
  assert.equal(pg.n, 1, "numbered here, from 1");
  assert.equal(pg.kind, "pdf");
  assert.equal(pg.extra, undefined);
  assert.deepEqual(pg.lines, [{ t: "<img src=x onerror=alert(1)>", dir: "ltr", x0: 0, x1: 1000, y0: 10, y1: 30, size: 20, color: "" }],
    "kept as text (pagesheet.js writes it with textContent), with numbers in range and no made-up colour");
  assert.deepEqual(pg.fields, [{ id: "1.4", kind: "tick", x0: 10, x1: 40, y0: 10, y1: 40, lines: 1, dir: "ltr" }]);
});

test("27A: the page files of the newest version, in order; their names pass the storage's rule", () => {
  assert.deepEqual(pageParts(["track-1.mp3", "pages-2-2.json.gz", "lesson-2.json.gz", "pages-1-1.json.gz", "pages-2-1.json.gz", "pages-2-x.json.gz"]),
    ["pages-2-1.json.gz", "pages-2-2.json.gz"]);
  assert.deepEqual(pageParts(["lesson-1.json.gz"]), []);
  // (dli_clean_files in supabase/v12-dli-lessons.sql keeps names like these; the bucket takes application/gzip)
  assert.match(pagePartName(12, 3), /^[A-Za-z0-9_-][A-Za-z0-9_.-]{0,79}$/);
  assert.ok(read("supabase/v12-dli-lessons.sql").includes("array['application/gzip'"));
});

test("27A: sent with the lesson, taken in by the student, linked on class lessons too", () => {
  const dl = read("web/js/dlilessons.js");
  assert.ok(dl.includes("const pname = `pages-${version}-${k + 1}.json.gz`;"));
  assert.ok(dl.includes('{ contentType: "application/gzip", upsert: true }'));
  const lv = read("web/js/components/lessonview.js");
  assert.ok(lv.includes('sheets = await (await import("../pagepack.js")).packPages(kept, (rec.sheet && rec.sheet.f) || {});'));
  assert.ok(lv.includes("pages: sheets,"));
  assert.ok(lv.includes('if (feature("file_pages")) {'), "only with the prototype");
  const st = read("web/js/lessonstore.js");
  assert.ok(st.includes('if (feature("file_pages")) await takePages(rec, item, download).catch(() => null);'));
  assert.ok(st.includes("if (pages) await (await import(\"./pagestore.js\")).savePages(rec.id, pages);"));
  assert.ok(read("mobile/scripts/build-www.mjs").includes('"js/pagepack.js",'));
});
