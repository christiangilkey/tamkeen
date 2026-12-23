// Where each line of text sits on a page of an added file (prototype file_pages): the rules, with no screen, so they
// can be tested in Node. pagefiles.js reads a PDF (or a scan of one) with them; components/pagesheet.js draws the page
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
  return String(s || "").normalize("NFKC").replace(/\s+/g, " ").replace(/ ([\u064b-\u065f\u0670])/g, "$1").replace(/([.,:;!?\u060c\u061b\u061f]+)([\u064b-\u065f\u0670]+)/g, "$2$1");
}

/** "rtl" for right-to-left letters, "ltr" for other letters, "" for only digits, marks and punctuation. */
export function dirOf(s) {
  const t = String(s || "");
  if (RTL_CHAR.test(t)) return "rtl";
  return STRONG_LTR.test(t) || /\p{L}/u.test(t) ? "ltr" : "";
}

const MARKS = /^[\u064b-\u065f\u0670\u06d6-\u06ed\s]*[\u064b-\u065f\u0670\u06d6-\u06ed][\u064b-\u065f\u0670\u06d6-\u06ed\s]*$/;
/** Only marks (a shadda, a tanween...): nothing to read alone. */
const isMark = (s) => MARKS.test(String(s || ""));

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
  // (a mark drawn as a piece of its own, as a browser's PDF draws a shadda, can sit further from its letters' baseline:
  // it goes with the nearest line it lies on, or the word lost its shadda and the mark stood alone as a line)
  const markOnly = (q) => q.runs.every((r) => isMark(r.text));
  const joins = (q, r) => Math.abs(q.base - r.base) < Math.max(q.size, r.size) * (markOnly(q) || markOnly(r) ? 0.8 : 0.4)
    && (!r.dir || !q.dir || q.dir === r.dir) && r.x0 < q.x1 + r.size * 1.2 && r.x1 > q.x0 - r.size * 1.2;
  for (const r of sorted) {
    const run = { base: r.base, dir: r.dir, x0: r.x, x1: r.x + r.w, size: r.size, runs: [r] };
    const l = lines.filter((q) => joins(q, run)).sort((a, b) => Math.abs(a.base - r.base) - Math.abs(b.base - r.base))[0];
    if (l) {
      l.runs.push(r);
      l.x0 = Math.min(l.x0, run.x0); l.x1 = Math.max(l.x1, run.x1); l.size = Math.max(l.size, r.size); l.dir = l.dir || r.dir;
    } else lines.push(run);
  }
  // pieces of one line begun apart (its runs a hair apart in height come in that order, not left to right) and then
  // grown together are one line (a word between them, as an underlined word drawn on its own, was its own line)
  for (let i = 0; i < lines.length; i++) {
    for (let j = i + 1; j < lines.length; j++) {
      const q = lines[i], r = lines[j];
      if (!joins(q, r)) continue;
      const lone = markOnly(q) ? q : markOnly(r) ? r : null; // (a mark alone: to the nearest line it can join)
      if (lone && lines.some((o) => o !== q && o !== r && !markOnly(o) && joins(o, lone)
        && Math.abs(o.base - lone.base) < Math.abs((lone === q ? r : q).base - lone.base))) continue;
      q.runs.push(...r.runs);
      q.x0 = Math.min(q.x0, r.x0); q.x1 = Math.max(q.x1, r.x1); q.size = Math.max(q.size, r.size); q.dir = q.dir || r.dir;
      lines.splice(j, 1);
      j = i; // (q grew: look again at those after it)
    }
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
  // a mark drawn as a piece of its own goes after the letter it sits on: the piece whose middle is nearest its own
  const marks = runs.filter((r) => isMark(r.text));
  if (marks.length && marks.length < runs.length) {
    const rest = runs.filter((r) => !isMark(r.text)).map((r) => ({ ...r }));
    const mid = (r) => r.x + r.w / 2;
    for (const m of marks) {
      const on = rest.reduce((a, b) => (Math.abs(mid(b) - mid(m)) < Math.abs(mid(a) - mid(m)) ? b : a));
      on.text += m.text.trim();
    }
    runs = rest;
  }
  const base = dir || (runs.some((r) => r.dir === "rtl") ? "rtl" : "ltr");
  const kind = (r) => (r.dir ? r.dir : DIGITS.test(r.text.trim()) ? "num" : "");
  const segs = [];
  // (by their middles: a browser's PDF can give a word's letters as pieces lying over each other, "ور" drawn from
  // where the alef after it begins; by where each began, "فوراً" read "ف أور")
  for (const r of [...runs].sort((a, b) => (a.x + a.w / 2) - (b.x + b.w / 2))) {
    const k = kind(r);
    const cur = segs[segs.length - 1];
    if (cur && (!k || !cur.kind || cur.kind === k)) { cur.runs.push(r); cur.kind = cur.kind || k; }
    else segs.push({ kind: k, runs: [r] });
  }
  const order = [];
  const inRtl = new Set();
  for (const seg of base === "rtl" ? segs.reverse() : segs) {
    const isRtl = (seg.kind || base) === "rtl";
    if (isRtl) for (const r of seg.runs) inRtl.add(r);
    order.push(...(isRtl ? seg.runs.reverse() : seg.runs));
  }
  const rtl = (r) => inRtl.has(r);
  let t = "";
  let prev = null;
  for (const r of order) {
    const gap = prev ? Math.max(r.x - (prev.x + prev.w), prev.x - (r.x + r.w)) : 0;
    // (between Arabic pieces a smaller gap: a justified line's spaces can be narrow, while the letters of a word touch
    // or, after a letter that doesn't join, stand a hair apart: "وقداعتادتوزارات" was one word)
    if (t && !/\s$/.test(t) && !/^\s/.test(r.text) && gap > r.size * (rtl(r) && rtl(prev) ? 0.1 : 0.18)) t += " ";
    // (a list number in a right-to-left line, given as one piece in drawn order: ".1" is "1.")
    if (rtl(r) && MIRROR[r.text]) { t += MIRROR[r.text]; prev = r; continue; } // (a bracket drawn alone in right-to-left text: its mirror is meant)
    t += base === "rtl" && kind(r) === "num" ? r.text.replace(/^([.,:،)]+)([\d٠-٩۰-۹]+)$/, "$2$1") : r.text;
    prev = r;
  }
  return plainText(t).trim();
}

