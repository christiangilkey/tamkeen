// The popup for a YouTube video with no captions at all: one short line on why Tamkeen can't make
// them itself (YouTube's terms don't allow downloading its sound) and that Gemini can (it watches
// the video from its link), with a button that has the learner's Gemini key write them. Without a
// Gemini key the button goes to Settings → Word definitions to add one. Shared by every version;
// youtube.js importVideo opens it (ytgemini.js does the asking).
// The same popup, with `reason: "blocked"`, answers YouTube's "confirm you're not a bot" (ytblocked.js says why
// Tamkeen doesn't get around it): Gemini again, and in the web app the Tamkeen app as the other way.

import { h } from "../app.js";
import { icon } from "../icons.js";
import { openModal } from "./modal.js";
import { settingsHref } from "../fixes.js";
import { captionCents, MAX_SECONDS } from "../ytgemini.js";
import { blockedOffer } from "../ytblocked.js";

/**
 * Offer Gemini captions for `video` ({videoId, title, channel, duration}). `make(video)` writes and keeps
 * them (youtube.js makeGeminiCaptions) and resolves to the episode. Resolves to that episode, or null
 * when the learner turns it down (or goes to Settings for a key, or for the app).
 * `reason`: "blocked" when YouTube wouldn't say which captions the video has ("confirm you're not a bot"),
 * `web`: in the web app (ytblocked.js blockedOffer: the words and the "Get the app" button).
 */
export function offerGeminiCaptions(video, { hasKey, make, goTo = (href) => { location.hash = href; }, reason = "", web = false }) {
  const blocked = reason === "blocked" ? blockedOffer({ web, hasKey, seconds: video.duration, maxSeconds: MAX_SECONDS }) : null;
  return new Promise((resolve) => {
    let result = null;
    let working = false;
    const m = openModal({
      title: blocked ? blocked.title : "No captions on YouTube", cls: "fix-back", cross: false,
      beforeClose: async () => !working,
      onClose: () => resolve(result),
    });
    const box = m.el.querySelector(".modal-box");
    box.classList.add("fix-box");
    m.el.querySelector(".modal-head").prepend(h(`<div class="fix-ico" aria-hidden="true">${icon("sparkle", 30)}</div>`));
    const tooLong = Number(video.duration) > MAX_SECONDS;
    m.body.innerHTML = `<p class="fix-text"></p>
      <p class="muted gem-cost"></p><p class="fix-note" hidden></p>
      <div class="fix-actions"><button type="button" class="primary fix-go"></button><button type="button" class="fix-app" hidden>Get the app</button><button type="button" class="ghost fix-no">Not now</button></div>`;
    m.body.querySelector(".fix-text").textContent = blocked ? blocked.text
      : "YouTube's terms don't let Tamkeen download a video's sound to make captions, but Google's Gemini can watch the video itself and write them.";
    const cost = m.body.querySelector(".gem-cost");
    const note = m.body.querySelector(".fix-note");
    const go = m.body.querySelector(".fix-go");
    const app = m.body.querySelector(".fix-app");
    const no = m.body.querySelector(".fix-no");
    no.onclick = () => { if (!working) m.close(); };
    // The Tamkeen app (Settings → Get the app): the other way in the web app, the only one for a video too long for Gemini.
    const toApp = () => { if (!working) { m.close(); goTo(settingsHref("getapp", "getapp")); } };
    app.onclick = toApp;
    app.hidden = !(blocked && blocked.secondary === "app");
    if (tooLong) {
      cost.textContent = "This video is longer than an hour, too long for Gemini to caption in one go.";
      if (blocked && blocked.primary === "app") {
        go.textContent = "Get the app";
        go.onclick = toApp;
      } else go.hidden = true;
      no.textContent = "Close";
    } else if (!hasKey) {
      cost.textContent = "This needs your own Gemini key: add one in Settings → Word definitions.";
      go.textContent = "Add a Gemini key";
      go.onclick = () => { m.close(); goTo(settingsHref("words", "key")); };
    } else {
      // (length unknown: YouTube didn't say, as when it asked "are you a bot")
      cost.textContent = Number(video.duration) > 0 ? `Uses your Gemini key: about ${captionCents(video.duration)} US cents.`
        : "Uses your Gemini key: a few US cents for most videos.";
      go.textContent = "Make captions with Gemini";
      go.onclick = async () => {
        working = true;
        go.disabled = no.disabled = app.disabled = true;
        note.hidden = true;
        go.textContent = "Gemini is watching the video…";
        cost.textContent = "This can take a minute or two.";
        try {
          result = await make(video);
          working = false;
          m.close();
        } catch (e) {
          working = false;
          go.disabled = no.disabled = app.disabled = false;
          go.textContent = "Try again";
          cost.textContent = "";
          note.textContent = (e && e.message) || "Gemini couldn't make captions. Try again.";
          note.hidden = false;
        }
      };
    }
    (go.hidden ? no : go).focus();
  });
}
