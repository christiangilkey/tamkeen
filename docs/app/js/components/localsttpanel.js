// Settings → Listening & transcripts, on the phone and in the web app (prototype local_stt): Tamkeen's own listening
// model on this device (localstt.js). Before the download: the sizes, the one suggested for this device, and the size
// said on the button; nothing is downloaded until it is pressed. After: which size is here, how fast it writes on
// this device (once used), a smaller size suggested when it is slow, and Remove.

import { icon } from "../icons.js";
import { t } from "../i18n.js";
import { LOCAL_TIERS, downloadTier, hasWebGpu, localBroken, localSpeed, localTier, removeLocal, slowerSuggestion, suggestTier } from "../localstt.js";

const ABOUT = {
  turbo: "Whisper large-v3-turbo: the closest to the computer's own transcripts (Arabic and Spanish). Needs a recent phone or computer with fast graphics.",
  small: "Whisper small: good for Spanish and similar languages; about four times as many Arabic words wrong as Best.",
  "small-cpu": "Whisper small, for devices without fast graphics: slower, the same words as Better.",
  base: "Whisper base: quick and small, for European languages only (it writes half of Arabic wrong).",
};

/** The web app in Safari, in a browser tab (an app added to the Dock or Home Screen keeps its files). Exported for tests. */
export function safariEvicts(ua = (typeof navigator !== "undefined" && navigator.userAgent) || "", web = typeof window !== "undefined" && window.TAMKEEN_WEB === true,
  standalone = typeof window !== "undefined" && ((window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true)) {
  return web && !standalone && /Safari\//.test(ua) && !/Chrome|Chromium|CriOS|FxiOS|EdgiOS|Edg\/|OPR\/|Android/.test(ua);
}

/** Fill `box` (a div in the Listening card) for study language `lang`. Returns what to call when the page goes. */
export function localSttPanel(box, lang, { changed = () => {} } = {}) {
  let gone = false, busy = false, webgpu = false, picked = "";
  const offer = () => {
    // (Best needs fast graphics in the browser: without them it isn't offered, and Better runs without them)
    const out = [...(webgpu ? ["turbo", "small"] : ["small-cpu"]), "base"].filter((t) => !localBroken().includes(t));
    return lang === "ar" ? out.filter((t) => t !== "base") : out;
  };
  const sizeName = (x) => t("{0} ({1} MB)", t(LOCAL_TIERS[x].name), LOCAL_TIERS[x].mb);

  function paint(note = "") {
    if (gone) return;
    const have = localTier();
    box.innerHTML = `
      <div class="stt-own" data-find="localstt">
        <div class="stt-own-head">
          <span class="stt-own-ico">${icon("audio", 22)}</span>
          <h3>Listening on this device</h3>
          <p>Tamkeen's own listening model writes down podcasts, your own recordings and videos, reels and what you say in Conversation, here on this device: no key, no computer, and the sound never leaves it. It is downloaded once and kept until you remove it.</p>
        </div>
        <p class="stt-own-note" hidden></p>
        <div class="stack stt-local-body"></div>
      </div>`;
    // Safari (the web app, not added to the Dock or Home Screen) deletes a site's stored files after 7 days without
    // a visit, the model with them (the owner, 2026-11-30: said once, in Safari only).
    if (safariEvicts()) {
      const n = box.querySelector(".stt-own-note");
      n.hidden = false;
      n.textContent = t("Safari clears a site's downloads after 7 days without a visit. Add Tamkeen to your Dock (or Home Screen) to keep the model.");
    }
    const body = box.querySelector(".stt-local-body");
    if (have) {
      const speed = localSpeed();
      const p = document.createElement("p");
      p.textContent = t("On this device: {0}.", sizeName(have));
      body.append(p);
      if (speed) {
        const s = document.createElement("p");
        s.className = "small";
        s.textContent = t("It writes about {0} seconds of speech per second here.", String(Math.round(speed * 10) / 10));
        body.append(s);
        const down = slowerSuggestion(have, speed, lang);
        if (down) {
          const d = document.createElement("p");
          d.className = "small";
          d.textContent = t("That is slow for this device: {0} would keep up better.", sizeName(down));
          body.append(d);
        }
      }
      const row = document.createElement("div");
      row.className = "row";
      row.innerHTML = `<button type="button" data-act="change">Choose another size</button><button type="button" class="ghost" data-act="remove">Remove</button>`;
      body.append(row);
      row.querySelector('[data-act="change"]').onclick = () => { picked = ""; choose(note); };
      row.querySelector('[data-act="remove"]').onclick = async () => { await removeLocal(); paint(t("Removed from this device.")); changed(); };
      if (note) { const n = document.createElement("p"); n.className = "small"; n.setAttribute("role", "status"); n.textContent = note; body.append(n); }
      return;
    }
    choose(note);
  }

  function choose(note = "") {
    const body = box.querySelector(".stt-local-body");
    body.innerHTML = "";
    const list = offer();
    const memory = Number(navigator.deviceMemory) || 0;
    const suggested = suggestTier({ webgpu, memory, lang });
    if (!picked || !list.includes(picked)) picked = list.includes(suggested) ? suggested : list[0];
    const group = document.createElement("div");
    group.className = "stack";
    group.setAttribute("role", "radiogroup");
    for (const tier of list) {
      const label = document.createElement("label");
      label.className = "stt-local-choice";
      label.innerHTML = `<input type="radio" name="stt-local"><strong></strong><span class="small"></span>`;
      label.querySelector("input").checked = tier === picked;
      label.querySelector("input").onchange = () => { picked = tier; button.textContent = t("Download {0}", sizeName(picked)); };
      label.querySelector("strong").textContent = sizeName(tier) + (tier === suggested ? ` · ${t("suggested for this device")}` : "");
      label.querySelector("span").textContent = t(ABOUT[tier]);
      group.append(label);
    }
    body.append(group);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "primary";
    button.textContent = t("Download {0}", sizeName(picked));
    const bar = document.createElement("progress");
    bar.max = 1; bar.value = 0; bar.hidden = true;
    const status = document.createElement("p");
    status.className = "small";
    status.setAttribute("role", "status");
    status.textContent = note;
    body.append(button, bar, status);
    button.onclick = async () => {
      if (busy) return;
      busy = true;
      button.disabled = true;
      bar.hidden = false;
      status.textContent = t("Downloading… keep this page open.");
      try {
        await downloadTier(picked, (p) => { bar.value = p; });
        busy = false;
        paint(t("Ready: transcripts and what you say in Conversation are now written down on this device."));
        changed();
      } catch (e) {
        busy = false;
        button.disabled = false;
        bar.hidden = true;
        status.textContent = t("The download stopped: {0}", (e && e.message) || String(e));
      }
    };
  }

  paint();
  hasWebGpu().then((g) => { webgpu = g; if (!busy && !localTier()) paint(); });
  return () => { gone = true; };
}
