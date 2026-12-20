// When YouTube refuses the web app a video's captions and the browser extension is here (prototype extension_youtube):
// the way to get them on YouTube's own page. One button opens the video there (through the extension's own page the
// first time, where the browser asks about youtube.com); the extension adds the captions by itself, brings this tab
// back, and the lesson arrives as the event "tamkeen:ytlesson" (mobile/src/js/web-extension.js), which closes this.
import { h } from "../app.js";
import { openModal } from "./modal.js";

/** Resolves to {episode}, {another: true} (the learner wants the other ways) or {} (closed). */
export function offerExtensionCaptions(video, why = "YouTube won't give this page the captions, but your Tamkeen extension can get them while you have the video open.") {
  return new Promise((resolve) => {
    let result = {};
    const id = video.videoId;
    const taken = (e) => {
      if (e.detail.id !== id) return;
      e.preventDefault(); // (no second word about it)
      result = { episode: e.detail.episode };
      m.close();
    };
    window.addEventListener("tamkeen:ytlesson", taken);
    const m = openModal({
      title: "Get the captions on YouTube", cls: "fix-back", cross: false,
      onClose: () => { window.removeEventListener("tamkeen:ytlesson", taken); resolve(result); },
    });
    m.el.querySelector(".modal-box").classList.add("fix-box");
    const say = h(`<p class="fix-text" role="status"></p>`);
    say.textContent = why;
    const actions = h(`<div class="fix-actions"><button type="button" class="primary fix-go">Open on YouTube</button><button type="button" class="ghost fix-no">Another way</button></div>`);
    m.body.append(say, actions);
    actions.querySelector(".fix-go").onclick = () => {
      const { tamkeenYoutube, tamkeenYoutubeOn } = document.documentElement.dataset;
      window.dispatchEvent(new CustomEvent("tamkeen:ytwant", { detail: { id } }));
      window.open(tamkeenYoutubeOn ? `https://www.youtube.com/watch?v=${id}` : `${tamkeenYoutube}?v=${id}`, "_blank", "noopener");
      say.textContent = "Waiting for the captions. The lesson opens here when YouTube's page has them.";
      actions.querySelector(".fix-go").textContent = "Open it again";
    };
    actions.querySelector(".fix-no").onclick = () => { result = { another: true }; m.close(); };
  });
}
