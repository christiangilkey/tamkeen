// Mending what a cloud provider skipped (web/js/sttmend.js), and the on-device word times (localstt.js halveFrames).
// The owner, 2026-12-11: the first 15 seconds of DLI listening passages came back with no words. The fake provider
// here does what Whisper did with them (large-v3, as Groq runs it): a 30-second window that opens with the English
// announcement gets that one line, and the rest of the window is skipped.
import test from "node:test";
import assert from "node:assert/strict";
import { HOLE, RATE, endAtPause, holes, loudness, mend, pauseAfter, quietLevel, startAfterPause, wav } from "../../web/js/sttmend.js";
import { halveFrames } from "../../web/js/localstt.js";

const ANNOUNCE = 0.9; // the English "Passage number three" (louder here, so the fake can tell it apart)
const SPEECH = 0.5;   // the Arabic

/** A passage: a breath of quiet, the announcement, a short pause, then Arabic phrases with short pauses between. */
function passage({ seconds = 50, lead = 0.15, announce = 1.6, phrase = 2.2, gap = 0.3, silentFrom = Infinity, silentTo = -1 } = {}) {
  const x = new Float32Array(Math.round(seconds * RATE));
  const put = (a, b, amp) => { for (let i = Math.round(a * RATE); i < Math.min(x.length, Math.round(b * RATE)); i++) x[i] = amp * Math.sin(i * 0.3); };
  if (announce) put(lead, lead + announce, ANNOUNCE);
  for (let t = lead + announce + gap; t < seconds; t += phrase + gap) if (t >= silentTo || t + phrase <= silentFrom) put(t, t + phrase, SPEECH);
  return x;
}

/** Stretches of sound in `x`: [{start, end, amp}] (seconds). */
function blocks(x) {
  const out = [];
  let cur = null;
  for (let i = 0; i < x.length; i += 80) {
    const a = Math.abs(x[i]) + Math.abs(x[Math.min(x.length - 1, i + 3)]) + Math.abs(x[Math.min(x.length - 1, i + 7)]);
    if (a > 0.05) {
      if (!cur) cur = { start: i / RATE, end: i / RATE, amp: 0 };
      cur.end = (i + 80) / RATE;
      cur.amp = Math.max(cur.amp, Math.abs(x[i]));
    } else if (cur && i / RATE - cur.end > 0.05) { out.push(cur); cur = null; }
  }
  if (cur) out.push(cur);
  return out;
}

/** Whisper as it behaved on the DLI passages: 30 s at a time; a window that opens with the announcement gets only
 * that line (stretched to the window's end) and the rest is skipped; otherwise three words a phrase. */
function whisper(x) {
  const segs = [];
  const all = blocks(x);
  for (let w = 0; w < x.length / RATE; w += 30) {
    const mine = all.filter((b) => b.start >= w && b.start < w + 30);
    if (!mine.length) continue;
    if (mine[0].amp > 0.7) {
      const end = Math.min(w + 30, x.length / RATE);
      segs.push({ start: mine[0].start, end, text: "باسيج نمبر ثري",
        words: ["باسيج", "نمبر", "ثري"].map((t, k) => ({ start: mine[0].start + k * 0.5, end: mine[0].start + k * 0.5 + 0.5, text: t })) });
      continue;
    }
    for (const b of mine) {
      const words = ["كلمة", "أخرى", "هنا"].map((t, k) => ({ start: b.start + k * (b.end - b.start) / 3, end: b.start + (k + 1) * (b.end - b.start) / 3, text: t }));
      segs.push({ start: b.start, end: b.end, text: words.map((v) => v.text).join(" "), words });
    }
  }
  return segs;
}

/** The fake provider reading a WAV that `mend` sends. */
function fromWav(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const n = v.getUint32(40, true) / 2;
  const x = new Float32Array(n);
  for (let i = 0; i < n; i++) x[i] = v.getInt16(44 + i * 2, true) / 32767;
  return x;
}
const wordsBefore = (segs, t) => segs.filter((s) => s.start < t).reduce((n, s) => n + s.words.length, 0);

