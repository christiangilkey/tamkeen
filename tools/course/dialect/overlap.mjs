// The Arabic dialect courses build on Standard Arabic (MSA), so none of a dialect's basics words may be a
// word the learner already meets in the MSA list: the MSA basics course (docs/course/ar) or the 1000 most
// common Arabic words (web/js/wordlists/ar.js). Words are compared the way the app's search compares them
// (mobile/src/js/shared-logic.js normalize, the twin of app/arabic.py normalize): no vowel marks or
// tatweel, one alef (أ إ آ ٱ -> ا), ة -> ه, ى -> ي, ؤ -> و, ئ -> ي, lower case. So شي is شئ, and إيه is أية.
// A word written as alternatives ("هلّق / هلّأ") has each one checked; a phrase is compared as a whole.
//
// Since the MSA list reached 3,000 words (2026-11-28), more dialect words share its letters. Two kinds are not counted:
// - a different word written with the same letters (sameWord): where both are vowelled and the vowels or the shadda
//   differ on a letter before the last (زَيّ "like" and زِيّ "costume"; زَيْن and زَيَّنَ; هَلَا and هَلَّا), or the letters
//   themselves differ in what the search folds together (كاين and كَائِن, ولّى and وَلِيّ: ئ, ى and ي);
// - the same word whose dialect use is a different one (DIALECT_USE: Levantine and Egyptian كمان "also", MSA "violin";
//   Egyptian فرح "wedding", MSA "joy"), each with its reason. Everything else that matches still fails.
//
//   node tools/course/dialect/overlap.mjs            every Arabic dialect course there is
//   node tools/course/dialect/overlap.mjs ar-lev     one of them (lev, egy, glf, mor, irq also work)
//
// Checks each course's word list (tools/course/ar-<d>/words.json) and, once built, its published course
// (docs/course/ar-<d>/course.json). Prints every word that overlaps and ends with exit code 1, or says
// all is well. tests/js/dialect-course.test.mjs runs the same check on the published courses.

import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { normalize } from "../../../mobile/src/js/shared-logic.js";
import MSA_COMMON from "../../../web/js/wordlists/ar.js";

const ROOT = new URL("../../../", import.meta.url);
export const DIALECT_COURSES = ["ar-lev", "ar-egy", "ar-glf", "ar-mor", "ar-irq"];

/** A word as the app's search compares it (⟦ ⟧ marks taken out too). */
export const searchKey = (word) => normalize(String(word ?? "").replace(/[⟦⟧]/g, ""));

/** The spellings a course word stands for: "هلّق / هلّأ" -> both; a phrase stays whole. */
export const spellings = (word) => [...new Set(String(word ?? "").split(/\s*[/،,]\s*/).map(searchKey).filter(Boolean))];

/** The part of `word` ("هلّق / هلّأ") written for search key `k`, as written (with its vowels). */
const formFor = (word, k) => String(word ?? "").split(/\s*[/،,]\s*/).find((part) => searchKey(part) === k) ?? String(word ?? "");

const readJson = (rel) => JSON.parse(readFileSync(new URL(rel, ROOT), "utf8"));

/** The MSA words, by search key: Map(key -> ["MSA basics word 12 (فِي)", "common word 1 (في)"]); `.forms` holds the
 *  same places' words as written (vowelled for the basics course), in the same order. */
export function msaWords({ basics = readJson("docs/course/ar/course.json").words, common = MSA_COMMON } = {}) {
  const out = new Map(), forms = new Map();
  Object.defineProperty(out, "forms", { value: forms });
  const add = (word, where) => {
    for (const [k, form] of spellings(word).map((sk) => [sk, formFor(word, sk)])) {
      out.set(k, [...(out.get(k) || []), where]);
      forms.set(k, [...(forms.get(k) || []), form]);
    }
  };
  for (const w of basics || []) add(w.word, `MSA basics word ${w.n} (${w.word})`);
  (common || []).forEach((w, i) => add(w, `common word ${i + 1} in web/js/wordlists/ar.js (${w})`));
  return out;
}

// A word cut into letters, each with its marks: [{c, m}] (alef forms as one; ئ, ى, ي, ة, ؤ kept apart).
const VOWEL = /[َُِْ]/; // fatha, damma, kasra, sukun
function lettersOf(word) {
  const out = [];
  for (const ch of String(word ?? "").normalize("NFC").replace(/[⟦⟧ـ\s]/g, "")) {
    if (/[ً-ْٰ]/.test(ch)) { if (out.length) out[out.length - 1].m += ch; }
    else out.push({ c: "أإآٱ".includes(ch) ? "ا" : ch, m: "" });
  }
  return out;
}
/**
 * Are a dialect word and an MSA word with the same search key the same word? Not when their letters differ beyond
 * what the search folds (ئ, ى and ي), nor when a letter before the last carries marks in both and its vowel or its
 * shadda differs. A missing mark matches any (كَمان is كَمَان); the last letter's vowel is a case ending (آه is آهٍ).
 */
