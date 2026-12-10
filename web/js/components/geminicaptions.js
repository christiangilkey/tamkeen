// The popup for a YouTube video with no captions at all: one short line on why Tamkeen can't make
// them itself (YouTube's terms don't allow downloading its sound) and that Gemini can (it watches
// the video from its link), with a button that has the learner's Gemini key write them. Without a
// Gemini key the button goes to Settings → Word definitions to add one. Shared by every version;
// youtube.js importVideo opens it (ytgemini.js does the asking).
// The same popup, with `reason: "blocked"`, answers YouTube's "confirm you're not a bot" (ytblocked.js says why
// Tamkeen doesn't get around it): Gemini again, and in the web app the Tamkeen app as the other way.
// Prototype yt_paste: in the web app on a computer the way is copying YouTube's own transcript (ytpaste.js), in as few
// clicks as can be (the owner, 2026-12-10): the popup says what to do on YouTube and opens the video; there the learner
// clicks "...more" and "Show transcript" and copies the whole page (Ctrl+A, Ctrl+C); back here, Ctrl+V (or the Paste
// button) makes the lesson at once. Nine clicks, two keys and a scroll before; four clicks and three keys now.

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
    let stop = () => {}; // (the paste screen's listeners, taken off when the popup closes)
    const m = openModal({
      title: blocked ? blocked.title : "No captions on YouTube", cls: "fix-back", cross: false,
      beforeClose: async () => !working,
      onClose: () => { stop(); resolve(result); },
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
      if (blocked && blocked.primary === "paste") { pasteScreen(); return; }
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
        go.onclick = () => { if (!working) runGemini(go); };
      }
      (go.hidden ? no : go).focus();
    }

    /** Prototype yt_paste: copy YouTube's transcript from its own page and paste it, in as few clicks as can be. */
    function pasteScreen() {
      box.classList.add("paste-step");
      heading.textContent = "Copy the captions from YouTube";
      ico.innerHTML = icon("copy", 30);
      const mac = /Mac|iPhone|iPad/.test((typeof navigator !== "undefined" && (navigator.platform || navigator.userAgent)) || "");
      const key = mac ? "⌘" : "Ctrl+";
      const study = studyLanguage();
      const studyName = langInfo(study).name || "the language you're learning";
      const url = `https://www.youtube.com/watch?v=${encodeURIComponent(video.videoId)}`;
      m.body.innerHTML = `<p class="fix-text"></p>
        <ol class="paste-steps">
          <li>On <a class="paste-open" target="_blank" rel="noopener noreferrer">YouTube</a>, click <b>...more</b> under the video, then <b>Show transcript</b>.</li>
          <li>Press <b>${key}A</b>, then <b>${key}C</b>.</li>
          <li>Come back here and press <b>${key}V</b>.</li>
        </ol>
        <p class="paste-sum" aria-live="polite"></p>
        <div class="fix-actions"><button type="button" class="primary fix-go">Open the video on YouTube</button><button type="button" class="fix-gem" hidden>Make captions with Gemini</button><button type="button" class="ghost fix-no">Not now</button></div>`;
      m.body.querySelector(".fix-text").textContent = blocked.text;
      m.body.querySelector(".paste-open").href = url;
      const sum = m.body.querySelector(".paste-sum");
      const go = m.body.querySelector(".fix-go");
      const gem = m.body.querySelector(".fix-gem");
      const no = m.body.querySelector(".fix-no");
      const say = (text, bad = false) => { sum.textContent = text; sum.classList.toggle("bad", bad); };
      let opened = false;
      let waiting = null; // a transcript that stops early, waiting for "Make the lesson"
      no.onclick = () => { if (!working) m.close(); };
      if (blocked.secondary === "gemini") {
        gem.hidden = false;
        gem.onclick = async () => {
          if (working) return;
          working = true;
          [go, gem, no].forEach((b) => { b.disabled = true; });
          gem.textContent = "Gemini is watching the video…";
          say("This can take a minute or two.");
          try {
            result = await make(video);
            working = false;
            m.close();
          } catch (e) {
            working = false;
            [go, gem, no].forEach((b) => { b.disabled = false; });
            gem.textContent = "Make captions with Gemini";
            say((e && e.message) || "Gemini couldn't make captions. Try again.", true);
          }
        };
      }
      /** Makes the lesson from `read` (transcriptLines). */
      const makeLesson = async (read) => {
        working = true;
        waiting = null;
        [go, gem, no].forEach((b) => { b.disabled = true; });
        go.textContent = "Making the lesson…";
        say(`${read.lines.length.toLocaleString()} lines, ${read.words.toLocaleString()} words.`);
        try {
          result = await paste(video, read.lines);
          working = false;
          m.close();
        } catch (e) {
          working = false;
          [go, gem, no].forEach((b) => { b.disabled = false; });
          showPaste();
          say((e && e.message) || "Couldn't make the lesson. Try again.", true);
        }
      };
      /** What was copied (`text`, and `html` when the copy carried it) → the lesson, or a line on what is wrong.
       * `quiet`: read by itself on coming back (Tamkeen may read the clipboard): anything but this video's transcript
       * is left alone. */
      const take = (text, html, quiet = false) => {
        if (working) return;
        // (a whole page copied from YouTube links to its own video: another video's page is the wrong transcript)
        const ours = String(html || "").includes(video.videoId) || (!!video.title && String(text || "").includes(video.title));
        if (quiet && !ours) return;
        if (!ours && /youtube\.com\/watch\?v=|[?&]v=[\w-]{11}/.test(String(html || ""))) {
          say("That's another video's page. Open this one with the YouTube link in step 1 and copy again.", true);
          return;
        }
        const read = transcriptLines(text, { duration: video.duration, study, html });
        const p = read.problem;
        if (p) {
          if (quiet) return;
          say(p === "language"
            ? `This is in ${langInfo(read.language).name || "another language"}, not ${studyName}. YouTube's transcript shows the video's own captions, and this video may have none in ${studyName}.`
            : p === "closed" ? "The transcript wasn't open: click ...more, then Show transcript, and copy again."
            : p === "short" ? `That's only a few words. On YouTube, open the transcript, then press ${key}A and ${key}C.`
            : `There's no transcript in what you copied. On YouTube, open the transcript, then press ${key}A and ${key}C.`, true);
          return;
        }
        const last = read.lines.at(-1).start;
        if (read.timed && Number(video.duration) > 0 && last < Number(video.duration) * 0.8) {
          // (copied before the transcript had all loaded, or the captions stop early: the learner decides)
          waiting = read;
          go.textContent = "Make the lesson";
          go.onclick = () => { if (!working && waiting) makeLesson(waiting); };
          say(`${read.lines.length.toLocaleString()} lines. It stops at ${clock(last)} of ${clock(video.duration)}: if that's early, copy again.`);
          go.focus();
          return;
        }
        makeLesson(read);
      };
      /** Reads the clipboard (the Paste button, or by itself when the learner has let Tamkeen read it). */
      const fromClipboard = async (quiet) => {
        const c = typeof navigator !== "undefined" && navigator.clipboard;
        try {
          let text = "";
          let html = "";
          if (c && c.read) {
            for (const item of await c.read()) {
              if (item.types.includes("text/html")) html = await (await item.getType("text/html")).text();
              if (item.types.includes("text/plain")) text = await (await item.getType("text/plain")).text();
            }
          } else if (c && c.readText) text = await c.readText();
          else throw new Error("no clipboard");
          take(text, html, quiet);
        } catch {
          if (!quiet) say(`Tamkeen isn't allowed to read what you copied in this browser. Press ${key}V instead.`, true);
        }
      };
      const showPaste = () => {
        go.textContent = "Paste";
        go.onclick = () => { if (!working) fromClipboard(false); };
      };
      go.onclick = () => {
        if (working) return;
        // (opened by the click itself, so no popup blocker stops it; YouTube's own page in a new tab)
        window.open(url, "_blank", "noopener");
        opened = true;
        showPaste();
        say(`Back from YouTube? Press ${key}V.`);
      };
      // Ctrl+V anywhere while this is open: no box to click into first.
      const onPaste = (e) => {
        const d = e.clipboardData;
        if (!d || working) return;
        e.preventDefault();
        take(d.getData("text/plain"), d.getData("text/html"));
      };
      // Back from YouTube: if the learner has let Tamkeen read the clipboard (the Paste button, once), it reads it now.
      const onBack = async () => {
        if (!opened || working || waiting || document.visibilityState === "hidden") return;
        try {
          const p = navigator.permissions && await navigator.permissions.query({ name: "clipboard-read" });
          if (p && p.state === "granted") fromClipboard(true);
        } catch { /* (a browser that can't say) */ }
      };
      document.addEventListener("paste", onPaste);
      window.addEventListener("focus", onBack);
      stop = () => {
        document.removeEventListener("paste", onPaste);
        window.removeEventListener("focus", onBack);
      };
      go.focus();
    }

    first();
  });
}
