// Transcription on the learner's own device (prototype local_stt; the owner, 2026-11-30: "Yes whisper inside the app,
// ... even larger turbo whisper model as long as it fixes transcription accuracy"). OpenAI's Whisper runs in the page
// (a worker: localstt-worker.js) through Transformers.js, so the phone app and the web app can write down speech with
// no key and no computer, and the voice never leaves the device. Measured 2026-11-30 (side-session notes,
// local-whisper-measurements.md): turbo is close to the desktop's large-v3 (Arabic 7-8% different, Spanish ~1%),
// small is four times further off for Arabic, base isn't usable for Arabic. fp16 and int8 builds gave nonsense on
// WebGPU there, so q4 is used on WebGPU and q8 without it.
// The model is downloaded only when the learner asks, its size said first, kept in the browser's cache, and removed
// from Settings → Listening & transcripts. Shared by the phone and the web app (the desktop has its own models).

const KEY_TIER = "localSttTier";    // localStorage: the tier downloaded on this device ("turbo", "small", ...)
const KEY_SPEED = "localSttSpeed";  // how many seconds of speech it writes down per second, measured on real use
const KEY_BROKEN = "localSttBroken"; // tiers whose build gave nonsense on this device (JSON list)
const KEY_ODD = "localSttOdd";       // how many results in a row looked like nonsense (two in a row: the build is broken here)
const RATE = 16000;
const W = (m) => `onnx-community/whisper-${m}_timestamped`;

/** The sizes on offer, best first. `mb` is the download, said before it starts. */
export const LOCAL_TIERS = {
  turbo: { name: "Best", model: W("large-v3-turbo"), device: "webgpu", dtype: { encoder_model: "q4", decoder_model_merged: "q4" }, mb: 759 },
  small: { name: "Better", model: W("small"), device: "webgpu", dtype: { encoder_model: "q4", decoder_model_merged: "q4" }, mb: 299 },
  "small-cpu": { name: "Better", model: W("small"), device: "wasm", dtype: { encoder_model: "q8", decoder_model_merged: "q8" }, mb: 249 },
  base: { name: "Fast", model: W("base"), device: "wasm", dtype: { encoder_model: "q8", decoder_model_merged: "q8" }, mb: 77 },
};
/** What each tier is next suggested as, when its build gives nonsense on this device. */
const NEXT = { turbo: "small", small: "small-cpu", "small-cpu": "base", base: "" };

/** Whisper's names for the languages Tamkeen teaches (Bisaya has none: the computer writes it, with its own model). */
const NAMES = { ar: "arabic", es: "spanish", fr: "french", de: "german", it: "italian", pt: "portuguese", ja: "japanese", zh: "chinese",
  ko: "korean", ru: "russian", hi: "hindi", th: "thai", fa: "persian", tl: "tagalog", ca: "catalan", en: "english" };
export const localLanguage = (lang) => NAMES[String(lang || "").split("-")[0]] || "";

const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, String(v)); } catch { /* storage off */ } };
const broken = () => { try { return JSON.parse(read(KEY_BROKEN) || "[]"); } catch { return []; } };

/** The tier downloaded on this device, or "". */
export const localTier = () => (LOCAL_TIERS[read(KEY_TIER)] ? read(KEY_TIER) : "");
/** Seconds of speech written down per second of work here (0 until measured on real use). */
export const localSpeed = () => Number(read(KEY_SPEED)) || 0;
/** Tiers whose build gave nonsense on this device (not offered again). */
export const localBroken = () => broken();

// ------------------------------------------------------------------ choosing a size (pure: tested)

/**
 * The size to suggest before anything is downloaded, accuracy first: Best where the device has WebGPU and room
 * (`memory`: navigator.deviceMemory, GB, capped at 8 by browsers; 0 when unknown); Better otherwise; Fast only for
 * a language other than Arabic on a device with neither (base writes half of Arabic wrong).
 */
export function suggestTier({ webgpu = false, memory = 0, lang = "" } = {}) {
  if (webgpu && (memory === 0 || memory >= 6)) return "turbo";
  if (webgpu) return "small";
  if (memory && memory < 3 && lang !== "ar") return "base";
  return "small-cpu";
}