const MIRROR = { "(": ")", ")": "(", "[": "]", "]": "[", "{": "}", "}": "{", "<": ">", ">": "<", "\u00ab": "\u00bb", "\u00bb": "\u00ab" };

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

// ---------------------------------------------------------------- answer spaces
// A worksheet's places for answers (the owner, 2026-12-03: "tell where answers should be written so that way students
// can input them in the sheets too"): blanks typed into the text (a run of underscores or dots), lines, boxes, table
// cells and tick boxes drawn on the page (found in the page's picture, so a scan has them too), and a question with
// empty room under it. Each becomes a field {kind, x0, y0, x1, y1, lines, dir}: kind "line" (one or more lines to
// write on), "box" (a box to write in), "cell" (an empty table cell), "tick" (a box to tick) or "gap" (room left
// after a question). components/pagesheet.js puts a typing box there.

const UNDERS = /^[_\s]+$/;
const DOTS = /^[.\s\u2026]+$/;

/**
 * Take the blanks out of text runs: a run of underscores (or of six or more dots) is not text but a place to write.
 * Returns {runs, blanks}: the runs without their blanks (a run with a blank inside becomes the pieces around it, placed
 * by their share of its letters) and the blanks' boxes {x0, x1, base, size} in pixels. Blanks drawn a character at a
 * time are put together first.
 */
