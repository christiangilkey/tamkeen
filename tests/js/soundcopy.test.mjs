// The words must go with the sound, whichever copy of the episode the podcast's server hands out (the owner, 2026-12-27:
// "the script was fine a second ago then i clicked refresh and now all of it is in a totally wrong spot"). A pretend
// server here gives every new listener a copy with other adverts, at an address that runs out, as the real one did.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SoundMarks, cleanSound, copyAddress, copyOf, crc32, findCopy, forgetCopy, keepCopy, setSource, soundOf } from "../../web/js/soundcopy.js";
import { Mp3Splitter } from "../../web/js/stt.js";
import { cardTimes } from "../../web/js/retimecards.js";

console.warn = () => {};
const FRAME = 384, SECONDS = 0.024; // 128 kbit/s, 48 kHz
/** `seconds` of made-up sound, always the same for the same `seed`. */
function sound(seconds, seed, header = [0xff, 0xfb, 0x94, 0x00]) {
  const n = Math.round(seconds / SECONDS), out = new Uint8Array(n * FRAME);
  let x = seed;
  for (let i = 0; i < out.length; i++) { x = (Math.imul(x, 1103515245) + 12345) & 0x7fffffff; out[i] = (x >> 16) & 255; }
  for (let i = 0; i < n; i++) out.set(header, i * FRAME);
  return out;
}
const join = (...parts) => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out; };

const one = sound(420, 1), two = sound(500, 2), three = sound(280, 3); // the programme, in three parts
const ad = (seconds, seed) => sound(seconds, seed + 1000);
const COPY = {
  a: join(ad(30, 1), one, ad(45, 2), two, ad(20, 3), three),
  b: join(one, ad(61, 4), two, ad(20, 3), three, ad(15, 5)),       // no advert first, a longer one in the middle, one at the end
  c: join(ad(30, 6), one, ad(12, 7), ad(33, 8), two, three),       // the last one gone
  d: join(ad(45, 2), one, ad(30, 1), two, ad(20, 3), three),       // as long as copy a, to the byte, with its adverts swapped
};

