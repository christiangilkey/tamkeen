// The phone's and web app's own transcribing (mobile/src/js/transcribe-service.js) with a podcast server that gives every
// download other adverts, and whose addresses run out (the owner, 2026-12-27: a section "not saying any of these words
// at all"). What is stored must come from one copy only, and say which, so the player can line it up (soundcopy.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

// The phone's files and the shared ones sit in one folder in the built app; what needs a phone is stood in for.
const STUBS = {
  "store.js": `export const settings = globalThis.__settings, lib = globalThis.__lib, transcripts = { get: async (k) => globalThis.__words.get(k), put: async (k, v) => { globalThis.__words.set(k, structuredClone(v)); } };
    export const kv = { get: async (k) => globalThis.__kv.get(k), set: async (k, v) => { globalThis.__kv.set(k, structuredClone(v)); } };
    export const now = () => Date.now() / 1000, saveLibrary = () => {}, saveSettingsPatch = async () => {};`,
  "sync.js": "export const driveFileId = async () => 'f', requestSync = () => {};",
  "drive.js": "export const drive = { get: async () => ({ size: 5 }), downloadBlob: async () => globalThis.__file };",
  "native.js": `export const isNative = false, NativeHttp = {}, finalUrl = (r, u) => r.at || u, webFetch = (...a) => globalThis.__fetch(...a);`,
  "prototype.js": "export const feature = () => false;",
};
register(`data:text/javascript,${encodeURIComponent(`
import { existsSync } from "node:fs";
const STUBS = ${JSON.stringify(STUBS)};
export async function resolve(spec, ctx, next) {
  if (!(ctx.parentURL || "").includes("/mobile/src/js/")) return next(spec, ctx);
  const name = spec.replace("./", "");
  if (STUBS[name]) return { url: "data:text/javascript," + encodeURIComponent(STUBS[name]), shortCircuit: true };
  const url = new URL(spec, ctx.parentURL);
  return next(existsSync(url) ? url.href : url.href.replace("/mobile/src/js/", "/web/js/"), ctx);
}`)}`);


const mem = new Map();
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
globalThis.window = new EventTarget();
globalThis.__settings = { stt_mode: "cloud", stt_provider: "groq", stt_key_groq: "gsk_x", study_language: "es" };
globalThis.__lib = { episodes: [], vocab: [] };
globalThis.__kv = new Map();
globalThis.__words = new Map();
console.warn = () => {};

// Copies of an episode: 128 kbit/s frames, each carrying the number of its place in the programme (or of its advert).
const FRAME = 384, SECONDS = 0.024;
function part(seconds, label) {
  const n = Math.round(seconds / SECONDS), out = new Uint8Array(n * FRAME);
  let x = label * 7919 + 13;
  for (let i = 0; i < out.length; i++) { x = (Math.imul(x, 1103515245) + 12345) & 0x7fffffff; out[i] = (x >> 16) & 255; }
  for (let i = 0; i < n; i++) { out.set([0xff, 0xfb, 0x94, 0x00], i * FRAME); out.set([label, i >> 8, i & 255], i * FRAME + 36); }
  return out;
}
const join = (...p) => { const out = new Uint8Array(p.reduce((n, x) => n + x.length, 0)); let at = 0; for (const x of p) { out.set(x, at); at += x.length; } return out; };
const one = part(600, 1), two = part(700, 2);
const A = join(part(30, 101), one, part(30, 102), two), B = join(part(60, 103), one, part(15, 104), two);

let sessions, turn, order, expireAt;
globalThis.__fetch = async (url, { headers }) => {
  const [, a, b] = /bytes=(\d+)-(\d+)/.exec(headers.Range);
  if (expireAt && Number(a) >= expireAt) { sessions.clear(); expireAt = 0; }
  if (!sessions.has(url)) { url = `https://cdn/media-session/${++turn}/ep.mp3`; sessions.set(url, order[Math.min(turn, order.length) - 1]); }
  const file = sessions.get(url), bytes = file.slice(Number(a), Math.min(file.length, Number(b) + 1));
  return { status: 206, at: url, arrayBuffer: async () => bytes.buffer, headers: new Headers({ "content-range": `bytes ${a}-${b}/${file.length}`, "content-type": "audio/mpeg" }) };
};
// The provider writes a line for every 10 seconds: which part of the episode was heard, and where in it.
let sent = [], failAfter = 0;
globalThis.fetch = async (url, { body }) => {
  const bytes = new Uint8Array(await body.get("file").arrayBuffer());
  if (failAfter && sent.length >= failAfter) return { status: 400, headers: new Headers(), text: async () => "{}" };
  sent.push(bytes.length / FRAME * SECONDS);
  const segments = [];
  for (let i = 0; i * FRAME < bytes.length; i += Math.round(9.6 / SECONDS)) {
    const at = i * FRAME;
    segments.push({ start: i * SECONDS, end: Math.min(i * SECONDS + 9.6, bytes.length / FRAME * SECONDS), text: `p${bytes[at + 36]} ${(bytes[at + 37] << 8) + bytes[at + 38]}` });
  }
  return { status: 200, headers: new Headers(), text: async () => JSON.stringify({ duration: bytes.length / FRAME * SECONDS, segments }) };
};

