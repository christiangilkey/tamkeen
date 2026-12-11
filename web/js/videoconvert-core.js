// Turning a phone's HEVC (H.265) video into an H.264 MP4 that computers play, on the device itself (prototype
// video_convert, the owner's pick A, 2026-12-10: "the phone converts the video when it's added"). Uses the browser's own
// video tools (WebCodecs) through Mediabunny (MPL-2.0, web/js/vendor/mediabunny); nothing is sent anywhere. Runs in a
// worker (videoconvert-worker.js) so the page never freezes, or on the page where a worker can't.
//
// What comes out: H.264 video no bigger than 720p (the shorter side), about 2.5 Mbit/s at 720p (so about 95 MB for 5
// minutes, a smaller picture less), the sound as it was when the browser can keep it (AAC from phones), else AAC
// re-made. The index goes at the start (fastStart), so the copy streams from Google Drive from its first bytes.

import { Input, Output, Conversion, BlobSource, BufferTarget, Mp4OutputFormat, Quality, MP4, QTFF, MATROSKA, WEBM } from "./vendor/mediabunny/mediabunny.min.mjs";

/** The shorter side of the converted picture, at most. */
export const SHORT_SIDE = 720;
/** Bits a second for a 1280x720 picture; a smaller picture gets less, in proportion (never under 0.8 Mbit/s). */
export const BITRATE_720P = 2_500_000;

/** The converted picture's size: the shorter side brought down to SHORT_SIDE (never up), both sides even, as H.264
 * needs. `w` and `h` are the size as shown (a phone's upright video already turned). */
export function targetSize(w, h) {
  const short = Math.min(w, h);
  const scale = short > SHORT_SIDE ? SHORT_SIDE / short : 1;
  const even = (n) => Math.max(2, Math.round((n * scale) / 2) * 2);
  return { width: even(w), height: even(h) };
}

/** Bits a second for a picture of this size. */
export function bitrateFor(width, height) {
  return Math.max(800_000, Math.round((BITRATE_720P * width * height) / (1280 * 720)));
}

/** Why a video can't be converted here, from Mediabunny's discarded tracks: "decode" (this device can't read its
 * video), "encode" (it can't make H.264 or AAC), "sound" (it would lose the sound), "" when it can. */
export function cantConvert(conversion) {
  const dropped = conversion.discardedTracks || [];
  const video = dropped.find((d) => d.track.type === "video");
  const audio = dropped.find((d) => d.track.type === "audio");
  if (video) return video.reason === "undecodable_source_codec" || video.reason === "unknown_source_codec" ? "decode" : "encode";
  if (audio) return "sound"; // (a language video without its sound is no use: the original is kept instead)
  return conversion.isValid ? "" : "encode";
}

/**
 * Convert `file` (a File or Blob). `onProgress(fraction)` as it goes; `cancelled()` is asked as it goes too.
 * Resolves { bytes: Uint8Array, width, height, seconds } or throws an Error whose `code` (and message) is "decode",
 * "encode", "sound", "cancel" or "fail".
 */
export async function convertVideo(file, { onProgress = () => {}, cancelled = () => false } = {}) {
  // (codes only: what the learner reads is chosen by videoconvert.js)
  const fail = (code, cause) => Object.assign(new Error(code), { code, cause });
  if (typeof VideoEncoder === "undefined" || typeof VideoDecoder === "undefined") throw fail("encode");
  const input = new Input({ source: new BlobSource(file), formats: [MP4, QTFF, MATROSKA, WEBM] });
  let size = null;
  const target = new BufferTarget();
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target });
  let conversion;
  try {
    conversion = await Conversion.init({
      input, output, tracks: "primary",
      video: async (track) => {
        size = targetSize(await track.getDisplayWidth(), await track.getDisplayHeight());
        return { codec: "avc", width: size.width, height: size.height, fit: "contain", forceTranscode: true,
          quality: new Quality({ bitrate: bitrateFor(size.width, size.height) }), keyFrameInterval: 2 };
      },
      audio: { codec: "aac" },
    });
  } catch (err) {
    throw fail("decode", err);
  }
  const why = cantConvert(conversion);
  if (why) throw fail(why);
  let stop = false;
  const watch = setInterval(() => { if (!stop && cancelled()) { stop = true; conversion.cancel().catch(() => {}); } }, 200);
  conversion.onProgress = (p) => onProgress(Math.max(0, Math.min(1, p)));
  try {
    await conversion.execute();
  } catch (err) {
    if (stop || cancelled()) throw fail("cancel");
    throw fail("fail", err);
  } finally {
    clearInterval(watch);
  }
  if (stop || cancelled() || conversion.state === "canceled") throw fail("cancel");
  const seconds = await input.computeDuration().catch(() => null);
  return { bytes: new Uint8Array(target.buffer), width: size && size.width, height: size && size.height, seconds };
}
