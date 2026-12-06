// Conversations on rails: the small "understanding" model (Tier 0; prototype conversations_v2). Shared by the desktop app,
// the phone and the web app: it runs inside the page, so a reply never leaves the device.
//
// multilingual-e5-small (MIT; about 120 MB, about 100 languages), downloaded only when the learner asks for it, through
// Transformers.js (Apache 2.0, web/vendor/transformers) and ONNX Runtime Web (MIT). It turns a sentence into a list of
// numbers ("embedding"); two sentences that mean the same thing get lists close together. rails.js matchIntent compares
// the learner's reply with each meaning's example answers. Without the model, rails.js matches by keywords alone.
// The model and the runtime's .wasm file are fetched from Hugging Face and jsDelivr the first time and kept in the
// browser's cache (the desktop app's page may connect anywhere but run scripts only from itself, so the scripts are
// vendored and only data is fetched).

const LIB = new URL("../vendor/transformers/transformers.min.js", import.meta.url).href;
const MJS = new URL("../vendor/transformers/ort-wasm-simd-threaded.jsep.mjs", import.meta.url).href;
const WASM = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2/dist/ort-wasm-simd-threaded.jsep.wasm";
export const MODEL = "Xenova/multilingual-e5-small";
export const MODEL_MB = 120;
const KEY = "railsModel"; // "1" once it has been downloaded on this device

let pipe = null;
let loading = null;
const vectors = new Map(); // sentence -> its embedding (Float32Array)

const read = () => { try { return localStorage.getItem(KEY) === "1"; } catch { return false; } };
/** Has the model been downloaded on this device (it then loads from the cache, with no network)? */
export const modelDownloaded = () => read();
/** Is the model loaded and ready now? */
export const modelReady = () => !!pipe;

/**
 * Load the model (downloading it the first time). `onProgress(0..1)` follows the download. Resolves when it is ready;
 * a second call while loading waits for the same load.
 */
export function loadModel(onProgress = () => {}) {
  if (pipe) return Promise.resolve(pipe);
  if (loading) return loading;
  loading = (async () => {
    const { pipeline, env } = await import(LIB);
    env.allowLocalModels = false;
    env.useBrowserCache = true;
    env.backends.onnx.wasm.wasmPaths = { mjs: MJS, wasm: WASM };
    env.backends.onnx.wasm.numThreads = 1; // (several threads need a cross-origin-isolated page)
    const sizes = new Map();
    pipe = await pipeline("feature-extraction", MODEL, {
      dtype: "q8", device: "wasm",
      progress_callback: (p) => {
        if (p && p.status === "progress" && p.total) {
          sizes.set(p.file, [p.loaded, p.total]);
          let got = 0, all = 0;
          for (const [a, b] of sizes.values()) { got += a; all += b; }
          onProgress(all ? got / all : 0);
        }
      },
    });
    try { localStorage.setItem(KEY, "1"); } catch { /* storage off */ }
    onProgress(1);
    return pipe;
  })().catch((e) => { loading = null; throw e; });
  return loading;
}

// (Arabic vowel marks and the stretching line are left out first: the scripts at Starter and Level 1 are written with
// full marks and learners type without them, and with them left in the model put the right meaning first only half the
// time on held-out Arabic replies; without them, 36 times in 40)
const unmarked = (s) => String(s).replace(/[ً-ٰٟـ]/g, "");
async function embed(text) {
  const key = unmarked(text);
  if (vectors.has(key)) return vectors.get(key);
  const out = await pipe(`query: ${key}`, { pooling: "mean", normalize: true });
  const v = out.data;
  vectors.set(key, v);
  return v;
}
const cosine = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };

/**
 * For rails.js matchIntent: how close the reply is to each intent's nearest example (0..1), or null when the model
 * isn't loaded.
 */
export function similarity() {
  if (!pipe) return null;
  return async (text, intents) => {
    const v = await embed(text);
    const out = [];
    for (const it of intents) {
      let best = 0;
      for (const ex of it.examples || []) best = Math.max(best, cosine(v, await embed(Array.isArray(ex) ? ex[0] : ex)));
      out.push(best);
    }
    return out;
  };
}

/** Work out the examples' embeddings ahead of time (a scenario's start), so the first reply is quick. */
export async function prepare(texts) {
  if (!pipe) return;
  for (const t of texts) await embed(t);
}