export function cutBlanks(runs) {
  const keep = [];
  const bits = [];
  const blankRe = /_{3,}|\.{6,}|\u2026{3,}/g;
  for (const r of runs) {
    const t = r.text;
    if (UNDERS.test(t) || (DOTS.test(t) && t.trim())) { bits.push({ ...r, dots: !UNDERS.test(t) }); continue; }
    blankRe.lastIndex = 0;
    if (!blankRe.test(t)) { keep.push(r); continue; }
    const n = t.length;
    const rtl = r.dir === "rtl";
    const span = (i0, i1) => (rtl ? [r.x + r.w * (1 - i1 / n), r.x + r.w * (1 - i0 / n)] : [r.x + r.w * (i0 / n), r.x + r.w * (i1 / n)]);
    let at = 0;
    blankRe.lastIndex = 0;
    for (let m = blankRe.exec(t); m; m = blankRe.exec(t)) {
      const piece = t.slice(at, m.index);
      if (piece.trim()) { const [x0, x1] = span(at, m.index); keep.push({ ...r, text: piece.trim(), x: x0, w: x1 - x0, dir: dirOf(piece) }); }
      const [x0, x1] = span(m.index, m.index + m[0].length);
      bits.push({ ...r, text: m[0], x: x0, w: x1 - x0, dots: m[0][0] !== "_" });
      at = m.index + m[0].length;
    }
    const rest = t.slice(at);
    if (rest.trim()) { const [x0, x1] = span(at, n); keep.push({ ...r, text: rest.trim(), x: x0, w: x1 - x0, dir: dirOf(rest) }); }
  }
  // underscores (or dots) side by side on one baseline are one blank
  bits.sort((a, b) => a.base - b.base || a.x - b.x);
  const blanks = [];
  for (const b of bits) {
    const last = blanks[blanks.length - 1];
    if (last && last.dots === b.dots && Math.abs(last.base - b.base) < b.size * 0.4 && b.x - last.x1 < b.size * 0.6) {
      last.x1 = Math.max(last.x1, b.x + b.w); last.chars += b.text.replace(/\s/g, "").length; last.parts.push(b);
    } else blanks.push({ x0: b.x, x1: b.x + b.w, base: b.base, size: b.size, dots: b.dots, chars: b.text.replace(/\s/g, "").length, parts: [b] });
  }
  const out = [];
  for (const b of blanks) {
    if (b.chars >= (b.dots ? 6 : 3) && b.x1 - b.x0 > b.size * 1.2) out.push({ x0: b.x0, x1: b.x1, base: b.base, size: b.size });
    else keep.push(...b.parts.map(({ dots, ...r }) => r)); // (a full stop or two: text after all)
  }
  return { runs: keep, blanks: out };
}

/**
 * Lines and edges drawn on a page, from its picture: `ink` is one byte a pixel (1 where it differs from the paper),
 * `w` × `h`. A rule is a run of ink at least `min` of the page long (gaps of 2 pixels allowed), at most `thick` pixels
 * thick, with paper on both sides of it (so a filled band, a picture or a letter is not one). Returns {h: [{x0, x1, y}],
 * v: [{y0, y1, x}]}.
 */