const S = await import("../../mobile/src/js/transcribe-service.js");
function run(ep) {
  if (!__lib.episodes.includes(ep)) __lib.episodes = [ep];
  const news = [];
  return new Promise((resolve) => {
    const off = S.onJob((e) => { news.push(e); if (["done", "failed", "new"].includes(e.status)) { off(); setTimeout(() => resolve(news), 5); } });
    S.enqueue([ep.uid]);
  });
}
const begin = (...copies) => { sessions = new Map(); turn = 0; order = copies; expireAt = 0; sent = []; failAfter = 0; };
const ep = (uid) => ({ uid, audio_url: "https://feed/ep.mp3", title: "Un episodio", duration: 1360 });
/** Every line of a transcript is where the copy it names has that very sound. */
function fits(words, file) {
  for (const [start, , text] of words.segments) {
    const i = Math.round(start / SECONDS) * FRAME, [p, k] = text.slice(1).split(" ").map(Number);
    assert.deepEqual([file[i + 36], (file[i + 37] << 8) + file[i + 38]], [p, k], `${text} at ${start}`);
  }
  const ends = words.segments.at(-1)[1];
  assert.ok(Math.abs(ends - file.length / FRAME * SECONDS) < 0.1, `to the end (${ends})`);
}

test("a transcript says which copy it was written from, with marks to find it by", async () => {
  begin(A);
  assert.equal((await run(ep("a"))).at(-1).status, "done");
  const words = __words.get("a");
  fits(words, A);
  assert.equal(words.sound.bytes, A.length);
  assert.equal(words.sound.src, "https://cdn/media-session/1/ep.mp3");
  assert.ok(words.sound.marks.length > 20000 && Math.abs(words.sound.seconds - 1360) < 0.1);
});

test("the address runs out part-way and leads to another copy: begun again, all from the new one, never half and half", async () => {
  begin(A, B);
  expireAt = 9e6;
  const news = await run(ep("b"));
  assert.equal(news.at(-1).status, "done", news.at(-1).error || "");
  fits(__words.get("b"), B);
  assert.equal(__words.get("b").sound.bytes, B.length);
  assert.equal(news.filter((e, i) => e.status === "downloading" && (news[i - 1] || {}).status !== "downloading").length, 2, "the bar starts over, as the work does");
});

test("stopped half-way, then Retry: the same copy is asked for again and carried on; when it is gone, all is done afresh", async () => {
  begin(A, B);
  failAfter = 2;
  assert.equal((await run(ep("c"))).at(-1).status, "failed");
  const done = sent.reduce((n, x) => n + x, 0);
  failAfter = 0; sent = [];
  assert.equal((await run(ep("c"))).at(-1).status, "done");
  fits(__words.get("c"), A);
  assert.ok(sent.reduce((n, x) => n + x, 0) <= 1360 - done + 30, "what was done isn't sent (and paid for) again");
  assert.equal(__words.get("c").sound.bytes, A.length);
  // (the marks of both tries together are those of one go)
  assert.equal(__words.get("c").sound.marks, __words.get("a").sound.marks);

  begin(A, B);
  failAfter = 2;
  await run(ep("d"));
  failAfter = 0; sessions.clear();
  assert.equal((await run(ep("d"))).at(-1).status, "done");
  fits(__words.get("d"), B);
});

test("transcribed again on the learner's say-so: failing keeps the words there were; done, the cards get the new times", async () => {
  begin(A, B);
  const e = Object.assign(ep("e"), {});
  await run(e);
  assert.ok(S.canRedo(e));
  assert.ok(!S.canRedo({ ...e, remote_audio: 1 }) && !S.canRedo({ ...e, audio_type: "video/youtube" }) && !S.canRedo({ ...e, transcript_rev: null }));
  const before = structuredClone(__words.get("e"));
  sessions.clear(); failAfter = 1; sent = [];
  const news = await new Promise((resolve) => { const all = []; const off = S.onJob((x) => { all.push(x); if (x.status === "done") { off(); resolve(all); } }); S.enqueue(["e"]); });
  assert.ok(news.some((x) => x.status === "failed" && x.title), "it says that it failed");
  assert.deepEqual(__words.get("e"), before);
  assert.equal(S.jobOf("e"), null);
  __lib.vocab = [];
  begin(B);
  __kv.clear();
  await run(e);
  fits(__words.get("e"), B);
});
