// Mending a cloud transcript where the provider skipped speech (the phone and the web app; the owner, 2026-12-11: "a lot
// of words in the beginning of listenings audios just dont get picked up, it seems like the first 15 seconds are so just
// hears absolutely nothing some times").
//
// Why it happens: Whisper writes 30 seconds of sound at a time, and after each line it says where the next one starts.
// DLI listening passages open in English ("Passage number three") before the Arabic: asked for Arabic, Whisper writes
// the English as "باسيج نمبر ثري" and then says the next line starts at the end of the 30 seconds, so everything
// else in them is skipped. In the owner's library 36 of 106 short tracks Groq wrote (2026-11 to 12) had at most six
// words in their first 25 seconds, all from the announcement. Sent again without the announcement, the same stretch
// comes back whole (large-v3, the model Groq runs; 2026-12-11). The computer is not affected: it sends only the speech
// its own scan found (app/transcriber/cloud.py), and its own Whisper does the same (faster.py).
//
// So after the provider answers, stretches of at least HOLE seconds that have sound but (almost) no words are sent
// again, alone, starting at the first pause (past what the provider stumbled on), and what comes back fills them.
// Pure (no network, no screen): the sound comes decoded, the provider is asked through `ask`. Tested in
// tests/js/sttmend.test.mjs.

export const RATE = 16000;
export const HOLE = 6;          // seconds: a stretch this long with no words (or a line this long with hardly any)
export const THIN = 0.5;        // words a second under which a long line counts as hardly heard (speech is 2-3)
export const MOST = 8;          // re-sends for one piece of audio at most
export const LONGEST = 300;     // seconds sent again at once at most
const STEP = 0.05;              // seconds of sound per loudness reading
const SOUNDING = 0.5;           // share of a stretch that must be sound for it to be worth sending again
const SEEK = 8;                 // seconds into a stretch to look for the pause after what was stumbled on

const wordsIn = (seg) => (seg.words && seg.words.length) || String(seg.text || "").split(/\s+/).filter(Boolean).length;
const thinLine = (seg) => seg.end - seg.start >= HOLE && wordsIn(seg) / (seg.end - seg.start) < THIN;

/** Stretches [[from, to], ...] (seconds) of `duration` with no words: gaps of HOLE seconds or more between lines, before
 * the first and after the last, and lines of HOLE seconds or more with hardly any words (counted as gaps). */
export function holes(segments, duration) {
  const out = [];
  let heard = 0;
  for (const seg of [...segments].sort((a, b) => a.start - b.start)) {
    if (thinLine(seg)) continue;
    if (seg.start - heard >= HOLE) out.push([heard, seg.start]);
    heard = Math.max(heard, seg.end);
  }
  if (duration - heard >= HOLE) out.push([heard, duration]);
  return out;
}

/** How loud the sound is, every STEP seconds (root mean square). */
export function loudness(samples, rate = RATE) {
  const n = Math.max(1, Math.round(STEP * rate));
  const out = new Float32Array(Math.ceil(samples.length / n));
  for (let i = 0; i < out.length; i++) {
    let e = 0;
    const a = i * n, b = Math.min(samples.length, a + n);
    for (let k = a; k < b; k++) e += samples[k] * samples[k];
    out[i] = Math.sqrt(e / Math.max(1, b - a));
  }
  return out;
}

/** The loudness under which a reading counts as quiet: a fifth of the loud end of this audio's speech. */
export function quietLevel(loud) {
  if (!loud.length) return 0;
  const sorted = Float32Array.from(loud).sort();
  return Math.max(0.003, 0.2 * sorted[Math.floor(sorted.length * 0.9)]);
}

const at = (t) => Math.max(0, Math.round(t / STEP));

/** The share of [from, to] that is sound. */
export function sounding(loud, from, to, level) {
  const a = at(from), b = Math.min(loud.length, at(to));
  if (b <= a) return 0;
  let n = 0;
  for (let i = a; i < b; i++) if (loud[i] >= level) n++;
  return n / (b - a);
}

/** The first pause (a tenth of a second of quiet) after some sound, from `from` on and within SEEK seconds of it;
 * null when there is none. */
export function pauseAfter(loud, from, to, level) {
  const end = Math.min(loud.length, at(Math.min(to, from + SEEK)));
  let i = at(from);
  while (i < end && loud[i] < level) i++; // (quiet first: the sound that follows is what to get past)
  for (i++; i + 1 < end; i++) {
    if (loud[i] < level && loud[i + 1] < level) return Math.round((i + 1) * STEP * 1000) / 1000;
  }
  return null;
}

/** Where to start sending [from, to] again: `from` when it starts quiet; otherwise in the first pause, past the end of
 * what the provider stumbled on (an announcement in another language, the end of the line before); `from` when there
 * is no pause. */
