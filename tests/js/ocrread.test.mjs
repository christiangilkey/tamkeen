// Sturdier reading of scanned pages (prototype better_scans: web/js/ocrprep.js, web/js/ocrread.js). The samples are
// from the owner's DLI reading test (a scanned 1990 MSA Basic Course S-1 Reading Test, 20 pages, no text layer):
// tests/js/fixtures/ocr-p12.json holds a small grey crop of page 12 (passage 24, faint print with broken letters)
// and Tesseract's own answer for that page as the app read it before (ara+eng, psm 3), cut down to its words.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { fillGaps, greyFromRgba, inkOf, layoutOf, skewOf } from "../../web/js/ocrprep.js";
import { misreadLatin, readingWorth, specks, textOfLines, wordLines } from "../../web/js/ocrread.js";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { findQuestions, linesOfText } from "../../web/js/lessonparse.js";

const fixture = JSON.parse(readFileSync(new URL("./fixtures/ocr-p12.json", import.meta.url), "utf8"));
const crop = { w: fixture.crop.w, h: fixture.crop.h, g: new Uint8ClampedArray(gunzipSync(Buffer.from(fixture.crop.grey, "base64"))) };

/** A grey picture turned `deg` degrees clockwise about its middle (nearest pixel; white outside), on a canvas big
 *  enough to hold it. */
function turn({ g, w, h }, deg) {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  const W = Math.round(Math.abs(w * c) + Math.abs(h * s)), H = Math.round(Math.abs(w * s) + Math.abs(h * c));
  const out = new Uint8ClampedArray(W * H).fill(255);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = x - W / 2, dy = y - H / 2;
    const sx = Math.round(c * dx + s * dy + w / 2), sy = Math.round(-s * dx + c * dy + h / 2);
    if (sx >= 0 && sx < w && sy >= 0 && sy < h) out[y * W + x] = g[sy * w + sx];
  }
  return { g: out, w: W, h: H };
}

const inkShare = (ink) => ink.reduce((n, v) => n + v, 0) / ink.length;

test("the crop of his page is ink on paper: a few percent of it, in rows", () => {
  const ink = inkOf(crop);
  const share = inkShare(ink);
  assert.ok(share > 0.02 && share < 0.25, `ink ${share}`);
  assert.deepEqual(layoutOf(ink, crop.w, crop.h), { across: 1, skew: 0 });
});

/** Ink by one threshold for the whole picture (Otsu's), as Tesseract finds it by itself. */
function oneThreshold(g) {
  const hist = new Float64Array(256);
  for (const v of g) hist[v]++;
  let sum = 0;
  for (let i = 0; i < 256; i++) sum += i * hist[i];
  let wB = 0, sB = 0, best = 0, t = 0;
  for (let i = 0; i < 256; i++) {
    wB += hist[i];
    const wF = g.length - wB;
    if (!wB || !wF) continue;
    sB += i * hist[i];
    const v = wB * wF * (sB / wB - (sum - sB) / wF) ** 2;
    if (v > best) { best = v; t = i; }
  }
  return Uint8Array.from(g, (v) => (v <= t ? 1 : 0));
}

/** How much two finds of ink agree: the pixels both call ink, of those either does. */
function agree(a, b) {
  let both = 0, either = 0;
  for (let i = 0; i < a.length; i++) { both += a[i] && b[i]; either += a[i] || b[i]; }
  return both / either;
}

test("faint print under a shadow is still found as ink (one threshold for the page loses it)", () => {
  // the crop with its ink half as dark, on paper that darkens from white to mid grey across the page
  const shaded = { w: crop.w, h: crop.h, g: new Uint8ClampedArray(crop.g.length) };
  for (let y = 0; y < crop.h; y++) for (let x = 0; x < crop.w; x++) {
    const paper = 235 - (110 * x) / crop.w;
    shaded.g[y * crop.w + x] = paper - ((255 - crop.g[y * crop.w + x]) / 255) * (paper / 2);
  }
  const ink = inkOf(crop), seen = inkOf(shaded);
  assert.ok(agree(ink, seen) > 0.55, `found: ${agree(ink, seen)}`);
  assert.ok(agree(ink, oneThreshold(shaded.g)) < 0.3);
  // (and the shadow itself isn't taken for ink)
  assert.ok(inkShare(seen) < inkShare(ink) * 1.5);
});

test("small gaps in a stroke are filled; nothing grows outward", () => {
  const w = 9, h = 5, ink = new Uint8Array(w * h);
  for (let x = 1; x < 8; x++) if (x !== 4) ink[2 * w + x] = 1; // a stroke with one missing pixel
  const out = fillGaps(ink, w, h);
  assert.equal(out[2 * w + 4], 1);
  assert.equal(out.reduce((n, v) => n + v, 0), 7);
  assert.equal(out[1 * w + 4], 0);
  assert.equal(out[2 * w + 0], 0);
});

test("a page scanned crooked: how far its lines lean, either way, up to 12°", () => {
  for (const deg of [-11, -7, -2.5, 1.3, 4, 9.9]) {
    const t = turn(crop, deg);
    const got = skewOf(inkOf(t), t.w, t.h);
    assert.ok(Math.abs(got - deg) <= 0.35, `${deg}°: ${got}`);
  }
});