/**
 * What Transcribe offers on a phone or in the web app (components/modeloffer.js): `main`, the size its button downloads,
 * and `smaller`, a quicker one for a slow connection ("" when there is none worth having). On a phone Best is never
 * the first offer: 759 MB is a lot of mobile data, and an iPhone doesn't say how much memory it has. Fast isn't offered
 * for Arabic (half its words come out wrong). `broken`: sizes that gave nonsense on this device.
 */
export function offerTiers({ webgpu = false, memory = 0, lang = "", phone = false, broken: bad = [] } = {}) {
  let main = suggestTier({ webgpu, memory, lang });
  if (phone && main === "turbo") main = "small";
  while (main && (bad.includes(main) || (lang === "ar" && main === "base"))) main = NEXT[main];
  let smaller = lang === "ar" ? (main === "turbo" ? "small" : "") : main && main !== "base" ? "base" : "";
  if (smaller && bad.includes(smaller)) smaller = "";
  return { main: main || "", smaller };
}

/** Does this transcript come from the learner's own computer (its model's label: app/jobs.py)? */
export const fromComputer = (model) => /^(faster-whisper|mlx)\b/.test(String(model || ""));

const KEY_COMPUTER = "tamkeenSttComputer";
/** "Send it to my computer" was chosen on this device (in Settings, or when Transcribe asked): not asked again. */
export const choseComputer = () => read(KEY_COMPUTER) === "1";
export const chooseComputer = (on) => write(KEY_COMPUTER, on ? "1" : null);

/**
 * Should Transcribe offer Tamkeen's own listener before it sends anything (phones and the web app)? Only when nothing
 * on this device can write it down and nobody chose otherwise: `on` a service with a key, `mode` Settings' choice,
 * `tier` the size downloaded here, `computer` a computer has written one of these before, `chose` the computer was chosen.
 */
export function offerNeeded({ lang = "", on = false, mode = "local", tier = "", computer = false, chose = false } = {}) {
  if (!localLanguage(lang) || on) return false;
  if (tier) return false;       // (it writes them here, or another way was chosen after the download)
  return !(computer || chose);
}

/** Why a download stopped, in plain words. `size`: the megabytes it needs. */
export function downloadProblem(e, { online = true, size = 0 } = {}) {
  const m = String((e && e.message) || e || "");
  if (!online || (e && e.offline)) return { kind: "offline" };
  if ((e && e.noRoom) || /quota|storage|disk|space/i.test(m)) return { kind: "room", size };
  if (/fetch|network|load failed|connection|timed? ?out|err_|\b(4|5)\d\d\b/i.test(m)) return { kind: "connection" };
  return { kind: "device" };
}

/**
 * After real use: `speed` seconds of speech per second of work. A tier too slow to keep up with a podcast or a
 * reply (under 0.8 times real time) suggests the next size down; "" when it is fine (or there is none below that
 * suits the language).
 */
export function slowerSuggestion(tier, speed, lang = "") {
  if (!speed || speed >= 0.8) return "";
  const down = { turbo: "small", small: "small-cpu", "small-cpu": lang === "ar" ? "" : "base", base: "" }[tier] || "";
  return down;
}

/** Does a result look like the nonsense a broken build gives (a character or two for many seconds of speech)? */
export function looksBroken(text, seconds) {
  const letters = String(text || "").replace(/[^\p{L}\p{N}]/gu, "").length;
  return seconds >= 4 && letters < Math.max(3, seconds * 0.5);
}

// ------------------------------------------------------------------ cutting long audio (pure: tested)

/**
 * Where to cut `x` (16 kHz samples) so that no piece is longer than 30 s: each piece ends at the quietest quarter
 * second between 20 and 29 s after it starts. Returns [[from, to], ...] sample positions.
 */
export function pieces(x, rate = RATE) {
  const out = [];
  let s = 0;
  while (x.length - s > 30 * rate) {
    let best = s + 29 * rate, low = Infinity;
    const step = rate / 20, win = rate / 4;
    for (let p = s + 20 * rate; p + win < s + 29 * rate; p += step) {
      let e = 0;
      for (let k = p; k < p + win; k += 4) e += x[k] * x[k];
      if (e < low) { low = e; best = p + win / 2; }
    }
    out.push([s, Math.round(best)]);
    s = Math.round(best);
  }
  out.push([s, x.length]);
  return out;
}

