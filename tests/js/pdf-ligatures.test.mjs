// Arabic in PDFs set in Traditional Arabic or Sakkal Majalla read with two letters swapped ("اليت" for "التي",
// "املناسب" for "المناسب"; the owner, 2026-12-07). Those fonts draw letter pairs as one shape (a ligature); PDF.js
// turned a page's letters from drawn order to reading order and turned each such shape's two letters round with them.
// The fix is a few words in the vendored worker (web/js/vendor/pdfjs/pdf.worker.min.mjs, tamkeenGlyphText): a new
// PDF.js copied in without it fails here.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const PDFJS = new URL("../../web/js/vendor/pdfjs/", import.meta.url);
const hex = (s) => [...s].map((c) => c.charCodeAt(0).toString(16).padStart(4, "0")).join("").toUpperCase();

/** A one-page PDF (no font file: the standard Helvetica) whose codes A, B, C, D, E, F mean, by its ToUnicode map: A the
 *  pair "تي" as Word writes a ligature, B the same as one ligature character (U+FC75, as a browser's PDF has it),
 *  C "ل", D "ا", E "fi", F "١٢". Lines drawn left to right, as a PDF draws Arabic: "ACD" and "BCD" (التي), "E", "F". */
function pdfOf() {
  const map = { 41: "تي", 42: "ﱵ", 43: "ل", 44: "ا", 45: "fi", 46: "١٢" };
  const cmap = ["/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CMapName /T def /CMapType 2 def",
    "1 begincodespacerange <00> <FF> endcodespacerange", `${Object.keys(map).length} beginbfchar`,
    ...Object.entries(map).map(([k, v]) => `<${k}> <${hex(v)}>`), "endbfchar endcmap CMapName currentdict /CMap defineresource pop end end"].join("\n");
  const draw = "BT /F1 20 Tf 50 700 Td (ACD) Tj 0 -40 Td (BCD) Tj 0 -40 Td (E) Tj 0 -40 Td (F) Tj ET";
  const objs = ["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 800] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /ToUnicode 6 0 R >>",
    `<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`, `<< /Length ${cmap.length} >>\nstream\n${cmap}\nendstream`];
  let out = "%PDF-1.4\n";
  const at = objs.map((o, i) => { const n = out.length; out += `${i + 1} 0 obj\n${o}\nendobj\n`; return n; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${at.map((n) => `${String(n).padStart(10, "0")} 00000 n \n`).join("")}`;
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new Uint8Array([...out].map((c) => c.charCodeAt(0)));
}

test("a letter pair drawn as one shape reads in order: Word's way and a browser's (U+FC75)", async () => {
  const pdfjs = await import(new URL("pdf.min.mjs", PDFJS).href);
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdf.worker.min.mjs", PDFJS).href;
  const task = pdfjs.getDocument({ data: pdfOf(), isEvalSupported: false, verbosity: 0 });
  const doc = await task.promise;
  const { items } = await (await doc.getPage(1)).getTextContent();
  const lines = items.map((it) => it.str.normalize("NFKC")).filter((s) => s.trim());
  assert.deepEqual(lines, ["التي", "التي", "fi", "١٢"]);
  await task.destroy();
});

test("the worker's fix is in place: a shape's letters handed on turned round, so turning the line puts them back", () => {
  const w = readFileSync(new URL("pdf.worker.min.mjs", PDFJS), "utf8");
  assert.ok(w.includes("m||d.str.push(tamkeenGlyphText(g,n.vertical));"));
  assert.ok(w.includes("function tamkeenGlyphText(e,t){if(t||!e||e.length<2&&e.charCodeAt(0)<64285)return e;"));
});
