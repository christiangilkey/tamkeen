// First run: the three boxes (components/onboarding.js) over the welcome page (how it works /
// adding a feed), then model setup.

import { SETUP_LATER, api, esc, h, saveSettings, loadStatus, state } from "../app.js";
import { modelManager, gpuPanel } from "../components/models.js";
import { needsOnboarding, runOnboarding } from "../components/onboarding.js";
import { sttSetup } from "../components/sttsetup.js";
import { LANGUAGES, isLanguage, setLang } from "../languages.js";
import { feature } from "../prototype.js";

export async function render(view, { step }) {
  // The quick first run (prototype "quick_start", the owner's picks, 2026-12-01): no welcome page and no transcription
  // page; the one box, then straight to Games (the speech model is offered when a podcast first needs it: modeloffer.js).
  if (step === "welcome" && feature("quick_start")) {
    const finish = async () => { await saveSettings({ welcome_seen: true }); location.hash = "#/"; };
    if (needsOnboarding(state.status.settings)) runOnboarding().then(finish);
    else finish();
    return;
  }
  if (step === "welcome") {
    view.append(h(`<div class="welcome">
      <div class="hero"><img src="/icons/icon-256.png" alt=""><div>
        <h1 style="margin:0">Welcome to Tamkeen</h1>
        <p class="muted" style="margin:0">Learn a language from real podcasts, videos and web pages, word by word.</p></div></div>
      <div class="ar-sample" id="hello"></div>
      <div class="card stack">
        <h2>How it works</h2>
        <ol>
          <li><strong>Find something to learn from.</strong> In Content, start with Basics if you're new to the language, or press <strong>+</strong> to add a
            YouTube video, a podcast (pick a popular one or paste its address), a web page, a book, or your own audio and video.</li>
          <li><strong>Tap any word</strong> to hear it and see what it means. The word being spoken is highlighted as you listen,
            and you can slow the sound down or repeat a sentence.</li>
          <li><strong>Save the words you want to keep.</strong> Right-click (or long-press) a word or phrase to save it with its
            sentence, then review it on the Vocab page or send it to Anki.</li>
          <li><strong>Transcripts.</strong> Videos with captions are ready at once. Podcasts and your own recordings are written down
            word by word first, on this computer (set up next) or by an online service if you choose one.</li>
        </ol>
        <div class="row"><button class="primary" id="next" type="button">Next: set up transcription →</button></div>
      </div>
    </div>`));
    const hello = view.querySelector("#hello");
    const show = (code) => {
      const chosen = isLanguage(code);
      view.querySelector("#next").disabled = !chosen;
      hello.textContent = chosen ? LANGUAGES[code].hello : "";
      if (chosen) setLang(hello, code);
    };
    show(state.status.settings.study_language);
    // The three first-run boxes (language, beginner or not, the API key) come before anything else.
    if (needsOnboarding(state.status.settings)) runOnboarding().then(({ lang }) => show(lang));
    view.querySelector("#next").onclick = async () => {
      await saveSettings({ welcome_seen: true });
      location.hash = "#/setup";
    };
    return;
  }

  const status = await loadStatus();
  const hw = status.hardware;
  view.append(h(`<div class="welcome">
    <h1>Set up transcription</h1>
    <p>Transcription uses OpenAI's Whisper speech-recognition model, running entirely on your computer.
       The model is downloaded once. Pick a size below. You can download others or delete them later in Settings.</p>
    <div class="card stack">
      <h2>Your computer</h2>
      <dl class="kv small">
        <dt>System</dt><dd>${esc(hw.os)} · ${esc(hw.cpu)} · ${hw.ram_gb} GB RAM</dd>
        <dt>GPU</dt><dd>${hw.apple_silicon ? "Apple Silicon (Metal)" : hw.nvidia_gpu ? `${esc(hw.nvidia_gpu)}${hw.nvidia_vram_gb ? ` (${hw.nvidia_vram_gb} GB)` : ""}` : "No supported GPU. The CPU will be used."}</dd>
      </dl>
      <p><strong>Recommendation: ${esc(hw.recommended)}.</strong> ${esc(hw.recommendation_reason)}</p>
    </div>
    ${hw.gpu_pack_supported ? `<div class="card" style="margin-top:12px"><h2>GPU acceleration (optional)</h2><div id="gpu"></div></div>` : ""}
    <div class="card" style="margin-top:12px"><h2>Choose a model</h2><div id="models"></div></div>
    <details class="card" style="margin-top:12px" id="cloud-instead">
      <summary><strong>My computer is too slow for this</strong> <span class="small muted">Let a cloud provider write the transcripts instead (a few cents per hour of audio)</span></summary>
      <section id="stt" style="margin-top:10px"></section>
    </details>
    <div class="row" style="margin-top:16px">
      <span class="spacer"></span>
      <span class="small muted" id="hint">Only podcasts and your own recordings need this. Videos with captions, Basics and books work without it.</span>
      <button class="ghost" type="button" id="later">Skip for now</button>
      <button class="primary" type="button" id="done" disabled>Start using the app →</button>
    </div>
  </div>`));
  const $ = (q) => view.querySelector(q);
  const refresh = () => {
    const ready = state.status && state.status.model_ready;
    $("#done").disabled = !ready;
    $("#hint").hidden = $("#later").hidden = !!ready;
  };
  const cleanups = [modelManager($("#models"), { hardware: hw, onChange: refresh })];
  if (hw.gpu_pack_supported) cleanups.push(gpuPanel($("#gpu"), hw));
  cleanups.push(sttSetup($("#stt"), {
    test: async (cfg) => {
      const r = await api("/stt/test", { method: "POST", body: cfg });
      if (!r.ok) throw Object.assign(new Error(r.message), { keyRejected: !!r.key_rejected });
      return r.seconds;
    },
    usage: () => api("/stt/usage"),
    changed: async () => { await loadStatus(); refresh(); },
  }));
  $("#done").onclick = async () => {
    await saveSettings({ welcome_seen: true });
    location.hash = "#/";
  };
  $("#later").onclick = async () => {
    try { localStorage.setItem(SETUP_LATER, "1"); } catch { /* asked again next time */ }
    await saveSettings({ welcome_seen: true });
    location.hash = "#/";
  };
  refresh();
  return () => cleanups.forEach((f) => f());
}
