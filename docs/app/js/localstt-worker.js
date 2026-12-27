// The worker that runs Whisper for localstt.js (prototype local_stt), off the page's own thread so the screen stays
// smooth while it listens. Transformers.js 3.7.2 (Apache 2.0, web/vendor/transformers) with ONNX Runtime Web (MIT);
// the models are OpenAI's Whisper (MIT) as ONNX from huggingface.co/onnx-community, kept in the browser's cache.
//   {type: "gpu"}                             -> {type: "gpu", ok}: can WebGPU be used here, in the worker?
//   {type: "load", tier}                      -> {type: "progress", p, got} ..., then {type: "ready"} or {type: "error"}
//   {type: "run", id, audio, language}        -> {type: "done", id, text, words: [{text, start, end}]} or {type: "error", id}
// `audio` is 16 kHz mono (a Float32Array, at most 30 s: localstt.js cuts longer audio first).

import { halveFrames } from "./localstt.js";

const LIB = new URL("../vendor/transformers/transformers.min.js", import.meta.url).href;
const MJS = new URL("../vendor/transformers/ort-wasm-simd-threaded.jsep.mjs", import.meta.url).href;
const WASM = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2/dist/ort-wasm-simd-threaded.jsep.wasm";

let pipe = null, loaded = "";

async function load(tier) {
  const key = JSON.stringify(tier);
  if (pipe && loaded === key) return;
  if (pipe) { try { await pipe.dispose(); } catch { /* gone */ } pipe = null; }
  const { pipeline, env } = await import(LIB);
  env.allowLocalModels = false;
  env.useBrowserCache = true;
  env.backends.onnx.wasm.wasmPaths = { mjs: MJS, wasm: WASM };
  env.backends.onnx.wasm.numThreads = 1; // (several threads need a cross-origin-isolated page)
  const sizes = new Map();
  pipe = await pipeline("automatic-speech-recognition", tier.model, {
    device: tier.device, dtype: tier.dtype,
    progress_callback: (p) => {
      if (p && p.status === "progress" && p.total) {
        sizes.set(p.file, [p.loaded, p.total]);
        let got = 0, all = 0;
        for (const [a, b] of sizes.values()) { got += a; all += b; }
        postMessage({ type: "progress", p: all ? got / all : 0, got });
      }
    },
  });
  halveFrames(pipe.model);
  loaded = key;
}

onmessage = async (e) => {
  const m = e.data || {};
  if (m.type === "gpu") {
    // (WebGPU here, in the worker: Safari and some phones have it on the page only)
    let ok = false;
    try { ok = !!(self.navigator && navigator.gpu && (await navigator.gpu.requestAdapter())); } catch { ok = false; }
    postMessage({ type: "gpu", ok });
    return;
  }
  if (m.type === "load") {
    try { await load(m.tier); postMessage({ type: "ready" }); } catch (err) { postMessage({ type: "error", message: String((err && err.message) || err) }); }
    return;
  }
  if (m.type === "run") {
    try {
      const out = await pipe(m.audio, { language: m.language || null, task: "transcribe", return_timestamps: "word" });
      const words = (out.chunks || []).map((c) => ({ text: String(c.text || "").trim(), start: c.timestamp ? c.timestamp[0] : null, end: c.timestamp ? c.timestamp[1] : null }));
      postMessage({ type: "done", id: m.id, text: String(out.text || "").trim(), words });
    } catch (err) { postMessage({ type: "error", id: m.id, message: String((err && err.message) || err) }); }
  }
};