export function findRules(ink, w, h, { min = 0.012, thick = 5, gap = 2 } = {}) {
  const at = (x, y) => (x >= 0 && y >= 0 && x < w && y < h ? ink[y * w + x] : 0);
  const scan = (len, across, get, minLen) => {
    const rows = [];
    for (let a = 0; a < across; a++) {
      let start = -1, lastInk = -10;
      for (let i = 0; i <= len; i++) {
        const on = i < len && get(i, a);
        if (on) { if (start < 0) start = i; lastInk = i; }
        else if (start >= 0 && i - lastInk > gap) {
          if (lastInk - start + 1 >= minLen) rows.push({ a, s: start, e: lastInk });
          start = -1;
        }
      }
    }
    // runs on neighbouring rows, mostly over each other, are one rule
    const rules = [];
    for (const r of rows) {
      const g = rules.find((q) => q.a1 === r.a - 1 && Math.min(q.e, r.e) - Math.max(q.s, r.s) > 0.8 * Math.min(q.e - q.s, r.e - r.s));
      if (g) { g.a1 = r.a; g.s = Math.min(g.s, r.s); g.e = Math.max(g.e, r.e); } else rules.push({ a0: r.a, a1: r.a, s: r.s, e: r.e });
    }
    const kept = rules.filter((q) => {
      if (q.a1 - q.a0 + 1 > thick) return false;
      // paper beside it: little ink just outside, along its length
      let near = 0, seen = 0;
      for (let i = q.s; i <= q.e; i += 2) { near += get(i, q.a0 - 3) + get(i, q.a1 + 3); seen += 2; }
      return near / seen < 0.35;
    });
    // A rule a little aslant (a photo of a page, 5A) comes as pieces, end to end, each a row or two on from the one
    // before: one rule, from the first piece's start to the last one's end.
    kept.sort((p, q) => p.s - q.s);
    const joined = [];
    for (const r of kept) {
      const mid = (r.a0 + r.a1) / 2;
      const g = joined.find((q) => r.s >= q.s && r.s <= q.e + gap + 2 && r.e > q.e && Math.abs(mid - q.last) <= Math.max(2, thick / 2));
      if (g) { g.e = r.e; g.a0 = Math.min(g.a0, r.a0); g.a1 = Math.max(g.a1, r.a1); g.last = mid; } else joined.push({ ...r, last: mid });
    }
    return joined.map(({ last, ...q }) => q);
  };
  const hs = scan(w, h, (x, y) => at(x, y), Math.max(4, Math.round(w * min)));
  const vs = scan(h, w, (y, x) => at(x, y), Math.max(4, Math.round(w * min)));
  return { h: hs.map((q) => ({ x0: q.s, x1: q.e, y: (q.a0 + q.a1) / 2 })), v: vs.map((q) => ({ y0: q.s, y1: q.e, x: (q.a0 + q.a1) / 2 })) };
}

const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };
const ENDS_QUESTION = /[?:\u061f]\s*[)\]\u00bb"']*\s*$/;

/**
 * Where a learner can write on a page (pixels): from its text lines (joinRuns or scanLines: {text, dir, x0, x1, base,
 * size}), the blanks cut out of its text (cutBlanks) and the rules drawn on it (findRules, in the same pixels).
 * Returns fields {kind, x0, y0, x1, y1, lines, dir}, top to bottom.
 */