export function sameWord(a, b) {
  const x = lettersOf(a), y = lettersOf(b);
  if (x.map((l) => l.c).join("") !== y.map((l) => l.c).join("")) return false;
  for (let i = 0; i < x.length; i++) {
    const p = x[i].m, q = y[i].m;
    if (!p || !q) continue;
    if (p.includes("ّ") !== q.includes("ّ")) return false;
    const vp = (p.match(VOWEL) || [""])[0], vq = (q.match(VOWEL) || [""])[0];
    if (i < x.length - 1 && vp && vq && vp !== vq) return false;
  }
  return true;
}

/**
 * The same word as an MSA one, kept because the dialect uses it for something else (by its search key; checked in
 * every dialect course). A word here must still be taught with its dialect meaning in its course.
 */
export const DIALECT_USE = {
  "حكي": "Levantine حكى is \"to talk, to speak\", the everyday verb; MSA حَكَى is \"to tell (a story)\"",
  "كمان": "Levantine and Egyptian كمان is \"also, too; more\"; MSA كَمَان is \"violin\"",
  "فات": "Levantine فات is \"to go in, to come in\"; MSA فَاتَ is \"to pass, to miss\"",
  "اه": "in Levantine, Egyptian and Moroccan آه is \"yes\"; MSA آهٍ is \"ah!, ouch!\"",
  "رهيب": "in Levantine and Gulf speech رهيب is only \"awesome, great\", the everyday praise; MSA رَهِيب is first \"terrible\"",
  "حاضر": "Egyptian حاضر is the everyday \"OK, will do\" said all day; MSA teaches حَاضِر as \"present\" first",
  "واد": "Egyptian واد is \"boy, lad\"; MSA وَادٍ is \"valley\"",
  "فرح": "Egyptian فرح is \"wedding\"; MSA فَرَح is \"joy\"",
  "عجله": "Egyptian عجلة is \"bicycle\"; MSA عَجَلَة is \"wheel; hurry\"",
  "دق": "Gulf دق is \"to call (on the phone)\"; MSA دَقَّ is \"to knock, to ring\"",
  "عيش": "Gulf عيش is \"rice\"; MSA عَيْش is \"living, life\"",
  "مشي": "Moroccan مشى is \"to go, to leave\"; MSA مَشَى is \"to walk\"",
  "فاق": "Moroccan فاق is \"to wake up\"; MSA فَاقَ is \"to exceed\"",
  "حبس": "Moroccan حبس is \"to stop\"; MSA حَبْس is \"imprisonment\"",
  "قاس": "Moroccan قاس is \"to touch\"; MSA قَاسٍ is \"harsh\"",
  "عزل": "Moroccan عزل is \"to choose, to pick out\"; MSA عَزْل is \"isolation\"",
  "خشي": "Moroccan خشى is \"to put in, to push in\"; MSA خَشِيَ is \"to fear\"",
};

/** The words of `words` ([{n, word}]) that are MSA words: [{n, word, msa: [where…]}]. Empty is good. */
export function overlaps(words, msa = msaWords()) {
  const out = [];
  for (const w of words || []) {
    const hits = [];
    for (const k of spellings(w.word)) {
      if (DIALECT_USE[k]) continue;
      const form = formFor(w.word, k);
      const where = msa.get(k) || [], forms = (msa.forms && msa.forms.get(k)) || [];
      where.forEach((place, j) => { if (!forms[j] || sameWord(form, forms[j])) hits.push(place); });
    }
    const msaHits = [...new Set(hits)];
    if (msaHits.length) out.push({ n: w.n, word: w.word, msa: msaHits });
  }
  return out;
}

/** "lev", "ar-lev" -> "ar-lev" (or "" for something else). */
export function courseId(name) {
  const id = String(name || "").startsWith("ar-") ? String(name) : `ar-${name}`;
  return DIALECT_COURSES.includes(id) ? id : "";
}

/** A dialect course's lists that exist: [{file, words}] (its word list, then its published course). */
export function listsOf(id) {
  return [`tools/course/${id}/words.json`, `docs/course/${id}/course.json`]
    .filter((file) => existsSync(new URL(file, ROOT)))
    .map((file) => ({ file, words: readJson(file).words || [] }));
}

function main(args) {
  const ids = args.length ? args.map(courseId) : DIALECT_COURSES;
  if (ids.includes("")) {
    console.error(`Which course? ${DIALECT_COURSES.join(", ")} (or lev, egy, glf, mor, irq)`);
    process.exitCode = 2;
    return;
  }
  const msa = msaWords();
  let bad = 0, checked = 0;
  for (const id of ids) {
    const lists = listsOf(id);
    if (!lists.length) { if (args.length) console.log(`${id}: no word list yet (tools/course/${id}/words.json)`); continue; }
    for (const { file, words } of lists) {
      checked++;
      const found = overlaps(words, msa);
      bad += found.length;
      if (!found.length) { console.log(`${file}: ${words.length} words, none of them an MSA word`); continue; }
      console.log(`${file}: ${found.length} of ${words.length} words are MSA words (take them out; the grammar lessons can teach them):`);
      for (const f of found) console.log(`  ${f.n}  ${f.word}  = ${f.msa.join("; ")}`);
    }
  }
  if (!checked && !args.length) console.log("No Arabic dialect course has a word list yet.");
  if (bad) process.exitCode = 1;
}

const invoked = process.argv[1] ? resolve(process.argv[1]).toLowerCase() : "";
if (invoked === fileURLToPath(import.meta.url).toLowerCase()) main(process.argv.slice(2));
