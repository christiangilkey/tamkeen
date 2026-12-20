// "Paste YouTube's transcript" (prototype yt_paste, the owner, 2026-12-09): when YouTube won't share a video's
// captions with the web app ("Sign in to confirm you're not a bot", ytblocked.js), a learner on a computer can open the
// video on YouTube, click "...more" and then "Show transcript", copy the whole page (Ctrl+A, Ctrl+C: the owner,
// 2026-12-10, wanted fewer clicks than selecting the transcript by hand) and paste it here. This picks the transcript
// out of what was pasted and turns it into the app's caption lines. Pure (no page), so it is unit-tested (tests/js/ytpaste.test.mjs);
// components/geminicaptions.js draws the step and youtube.js keeps the lines like YouTube's own captions.
//
// Nothing here asks YouTube for anything: the learner reads the transcript on YouTube's own page, as anyone can, and
// pastes the text. Not offered on phones: YouTube's app can't copy its transcript, and its phone site only through
// "Desktop site" and long-presses.
//
// What a copy of YouTube's transcript panel looks like (checked on youtube.com, 2026-12-09 and 2026-12-10, a real
// Ctrl+A, Ctrl+C in Edge): for each line, its time ("1:01"), then a label only screen readers show ("1 minute, 1 second";
// copied too), then the words. As plain text the three run together on one line ("1:011 minute, 1 secondThe second
// is..."); the copy's HTML keeps them apart. Chapter titles ("Chapter 1: The creativity crisis") sit between lines with
// no time, and around the panel comes the rest of the page: the title, the description, other videos with their
// lengths ("17:55" and a title), adverts. The spoken label is what tells the transcript apart: only its lines have
// one, so when any line has one, only those lines are kept. A whole page copied with the transcript closed has no such
// lines and its times don't follow one another: "closed". Text with no times at all (from somewhere else) is spread
// over the video's length.
//
// The label's wording follows the language YouTube's page is in, and not every language writes "1 minute, 1 second":
// Spanish joins with "y", French with "et", and Arabic has words without numbers ("دقيقة وثانية", "دقيقتان و5 ثوان").
// Until 2026-12-19 those weren't known as labels, so a page in Arabic, Spanish or French kept only the lines of the
// first minute or so (13 of 335 in one Arabic video). Now the copy's HTML is read by the transcript's own tags
// (panelRows), whatever the language; the wording only matters when the copy carries plain text alone.

import { spread } from "./ytcaptions.js";
import { detectLanguage } from "./languages.js";

/** The most text read from one paste (a three-hour talk's transcript is about 200 000 characters). */
export const MAX_CHARS = 400000;
/** The fewest words that make a lesson (a stray copied title or button is not a transcript). */
export const MIN_WORDS = 8;
/** Speaking speed used when no times were pasted and the video's length isn't known: characters a second. */
const CHARS_PER_SECOND = 14;
/** At most this many words in a line made from untimed text. */
const MAX_LINE_WORDS = 14;

const round = (x) => Math.round(x * 1000) / 1000;
// (the invisible direction marks some copies carry, sound tags like [Music] and ♪, and ">>" speaker marks go)
const tidy = (text) => String(text ?? "")
  .replace(/[​-‏‪-‮⁠﻿]/g, "")
  .replace(/\[[^\]]*\]|[♪♫]+|>>+/g, " ")
  .replace(/\s+/g, " ")
  .trim();

const TIME = /^(?:(\d{1,2}):)?(\d{1,2}):(\d{2})$/;
const TIME_FIRST = /^((?:\d{1,2}:)?\d{1,2}:\d{2})\s+(\S.*)$/;
// (the time with its spoken label straight after it, as plain text copies the panel: "0:2727 secondsGood morning.")
const TIME_GLUED = /^((?:\d{1,2}:)?\d{1,2}:\d{2})(\d.*)$/;
// (the same with an Arabic label, which may start without a number: "1:01دقيقة وثانيةصباح الخير")
const TIME_ARABIC = /^((?:\d{1,2}:)?\d{1,2}:\d{2})(\d*\s*(?:ساع|دقي|دقا|ثان|ثوا).*)$/;
/** The most HTML read from one paste (an hour's page copies as about 1.6 MB of it). */
export const MAX_HTML = 12000000;
// The panel's own words, and YouTube's chapter titles (in English; another language's chapter title stays as a line).
const PANEL_WORDS = new Set(["transcript", "search transcript", "in this video", "chapters", "sync to video time",
  "show transcript", "close transcript", "close", "more actions", "no results"]);