export function findFields({ lines = [], blanks = [], hr = [], vr = [], w = 1000, h = 1414 } = {}) {
  const lh = median(lines.map((l) => l.size)) || h * 0.018;
  const tol = Math.max(4, lh * 0.7);
  const fields = [];
  const textIn = (b) => lines.some((l) => {
    const cx = (l.x0 + l.x1) / 2, cy = l.base - l.size * 0.35;
    return cx > b.x0 + 2 && cx < b.x1 - 2 && cy > b.y0 + 2 && cy < b.y1 - 2;
  });
  const dirAt = (y, x0, x1) => {
    const above = lines.filter((l) => l.base <= y + lh && l.x1 > x0 - lh * 4 && l.x0 < x1 + lh * 4).sort((a, b) => b.base - a.base)[0];
    if (above) return above.dir;
    const rtl = lines.filter((l) => l.dir === "rtl").length;
    return rtl * 2 > lines.length ? "rtl" : "ltr";
  };
  // boxes and table cells: two rules one over the other with edges joining them
  const used = new Set();
  const hs = [...hr].sort((a, b) => a.y - b.y);
  for (const A of hs) {
    const B = hs.find((b) => b.y > A.y + lh * 0.6 && b.y - A.y < h * 0.45
      && Math.min(A.x1, b.x1) - Math.max(A.x0, b.x0) > 0.6 * Math.min(A.x1 - A.x0, b.x1 - b.x0));
    if (!B) continue;
    const lo = Math.max(A.x0, B.x0) - tol, hi = Math.min(A.x1, B.x1) + tol;
    const xs = vr.filter((v) => v.x >= lo && v.x <= hi && v.y0 <= A.y + tol && v.y1 >= B.y - tol).map((v) => v.x).sort((a, b) => a - b);
    const cols = [];
    for (const x of xs) if (!cols.length || x - cols[cols.length - 1] > tol) cols.push(x);
    for (let i = 0; i + 1 < cols.length; i++) {
      if (cols[i + 1] - cols[i] < lh * 0.8) continue;
      used.add(A); used.add(B);
      const box = { x0: cols[i], x1: cols[i + 1], y0: A.y, y1: B.y };
      if (textIn(box) || blanks.some((b) => b.x0 >= box.x0 - 2 && b.x1 <= box.x1 + 2 && b.base > box.y0 && b.base < box.y1)) continue;
      const bw = box.x1 - box.x0, bh = box.y1 - box.y0;
      const kind = bw <= lh * 2.4 && bh <= lh * 2.4 && bw / bh > 0.6 && bw / bh < 1.7 ? "tick" : bh > lh * 3.2 ? "box" : "cell";
      fields.push({ kind, ...box, lines: kind === "box" ? Math.max(2, Math.floor(bh / (lh * 1.6))) : 1, dir: dirAt(box.y0, box.x0, box.x1) });
    }
  }
  // a box inside another (a table in a frame): keep the smaller ones
  for (let i = fields.length - 1; i >= 0; i--) {
    const f = fields[i];
    if (fields.some((g) => g !== f && g.x0 >= f.x0 - 2 && g.x1 <= f.x1 + 2 && g.y0 >= f.y0 - 2 && g.y1 <= f.y1 + 2)) fields.splice(i, 1);
  }
  // lines to write on: drawn rules that are no box's edge and not a line of text underlined, and typed blanks
  const writeOn = [];
  for (const r of hs) {
    if (used.has(r) || r.x1 - r.x0 < w * 0.06) continue;
    // (the words over it together: an underlined phrase can be in two pieces of text. Under a page's underlined
    // words a place to write took the tap meant for the word: the owner, 2026-12-07, "The word popup doesn't work")
    const over = lines.filter((l) => r.y >= l.base - l.size * 0.2 && r.y <= l.base + l.size * 0.6)
      .reduce((sum, l) => sum + Math.max(0, Math.min(l.x1, r.x1) - Math.max(l.x0, r.x0)), 0);
    const under = over > 0.5 * (r.x1 - r.x0);
    if (!under) writeOn.push({ x0: r.x0, x1: r.x1, y: r.y });
  }
  for (const b of blanks) writeOn.push({ x0: b.x0, x1: b.x1, y: b.base + b.size * 0.1, size: b.size, typed: true });
  writeOn.sort((a, b) => a.y - b.y || a.x0 - b.x0);
  // lines one under the other, as long as each other and evenly spaced, are one place to write a longer answer
  const groups = [];
  for (const r of writeOn) {
    const g = groups.find((q) => {
      const last = q[q.length - 1];
      const pitch = q.length > 1 ? last.y - q[q.length - 2].y : 0;
      return Math.abs(last.x0 - r.x0) < lh * 1.5 && Math.abs(last.x1 - r.x1) < lh * 1.5 && r.y - last.y > lh * 0.8 && r.y - last.y < lh * 3
        && (!pitch || Math.abs(r.y - last.y - pitch) < lh * 0.5)
        && !lines.some((l) => l.base > last.y + 2 && l.base < r.y - 2 && l.x1 > r.x0 && l.x0 < r.x1);
    });
    if (g) g.push(r); else groups.push([r]);
  }
  for (const g of groups) {
    const first = g[0], last = g[g.length - 1];
    const pitch = g.length > 1 ? (last.y - first.y) / (g.length - 1) : (first.size || lh) * 1.5;
    const top = first.y - Math.min(pitch, (first.size || lh) * 1.6);
    const x0 = Math.min(...g.map((r) => r.x0)), x1 = Math.max(...g.map((r) => r.x1));
    // (a typed blank goes with the print: the page draws its lines again under the answer)
    fields.push({ kind: "line", x0, x1, y0: top, y1: last.y, lines: g.length, dir: dirAt(top, x0, x1), ...(g.some((r) => r.typed) ? { ruled: true } : {}) });
  }
  // a question with room under it and nothing there: a place to write too
  const sorted = [...lines].sort((a, b) => a.base - b.base);
  const left = Math.min(...lines.map((l) => l.x0)), right = Math.max(...lines.map((l) => l.x1));
  for (const [i, l] of sorted.entries()) {
    if (!ENDS_QUESTION.test(l.text)) continue;
    const below = l.base + l.size * 0.4;
    const next = Math.min(sorted[i + 1] ? sorted[i + 1].base - sorted[i + 1].size : h * 0.94, h * 0.94,
      ...fields.filter((f) => f.y1 > below && f.x1 > left && f.x0 < right).map((f) => f.y0));
    const room = next - below;
    if (room < lh * 2.6) continue;
    const y1 = Math.min(next - lh * 0.4, below + lh * 6);
    fields.push({ kind: "gap", x0: left, x1: right, y0: below + lh * 0.3, y1, lines: Math.max(1, Math.floor((y1 - below) / (lh * 1.6))), dir: l.dir });
  }
  return fields.sort((a, b) => a.y0 - b.y0 || (a.dir === "rtl" ? b.x1 - a.x1 : a.x0 - b.x0));
}

