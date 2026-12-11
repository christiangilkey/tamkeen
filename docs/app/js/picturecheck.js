// The on-device picture checker (prototype "picture_check"; the owner, 2026-12-10: "Yes, as a prototype"): the
// content filter's last layer (picturesafe.js has the others: the sites' safe setting, collections left out, the word
// lists). It looks at a picture itself, so it also catches an explicit picture whose title and tags are innocent.
//
//   - The model: nsfwjs's MobileNetV2Mid (MIT, Infinite Red; 4.3 MB: its small 2.6 MB one wrongly caught a doctor
//     giving a child an injection and plucked chickens at a market), run by TensorFlow.js (Apache-2.0) on the phone's
//     graphics chip (WebGL), else on its processor. Both in web/js/vendor/picturecheck (tools/build_picturecheck.mjs).
//     Everything runs on the device: no picture is sent anywhere.
//   - Loaded only when a picture from Openverse or Commons is about to be shown or saved (the picker's pictures,
//     saving one, a card's picture shown for the first time on this device), never when the app starts, and let go
//     again after IDLE_MS without a picture to check (it holds about 17 MB of weights while loaded).
//   - What it says of a picture is kept on the device (KEPT), so a card's picture is checked once, not every review.
//   - Your own pictures aren't checked (as the word lists don't check them): you chose them yourself.
//   - If it can't run on a device (no WebGL, an old browser), pictures show as they would without it: the other layers
//     still apply. Without WebGL it isn't run at all: on the processor alone a picture took 6 s on a phone-speed
//     processor, with the screen frozen meanwhile (WebGL: 40-50 ms).
// No screen code here: the tests run unsafeScores, verdicts and the rules without a browser.

import { feature } from "./prototype.js";

export const checkOn = () => feature("picture_filter") && feature("picture_check");
export const SIZE = 224;                     // the model looks at pictures 224 x 224
export const KINDS = ["drawing", "hentai", "neutral", "porn", "sexy"];  // its five answers, in its order
// When a picture is caught (scores add up to 1). Set from 118 ordinary card pictures from Commons (people, beaches,
// bodybuilders, statues, food, animals, drawings: HANDOFF "Card pictures: the on-device checker"): at 0.6 one of them
// is caught (a close-up of a baby's kiss, 0.79), the sunbather and the bodybuilder (0.53, 0.54) are not.
export const EXPLICIT_AT = 0.6;              // porn + hentai
export const SEXY_AT = 0.8;                  // sexy alone (lingerie, nudity the model doesn't call porn)
export const IDLE_MS = 60000;
const KEPT = "tk_pic_checked";
const KEPT_MAX = 3000;

/** Why the model's scores `s` ({drawing, hentai, neutral, porn, sexy}) mean the picture isn't shown: "" if it may be. */
export function unsafeScores(s) {
  if (!s) return "";
  const explicit = (s.porn || 0) + (s.hentai || 0);
  if (explicit >= EXPLICIT_AT) return "explicit";
  if ((s.sexy || 0) >= SEXY_AT) return "sexy";
  return "";
}

// ---------------------------------------------------------------- what was found, kept on the device

const store = () => { try { return localStorage; } catch { return null; } };
let kept = null;
function keptMap() {
  if (kept) return kept;
  kept = new Map();
  try {
    const raw = JSON.parse((store() && store().getItem(KEPT)) || "[]");
    if (Array.isArray(raw)) for (const [k, v] of raw) if (typeof k === "string") kept.set(k, v ? 1 : 0);
  } catch { /* start again */ }
  return kept;
}
function saveKept() {
  const m = keptMap();
  while (m.size > KEPT_MAX) m.delete(m.keys().next().value);  // (the oldest go first)
  try { if (store()) store().setItem(KEPT, JSON.stringify([...m])); } catch { /* full: kept in memory */ }
}
/** The key a card's picture is kept under: its card and picture version. */
export const keyOf = (uid, meta) => (uid && meta && meta.v ? `${uid}_${meta.v}` : "");
/** What was found of picture `key` before: true caught, false fine, null not checked yet. */
export function verdict(key) {
  const m = keptMap();
  return key && m.has(key) ? m.get(key) === 1 : null;
}
export function remember(key, unsafe) {
  if (!key) return;
  const m = keptMap();
  m.delete(key);
  m.set(key, unsafe ? 1 : 0);
  saveKept();
}
/** For the tests. */
export function _forget() { kept = null; try { if (store()) store().removeItem(KEPT); } catch { /* none */ } }

// ---------------------------------------------------------------- the model

let loading = null;   // Promise<{tf, model}>
let idle = null;
let queue = Promise.resolve();
export const stats = { loads: 0, loadMs: 0, checks: 0, lastMs: 0, backend: "" };

/** TensorFlow.js and the model, loaded once (and again after being let go): on the graphics chip, else not at all
 * (`backend` "cpu" runs it on the processor, for measuring only). */