test("a DLI passage: the first 15 seconds, skipped by the provider, are sent again and come back with words", async () => {
  const x = passage();
  const first = whisper(x);
  assert.ok(wordsBefore(first, 15) <= 3, "the provider's answer has only the announcement in the first 15 s");
  const sent = [];
  const r = await mend({ segments: first, duration: 50, sound: async () => x,
    ask: async (bytes, seconds) => { sent.push(seconds); return whisper(fromWav(bytes)); } });
  assert.ok(wordsBefore(r.segments, 15) >= 15, `words in the first 15 s after mending: ${wordsBefore(r.segments, 15)}`);
  assert.equal(sent.length, 1, "one request, starting after the announcement");
  assert.equal(r.segments[0].text, "باسيج نمبر ثري", "the announcement the provider heard stays, in its own time");
  assert.ok(r.segments[0].end < 2.1);
  assert.ok(r.segments[1].start > 1.9 && r.segments[1].start < 2.2, "then the first Arabic phrase");
  // lines in order, none twice: the next window's lines are the provider's own, untouched
  for (let i = 1; i < r.segments.length; i++) assert.ok(r.segments[i].start >= r.segments[i - 1].end - 0.05);
  assert.deepEqual(r.segments.filter((s) => s.start >= 31), first.filter((s) => s.start >= 31));
  assert.ok(Math.abs(r.resent - sent[0]) < 1e-9);
});

test("a whole window given one thin line (\"ستة ستة\" for 0-30 s) is mended the same way", async () => {
  const x = passage();
  const first = whisper(x).filter((s) => s.start >= 30);
  first.unshift({ start: 0, end: 30, text: "ستة ستة", words: [{ start: 0, end: 15, text: "ستة" }, { start: 15, end: 30, text: "ستة" }] });
  const r = await mend({ segments: first, duration: 50, sound: async () => x, ask: async (bytes) => whisper(fromWav(bytes)) });
  assert.ok(wordsBefore(r.segments, 15) >= 15);
  assert.equal(r.segments[0].text, "ستة ستة", "the thin line starting before the re-sent stretch keeps its words, squeezed before it");
  assert.ok(r.segments[0].end <= r.segments[1].start + 1e-9);
});

test("the provider skipped the window after the announcement it timed right (0-1.2 s, then nothing till 30 s)", async () => {
  const x = passage();
  const first = [{ start: 0.15, end: 1.2, text: "بسيج نمبر واحد", words: [{ start: 0.15, end: 0.5, text: "بسيج" }, { start: 0.5, end: 0.9, text: "نمبر" }, { start: 0.9, end: 1.2, text: "واحد" }] },
    ...whisper(x).filter((s) => s.start >= 30)];
  const r = await mend({ segments: first, duration: 50, sound: async () => x, ask: async (bytes) => whisper(fromWav(bytes)) });
  assert.ok(wordsBefore(r.segments, 15) >= 15);
  assert.equal(r.segments[0].text, "بسيج نمبر واحد");
});

test("a transcript with nothing skipped: the sound isn't even decoded and nothing is sent", async () => {
  const x = passage({ announce: 0 });
  const first = whisper(x);
  let decoded = false, asked = 0;
  const r = await mend({ segments: first, duration: 50, sound: async () => { decoded = true; return x; }, ask: async () => { asked++; return []; } });
  assert.equal(decoded, false);
  assert.equal(asked, 0);
  assert.equal(r.segments, first);
  assert.equal(r.resent, 0);
});

test("a long quiet stretch is a real pause: not sent again", async () => {
  const x = passage({ announce: 0, silentFrom: 10, silentTo: 24 });
  const first = whisper(x);
  assert.ok(holes(first, 50).length >= 1, "it is a gap");
  let asked = 0;
  await mend({ segments: first, duration: 50, sound: async () => x, ask: async () => { asked++; return []; } });
  assert.equal(asked, 0);
});

test("a stretch sent again that comes back with hardly any words (music, a made-up line) is not taken", async () => {
  const x = passage();
  const first = whisper(x);
  const made = [{ start: 0, end: 20, text: "اشتركوا", words: [{ start: 0, end: 1, text: "اشتركوا" }] }];
  let asked = 0;
  const r = await mend({ segments: first, duration: 50, sound: async () => x, ask: async () => { asked++; return made; } });
  assert.equal(asked, 2, "tried once more from the next pause, then left");
  assert.deepEqual(r.segments.map((s) => s.text), first.map((s) => s.text));
});

