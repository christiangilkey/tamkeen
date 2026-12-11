// Reading a scanned page or a photo of one on this device, made sturdier (prototype better_scans): before Tesseract
// reads it the page is turned the right way up and straight, and its ink made clean black on white (ocrprep.js:
// Sauvola's test with small gaps in the strokes filled, for faint, blurred and broken print); a reading that looks
// unsure is tried again another way and the better kept. The text is made from the words Tesseract found (its own
// text runs the last two words of a right-to-left line together), without lines that are only specks, and with
// Latin "words" that are an Arabic word misread (a scan read with Arabic and English together) read again as Arabic.

import { drawGrey, fillGaps, greyOf, inkOf, layoutOf, makeCanvas, turned } from "./ocrprep.js";

const RTL_LETTER = /[\p{Script=Arabic}\p{Script=Hebrew}]/u;
const RTL_WORD = /^[^\p{L}]*[\p{Script=Arabic}\p{Script=Hebrew}]/u;
const LATIN_WORD = /^[^\p{L}]*\p{Script=Latin}/u;
const LETTER = /\p{L}/gu;

/** A canvas's picture as clean ink: black where Sauvola's test finds ink (small gaps filled), white elsewhere. */
export function cleanInk(canvas) {
  const g = greyOf(canvas);
  const ink = fillGaps(inkOf(g), g.w, g.h);
  const out = new Uint8ClampedArray(ink.length);
  for (let i = 0; i < ink.length; i++) out[i] = ink[i] ? 0 : 255;
  return drawGrey({ g: out, w: g.w, h: g.h });
}

/** Tesseract's words, line by line ({text, conf, x0..y1}), from its answer's blocks, with the paragraph each is in. */
export function wordLines(data) {
  const out = [];
  let para = 0;
  for (const b of (data && data.blocks) || []) {
    for (const p of (b && b.paragraphs) || []) {
      para++;
      for (const l of (p && p.lines) || []) {
        const words = ((l && l.words) || []).map((w) => ({
          // (a number's dot comes out on the wrong side in a right-to-left run: ".24" is "24.", a question's number)
          text: String(w.text || "").replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "").trim().replace(/^\.(\p{Nd}{1,3})$/u, "$1."),
          conf: Number.isFinite(w.confidence) ? w.confidence : 0,
          x0: w.bbox ? w.bbox.x0 : 0, x1: w.bbox ? w.bbox.x1 : 0, y0: w.bbox ? w.bbox.y0 : 0, y1: w.bbox ? w.bbox.y1 : 0,
        })).filter((w) => w.text);
        if (words.length) out.push({ para, words });
      }
    }
  }
  return out;
}

/** How good a reading is: its letters, each counted by how sure Tesseract was of its word (words it was less than
 *  40% sure of count nothing; a page read upside down or sideways is mostly those). */
export function readingWorth(data) {
  let n = 0;
  for (const l of wordLines(data)) for (const w of l.words) n += Math.max(0, w.conf - 40) * ((w.text.match(LETTER) || []).length);
  return n / 60;
}

/** A line that is only specks, a smudge or the edge of the page ("~ =", "-", "J"): fewer than two letters in it
 *  (a letter that is a word by itself, as in Chinese, is enough), and no number Tesseract was sure of. A blurred line
 *  of real words is kept however unsure Tesseract was of them: losing a line is worse than a line to check. */
export const specks = (words) => {
  let letters = 0;
  for (const w of words) {
    if (w.conf >= 60 && NUMBER.test(w.text)) return false;
    if (w.conf >= 20 && WHOLE_WORD.test(w.text)) return false;
    if (w.conf >= 20) letters += (w.text.match(LETTER) || []).length;
  }
  return letters < 2;
};

/** A question's or a list's number ("24.", "(3)", "١٢"; ".24" as Tesseract can give it in a right-to-left run). */
const NUMBER = /^[.(]?\p{Nd}{1,3}[.):]?\)?$/u;

/** Scripts in which one letter can be a whole word (水, ねこ's ね, 가). */
const WHOLE_WORD = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Thai}]/u;

/** A line mostly right to left in which some "words" are Latin letters: an Arabic (or Hebrew) word read as English.
 *  The indexes of those words, or [] when the line isn't like that. */
export function misreadLatin(words) {
  const rtl = words.filter((w) => RTL_WORD.test(w.text)).length;
  const latin = words.map((w, i) => (LATIN_WORD.test(w.text) && !RTL_LETTER.test(w.text) ? i : -1)).filter((i) => i >= 0);
  return latin.length && rtl >= 2 * latin.length && rtl >= 2 ? latin : [];
}

/** The page's text from its word lines: the words of a line in the order Tesseract gives them (its reading order),
 *  one line a line, a blank line between paragraphs; lines of specks left out. */
export function textOfLines(lines) {
  const out = [];
  let para = null;
  for (const l of lines) {
    if (specks(l.words)) continue;
    if (para !== null && l.para !== para) out.push("");
    para = l.para;
    out.push(l.words.map((w) => w.text).join(" ").replace(/\s+/g, " ").trim());
  }
  return out.join("\n");
}

