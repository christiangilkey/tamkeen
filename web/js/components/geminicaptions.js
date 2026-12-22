// The popup for a YouTube video with no captions at all: one short line on why Tamkeen can't make
// them itself (YouTube's terms don't allow downloading its sound) and that Gemini can (it watches
// the video from its link), with a button that has the learner's Gemini key write them. Without a
// Gemini key the button goes to Settings → Word definitions to add one. Shared by every version;
// youtube.js importVideo opens it (ytgemini.js does the asking).
// The same popup, with `reason: "blocked"`, answers YouTube's "confirm you're not a bot" (ytblocked.js says why
// Tamkeen doesn't get around it). In the web app the way that always works is first: the video here, in YouTube's own
// player with YouTube's own captions (`watchScreen`), or on a computer pasting YouTube's transcript.
// With `reason: "needed"` (prototype yt_key_or_extension, DLI students in the web app): every YouTube video opens with the learner's
// Gemini key or the Chrome extension, and this says so (ytblocked.js neededOffer).
// Prototype yt_paste: in the web app on a computer the way is copying YouTube's own transcript (ytpaste.js), in as few
// clicks as can be (the owner, 2026-12-10): the popup says what to do on YouTube and opens the video; there the learner
// clicks "...more" and "Show transcript" and copies the whole page (Ctrl+A, Ctrl+C); back here, Ctrl+V (or the Paste
// button) makes the lesson at once. Nine clicks, two keys and a scroll before; four clicks and three keys now.
// Prototype yt_gemini_key_web (the owner, 2026-12-22: "at least give a section to paste a Gemini key and a button on how
// to get one"): in the web app, a learner with no Gemini key gets a box for one right in the popup, with "How to get a
// key"; saved, the key is kept like the one in Settings and Gemini makes the captions at once (`keySection`).

import { h, saveSettings } from "../app.js";
import { icon } from "../icons.js";
import { openModal } from "./modal.js";
import { settingsHref } from "../fixes.js";
import { captionCents, MAX_SECONDS } from "../ytgemini.js";
import { blockedOffer, keyProblem, neededOffer, offersKeyBox } from "../ytblocked.js";
import { extensionLink } from "../netflix.js";
import { uiLanguage } from "../i18n.js";
import { createYouTubeMedia } from "../ytmedia.js";
import { transcriptLines } from "../ytpaste.js";
import { langInfo, studyLanguage } from "../languages.js";
import { cleanKey } from "../definer.js";
import { showKeyHelp } from "./keyhelp.js";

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
 * "needed" when the web app doesn't ask YouTube (neededOffer; `phone`: on a phone or tablet).
 * `web`: in the web app (ytblocked.js blockedOffer: the words and the buttons).
 * `paste(video, lines)` (prototype yt_paste, the web app on a computer): keeps lines made from YouTube's pasted
 * transcript (youtube.js pasteCaptions) and resolves to the episode; given, pasting is offered first.
 */
