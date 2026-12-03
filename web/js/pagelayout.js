// Where each line of text sits on a page of an added file (prototype file_pages): the rules, with no screen, so they
// can be tested in Node. pagefiles.js reads a PDF (or a scan of one) with them; components/pageview.js draws the page
// with Tamkeen's own text laid in the same places.
//
// A line is {t, dir, x0, y0, x1, y1, size, color, unsure}: its text, "rtl" or "ltr", its box and letter size in
// thousandths of the page's width and height (so the same line fits a page drawn at any size), the colour its print
// had, and whether the text reader wasn't sure of it (a scan only).

const RTL_CHAR = /[\u0590-\u065f\u066a-\u06ef\u06fa-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/; // (not the Arabic-Indic digits: numbers run left to right)
const DIGITS = /^(?=.*[\d\u0660-\u0669\u06f0-\u06f9])[\d\u0660-\u0669\u06f0-\u06f9.,:/\u066b\u066c\-]+$/; // (a number: at least one digit)
const STRONG_LTR = /[A-Za-z\u00c0-\u024f\u0370-\u03ff\u0400-\u04ff\u0900-\u097f\u0e00-\u0e7f\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/;

/** A PDF's text as a reader wants it: Arabic letters in their shaped forms (ﻓ ﻲ) back to plain letters (في), the
 *  space NFKC leaves before a mark that stood alone (ﹰ → " ً") taken out, runs of spaces made one. */
export function plainText(s) {
  return String(s || "").normalize("NFKC").replace(/\s+/g, " ").replace(/ ([\u064b-\u065f\u0670])/g, "$1");
}

/** "rtl" for right-to-left letters, "ltr" for other letters, "" for only digits, marks and punctuation. */
export function dirOf(s) {
  const t = String(s || "");
  if (RTL_CHAR.test(t)) return "rtl";
  return STRONG_LTR.test(t) || /\p{L}/u.test(t) ? "ltr" : "";
}

const mul = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

/**
 * PDF.js text items (page.getTextContent().items) as runs in the drawn page's pixels: `vt` is the viewport's transform
 * (viewport.transform), `scale` its scale. A run is {text, x, base, w, size, dir}; empty runs are left out.
 */
export function runsOf(items, vt, scale = 1) {
  const runs = [];
  for (const it of items || []) {
    if (!it || typeof it.str !== "string" || !it.str.trim() || !Array.isArray(it.transform)) continue;
    const m = it.transform;
    // the item's own matrix, then the viewport's (as pdfjs.Util.transform(vt, m) does)
    const a = vt[0] * m[0] + vt[2] * m[1], b = vt[1] * m[0] + vt[3] * m[1];
    const c = vt[0] * m[2] + vt[2] * m[3], d = vt[1] * m[2] + vt[3] * m[3];
    const [x, base] = mul(vt, m[4], m[5]);
    const size = Math.hypot(c, d) || Math.hypot(a, b) || 10 * scale;
    if (Math.abs(b) > Math.abs(a) * 0.2) continue; // (turned text, as along a page's edge: left to the picture)
    runs.push({ text: plainText(it.str), x, base, w: Math.abs(it.width || 0) * scale, size, dir: dirOf(it.str) });
  }
  return runs;
}

/**
 * Runs on one baseline, close together and in one direction, as lines (pixels): {text, dir, x0, x1, base, size}.
 * Digits and punctuation go with the line beside them. Inside a line the runs are read in its direction, with a space
 * only where there is a gap (a PDF may give every letter as a run of its own).
 */
export function joinRuns(runs) {
  const sorted = [...runs].sort((a, b) => a.base - b.base || a.x - b.x);
  const lines = [];
  for (const r of sorted) {
    const l = lines.find((q) => Math.abs(q.base - r.base) < Math.max(q.size, r.size) * 0.4
      && (!r.dir || !q.dir || q.dir === r.dir) && r.x < q.x1 + r.size * 1.2 && r.x + r.w > q.x0 - r.size * 1.2);
    if (l) {
      l.runs.push(r);
      l.x0 = Math.min(l.x0, r.x); l.x1 = Math.max(l.x1, r.x + r.w); l.size = Math.max(l.size, r.size); l.dir = l.dir || r.dir;
    } else lines.push({ base: r.base, dir: r.dir, x0: r.x, x1: r.x + r.w, size: r.size, runs: [r] });
  }
  for (const l of lines) {
    l.dir = l.dir || "ltr";
    l.text = lineText(l.runs, l.dir);
    delete l.runs;
  }
  return lines.filter((l) => l.text);
}

/**
 * The text of one line's runs in reading order. A PDF places its runs by where they are drawn, so right-to-left words
 * (and the letters of a word, when each is a run of its own) come left to right and must be turned round: the runs
 * are taken in drawn order, cut into stretches of one direction (a number is a stretch that always reads left to
 * right; punctuation goes with the stretch it is in), each stretch put in its own order, and the stretches in the
 * line's (`dir`, else right to left when any letter is). A space only where the runs have a gap between them.
 */
export function lineText(runs, dir = "") {
  const base = dir || (runs.some((r) => r.dir === "rtl") ? "rtl" : "ltr");
  const kind = (r) => (r.dir ? r.dir : DIGITS.test(r.text.trim()) ? "num" : "");
  const segs = [];
  for (const r of [...runs].sort((a, b) => a.x - b.x)) {
    const k = kind(r);
    const cur = segs[segs.length - 1];
    if (cur && (!k || !cur.kind || cur.kind === k)) { cur.runs.push(r); cur.kind = cur.kind || k; }
    else segs.push({ kind: k, runs: [r] });
  }
  const order = [];
  for (const seg of base === "rtl" ? segs.reverse() : segs) {
    const rtl = (seg.kind || base) === "rtl";
    order.push(...(rtl ? seg.runs.reverse() : seg.runs));
  }
  let t = "";
  let prev = null;
  for (const r of order) {
    const gap = prev ? Math.max(r.x - (prev.x + prev.w), prev.x - (r.x + r.w)) : 0;
    if (t && !/\s$/.test(t) && !/^\s/.test(r.text) && gap > r.size * 0.18) t += " ";
    // (a list number in a right-to-left line, given as one piece in drawn order: ".1" is "1.")
    t += base === "rtl" && kind(r) === "num" ? r.text.replace(/^([.,:،)]+)([\d٠-٩۰-۹]+)$/, "$2$1") : r.text;
    prev = r;
  }
  return plainText(t).trim();
}

const k = (v, of) => Math.round(Math.max(0, Math.min(1, of ? v / of : 0)) * 1000);

/** Pixel lines of a page drawn `w` × `h` as kept lines (thousandths). `colorOf(line)` gives each its print colour. */
export function keepLines(lines, w, h, colorOf = () => "") {
  return lines.map((l) => ({
    t: l.text, dir: l.dir,
    x0: k(l.x0, w), x1: k(l.x1, w), y0: k(l.top ?? l.base - l.size * 0.9, h), y1: k(l.bottom ?? l.base + l.size * 0.25, h),
    size: k(l.size, h), color: colorOf(l) || "", ...(l.unsure ? { unsure: 1 } : {}),
  }));
}

/**
 * A scanned page's lines from Tesseract's answer (scanwords.js ocrLines: words and boxes in the picture's pixels),
 * as pixel lines like joinRuns gives. A line the reader wasn't sure of (its average under `sure`, or a word under
 * `least`) is marked `unsure`: the page keeps its print there.
 */
export function scanLines(ocr, { sure = 70, least = 40 } = {}) {
  const out = [];
  for (const l of splitWide(ocr || [])) {
    const text = plainText(l.text).trim();
    if (!text || !(l.x1 > l.x0) || !(l.y1 > l.y0)) continue;
    const h = l.height || (l.y1 - l.y0);
    const unsure = (l.conf !== null && l.conf !== undefined && l.conf < sure) || (l.least !== null && l.least !== undefined && l.least < least)
      || /^[\p{P}\p{S}\s]+$/u.test(text);
    out.push({ text, dir: dirOf(text) || "ltr", x0: l.x0, x1: l.x1, top: l.y0, bottom: l.y1, base: l.y1 - h * 0.22, size: h * 1.15, ...(unsure ? { unsure: true } : {}) });
  }
  return out;
}

/** The reader's lines cut where their words have a wide gap (a table's columns, read as one line): each piece is a
 *  line of its own, its words in its own direction's order, with its own box and sureness. */
export function splitWide(ocr) {
  const out = [];
  for (const l of ocr) {
    const words = (l.words || []).filter((w) => w && w.text && w.x1 > w.x0);
    const h = l.height || (l.y1 - l.y0);
    if (words.length < 2 || !(h > 0)) { out.push(l); continue; }
    const byX = [...words].sort((p, q) => p.x0 - q.x0);
    const groups = [[byX[0]]];
    for (const w of byX.slice(1)) {
      const g = groups[groups.length - 1];
      if (w.x0 - g[g.length - 1].x1 > h * 1.5) groups.push([w]); else g.push(w);
    }
    if (groups.length === 1) { out.push(l); continue; }
    for (const g of groups) {
      const rtl = g.some((w) => dirOf(w.text) === "rtl");
      const confs = g.map((w) => w.conf).filter((c) => c !== null && c !== undefined);
      out.push({
        text: (rtl ? [...g].reverse() : g).map((w) => w.text).join(" "), words: g, height: h,
        x0: Math.min(...g.map((w) => w.x0)), x1: Math.max(...g.map((w) => w.x1)), y0: Math.min(...g.map((w) => w.y0)), y1: Math.max(...g.map((w) => w.y1)),
        conf: confs.length ? confs.reduce((x, y) => x + y, 0) / confs.length : l.conf, least: confs.length ? Math.min(...confs) : l.least,
      });
    }
  }
  return out;
}

/** How much a line drawn `got` wide must be stretched to fill its box `want` wide: within 0.7–1.3, else the letter
 *  size changes instead (`shrink` < 1). */
export function fitLine(want, got) {
  if (!(got > 0) || !(want > 0)) return { stretch: 1, shrink: 1 };
  const r = want / got;
  if (r >= 0.7 && r <= 1.3) return { stretch: r, shrink: 1 };
  return r < 0.7 ? { stretch: 0.7, shrink: r / 0.7 } : { stretch: 1.3, shrink: 1 };
}

/** A line's words for the reader: what lessonWords draws (the line's text). Page numbers and lone marks are left out
 *  of the words but still drawn (as the print was). */
export const isWordy = (t) => /[\p{L}]/u.test(String(t || ""));