/** The pieces' words put together, each piece's times moved by where it starts (`from`, in seconds). */
export function stitch(results) {
  const words = [];
  for (const { from, words: list } of results) {
    for (const w of list || []) {
      if (!w.text) continue;
      words.push({ text: w.text, start: w.start == null ? null : Math.round((w.start + from) * 1000) / 1000, end: w.end == null ? null : Math.round((w.end + from) * 1000) / 1000 });
    }
  }
  return { text: words.map((w) => w.text).join(" ").replace(/\s+([,.!?،؟])/g, "$1").trim(), words };
}

// Word times come from where the model "looks" in the sound (its attention), matched to the words. Only the stretch
// that holds the piece's real sound should be looked at: Transformers.js 3.7.2 cuts it at `num_frames` (sound frames,
// 100 a second), but the attention has one place per two frames (1500 for 30 s), so it keeps twice the sound, the
// silence the piece is padded with included (Hugging Face's Python version halves it: num_frames // 2). On a piece
// shorter than about 17 s the silence wins and every word is timed at the piece's start + 30 s, after the audio ends
// (seen 2026-12-11 on DLI files: the last piece of each). Halved here, as the Python version does.
/** (Used by localstt-worker.js on the model it loads.) */
export function halveFrames(model) {
  const own = model && model._extract_token_timestamps;
  if (typeof own !== "function" || own.halved) return;
  const halved = function (out, heads, frames = null, precision = 0.02) {
    return own.call(this, out, heads, frames == null ? null : Math.max(1, Math.floor(frames / 2)), precision);
  };
  halved.halved = true;
  model._extract_token_timestamps = halved;
}

// ------------------------------------------------------------------ the worker

let worker = null, ready = "", readying = null, next = 1;
const waiting = new Map();
let onProgressNow = () => {};

/** The worker failed or was stopped by the browser (out of memory, or it couldn't start): every call waiting on it
 * gets the error instead of waiting for ever, and the next call starts a fresh worker. */
function workerLost(message) {
  const err = new Error(message || "Listening on this device stopped. Try again, or choose a smaller size in Settings.");
  for (const w of waiting.values()) { try { w.rej(err); } catch { /* gone */ } }
  waiting.clear();
  try { if (worker) worker.terminate(); } catch { /* gone */ }
  worker = null; ready = ""; readying = null;
}

/** Is tier `tier` loaded and ready in the worker now (so using it needs no waiting)? */
export const localLoaded = (tier = localTier()) => !!tier && ready === tier;
/** Stop what the model is doing now (Stop pressed, or a time limit passed): the work waiting on it fails with `message`
 * and the busy worker is ended, so a slow phone isn't kept busy in the background. The next use starts it afresh. */
export function stopLocal(message = "Stopped.") { if (worker) workerLost(message); }

function talk() {
  if (worker) return worker;
  worker = new Worker(new URL("./localstt-worker.js", import.meta.url), { type: "module" });
  worker.onerror = (e) => { if (e && e.preventDefault) e.preventDefault(); workerLost(); };
  worker.onmessageerror = () => workerLost();
  worker.onmessage = (e) => {
    const m = e.data || {};
    if (m.type === "progress") { onProgressNow(m.p, m.got); return; }
    if (m.type === "gpu") { const w = waiting.get("gpu"); waiting.delete("gpu"); if (w) w.res(!!m.ok); return; }
    if (m.type === "ready" || (m.type === "error" && m.id == null)) { const w = waiting.get("load"); waiting.delete("load"); if (w) (m.type === "ready" ? w.res() : w.rej(new Error(m.message))); return; }
    const w = waiting.get(m.id);
    if (!w) return;
    waiting.delete(m.id);
    if (m.type === "done") w.res(m); else w.rej(new Error(m.message || "Couldn't write it down."));
  };
  return worker;
}

/** Load tier `tier` (downloading it the first time; `onProgress(0..1, read)` follows the download). `read` is the share
 * of the whole model read so far: the first number is of the files met until then, which grows as more are met. */
