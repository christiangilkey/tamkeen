// Listening on this device (web/js/localstt.js, prototype local_stt): the size suggested, a slow device told of a
// smaller size, nonsense from a broken build caught, long audio cut at quiet points and put back together with the
// right times, and the phone's hear-service only using the model once it is downloaded.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const mem = new Map();
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
const L = await import("../../web/js/localstt.js");
const { PROTOTYPES } = await import("../../web/js/prototype.js");
const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("accuracy first: Best (turbo) wherever there is WebGPU and room; never Fast for Arabic", () => {
  assert.equal(L.suggestTier({ webgpu: true, memory: 8, lang: "ar" }), "turbo");
  assert.equal(L.suggestTier({ webgpu: true, memory: 0, lang: "es" }), "turbo", "memory unknown (Safari, Firefox): still Best");
  assert.equal(L.suggestTier({ webgpu: true, memory: 4, lang: "ar" }), "small");
  assert.equal(L.suggestTier({ webgpu: false, memory: 8, lang: "ar" }), "small-cpu");
  assert.equal(L.suggestTier({ webgpu: false, memory: 2, lang: "es" }), "base");
  assert.equal(L.suggestTier({ webgpu: false, memory: 2, lang: "ar" }), "small-cpu");
  assert.deepEqual(Object.fromEntries(Object.entries(L.LOCAL_TIERS).map(([k, v]) => [k, v.mb])), { turbo: 759, small: 299, "small-cpu": 249, base: 77 });
  for (const tier of Object.values(L.LOCAL_TIERS)) {
    assert.match(tier.model, /^onnx-community\/whisper-.+_timestamped$/, "the word-timing builds");
    assert.ok(!/16/.test(JSON.stringify(tier.dtype)), "no fp16 / q4f16: they gave nonsense on WebGPU");
  }
});

test("a slow device is told of the next size down (not Fast for Arabic)", () => {
  assert.equal(L.slowerSuggestion("turbo", 0.5, "ar"), "small");
  assert.equal(L.slowerSuggestion("turbo", 1.2, "ar"), "");
  assert.equal(L.slowerSuggestion("small-cpu", 0.4, "ar"), "");
  assert.equal(L.slowerSuggestion("small-cpu", 0.4, "es"), "base");
  assert.equal(L.slowerSuggestion("turbo", 0, "es"), "", "not measured yet");
});

test("nonsense from a broken build is caught; a short or real answer is not", () => {
  assert.ok(L.looksBroken("و", 10));
  assert.ok(L.looksBroken("¿", 7));
  assert.ok(!L.looksBroken("الوعي بالذات هو قدرتنا على ملاحظة أفكارنا", 10));
  assert.ok(!L.looksBroken("sí", 1.5), "a short answer can be short");
});

test("long audio is cut at the quietest moment between 20 and 29 seconds, and no piece is over 30 s", () => {
  const rate = 16000, x = new Float32Array(rate * 75).map((_, i) => 0.3 * Math.sin(i / 7));
  for (let i = rate * 24; i < rate * 24.5; i++) x[i] = 0; // a pause at 24 s
  const cuts = L.pieces(x, rate);
  assert.ok(Math.abs(cuts[0][1] / rate - 24.25) < 0.3, `cut at the pause: ${cuts[0][1] / rate}`);
  for (const [a, b] of cuts) assert.ok(b - a <= 30 * rate);
  assert.equal(cuts[cuts.length - 1][1], x.length);
  assert.deepEqual(L.pieces(new Float32Array(rate * 10), rate), [[0, rate * 10]]);
});

test("the pieces' words come back with times from the start of the whole recording", () => {
  const got = L.stitch([{ from: 0, words: [{ text: "Hola", start: 0.2, end: 0.5 }, { text: ",", start: 0.5, end: 0.5 }] },
    { from: 24.25, words: [{ text: "amigo", start: 0.1, end: 0.6 }, { text: "", start: 1, end: 1 }] }]);
  assert.deepEqual(got.words.map((w) => [w.text, w.start]), [["Hola", 0.2], [",", 0.5], ["amigo", 24.35]]);
  assert.equal(got.text, "Hola, amigo");
});

test("Whisper's names for the languages; Bisaya has none (the computer writes it)", () => {
  assert.equal(L.localLanguage("ar"), "arabic");
  assert.equal(L.localLanguage("es"), "spanish");
  assert.equal(L.localLanguage("tl"), "tagalog");
  assert.equal(L.localLanguage("ceb"), "");
});