/** A server that forwards each new listener to an address of their own; a used-up address leads to the next copy. */
function server(order) {
  const s = { asked: 0, bytes: 0, sessions: new Map(), next: 0, order };
  const open = () => { const k = s.order[Math.min(s.next++, s.order.length - 1)]; const url = `https://cdn/media-session/${s.next}/ep.mp3`; s.sessions.set(url, COPY[k]); return url; };
  s.expire = () => s.sessions.clear();
  s.fetchRange = async (url, from, to) => {
    s.asked++;
    const at = s.sessions.has(url) ? url : open();
    const file = s.sessions.get(at), bytes = file.slice(from, Math.min(file.length, to + 1));
    s.bytes += bytes.length;
    return { status: 206, bytes, total: file.length, url: at };
  };
  return s;
}
/** What a transcription of `file` keeps. */
function heard(file, src = "https://cdn/media-session/0/ep.mp3") {
  const marks = new SoundMarks(), sp = new Mp3Splitter({ onFrame: marks.onFrame });
  for (let at = 0; at < file.length; at += 1e6) sp.push(file.subarray(at, at + 1e6));
  sp.finish();
  return cleanSound(JSON.parse(JSON.stringify(soundOf({ src, bytes: file.length, seconds: sp.total }, marks))));
}
/** An <audio>, as far as this goes: currentTime and duration on its prototype, as in a browser. */
class Media extends EventTarget {
  #at = 0; #file = null; #src = "";
  constructor(srv) { super(); this.srv = srv; this.paused = true; this.error = null; }
  get src() { return this.#src; }
  set src(url) { this.#src = url; this.#file = this.srv.sessions.get(url) || null; this.#at = 0; }
  get currentTime() { return this.#at; }
  set currentTime(t) { this.#at = t; }
  get duration() { return this.#file ? (this.#file.length / FRAME) * SECONDS : NaN; }
  load() { queueMicrotask(() => this.dispatchEvent(new Event("loadedmetadata"))); }
  play() { this.paused = false; return Promise.resolve(); }
  /** The sound really coming out: the frame at the player's own place in its file. */
  hears() { const i = Math.round(this.#at / SECONDS) * FRAME; return crc32(this.#file, i, i + FRAME); }
  raw(t) { this.#at = t; }
}
const frameAt = (file, t) => { const i = Math.round(t / SECONDS) * FRAME; return crc32(file, i, i + FRAME); };
/** Words of the programme in copy a (its adverts are 0-30, 450-495 and 995-1015). */
const WORDS = [30.24, 31.2, 200.4, 448.8, 495.24, 497.04, 700.08, 993.6, 1015.44, 1016.4, 1200, 1293.6];
function checkWords(media, why) {
  for (const t of WORDS) {
    media.currentTime = t;
    assert.equal(media.hears(), frameAt(COPY.a, t), `${why}: the word at ${t} s is what is heard`);
    assert.ok(Math.abs(media.currentTime - t) < 0.03, `${why}: and is the one lit up (${media.currentTime})`);
  }
}
let n = 0;
const open = async (srv, kept, id = `ep${++n}`) => {
  const media = new Media(srv);
  setSource(media, await copyAddress(id, { sound: kept, address: "https://feed/ep.mp3", fetchRange: srv.fetchRange }));
  return { media, id };
};

test("the owner's episode: transcribed, played, then reloaded with another copy each time: the words still match", async () => {
  const srv = server(["a", "b", "c", "d"]);
  const first = await srv.fetchRange("https://feed/ep.mp3", 0, 100);   // the copy it is transcribed from
  const kept = heard(COPY.a, first.url);
  srv.asked = 0;
  const { media } = await open(srv, kept);
  assert.equal(srv.asked, 1, "the same copy still answers: one small request");
  assert.equal(media.src, first.url);
  checkWords(media, "right after transcribing");
  // (what happened before the fix: the feed's own address, a new copy, and nothing said about it)
  assert.notEqual(frameAt(COPY.b, 700.08), frameAt(COPY.a, 700.08));

  for (const name of ["b", "c", "d"]) {        // each reload: a new page, the old address run out
    srv.expire(); srv.asked = 0; srv.bytes = 0;
    const page = await open(srv, kept);
    assert.equal(srv.sessions.get(page.media.src), COPY[name], "the copy that was looked at is the copy that plays");
    assert.equal(copyOf(page.id).ok, true);
    checkWords(page.media, `copy ${name}`);
    assert.ok(srv.asked <= 70 && srv.bytes < 2.2e6, `little is fetched for it (${srv.asked} requests, ${srv.bytes} bytes of ${COPY[name].length})`);
  }
});

test("while an advert the transcript hasn't got plays, the time stands still; it is never jumped over", async () => {
  const srv = server(["b"]);
  const { media } = await open(srv, heard(COPY.a));
  for (const p of [425, 440, 470, 479]) { media.raw(p); assert.ok(Math.abs(media.currentTime - 450) < 1.6, `${p}: ${media.currentTime}`); }
  let was = 0;
  for (let p = 0; p < 1290; p += 0.5) { media.raw(p); assert.ok(media.currentTime >= was - 1e-9, "never backwards"); was = media.currentTime; }
  // A line of the transcript's own advert, tapped: the advert this copy has in its place.
  media.currentTime = 470;
  delete media.currentTime;
  assert.ok(Math.abs(media.currentTime - 420) < 1.6, `the start of this copy's advert (${media.currentTime})`);
  assert.ok(Math.abs(copyOf(`ep${n}`).times.seconds - 1295) < 0.1, "as long as the transcript's sound");
});

test("on another device: the transcript's file brings what is needed, whatever address it was made from", async () => {
  const srv = server(["c"]);
  const { media } = await open(srv, heard(COPY.a, "")); // (the computer notes no address)
  checkWords(media, "another device");
});

test("an address that runs out while playing: the player goes on at the same word, in the new copy", async () => {
  const srv = server(["a", "b"]);
  const kept = heard(COPY.a, (await srv.fetchRange("https://feed/ep.mp3", 0, 100)).url);
  const { media, id } = await open(srv, kept);
  const stop = keepCopy(media, id, () => copyAddress(id, { sound: kept, address: "https://feed/ep.mp3", fetchRange: srv.fetchRange }));
  media.currentTime = 700.08;
  media.play();
  srv.expire();
  media.error = { code: 2 };
  const back = new Promise((r) => media.addEventListener("loadedmetadata", r, { once: true }));
  media.dispatchEvent(new Event("error"));
  await back;
  assert.equal(srv.sessions.get(media.src), COPY.b);
  assert.equal(media.hears(), frameAt(COPY.a, 700.08));
  assert.equal(media.paused, false);
  stop();
});

test("what can't be lined up says so, and nothing known or no answer plays as before", async () => {
  const other = server(["b"]);
  const vbr = heard(join(one, sound(60, 9, [0xff, 0xfb, 0x74, 0x00])));
  assert.equal(vbr.marks, "", "a file whose bit rate changes has no marks: a place in it says nothing about the time");
  const kept = { ...heard(COPY.a), marks: "" };
  assert.deepEqual([(await findCopy({ sound: kept, address: "https://feed/ep.mp3", fetchRange: other.fetchRange })).ok], [false]);
  COPY.x = sound(1295, 77); // another recording altogether
  assert.equal((await findCopy({ sound: heard(COPY.a), address: "https://feed/ep.mp3", fetchRange: server(["x"]).fetchRange })).times, null);
  assert.equal(await copyAddress("old", { sound: null, address: "https://feed/ep.mp3", fetchRange: null }), "https://feed/ep.mp3");
  const down = async () => { throw new TypeError("Failed to fetch"); };
  assert.equal(await copyAddress("off", { sound: kept, address: "https://feed/ep.mp3", fetchRange: down }), "https://feed/ep.mp3");
  assert.equal(copyOf("off").ok, false);
  forgetCopy("off");
  assert.equal(copyOf("off"), null);
});

test("any mix of adverts: the words stay right, and the clock never goes back", async () => {
  let x = 7;
  const any = (n) => { x = (Math.imul(x, 1103515245) + 12345) & 0x7fffffff; return (x >> 16) % n; };
  const parts = [one, two, three];
  // A copy: before each part and at the end, none to two adverts of 9.6 to 60 seconds; where each part begins, too.
  const make = () => {
    const list = [], starts = [];
    let at = 0;
    const adverts = () => { for (let k = any(3); k; k--) { const a = ad([9.6, 15, 30.24, 60][any(4)], 100 + any(1e6)); list.push(a); at += a.length; } };
    for (const p of parts) { adverts(); starts.push(at); list.push(p); at += p.length; }
    adverts();
    return { file: join(...list), starts };
  };
  for (let round = 0; round < 40; round++) {
    const a = make(), b = make();
    COPY.y = b.file;
    const { media, id } = await open(server(["y"]), heard(a.file));
    assert.ok(copyOf(id).ok, `round ${round}`);
    parts.forEach((p, k) => {
      for (const inside of [1.2, 2.4, 60, (p.length / FRAME) * SECONDS - 1.2]) { // (from about a second after an advert to a second before one)
        const t = (a.starts[k] / FRAME) * SECONDS + Math.round(inside / SECONDS) * SECONDS;
        media.currentTime = t;
        assert.equal(media.hears(), frameAt(a.file, t), `round ${round}, part ${k}, ${inside} s in`);
        assert.ok(Math.abs(media.currentTime - t) < 0.03);
      }
    });
    let was = 0;
    for (let q = 0; q < media.srv.sessions.get(media.src).length / FRAME * SECONDS; q += 0.3) { media.raw(q); assert.ok(media.currentTime >= was - 0.05, `round ${round}: back from ${was} to ${media.currentTime}`); was = media.currentTime; }
  }
});

test("music that repeats, or silence, just before an advert says nothing about its place: the words after it are still right", async () => {
  const beat = sound(2.4, 50), dull = join(...Array.from({ length: 50 }, () => beat)); // two minutes of the same bar
  COPY.e = join(ad(30, 1), one, dull, ad(45, 2), two);
  COPY.f = join(one, dull, ad(61, 4), two);
  const { media } = await open(server(["f"]), heard(COPY.e));
  for (const t of [30.24, 200.4, 448.8, 460.08, 616.08, 800.16, 1100.16]) {
    media.currentTime = t;
    assert.equal(media.hears(), frameAt(COPY.e, t), `the word at ${t} s`);
  }
});

test("the computer makes the same marks (tests/fixtures/soundcopy.json, tests/test_soundcopy.py)", () => {
  const f = JSON.parse(readFileSync(new URL("../fixtures/soundcopy.json", import.meta.url), "utf8"));
  assert.deepEqual(heard(sound(f.seconds, f.seed), ""), f.sound);
});

test("cards saved from an episode get its new times when it is transcribed again", () => {
  const text = "hola qué tal estamos hoy aquí hola qué tal estamos mañana".split(" ");
  const words = { text, start: text.map((_, i) => 100 + i), end: text.map((_, i) => 100.8 + i) };
  const card = { text: "tal", sentence: "¡Hola! ¿Qué ⟦tal⟧ estamos mañana?", start: 62, end: 62.8, sent_start: 60, sent_end: 65 };
  assert.deepEqual(cardTimes(card, words), { start: 108, end: 108.8, sent_start: 106, sent_end: 110.8 });
  assert.equal(cardTimes({ ...card, sentence: "Otra frase muy distinta" }, words), null);
  assert.equal(cardTimes({ ...card, start: null }, words), null);
});
