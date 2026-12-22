// Phone and web app glue for hearing the learner (Library → Conversation): a spoken message is written
// down by Tamkeen's own listening model on this device when it has been downloaded (prototype local_stt,
// localstt.js: the voice stays on the device), else by the online transcription service the learner set up
// (Settings → Listening & transcripts), with their own key. Without either there is nothing here that can do it:
// the conversation says so and points to the keyboard's own microphone instead.
// (The computer has its own version of this file, which uses its transcription model.)

import { STT_PROVIDERS, parseTranscription, sttConfig } from "./stt.js";
import { postAudio, testKey } from "./transcribe-service.js";
import { settings } from "./store.js";
import { feature } from "./prototype.js";
import { decodeTo16k, localLanguage, localTier, transcribeLocal } from "./localstt.js";

/** Tamkeen's own model, downloaded here, for language `lang`? It writes the spoken answer when "This device" is
 * chosen, and also when "Queue for my computer" is (a reply can't wait for the computer); with "A cloud provider"
 * chosen the provider does, unless it has no key. */
const localFor = (lang) => {
  if (!feature("local_stt") || !localTier() || (lang && !localLanguage(lang))) return false;
  const cfg = sttConfig(settings);
  return cfg.mode !== "cloud" || !cfg.key;
};

/** Can a spoken message be written down here, and where: {can, local, provider}. */
export function hearInfo(lang = "") {
  if (localFor(lang)) return { can: true, local: true, provider: "This device" };
  const cfg = sttConfig(settings);
  const can = !!cfg.key && !cfg.blocked;
  return { can, local: false, provider: can ? STT_PROVIDERS[cfg.provider].label : "" };
}

/** How to find out whether the key works (hearcheck.js): {id, test}; `id` "" = nothing to check (this device's own model). */
export function hearCheck(lang = "") {
  const cfg = sttConfig(settings);
  // (Someone is waiting: short pauses between tries, and a "slow down" is an answer, not something to wait out.)
  const quick = { pauses: [1], longestWait: 1, sleep: () => new Promise((r) => setTimeout(r, 1000)) };
  return { id: localFor(lang) ? "" : `${cfg.provider}|${cfg.model}|${cfg.key}`, test: () => testKey(cfg, quick) };
}

/** Write down what was said in `blob` (a recording), in language `lang`: {text, local}. */
export async function hear(blob, lang) {
  if (localFor(lang)) {
    const { text } = await transcribeLocal(await decodeTo16k(blob), lang);
    return { text, local: true };
  }
  const cfg = sttConfig(settings);
  const type = String(blob.type || "audio/webm").split(";")[0];
  const ext = /mp4|m4a|aac/.test(type) ? "m4a" : /ogg/.test(type) ? "ogg" : /wav/.test(type) ? "wav" : "webm";
  // (A "slow down" from the service is waited out for a few seconds only: someone is waiting to speak.)
  const data = await postAudio(cfg, { bytes: blob, name: `say.${ext}`, type, language: lang || "" }, null, { longestWait: 15 });
  const { segments } = parseTranscription(data);
  return { text: segments.map((s) => s.text).join(" ").replace(/\s+/g, " ").trim(), local: false };
}
