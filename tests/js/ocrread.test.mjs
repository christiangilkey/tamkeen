// Sturdier reading of scanned pages (prototype better_scans: web/js/ocrprep.js, web/js/ocrread.js). The samples are
// from the owner's DLI reading test (a scanned 1990 MSA Basic Course S-1 Reading Test, 20 pages, no text layer):
// tests/js/fixtures/ocr-p12.json holds a small grey crop of page 12 (passage 24, faint print with broken letters)
// and Tesseract's own answer for that page as the app read it before (ara+eng, psm 3), cut down to its words.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { fillGaps, greyFromRgba, inkOf, layoutOf, looseInk, skewOf } from "../../web/js/ocrprep.js";
import { fixWords, misreadLatin, readingWorth, specks, textOfLines, wordLines } from "../../web/js/ocrread.js";
import { ArabicWords, rasmOf } from "../../web/js/ocrwords.js";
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

test("it is out for everyone (released by the owner, 2026-12-14), still behind its feature check", () => {
  assert.equal(PROTOTYPES.better_scans.released, true);
  for (const f of ["lessonocr.js", "scanread.js", "lessonfiles.js"]) {
    assert.match(readFileSync(new URL(`../../web/js/${f}`, import.meta.url), "utf8"), /feature\("better_scans"\)/, f);
  }
});

test("a question whose other choices' letters were misread keeps its one good choice (page 2 of his test)", () => {
  const { items } = findQuestions(linesOfText("What did the car hit?\n(A) A traffic light.\niB) Atree\n(C) A parked car.\n(0D) An oncoming car."));
  const all = JSON.stringify(items);
  assert.ok(all.includes("A traffic light."), all);
  assert.ok(all.includes("A parked car."));
});

// ---------- the question finder on a scanned page (lines marked `scan`: lessonfiles.js, with better_scans) ----------

const scanned = (text) => linesOfText(text).map((l) => ({ ...l, scan: true }));
const questionsOf = (lines) => findQuestions(lines).items.filter((it) => it.type === "q").map((it) => it.q);
const summary = (qs) => qs.map((q) => `${q.number || "-"} ${q.options.map((o) => o.label).join("")}`);

test("his page 2: misread choice letters (iB), (0D)) are the choices due next", () => {
  const qs = questionsOf(scanned("What did the car hit?\n(A) A traffic light.\niB) Atree\n(C) A parked car.\n(0D) An oncoming car."));
  assert.deepEqual(summary(qs), ["- ABCD"]);
  assert.deepEqual(qs[0].options.map((o) => o.text), ["A traffic light.", "Atree", "A parked car.", "An oncoming car."]);
});

test("his page 4: a question's number on a line of its own, and \"0\" and \"00)\" for (C) and (D)", () => {
  const text = [
    "Passage No. 7:", "قام وفد من طلاب المدرسة برحلة إلى مصر", "", "7.", "What did the amount mentioned represent?",
    "(A) Cost of the package per student,", "(B) Cost of hotel and meals per student.", "0 The hotel for the whole group.",
    "00) Airfare for the whole group.", "", "Passage No. 8:", "في نهاية الصيف القادم سيلتحق ابني بالجامعة", "", "8.",
    "‘What was the daughter going to do at the end of the summer?", "(A) Enroll at the American University.",
    "(B) Begin her studies in literature.", "(C) Begin her studies in science.", "(D) © Continue her college education.",
  ].join("\n");
  const qs = questionsOf(scanned(text));
  assert.deepEqual(summary(qs), ["7 ABCD", "8 ABCD"]);
  assert.equal(qs[1].prompt, "What was the daughter going to do at the end of the summer?");
  assert.equal(qs[1].options[3].text, "Continue her college education.");
  assert.equal(qs[0].options[3].text, "Airfare for the whole group.");
});

test("his pages 5, 9 and 14: \"(4)\" for (A), \"3)\" and \"®)\" for (B), \"»)\" for (D), a label turned round", () => {
  const qs = questionsOf(scanned([
    "10.", "‘What time was it?", "(4) 5PM.", "(B) 9AM", "© Before 9 A.M.", "(D) Just past 5 P.M.",
    "When were Marwan’s days off?", "(A) Thursdays and Fridays.", "3) Saturdays and Sundays.", "(C) Fridays and holidays.", "D) Sundays and holidays.",
    "17.", "What did the doctor prescribe for Khaled?", "(A) Three days of rest.", "®) Medication and rest.", "(© Pills and a change of diet.", "») Two days of rest and a fluid diet.",
    "29.", "What was the primary focus of the talks?", "Military cooperation between the two countries. )4(", "(B) Relationships between the two countries.",
    "(C) The current peace process.", "(@) The planned visit of the Egyptian president.",
  ].join("\n")));
  assert.deepEqual(summary(qs), ["10 ABCD", "11 ABCD", "17 ABCD", "29 ABCD"]);
  assert.equal(qs[3].options[0].text, "Military cooperation between the two countries.");
});

