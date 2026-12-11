// The worker that converts a video off the page (videoconvert-core.js), so the page keeps answering taps while the
// phone works. Messages in: { file } to start, { cancel: true } to stop. Out: { ready }, { progress }, { done, bytes,
// width, height, seconds } (the bytes handed over, not copied), or { code, detail } (code: videoconvert-core.js;
// detail: the browser's own words, for the console).
import { convertVideo } from "./videoconvert-core.js";

let cancel = false;
self.onmessage = async (e) => {
  const msg = e.data || {};
  if (msg.cancel) { cancel = true; return; }
  if (!msg.file) return;
  cancel = false;
  try {
    const out = await convertVideo(msg.file, {
      onProgress: (progress) => self.postMessage({ progress }),
      cancelled: () => cancel,
    });
    self.postMessage({ done: true, ...out }, [out.bytes.buffer]);
  } catch (err) {
    const cause = err && err.cause;
    self.postMessage({ code: (err && err.code) || "fail", detail: String((cause && cause.message) || cause || "").slice(0, 300) });
  }
};
self.postMessage({ ready: true });
