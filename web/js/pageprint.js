// A lesson's pages with the learner's answers written in, as one PDF to print or to send (prototype file_pages, the
// owner's 8B). Made on the device, sent nowhere: each page's picture (kept without its print, pagefiles.js) drawn
// again with its lines of text where they were (a line the text reader wasn't sure of still has the page's own print,
// so nothing is drawn over it) and the answers in pen blue (14B), as the Page view shows them. Each page goes in as a
// JPEG picture in a small PDF written here (pdfOf), so no library is needed. A Word or text file among the pages
// (10B) has no page, so it is left out. Shared by every version; saving is app.js saveFile.

import { dirOf, fieldsOf } from "./pagelayout.js";

const PEN = "#1d4ed8"; // the answers' pen blue (app.css --pen in the light theme: paper is always white)
const WIDE = 1600; // px: each page drawn this wide (about 190 dots an inch on A4)
const PDF_WIDE = 595; // points: each page's width in the PDF (A4's), its height kept in shape

async function pictureOf(blob) {
  if (typeof createImageBitmap === "function") return createImageBitmap(blob);
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally { URL.revokeObjectURL(url); }
}

/** `text`'s words in lines no wider than `wide` (px) in the canvas's font. */
function wrapText(ctx, text, wide) {
  const out = [];
  for (const para of String(text).split("\n")) {
    let line = "";
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(next).width > wide) { out.push(line); line = word; } else line = next;
    }
    out.push(line);
  }
  return out;
}

/** Page `pg` with its text and `answers` (field id → text, "x" for a ticked box) drawn on a canvas. `edits`: the
 *  places to answer changed by hand (fieldsOf); `font`: the font family Tamkeen's own text uses. */
export async function drawPage(pg, answers = {}, edits = {}, font = "sans-serif") {
  const w = WIDE;
  const h = Math.round(WIDE * pg.h / pg.w);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, w, h);
  if (pg.img) {
    const pic = await pictureOf(pg.img);
    ctx.drawImage(pic, 0, 0, w, h);
    if (pic.close) pic.close();
  }
  const kx = w / 1000;
  const ky = h / 1000;
  ctx.textBaseline = "middle";
  for (const l of pg.lines || []) {
    if (l.unsure || !l.t) continue;
    const size = (l.size || 10) * ky * 0.9;
    ctx.font = `${size}px ${font}`;
    ctx.fillStyle = l.color || "#000";
    const rtl = l.dir === "rtl";
    ctx.direction = rtl ? "rtl" : "ltr";
    ctx.textAlign = rtl ? "right" : "left";
    const want = (l.x1 - l.x0) * kx;
    const got = ctx.measureText(l.t).width || want;
    const sx = Math.max(0.6, Math.min(1.5, want / got)); // (stretched or narrowed to fill its box, as on screen)
    ctx.save();
    ctx.translate((rtl ? l.x1 : l.x0) * kx, ((l.y0 + l.y1) / 2) * ky);
    ctx.scale(sx, 1);
    ctx.fillText(l.t, 0, 0);
    ctx.restore();
  }
  ctx.fillStyle = PEN;
  for (const f of fieldsOf(pg, edits)) {
    const v = answers[f.id];
    if (!v) continue;
    const x0 = f.x0 * kx;
    const x1 = f.x1 * kx;
    const y0 = f.y0 * ky;
    const y1 = f.y1 * ky;
    if (f.kind === "tick") {
      if (v !== "x") continue;
      ctx.font = `${Math.min(x1 - x0, y1 - y0) * 0.9}px ${font}`;
      ctx.direction = "ltr";
      ctx.textAlign = "center";
      ctx.fillText("✓", (x0 + x1) / 2, (y0 + y1) / 2);
      continue;
    }
    const rows = Math.max(1, f.lines || 1);
    const pitch = (y1 - y0) / rows;
    ctx.font = `${pitch * 0.6}px ${font}`;
    const rtl = (dirOf(v) || f.dir) === "rtl";
    ctx.direction = rtl ? "rtl" : "ltr";
    ctx.textAlign = rtl ? "right" : "left";
    const pad = 4 * kx;
    const lines = wrapText(ctx, v, Math.max(10, x1 - x0 - pad * 2));
    // (one line of writing a line of the page, as typed; more than fit go on below, smaller, rather than be lost)
    const step = lines.length > rows ? (y1 - y0) / lines.length : pitch;
    if (lines.length > rows) ctx.font = `${step * 0.6}px ${font}`;
    for (const [i, line] of lines.entries()) ctx.fillText(line, rtl ? x1 - pad : x0 + pad, y0 + step * (i + 0.62));
  }
  return c;
}

const ascii = (s) => new TextEncoder().encode(s);

/** A PDF of whole-page JPEG pictures: `pages` = [{w, h, jpeg: Uint8Array}] (w, h: the picture's pixels). */
export function pdfOf(pages) {
  const parts = [];
  const offsets = [];
  let size = 0;
  const put = (x) => { const b = typeof x === "string" ? ascii(x) : x; parts.push(b); size += b.length; };
  const obj = (n, body) => { offsets[n] = size; put(`${n} 0 obj\n`); for (const b of [].concat(body)) put(b); put("\nendobj\n"); };
  put("%PDF-1.4\n");
  put(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a])); // (a binary file, as PDF readers expect)
  const n = pages.length;
  const kids = pages.map((_, i) => `${3 + i * 3} 0 R`).join(" ");
  obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
  obj(2, `<< /Type /Pages /Count ${n} /Kids [${kids}] >>`);
  for (const [i, pg] of pages.entries()) {
    const at = 3 + i * 3;
    const pw = PDF_WIDE;
    const ph = Math.round((PDF_WIDE * pg.h / pg.w) * 100) / 100;
    obj(at, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 ${at + 1} 0 R >> >> /Contents ${at + 2} 0 R >>`);
    obj(at + 1, [`<< /Type /XObject /Subtype /Image /Width ${pg.w} /Height ${pg.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${pg.jpeg.length} >>\nstream\n`, pg.jpeg, "\nendstream"]);
    const draw = `q ${pw} 0 0 ${ph} 0 0 cm /Im0 Do Q`;
    obj(at + 2, `<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`);
  }
  const count = 3 + n * 3;
  const xref = size;
  put(`xref\n0 ${count}\n0000000000 65535 f \n`);
  for (let k = 1; k < count; k++) put(`${String(offsets[k]).padStart(10, "0")} 00000 n \n`);
  put(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  const out = new Uint8Array(size);
  let o = 0;
  for (const b of parts) { out.set(b, o); o += b.length; }
  return out;
}

/** The pages (pagestore.js, in order) with `answers` written in, as a PDF Blob. `onStep(i, n)` hears each page. */
export async function printPages(pages, { answers = {}, edits = {}, onStep = () => {} } = {}) {
  const shown = pages.filter((pg) => pg && pg.kind !== "text" && pg.w && pg.h);
  const font = (getComputedStyle(document.documentElement).getPropertyValue("--ar-font") || "").trim() || "sans-serif";
  const out = [];
  for (const [i, pg] of shown.entries()) {
    onStep(i + 1, shown.length);
    const c = await drawPage(pg, answers, edits, font);
    const blob = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.85));
    out.push({ w: c.width, h: c.height, jpeg: new Uint8Array(await blob.arrayBuffer()) });
    c.width = 0; // (the page's picture let go before the next is drawn)
  }
  return new Blob([pdfOf(out)], { type: "application/pdf" });
}