test("his page 11: choices whose letters the scan lost entirely", () => {
  const qs = questionsOf(scanned([
    "23.", "Which one of the following statements applies to the argument?", "The father advised his son to seek help.",
    "The son did not think smoking was harmful.", "The father prohibited smoking at home.", "The son said he can afford the cost of smoking.",
    "", "Passage No. 24:", "ذهبت سعاد إلى المستشفى",
  ].join("\n")));
  assert.deepEqual(summary(qs), ["23 ABCD"]);
});

test("his question 27: the choices printed before the question, its number after it", () => {
  const qs = questionsOf(scanned([
    "Passage No. 27:", "في السنوات الماضية أخذت الأسعار في لبنان ترتفع", "",
    "Shortage of housing.", "Shortage of food.", "Devaluation of currency.", "Rising unemployment.", "",
    "What happened in Lebanon?", "", "00)", "", "27.", "", "Passage No. 28: شعر سالم بألم في عينه",
  ].join("\n")));
  assert.deepEqual(summary(qs), ["27 ABCD"]);
  assert.equal(qs[0].options[2].text, "Devaluation of currency.");
  // (a passage's short sentences before a question whose own choices follow it stay in the passage)
  const kept = questionsOf(scanned("He came.\nHe saw.\nHe left.\nWhat did he do?\n12.\n(A) Ran.\n(B) Sat."));
  assert.ok(!kept.some((q) => q.options.some((o) => o.text === "He came.")));
});

test("his question 9: a digit or mark inside a scanned English word is put right when one reading is a known word", () => {
  const qs = questionsOf(scanned([
    "9. When were Marwan’s days off?", "(A) Thursdays and Fridays.", "(B) Saturdays and Sund2¥s.", "(C) Fridays and holidays.",
    "(D) Sundays and holidays.", "10. Which jet?", "(A) The B52s flew.", "(B) He sang a s0ng.",
  ].join("\n")));
  assert.equal(qs[0].options[1].text, "Saturdays and Sundays.");
  // (a name with digits stays; so does a word whose fix isn't a word the scan or English's commonest words know)
  assert.equal(qs[1].options[0].text, "The B52s flew.");
  assert.equal(qs[1].options[1].text, "He sang a song.");
  // (only a scan is put right: a typed file's "Sund2¥s" is as written)
  const typed = questionsOf(linesOfText("9. When?\na) Sund2¥s.\nb) Sundays."));
  assert.equal(typed[0].options[0].text, "Sund2¥s.");
});

test("only a scan is read this way: a file's own \"8.\" stays a question, and so does one before a fresh run of choices", () => {
  const text = "7. What is it?\n(A) One.\n(B) Two.\n(C) Three.\n8. Complete the sentence:\n(A) Yes.\n(B) No.";
  assert.deepEqual(summary(questionsOf(scanned(text))), ["7 ABC", "8 AB"]);
  const plain = "7. What is it?\na) One.\nb) Two.\nc) Three.\n8. Airfare for the group.";
  assert.deepEqual(summary(questionsOf(linesOfText(plain))), ["7 abc", "8 "]);
  // (a lone "A" is a word: "A traffic light stopped it." isn't a choice labelled A, so no question is made)
  assert.deepEqual(summary(questionsOf(scanned("What did the car hit?\nA traffic light stopped it."))), []);
});

test("a scanned question that lost its number is the one after the question before it", () => {
  const qs = questionsOf(scanned("8. Where?\n(A) Here.\n(B) There.\n\n‘When?\n(A) Now.\n(B) Later."));
  assert.deepEqual(summary(qs), ["8 AB", "9 AB"]);
  assert.equal(qs[1].prompt, "When?");
});

// ---------- Arabic words that lost their dots (ocrwords.js) ----------

// (a small word list with made-up counts; the app's own is made from ar-examples.json.gz)
const list = new ArabicWords(new Map([["نقلت", 7], ["تقلي", 1], ["قريتنا", 6], ["التكاليف", 4], ["يطل", 3], ["بطل", 30],
  ["الاتفاقية", 9], ["مبلغ", 12], ["خمسون", 7], ["نبيل", 40], ["فرصة", 34], ["فرضه", 1], ["حين", 50], ["مشا", 2], ["يبدأ", 9], ["فتاة", 20], ["فتاه", 2]]));

test("a word's shape without its dots: the letters a smudged scan can still tell apart", () => {
  assert.equal(rasmOf("تقلت"), rasmOf("نقلت"));
  assert.equal(rasmOf("فرضة"), rasmOf("فرصة"));
  assert.notEqual(rasmOf("تقلت"), rasmOf("تقلي")); // (ي and ت at a word's end are different shapes)
  assert.notEqual(rasmOf("نقلت"), rasmOf("نقلن"));
  assert.equal(rasmOf("مَبْلَغٌ"), rasmOf("مبلع"));
});