const CHAPTER = /^chapter \d+\b/i;
// (another language's chapter title between two lines of the transcript: a word, a number, a colon)
const CHAPTER_ANY = /^[\p{L}\p{M}]+\s*\d+\s*[:：]/u;

/** "1:02:03" → 3723; anything else → NaN. */
export function timeOf(text) {
  const m = TIME.exec(String(text || "").trim());
  if (!m) return NaN;
  const [h, min, s] = [Number(m[1] || 0), Number(m[2]), Number(m[3])];
  return s > 59 || (m[1] && min > 59) ? NaN : h * 3600 + min * 60 + s;
}

/** Is `line` the label screen readers get for the time `stamp` ("1:01" → "1 minute, 1 second", in any language)?
 * Only numbers and words, and its numbers are the time's own (without the leading zeros: "0:00" → "0 seconds"). */
function isTimeLabel(line, stamp) {
  const arabic = arabicLabel(stamp).exec(line);
  if (arabic && arabic[0] === line) return true;
  // (the numbers may be joined by a short word: "1 minuto y 1 segundo", "1 minute et 1 seconde")
  if (!/^(\d+\s*[\p{L}\p{M}.]+[\s,،、]*(\p{L}{1,3}\s+)?){1,3}$/u.test(line)) return false;
  const said = (line.match(/\d+/g) || []).map(Number);
  const parts = stamp.split(":").map(Number);
  const wanted = parts.filter((n) => n !== 0);
  return said.join(",") === (wanted.length ? wanted : [0]).join(",");
}

/** The Arabic label of the time `stamp`, at the start of a text: one and two of something are said without a number
 * ("1:01" → "دقيقة وثانية", "2:05" → "دقيقتان و5 ثوان"). */
function arabicLabel(stamp) {
  const parts = stamp.split(":").map(Number);
  while (parts.length < 3) parts.unshift(0);
  const units = [["ساعة", "ساعتان", "ساعات"], ["دقيقة", "دقيقتان", "دقائق"], ["ثانية", "ثانيتان", "ثوان"]];
  const said = parts.map((n, i) => {
    const [one, two, few] = units[i];
    return !n ? "" : n === 1 ? `(?:1\\s*)?${one}` : n === 2 ? `(?:${two}|2\\s*${few})` : `${n}\\s*(?:${few}|${one})`;
  }).filter(Boolean);
  return new RegExp(`^(?:${said.join("\\s+و\\s*") || "0\\s*ثانية"})`, "u");
}

/** The numbers a time's spoken label says, in order ("1:01" → [1, 1], "1:00" → [1], "0:00" → [0]), and which part
 * the last one is (0 hours, 1 minutes, 2 seconds). */
function spoken(stamp) {
  const parts = stamp.split(":").map(Number);
  while (parts.length < 3) parts.unshift(0);
  const said = [];
  let last = 2;
  parts.forEach((n, i) => { if (n) { said.push(n); last = i; } });
  return said.length ? { said, last } : { said: [0], last: 2 };
}

/** A time's label run together with the words after it ("27 secondsGood morning."), split into the label's
 * in-between units ("minute" of "1 minute, 1 second"), a key for its last unit ("2:27": seconds, 27) and the rest
 * (the last unit's word and then the words: "secondsGood morning."); null when it isn't that time's label. */
function gluedLabel(rest, stamp) {
  const { said, last } = spoken(stamp);
  const mids = [];
  let s = rest;
  for (let i = 0; i < said.length; i++) {
    const n = new RegExp(`^${said[i]}(?!\\d)\\s*`).exec(s);
    if (!n) return null;
    s = s.slice(n[0].length);
    if (i < said.length - 1) {
      const unit = /^([^\d,،、]{1,24}?)\s*(?:[,،、]|\s\p{L}{1,3})?\s*(?=\d)/u.exec(s);
      if (!unit) return null;
      mids.push(unit[1].trim());
      s = s.slice(unit[0].length);
    }
  }
  return { mids, key: `${last}:${said.at(-1)}`, tail: s };
}

/** The words of the last unit, learnt from the paste itself, in whatever language YouTube's page is in: lines whose
 * labels end alike ("...27 seconds") start their rest with the same word, so what two or more of them share is that
 * word. (A share that only one such group has, and that is another group's word with more after it, is that word plus
 * the same first letter of the words by chance: the shorter word is meant.) */