/** Fields in pixels of a page `w` × `h` as kept: thousandths, numbered on the page in reading order ("<page>.<n>"). */
export function keepFields(fields, w, h, page = 1) {
  return fields.map((f, i) => ({
    id: `${page}.${i + 1}`, kind: f.kind, x0: k(f.x0, w), x1: k(f.x1, w), y0: k(f.y0, h), y1: k(f.y1, h),
    lines: Math.max(1, Math.min(40, Math.round(f.lines || 1))), dir: f.dir === "rtl" ? "rtl" : "ltr", ...(f.ruled ? { ruled: 1 } : {}),
  }));
}

// ---------------------------------------------------------------- answer spaces changed by hand (the owner's 7A)
// The student can add, move, size and remove a page's places to answer ("Answer spaces"). A page changed by hand
// keeps its whole list with the lesson's answers (lessons.js cleanSheet: sheet.f = {"<page>": [field]}), so the same
// places come back on every device the pages are on; a page never changed keeps the ones found (pagestore.js).

/** The places to answer on page `pg` ({n, fields}): the student's own list for it when there is one. */
export function fieldsOf(pg, edits) {
  if (pg && pg.kind === "text") return []; // (a Word or text file among the pages: nowhere to answer on it)
  const own = edits && pg && edits[String(pg.n)];
  return Array.isArray(own) ? own : (pg && pg.fields) || [];
}

/** How tall one line of writing is on page `pg`, in thousandths of its height: most of its lines' letters, and room. */
export function linePitch(pg) {
  const sizes = ((pg && pg.lines) || []).map((l) => l.size).filter((s) => s > 0).sort((a, b) => a - b);
  const mid = sizes.length ? sizes[Math.floor(sizes.length / 2)] : 14;
  return Math.max(12, Math.min(60, Math.round(mid * 1.7)));
}

/** A new id on page `n` that none of `taken` (fields) has: "<n>.<one more than the highest>". */
export function nextFieldId(n, ...taken) {
  let hi = 0;
  for (const list of taken) for (const f of list || []) {
    const [p, i] = String(f.id || "").split(".");
    if (p === String(n)) hi = Math.max(hi, Number(i) || 0);
  }
  return `${n}.${hi + 1}`;
}

/**
 * A new place to answer on page `pg`: about one line high and 40% of the page wide, centred on (`cx`, `cy`)
 * (thousandths: the middle of the part of the page on screen), written in the page's own direction.
 */
export function newField(pg, cx, cy, taken = []) {
  const pitch = linePitch(pg);
  const w = 400;
  const x0 = Math.round(Math.max(0, Math.min(1000 - w, cx - w / 2)));
  const y0 = Math.round(Math.max(0, Math.min(1000 - pitch, cy - pitch / 2)));
  const rtl = ((pg && pg.lines) || []).filter((l) => l.dir === "rtl").length * 2 > ((pg && pg.lines) || []).length;
  return { id: nextFieldId(pg.n, pg.fields, taken), kind: "box", x0, x1: x0 + w, y0, y1: y0 + pitch, lines: 1, dir: rtl ? "rtl" : "ltr", own: 1 };
}

/**
 * Field `f` moved by (`dx`, `dy`) or, with `size`, its bottom right corner pulled by them; kept on the page, at least
 * a little box. A taller box takes as many lines as fit at the line height it had (a tick box stays one); a box the
 * student added is ruled when it has more than one.
 */