export function loadTier(tier, onProgress = () => {}) {
  if (ready === tier) return Promise.resolve();
  if (LOCAL_TIERS[tier] && LOCAL_TIERS[tier].device === "webgpu") {
    // (a size made for fast graphics, in a browser that has none here: said plainly, not left to fail deep inside)
    return hasWebGpu().then((ok) => {
      if (!ok) throw Object.assign(new Error("This browser can't use fast graphics here, which this size needs. Choose Better (249 MB) in Settings → Listening & transcripts."), { noGpu: true });
      return loadWorker(tier, onProgress);
    });
  }
  return loadWorker(tier, onProgress);
}
function loadWorker(tier, onProgress) {
  if (readying && readying.tier === tier) return readying.p;
  onProgressNow = (p, got) => onProgress(p, (got || 0) / (LOCAL_TIERS[tier].mb * 1e6));
  const p = new Promise((res, rej) => { waiting.set("load", { res, rej }); talk().postMessage({ type: "load", tier: LOCAL_TIERS[tier] }); })
    .then(() => { ready = tier; readying = null; onProgress(1); }, (e) => { readying = null; throw e; });
  readying = { tier, p };
  return p;
}

/** Download tier `tier` and keep it on this device. */
export async function downloadTier(tier, onProgress) {
  await loadTier(tier, onProgress);
  const old = localTier();
  write(KEY_TIER, tier);
  write(KEY_SPEED, null);
  if (old && old !== tier && LOCAL_TIERS[old].model !== LOCAL_TIERS[tier].model) await forget(LOCAL_TIERS[old].model);
}

/** Remove the downloaded model from this device. */
export async function removeLocal() {
  const tier = localTier();
  write(KEY_TIER, null);
  write(KEY_SPEED, null);
  if (worker) { worker.terminate(); worker = null; ready = ""; readying = null; }
  if (tier) await forget(LOCAL_TIERS[tier].model);
}
/** Drop a model's files from the browser's cache (Transformers.js keeps them under "transformers-cache"). */
async function forget(model) {
  try {
    const cache = await caches.open("transformers-cache");
    for (const req of await cache.keys()) if (req.url.includes(`/${model}/`)) await cache.delete(req);
  } catch { /* no cache here */ }
}

/** Run one piece (at most 30 s of 16 kHz samples). */
// A piece is at most 30 s of sound: even the slowest device writes it in a few minutes. Past this, the worker is
// taken to be stuck (a browser that stalled it) and the work stops with a message rather than hanging.
const PIECE_LIMIT_MS = 8 * 60 * 1000;
function runPiece(audio, language) {
  const id = next++;
  return new Promise((res, rej) => {
    const timer = setTimeout(() => workerLost("Listening on this device took too long. Try again, or choose a smaller size in Settings."), PIECE_LIMIT_MS);
    waiting.set(id, { res: (v) => { clearTimeout(timer); res(v); }, rej: (e) => { clearTimeout(timer); rej(e); } });
    talk().postMessage({ type: "run", id, audio, language }, [audio.buffer]);
  });
}

/**
 * Write down `samples` (16 kHz mono) in language `lang` with the downloaded model: {text, words, seconds, took}.
 * `onPiece(done, all, seconds)` follows long audio (`seconds` of it written so far); `onStep` says what is being done
 * before that: "model" (loading it into memory, with the share read once known: 0-1), "starting" (all read, being made
 * ready) and "writing". A build that gives nonsense on this device is set aside (never downloaded
 * again here) and the learner asked to choose another size: nothing is downloaded without asking.
 */
export async function transcribeLocal(samples, lang, { onPiece = () => {}, onStep = () => {} } = {}) {
  let tier = localTier();
  if (!tier) throw new Error("No listening model on this device yet.");
  if (!localLoaded(tier)) {
    onStep("model");
    await loadTier(tier, (p, read) => { if (read) onStep(p >= 1 && read >= 0.9 ? "starting" : "model", Math.min(1, read)); });
  }
  onStep("writing");
  const t0 = performance.now();
  const cuts = pieces(samples);
  const results = [];
  for (let i = 0; i < cuts.length; i++) {
    const [a, b] = cuts[i];
    const out = await runPiece(samples.slice(a, b), localLanguage(lang));
    results.push({ from: a / RATE, words: out.words.length ? out.words : String(out.text || "").split(/\s+/).map((t) => ({ text: t, start: null, end: null })) });
    onPiece(i + 1, cuts.length, b / RATE);
  }
  const took = (performance.now() - t0) / 1000;
  const seconds = samples.length / RATE;
  const got = stitch(results);
  const odd = looksBroken(got.text, seconds) ? (Number(read(KEY_ODD)) || 0) + 1 : 0;
  write(KEY_ODD, odd || null);
  if (odd >= 2) {
    // (twice in a row: this build gives nonsense on this device's graphics. Set aside, and the next size suggested
    // in Settings; once could be a quiet or very short answer)
    write(KEY_ODD, null);
    write(KEY_BROKEN, JSON.stringify([...new Set([...broken(), tier])]));
    await removeLocal();
    throw Object.assign(new Error("This size doesn't work on this device. Choose another in Settings → Listening & transcripts."), { broken: tier, next: NEXT[tier] });
  }
  if (seconds >= 3) write(KEY_SPEED, Math.round((seconds / took) * 100) / 100);
  return { ...got, seconds, took };
}