export function startAfterPause(loud, from, to, level) {
  const a = at(from);
  if (a >= loud.length || loud[a] < level) return from;
  return pauseAfter(loud, from, to, level) ?? from;
}

/** Where a stretch sent again should end: `to` when it is quiet there, otherwise the next pause (so no word is cut in
 * two and written wrong), within SEEK seconds; `to` when there is none. */
export function endAtPause(loud, to, level) {
  const b = at(to), end = Math.min(loud.length, b + at(SEEK));
  if (b >= loud.length || loud[b] < level) return to;
  for (let i = b + 1; i + 1 < end; i++) if (loud[i] < level && loud[i + 1] < level) return Math.round((i + 1) * STEP * 1000) / 1000;
  return to;
}

/** 16 kHz mono samples as a WAV file (16-bit). */
export function wav(samples, rate = RATE) {
  const buf = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buf);
  const str = (p, s) => { for (let i = 0; i < s.length; i++) v.setUint8(p + i, s.charCodeAt(i)); };
  str(0, "RIFF"); v.setUint32(4, 36 + samples.length * 2, true); str(8, "WAVE"); str(12, "fmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  str(36, "data"); v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i])) * 32767, true);
  return new Uint8Array(buf);
}

const shift = (seg, by) => ({ ...seg, start: seg.start + by, end: seg.end + by,
  words: (seg.words || []).map((w) => ({ ...w, start: w.start + by, end: w.end + by })) });
const wordCount = (segs) => segs.reduce((n, s) => n + wordsIn(s), 0);

/** `segments` with [from, to] filled by `add` (times already in place). A thin line that starts before `from` keeps
 * its words, squeezed in before `from`; any other line inside [from, to] gives way. */
export function fill(segments, add, from, to) {
  const out = [];
  for (const seg of segments) {
    const mid = (seg.start + seg.end) / 2;
    if (mid < from || mid >= to) { out.push(seg); continue; }
    if (seg.start < from - 0.05) {
      const n = Math.max(1, (seg.words || []).length), step = (from - seg.start) / n;
      out.push({ ...seg, end: from, words: (seg.words || []).map((w, i) => ({ ...w, start: seg.start + i * step, end: seg.start + (i + 1) * step })) });
    }
  }
  for (const seg of add) if (seg.start >= from - 0.05 && seg.start < to) out.push(seg);
  return out.sort((a, b) => a.start - b.start);
}

/**
 * Fill the stretches the provider skipped. `segments` are the provider's lines ([{start, end, text, words}], times in
 * the whole file), `offset` where this audio starts in the file, `duration` its length, `sound()` resolves to its
 * 16 kHz samples (asked only when there is a stretch to check), and `ask(wavBytes, seconds)` sends a stretch to the
 * provider and resolves to its lines, timed from the stretch's start. `stop()` throws to cancel.
 * Resolves to {segments, resent: seconds sent again}. Without sound or on a refused re-send, the provider's lines stay.
 */
export async function mend({ segments, duration, offset = 0, sound, ask, stop = () => {} }) {
  let local = segments.map((s) => shift(s, -offset));
  const found = holes(local, duration);
  if (!found.length) return { segments, resent: 0 };
  let samples;
  try { samples = await sound(); } catch { return { segments, resent: 0 }; }
  const loud = loudness(samples);
  const level = quietLevel(loud);
  let tries = 0, resent = 0;
  for (const [a, b] of found) {
    if (tries >= MOST) break;
    if (sounding(loud, a, b, level) < SOUNDING) continue; // quiet, or hardly any sound: nothing was missed
    // (at the very start of what was sent, the opening is what the provider stumbled on: sent again from it, it
    // stumbles the same way, so the first pause after it is where to start)
    let from = a < 0.5 ? pauseAfter(loud, a, b, level) ?? a : startAfterPause(loud, a, b, level);
    const end = Math.min(duration, endAtPause(loud, b, level));
    for (let attempt = 0; attempt < 2 && tries < MOST; attempt++) {
      const to = Math.min(end, from + LONGEST);
      if (to - from < 1) break;
      stop();
      tries++;
      resent += to - from;
      const got = (await ask(wav(samples.subarray(Math.round(from * RATE), Math.round(to * RATE))), to - from)).map((s) => shift(s, from));
      stop();
      // (a stretch is taken back only when it came back as speech, so music sent again can't bring a made-up line)
      if (wordCount(got) / (to - from) >= THIN) { local = fill(local, got, from, to); break; }
      const next = pauseAfter(loud, from + 0.3, b, level); // (once more, from the next pause on)
      if (next == null) break;
      from = next;
    }
  }
  return { segments: local.map((s) => shift(s, offset)), resent };
}
