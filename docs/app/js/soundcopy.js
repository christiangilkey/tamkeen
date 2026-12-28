// Playing the same sound a transcript was written from.
//
// Why (2026-12-27): "this whole section of my podcast is totally different … they're not saying any of these words at
// all", and later "the script was fine a second ago then I clicked refresh and now all of it is in a totally wrong
// spot". Many podcast servers put adverts into each download as it is asked for, so two downloads of one episode have
// different lengths, and every word after an advert is said at another moment. The transcript was written from one
// copy, and each opening of the player asked for another. Measured on that episode: its server sends every listener to
// an address of their own, and two of them held copies 17.6 seconds apart, with the programme itself the same to the byte.
// (Megaphone, another big one, does the same; there an address runs out after about two hours.)
//
// So a transcript made from an episode on the web keeps, beside its words, `sound`: which copy it was made from
// ({v, src, bytes, seconds, kbps, frame, marks}). It travels inside the transcript's own file, so a device with
// an older version simply doesn't look at it. When the episode is played:
//   - the copy being played is asked for once, and that very address is played (never the feed's address, which
//     could answer with a third copy);
//   - the same size: nothing more to do;
//   - another size: `marks` (fingerprints of about one in sixteen of the MP3's frames, with their times) are looked
//     for in a few short stretches of the copy, which shows where the programme is moved and by how much. The player
//     then keeps counting in the transcript's times (useTimes), so the words, saved places and cards all stay right.
// Nothing is removed or skipped: the adverts in the copy are played as they come. While one plays, the time stands still.
//
// Shared by the desktop app, the phones and the web app: no platform code in here. app/soundcopy.py makes the same
// fingerprints for what the computer transcribes (tests/fixtures/soundcopy.json is checked by both).

import { Mp3Splitter, mp3Frame } from "./stt.js";

const TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
/** CRC-32 of bytes from..to (as Python's zlib.crc32). */
export function crc32(buf, from = 0, to = buf.length) {
  let c = 0xffffffff;
  for (let i = from; i < to; i++) c = TABLE[(c ^ buf[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

const HASHED = 160;      // bytes of a frame that are hashed (after its 4-byte header)
const EVERY = 16;        // a frame is kept when its hash divides by this: which ones, the sound itself decides
const CHUNK_SECONDS = 1.5; // a stretch looked at when lining up (about 4 marks in it)
const STEP_SECONDS = 240;  // how far apart the first stretches are
const MOST_LOOKS = 90;     // stretches looked at before giving up (each 24-60 KB)
const SAME = 0.06;         // seconds: two shifts closer than this are the same

const hashOf = (buf, i, length) => crc32(buf, i + 4, i + Math.min(length, 4 + HASHED));

/** Gathers the marks while an MP3 goes by (Mp3Splitter's `onFrame`). `saved`: what an earlier try had (upTo). */
export class SoundMarks {
  constructor(saved = null) {
    this.kbps = saved ? saved.kbps : 0; // -1 once two frames differ: then a place in the file says nothing about the time
    this.frame = saved ? saved.frame : 0;
    this.n = saved ? saved.n : 0;
    this.at = saved ? [...saved.at] : [];
    this.hash = saved ? [...saved.hash] : [];
    this.onFrame = this.onFrame.bind(this);
  }
  onFrame(buf, i, f) {
    if (!this.n) { this.kbps = f.kbps; this.frame = f.seconds; }
    else if (f.kbps !== this.kbps || f.seconds !== this.frame) this.kbps = -1;
    const h = hashOf(buf, i, f.bytes);
    if (h % EVERY === 0) { this.at.push(this.n); this.hash.push(h); }
    this.n++;
  }
  /** The marks of the first `seconds` only: what goes with a half-done transcript (the splitter is always a little ahead). */
  upTo(seconds) {
    const n = this.frame ? Math.min(this.n, Math.round(seconds / this.frame)) : 0;
    let k = this.at.length;
    while (k && this.at[k - 1] >= n) k--;
    return { kbps: this.kbps, frame: this.frame, n, at: this.at.slice(0, k), hash: this.hash.slice(0, k) };
  }
  /** As kept with the transcript: 7 bytes a mark (4 the hash, 3 the frame's number), in base64. */
  pack() {
    const out = new Uint8Array(this.at.length * 7);
    this.at.forEach((n, k) => {
      const h = this.hash[k];
      out.set([h >>> 24, (h >>> 16) & 255, (h >>> 8) & 255, h & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255], k * 7);
    });
    let text = "";
    for (let i = 0; i < out.length; i += 0x6000) text += String.fromCharCode(...out.subarray(i, i + 0x6000));
    return { kbps: Math.max(0, this.kbps), frame: this.frame, marks: this.kbps > 0 ? btoa(text) : "" };
  }
}

/** What is kept with a transcript: the copy it was made from. `marks`: SoundMarks, or null for a file that isn't an MP3. */
export const soundOf = ({ src, bytes, seconds }, marks = null) => ({ v: 1, src: String(src || ""), bytes: bytes || 0,
  seconds: Math.round((seconds || 0) * 1000) / 1000, ...(marks ? marks.pack() : { kbps: 0, frame: 0, marks: "" }) });

/** A `sound` from a stored or synced transcript, checked; null when it is none. */
export function cleanSound(x) {
  if (!x || typeof x !== "object" || x.v !== 1) return null;
  const num = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : 0);
  return { v: 1, src: /^https?:\/\//i.test(x.src || "") ? String(x.src).slice(0, 4000) : "", bytes: num(x.bytes), seconds: num(x.seconds),
    kbps: num(x.kbps), frame: num(x.frame), marks: typeof x.marks === "string" && x.marks.length < 4e6 ? x.marks : "" };
}

/** hash -> its time in seconds. A sound that comes more than once (silence, a jingle) says nothing about where it is: left out. */
function markTimes(sound) {
  const times = new Map();
  let bin = "";
  try { bin = atob(sound.marks); } catch { return times; }
  for (let i = 0; i + 7 <= bin.length; i += 7) {
    const b = (k) => bin.charCodeAt(i + k);
    const h = ((b(0) << 24) | (b(1) << 16) | (b(2) << 8) | b(3)) >>> 0;
    times.set(h, times.has(h) ? null : ((b(4) << 16) | (b(5) << 8) | b(6)) * sound.frame);
  }
  return times;
}

/** Where the sound begins in a file, after its tag block (its first bytes are enough: the block says its own length). */
function soundStart(head) {
  if (head.length >= 10 && head[0] === 0x49 && head[1] === 0x44 && head[2] === 0x33) {
    return 10 + (((head[6] & 0x7f) << 21) | ((head[7] & 0x7f) << 14) | ((head[8] & 0x7f) << 7) | (head[9] & 0x7f));
  }
  for (let i = 0; i + 4 <= head.length; i++) {
    const f = mp3Frame(head, i);
    if (f && mp3Frame(head, i + f.bytes)) return i;
  }
  return 0;
}

/**
 * Where the transcript's sound is in another copy. `read(from, to)` => the copy's bytes; `total` its size, `lead` where
 * its sound begins. Resolves to the stretches both have, [{from, to, shift}] in the copy's seconds (transcript time =
 * copy time + shift), or null when they can't be found (another recording, or one coded afresh).
 */
export async function lineUp(sound, { total, lead, read }) {
  if (!sound.marks || !sound.kbps || !sound.frame) return null;
  const times = markTimes(sound);
  const rate = sound.kbps * 125; // bytes a second
  const length = (total - lead) / rate;
  const chunk = Math.ceil(CHUNK_SECONDS * rate) + 1500;
  let looks = 0;
  /** The points found at `p` seconds: [{p, shift}], shift null where the sound is not the transcript's. */
  const look = async (p) => {
    let from = lead + Math.max(0, Math.floor(p * rate));
    for (let more = 0; more < 3; more++) {
      const to = Math.min(total, from + chunk);
      if (to - from < 1000) break;
      looks++;
      const bytes = await read(from, to - 1);
      const found = [];
      let marked = 0;
      const s = new Mp3Splitter({ maxSeconds: Infinity, maxBytes: Infinity, offset: Math.max(1, from),
        onFrame: (buf, i, f, at) => {
          const h = hashOf(buf, i, f.bytes);
          if (h % EVERY || f.kbps !== sound.kbps) return;
          const t = times.get(h);
          if (t === null) return;
          marked++;
          if (t !== undefined) { const q = (at - lead) / rate; found.push({ p: q, shift: t - q }); }
        } });
      s.push(bytes);
      if (found.length) return found;
      if (marked) return [{ p: (from - lead) / rate + CHUNK_SECONDS / 2, shift: null }];
      from = to; // (no mark fell in this stretch: the next one)
    }
    return [];
  };
  const count = Math.max(5, Math.min(30, Math.ceil(length / STEP_SECONDS) + 1));
  const last = Math.max(0, length - CHUNK_SECONDS - 0.5);
  let points = (await Promise.all(Array.from({ length: count }, (_, k) => look((last * k) / (count - 1))))).flat();
  const known = () => points.filter((x) => x.shift !== null).sort((a, b) => a.p - b.p);
  const same = (a, b) => a && b && a.shift !== null && b.shift !== null && Math.abs(a.shift - b.shift) < SAME;
  if (known().length < 2) return null;
  // Every place where two neighbours disagree is looked at in between, until each edge is known to about a second.
  // (A stretch can say nothing: silence, music that repeats. Then other places between the two are tried.)
  const tries = new Map(), PLACES = [0.5, 0.25, 0.75, 0.38, 0.62, 0.12, 0.88];
  while (looks < MOST_LOOKS) {
    points.sort((a, b) => a.p - b.p);
    const between = [];
    for (let i = 0; i + 1 < points.length; i++) {
      const [a, b] = [points[i], points[i + 1]];
      if (same(a, b) || (a.shift === null && b.shift === null) || b.p - a.p <= CHUNK_SECONDS) continue;
      const key = `${a.p.toFixed(2)}-${b.p.toFixed(2)}`, tried = tries.get(key) || 0;
      if (tried >= PLACES.length) continue;
      tries.set(key, tried + 1);
      between.push(a.p + (b.p - a.p) * PLACES[tried] - CHUNK_SECONDS / 2);
    }
    if (!between.length) break;
    points = points.concat((await Promise.all(between.map(look))).flat());
  }
  const runs = [];
  points.sort((a, b) => a.p - b.p);
  let other = null; // the last place seen that is not the transcript's (an advert), since the run before
  for (const x of points) {
    const run = runs.at(-1);
    if (x.shift === null) { if (run && run.until === undefined) run.until = x.p; other = x.p; continue; }
    if (run && Math.abs(run.shift - x.shift) < SAME && run.until === undefined) run.to = x.p;
    else runs.push({ from: x.p, to: x.p, shift: x.shift, since: other === null ? undefined : other }); // (`since`, `until`: the adverts round it)
    other = null;
  }
  // Only ever forwards, in the copy and in the transcript (a stray look-alike is dropped).
  const out = [];
  for (const r of runs) {
    const before = out.at(-1);
    if (before && r.from + r.shift < before.to + before.shift - SAME) { if (r.to - r.from > before.to - before.from) out.splice(-1, 1, r); }
    else out.push(r);
  }
  const covered = out.reduce((n, r) => n + r.to - r.from, 0);
  return covered >= length * 0.4 ? out : null;
}

/** The two clocks: {toWords(seconds in the copy), toCopy(seconds in the transcript), seconds (the transcript's length)}. */
export function clocks(runs, sound, copySeconds) {
  // A stretch goes on past the last place it was seen, up to the advert seen after it (a silence or music that repeats
  // says nothing), and never into the next stretch; with nothing seen between two, each goes on to the middle.
  const EDGE = 0.8, HALF = CHUNK_SECONDS / 2;
  const r = runs.map((x, i) => {
    const next = runs[i + 1], before = runs[i - 1];
    const half = (a, b) => Math.max(0, Math.min((b.from - a.to) / 2, (b.from + b.shift - a.to - a.shift) / 2));
    const back = x.since !== undefined ? Math.max(0, x.from - x.since - HALF) : before ? half(before, x) : x.from;
    const on = x.until !== undefined ? Math.max(0, x.until - HALF - x.to) : next ? half(x, next) : EDGE;
    // (not over the words of the stretch beside it)
    const least = before ? Math.max(0, x.from + x.shift - before.to - before.shift) : x.from + x.shift;
    const most = next ? Math.max(0, next.from + next.shift - x.to - x.shift) : Infinity;
    return { shift: x.shift, from: x.from - Math.min(back, before && before.until === undefined ? half(before, x) : least), to: x.to + Math.min(on, most) };
  });
  for (let i = 0; i + 1 < r.length; i++) { // (two that both went on over the same words meet half-way)
    const [a, b] = [r[i], r[i + 1]];
    const over = Math.max(a.to - b.from, a.to + a.shift - b.from - b.shift);
    if (over > 0) { a.to -= over / 2; b.from += over / 2; }
  }
  const length = sound.seconds || copySeconds;
  const toWords = (p) => {
    let at = 0; // an advert before the programme: the clock waits at the start
    for (const x of r) {
      if (p < x.from) return at;
      if (p <= x.to) return Math.max(0, Math.min(length, p + x.shift));
      at = x.to + x.shift;
    }
    return Math.min(length, at);
  };
  const toCopy = (t) => {
    let at = 0;
    for (const x of r) {
      if (t < x.from + x.shift) return at; // the transcript's own advert, which this copy hasn't got: the one in its place
      if (t <= x.to + x.shift) return t - x.shift;
      at = x.to;
    }
    return at;
  };
  return { toWords, toCopy, seconds: length };
}

/**
 * Which copy of an episode to play, for a transcript made from `sound`. `fetchRange(url, from, to)` =>
 * {status, bytes, total, url} (`url`: where it really was). Resolves to {url, total, times, ok}: `times` null when the
 * copy is the transcript's own, else clocks(); `ok` false when it is another copy that couldn't be lined up. `playing`: the address in use now, asked first.
 */
export async function findCopy({ sound, address, fetchRange, playing = "" }) {
  let head = null;
  let asked = "";
  for (const url of [playing, sound.src, address]) {
    if (!url || url === asked) continue;
    asked = url;
    try {
      const r = await fetchRange(url, 0, 4095);
      if (r.status === 206 && r.bytes.length) { head = r; break; }
    } catch (e) { if (url === address) throw e; }
  }
  if (!head) throw new Error("The episode's server didn't answer.");
  const url = head.url || asked;
  const total = head.total;
  const copy = (times, ok = true) => ({ url, total, times, ok });
  if (!total || !sound.bytes) return copy(null); // (nothing to compare)
  // (the whole address: Megaphone's differ only after the "?", and one size can hold other adverts)
  if (total === sound.bytes && (url === sound.src || !sound.marks)) return copy(null);
  const lead = soundStart(head.bytes);
  const read = async (from, to) => {
    const r = await fetchRange(url, from, to);
    if (r.status !== 206 || (r.total && r.total !== total)) throw new Error("The copy changed while it was read.");
    return r.bytes;
  };
  const runs = await lineUp(sound, { total, lead, read });
  if (!runs) return copy(null, total === sound.bytes);
  if (runs.length === 1 && Math.abs(runs[0].shift) < SAME && total === sound.bytes) return copy(null);
  return copy(clocks(runs, sound, (total - lead) / (sound.kbps * 125)));
}

// ---------------------------------------------------------------- the player's side

function accessor(media, name) {
  for (let p = Object.getPrototypeOf(media); p; p = Object.getPrototypeOf(p)) {
    const d = Object.getOwnPropertyDescriptor(p, name);
    if (d) return d;
  }
  return null;
}

/** Make an <audio> count in the transcript's times (`times` from findCopy; null: its own again). */
export function useTimes(media, times) {
  delete media.currentTime;
  delete media.duration;
  if (!times) return;
  const at = accessor(media, "currentTime"), length = accessor(media, "duration");
  Object.defineProperty(media, "currentTime", { configurable: true,
    get: () => times.toWords(at.get.call(media)), set: (t) => { at.set.call(media, times.toCopy(Number(t))); } });
  Object.defineProperty(media, "duration", { configurable: true, get: () => {
    const real = length.get.call(media);
    return Number.isFinite(real) && real > 0 ? times.seconds : real; } });
}

const LOOK_AGAIN = 30 * 60 * 1000; // an address given to one listener is checked again after this long
const copies = new Map();          // episode -> {url, total, times, ok, sound, at}: the copy being played
const looking = new Map();         // episode -> the promise of it
const byUrl = new Map();           // address -> its times, for whoever puts it into a player (setSource)

/** The address to play for episode `id`, found once and kept while the page is open. `sound`: its transcript's;
 * null (an older transcript) plays the feed's address as before. Never throws: a copy that can't be asked about is
 * played from the feed's address, and `copyOf(id).ok` says so. */
export async function copyAddress(id, { sound, address, fetchRange, wait = 10000, now = Date.now() }) {
  if (!sound || !sound.bytes) return address;
  const kept = copies.get(id);
  if (kept && kept.ok && kept.sound === sound.src + sound.bytes && now - kept.at < LOOK_AGAIN) return kept.url;
  if (!looking.has(id)) {
    let timer = 0;
    const late = new Promise((_, no) => { timer = setTimeout(() => no(new Error("too slow")), wait); });
    looking.set(id, Promise.race([findCopy({ sound, address, fetchRange, playing: kept && kept.ok ? kept.url : "" }), late])
      .catch((e) => { console.warn("Couldn't compare the episode's sound with its transcript's", e); return { url: address, total: 0, times: null, ok: false }; })
      .then((c) => { copies.set(id, { ...c, sound: sound.src + sound.bytes, at: now }); byUrl.set(c.url, c.times); return c.url; })
      .finally(() => { clearTimeout(timer); looking.delete(id); }));
  }
  return looking.get(id);
}
/** The copy found for episode `id`, or null. */
export const copyOf = (id) => copies.get(id) || null;
/** Ask again at the next copyAddress (the one kept stopped answering). */
export const forgetCopy = (id) => { copies.delete(id); };

/** Put `url` into a player, with the times that go with it. */
export function setSource(media, url) {
  useTimes(media, byUrl.get(url) || null);
  media.src = url;
}

/**
 * Keep player `media` on a copy that goes with its transcript, for as long as it is open. The address given to one
 * listener runs out (after how long is the server's own affair) and then leads to another copy: when it stops answering,
 * and when playing starts again after LOOK_AGAIN, the copy is looked up afresh, and the player goes on where it was.
 * `address()`: the page's audioUrl for `id`. Gives the player `freshCopy()` (mediawait.js Try again). Returns a function
 * that stops it.
 */
export function keepCopy(media, id, address) {
  let stopped = false, tried = 0, busy = false;
  let current = (copies.get(id) || {}).url || "";
  const swap = async (force, wanted = false) => {
    if (busy || stopped) return;
    busy = true;
    try {
      const at = media.currentTime || 0, play = wanted || !media.paused;
      const url = await address();
      if (stopped || (!force && url === current)) return;
      current = url;
      setSource(media, url);
      media.addEventListener("loadedmetadata", () => {
        if (stopped) return;
        if (at > 0) media.currentTime = at;
        if (play) media.play().catch(() => {});
      }, { once: true });
      if (force) media.load();
    } finally { busy = false; }
  };
  const lost = () => {
    const c = copies.get(id);
    if (!c || !c.ok || !media.error || media.error.code === 1 || Date.now() - tried < 60000) return;
    tried = Date.now();
    forgetCopy(id);
    swap(true).catch(console.warn);
  };
  const check = () => {
    const c = copies.get(id);
    if (c && c.ok && Date.now() - c.at >= LOOK_AGAIN) swap(false).catch(console.warn);
  };
  if (copies.has(id)) media.freshCopy = (wanted) => { forgetCopy(id); return swap(true, wanted); };
  media.addEventListener("error", lost);
  media.addEventListener("play", check);
  return () => { stopped = true; media.removeEventListener("error", lost); media.removeEventListener("play", check); delete media.freshCopy; };
}