export function loadChecker({ backend = "webgl" } = {}) {
  if (loading) return loading;
  loading = (async () => {
    const started = performance.now();
    const base = new URL("./vendor/picturecheck/", import.meta.url);
    const [{ tf, loadLayersModel, loadGraphModel }, json, weights] = await Promise.all([
      import("./vendor/picturecheck/tf.min.js"),
      fetch(new URL("model.json", base)).then((r) => { if (!r.ok) throw new Error(`model.json: HTTP ${r.status}`); return r.json(); }),
      fetch(new URL("model.bin", base)).then((r) => { if (!r.ok) throw new Error(`model.bin: HTTP ${r.status}`); return r.arrayBuffer(); }),
    ]);
    tf.env().set("PROD", true);
    let ok = false;
    if (backend === "webgl") try { ok = await tf.setBackend("webgl"); } catch { ok = false; }
    if (!ok && backend === "webgl") throw new Error("No WebGL here: pictures aren't checked on this device.");
    if (!ok) await tf.setBackend("cpu");
    await tf.ready();
    const artifacts = tf.io.fromMemory({ modelTopology: json.modelTopology, weightSpecs: json.weightsManifest[0].weights, weightData: weights });
    const model = await (json.format === "graph-model" ? loadGraphModel : loadLayersModel)(artifacts);
    // (the first run makes the graphics chip's programs: done now, so the first picture isn't the slow one)
    const warm = tf.tidy(() => model.predict(tf.zeros([1, SIZE, SIZE, 3])));
    await warm.data();
    warm.dispose();
    stats.loads++;
    stats.loadMs = Math.round(performance.now() - started);
    stats.backend = tf.getBackend();
    return { tf, model };
  })();
  loading.catch(() => { loading = null; });
  return loading;
}

/** Let the model go (it holds memory on the graphics chip); loaded again when next needed. */
export async function unloadChecker() {
  const was = loading;
  loading = null;
  if (idle) { clearTimeout(idle); idle = null; }
  if (!was) return;
  try {
    const { tf, model } = await was;
    model.dispose();
    try { tf.engine().reset(); } catch { /* only the model then */ }
  } catch { /* never loaded */ }
}
function stayAwhile() {
  if (idle) clearTimeout(idle);
  idle = setTimeout(() => { idle = null; unloadChecker(); }, IDLE_MS);
  if (idle && typeof idle.unref === "function") idle.unref();
}

/** The model's scores for picture `source` (an ImageBitmap, <img>, canvas or ImageData). */
async function scoresOf(source) {
  const { tf, model } = await loadChecker();
  const started = performance.now();
  const out = tf.tidy(() => {
    // (as nsfwjs: pixels 0-1, made 224 x 224; the bundle has no chained ops, so tf.div(x) rather than x.div())
    const img = tf.div(tf.cast(tf.browser.fromPixels(source), "float32"), 255);
    const sized = img.shape[0] === SIZE && img.shape[1] === SIZE ? img : tf.image.resizeBilinear(img, [SIZE, SIZE], true);
    return model.predict(tf.reshape(sized, [1, SIZE, SIZE, 3]));
  });
  const values = await out.data();
  out.dispose();
  stats.checks++;
  stats.lastMs = Math.round(performance.now() - started);
  return Object.fromEntries(KINDS.map((k, i) => [k, values[i]]));
}

/** A Blob (or an address on this device) as something the model can read. */
async function readable(picture) {
  if (typeof Blob !== "undefined" && picture instanceof Blob) {
    if (typeof createImageBitmap === "function") return createImageBitmap(picture);
    picture = URL.createObjectURL(picture);
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("The picture can't be opened."));
    img.src = picture;
  });
}

/**
 * Check `picture` (a Blob, or an address the page may read: the app's own, a blob: one). Pictures are checked one at
 * a time. Returns {unsafe, why, scores, ms}; {unsafe: false, failed: true} when the checker can't run here.
 */
export function checkPicture(picture) {
  const job = queue.then(async () => {
    let source = null;
    try {
      source = await readable(picture);
      const scores = await scoresOf(source);
      const why = unsafeScores(scores);
      return { unsafe: !!why, why, scores, ms: stats.lastMs };
    } catch (e) {
      return { unsafe: false, why: "", scores: null, failed: true, error: String((e && e.message) || e) };
    } finally {
      if (source && typeof source.close === "function") source.close();
      stayAwhile();
    }
  });
  queue = job.catch(() => {});
  return job;
}

/** Check a card's picture once: what was found before, else the model (and kept). True when it mustn't be shown. */
export async function cardPictureUnsafe(uid, meta, url) {
  if (!checkOn() || !meta || meta.src === "own") return false;
  const key = keyOf(uid, meta);
  const before = verdict(key);
  if (before !== null) return before;
  const r = await checkPicture(url);
  if (!r.failed) remember(key, r.unsafe);
  return r.unsafe;
}
