// Arabic words a scan misread, put right with a word list (prototype better_scans, ocrread.js). Broken or faint print
// mostly loses or blurs the dots: تقلت for نقلت, قزيتتا for قريتنا, التكاليق for التكاليف. A word Tesseract was unsure of
// that isn't a word anyone writes is compared, by its shape without dots (رسم), with the words that are; the nearest,
// commonest one takes its place when it is clearly the one meant. A word in the list stays as it is however unsure
// Tesseract was of it, unless a far commoner word differs from it by one dot and Tesseract was very unsure (ريما for
// ربما): a rare word that was right is worth more than a common one that was wrong.
//
// The words and how often each is written come from the app's own examples file for Arabic (docs/lexicon/
// ar-examples.json.gz: Tatoeba's sentences, CC BY 2.0 FR, and Wiktionary's, CC BY-SA 4.0; the Basics course's own),
// the file "Add words" already downloads; never the CAMeL tables (GPL). No page code: tests/js/ocrread.test.mjs.

const MARKS = /[\u064B-\u065F\u0670\u0640]/g; // vowel marks, shadda, sukun, dagger alef, tatweel
const ARABIC_RUN = /[\u0621-\u064A]+/g;
// Letters that don't join the letter after them: the letter before a gap has its own end shape.
const NO_JOIN = new Set("اأإآءدذرزوؤةى");
// Letters that differ only in their dots, as joined to the next letter / as standing at a word's or a joint's end.
const JOINED = { "ب": "ٮ", "ت": "ٮ", "ث": "ٮ", "ن": "ٮ", "ي": "ٮ", "ئ": "ٮ", "ى": "ٮ", "ف": "ڡ", "ق": "ڡ" };
// (a final ق and ف differ in their bowls too, but a smudged scan mixes them up all the same: التكاليق for التكاليف)
const ALONE = { "ب": "ٮ", "ت": "ٮ", "ث": "ٮ", "ن": "ں", "ي": "ى", "ئ": "ى", "ى": "ى", "ف": "ڡ", "ق": "ڡ" };
const EITHER = { "ج": "ح", "خ": "ح", "ذ": "د", "ز": "ر", "ش": "س", "ض": "ص", "ظ": "ط", "غ": "ع", "ة": "ه", "أ": "ا", "إ": "ا", "آ": "ا", "ؤ": "و" };

/** A word without its vowel marks (as the list keeps words). */
export const bareWord = (w) => String(w || "").normalize("NFC").replace(MARKS, "");

/** A word's shape without its dots and hamzas: the letters a smudged scan can still tell apart. */
export function rasmOf(word) {
  const w = [...bareWord(word)];
  return w.map((c, i) => {
    if (EITHER[c]) return EITHER[c];
    const joins = i + 1 < w.length && !NO_JOIN.has(c);
    return (joins ? JOINED : ALONE)[c] || c;
  }).join("");
}

// What changing one letter for another of the same shape costs: a dot or two (1), a hamza on و or ي (1.5: Tesseract
// seldom makes one up), ة and ه or ى and ي (0.3: books themselves mix them). An alef's hamza (ا أ إ آ) is never
// changed: writers differ over it (الإتفاقية, إلتحق), and that is their spelling, not a misreading.
const SOFT = new Set(["ةه", "هة", "ىي", "يى"]);
const HAMZA = new Set("ؤئ");
const ALEFS = new Set("اأإآ");
export function cost(a, b) {
  let n = 0;
  const x = [...a], y = [...b];
  for (let i = 0; i < x.length; i++) {
    if (x[i] === y[i]) continue;
    if (ALEFS.has(x[i]) || ALEFS.has(y[i])) return Infinity;
    n += SOFT.has(x[i] + y[i]) ? 0.3 : HAMZA.has(x[i]) || HAMZA.has(y[i]) ? 1.5 : 1;
  }
  return n;
}

// Little words in front that are written joined to a word (و ف ب ل ك ال, and their runs: وبال، فلل).
const FRONT = /^(?:[وف]?(?:[بلك]|لل)?(?:ال)?)/u;

/** How sure Tesseract must be of a word before it is left alone (its own 0-100). */
export const UNSURE = 75;
/** Below this, a word in the list may still have its ة or ى put right (فتاه → فتاة), when that is CHANGE_KNOWN times as
 *  common; a word in the list is otherwise kept (يطل "overlooks" is not بطل, however unsure Tesseract was). */
