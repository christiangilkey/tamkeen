// Why one of your own videos (or audio files) from Google Drive won't play, in words that say what to do. The
// player's "Couldn't load the video…" said the same thing whatever went wrong (the owner, 2026-12-09, on a work
// computer: "When uploading an mp4 to files"). When a load fails, the app (mobile/src/js/app.js mediaProblem) asks
// Drive for the first few KB of the file and hands what came back here.
import { t } from "./i18n.js";

const DRIVE_HOST = "www.googleapis.com"; // (where Google Drive's files come from: what a work network has to allow)

const VIDEO_START = [
  (b) => b.length >= 8 && b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70,           // MP4, MOV, 3GP: "ftyp"
  (b) => b.length >= 8 && b[4] === 0x6d && b[5] === 0x64 && b[6] === 0x61 && b[7] === 0x74,           // MOV starting with "mdat"
  (b) => b.length >= 8 && b[4] === 0x6d && b[5] === 0x6f && b[6] === 0x6f && b[7] === 0x76,           // "moov"
  (b) => b.length >= 8 && ((b[4] === 0x77 && b[5] === 0x69 && b[6] === 0x64 && b[7] === 0x65) || (b[4] === 0x66 && b[5] === 0x72 && b[6] === 0x65 && b[7] === 0x65)), // "wide", "free"
  (b) => b.length >= 4 && b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3,           // WebM, MKV
  (b) => b.length >= 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46,          // AVI, WAV: "RIFF"
  (b) => b.length >= 3 && b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33,                           // MP3 with a tag: "ID3"
  (b) => b.length >= 2 && b[0] === 0xff && (b[1] & 0xe0) === 0xe0,                                    // MP3, AAC frames
  (b) => b.length >= 4 && b[0] === 0x4f && b[1] === 0x67 && b[2] === 0x67 && b[3] === 0x53,           // Ogg
  (b) => b.length >= 4 && b[0] === 0x66 && b[1] === 0x4c && b[2] === 0x61 && b[3] === 0x43,           // FLAC
];
/** The bytes look like the start of a video or sound file (not a web page put in its place). */
export const looksLikeMedia = (bytes) => !!bytes && VIDEO_START.some((f) => f(bytes));

/** The video's kind of picture, from the bytes of its index where they were read ("hevc", "av1", "h264", "vp9" or ""). */
export function videoCodec(bytes) {
  if (!bytes || !bytes.length) return "";
  // (not the file type's own list of brands at the very start, "ftyp": an MP4 names "avc1" there whatever is in it)
  const skip = bytes.length >= 8 && bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70
    ? ((bytes[0] << 24) | (bytes[1] << 16) | (bytes[2] << 8) | bytes[3]) >>> 0 : 0;
  const s = new TextDecoder("latin1").decode(bytes.subarray(Math.min(skip, bytes.length)));
  if (/hvc1|hev1/.test(s)) return "hevc";
  if (/av01/.test(s)) return "av1";
  if (/avc1|avc3/.test(s)) return "h264";
  if (/vp09|V_VP9/.test(s)) return "vp9";
  return "";
}

/**
 * What to tell the learner, from a test download of the file's first bytes.
 * `probe`: {thrown: true} when the download didn't happen at all (the connection was cut or refused), else
 * {status, type (Content-Type), bytes (Uint8Array), reason (Google's error reason, if it gave one)}.
 * `codec`: from videoCodec, when the file came down fine. Returns "" when there is
 * nothing better to say than the usual line.
 */
export function explainMediaProblem(probe, { codec = "", offline = false } = {}) {
  if (offline) return t("You're offline. Your own videos and audio stream from your Google Drive: connect to the internet and press Try again.");
  if (!probe) return "";
  if (probe.thrown) {
    return t("This computer's network or browser settings stopped the file coming from Google Drive ({0}). Work and school computers often block video downloads. Try it on your phone or on another network, or ask your IT team to allow {0}.", DRIVE_HOST);
  }
  const { status = 0, type = "", bytes = null, reason = "" } = probe;
  if (status === 401) return t("Your Google sign-in has run out. Sign in with Google again (Settings), then press Try again.");
  if (status === 404) return t("This file isn't in your Google Drive any more. It may have been deleted from Drive.");
  const googleSaid = /json/i.test(type);
  if (status === 403 || status === 429) {
    if (/downloadQuotaExceeded|rateLimitExceeded|userRateLimitExceeded|quotaExceeded/i.test(reason)) {
      return t("Google Drive has had too many downloads of this file for now. Try again in an hour or so.");
    }
    if (/cannotDownloadAbusiveFile|abuse/i.test(reason)) return t("Google Drive won't let this file be downloaded: it has marked the file as a problem.");
    if (googleSaid) return t("Google Drive refused to send this file ({0}). Sign in with Google again (Settings), then press Try again.", reason || String(status));
    return t("This computer's network blocked the file coming from Google Drive ({0}). Work and school networks often block video downloads. Try it on your phone or on another network, or ask your IT team to allow {0}.", DRIVE_HOST);
  }
  if (status >= 200 && status < 300) {
    if (/text\/html/i.test(type) || (bytes && bytes.length && !looksLikeMedia(bytes))) {
      return t("This computer's network sent a page of its own in place of the file from Google Drive: it blocks video downloads. Try it on your phone or on another network, or ask your IT team to allow {0}.", DRIVE_HOST);
    }
    // The file comes down fine: this browser can't play what's in it.
    if (codec === "hevc") return t("This video is in HEVC (H.265), which this browser can't play: Chrome and Edge on many computers can't. It plays on your phone. To fix it here, set your phone to film in the usual format (iPhone: Settings > Camera > Formats > Most Compatible) and add the video again.");
    if (codec === "av1" || codec === "vp9") return t("This browser can't play this kind of video ({0}). It may play on your phone. To fix it here, set your phone to film in the usual format (iPhone: Settings > Camera > Formats > Most Compatible) and add the video again.", codec.toUpperCase());
    return t("The file downloads fine from Google Drive, but this browser can't play its format. Try it on your phone. If it's a video you filmed, set your phone to film in the usual format (iPhone: Settings > Camera > Formats > Most Compatible) and add the video again.");
  }
  if (status >= 500) return t("Google Drive isn't answering properly just now ({0}). Press Try again in a minute.", String(status));
  if (!googleSaid && status) {
    return t("This computer's network blocked the file coming from Google Drive ({0}). Work and school networks often block video downloads. Try it on your phone or on another network, or ask your IT team to allow {0}.", DRIVE_HOST);
  }
  return "";
}