export function moveField(f, dx, dy, { size = false, pitch = 0 } = {}) {
  const c = (v) => Math.round(Math.max(0, Math.min(1000, v)));
  if (!size) {
    const w = f.x1 - f.x0, h = f.y1 - f.y0;
    const x0 = Math.max(0, Math.min(1000 - w, f.x0 + dx)), y0 = Math.max(0, Math.min(1000 - h, f.y0 + dy));
    return { ...f, x0: c(x0), x1: c(x0 + w), y0: c(y0), y1: c(y0 + h) };
  }
  const each = pitch || (f.y1 - f.y0) / Math.max(1, f.lines || 1);
  const x1 = c(Math.max(f.x0 + 15, f.x1 + dx)), y1 = c(Math.max(f.y0 + 10, f.y1 + dy));
  const lines = f.kind === "tick" ? 1 : Math.max(1, Math.min(40, Math.round((y1 - f.y0) / Math.max(5, each))));
  const out = { ...f, x1, y1, lines };
  if (f.own) { if (lines > 1) out.ruled = 1; else delete out.ruled; }
  return out;
}

/**
 * The block of text round (`x`, `y`) (thousandths) on a page with `lines`: the line there (or the nearest, a little
 * way off) and the lines above and below it that run with it, as {x0, x1, y0, y1}; null with no line near. A
 * double-tap on a phone zooms this block to the screen's width (the owner's 3B).
 */
export function blockAt(lines, x, y) {
  const all = (lines || []).filter((l) => l.x1 > l.x0 && l.y1 > l.y0);
  const dist = (l) => Math.hypot(x < l.x0 ? l.x0 - x : x > l.x1 ? x - l.x1 : 0, y < l.y0 ? l.y0 - y : y > l.y1 ? y - l.y1 : 0);
  const near = all.map((l) => [l, dist(l)]).filter(([, d]) => d < 40).sort((a, b) => a[1] - b[1])[0];
  if (!near) return null;
  const b = { x0: near[0].x0, x1: near[0].x1, y0: near[0].y0, y1: near[0].y1 };
  const used = new Set([near[0]]);
  for (let grew = true; grew;) {
    grew = false;
    for (const l of all) {
      if (used.has(l)) continue;
      const gap = Math.max(l.y0 - b.y1, b.y0 - l.y1);
      const overlap = Math.min(l.x1, b.x1) - Math.max(l.x0, b.x0);
      if (gap < Math.max(6, (l.size || 10) * 1.1) && overlap > 0) {
        used.add(l); grew = true;
        b.x0 = Math.min(b.x0, l.x0); b.x1 = Math.max(b.x1, l.x1); b.y0 = Math.min(b.y0, l.y0); b.y1 = Math.max(b.y1, l.y1);
      }
    }
  }
  return b;
}

/** The zoom while two fingers spread: `from` times how far they have moved apart, from the whole page (1) to 5 times.
 *  Almost the whole page is the whole page. */
export function pinchZoom(from, spread) {
  const z = Math.max(1, Math.min(5, from * (Number.isFinite(spread) && spread > 0 ? spread : 1)));
  return z < 1.05 ? 1 : Math.round(z * 100) / 100;
}

/** How much to zoom so `block` fills the screen's width, with a little room each side: between 1.5 and 4 times. */
export function zoomFor(block) {
  if (!block) return 2;
  return Math.max(1.5, Math.min(4, 1000 / (block.x1 - block.x0 + 40)));
}

/** Page `pg` as page `n` of a file made of several (the owner's 10B: every PDF's pages, one file after another, and
 *  photos of pages, 5A): its number, and its places to answer numbered on it ("<n>.<i>"). */
export function renumber(pg, n) {
  return { ...pg, n, ...(pg.fields ? { fields: pg.fields.map((f) => ({ ...f, id: `${n}.${String(f.id).split(".")[1] || "1"}` })) } : {}) };
}