export const VERY_UNSURE = 55, CHANGE_KNOWN = 5;
/** How far a word may be from what was read (cost units), for a word this long (letters): one dot in a short word. */
const MAX_COST = (len) => (len <= 4 ? 1 : 2);
/** How often a word must be written to replace one of three letters or fewer (مسا is not مشا), one two dots away
 *  (الإتّخار, which is الادّخار, is not الإيجار), or any word. */
const SHORT_COMMON = 10, FAR_COMMON = 5, MIN_COUNT = 2;
/** A word's score: its cost, less how common it is (a common word one dot away beats a rare one with the dots as read:
 *  فرضة is فرصة); the best must beat the next by MARGIN, else nothing is changed. */
const score = (c, n) => c - 0.5 * Math.log10(n);
const MARGIN = 0.3;

/** `fixed`'s letters with `original`'s vowel marks kept where they were (مبلعٌ → مبلغٌ). */
function withMarks(original, fixed) {
  const letters = [...fixed];
  if ([...bareWord(original)].length !== letters.length) return fixed;
  let k = 0;
  return [...String(original).normalize("NFC")].map((c) => (MARKS_ONE.test(c) ? c : letters[k++])).join("");
}
const MARKS_ONE = new RegExp(`^${MARKS.source}$`);

export class ArabicWords {
  /** `counts`: Map of word (no vowel marks) → how often it is written. */
  constructor(counts) {
    this.counts = counts;
    this.byRasm = new Map();
    for (const [w, n] of counts) {
      const r = rasmOf(w);
      const list = this.byRasm.get(r);
      if (list) list.push([w, n]); else this.byRasm.set(r, [[w, n]]);
    }
  }

  /** From the examples file's data ({sentences: [[arabic, english, source], …], forms, words, ipa}). */
  static fromExamples(data) {
    const counts = new Map();
    for (const s of (data && data.sentences) || []) {
      for (const w of bareWord(s && s[0]).match(ARABIC_RUN) || []) counts.set(w, (counts.get(w) || 0) + 1);
    }
    for (const table of [data && data.forms, data && data.words, data && data.ipa]) {
      for (const w of Object.keys(table || {})) if (!counts.has(w) && /^[\u0621-\u064A]+$/.test(w)) counts.set(w, 1);
    }
    return new ArabicWords(counts);
  }

  known(word) { return this.counts.has(bareWord(word)); }

  /** The word meant by `word` (Arabic letters only), read with Tesseract's confidence `conf`, or null to keep it. */
  correct(word, conf) {
    const w = bareWord(word);
    if (!w || conf >= UNSURE || [...w].length < 3) return null;
    const mine = this.counts.get(w) || 0;
    if (mine && conf >= VERY_UNSURE) return null;
    const best = this.nearest(w);
    if (best && (!mine || (best[2] < 1 && best[1] >= mine * CHANGE_KNOWN))) return withMarks(word, best[0]);
    if (mine) return null;
    // (a little word in front that the list hasn't got together with this one: و + قزيتتا is و + قريتنا)
    const front = FRONT.exec(w)[0];
    if (!front || front === w) return null;
    const rest = this.nearest(w.slice(front.length));
    return rest && !this.counts.has(w.slice(front.length)) ? withMarks(word, front + rest[0]) : null;
  }

  /** The nearest commonest word with `w`'s shape: [word, count, cost], or null when none or two are as likely. */
  nearest(w) {
    const list = this.byRasm.get(rasmOf(w));
    if (!list) return null;
    const limit = MAX_COST([...w].length);
    const short = [...w].length <= 3;
    const near = list.filter(([x]) => x !== w).map(([x, n]) => [x, n, cost(w, x)])
      .filter(([, n, c]) => c <= limit && n >= (short ? SHORT_COMMON : c >= 2 ? FAR_COMMON : MIN_COUNT));
    if (!near.length) return null;
    near.sort((a, b) => score(a[2], a[1]) - score(b[2], b[1]));
    const [first, second] = near;
    if (second && score(second[2], second[1]) - score(first[2], first[1]) < MARGIN) return null;
    return first;
  }
}