function unitWords(glued) {
  const groups = new Map();
  for (const g of glued) {
    if (!groups.has(g.key)) groups.set(g.key, []);
    groups.get(g.key).push(g.tail);
  }
  const shared = [];
  for (const [key, tails] of groups) {
    if (tails.length < 2) continue;
    let p = tails[0];
    for (const t of tails) {
      let k = 0;
      while (k < p.length && k < t.length && p[k] === t[k]) k++;
      p = p.slice(0, k);
    }
    p = wordPart(p);
    if (p.trim()) shared.push({ key, unit: p });
  }
  const count = new Map();
  for (const { unit } of shared) count.set(unit, (count.get(unit) || 0) + 1);
  const words = new Set(glued.flatMap((g) => g.mids));
  const byKey = new Map();
  for (const { key, unit } of shared) {
    const shorter = count.get(unit) >= 2 ? "" : [...count.keys()]
      .filter((v) => v !== unit && unit.startsWith(v) && count.get(v) >= 2).sort((a, b) => b.length - a.length)[0];
    words.add(shorter || unit);
    byKey.set(key, shorter || unit);
  }
  return { byKey, words: [...words].filter(Boolean).sort((a, b) => b.length - a.length) };
}

const isLatin = (c) => /[A-Za-z\u00C0-\u024F]/.test(c);
/** A shared start cut where a unit word can't go on: a small letter then a capital ("secondThe"), another script, a
 * mark other than a dot. */
function wordPart(p) {
  for (let k = 1; k < p.length; k++) {
    const c = p[k];
    if ((/\p{Ll}/u.test(p[k - 1]) && /\p{Lu}/u.test(c)) || (/\p{L}/u.test(c) && isLatin(c) !== isLatin(p[0]))
      || (/[\p{P}\p{S}]/u.test(c) && c !== ".")) return p.slice(0, k);
  }
  return p;
}

/** The words after a run-together label's last unit: the unit word its own group learnt ("second" for "1 second"),
 * else the longest learnt one it starts with, is dropped; with none, the word ends where the letters change (a
 * capital, a space, a mark, another script). */
function afterUnit(tail, own, words) {
  const known = own && tail.startsWith(own) ? own : words.find((w) => tail.startsWith(w));
  if (known) return tail.slice(known.length);
  let k = 0;
  while (k < tail.length) {
    const c = tail[k];
    if (/[\s\p{P}\p{S}\d]/u.test(c) || (k > 0 && (/\p{Lu}/u.test(c) || isLatin(c) !== isLatin(tail[0])))) break;
    k++;
  }
  return tail.slice(k);
}

/** What was pasted → {list: [{start, text}] with the times it had (start NaN when it had none), closed}. `closed`:
 * a YouTube page copied without its transcript (times that don't follow one another, none with a spoken label). */
