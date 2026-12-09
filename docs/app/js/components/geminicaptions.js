// The popup for a YouTube video with no captions at all: one short line on why Tamkeen can't make
// them itself (YouTube's terms don't allow downloading its sound) and that Gemini can (it watches
// the video from its link), with a button that has the learner's Gemini key write them. Without a
// Gemini key the button goes to Settings → Word definitions to add one. Shared by every version;
// youtube.js importVideo opens it (ytgemini.js does the asking).
// The same popup, with `reason: "blocked"`, answers YouTube's "confirm you're not a bot" (ytblocked.js says why
// Tamkeen doesn't get around it): Gemini again, and in the web app the Tamkeen app as the other way.
// Prototype yt_paste: in the web app on a computer the first way is pasting YouTube's own transcript (ytpaste.js), a
// second step of the same popup: where to click on YouTube, one big box to paste into, and Make the lesson.

import { h } from "../app.js";
import { icon } from "../icons.js";
import { openModal } from "./modal.js";
import { settingsHref } from "../fixes.js";
import { captionCents, MAX_SECONDS } from "../ytgemini.js";
import { blockedOffer } from "../ytblocked.js";
import { transcriptLines } from "../ytpaste.js";
import { langInfo, studyLanguage } from "../languages.js";

/** "1:02:03" for 3723 seconds. */
const clock = (s) => {
  const t = Math.max(0, Math.round(Number(s) || 0));
  const hh = Math.floor(t / 3600), mm = Math.floor((t % 3600) / 60), ss = String(t % 60).padStart(2, "0");
  return hh ? `${hh}:${String(mm).padStart(2, "0")}:${ss}` : `${mm}:${ss}`;
};

/**
 * Offer Gemini captions for `video` ({videoId, title, channel, duration}). `make(video)` writes and keeps
 * them (youtube.js makeGeminiCaptions) and resolves to the episode. Resolves to that episode, or null
 * when the learner turns it down (or goes to Settings for a key, or for the app).
 * `reason`: "blocked" when YouTube wouldn't say which captions the video has ("confirm you're not a bot"),
 * `web`: in the web app (ytblocked.js blockedOffer: the words and the "Get the app" button).
 * `paste(video, lines)` (prototype yt_paste, the web app on a computer): keeps lines made from YouTube's pasted
 * transcript (youtube.js pasteCaptions) and resolves to the episode; given, pasting is offered first.
 * `phone`: the web app on a phone (prototype yt_paste: a shorter message, no pasting).
 */