test("a prototype, and the phone's hearing uses the model only once downloaded and for a language it knows", () => {
  assert.equal(PROTOTYPES.local_stt.released, true);
  const hs = read("mobile/src/js/hear-service.js");
  assert.match(hs, /if \(!feature\("local_stt"\) \|\| !localTier\(\) \|\| \(lang && !localLanguage\(lang\)\)\) return false;/);
  assert.match(hs, /return cfg\.mode !== "cloud" \|\| !cfg\.key;/, "a spoken answer: the model unless the cloud is chosen (with a key)");
  assert.equal(L.localTier(), "");
  mem.set("localSttTier", "turbo");
  assert.equal(L.localTier(), "turbo");
  mem.set("localSttTier", "made-up");
  assert.equal(L.localTier(), "", "an unknown tier counts as nothing downloaded");
  // nothing downloads without the learner pressing the button that says its size
  const panel = read("web/js/components/localsttpanel.js");
  assert.match(panel, /Download \{0\}/);
  assert.match(panel, /LOCAL_TIERS\[x\]\.mb/);
  const lib = read("web/js/localstt.js");
  assert.ok(!/write\(KEY_TIER, NEXT/.test(lib), "a broken build never switches to another download by itself");
});

test("the phone and web builds carry the files", () => {
  const b = read("mobile/scripts/build-www.mjs");
  for (const f of ["js/localstt.js", "js/localstt-worker.js", "js/components/localsttpanel.js", "js/livehear.js"]) assert.ok(b.includes(`"${f}"`), f);
});

test("words become sentences: ending punctuation, a long pause or 30 words; times moved for a piece of a long file", () => {
  const w = (text, start, end) => ({ text, start, end });
  const segs = L.wordsToSegments([w("Hola", 0, 0.4), w("amigo.", 0.5, 1), w("¿Qué", 1.2, 1.4), w("tal?", 1.5, 1.8), w("Bien", 4, 4.3), w("gracias", 4.4, 5)], 120);
  assert.deepEqual(segs.map((s) => [s.text, s.start, s.end]), [["Hola amigo.", 120, 121], ["¿Qué tal?", 121.2, 121.8], ["Bien gracias", 124, 125]]);
  assert.equal(segs[0].words[1].start, 120.5);
  const ar = L.wordsToSegments([w("كيف", 0, 0.3), w("حالك؟", 0.4, 0.9), w("بخير", 1, 1.4)]);
  assert.deepEqual(ar.map((s) => s.text), ["كيف حالك؟", "بخير"]);
  const many = L.wordsToSegments(Array.from({ length: 65 }, (_, i) => w(`w${i}`, i * 0.3, i * 0.3 + 0.2)));
  assert.deepEqual(many.map((s) => s.words.length), [30, 30, 5]);
  const gaps = L.wordsToSegments([w("a", 0, 0.2), w("b", null, null), w("c", 0.5, 0.7)]);
  assert.deepEqual(gaps[0].words.map((x) => x.start), [0, 0.2, 0.5], "a word without times takes the one before's end");
});

test("a transcript made here says so, as the desktop's and the cloud's do", () => {
  assert.equal(L.localModelLabel("turbo"), "device:whisper-large-v3-turbo:webgpu");
  assert.equal(L.localModelLabel("small-cpu"), "device:whisper-small:wasm");
  assert.equal(L.localModelLabel("nothing"), "device:whisper");
});

test("episodes, own files and reels go to the device when its model is there, and pick up after a reload", () => {
  const ts = read("mobile/src/js/transcribe-service.js");
  assert.match(ts, /export const localOn = \(lang = settings\.study_language \|\| "ar"\) => feature\("local_stt"\) && sttConfig\(settings\)\.mode === "device"/,
    "episodes go to the device only when This device is the choice");
  assert.match(ts, /const here = localOn\(language\);/);
  assert.match(ts, /here \? localModelLabel\(\) : sttModelLabel\(cfg\)/, "the transcript says how it was made");
  assert.match(ts, /streamMp3\(\{ first, fetchRange, hear, keep, saved, job, ctx, pieceSeconds: LOCAL_PIECE_SECONDS, measured: true \}\)/, "two minutes at a time, each kept");
  assert.match(ts, /export async function resumeLocal\(\)/);
  assert.match(read("mobile/src/js/app.js"), /keepDeviceChoice\(\)\.then\(resumeLocal\)\.catch/);
  const be = read("mobile/src/js/backend.js");
  assert.ok(!be.includes("cloud.cloudOn()"), "the backend asks whether this device transcribes at all (hereOn)");
  const reels = read("mobile/src/js/reels-phone.js");
  assert.match(reels, /if \(localOn\(study0\)\)/);
  assert.match(reels, /model: localModelLabel\(\)/);
  assert.match(read("web/js/pages/library.js"), /if \(device && mode === "device" && localTier\(\) && localLanguage\(studyLanguage\(\)\)\) return null;/);
});

test("nothing hangs (Safari and browsers without fast graphics): WebGPU asked in the worker, a lost worker answers everyone", () => {
  const lib = read("web/js/localstt.js");
  const worker = read("web/js/localstt-worker.js");
  assert.match(worker, /m\.type === "gpu"/, "the worker says whether WebGPU works where the model runs");
  assert.match(lib, /worker\.onerror = /);
  assert.match(lib, /function workerLost\(/);
  assert.match(lib, /PIECE_LIMIT_MS/, "a stalled piece stops with a message");
  assert.match(lib, /noGpu: true/, "a graphics-only size in a browser without them is refused plainly");
  assert.ok(!/new AudioContext/.test(lib), "decoding needs no user gesture (an offline context only)");
  const panel = read("web/js/components/localsttpanel.js");
  assert.match(panel, /webgpu \? \["turbo", "small"\] : \["small-cpu"\]/, "Best is offered only where it can run");
});

test("Safari's 7-day limit is said only in Safari's tab (not other browsers, not an app added to the Dock)", async () => {
  const { safariEvicts } = await import("../../web/js/components/localsttpanel.js");
  const safariMac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 15_6) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15";
  const safariIphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1";
  const chromeMac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Safari/537.36";
  const chromeIphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/141.0 Mobile/15E148 Safari/604.1";
  assert.ok(safariEvicts(safariMac, true, false));
  assert.ok(safariEvicts(safariIphone, true, false));
  assert.ok(!safariEvicts(safariMac, true, true), "added to the Dock: its files stay");
  assert.ok(!safariEvicts(safariMac, false, false), "not the web app (the iPhone app)");
  assert.ok(!safariEvicts(chromeMac, true, false));
  assert.ok(!safariEvicts(chromeIphone, true, false));
});

test("three equal choices on the phone and in the web app; the choice decides the route, and a fallback says why", async () => {
  const { sttConfig } = await import("../../web/js/stt.js");
  assert.equal(sttConfig({ stt_mode: "device" }).mode, "device");
  assert.equal(sttConfig({ stt_mode: "device" }).on, false, "the cloud isn't in use");
  assert.equal(sttConfig({ stt_mode: "local" }).mode, "local");
  assert.equal(sttConfig({ stt_mode: "cloud", stt_key_groq: "gsk_x" }).mode, "cloud");
  assert.equal(sttConfig({}).mode, "local");
  const setup = read("web/js/components/sttsetup.js");
  assert.match(setup, /const three = phone && feature\("local_stt"\);/, "the computer keeps its two");
  assert.match(setup, /value="device"/);
  assert.match(setup, /Queue for my computer/);
  assert.match(setup, /For a weaker phone or tablet: sent to your computer running Tamkeen, written there and synced back later\./);
  assert.match(setup, /writes everything that needs a transcript/);
  assert.match(setup, /if \(three\) \$\("#stt-device"\)\.hidden = cfg\.mode !== "device";/, "the sizes show under This device while it is chosen");
  const ts = read("mobile/src/js/transcribe-service.js");
  assert.match(ts, /export function deviceWhyNot\(/);
  assert.match(ts, /new LeaveToComputer\(TOO_BIG_HERE\)/);
  assert.match(ts, /new LeaveToComputer\("This file's sound couldn't be read on this device, so your computer will transcribe it\."\)/);
  assert.match(read("mobile/src/js/backend.js"), /note: cloud\.deviceWhyNot\(\) \|\| "Your computer will transcribe these the next time it syncs\."/);
  assert.match(ts, /export async function keepDeviceChoice\(\)/, "a v0.84 device with the model keeps using it");
  assert.match(read("web/css/app.css"), /\.stt-who\.three \{ grid-template-columns: repeat\(3/);
});