function pieces(text) {
  const rows = String(text || "").slice(0, MAX_CHARS).replace(/\r\n?/g, "\n").split("\n").map((r) => r.trim()).filter(Boolean);
  const out = [];
  const glued = [];
  let open = null; // the line being filled: the last time seen, waiting for its words
  let stamp = "";
  let label = false; // the time's spoken label may come next
  for (const row of rows) {
    const clean = tidy(row);
    if (PANEL_WORDS.has(row.toLowerCase()) || CHAPTER.test(row)) { label = false; continue; }
    if (TIME.test(row)) {
      const at = timeOf(row);
      if (Number.isFinite(at)) {
        open = { start: at, text: "", more: [], labelled: false };
        out.push(open);
        stamp = row;
        label = true;
        continue;
      }
    }
    if (label && isTimeLabel(row, stamp)) { label = false; open.labelled = true; continue; }
    label = false;
    const inArabic = TIME_ARABIC.exec(row);
    const said = inArabic && Number.isFinite(timeOf(inArabic[1])) ? arabicLabel(inArabic[1]).exec(inArabic[2]) : null;
    if (said) { // "1:01دقيقة وثانيةصباح الخير" (the same, from YouTube in Arabic)
      open = { start: timeOf(inArabic[1]), text: tidy(inArabic[2].slice(said[0].length)), more: [], labelled: true };
      out.push(open);
      continue;
    }
    const together = TIME_GLUED.exec(row);
    const split = together && Number.isFinite(timeOf(together[1])) ? gluedLabel(together[2], together[1]) : null;
    if (split) { // "0:2727 secondsGood morning." (YouTube's panel copied as plain text)
      open = { start: timeOf(together[1]), text: "", more: [], labelled: true, split };
      out.push(open);
      glued.push(split);
      continue;
    }
    const first = TIME_FIRST.exec(row);
    if (first && Number.isFinite(timeOf(first[1]))) { // "0:27 Good morning." on one line (older copies, tabs)
      open = { start: timeOf(first[1]), text: tidy(first[2]), more: [], labelled: false };
      out.push(open);
      continue;
    }
    if (!clean) continue;
    if (open && !open.text) open.text = clean;
    else if (open) open.more.push(clean);
    else out.push({ start: NaN, text: clean, more: [], labelled: false });
  }
  if (glued.length) {
    const { byKey, words } = unitWords(glued);
    for (const p of out) if (p.split) p.text = tidy(afterUnit(p.split.tail, byKey.get(p.split.key), words));
  }
  const timed = out.filter((p) => Number.isFinite(p.start));
  if (out.some((p) => p.labelled)) {
    // Only the transcript's own lines. A row after one of them belongs to it (a line YouTube broke in two) when the
    // transcript goes on after it; after the last line comes the rest of the page.
    const list = [];
    out.forEach((p, i) => {
      if (!p.labelled) return;
      const next = out[i + 1];
      const more = next && next.labelled ? p.more.filter((r) => !CHAPTER_ANY.test(r)) : [];
      const all = [p.text, ...more].filter(Boolean).join(" ");
      if (all) list.push({ start: p.start, text: all });
    });
    return { list, closed: false, labelled: true };
  }
  if (timed.length) {
    // No spoken labels (an older copy, or another page): the longest run of times that follow one another is the
    // transcript; a page whose times jump about (other videos' lengths) has none.
    let best = [0, 0];
    let from = 0;
    for (let i = 1; i <= timed.length; i++) {
      if (i === timed.length || !(timed[i].start >= timed[i - 1].start)) {
        if (i - from > best[1] - best[0]) best = [from, i];
        from = i;
      }
    }
    const run = timed.slice(best[0], best[1]);
    if (run.length < Math.max(2, timed.length * 0.8)) return { list: [], closed: true };
    const keep = new Set(run);
    const list = [];
    for (const p of out) {
      if (keep.has(p)) list.push({ start: p.start, text: [p.text, ...p.more].filter(Boolean).join(" ") });
      else if (!Number.isFinite(p.start) && list.length) list[list.length - 1].text += ` ${[p.text, ...p.more].join(" ")}`;
    }
    return { list: list.filter((p) => p.text.trim()), closed: false };
  }
  return { list: out.map((p) => ({ start: NaN, text: [p.text, ...p.more].filter(Boolean).join(" ") })).filter((p) => p.text), closed: false };
}

/** The transcript's lines in a copied YouTube page's HTML, by the tags YouTube gives them: [{start, text}], in any
 * language of the page. [] when it has none (the transcript was closed, or YouTube renamed them: then the rows are
 * read by their spoken labels, pieces). Checked on youtube.com, 2026-12-19: <transcript-segment-view-model> holds the
 * time, the screen readers' label (class "...TimestampA11yLabel") and the words; older pages had
 * <ytd-transcript-segment-renderer>, without the label. */
function panelRows(html) {
  const out = [];
  const line = /<(transcript-segment-view-model|ytd-transcript-segment-renderer)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi;
  for (const [, , inner] of String(html || "").slice(0, MAX_HTML).matchAll(line)) {
    const rows = htmlRows(inner.replace(/<(\w+)\b[^>]*class="[^"]*A11yLabel[^"]*"[^>]*>[^<]*<\/\1\s*>/gi, " "))
      .split("\n").map((r) => r.trim()).filter(Boolean);
    const at = rows.findIndex((r) => Number.isFinite(timeOf(r)));
    if (at < 0) continue;
    const words = rows.slice(at + 1);
    if (words.length && isTimeLabel(words[0], rows[at])) words.shift();
    const text = tidy(words.join(" "));
    if (text) out.push({ start: timeOf(rows[at]), text });
  }
  return out;
}

/** What a copy carried as HTML → plain rows, each element's text on its own row (so a line's time, its spoken label
 * and its words come apart), text inside a line (links, bold) kept together. Pure: no page needed. */
export function htmlRows(html) {
  const named = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#39": "'" };
  return String(html || "").slice(0, MAX_HTML)
    .replace(/<(script|style|template|noscript|svg)\b[\s\S]*?<\/\1\s*>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/\s+/g, " ")
    .replace(/<br\b[^>]*>/gi, "\n")
    .replace(/<\/?(?:span|a|b|i|em|strong|u|s|font|bdi|bdo|small|sub|sup|mark|abbr|q|cite|code|wbr|img)\b[^>]*>/gi, "")
    .replace(/<[^>]*>/g, "\n")
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (all, e) => {
      if (e[0] === "#") {
        const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : Number(e.slice(1));
        return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : " ";
      }
      return named[e.toLowerCase()] ?? all;
    });
}