/** A recording (a Blob from the microphone, or any audio file the browser can read) as 16 kHz mono samples. An offline
 * context at 16 kHz decodes straight to that rate (as cardaudio.js decodeToMono does at its own rate). */
export async function decodeTo16k(blob) {
  const data = await blob.arrayBuffer();
  const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const ctx = new Offline(1, 1, RATE);
  const sound = await new Promise((resolve, reject) => {
    const p = ctx.decodeAudioData(data, resolve, reject);
    if (p && p.then) p.then(resolve, reject);
  });
  const mono = new Float32Array(sound.length);
  for (let c = 0; c < sound.numberOfChannels; c++) {
    const ch = sound.getChannelData(c);
    for (let i = 0; i < ch.length; i++) mono[i] += ch[i] / sound.numberOfChannels;
  }
  if (sound.sampleRate === RATE) return mono;
  // (a browser that decoded at another rate: simple resampling)
  const ratio = sound.sampleRate / RATE, n = Math.floor(mono.length / ratio), out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = mono[Math.floor(i * ratio)];
  return out;
}

/** Does this device have WebGPU (for the size to suggest)? */
export async function hasWebGpu() {
  // Asked inside the worker, where the model runs: a browser can have WebGPU on the page but not in a worker.
  try {
    const answer = new Promise((res) => { waiting.set("gpu", { res, rej: () => res(false) }); talk().postMessage({ type: "gpu" }); });
    return await Promise.race([answer, new Promise((res) => setTimeout(() => res(false), 5000))]);
  } catch { return false; }
}

// ------------------------------------------------------------------ the transcript's shape (pure: tested)

/** The model label a transcript made here carries, as the desktop's ("faster-whisper:large-v3:cuda") and the
 * cloud's ("cloud:whisper-large-v3:groq") do: "device:whisper-large-v3-turbo:webgpu". */
export function localModelLabel(tier = localTier()) {
  const t = LOCAL_TIERS[tier];
  if (!t) return "device:whisper";
  return `device:whisper-${t.model.replace(/^onnx-community\/whisper-/, "").replace(/_timestamped$/, "")}:${t.device}`;
}

/**
 * Words with times (`stitch`) as sentences for the player and the transcript (stt.js toTranscript):
 * [{start, end, text, words}]. A sentence ends after . ? ! ؟ (and their CJK forms), at a pause of more than
 * 1.2 s, or after 30 words. `offset` (seconds) moves every time, for a piece cut from a longer file.
 */
export function wordsToSegments(words, offset = 0) {
  const r = (x) => Math.round(x * 1000) / 1000;
  const out = [];
  let cur = null, last = 0;
  for (const w of words || []) {
    const text = String(w.text || "").trim();
    if (!text) continue;
    const start = r((w.start == null ? last : w.start) + offset);
    const end = r(Math.max(start, (w.end == null ? (w.start == null ? last : w.start) : w.end) + offset));
    if (cur && (start - cur.end > 1.2 || cur.words.length >= 30)) { out.push(cur); cur = null; }
    if (!cur) cur = { start, end, text: "", words: [] };
    cur.words.push({ start, end, text });
    cur.end = end;
    cur.text = cur.text ? `${cur.text} ${text}` : text;
    last = end - offset;
    if (/[.?!؟。？！]["'»”)]*$/.test(text)) { out.push(cur); cur = null; }
  }
  if (cur) out.push(cur);
  return out;
}
