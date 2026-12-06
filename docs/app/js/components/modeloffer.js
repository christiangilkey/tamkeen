// The speech model, offered when it is first needed (prototype "quick_start"; the owner's pick, 2026-12-01: "B"). On the
// computer the "Set up transcription" page has left the first run; the first time a podcast or recording is sent to be
// transcribed with no model on this computer (and no online service set up), this asks once: download the small model
// (about 485 MB, fine on any computer), or see the other choices (Settings' model page). With "Download it" the model
// comes down in the background and the transcription starts by itself once it is ready.
// Only the computer: the phones and the web app have their own ways (an online service, or the computer).

import { api, h, loadStatus, platform, saveSettings, state, toast } from "../app.js";
import { feature } from "../prototype.js";
import { openModal } from "./modal.js";

const FIRST = "small";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fetching = null; // the download under way, shared by every Transcribe pressed meanwhile

/** The model downloaded, chosen (when none is) and ready; rejects when the download fails. */
async function fetchModel() {
  try { await api("/models/small/download", { method: "POST" }); } catch (e) { // (FIRST)
    if (!/already downloading/i.test(e.message || "")) throw e; // (started from Settings meanwhile: wait for it)
  }
  for (;;) {
    await sleep(2000);
    const d = await api("/models");
    if ((d.models || []).some((m) => m.size === FIRST && m.installed)) {
      if (!d.selected) await saveSettings({ model_size: FIRST });
      await loadStatus();
      return;
    }
    const dl = d.download || {};
    if (dl.state === "error") throw new Error(dl.error || "The download failed.");
    if (dl.state === "idle") throw new Error("The download stopped.");
  }
}

/**
 * Before sending something to be transcribed: true to go ahead now. On the computer with no speech model it asks first;
 * "Download it" fetches the model and calls `then` once it is ready (false is returned: nothing to send yet).
 */
export async function readyToTranscribe(then) {
  if (platform !== "desktop" || !feature("quick_start")) return true;
  const s = (state.status && "model_ready" in state.status) ? state.status : await loadStatus();
  if (s.model_ready) return true;
  const go = () => {
    toast("Downloading the speech model (about 485 MB). Transcribing starts by itself when it's ready.");
    fetching ||= fetchModel().finally(() => { fetching = null; });
    fetching.then(() => { toast("The speech model is ready. Transcribing now."); then(); },
      (e) => toast(e.message || "The download failed.", { error: true }));
  };
  if (fetching) { go(); return false; }
  const m = openModal({ title: "This needs a speech model" });
  const body = h(`<div class="stack">
    <p>This computer writes down what is said with a speech model, downloaded once (about 485 MB). After that it works
      offline and costs nothing.</p>
    <div class="row"><button type="button" class="primary" data-act="get">Download it</button>
      <a class="btn" href="#/setup" data-act="more">Other choices</a></div>
  </div>`);
  body.querySelector("[data-act=get]").onclick = () => { m.close(); go(); };
  body.querySelector("[data-act=more]").onclick = () => m.close();
  m.body.append(body);
  return false;
}