test("a page scanned sideways: its lines run up and down", () => {
  for (const deg of [90, 270, 93]) {
    const t = turn(crop, deg);
    assert.equal(layoutOf(inkOf(t), t.w, t.h).across, -1, `${deg}°`);
  }
  // (and blank paper says nothing)
  const blank = { w: 300, h: 200, g: new Uint8ClampedArray(300 * 200).fill(250) };
  assert.deepEqual(layoutOf(inkOf(blank), 300, 200), { across: 0, skew: 0 });
});

test("pixels from a canvas: see-through counts as white paper", () => {
  const g = greyFromRgba(new Uint8ClampedArray([0, 0, 0, 255, 255, 255, 255, 255, 0, 0, 0, 0]), 3, 1);
  assert.deepEqual([...g.g], [0, 255, 255]);
});

test("Tesseract's words a line, with their paragraphs, without direction marks", () => {
  const lines = wordLines(fixture.answer);
  assert.ok(lines.length > 20);
  assert.ok(lines.every((l) => l.words.every((w) => !/[\u200e\u200f]/.test(w.text))));
  assert.ok(new Set(lines.map((l) => l.para)).size > 5);
  // (".24", as Tesseract gives a question's number in a right-to-left run, is "24." again)
  assert.equal(wordLines({ blocks: [{ paragraphs: [{ lines: [{ words: [{ text: ".24", confidence: 95 }] }] }] }] })[0].words[0].text, "24.");
});

test("his page 12 as text: no words run together, no lines of specks", () => {
  const text = textOfLines(wordLines(fixture.answer));
  // Tesseract's own text runs the last two words of an Arabic line together; the words themselves don't
  assert.ok(fixture.answer.text.includes("صديقتهاسلمى"), "(the fixture still shows the old problem)");
  assert.ok(!text.includes("صديقتهاسلمى") && text.includes("صديقتها سلمى"));
  assert.ok(!text.includes("بحاجةإليها") && text.includes("بحاجة إليها"));
  // the specks Tesseract read as lines are gone; the questions and choices stay
  for (const junk of fixture.junk) assert.ok(!text.split("\n").includes(junk), junk);
  assert.ok(text.includes("Why did Souad go to the hospital?"));
  assert.ok(text.includes("Passage No. 24:"));
});

test("specks: fewer than two letters and no number; a blurred line of real words stays", () => {
  const w = (text, conf) => ({ text, conf });
  assert.ok(specks([w("~", 40), w("=", 60)]));
  assert.ok(specks([w("-", 90)]));
  assert.ok(specks([w("J", 70), w(")", 50)]));
  // page 2 of his test: Tesseract was unsure of "traffic light", but it is a real choice
  assert.ok(!specks([w("(A)", 89), w("A", 67), w("traffic", 31), w("light.", 31)]));
  assert.ok(!specks([w("24.", 96)]));
  assert.ok(!specks([w(".24", 95)]));
  assert.ok(!specks([w("水", 88)]));
  assert.ok(!specks([w("في", 55)]));
});

test("on his page, the Arabic words read as Latin letters are picked out", () => {
  const lines = wordLines(fixture.answer);
  const odd = lines.map((l) => misreadLatin(l.words).map((i) => l.words[i].text)).filter((x) => x.length);
  assert.deepEqual(odd, [["J)"], ["cial"], ["gal)", "dala"]]);
});

test("Latin words in a line of Arabic are picked out; a line of English is not", () => {
  const w = (text, conf = 80) => ({ text, conf });
  assert.deepEqual(misreadLatin([w("حقق"), w("رجال"), w("Zalsy", 40), w("في"), w("حادث")]), [2]);
  assert.deepEqual(misreadLatin([w("Mark"), w("the"), w("correct"), w("choice")]), []);
  assert.deepEqual(misreadLatin([w("Passage"), w("No."), w("بنت"), w("أختي")]), []);
  assert.deepEqual(misreadLatin([w("Passage"), w("No."), w("بنت"), w("أختي"), w("سميرة"), w("فتاة"), w("جميلة")]), [0, 1]);
});

test("a reading is worth its letters, weighted by how sure Tesseract was", () => {
  const sure = { blocks: [{ paragraphs: [{ lines: [{ words: [{ text: "سلمى", confidence: 90 }] }] }] }] };
  const unsure = { blocks: [{ paragraphs: [{ lines: [{ words: [{ text: "سلمى", confidence: 35 }, { text: "xyz", confidence: 30 }] }] }] }] };
  assert.ok(readingWorth(sure) > readingWorth(unsure));
  assert.equal(readingWorth(unsure), 0);
  assert.equal(readingWorth(null), 0);
});

test("it is a prototype the owner sees first", () => {
  assert.equal(PROTOTYPES.better_scans.released, false);
  for (const f of ["lessonocr.js", "scanread.js"]) {
    assert.match(readFileSync(new URL(`../../web/js/${f}`, import.meta.url), "utf8"), /feature\("better_scans"\)/, f);
  }
});

test("a question whose other choices' letters were misread keeps its one good choice (page 2 of his test)", () => {
  const { items } = findQuestions(linesOfText("What did the car hit?\n(A) A traffic light.\niB) Atree\n(C) A parked car.\n(0D) An oncoming car."));
  const all = JSON.stringify(items);
  assert.ok(all.includes("A traffic light."), all);
  assert.ok(all.includes("A parked car."));
});