export function offerGeminiCaptions(video, { hasKey, make, goTo = (href) => { location.hash = href; }, reason = "", web = false,
  phone = false, paste = null }) {
  const needed = reason === "needed"
    ? neededOffer({ hasKey, phone, seconds: video.duration, maxSeconds: MAX_SECONDS, paste: !!paste }) : null;
  const blocked = reason === "blocked"
    ? blockedOffer({ web, hasKey, seconds: video.duration, maxSeconds: MAX_SECONDS, paste: !!paste }) : needed;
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
    // (no drawing over a refusal: the words are the news; DESIGN.md, no tinted discs)
    if (!blocked) m.el.querySelector(".modal-head").prepend(h(`<div class="fix-ico" aria-hidden="true">${icon("sparkle", 30)}</div>`));
    const tooLong = Number(video.duration) > MAX_SECONDS;
    const keyBox = offersKeyBox({ web, hasKey, seconds: video.duration });

    /** "How to get a key" over this popup: the steps sit on top of it (.over-fix), and closing them (✕, Esc, a tap
     *  beside them, the phone's Back) leaves the popup as it was, a key half typed still in its box. Back in the web
     *  app is the browser's: an entry of ours, same address, sits on top while the steps are open, and Back takes it. */
    function keyHelpOnTop() {
      const MARK = "tamkeenKeyHelp";
      let popped = false;
      const onPop = () => { popped = true; help.close(); };
      const help = showKeyHelp("gemini", { used: "make captions and explain words for you",
        paste: ["Paste it into Tamkeen", "Come back to this video, paste the key into the box under <b>Or use your own Gemini key</b>, and press <b>Save and make captions</b>."] });
      help.el.classList.add("over-fix");
      const done = new MutationObserver(() => {
        if (help.el.isConnected) return;
        done.disconnect();
        window.removeEventListener("popstate", onPop);
        if (!popped && history.state && history.state[MARK]) history.back();
      });
      done.observe(help.el.parentNode, { childList: true });
      try { history.pushState({ [MARK]: true }, ""); window.addEventListener("popstate", onPop); } catch { /* (no history: ✕ and Esc still work) */ }
      return help;
    }

    /** Prototype yt_gemini_key_web: a box for the learner's own Gemini key, "How to get a key" beside it. Saved, the key
     *  is kept like Settings keeps it (aisetup.js) and Gemini makes the captions at once. `buttons`: the screen's own
     *  buttons, off while Gemini works. The key's own news (wrong key, saved, Gemini's answer) shows just under the box,
     *  where the eye is (on a phone the keyboard may hide the rest of the popup). */
    function keySection(buttons) {
      const sec = h(`<section class="gem-key" aria-labelledby="gem-key-h">
        <h3 id="gem-key-h">Or use your own Gemini key</h3>
        <p class="gem-key-why">Google's Gemini watches the video from its link and writes the captions. It costs a few US cents a video, on your key.</p>
        <div class="gem-key-row"><input type="password" class="gem-key-in" autocomplete="off" spellcheck="false" placeholder="Paste your key here" aria-label="Your Gemini key" dir="ltr"><button type="button" class="gem-key-save">Save and make captions</button></div>
        <p class="gem-key-msg" role="status" aria-live="polite" hidden></p>
        <button type="button" class="gem-key-help">How to get a key</button>
      </section>`);
      const input = sec.querySelector(".gem-key-in");
      const save = sec.querySelector(".gem-key-save");
      const help = sec.querySelector(".gem-key-help");
      const msg = sec.querySelector(".gem-key-msg");
      const say = (text, bad = false) => { msg.textContent = text; msg.hidden = !text; msg.classList.toggle("bad", bad); };
      const all = [...buttons, save, help];
      help.onclick = () => { if (!working) keyHelpOnTop(); };
      const run = async () => {
        if (working) return;
        const problem = keyProblem(input.value);
        if (problem) { say(problem, true); input.focus(); return; }
        working = true;
        all.forEach((b) => { b.disabled = true; });
        input.disabled = true;
        const label = save.textContent;
        try {
          await saveSettings({ llm_key_gemini: cleanKey(input.value) });
        } catch (e) {
          working = false;
          all.forEach((b) => { b.disabled = false; });
          input.disabled = false;
          say((e && e.message) || "Couldn't save the key. Try again.", true);
          return;
        }
        const typed = input.value;
        input.value = "";
        save.textContent = "Gemini is watching the video…";
        say("Key saved. This can take a minute or two.");
        try {
          result = await make(video);
          working = false;
          m.close();
        } catch (e) {
          working = false;
          all.forEach((b) => { b.disabled = false; });
          input.disabled = false;
          save.textContent = label;
          // (the key is kept, and put back in the box: a key Google turned down can be tried again or replaced here or in
          //  Settings. A brand-new key can be refused for its first minute while Google switches it on.)
          if (e && e.code === "key") {
            input.value = typed;
            say("Google turned this key down. A brand-new key can take a minute to start working: wait a minute and press Save and make captions again. If it still doesn't work, copy the key again from Google AI Studio.", true);
          } else say((e && e.message) || "Gemini couldn't make captions. Try again.", true);
        }
      };
      save.onclick = run;
      input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); run(); } });
      // (Ctrl+V in the key box is a key, not YouTube's transcript: the paste screen leaves it alone)
      input.addEventListener("paste", (e) => e.stopPropagation());
      return sec;
    }

    /** The first step: why, and the ways to get captions. */
    function first() {
      box.classList.remove("paste-step");
      heading.textContent = blocked ? blocked.title : "No captions on YouTube";
      m.body.innerHTML = `<p class="fix-text"></p>
        <p class="muted gem-cost"></p><p class="fix-note" hidden></p>
        <div class="fix-actions"><button type="button" class="primary fix-go"></button><button type="button" class="fix-gem" hidden>Make captions with Gemini</button><button type="button" class="fix-app" hidden>Get the free app</button><a class="btn fix-open fix-ext" target="_blank" rel="noopener noreferrer" hidden>Get the Chrome extension</a><button type="button" class="ghost fix-no">Not now</button></div>`;
      m.body.querySelector(".fix-text").textContent = blocked ? blocked.text
        : "YouTube's terms don't let Tamkeen download a video's sound to make captions, but Google's Gemini can watch the video itself and write them.";
      const cost = m.body.querySelector(".gem-cost");
      const note = m.body.querySelector(".fix-note");
      const go = m.body.querySelector(".fix-go");
      const gem = m.body.querySelector(".fix-gem");
      const app = m.body.querySelector(".fix-app");
      const ext = m.body.querySelector(".fix-ext");
      const no = m.body.querySelector(".fix-no");
      const buttons = [go, gem, app, no];
      /** The way without a key (prototype yt_key_or_extension): the Chrome extension, or on a phone the Tamkeen app. */
      const showAlt = () => {
        if (needed.alt === "app") {
          app.textContent = "Get the Tamkeen app";
          app.onclick = () => { if (!working) { m.close(); goTo(settingsHref("getapp", "getapp")); } };
          app.hidden = false;
          return;
        }
        ext.href = extensionLink(navigator.userAgent, uiLanguage());
        ext.onclick = () => {
          cost.textContent = "Once it's installed, reload this page and open the video again.";
          cost.hidden = false;
        };
        ext.hidden = false;
      };
      no.onclick = () => { if (!working) m.close(); };
      if (blocked && blocked.primary === "paste") { pasteScreen(); return; }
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
          if (needed) {
            showAlt();
            go.hidden = !!e && (e.code === "private" || e.code === "long"); // (trying again can't help)
          }
        }
      };
      if (needed) {
        cost.textContent = needed.more;
        if (needed.primary === "gemini") {
          cost.textContent = Number(video.duration) > 0 ? `Uses your Gemini key: about ${captionCents(video.duration)} US cents.`
            : "Uses your Gemini key: a few US cents for most videos. It takes public videos up to an hour.";
          go.textContent = "Make captions with Gemini";
          go.onclick = () => { if (!working) runGemini(go); };
        } else if (needed.primary === "key") {
          go.textContent = "Add a Gemini key";
          go.onclick = () => { m.close(); goTo(settingsHref("words", "key", "gemini")); };
        } else go.hidden = true;
        cost.hidden = !cost.textContent;
        if (needed.showAlt) showAlt();
        if (needed.paste) {
          const quiet = h(`<p class="fix-quiet"><button type="button" class="link">Paste YouTube's transcript instead</button></p>`);
          quiet.firstChild.onclick = () => { if (!working) pasteScreen(); };
          m.body.append(quiet);
          buttons.push(quiet.firstChild);
        }
      } else if (blocked && blocked.primary === "watch") {
        // The web app: the video here is the main way; the Tamkeen app (Settings → Get the app) reads these captions
        // from the learner's own connection; Gemini only for a learner who already has a key.
        cost.textContent = blocked.more;
        go.textContent = "Watch it here";
        go.onclick = () => { if (!working) watchScreen(); };
        app.hidden = !blocked.others.includes("app");
        app.onclick = () => { if (!working) { m.close(); goTo(settingsHref("getapp", "getapp")); } };
        gem.hidden = !blocked.others.includes("gemini");
        gem.onclick = () => { if (!working) runGemini(gem); };
        if (keyBox) {
          m.body.append(keySection(buttons));
        }
      } else if (tooLong) {
        cost.textContent = "This video is longer than an hour, too long for Gemini to caption in one go.";
        go.hidden = true;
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

    /** The video here, in YouTube's own player with its own captions on in the language being learned (translated by
     *  YouTube when the video has none in it). YouTube's player asks from the learner's own browser, so the go-between's
     *  refusal doesn't touch it. Its owner may not allow it, or it may not load: then the words say so, with YouTube's
     *  own page as the main way. */
    function watchScreen() {
      stop();
      box.classList.remove("paste-step");
      box.classList.add("watch-step");
      heading.textContent = video.title || "Watch on YouTube";
      heading.dir = "auto";
      m.body.innerHTML = `<div class="fix-video"><div></div></div>
        <p class="muted gem-cost">The captions are YouTube's own, so the words can't be tapped.</p>
        <p class="fix-note" role="status" hidden></p>
        <div class="fix-actions"><a class="btn fix-open" target="_blank" rel="noopener noreferrer">Open it on YouTube</a><button type="button" class="ghost fix-no">Close</button></div>`;
      const open = m.body.querySelector(".fix-open");
      open.href = `https://www.youtube.com/watch?v=${encodeURIComponent(video.videoId)}`;
      m.body.querySelector(".fix-no").onclick = () => m.close();
      const study = studyLanguage();
      const media = createYouTubeMedia(m.body.querySelector(".fix-video > div"), video.videoId,
        { duration: Number(video.duration) || 0, captions: study ? { lang: study, show: true } : null });
      media.addEventListener("error", () => {
        m.body.querySelector(".fix-video").hidden = true;
        m.body.querySelector(".gem-cost").hidden = true;
        const note = m.body.querySelector(".fix-note");
        note.textContent = media.errorMessage;
        note.hidden = false;
        open.classList.add("primary");
      });
      stop = () => media.dispose();
      media.play();
      open.focus();
    }

    /** Prototype yt_paste: copy YouTube's transcript from its own page and paste it, in as few clicks as can be. */
    function pasteScreen() {
      box.classList.add("paste-step");
      heading.textContent = "Copy the captions from YouTube";
      const mac = /Mac|iPhone|iPad/.test((typeof navigator !== "undefined" && (navigator.platform || navigator.userAgent)) || "");
      const key = mac ? "⌘" : "Ctrl+";
      const study = studyLanguage();
      const studyName = langInfo(study).name || "the language you're learning";
      const url = `https://www.youtube.com/watch?v=${encodeURIComponent(video.videoId)}`;
      m.body.innerHTML = `<p class="fix-text"></p>
        <ol class="paste-steps">
          <li>On <a class="paste-open" target="_blank" rel="noopener noreferrer">YouTube</a>, click <b>...more</b> under the video, then <b>Show transcript</b>.</li>
          <li>Press <b>${key}A</b>, then <b>${key}C</b>.<br><span class="muted">It copies the whole page. That's fine: Tamkeen keeps only the transcript.</span></li>
          <li>Come back here and press <b>${key}V</b>.</li>
        </ol>
        <p class="paste-sum" aria-live="polite"></p>
        <div class="fix-actions"><button type="button" class="primary fix-go">Open the video on YouTube</button><button type="button" class="fix-watch">Watch it here</button><button type="button" class="fix-gem" hidden>Make captions with Gemini</button><button type="button" class="ghost fix-no">Not now</button></div>`;
      m.body.querySelector(".fix-text").textContent = needed ? "" : blocked.text;
      m.body.querySelector(".fix-text").hidden = !!needed;
      m.body.querySelector(".paste-open").href = url;
      const sum = m.body.querySelector(".paste-sum");
      const go = m.body.querySelector(".fix-go");
      const watch = m.body.querySelector(".fix-watch");
      const gem = m.body.querySelector(".fix-gem");
      const no = m.body.querySelector(".fix-no");
      const buttons = [go, watch, gem, no];
      const say = (text, bad = false) => { sum.textContent = text; sum.classList.toggle("bad", bad); };
      let opened = false;
      let waiting = null; // a transcript that stops early, waiting for "Make the lesson"
      no.onclick = () => { if (!working) m.close(); };
      watch.onclick = () => { if (!working) watchScreen(); };
      if (blocked.others.includes("gemini")) {
        gem.hidden = false;
        gem.onclick = async () => {
          if (working) return;
          working = true;
          buttons.forEach((b) => { b.disabled = true; });
          gem.textContent = "Gemini is watching the video…";
          say("This can take a minute or two.");
          try {
            result = await make(video);
            working = false;
            m.close();
          } catch (e) {
            working = false;
            buttons.forEach((b) => { b.disabled = false; });
            gem.textContent = "Make captions with Gemini";
            say((e && e.message) || "Gemini couldn't make captions. Try again.", true);
          }
        };
      }
      /** Makes the lesson from `read` (transcriptLines). */
      const makeLesson = async (read) => {
        working = true;
        waiting = null;
        buttons.forEach((b) => { b.disabled = true; });
        go.textContent = "Making the lesson…";
        say(`${read.lines.length.toLocaleString()} lines, ${read.words.toLocaleString()} words.`);
        try {
          result = await paste(video, read.lines);
          working = false;
          m.close();
        } catch (e) {
          working = false;
          buttons.forEach((b) => { b.disabled = false; });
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
      if (keyBox) m.body.append(keySection(buttons));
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
