// "Transcribing 0%" for minutes (the owner, 2026-12-26: "It should indicate what it's doing, so that way the user isn't
// confused"). While nothing is measured yet the app names the step it is really on; then the percentage follows the
// sound written down, inside a piece too, and never goes back. The phone's and web app's own job
// (mobile/src/js/transcribe-service.js) is run here on a pretend MP3 with a pretend listening model.
import { test } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

// The phone's files and the shared ones sit in one folder in the built app; what needs a phone is stood in for.
const STUBS = {
  "store.js": `export const settings = globalThis.__settings, lib = globalThis.__lib, transcripts = { get: async () => undefined, put: async () => {} };
    export const kv = { get: async (k) => globalThis.__kv.get(k), set: async (k, v) => { globalThis.__kv.set(k, structuredClone(v)); } };
    export const now = () => Date.now() / 1000, saveLibrary = () => {}, saveSettingsPatch = async () => {};`,
  "sync.js": "export const driveFileId = async () => 'f', requestSync = () => {};",
  "drive.js": "export const drive = { get: async () => ({ size: 5 }), downloadBlob: async () => globalThis.__file };",
  "native.js": `export const isNative = false, NativeHttp = {}, finalUrl = (r, u) => u, webFetch = (...a) => globalThis.__fetch(...a);`,
  "prototype.js": "export const feature = () => true;",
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

const mem = new Map([["localSttTier", "small-cpu"]]);
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
globalThis.__settings = { stt_mode: "device", study_language: "es" };
globalThis.__lib = { episodes: [] };
globalThis.__kv = new Map();

// ---------- a pretend MP3 (128 kbit/s frames), its server, and its sound
const FRAME = 417, FRAME_SECONDS = 1152 / 44100;
function fakeMp3(seconds) {
  const n = Math.ceil(seconds / FRAME_SECONDS), out = new Uint8Array(n * FRAME);
  for (let i = 0; i < n; i++) { out.set([0xff, 0xfb, 0x90, 0x00], i * FRAME); out[i * FRAME + 4] = i % 251; }
  return out;
}
let mp3 = null;
globalThis.__fetch = async (url, { headers }) => {
  const [, a, b] = /bytes=(\d+)-(\d+)/.exec(headers.Range);
  const to = Math.min(mp3.length, Number(b) + 1), bytes = mp3.slice(Number(a), to);
  return { status: 206, arrayBuffer: async () => bytes.buffer, headers: new Headers({ "content-range": `bytes ${a}-${to - 1}/${mp3.length}`, "content-type": "audio/mpeg" }) };
};
class Sound { // an OfflineAudioContext: the frames' length in silence
  async decodeAudioData(data) {
    const length = Math.round((data.byteLength / FRAME) * FRAME_SECONDS * 16000);
    return { length, numberOfChannels: 1, sampleRate: 16000, getChannelData: () => new Float32Array(length) };
  }
}
globalThis.window = Object.assign(new EventTarget(), { OfflineAudioContext: Sound });

// ---------- a pretend listening model (the worker of localstt.js)
let failAt = 0, runs = 0, onRun = () => {};
globalThis.Worker = class {
  terminate() {}
  postMessage(m) {
    const say = (d) => setTimeout(() => this.onmessage({ data: d }));
    if (m.type === "load") {
      for (const mb of [1, 60, 100, 180, 249]) say({ type: "progress", p: mb === 1 ? 1 : mb / 249, got: mb * 1e6 }); // (a small file first: all of it)
      say({ type: "ready" });
    }
    if (m.type === "run") {
      runs++; onRun();
      if (failAt && runs === failAt) { say({ type: "error", id: m.id, message: "out of memory" }); return; }
      say({ type: "done", id: m.id, text: "", words: [{ text: "una frase entera de prueba.", start: 0, end: m.audio.length / 16000 }] });
    }
  }
};

const S = await import("../../mobile/src/js/transcribe-service.js");

// (the screens' words: library.js itself needs a page, so this part of it is taken alone; it touches nothing else)
const screens = read("web/js/pages/library.js");
const { statusInfo } = await import(`data:text/javascript,${encodeURIComponent(
  screens.slice(screens.indexOf("const STEPS = {"), screens.indexOf("const BUSY_MS")))}`);

/** Transcribe one episode; resolves to everything the screens were told. */
function run(ep, file = null) {
  __lib.episodes = [ep];
  const news = [];
  return new Promise((resolve) => {
    const off = S.onJob((e) => { news.push(e); if (["done", "failed", "new"].includes(e.status)) { off(); setTimeout(() => resolve(news), 5); } });
    S.enqueue([ep.uid], file ? { [ep.uid]: file } : {});
  });
}
const labels = (news) => news.map((e) => statusInfo(e).label).filter((l, i, all) => l !== all[i - 1]);
const percents = (news) => news.filter((e) => e.status === "transcribing").map((e) => e.progress);
const forward = (list) => assert.deepEqual(list, [...list].sort((a, b) => a - b), "never back");

test("a web MP3 in several pieces: each step in order, then a percentage that moves inside a piece, never back, never 100 early", async () => {
  mp3 = fakeMp3(600); // ten minutes: five pieces
  const news = await run({ uid: "a", audio_url: "https://x/a.mp3", duration: 600 });
  const seen = labels(news);
  assert.deepEqual(seen.slice(0, 8), ["Queued", "Downloading…", "Getting the audio ready…", "Loading the listening model…",
    "Loading the listening model… 24%", "Loading the listening model… 40%", "Loading the listening model… 72%", "Starting the listening model…"]);
  assert.equal(seen[8], "Transcribing the first part…");
  assert.match(seen[9], /^Transcribing [1-9]%$/);
  assert.equal(seen.at(-1), "Done");
  assert.ok(!seen.some((l) => /\b(0|100)%/.test(l)), seen.join(" | "));
  const p = percents(news);
  forward(p);
  assert.ok(Math.max(...p) <= 99);
  assert.ok(new Set(p.filter((x) => x > 0 && x < 20)).size >= 4, `inside the first two minutes: ${p}`);
  const last = news.at(-1);
  assert.deepEqual([last.status, last.step, last.step_share, last.waiting], ["done", null, 0, null]);
  assert.ok(news.some((e) => /^Writing 0:00–2:00 on this device/.test(e.waiting || "")));
  assert.ok(news.filter((e) => e.step === "model" || e.step === "audio").every((e) => e.progress > 0 || !e.waiting), "nothing is said to be written before it is");
});

test("a long recording under 1%, and one whose length isn't known, say no 0% and still move forward", async () => {
  mp3 = fakeMp3(600);
  const long = await run({ uid: "long", audio_url: "https://x/a.mp3", duration: 40 * 3600 });
  assert.ok(labels(long).includes("Transcribing"), "past the first part, still under 1%");
  assert.ok(!labels(long).some((l) => /\b0%/.test(l)));
  const news = await run({ uid: "b", audio_url: "https://x/a.mp3", duration: null }), p = percents(news);
  forward(p);
  assert.ok(new Set(p).size > 10 && p.at(-1) === 99, `by the file's size: ${p}`);
});

test("it stops in the middle: the step is gone; Retry carries on from its percentage", async () => {
  mp3 = fakeMp3(600);
  runs = 0; failAt = 15;
  const ep = { uid: "c", audio_url: "https://x/a.mp3", duration: 600 };
  const news = await run(ep);
  assert.deepEqual([news.at(-1).status, news.at(-1).step, news.at(-1).waiting], ["failed", null, null]);
  failAt = 0;
  const again = await run(ep);
  const first = again.find((e) => e.status === "transcribing");
  assert.ok(first.progress >= 39 && first.progress <= 41, `two pieces of five were done (${first.progress})`);
  forward(percents(again));
  assert.equal(again.at(-1).status, "done");
});

test("cancelled in the middle: no step stays behind", async () => {
  mp3 = fakeMp3(600);
  runs = 0;
  onRun = () => { if (runs === 3) S.cancel("d"); };
  const news = await run({ uid: "d", audio_url: "https://x/a.mp3", duration: 600 });
  onRun = () => {};
  assert.deepEqual([news.at(-1).status, news.at(-1).step, news.at(-1).waiting], ["new", null, null]);
  assert.equal(S.jobOf("d"), null);
});

test("a whole file (the learner's own): the audio first, no made-up 5%, then the share written", async () => {
  const file = new Blob([fakeMp3(200)]);
  const news = await run({ uid: "e", audio_url: "drive:e.m4a", duration: 200 }, file), p = percents(news);
  const seen = labels(news);
  assert.deepEqual(seen.slice(0, 3), ["Queued", "Getting the audio ready…", "Transcribing the first part…"]);
  forward(p);
  const started = news.findIndex((e) => e.step === "first");
  assert.ok(news.slice(0, started + 1).every((e) => e.progress === 0));
  assert.ok(p.some((x) => x > 5 && x < 20));
  assert.equal(news.at(-1).status, "done");
});

test("a cloud provider: the bar is what came back, not what was downloaded", async () => {
  Object.assign(__settings, { stt_mode: "cloud", stt_provider: "groq", stt_key_groq: "gsk_x" });
  globalThis.fetch = async () => ({ status: 200, headers: new Headers(), text: async () => JSON.stringify({ duration: 480,
    segments: Array.from({ length: 48 }, (_, i) => ({ start: i * 10, end: i * 10 + 10, text: "una frase entera de prueba" })) }) });
  mp3 = fakeMp3(1440); // a minute, then three pieces of up to eight
  const news = await run({ uid: "f", audio_url: "https://x/a.mp3", duration: 1440 });
  assert.equal(news.at(-1).status, "done", news.at(-1).error || "");
  assert.deepEqual(labels(news), ["Queued", "Downloading…", "Getting the audio ready…", "Transcribing the first part…",
    "Transcribing 4%", "Transcribing 37%", "Transcribing 70%", "Transcribing 99%", "Done"]); // (a short first piece: a minute)
  forward(percents(news));
  Object.assign(__settings, { stt_mode: "device" });
});

test("the label with and without a step", () => {
  const at = (ep) => statusInfo({ status: "transcribing", ...ep });
  assert.deepEqual(at({ progress: 0 }), { cls: "active", label: "Transcribing", busy: true });
  assert.deepEqual(at({ progress: 0.9, step: "first" }), { cls: "active", label: "Transcribing the first part…", busy: true });
  assert.deepEqual(at({ progress: 1, step: "first" }), { cls: "active", label: "Transcribing 1%", bar: 1 });
  assert.equal(at({ progress: 99.9 }).label, "Transcribing 99%", "100 only when it is done");
  assert.equal(at({ progress: 0, step: "something newer" }).label, "Transcribing", "a step this version doesn't know");
  assert.equal(at({ progress: 40, step: "model", step_share: 20 }).note, "Loading the listening model… 20%", "carrying on: said below the percentage");
  assert.equal(at({ progress: 40, waiting: "Writing 2:00–4:00 on this device" }).note, "Writing 2:00–4:00 on this device");
  assert.deepEqual(statusInfo({ status: "downloading", progress: 0 }), { cls: "active", label: "Downloading…", busy: true });
  assert.equal(statusInfo({ status: "downloading", progress: 12 }).label, "Downloading 12%");
  // the computer: loading its model while still queued; its two bars
  assert.deepEqual(statusInfo({ status: "queued", step: "model" }), { cls: "active", label: "Loading the listening model…", busy: true });
  assert.deepEqual(statusInfo({ status: "queued", for_computer: true }), { cls: "queued", label: "Waiting for your computer" });
  assert.deepEqual(at({ progress: 0, scan: 40 }), { cls: "active", label: "Scanning for speech", bar: 0, scan: 40 });
  assert.equal(at({ progress: 0, scan: 100, step: "first" }).label, "Transcribing the first part…");
  assert.equal(at({ progress: 30, scan: 100 }).label, "Transcribing");
  assert.equal(at({ progress: 30, scan: null }).label, "Transcribing 30%", "no scan");
  for (const status of ["done", "failed", "new"]) assert.ok(!statusInfo({ status, progress: 0, step: "first" }).busy, status);
});

test("the episode page and the Library card show the same things, the same way", () => {
  const lib = read("web/js/pages/library.js"), player = read("web/js/pages/player.js"), css = read("web/css/app.css");
  assert.match(player, /replaceChildren\(\.\.\.\[bars, progressNote\(ep, st\)\]/);
  assert.match(lib, /const note = progressNote\(ep, st\);/);
  assert.match(css, /prefers-reduced-motion: reduce\) \{ \.progress\.busy > i \{[^}]*animation: none/);
  assert.match(css, /\[dir="rtl"\] \.progress\.busy \{ --way: -1; \}/);
  assert.match(read("mobile/src/js/backend.js"), /step: job \? job\.step : null, step_share: job \? job\.step_share : 0/);
  // every step the code can name has its words
  const words = lib.match(/const STEPS = \{([\s\S]*?)\n\};/)[1];
  const py = read("app/jobs.py") + read("app/transcriber/cloud.py") + read("app/transcriber/mlx.py");
  for (const [, s] of py.matchAll(/(?:step=|on_step\()"(\w+)"/g)) assert.match(words, new RegExp(`\\b${s}:`));
  for (const [, s] of (read("mobile/src/js/transcribe-service.js") + read("web/js/sttjob.js") + read("web/js/localstt.js")).matchAll(/\b(?:step|onStep|doing)\("(\w+)"/g)) {
    if (s !== "writing") assert.match(words, new RegExp(`\\b${s}:`));
  }
});