test("an unsure word that is no word is put right: the nearest, commonest one", () => {
  assert.equal(list.correct("تقلت", 50), "نقلت");
  assert.equal(list.correct("قزيتتا", 70), "قريتنا");
  assert.equal(list.correct("التكاليق", 38), "التكاليف");
  assert.equal(list.correct("حمسون", 47), "خمسون");
  assert.equal(list.correct("نييل", 54), "نبيل");
  assert.equal(list.correct("فرضة", 74), "فرصة"); // (فرضه is nearer as read, but فرصة is far commoner)
  assert.equal(list.correct("مبلعٌ", 24), "مبلغٌ"); // (its vowel mark kept)
  assert.equal(list.correct("لييدأ", 50), "ليبدأ"); // (ل in front + يبدأ)
});

test("what is kept: a sure word, a word in the list, an alef's hamza, a short word not far commoner", () => {
  assert.equal(list.correct("تقلت", 80), null); // (Tesseract was sure)
  assert.equal(list.correct("يطل", 8), null); // (يطل "overlooks" is a word, though بطل is commoner)
  assert.equal(list.correct("فتاه", 20), "فتاة"); // (but its ة, when very unsure and the ة spelling far commoner)
  assert.equal(list.correct("الإتفاقية", 40), null); // (the writer's spelling, not a misreading)
  assert.equal(list.correct("مسا", 30), null); // (مشا isn't common enough for a word of three letters)
  assert.equal(list.correct("خين", 54), "حين");
  assert.equal(list.correct("زرق", 20), null); // (nothing near)
});

test("a page's words are put right in Tesseract's answer itself, with what is round them", () => {
  const data = { blocks: [{ paragraphs: [{ lines: [{ text: "x", words: [
    { text: "قزيتتا،", confidence: 60 }, { text: "تقلت", confidence: 50 }, { text: "تقلت", confidence: 90 }, { text: "AB", confidence: 10 },
    { text: "تقلت", confidence: 90, readConf: 50 },
  ] }] }] }] };
  assert.equal(fixWords(data, list), 3);
  assert.deepEqual(data.blocks[0].paragraphs[0].lines[0].words.map((w) => w.text), ["قريتنا،", "نقلت", "تقلت", "AB", "نقلت"]);
  assert.equal(data.blocks[0].paragraphs[0].lines[0].text, "قريتنا، نقلت تقلت AB نقلت");
});

test("the word list is the app's own examples file (Tatoeba, Wiktionary), never the CAMeL tables", () => {
  const src = readFileSync(new URL("../../web/js/lessonocr.js", import.meta.url), "utf8");
  assert.match(src, /examplesOf\(lang\)/);
  assert.doesNotMatch(src + readFileSync(new URL("../../web/js/ocrwords.js", import.meta.url), "utf8"), /ar-msa|ar-egy|lexicon\/arabic\.js/);
});

// ---------- ink the page's reading left out (a block turned on its own) ----------

test("ink no word covers: a block up the margin is found, a ruled line and specks are not", () => {
  const w = 600, h = 800;
  const ink = new Uint8Array(w * h);
  const dot = (x, y) => { ink[y * w + x] = 1; };
  // lines of "print" across the page, all read (covered); a ruled line; a few specks
  const covered = [];
  for (let row = 0; row < 20; row++) {
    const y = 40 + row * 30;
    for (let x = 40; x < 460; x += 3) for (let k = 0; k < 8; k++) if ((x * 7 + k * 13) % 5 < 2) dot(x, y + k);
    covered.push({ x0: 36, y0: y - 4, x1: 464, y1: y + 12 });
  }
  for (let x = 20; x < 580; x++) dot(x, 700);
  for (const [x, y] of [[300, 760], [520, 30], [100, 740]]) dot(x, y);
  // a block of three lines running up the right margin, unread
  for (let col = 0; col < 3; col++) for (let y = 150; y < 550; y += 3) for (let k = 0; k < 8; k++) if ((y * 7 + k * 13) % 5 < 2) dot(500 + col * 22 + k, y);
  const places = looseInk(ink, w, h, covered);
  assert.equal(places.length, 1, JSON.stringify(places));
  const [p] = places;
  assert.ok(p.x0 >= 490 && p.x0 <= 505 && p.x1 >= 540 && p.x1 <= 560 && p.y0 >= 140 && p.y0 <= 155 && p.y1 >= 545 && p.y1 <= 560, JSON.stringify(p));
  // all of it read: nothing left
  assert.deepEqual(looseInk(ink, w, h, [...covered, { x0: 480, y0: 130, x1: 580, y1: 570 }]), []);
});
