// The speech model, offered when it is first needed (prototype "quick_start"; the owner's pick, 2026-12-01: "B"). On the
// computer the "Set up transcription" page has left the first run; the first time a podcast or recording is sent to be
// transcribed with no model on this computer (and no online service set up), this asks once: download the small model
// (about 485 MB, fine on any computer), or see the other choices (Settings' model page). With "Download it" the model
// comes down in the background and the transcription starts by itself once it is ready.
//
// On the phones and in the web app (2026-12-19): with nothing here that can write it down and no computer known to
// do it, Transcribe used to leave the episode "Waiting for your computer" for ever. It now offers Tamkeen's own
// listener first (localstt.js: free, on this device, the size said before it downloads), then the computer or a key.

import { api, h, loadStatus, platform, saveSettings, state, toast } from "../app.js";
import { feature } from "../prototype.js";
import { openModal } from "./modal.js";
import { t } from "../i18n.js";
import { settingsHref } from "../fixes.js";
import { studyLanguage } from "../languages.js";
import { sttConfig } from "../stt.js";
import { LOCAL_TIERS, chooseComputer, choseComputer, downloadProblem, downloadTier, fromComputer, hasWebGpu, localBroken,
  localLanguage, localTier, offerNeeded, offerTiers, stopLocal } from "../localstt.js";
import { safariEvicts } from "./localsttpanel.js";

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
 * On a phone or in the web app: the offer below. `force`: "Write it here" was pressed on an episode left for the computer.
 */
export async function readyToTranscribe(then, { force = false } = {}) {
  if (platform !== "desktop") return readyOnDevice(then, force);
  if (!feature("quick_start")) return true;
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

// ------------------------------------------------------------------ phones and the web app

const sttNow = () => sttConfig((state.status && state.status.settings) || {});
let getting = null;  // the listener's download under way: { tier, p, thens, cancelled, paint }
let sheet = null;    // the sheet on screen

/** Is this episode waiting for a computer, and could it be written down here instead ("Write it here")? */
export const canWriteHere = (ep) => platform !== "desktop" && !!ep.for_computer
  && !/youtube|netflix/.test(ep.audio_type || "") // (their sound is never fetched: only captions)
  && !!localLanguage(ep.language || studyLanguage());

/** Has the learner's own computer written any transcript in this library? Then it is connected: nothing is asked. */
async function computerWrites() {
  try { return ((await api("/episodes?status=done&limit=500")).items || []).some((e) => fromComputer(e.model)); } catch { return false; }
}

function onPhone() {
  const ua = navigator.userAgent || "";
  return /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1); // (an iPad says Macintosh)
}

async function readyOnDevice(then, force) {
  if (!state.status) await loadStatus();
  const cfg = sttNow();
  const lang = studyLanguage();
  const tier = localTier();
  if (getting) { openSheet(then, { tier }); return false; }
  if (force) {
    if (cfg.on || !localLanguage(lang) || (cfg.mode === "device" && tier)) return true;
  } else {
    if (!offerNeeded({ lang, on: cfg.on, mode: cfg.mode, tier, chose: choseComputer() })) return true;
    if (await computerWrites()) return true;
  }
  openSheet(then, { tier });
  return false;
}

/** The listener is here: it writes transcripts from now on, starting with what was asked for. */
async function useDevice(thens) {
  await saveSettings({ stt_mode: "device" });
  await loadStatus();
  toast(t("Transcripts are now written on this device. You can change that in Settings."));
  for (const go of thens) go();
  // Episodes left earlier for a computer that isn't there: asked for already, so they start too.
  if (choseComputer() || (await computerWrites())) return;
  const left = ((await api("/episodes?status=queued&limit=200").catch(() => null)) || {}).items || [];
  const ids = left.filter(canWriteHere).map((e) => e.id);
  if (ids.length) await api("/episodes/transcribe", { method: "POST", body: { ids } }).catch(() => {});
}

/** Fetch size `tier`, then use it. Resolves "" when it is ready or was cancelled, else what went wrong (a sentence). */
async function getListener(tier, then) {
  const mb = LOCAL_TIERS[tier].mb;
  const job = getting = { tier, p: 0, thens: [then], cancelled: false, paint: null };
  try {
    if (navigator.onLine === false) throw Object.assign(new Error("offline"), { offline: true });
    const room = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate().catch(() => null) : null;
    if (room && room.quota && room.quota - (room.usage || 0) < mb * 1.15e6) throw Object.assign(new Error("no room"), { noRoom: true });
    if (job.cancelled) return "";
    await downloadTier(tier, (p) => {
      if (job.cancelled) { stopLocal(); return; } // (Cancel came before the download had begun)
      job.p = p;
      if (job.paint) job.paint();
    });
  } catch (e) {
    if (job.cancelled) return "";
    console.warn("Tamkeen's listener:", e);
    const why = downloadProblem(e, { online: navigator.onLine !== false, size: mb });
    return why.kind === "offline" ? t("You're offline. Connect to the internet and try again.")
      : why.kind === "room" ? t("There isn't enough free space here: this needs about {0} MB. Free some up and try again.", mb)
      : why.kind === "connection" ? t("The download stopped. Check your connection and try again: it carries on with what it already has.")
      : t("This device couldn't start the listener. Try a smaller download, or send the episode to your computer.");
  } finally { if (getting === job) getting = null; }
  if (job.cancelled) return "";
  if (sheet) sheet.close();
  await useDevice(job.thens);
  return "";
}