export function offerGeminiCaptions(video, { hasKey, make, goTo = (href) => { location.hash = href; }, reason = "", web = false,
  paste = null, phone = false }) {
  const blocked = reason === "blocked"
    ? blockedOffer({ web, hasKey, seconds: video.duration, maxSeconds: MAX_SECONDS, paste: !!paste, phone }) : null;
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
    const heading = m.el.querySelector(".modal-head h2");
    const ico = h(`<div class="fix-ico" aria-hidden="true">${icon("sparkle", 30)}</div>`);
    m.el.querySelector(".modal-head").prepend(ico);
    const tooLong = Number(video.duration) > MAX_SECONDS;

    /** The first step: why, and the ways to get captions. */
    function first() {
      box.classList.remove("paste-step");
      heading.textContent = blocked ? blocked.title : "No captions on YouTube";
      ico.innerHTML = icon("sparkle", 30);
      m.body.innerHTML = `<p class="fix-text"></p>
        <p class="muted gem-cost"></p><p class="fix-note" hidden></p>
        <div class="fix-actions"><button type="button" class="primary fix-go"></button><button type="button" class="fix-gem" hidden>Make captions with Gemini</button><button type="button" class="fix-app" hidden>Get the app</button><button type="button" class="ghost fix-no">Not now</button></div>`;
      m.body.querySelector(".fix-text").textContent = blocked ? blocked.text
        : "YouTube's terms don't let Tamkeen download a video's sound to make captions, but Google's Gemini can watch the video itself and write them.";
      const cost = m.body.querySelector(".gem-cost");
      const note = m.body.querySelector(".fix-note");
      const go = m.body.querySelector(".fix-go");
      const gem = m.body.querySelector(".fix-gem");
      const app = m.body.querySelector(".fix-app");
      const no = m.body.querySelector(".fix-no");
      const buttons = [go, gem, app, no];
      no.onclick = () => { if (!working) m.close(); };
      // The Tamkeen app (Settings → Get the app): the other way in the web app, the only one for a video too long for Gemini.
      const toApp = () => { if (!working) { m.close(); goTo(settingsHref("getapp", "getapp")); } };
      app.onclick = toApp;
      app.hidden = !(blocked && blocked.secondary === "app");
      /** Gemini writes the captions (the learner's key), `button` showing that it is busy. */
      const runGemini = async (button) => {
        const label = button.textContent;
        working = true;
        buttons.forEach((b) => { b.disabled = true; });
        note.hidden = true;
        button.textContent = "Gemini is watching the video…";
        cost.textContent = "This can take a minute or two.";
        try {
          result = await make(video);
          working = false;
          m.close();
        } catch (e) {
          working = false;
          buttons.forEach((b) => { b.disabled = false; });
          button.textContent = button === go ? "Try again" : label;
          cost.textContent = "";
          note.textContent = (e && e.message) || "Gemini couldn't make captions. Try again.";
          note.hidden = false;
        }
      };
      if (blocked && blocked.primary === "paste") {
        go.textContent = "Paste YouTube's transcript";
        go.onclick = () => { if (!working) pasteStep(); };
        cost.hidden = true;
        if (blocked.secondary === "gemini") {
          gem.hidden = false;
          gem.onclick = () => { if (!working) runGemini(gem); };
        }
      } else if (tooLong) {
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
        go.onclick = () => { if (!working) runGemini(go); };
      }
      (go.hidden ? no : go).focus();
    }

    /** The second step (prototype yt_paste): where to click on YouTube, the box to paste into, Make the lesson. */
    function pasteStep() {
      box.classList.add("paste-step");
      heading.textContent = "Paste YouTube's transcript";
      ico.innerHTML = icon("copy", 30);
      const mac = /Mac|iPhone|iPad/.test((typeof navigator !== "undefined" && (navigator.platform || navigator.userAgent)) || "");
      const key = mac ? "⌘" : "Ctrl+";
      const study = studyLanguage();
      const studyName = langInfo(study).name || "the language you're learning";
      m.body.innerHTML = `<ol class="paste-steps">
          <li><a class="paste-open" target="_blank" rel="noopener noreferrer">Open the video on YouTube</a></li>
          <li>Under the video, click <b>...more</b>, then <b>Show transcript</b>.</li>
          <li>Click just before the first line of the transcript, scroll to its end and <b>Shift</b>+click after the last line. Copy it: <b>${key}C</b>.</li>
        </ol>
        <textarea class="paste-box" rows="7" dir="auto" spellcheck="false" aria-label="YouTube's transcript"></textarea>
        <p class="paste-sum"></p>
        <div class="fix-actions"><button type="button" class="primary fix-go" disabled>Make the lesson</button><button type="button" class="ghost fix-no">Back</button></div>`;
      const open = m.body.querySelector(".paste-open");
      open.href = `https://www.youtube.com/watch?v=${encodeURIComponent(video.videoId)}`;
      const area = m.body.querySelector(".paste-box");
      area.placeholder = `Paste the transcript here: ${key}V`;
      area.lang = study;
      const sum = m.body.querySelector(".paste-sum");
      const go = m.body.querySelector(".fix-go");
      const back = m.body.querySelector(".fix-no");
      let read = null;
      /** Reads the box and says what it found (or what is wrong) on the line under it. */
      const check = () => {
        const text = area.value;
        sum.classList.remove("bad");
        if (!text.trim()) { read = null; sum.textContent = ""; go.disabled = true; return; }
        read = transcriptLines(text, { duration: video.duration, study });
        const p = read.problem;
        if (p) {
          sum.classList.add("bad");
          sum.textContent = p === "language"
            ? `This is in ${langInfo(read.language).name || "another language"}, not ${studyName}. YouTube's transcript shows the video's own captions, and this video may have none in ${studyName}.`
            : p === "short" ? "That's only a few words. Select the whole transcript, from its first line to its last, and copy it again."
            : "There's no transcript in what was pasted. Copy the lines of YouTube's transcript and paste them here.";
          go.disabled = true;
          return;
        }
        const last = read.lines.at(-1).start;
        let says = `${read.lines.length.toLocaleString()} lines, ${read.words.toLocaleString()} words.`;
        if (!read.timed) says += " No times came with it, so the words will follow the video only roughly.";
        else if (Number(video.duration) > 0 && last < Number(video.duration) * 0.8) {
          says += ` It stops at ${clock(last)} of ${clock(video.duration)}. If that's early, copy down to the last line.`;
        }
        sum.textContent = says;
        go.disabled = false;
      };
      area.addEventListener("input", check);
      // (pasted in one go, as it should be: the main button is next, so Enter makes the lesson)
      area.addEventListener("paste", () => setTimeout(() => { check(); if (!go.disabled) go.focus(); }, 0));
      back.onclick = () => { if (!working) first(); };
      go.onclick = async () => {
        if (working || !read || read.problem) return;
        working = true;
        go.disabled = back.disabled = area.disabled = true;
        go.textContent = "Making the lesson…";
        try {
          result = await paste(video, read.lines);
          working = false;
          m.close();
        } catch (e) {
          working = false;
          go.disabled = back.disabled = area.disabled = false;
          go.textContent = "Make the lesson";
          sum.classList.add("bad");
          sum.textContent = (e && e.message) || "Couldn't make the lesson. Try again.";
        }
      };
      area.focus();
    }

    first();
  });
}
