// Reading a scanned page or a photo of one on this device, made sturdier (prototype better_scans): before Tesseract
// reads it the page is turned the right way up and straight, and its ink made clean black on white (ocrprep.js:
// Sauvola's test with small gaps in the strokes filled, for faint, blurred and broken print); a reading that looks
// unsure is tried again another way and the better kept. The text is made from the words Tesseract found (its own
// text runs the last two words of a right-to-left line together), without lines that are only specks, and with
// Latin "words" that are an Arabic word misread (a scan read with Arabic and English together) read again as Arabic,
// and Arabic words that lost their dots put right with a word list (ocrwords.js). Ink the page's reading left out (a
// block turned on its own: a stamp, a sideways table, a note up the margin) is read again by itself, turned to suit.

import { drawGrey, fillGaps, greyOf, inkOf, layoutOf, looseInk, makeCanvas, turned } from "./ocrprep.js";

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
 * to left, so Latin "words" Tesseract wasn't sure of in its lines are read again, without Latin letters. `words`: an
 * ocrwords.js ArabicWords, to put right the Arabic words Tesseract was unsure of (fixWords).
 */
export async function readPage(canvas, read, { rtl = false, words = null } = {}) {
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
  best.loose = await readLoose(best, read);
  if (words) best.fixed = fixWords(best.data, words);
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

/** Words this sure count as read: the ink under them isn't looked at again. Not a word in a box much taller than wide:
 *  that is Tesseract reading a turned line across ("uonssnb" for "question" written up the page), however sure; nor
 *  one of a character or two ("1", "q"), which it finds in anything. */
const COVERED = 50;
const lettersIn = (w) => (String(w.text || "").match(LETTER) || []).length;
const charsIn = (w) => (String(w.text || "").match(/[\p{L}\p{N}]/gu) || []).length;
const turnedWord = (w) => lettersIn(w) >= 2 && w.bbox.y1 - w.bbox.y0 > (w.bbox.x1 - w.bbox.x0) * 1.3;
const readWell = (w) => (w.confidence || 0) >= COVERED && charsIn(w) > 2 && !turnedWord(w);
/** A place read by itself is kept when its words are this sure on average and worth more than what was read there. */
const LOOSE_SURE = 60;
/** The confidence a turned place's words are given (their own kept in `readConf`): under a page view's 40, so it
 *  keeps the print there rather than lay straight text across a turned block (pagelayout.js scanLines). */
const TURNED_CONF = 39;

const worthOfWords = (ws) => ws.reduce((n, w) => n + Math.max(0, (w.confidence || 0) - 40) * ((String(w.text || "").match(LETTER) || []).length), 0) / 60;

/** Places with ink the page's reading left out (ocrprep.js looseInk), each read by itself the way its lines run (a
 *  block turned on its own inside an upright page; print too faint for the whole page's reading). One read well
 *  takes the place of what was read there (Tesseract's guesses at turned letters), as a block of its own where it lies
 *  on the page; its lines' boxes are the whole place. How many places were added. */
async function readLoose(best, read) {
  const c = best.canvas;
  const scale = Math.min(1, 1000 / Math.max(c.width, c.height));
  const small = scale < 1 ? turned(c, 0, scale) : c;
  const g = greyOf(small);
  const all = linesIn(best.data).flatMap((l) => ((l && l.words) || []).filter((w) => w && w.bbox));
  const read_ = all.filter(readWell).map((w) => {
    const pad = (w.bbox.y1 - w.bbox.y0) * 0.3;
    return { w, x0: w.bbox.x0 - pad, y0: w.bbox.y0 - pad, x1: w.bbox.x1 + pad, y1: w.bbox.y1 + pad };
  });
  const covered = read_.map((b) => ({ x0: b.x0 * scale, y0: b.y0 * scale, x1: b.x1 * scale, y1: b.y1 * scale }));
  let added = 0;
  for (const p of looseInk(inkOf(g), g.w, g.h, covered)) {
    // (a margin round it, more along its length: the first or last letters of a line may have been left out of it)
    const side = Math.max(c.width, c.height);
    const tall = p.y1 - p.y0 > p.x1 - p.x0;
    const padX = Math.round(side * (tall ? 0.01 : 0.03)), padY = Math.round(side * (tall ? 0.03 : 0.01));
    const box = { x0: Math.max(0, Math.floor(p.x0 / scale) - padX), y0: Math.max(0, Math.floor(p.y0 / scale) - padY),
      x1: Math.min(c.width, Math.ceil(p.x1 / scale) + padX), y1: Math.min(c.height, Math.ceil(p.y1 / scale) + padY) };
    const crop = stripOf(c, box.x0, box.y0, box.x1 - box.x0, box.y1 - box.y0);
    // what was read inside the place (Tesseract's guesses at its letters, even sure ones: "300", "q") goes if the place
    // reads well; words read well round it that reach into it are left out of it, to be read once
    const inside = (w) => { const x = (w.bbox.x0 + w.bbox.x1) / 2, y = (w.bbox.y0 + w.bbox.y1) / 2; return x >= box.x0 && x <= box.x1 && y >= box.y0 && y <= box.y1; };
    const before = all.filter(inside);
    const cx = crop.getContext("2d");
    cx.fillStyle = "#fff";
    for (const b of read_) if (!inside(b.w) && b.x1 > box.x0 && b.x0 < box.x1 && b.y1 > box.y0 && b.y0 < box.y1) cx.fillRect(b.x0 - box.x0, b.y0 - box.y0, b.x1 - b.x0, b.y1 - b.y0);
    const cg = greyOf(crop);
    const { across, skew } = layoutOf(inkOf(cg), cg.w, cg.h);
    // (its lines run up or down the page: turned a quarter either way. Lines across the page are read again only where
    // nothing was read at all (print too faint): unsure words in a line stay in their line, not cut out of it)
    const turns = across === -1 ? [90, 270] : before.length ? (across === 1 ? [] : [90, 270]) : across === 1 ? [0] : [0, 90, 270];
    let got = null;
    for (const turn of turns) {
      let data;
      try { data = await read(cleanInk(turn || skew ? turned(crop, turn - skew) : crop), { psm: "6" }); } catch { continue; }
      dropSpecks(data);
      const worth = readingWorth(data);
      if (!got || worth > got.worth) got = { data, worth, turn };
      if (meanConf(data) >= SURE) break;
    }
    if (!got || meanConf(got.data) < LOOSE_SURE || got.worth < Math.max(2, worthOfWords(before) * 1.5)) continue;
    // what was read there before goes; the place's own lines come in where it lies (blocks are in reading order)
    const gone = new Set(before);
    for (const b of best.data.blocks || []) for (const para of (b && b.paragraphs) || []) {
      para.lines = ((para && para.lines) || []).filter((l) => {
        if (!(l.words || []).some((w) => gone.has(w))) return true;
        l.words = l.words.filter((w) => !gone.has(w));
        l.text = l.words.map((w) => w.text).join(" ");
        return l.words.length > 0;
      });
    }
    const bbox = { x0: box.x0, y0: box.y0, x1: box.x1, y1: box.y1 };
    const turnedBox = got.turn !== 0 || Math.abs(skew) > 3;
    const paragraphs = [];
    for (const b of got.data.blocks || []) for (const para of (b && b.paragraphs) || []) {
      const lines = ((para && para.lines) || []).filter((l) => (l.words || []).length).map((l) => ({
        ...l, bbox,
        words: l.words.map((w) => ({ ...w, bbox, ...(turnedBox ? { readConf: w.confidence, confidence: Math.min(w.confidence, TURNED_CONF) } : {}) })),
      }));
      if (lines.length) paragraphs.push({ ...para, bbox, lines });
    }
    if (!paragraphs.length) continue;
    const blocks = best.data.blocks || (best.data.blocks = []);
    const top = (b) => (b && b.bbox ? b.bbox.y0 : Infinity);
    const at = blocks.findIndex((b) => top(b) > box.y0);
    blocks.splice(at < 0 ? blocks.length : at, 0, { bbox, paragraphs, turned: got.turn });
    added++;
  }
  return added;
}

// An Arabic word inside what Tesseract gives as one (its punctuation and digits around it left as they are).
const ARABIC_RUN = /(?:(?=\p{Script=Arabic})[\p{L}\p{M}])+/gu;

/** The Arabic words Tesseract was unsure of in `data`, put right with `words` (ocrwords.js ArabicWords: a word that
 *  lost its dots, "تقلت" for "نقلت"). Changes `data` itself; how many words were changed. */
export function fixWords(data, words) {
  let n = 0;
  for (const l of linesIn(data)) {
    let changed = false;
    for (const w of (l && l.words) || []) {
      const text = String((w && w.text) || "");
      const runs = text.match(ARABIC_RUN) || [];
      if (runs.length !== 1) continue;
      const conf = Number.isFinite(w.readConf) ? w.readConf : Number.isFinite(w.confidence) ? w.confidence : 0;
      const fix = words.correct(runs[0], conf);
      if (!fix || fix === runs[0]) continue;
      w.text = text.replace(runs[0], fix);
      changed = true;
      n++;
    }
    if (changed) l.text = l.words.map((w) => w.text).join(" ");
  }
  return n;
}

function stripOf(canvas, x, y, w, h) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(canvas, x, y, w, h, 0, 0, w, h);
  return c;
}
