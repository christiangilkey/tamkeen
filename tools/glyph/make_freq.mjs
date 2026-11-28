// The Wellspring Glyph's coverage line ("You know the words in about 81% of everyday Spanish"): how much of everyday
// text each Frequency word of a language is, so the words a learner knows can be added up. Writes
// web/js/game/glyphfreq.js.
//
//   node tools/glyph/make_freq.mjs
//
// It reads, for each Basics course (docs/course/<lang>/course.json, the Glyph's word list), the ranked word counts the
// course was built from: tools/course/build/<lang>-ranked-wordfreq.json (wordfreq 3.1.1, CC BY-SA 4.0) or, where that
// is missing, tools/course/build/<lang>-ranked.json (the course chat's blend), then tools/course/<lang>/candidates.json.
// Those files are made by tools/course/rank.mjs and candidates.mjs and stay on the computer that built the courses
// (tools/course/.gitignore), so run this there after a course grows.
//
// Each entry's `freq` is the word's share of all running words, every form counted together (go, goes, went). A
// course word is found by its dictionary form (German without its article, the first of "der, die, das"); a word not
// found takes the share of the nearest found words on either side of it in the course's order (in between on a log
// scale), so it is never left at nothing. Russian counts come per million; Thai and Bisaya as raw counts, scaled so
// their top 6,000 words cover what the other languages' do (the median), since their corpora's sizes aren't recorded.
//
// The shares are kept as Zipf values (log10 of a word's count per billion words) to one decimal, one character per
// word (code 48 + Zipf x 10), so a language's 3,000 words take 3,000 characters.

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const { wordKey } = await import(pathToFileURL(join(ROOT, "web/js/coursedata.js")).href);
const read = (p) => (existsSync(join(ROOT, p)) ? JSON.parse(readFileSync(join(ROOT, p), "utf8")) : null);

/** A ranked file's entries as {key, freq} (the files come in a few shapes: arrays, or objects with lemma/key/word). */
function entries(data, lang) {
  if (!data) return [];
  const list = Array.isArray(data) ? data : data.words || data.candidates || [];
  return list.map((e) => (Array.isArray(e) ? { lemma: e[1], freq: e[2] } : { lemma: e.lemma ?? e.word ?? e.key, freq: e.freq ?? e.count }))
    .map((e) => ({ key: wordKey(String(e.lemma ?? ""), lang), freq: Number(e.freq) || 0 }))
    .filter((e) => e.key && e.freq > 0);
}
/** A course word as the ranked files write it: German nouns without their article, the first of a list. */
function lemmaOf(word, lang) {
  let s = String(word).split(",")[0].trim();
  if (lang === "de") s = s.replace(/^(der|die|das)\s+/i, "");
  return wordKey(s, lang);
}

const index = read("docs/course/index.json").courses;
const ids = Object.keys(index).filter((id) => !id.includes("-")); // (the dialects never count toward the Glyph)
const raw = {}; // id -> {words, sources: [[map, unit]], top6000}
for (const id of ids) {
  const course = read(`docs/course/${id}/course.json`);
  if (!course) continue;
  const files = [read(`tools/course/build/${id}-ranked-wordfreq.json`), read(`tools/course/build/${id}-ranked.json`), read(`tools/course/${id}/candidates.json`)];
  const lists = files.map((f) => entries(f, id)).filter((l) => l.length);
  raw[id] = { words: course.words, lists };
}
// The share of all running words the top 6,000 cover where the counts are shares already (to scale raw counts by).
const covers = Object.values(raw).map((r) => r.lists[0]).filter((l) => l && Math.max(...l.map((e) => e.freq)) < 1)
  .map((l) => l.slice(0, 6000).reduce((s, e) => s + e.freq, 0)).sort((a, b) => a - b);
const COVER_6000 = covers[Math.floor(covers.length / 2)];

const out = {};
const report = [];
for (const [id, r] of Object.entries(raw)) {
  // each list as a map key -> share
  const maps = r.lists.map((l) => {
    const top = Math.max(...l.map((e) => e.freq));
    const scale = top < 1 ? 1 : id === "ru" ? 1e-6 : COVER_6000 / l.slice(0, 6000).reduce((s, e) => s + e.freq, 0);
    const m = new Map();
    for (const e of l) if (!m.has(e.key)) m.set(e.key, e.freq * scale);
    return m;
  });
  const share = r.words.map((w) => { const k = lemmaOf(w.word, id); for (const m of maps) if (m.has(k)) return m.get(k); return 0; });
  const found = share.filter(Boolean).length;
  // the words not found: between their nearest found neighbours, on a log scale
  for (let i = 0; i < share.length; i++) {
    if (share[i]) continue;
    let a = i - 1, b = i + 1;
    while (a >= 0 && !share[a]) a--;
    while (b < share.length && !share[b]) b++;
    const lo = a >= 0 ? Math.log(share[a]) : null, hi = b < share.length ? Math.log(share[b]) : null;
    share[i] = Math.exp(lo === null ? hi : hi === null ? lo : lo + ((hi - lo) * (i - a)) / (b - a));
  }
  const zipf = share.map((s) => Math.max(0, Math.min(77, Math.round((Math.log10(s * 1e9)) * 10))));
  out[id] = zipf.map((z) => String.fromCharCode(48 + z)).join("");
  const all = share.reduce((s, v) => s + v, 0);
  report.push(`${id}: ${r.words.length} words, ${found} found (${Math.round((found / r.words.length) * 100)}%), all of them cover ${(all * 100).toFixed(1)}%`);
}

const lines = [
  "// Made by tools/glyph/make_freq.mjs: don't edit by hand. For each language's Frequency words (docs/course/<lang>/course.json),",
  "// in the course's order, how much of everyday text each word is, as a Zipf value (log10 of its count per billion words)",
  "// to one decimal: one character per word, code 48 + Zipf x 10. From wordfreq 3.1.1 (CC BY-SA 4.0) and the courses'",
  "// own word counts; see the tool for how words are matched and the few languages scaled.",
  "export const FREQ = {",
  ...Object.entries(out).sort().map(([id, s]) => `  ${JSON.stringify(id)}: ${JSON.stringify(s)},`),
  "};",
  "",
];
writeFileSync(join(ROOT, "web/js/game/glyphfreq.js"), lines.join("\n"));
console.log(report.join("\n"));
console.log(`top 6,000 cover (median, for Thai and Bisaya): ${(COVER_6000 * 100).toFixed(1)}%`);
