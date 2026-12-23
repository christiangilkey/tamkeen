// Settings → Reset Tamkeen (desktop and phone): start again as on first use. The AI, speech and
// transcription keys are deleted from the device (aikeys.js SECRETS); everything else is set aside and comes back once
// the user signs in to Google or finishes the first-run screens (desktop: app/reset.py; phone: mobile/src/js/reset.js).
// Keys saved in Google Drive stay there, so signing in can bring those back, and the question says so. Each shell passes
// `run`, which sets its library aside and signs it out; this file is the card and the question.
// From the moment `run` is done the page still holds the old library in memory, so it must save nothing more:
// `run` sees to that (mobile/src/js/store.js startOver; web/js/app.js api), and the page opens again at once.

import { h } from "../app.js";
import { openModal } from "./modal.js";

/** Fill `box` (the last Settings card). `run()` resolves when done, or throws with a reason. */
export function resetSection(box, run) {
  box.append(h(`<div class="stack">
    <h2>Reset Tamkeen</h2>
    <div class="small muted">Start again as if Tamkeen were new: you're signed out and see the first screens again.
      Your AI, speech and transcription keys are deleted from this device. Your library, words and settings come back
      when you sign in or finish the first screens.</div>
    <div><button type="button" class="danger-solid reset-app">Reset Tamkeen</button></div>
  </div>`));
  box.querySelector(".reset-app").onclick = () => ask(run);
}

function ask(run) {
  const m = openModal({ title: "Reset Tamkeen?" });
  m.body.append(h(`<div class="stack reset-ask">
    <p>Tamkeen will start again as on first use:</p>
    <ul>
      <li>signed out of Google, your Friends account, and Instagram and YouTube in the app's browser</li>
      <li>your AI, speech and transcription keys deleted from this device, so you'll need to paste them in again</li>
      <li>the welcome screens and language questions shown again</li>
    </ul>
    <p><strong>Nothing else is deleted.</strong> Your podcasts, videos, words, reviews and settings are set aside
      and come back as soon as you sign in to Google, or when you finish the first screens.</p>
    <p class="small muted">If you sync with Google, the keys saved there come back when you sign in.</p>
    <div class="small muted error-line" hidden></div>
    <div class="row reset-buttons">
      <button type="button" class="cancel">Cancel</button>
      <button type="button" class="danger-solid go">Reset Tamkeen</button>
    </div>
  </div>`));
  const go = m.body.querySelector(".go");
  const error = m.body.querySelector(".error-line");
  m.body.querySelector(".cancel").onclick = () => m.close();
  go.onclick = async () => {
    go.disabled = true;
    go.textContent = "Resetting…";
    error.hidden = true;
    try {
      await run();
      try { await (await import("../social.js")).signOutHere(); } catch { /* not signed in to Friends */ }
      // (Not `location.hash = …`: that opens the welcome page here first, with the old settings still in memory. It
      // saved them, and the whole library came back: "Reset does nothing", 2026-12-19.)
      history.replaceState(null, "", `${location.pathname}${location.search}#/welcome`);
      location.reload();
    } catch (e) {
      error.textContent = e.message || "Tamkeen couldn't be reset. Nothing was changed.";
      error.hidden = false;
      go.disabled = false;
      go.textContent = "Reset Tamkeen";
    }
  };
}