/** Latin letters, which a word of a right-to-left line read again may not have. */
const LATIN_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

/**
 * Read a page (`canvas`) with `read(picture, {psm, avoid})` (ocr.js readText for the right languages) the sturdier
 * way: {data, canvas, turn, skew}. `canvas` in the answer is the page as it was read (turned the right way up and
 * straight), which the line boxes in `data` belong to: show that one. `rtl`: the page's language is written right
 * to left, so Latin "words" Tesseract wasn't sure of in its lines are read again, without Latin letters.
 */
export async function readPage(canvas, read, { rtl = false } = {}) {
  const g = greyOf(canvas);
  const { across, skew } = layoutOf(inkOf(g), g.w, g.h);
  const attempt = async (turn) => {
    const pic = turn || skew ? turned(canvas, turn - skew) : canvas;
    const data = await read(cleanInk(pic), { psm: "3" });
    return { data, canvas: pic, turn, skew, worth: readingWorth(data) };
  };
  // the page as it is first (only straightened; Tesseract turns a page on its side itself); a sure reading of it is
  // kept. Unsure: maybe it was scanned upside down or sideways; the reading that makes the most sense wins
  let best = await attempt(0);
  if (meanConf(best.data) < SURE) {
    for (const turn of across === -1 ? [90, 270, 180] : [180, 90, 270]) {
      const got = await attempt(turn);
      if (got.worth > best.worth * 1.2) best = got;
      if (meanConf(best.data) >= SURE) break;
    }
  }
  // still unsure: the page in grey as it is (clean ink can lose a faint page's letters)
  if (meanConf(best.data) < SURE) {
    const data = await read(best.canvas, { psm: "3" });
    if (readingWorth(data) > best.worth) best = { ...best, data, worth: readingWorth(data) };
  }
  dropSpecks(best.data);
  if (rtl) await rereadLatin(best, read);
  return best;
}

/** A reading this sure (Tesseract's mean for its words) is kept without trying the page other ways. */
const SURE = 62;

const meanConf = (data) => {
  const ws = wordLines(data).flatMap((l) => l.words);
  return ws.length ? ws.reduce((s, w) => s + w.conf, 0) / ws.length : 0;
};

const linesIn = (data) => ((data && data.blocks) || []).flatMap((b) => ((b && b.paragraphs) || []).flatMap((p) => (p && p.lines) || []));
const wordsOf = (line) => wordLines({ blocks: [{ paragraphs: [{ lines: [line] }] }] })[0]?.words || [];

/** Lines of specks, smudges and the page's edges taken out of Tesseract's answer. */
function dropSpecks(data) {
  for (const b of (data && data.blocks) || []) for (const p of (b && b.paragraphs) || []) p.lines = ((p && p.lines) || []).filter((l) => !specks(wordsOf(l)));
}

/** Latin "words" in right-to-left lines read again one by one, without Latin letters (those Tesseract wasn't sure of,
 *  and those with right-to-left words on both sides); a word is changed when that reading is a right-to-left word.
 *  Its confidence goes with it, so a page view still shows the scan for a line that stays unsure. */
async function rereadLatin(best, read) {
  for (const l of linesIn(best.data)) {
    const words = wordsOf(l);
    // (a Latin word Tesseract was unsure of, or one with right-to-left words on both sides of it: "Passage No. 3:"
    // before a line of Arabic is left alone)
    const rtlAt = (i) => i >= 0 && i < words.length && RTL_WORD.test(words[i].text);
    const odd = misreadLatin(words).filter((i) => words[i].conf < 85 || (rtlAt(i - 1) && rtlAt(i + 1)));
    if (!odd.length) continue;
    const raw = (l.words || []).filter((w) => w && String(w.text || "").trim());
    if (raw.length !== words.length) continue;
    for (const i of odd) {
      const w = words[i];
      const pad = Math.round((w.y1 - w.y0) * 0.3);
      const strip = stripOf(best.canvas, w.x0 - pad, w.y0 - pad, w.x1 - w.x0 + pad * 2, w.y1 - w.y0 + pad * 2);
      let again;
      try { again = await read(cleanInk(strip), { psm: "8", avoid: LATIN_LETTERS }); } catch { return; }
      const got = wordLines(again).flatMap((q) => q.words);
      if (!got.length || !got.every((x) => RTL_WORD.test(x.text))) continue;
      if (got.reduce((n, x) => n + (x.text.match(LETTER) || []).length, 0) < 2) continue;
      // (Latin letters in a line of Arabic are wrong anyway: an Arabic reading Tesseract is unsure of is still nearer;
      // but a word it was sure was English (a name, "IBM") stays unless the Arabic is fairly sure too)
      const conf = got.reduce((n, x) => n + x.conf, 0) / got.length;
      if (w.conf >= 85 && conf < 30) continue;
      raw[i].text = got.map((x) => x.text).join(" ");
      raw[i].confidence = conf;
    }
    l.words = raw;
    l.text = raw.map((w) => w.text).join(" ");
  }
}

function stripOf(canvas, x, y, w, h) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(canvas, x, y, w, h, 0, 0, w, h);
  return c;
}
