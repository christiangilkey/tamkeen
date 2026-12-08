// The pages of an added file as pictures with their lines of text (prototype file_pages; the owner, 2026-12-03: "show
// the image of the actual file pages but replace all of the text with our clickable readable text").
//
// A PDF page with real text is drawn twice with PDF.js (vendor/pdfjs, already in the app): as it is, and without its
// text (render's operationsFilter skips the operations that draw letters). The page without text is what's kept;
// each line's place and size come from the text layer, and its colour from the pixels that differ between the two.
// A scanned page (or a page whose letters are only in a picture) is read with the text reader the app already has
// (Tesseract, lessonocr.js) and each line it is sure of is covered with the colour of the paper around it; a line
// it isn't sure of keeps its print. Everything happens on this device; pagestore.js keeps the result here.

import { cutBlanks, findFields, findRules, isWordy, joinRuns, keepFields, keepLines, runsOf, scanLines } from "./pagelayout.js";

/** The longest side of a kept page picture, in pixels (a phone zoomed to a paragraph still looks sharp). */
export const MAX_SIDE = 1800;
const JPEG = 0.82;

function canvasOf(w, h) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}
const ctxOf = (c) => c.getContext("2d", { willReadFrequently: true });

/** A canvas as a JPEG (every version can make and show one). */
export function jpegOf(canvas) {
  return new Promise((ok, bad) => canvas.toBlob((b) => (b ? ok(b) : bad(new Error("picture"))), "image/jpeg", JPEG));
}

/** A photo or screenshot of a page (a File) on a canvas the text reader can read: turned the way the camera held it,
 *  at most `most` pixels on its long side (a phone's 12-megapixel photo reads no better, only slower). */
export async function photoCanvas(file, most = 2400) {
  let src;
  try { src = await createImageBitmap(file, { imageOrientation: "from-image" }); } catch { src = null; }
  if (!src) { // (an older browser: through an <img>, which turns a photo the right way up itself)
    const url = URL.createObjectURL(file);
    try {
      src = await new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => bad(new Error("picture")); i.src = url; });
    } finally { setTimeout(() => URL.revokeObjectURL(url), 0); }
  }
  const w = src.width || src.naturalWidth, h = src.height || src.naturalHeight;
  const k = Math.min(1, most / Math.max(w, h));
  const c = canvasOf(w * k, h * k);
  const ctx = ctxOf(c);
  ctx.fillStyle = "#fff"; // (a screenshot with see-through parts reads as on paper)
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(src, 0, 0, c.width, c.height);
  if (src.close) src.close();
  return c;
}

/** The box a pixel line covers (with a little room), clipped to the canvas. */
function boxOf(c, l, pad = 0.15) {
  const top = l.top ?? l.base - l.size * 0.95, bottom = l.bottom ?? l.base + l.size * 0.3;
  const p = l.size * pad;
  const x = Math.max(0, Math.floor(l.x0 - p)), y = Math.max(0, Math.floor(top - p));
  return { x, y, w: Math.max(1, Math.min(c.width - x, Math.ceil(l.x1 - l.x0 + p * 2))), h: Math.max(1, Math.min(c.height - y, Math.ceil(bottom - top + p * 2))) };
}

const css = (r, g, b) => `#${[r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("")}`;

/** The colour of a line's print: the pixels that differ between the page with and without its text (the darker half
 *  of them, as a letter's edges are paler). "" when nothing differs (its letters aren't drawn as text). */
function inkOf(full, clean, l) {
  const b = boxOf(full, l, 0);
  const a = ctxOf(full).getImageData(b.x, b.y, b.w, b.h).data;
  const z = ctxOf(clean).getImageData(b.x, b.y, b.w, b.h).data;
  const hit = [];
  for (let i = 0; i < a.length; i += 4) {
    if (Math.abs(a[i] - z[i]) + Math.abs(a[i + 1] - z[i + 1]) + Math.abs(a[i + 2] - z[i + 2]) > 150) hit.push(i);
  }
  if (hit.length < 4) return "";
  hit.sort((i, j) => (a[i] + a[i + 1] + a[i + 2]) - (a[j] + a[j + 1] + a[j + 2]));
  const keep = hit.slice(0, Math.max(1, hit.length >> 1));
  let r = 0, g = 0, bl = 0;
  for (const i of keep) { r += a[i]; g += a[i + 1]; bl += a[i + 2]; }
  return css(r / keep.length, g / keep.length, bl / keep.length);
}

/** The paper around a line: the colour most of the pixels on the edge of its box have (a box of colour on the page,
 *  as a pale table or a dark band, gives its own colour; the letters are only a few of them). [r, g, b] */