function openSheet(then, { tier: have = "" } = {}) {
  if (sheet) return;
  const m = sheet = openModal({ title: "Write down what is said", onClose: () => {
    sheet = null;
    if (getting && !getting.cancelled) { getting.paint = null; toast(t("Still downloading. Keep Tamkeen open; it starts writing when it's ready.")); }
  } });

  const busy = () => {
    const job = getting;
    const mb = LOCAL_TIERS[job.tier].mb;
    if (!job.thens.includes(then)) job.thens.push(then);
    const el = h(`<div class="stack">
      <p role="status"></p>
      <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i></i></div>
      <p class="muted">Keep Tamkeen open. It starts writing by itself when this is done.</p>
      <div class="fix-actions"><button type="button" class="ghost">Cancel</button></div></div>`);
    el.querySelector(".progress").setAttribute("aria-label", t("Download"));
    el.querySelector("button").onclick = () => { job.cancelled = true; getting = null; stopLocal(); ask(); };
    job.paint = () => {
      const pct = Math.min(100, Math.floor(job.p * 100));
      el.querySelector("[role=status]").textContent = pct >= 100 ? t("Getting it ready…") : t("Downloading: {0}% of {1} MB", pct, mb);
      el.querySelector(".progress").setAttribute("aria-valuenow", pct);
      el.querySelector(".progress i").style.width = `${pct}%`;
    };
    job.paint();
    m.body.replaceChildren(el);
  };

  const start = async (tier) => {
    const going = getListener(tier, then);
    if (getting) busy();
    const problem = await going;
    if (!problem) return;
    if (sheet === m) ask(problem); else toast(problem, { error: true });
  };

  function ask(problem = "") {
    const el = h(`<div class="stack">
      <p></p><p class="muted" data-more></p><p class="fix-note" role="alert" hidden></p>
      <div class="fix-actions">
        <button type="button" class="primary" data-act="get"></button>
        <button type="button" class="ghost" data-act="small" hidden></button>
        <button type="button" class="ghost" data-act="computer">Send it to my computer</button>
        <button type="button" class="ghost" data-act="key">Use my own key</button>
      </div></div>`);
    const $ = (q) => el.querySelector(q);
    const main = $("[data-act=get]");
    const small = $("[data-act=small]");
    $("[data-act=key]").onclick = () => { m.close(); location.hash = settingsHref("listening", "sttkey"); };
    $("[data-act=computer]").onclick = () => { chooseComputer(true); m.close(); then(); };
    if (problem) { $("[role=alert]").textContent = problem; $("[role=alert]").hidden = false; }
    m.body.replaceChildren(el);
    if (have) {
      $("p").textContent = t("Tamkeen's own listener is already on this device. It can write the words here, free, and the sound never leaves it.");
      $("[data-more]").textContent = t("Keep Tamkeen open while it writes. A long episode can take a while on a phone.");
      main.textContent = t("Write it here");
      main.onclick = async () => { m.close(); chooseComputer(false); await useDevice([then]); };
      return;
    }
    $("p").textContent = t("Tamkeen can write the words here, on this device, free. The sound never leaves it.");
    main.textContent = t("Checking this device…");
    main.disabled = true;
    const more = () => {
      $("[data-more]").textContent = [t("It needs one download, then works offline. Keep Tamkeen open while it writes; a long episode can take a while on a phone."),
        safariEvicts() ? t("Safari clears downloads after 7 days without a visit, unless Tamkeen is on your Home Screen.") : ""].filter(Boolean).join(" ");
    };
    more();
    hasWebGpu().catch(() => false).then((webgpu) => {
      const { main: tier, smaller } = offerTiers({ webgpu, memory: navigator.deviceMemory || 0, lang: studyLanguage(), phone: onPhone(), broken: localBroken() });
      if (!tier) {
        // (every size gave nonsense on this device)
        $("p").textContent = t("Tamkeen's own listener doesn't work on this device. Your computer or an online service can write the words instead.");
        $("[data-more]").hidden = true;
        main.hidden = true;
        $("[data-act=computer]").className = "primary";
        return;
      }
      main.disabled = false;
      main.textContent = t("Download ({0} MB)", LOCAL_TIERS[tier].mb);
      main.onclick = () => start(tier);
      small.hidden = !smaller;
      if (smaller) {
        small.textContent = t("Smaller download ({0} MB), less accurate", LOCAL_TIERS[smaller].mb);
        small.onclick = () => start(smaller);
      }
    });
  }

  if (getting) busy(); else ask();
}
