// Phone videos in HEVC (H.265) turned into H.264 when they are added, so computers play them too (prototype
// video_convert, the owner's pick A, 2026-12-10). Newer phones film in HEVC; Chrome and Edge on many Windows computers,
// above all locked-down work ones, can't play it (the owner's video on his work computer, 2026-12-09). The phone that
// filmed it can read it, so the phone makes the copy, before it goes to Google Drive, and only the copy is kept.
// The work happens in a worker (videoconvert-worker.js, the code in videoconvert-core.js, the tools Mediabunny's,
// loaded only when a video needs it); where a worker can't run, on the page, which still answers taps.

import { videoCodec, looksLikeMedia } from "./mediaproblem.js";

/** The kind of video in a file the learner picked ("hevc", "h264", "av1", "vp9" or ""), read from the file itself:
 * its start, and its end where the index is (a phone's MP4 or MOV often keeps it there). */
export async function fileVideoCodec(file) {
  if (!file || typeof file.slice !== "function") return "";
  try {
    const head = new Uint8Array(await file.slice(0, 65536).arrayBuffer());
    let codec = videoCodec(head);
    if (!codec && looksLikeMedia(head) && file.size > 65536) {
      codec = videoCodec(new Uint8Array(await file.slice(Math.max(65536, file.size - 2097152)).arrayBuffer()));
    }
    return codec;
  } catch {
    return "";
  }
}

/** Whether this browser has the video tools a conversion needs at all (the rest is known only once it tries). */
export function canTryConvert() {
  return typeof VideoDecoder !== "undefined" && typeof VideoEncoder !== "undefined";
}

/** What the learner reads when a video is kept as it was, by the reason (videoconvert-core.js codes). Cancelling says
 * nothing more: the learner chose it. */
export function keptMessage(code) {
  if (code === "cancel") return "";
  return "This video is in HEVC (H.265), and this device couldn't convert it, so it was added as it is: it plays on " +
    "phones but not on many computers. To fix it, add the video from the phone that filmed it, or set that phone to " +
    "film in the usual format (iPhone: Settings > Camera > Formats > Most Compatible) and add it again.";
}

/** The converted file's name: the same name, as an .mp4. */
export function convertedName(name) {
  const base = String(name || "").replace(/\.[^./\\]+$/, "") || "video";
  return `${base}.mp4`;
}

/**
 * Convert a video file to an H.264 MP4. `onProgress(fraction)` as it goes; `signal` (an AbortSignal) stops it.
 * Resolves the new File, or throws an Error whose `code` says why it couldn't: "decode" (this device can't read the
 * video), "encode" (it can't make H.264 or AAC), "sound" (the sound would be lost), "cancel", or "fail".
 */
export async function convertForComputers(file, { onProgress = () => {}, signal = null } = {}) {
  const done = (out) => new File([out.bytes], convertedName(file.name), { type: "video/mp4", lastModified: Date.now() });
  const fail = (code) => Object.assign(new Error(code), { code });
  if (signal && signal.aborted) throw fail("cancel");
  if (!canTryConvert()) throw fail("encode");
  let worker = null;
  try { worker = new Worker(new URL("./videoconvert-worker.js", import.meta.url), { type: "module" }); } catch { worker = null; }
  if (worker) {
    const result = await new Promise((resolve) => {
      let started = false;
      const finish = (value) => { worker.terminate(); if (signal) signal.removeEventListener("abort", stop); resolve(value); };
      const stop = () => worker.postMessage({ cancel: true });
      if (signal) signal.addEventListener("abort", stop);
      // (a worker that can't load, as in a browser without module workers: done on the page instead)
      const late = setTimeout(() => { if (!started) finish({ onPage: true }); }, 15000);
      worker.onerror = (e) => { if (!started) { clearTimeout(late); e.preventDefault(); finish({ onPage: true }); } };
      worker.onmessage = (e) => {
        const m = e.data || {};
        if (m.ready) { started = true; clearTimeout(late); worker.postMessage({ file }); return; }
        if (typeof m.progress === "number") { onProgress(m.progress); return; }
        if (m.done) { finish({ out: m }); return; }
        if (m.code) { if (m.detail) console.warn("video conversion:", m.code, m.detail); finish({ code: signal && signal.aborted ? "cancel" : m.code }); }
      };
    });
    if (result.out) return done(result.out);
    if (result.code) throw fail(result.code);
  }
  // On the page (no worker here).
  const { convertVideo } = await import("./videoconvert-core.js");
  try {
    return done(await convertVideo(file, { onProgress, cancelled: () => !!(signal && signal.aborted) }));
  } catch (err) {
    if (err && err.cause) console.warn("video conversion:", err.code, err.cause);
    throw fail((signal && signal.aborted) ? "cancel" : (err && err.code) || "fail");
  }
}
