// A scanned page of a lesson (a PDF page with no text in it) read on the device with Tesseract, the reader "Add
// words" → Scan already uses (ocr.js; Apache-2.0, downloaded once on demand like the dictionaries). The lesson's
// language is read together with English, since DLI handouts give their instructions in English. Every line is
// kept (Scan keeps only the language being learned; a lesson needs its questions and instructions too).

import { feature } from "./prototype.js";
import { OCR_LANGS } from "./scanwords.js";

/** The pair Tesseract reads a lesson in `lang` with: "ar+en", or "en". */
export const lessonOcrPair = (lang) => (OCR_LANGS[lang] && lang !== "en" ? `${lang}+en` : OCR_LANGS[lang] ? lang : "en");

/** Tesseract's text with its lines tidied: no empty runs, no lines of one stray mark. */
export function tidyOcr(text) {
  const out = [];
  for (const raw of String(text || "").replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.replace(/[ \t ]+/g, " ").trim();
    if (!line) { if (out.length && out[out.length - 1] !== "") out.push(""); continue; }
    if (/^[\p{P}\p{S}\s]{1,2}$/u.test(line)) continue;
    out.push(line);
  }
  while (out.length && out[out.length - 1] === "") out.pop();
  return out.join("\n");
}

/** Read a drawn page (a canvas). The reader's files are fetched the first time. */
export async function ocrPage(canvas, lang) {
  return (await ocrPageLines(canvas, lang)).text;
}

/** The same, with where each line sits on the picture (scanwords.js ocrLines: words, boxes, how sure the reader is),
 *  for showing the page itself (prototype file_pages, pagefiles.js): {text, lines, canvas}. `canvas` is the page as it
 *  was read, which the lines' boxes belong to: with prototype better_scans it may have been turned straight or the
 *  right way up (ocrread.js), so show that one. */
export async function ocrPageLines(canvas, lang) {
  const { downloadOcr, ocrStatus, readText } = await import("./ocr.js");
  const { ocrLines } = await import("./scanwords.js");
  const pair = lessonOcrPair(lang);
  const st = await ocrStatus(pair).catch(() => null);
  if (!st || !st.installed) await downloadOcr(pair);
  if (feature("better_scans")) {
    const { readPage, textOfLines, wordLines } = await import("./ocrread.js");
    const got = await readPage(canvas, (pic, opts) => readText(pic, pair, opts), { rtl: RTL_LANGS.has(lang), words: await scanWordList(lang) });
    return { text: tidyOcr(textOfLines(wordLines(got.data))), lines: ocrLines(got.data), canvas: got.canvas };
  }
  const data = await readText(canvas, pair, { psm: "3" });
  return { text: tidyOcr(data && data.text), lines: ocrLines(data), canvas };
}

const wordLists = new Map(); // lang -> Promise of an ArabicWords, or null
/** The word list a scanned page's misread words are put right with (prototype better_scans; ocrwords.js): for Arabic,
 *  made from the examples file "Add words" uses (examples.js; downloaded the first time, as there). null for other
 *  languages, or when the file can't be had (no connection): the page is read as before. */
export function scanWordList(lang) {
  if (lang !== "ar") return Promise.resolve(null);
  if (!wordLists.has(lang)) {
    wordLists.set(lang, (async () => {
      const [{ examplesOf }, { ArabicWords }] = await Promise.all([import("./examples.js"), import("./ocrwords.js")]);
      const pack = await examplesOf(lang);
      return pack && pack.sentences && pack.sentences.length ? ArabicWords.fromExamples(pack) : null;
    })().catch(() => null).then((w) => { if (!w) wordLists.delete(lang); return w; }));
  }
  return wordLists.get(lang);
}

/** Languages written right to left whose words Tesseract can mistake for English (ocrread.js). */
const RTL_LANGS = new Set(["ar", "fa", "he", "ur", "ps"]);
