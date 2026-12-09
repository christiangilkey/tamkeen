// "Paste YouTube's transcript" (prototype yt_paste, the owner, 2026-12-09): when YouTube won't share a video's
// captions with the web app ("Sign in to confirm you're not a bot", ytblocked.js), a learner on a computer can open the
// video on YouTube, click "...more" and then "Show transcript", copy it and paste it here. This turns what was pasted
// into the app's caption lines. Pure (no page), so it is unit-tested (tests/js/ytpaste.test.mjs);
// components/geminicaptions.js draws the step and youtube.js keeps the lines like YouTube's own captions.
//
// Nothing here asks YouTube for anything: the learner reads the transcript on YouTube's own page, as anyone can, and
// pastes the text. Not offered on phones: YouTube's app can't copy its transcript, and its phone site only through
// "Desktop site" and long-presses.
//
// What a copy of YouTube's transcript panel looks like (checked on youtube.com, 2026-12-09): for each line, its time
// ("1:01"), then a label only screen readers show ("1 minute, 1 second"; copied too), then the words. Chapter titles
// ("Chapter 1: The creativity crisis") sit between lines with no time, and the panel's own words ("Transcript",
// "Search transcript", "Sync to video time") come along when the selection takes them in. With the panel's
// timestamps switched off, or text from somewhere else, there are no times at all: the lines are then spread over the
// video's length.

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
// The panel's own words, and YouTube's chapter titles (in English; another language's chapter title stays as a line).
const PANEL_WORDS = new Set(["transcript", "search transcript", "in this video", "chapters", "sync to video time",
  "show transcript", "close transcript", "close", "more actions", "no results"]);
const CHAPTER = /^chapter \d+\b/i;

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
  if (!/^(\d+\s*[\p{L}\p{M}.]+[\s,،、]*){1,3}$/u.test(line)) return false;
  const said = (line.match(/\d+/g) || []).map(Number);
  const parts = stamp.split(":").map(Number);
  const wanted = parts.filter((n) => n !== 0);
  return said.join(",") === (wanted.length ? wanted : [0]).join(",");
}

/** What was pasted → [{start, text}] with the times it had (start NaN when it had none). */
function pieces(text) {
  const rows = String(text || "").slice(0, MAX_CHARS).replace(/\r\n?/g, "\n").split("\n").map((r) => r.trim()).filter(Boolean);
  const out = [];
  let open = null; // the line being filled: the last time seen, waiting for its words
  let stamp = "";
  let label = false; // the time's spoken label may come next
  for (const row of rows) {
    const clean = tidy(row);
    if (PANEL_WORDS.has(row.toLowerCase()) || CHAPTER.test(row)) { label = false; continue; }
    if (TIME.test(row)) {
      const at = timeOf(row);
      if (Number.isFinite(at)) {
        open = { start: at, text: "" };
        out.push(open);
        stamp = row;
        label = true;
        continue;
      }
    }
    if (label && isTimeLabel(row, stamp)) { label = false; continue; }
    label = false;
    const first = TIME_FIRST.exec(row);
    if (first && Number.isFinite(timeOf(first[1]))) { // "0:27 Good morning." on one line (older copies, tabs)
      open = { start: timeOf(first[1]), text: tidy(first[2]) };
      out.push(open);
      continue;
    }
    if (!clean) continue;
    if (open) open.text = open.text ? `${open.text} ${clean}` : clean;
    else out.push({ start: NaN, text: clean });
  }
  return out.filter((p) => p.text);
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
 * detectLanguage, `study` as the hint); `problem`: "" when it makes a lesson, else "empty", "short" or "language".
 */
export function transcriptLines(text, { duration = 0, study = "ar" } = {}) {
  const found = pieces(text);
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
  const problem = !lines.length ? "empty" : words < MIN_WORDS ? "short" : language !== study ? "language" : "";
  return { lines, timed, words, language, problem };
}