function paperOf(c, l) {
  const b = boxOf(c, l);
  const d = ctxOf(c).getImageData(b.x, b.y, b.w, b.h).data;
  const bins = new Map();
  const add = (x, y) => {
    const i = (y * b.w + x) * 4;
    const key = ((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4);
    const bin = bins.get(key) || { n: 0, r: 0, g: 0, b: 0 };
    bin.n++; bin.r += d[i]; bin.g += d[i + 1]; bin.b += d[i + 2];
    bins.set(key, bin);
  };
  for (let x = 0; x < b.w; x++) { add(x, 0); add(x, b.h - 1); }
  for (let y = 1; y < b.h - 1; y++) { add(0, y); add(b.w - 1, y); }
  let best = null;
  for (const bin of bins.values()) if (!best || bin.n > best.n) best = bin;
  return best ? [best.r / best.n, best.g / best.n, best.b / best.n] : [255, 255, 255];
}

/** The print's colour on a picture alone (a scan): the pixels in the line's box least like its paper (dark letters
 *  on white, or white letters on a dark band). */
function inkOn(c, l, paper) {
  const b = boxOf(c, l, 0);
  const d = ctxOf(c).getImageData(b.x, b.y, b.w, b.h).data;
  const px = [];
  for (let i = 0; i < d.length; i += 8) px.push([d[i], d[i + 1], d[i + 2], Math.abs(d[i] - paper[0]) + Math.abs(d[i + 1] - paper[1]) + Math.abs(d[i + 2] - paper[2])]);
  px.sort((p, q) => q[3] - p[3]);
  const keep = px.slice(0, Math.max(1, Math.round(px.length * 0.08)));
  const avg = (k) => keep.reduce((sum, p) => sum + p[k], 0) / keep.length;
  return css(avg(0), avg(1), avg(2));
}

/** Cover a line's print with its paper. */
function lift(c, l, paper = paperOf(c, l)) {
  const b = boxOf(c, l);
  const ctx = ctxOf(c);
  ctx.fillStyle = css(paper[0], paper[1], paper[2]);
  ctx.fillRect(b.x, b.y, b.w, b.h);
}

/** The places to write an answer on a page drawn on `c` (its print already taken off): its rules are found in a
 *  1000-pixel-wide copy of the picture (pagelayout.js findRules), then put with its lines and blanks (findFields). */
function fieldsOf(c, lines, blanks, n) {
  const W = Math.min(1000, c.width);
  const H = Math.max(1, Math.round(c.height * W / c.width));
  const small = canvasOf(W, H);
  const sx = ctxOf(small);
  sx.drawImage(c, 0, 0, W, H);
  const d = sx.getImageData(0, 0, W, H).data;
  const bins = new Map();
  for (let i = 0; i < d.length; i += 28) {
    const key = ((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4);
    bins.set(key, (bins.get(key) || 0) + 1);
  }
  let best = 0, bestN = -1;
  for (const [key, cnt] of bins) if (cnt > bestN) { best = key; bestN = cnt; }
  const pr = ((best >> 8) << 4) + 8, pg = (((best >> 4) & 15) << 4) + 8, pb = ((best & 15) << 4) + 8;
  const ink = new Uint8Array(W * H);
  for (let i = 0, j = 0; j < ink.length; i += 4, j++) ink[j] = Math.abs(d[i] - pr) + Math.abs(d[i + 1] - pg) + Math.abs(d[i + 2] - pb) > 110 ? 1 : 0;
  const { h: hs, v: vs } = findRules(ink, W, H);
  const k = c.width / W;
  const hr = hs.map((r) => ({ x0: r.x0 * k, x1: r.x1 * k, y: r.y * k }));
  // A line the text reader wasn't sure of, lying along a drawn rule, is the rule read as letters (seen on a photo of
  // a page, 5A): no text there. Marked `rule`, so scanPage leaves it out of the page's text too.
  for (const l of lines) {
    if (l.unsure && l.top !== undefined && hr.some((r) => r.y > l.top && r.y < l.bottom
      && Math.min(l.x1, r.x1) - Math.max(l.x0, r.x0) > 0.6 * (l.x1 - l.x0))) l.rule = true;
  }
  const fields = findFields({
    lines: lines.filter((l) => isWordy(l.text) && !l.rule), blanks,
    hr, vr: vs.map((r) => ({ y0: r.y0 * k, y1: r.y1 * k, x: r.x * k })),
    w: c.width, h: c.height,
  });
  return keepFields(fields, c.width, c.height, n);
}

/** The operations a render task is drawing (PDF.js's own list for it), or null. */
export const drawnOps = (task) => (task && task._internalRenderTask && task._internalRenderTask.operatorList) || null;

/** Draw a PDF.js page on a new canvas, with or without its letters.
 *  Without: the operations that draw letters are skipped by their place in the list the render itself draws. Not
 *  page.getOperatorList's list: PDF.js joins some operations into one when it draws (a little box drawn as "save,
 *  move, box, restore", as Word draws an underline, is one), but not in that list, so after each one its places are
 *  out by three; the wrong operations were skipped (the font, where to write) and the page's print stayed on, moved
 *  and doubled (the owner, 2026-12-07: "The page reader is missing text"). */
async function drawPdf(page, pdfjs, viewport, { noText = false } = {}) {
  const c = canvasOf(viewport.width, viewport.height);
  const ctx = ctxOf(c);
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, c.width, c.height);
  const mode = pdfjs.AnnotationMode.ENABLE_FORMS;
  let operationsFilter = null;
  let task = null;
  if (noText) {
    const O = pdfjs.OPS;
    const text = new Set([O.showText, O.showSpacedText, O.nextLineShowText, O.nextLineSetSpacingShowText]);
    // (no list to see: nothing is skipped, and every line is then treated as letters only in a picture: covered)
    operationsFilter = (i) => { const ops = drawnOps(task); return !(ops && text.has(ops.fnArray[i])); };
  }
  task = page.render({ canvasContext: ctx, viewport, annotationMode: mode, operationsFilter });
  await task.promise;
  return c;
}

/** A PDF page with real text as a kept page: {w, h, img, kind: "pdf", lines}. Lines whose letters aren't drawn as
 *  text (a scan with a hidden text layer) are covered on the picture instead. A page with no text is kept as it is. */
export async function pdfPage(page, pdfjs) {
  const scale = Math.min(3, MAX_SIDE / Math.max(page.view[2] - page.view[0], page.view[3] - page.view[1], 1));
  const viewport = page.getViewport({ scale });
  const content = await page.getTextContent();
  const { runs, blanks } = cutBlanks(runsOf(content.items, viewport.transform, scale));
  const lines = joinRuns(runs);
  const full = await drawPdf(page, pdfjs, viewport);
  if (!lines.length && !blanks.length) return { w: full.width, h: full.height, img: await jpegOf(full), kind: "pdf", lines: [], fields: fieldsOf(full, [], [], page.pageNumber) }; // (a picture only)
  const clean = await drawPdf(page, pdfjs, viewport, { noText: true });
  const colors = new Map();
  for (const l of lines) {
    const ink = inkOf(full, clean, l);
    if (ink) colors.set(l, ink);
    else { const paper = paperOf(clean, l); colors.set(l, inkOn(clean, l, paper)); lift(clean, l, paper); } // (letters only in a picture: hidden text)
  }
  const img = await jpegOf(clean);
  return { w: clean.width, h: clean.height, img, kind: "pdf", lines: keepLines(lines, clean.width, clean.height, (l) => colors.get(l)),
           fields: fieldsOf(clean, lines, blanks, page.pageNumber) };
}

/** A picture of a page (a drawn scanned PDF page, a photo) and the text reader's answer for it (scanwords.js
 *  ocrLines) as a kept page. The picture is changed (lines covered) and made smaller to keep. */
export async function scanPage(canvas, ocr, { kind = "scan", n = 1 } = {}) {
  const lines = scanLines(ocr);
  const colors = new Map();
  for (const l of lines) {
    const paper = paperOf(canvas, l);
    colors.set(l, inkOn(canvas, l, paper));
    if (!l.unsure) lift(canvas, l, paper);
  }
  const fields = fieldsOf(canvas, lines, [], n);
  const k = Math.min(1, MAX_SIDE / Math.max(canvas.width, canvas.height));
  let out = canvas;
  if (k < 1) {
    out = canvasOf(canvas.width * k, canvas.height * k);
    const ctx = ctxOf(out);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(canvas, 0, 0, out.width, out.height);
  }
  return { w: out.width, h: out.height, img: await jpegOf(out), kind, lines: keepLines(lines.filter((l) => !l.rule), canvas.width, canvas.height, (l) => colors.get(l)), fields };
}

/**
 * Every page of a PDF (its bytes) as kept pages. `scans` holds the scanned pages already made while the lesson reader
 * read them ({page number → kept page}, from scanPage), so they aren't drawn and read twice. `onStep({page, pages})`
 * hears how far.
 * A page that can't be drawn is left out of the pictures (the file still opens in the text view).
 */
export async function readPdfPages(bytes, { scans = new Map(), onStep = () => {} } = {}) {
  const pdfjs = await import("./vendor/pdfjs/pdf.min.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("./vendor/pdfjs/pdf.worker.min.mjs", import.meta.url).href;
  const task = pdfjs.getDocument({ data: bytes.slice(), cMapUrl: new URL("./vendor/pdfjs/cmaps/", import.meta.url).href, cMapPacked: true,
                                   isEvalSupported: false, disableFontFace: true });
  const pages = [];
  try {
    const pdf = await task.promise;
    for (let n = 1; n <= pdf.numPages; n++) {
      onStep({ page: n, pages: pdf.numPages });
      try {
        const got = scans.get(n);
        if (got && got.img) pages.push({ ...got, n });
        else {
          const page = await pdf.getPage(n);
          const kept = await pdfPage(page, pdfjs);
          if (kept) pages.push({ ...kept, n });
          page.cleanup();
        }
      } catch { /* this page stays out */ }
    }
  } finally {
    await task.destroy();
  }
  return pages;
}