/** Untimed text in lines of a phrase or a sentence each, at most MAX_LINE_WORDS words. */
function phrases(texts) {
  const out = [];
  for (const text of texts) {
    // (sentences end at . ! ? and their Arabic, Chinese and Japanese forms; a line YouTube or the learner broke stays apart)
    for (const sentence of text.split(/(?<=[.!?؟。！？])\s+/u)) {
      const words = sentence.split(" ").filter(Boolean);
      const parts = Math.ceil(words.length / MAX_LINE_WORDS);
      for (let i = 0; i < parts; i++) {
        const size = Math.ceil(words.length / parts);
        const piece = words.slice(i * size, (i + 1) * size).join(" ");
        if (piece) out.push(piece);
      }
    }
  }
  return out;
}

/**
 * The pasted transcript `text` → {lines, timed, words, language, problem}.
 * `lines`: the app's caption lines [{start, end, text, words: [[start, end, word], ...]}], each ending where the next
 * begins; `timed`: the paste carried YouTube's times (else the lines are spread over `duration`, the video's length
 * in seconds when known); `words`: how many words; `language`: the language its letters say it is in (languages.js
 * detectLanguage, `study` as the hint); `problem`: "" when it makes a lesson, else "empty", "closed" (a YouTube page
 * without its transcript open), "short" or "language". `html`: the same copy as HTML, when the paste carried it (read
 * first: its rows keep each line's time, label and words apart).
 */
export function transcriptLines(text, { duration = 0, study = "ar", html = "" } = {}) {
  const panel = html ? panelRows(html) : [];
  let read = panel.length ? { list: panel, closed: false, labelled: true } : html ? pieces(htmlRows(html)) : null;
  if (read && !read.labelled && /watch\?v=|[?&]v=[\w-]{11}/.test(String(html).slice(0, MAX_HTML))) {
    // (a YouTube page, and none of its lines has a spoken label: the transcript wasn't open. Its description's own
    // chapter times would otherwise pass for a short transcript.)
    read = { list: [], closed: true };
  } else if (!read || !read.list.length) {
    const plain = pieces(text);
    if (!read || plain.list.length || !read.closed) read = plain;
  }
  const found = read.list;
  const timedCount = found.filter((p) => Number.isFinite(p.start)).length;
  const timed = timedCount > 0 && timedCount >= found.length / 2;
  const length = Number(duration) > 0 ? Number(duration) : 0;
  let raw;
  let span = 0; // (untimed: the seconds the lines are spread over)
  if (timed) {
    // (a line with no time of its own, inside a timed paste, joins the one before it)
    raw = [];
    for (const p of found) {
      if (Number.isFinite(p.start) || !raw.length) raw.push({ start: Number.isFinite(p.start) ? p.start : 0, text: p.text });
      else raw[raw.length - 1].text += ` ${p.text}`;
    }
    raw.sort((a, b) => a.start - b.start);
  } else {
    const texts = phrases(found.map((p) => p.text));
    const chars = texts.reduce((n, t) => n + t.length, 0) || 1;
    span = length || chars / CHARS_PER_SECOND;
    let at = 0;
    raw = texts.map((t) => { const start = at; at += span * (t.length / chars); return { start, text: t }; });
  }
  const lines = [];
  raw.forEach((line, i) => {
    const next = raw[i + 1];
    let end;
    if (timed) {
      // (a line is said in about the time its letters take, slowly: a pause before the next stays a pause, so the
      // words don't crawl along it; the last line stops at the video's end)
      end = Math.min(next ? next.start : Infinity, line.start + Math.max(3, line.text.length / (CHARS_PER_SECOND / 2)));
      if (!next && length > line.start) end = Math.min(end, length);
    } else end = next ? next.start : span;
    if (end <= line.start) end = line.start + 0.5;
    lines.push({ start: round(line.start), end: round(end), text: line.text, words: spread(line.text, line.start, end) });
  });
  const words = lines.reduce((n, l) => n + l.words.length, 0);
  const sample = lines.slice(0, 80).map((l) => l.text).join(" ");
  const language = sample ? detectLanguage(sample, study) : study;
  const problem = !lines.length ? (read.closed ? "closed" : "empty") : words < MIN_WORDS ? "short" : language !== study ? "language" : "";
  return { lines, timed, words, language, problem };
}
