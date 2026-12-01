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
  assert.equal(PROTOTYPES.local_stt.released, false);
  const hs = read("mobile/src/js/hear-service.js");
  assert.match(hs, /feature\("local_stt"\) && !!localTier\(\) && \(!lang \|\| !!localLanguage\(lang\)\)/);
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