// ---------------------------------------------------------------- the pages' places and the file's questions
// The owner's 17B: on a learner's own lesson an answer typed on the page and the same question's answer in the Text
// view are one answer. Each question is found where its wording is printed (the first line, in reading order after
// the question before, that holds its start); the places to answer from there to the next question's line are its
// own: a written question takes the first place to write in, a choice its tick boxes, one an option (in order when
// there are as many as options, else the box beside each option's own words).
const normQ = (s) => String(s || "").normalize("NFKC").toLowerCase()
  .replace(/^[\s(]*(?:[0-9٠-٩۰-۹]{1,3}|[a-z])\s*[.)\-:]\s+/u, "")
  .replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** Which question (and option) each place to answer on `pages` belongs to: Map(field id → {qid, opt?}). */
export function linkFields(pages, questions, edits = {}) {
  const out = new Map();
  const lines = [];
  const places = [];
  let p = 0;
  for (const pg of pages || []) {
    if (!pg || pg.kind === "text") continue;
    for (const l of pg.lines || []) lines.push({ p, x0: l.x0, x1: l.x1, y0: l.y0, y1: l.y1, t: normQ(l.t) });
    for (const f of fieldsOf(pg, edits)) places.push({ p, f });
    p++;
  }
  const key = (p0, y) => p0 * 2000 + y; // (the pages one after another)
  lines.sort((a, b) => key(a.p, a.y0) - key(b.p, b.y0) || a.x0 - b.x0);
  places.sort((a, b) => key(a.p, a.f.y0) - key(b.p, b.f.y0) || a.f.x0 - b.f.x0);
  const anchors = [];
  let from = 0;
  for (const q of questions || []) {
    const want = normQ(q.prompt);
    if (want.length < 3) continue;
    const head = want.slice(0, 40);
    for (let k = from; k < lines.length; k++) {
      const t = lines[k].t;
      if (t.length < 3) continue;
      if (t.includes(head) || (want.startsWith(t) && t.length >= Math.min(12, want.length))) {
        anchors.push({ q, line: lines[k], k });
        from = k + 1;
        break;
      }
    }
  }
  const used = new Set();
  for (const [i, a] of anchors.entries()) {
    const half = (l) => Math.max(1, (l.y1 - l.y0) / 2);
    const start = key(a.line.p, a.line.y0 - half(a.line));
    const next = anchors[i + 1];
    const end = next ? key(next.line.p, next.line.y0 - half(next.line)) : Infinity;
    const mine = places.filter((pl) => !used.has(pl.f.id) && key(pl.p, pl.f.y0) >= start && key(pl.p, pl.f.y0) < end);
    const { q } = a;
    if (q.kind === "text") {
      const pl = mine.find((x) => x.f.kind !== "tick");
      if (pl) { out.set(pl.f.id, { qid: q.id }); used.add(pl.f.id); }
      continue;
    }
    const ticks = mine.filter((x) => x.f.kind === "tick");
    const opts = q.options || [];
    if (!ticks.length || !opts.length) continue;
    if (ticks.length === opts.length) {
      for (const [j, pl] of ticks.entries()) { out.set(pl.f.id, { qid: q.id, opt: opts[j].id }); used.add(pl.f.id); }
      continue;
    }
    // (more or fewer boxes than options: each option's words, and the box on the same line nearest them)
    const region = lines.slice(a.k, next ? next.k : lines.length);
    for (const o of opts) {
      const want = normQ(o.text);
      if (!want) continue;
      const l = region.find((x) => x.t.includes(want));
      if (!l) continue;
      const mid = (l.y0 + l.y1) / 2;
      const near = ticks.filter((x) => !used.has(x.f.id) && x.p === l.p && x.f.y0 <= mid + (l.y1 - l.y0) && x.f.y1 >= mid - (l.y1 - l.y0))
        .sort((m, n) => Math.min(Math.abs(m.f.x1 - l.x0), Math.abs(m.f.x0 - l.x1)) - Math.min(Math.abs(n.f.x1 - l.x0), Math.abs(n.f.x0 - l.x1)))[0];
      if (near) { out.set(near.f.id, { qid: q.id, opt: o.id }); used.add(near.f.id); }
    }
  }
  return out;
}