test("a piece of a longer episode: times stay in the episode's time", async () => {
  const x = passage();
  const first = whisper(x).map((s) => ({ ...s, start: s.start + 480, end: s.end + 480, words: s.words.map((w) => ({ ...w, start: w.start + 480, end: w.end + 480 })) }));
  const r = await mend({ segments: first, duration: 50, offset: 480, sound: async () => x, ask: async (bytes) => whisper(fromWav(bytes)) });
  assert.ok(r.segments[1].start > 481.9 && r.segments[1].start < 482.2);
  assert.ok(r.segments.filter((s) => s.start < 495).reduce((n, s) => n + s.words.length, 0) >= 15);
  assert.ok(r.segments.every((s) => s.words.every((w) => w.start >= 480 && w.start <= 530)));
});

test("sound that can't be decoded, or a cancel: the provider's lines stay / the work stops", async () => {
  const first = whisper(passage());
  const r = await mend({ segments: first, duration: 50, sound: async () => { throw new Error("can't read"); }, ask: async () => [] });
  assert.equal(r.segments, first);
  const stop = () => { throw new Error("cancelled"); };
  await assert.rejects(mend({ segments: first, duration: 50, sound: async () => passage(), ask: async () => [], stop }), /cancelled/);
});

test("holes: gaps between lines, before the first and after the last, and long lines with hardly a word", () => {
  const seg = (start, end, n) => ({ start, end, text: Array(n).fill("w").join(" "), words: [] });
  assert.deepEqual(holes([seg(0, 5, 12), seg(5.5, 9, 8)], 10), []);
  assert.deepEqual(holes([seg(7, 10, 8)], 10), [[0, 7]]);
  assert.deepEqual(holes([seg(0, 5, 12), seg(12, 15, 8)], 30), [[5, 12], [15, 30]]);
  assert.deepEqual(holes([seg(0, 1.2, 3), seg(1.2, 30, 2), seg(30, 33, 8)], 33), [[1.2, 30]]);
  assert.equal(HOLE, 6);
});

test("pauses: past the announcement, and a stretch sent again ends at a pause, not mid-word", () => {
  const x = passage();
  const loud = loudness(x);
  const level = quietLevel(loud);
  const p = startAfterPause(loud, 0.15, 30, level); // starts in sound: the announcement
  assert.ok(p > 1.7 && p < 2.1, `after the announcement: ${p}`);
  assert.equal(startAfterPause(loud, 0.05, 30, level), 0.05, "a stretch that starts quiet starts there");
  assert.ok(pauseAfter(loud, 0.05, 30, level) > 1.7, "...but the first pause after its sound is past the announcement");
  const e = endAtPause(loud, 30, level);
  assert.ok(e >= 30 && e < 32.5, `ends at the pause after 30 s: ${e}`);
  assert.ok(Math.abs(x[Math.round(e * RATE)]) < 0.05, "and that is quiet");
});

test("wav: a 16-bit mono 16 kHz file the providers take", () => {
  const b = wav(new Float32Array([0, 0.5, -1, 2]));
  const v = new DataView(b.buffer);
  assert.equal(b.length, 44 + 8);
  assert.equal(String.fromCharCode(...b.slice(0, 4)), "RIFF");
  assert.equal(v.getUint32(24, true), 16000);
  assert.equal(v.getInt16(46, true), 16383);
  assert.equal(v.getInt16(48, true), -32767);
  assert.equal(v.getInt16(50, true), 32767, "clipped");
});

test("on this device: word times look only at the piece's own sound (num_frames halved, as Hugging Face's Python does)", () => {
  const calls = [];
  const model = { _extract_token_timestamps(out, heads, frames = null, precision = 0.02) { calls.push([frames, precision]); return "t"; } };
  halveFrames(model);
  halveFrames(model); // twice: still halved once
  assert.equal(model._extract_token_timestamps({}, [], 1260), "t");
  model._extract_token_timestamps({}, [], null);
  model._extract_token_timestamps({}, [], 1);
  assert.deepEqual(calls, [[630, 0.02], [null, 0.02], [1, 0.02]]);
  halveFrames(null); halveFrames({}); // a model without word times: left alone
});
