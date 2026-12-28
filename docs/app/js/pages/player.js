// Episode player: audio controls + transcript with word-level highlighting, laid out in the
// direction of the episode's language.
// Videos ("My videos") play in a <video> with tappable captions on top and the full
// transcript in a panel beside it (desktop) or below it (phone), toggled by a button.
// YouTube videos play in YouTube's own embedded player (ytmedia.js); their tappable captions
// sit BELOW the video, because nothing may be drawn over YouTube's player.
// Netflix titles are laid out exactly like YouTube videos ("embed"): Netflix's player plays in a
// window of its own over the stage (nfmedia.js), so nothing may be drawn over the video there either.
//
// Performance: words are rendered once as <span>s. Each animation frame we binary-search
// the sorted start times (O(log n)) and only touch the DOM when the active word changes.

import { api, esc, h, on, toast, showMenu, hideMenu, download, saveSettings, state, requestNotifications, audioUrl, buzz, mediaProblem,
  netflixBridge, netflixSupport, openNetflix } from "../app.js";
import { saveProgress } from "../progress.js";
import { atEnd, markWatched } from "../watched.js";
import { activeWordIndex, isPunctuated, spokenSentence, formatTime, EDGE_PUNCT } from "../wordlookup.js";
import { episodeLanguage, gap, joinWords, langAttrs, langInfo, regroupWords, studyLanguage, vocabFromDefinition } from "../languages.js";
import { computerOnlyNotice, progressBars, progressNote, statusInfo, isVideo } from "./library.js";
import { createWordBubble, pauseAfterWord } from "../components/wordbubble.js";
import { getDefinition } from "../define-service.js";
import { wordFixer } from "../fixword.js";
import { lookupToggle } from "../components/lookupmode.js";
import { markWord } from "../definer.js";
import * as reader from "./reader.js";
import { favButton } from "../components/favbutton.js";
import { isBook } from "../books.js";
import { isAudiobookFeed } from "../audiobooks.js";
import { captionKind, channelOf, dubbedTrack, followChannel, importVideo, isFollowing, isYouTube, noteWatched, readVideo, saveVideo,
  videoId as youTubeId } from "../youtube.js";
import { ownCaptionsOnly } from "../ytblocked.js";
import { createYouTubeMedia } from "../ytmedia.js";
import { addNetflix, isNetflix, languageName, otherLanguageSubtitles, subtitleNote, trackMenu, unavailableText } from "../netflix.js";
import { selectedSubtitles } from "../netflix-ttml.js";
import { createNetflixMedia } from "../nfmedia.js";
import { streamingPaused, wipBanner } from "../streaming.js";
import { t } from "../i18n.js";
import { mediaFromEpisode, sendButton } from "../components/sendmedia.js";
import { featEpisode, reward, trackStudy } from "../game/game.js";
import { sectionOfFeed, watchSection } from "../libraryhome.js";
import { loadCover, saveCover, track } from "../playcover.js";
import { seenWords } from "../lexicon/seen.js";
import { readingsReady } from "../lexicon/readings.js";
import { icon } from "../icons.js";
import { feature } from "../prototype.js";
import { canWriteHere, readyToTranscribe } from "../components/modeloffer.js";
import { importantKeys, keptNotes, noteKey } from "../classnotes.js";
import { lineBack, lineNext, sentenceStart } from "../sentencestart.js";
import { actionHeld, controllerArea, focusMenu, padMenu } from "../gamepad.js";
import { wordCursor } from "../padcursor.js";
import { wordHtml } from "../wordface.js";
import { displayWords, paintWords, watchVowels } from "../vowels.js";
import { wordClip } from "../wordclip.js";
import { phrasePicker } from "../components/phrasepick.js";
import { isPhrase, phraseText } from "../phrase.js";
import { NO_AUDIO_KINDS } from "../cardvoice.js";
import { voiceNewCard } from "../voiceplay.js";
import { pageGuide } from "../components/tour.js";
import { playerSteps } from "../components/guideart.js";
import { arrowButtons, dictationButton, dictationOn, dictationPanel, realWords } from "../components/dictation.js";
import { sentencesFromWords, wordUnits } from "../dictation.js";
import { mediaSound } from "../appvolume.js";
import { copyOf, keepCopy, setSource } from "../soundcopy.js";
import { mediaWait } from "../components/mediawait.js";
import { dubTipOff, showDubTip } from "../components/dubtip.js";

const SPEEDS = [0.5, 0.6, 0.7, 0.75, 0.8, 0.85, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2];
const CAPTION_WORDS = 12; // longest caption line, in words
// Netflix titles whose subtitles the viewer chose by hand in the player's Subtitles menu, in Netflix's
// player now: title number -> the language of those subtitles (their words are shown even when that
// isn't the language being learned). Kept while the page is drawn afresh; Netflix's answers update it.
const nfHandPicked = new Map();

function lsGet(key, fallback) {
  try { const v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); } catch { return fallback; }
}
function lsSet(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ }
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.append(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
  toast("Copied");
}

function renderPending(view, ep) {
  const panel = h(`<div class="page"><div class="card status-panel stack">
      <h1 dir="auto"></h1>
      <p class="muted" id="st"></p>
      <div id="bar"></div>
      <p class="err" id="err" style="color:var(--danger)"></p>
      <div class="row" style="justify-content:center"><button class="primary" id="go" type="button"></button>
      <a class="btn" href="#/library">Back to library</a></div>
    </div></div>`);
  panel.querySelector("h1").textContent = ep.title;
  const fav = favButton(ep.id); // (a favourite before it is transcribed too: prototype favourites)
  if (fav) panel.querySelector(".row").append(fav);
  const yt = isYouTube(ep);
  if (yt) {
    panel.querySelector("#st").insertAdjacentHTML("afterend",
      `<p class="small muted">This video's captions aren't on this device yet. They arrive with the next sync, or you can fetch them again now.</p>`);
  } else if (isVideo(ep)) {
    const v = h(`<video class="pending-video" controls playsinline preload="metadata"></video>`);
    audioUrl(ep.id).then((url) => { v.src = url; }).catch(() => {});
    panel.querySelector(".status-panel").prepend(v);
    panel.querySelector("#st").insertAdjacentHTML("afterend",
      `<p class="small muted">You can watch it now; captions and the transcript appear once it's transcribed.</p>`);
  } else if (feature("lesson_links")) {
    // (prototype lesson_links, the owner 2026-11-19: "Audios attached should be able to be played even if they arent
    // transcribed yet": a lesson's track or My audio while it waits; the transcript appears once it's made)
    const a = mediaSound(h(`<audio class="pending-audio" controls preload="metadata"></audio>`));
    audioUrl(ep.id).then((url) => { if (url) a.src = url; }).catch(() => {});
    panel.querySelector(".status-panel").prepend(a);
    panel.querySelector("#st").insertAdjacentHTML("afterend",
      `<p class="small muted">You can listen now; the transcript appears once it's transcribed.</p>`);
  }
  view.append(panel);
  const paint = () => {
    const st = statusInfo(ep);
    panel.querySelector("#st").textContent = st.label;
    const bars = progressBars(st);
    panel.querySelector("#bar").replaceChildren(...[bars, progressNote(ep, st)].filter(Boolean));
    panel.querySelector("#err").textContent = ep.status === "failed" ? ep.error || "" : "";
    const go = panel.querySelector("#go");
    const busy = ["queued", "downloading", "transcribing"].includes(ep.status);
    const here = canWriteHere(ep); // (left for the computer: it can be written here instead)
    go.hidden = busy && !here;
    go.textContent = here ? "Write it here" : yt ? "Get captions" : ep.status === "failed" ? "Retry" : "Transcribe";
    if (yt) panel.querySelector("#st").textContent = "Waiting for captions";
  };
  panel.querySelector("#go").onclick = async (e) => {
    if (yt) {
      // Nothing to transcribe: read the captions from YouTube again, then show the player.
      e.target.disabled = true;
      try {
        await importVideo(ep.audio_url);
        window.dispatchEvent(new HashChangeEvent("hashchange"));
      } catch (err) {
        if (!err.quiet) toast(err.message, { error: true });
        e.target.disabled = false;
      }
      return;
    }
    // (nothing here to write it down with yet: the speech model is offered first, modeloffer.js)
    if (!(await readyToTranscribe(send, { force: canWriteHere(ep) }))) return;
    send();
  };
  async function send() {
    requestNotifications();
    try {
      const r = await api("/episodes/transcribe", { method: "POST", body: { ids: [ep.id] } });
      // The phone has left it for the computer: say so (its answer has a note then).
      if (r && r.note && (r.queued || []).includes(ep.id)) { Object.assign(ep, { transcribe_requested_at: Date.now() / 1000, status: "queued", for_computer: !r.here }); paint(); }
      if (r && r.computer_only) computerOnlyNotice();
    } catch (e) { toast(e.message, { error: true }); }
  }
  paint();
  return on("episode", (e) => {
    if (e.id !== ep.id) return;
    Object.assign(ep, e);
    if (e.status === "done") window.dispatchEvent(new HashChangeEvent("hashchange"));
    else paint();
  });
}

/** A Netflix title while Movies/TV is switched off (streaming.js): the banner, and back to the library. It doesn't play. */
function renderStreamingPaused(view, ep) {
  const panel = h(`<div class="page"><div class="wip-page stack">
      <h1 dir="auto"></h1>
      <div class="row" style="justify-content:center"><a class="btn" href="#/library?show=netflix">Back to library</a></div>
    </div></div>`);
  panel.querySelector("h1").textContent = ep.title;
  panel.querySelector("h1").after(wipBanner());
  view.append(panel);
  return undefined;
}

/** A Netflix title on a device where Netflix can't play in this page (the phones, the web app): why;
 * or, in the web app with the browser extension, a button that plays it in Netflix's own tab, with
 * Tamkeen's subtitle bar there. */
async function renderNetflixElsewhere(view, ep) {
  const { reason, extension } = await netflixSupport().catch(() => ({ reason: "" }));
  if (extension && /^\d{3,12}$/.test(String(ep.guid || ""))) {
    const panel = h(`<div class="page"><div class="card status-panel stack">
        <h1 dir="auto"></h1>
        <p>This title plays on Netflix, in a new tab, with Tamkeen's subtitle bar over Netflix's player. Words you save there come back to your Vocab.</p>
        <div class="row" style="justify-content:center">
          <a class="btn primary" target="_blank" rel="noopener">${icon("film", 16)} Watch on Netflix</a>
          <a class="btn" href="#/library">Back to library</a>
        </div>
      </div></div>`);
    panel.querySelector("h1").textContent = ep.title;
    panel.querySelector("a.primary").href = `https://www.netflix.com/watch/${ep.guid}`;
    const fav = favButton(ep.id);
    if (fav) panel.querySelector(".row").append(fav);
    view.append(panel);
    return undefined;
  }
  const { title, lines } = unavailableText(reason);
  const panel = h(`<div class="page"><div class="card status-panel stack">
      <h1 dir="auto"></h1>
      <p><strong></strong></p>
      <p></p>
      <p class="small muted"></p>
      <div class="row" style="justify-content:center"><a class="btn" href="#/library">Back to library</a></div>
    </div></div>`);
  panel.querySelector("h1").textContent = ep.title;
  panel.querySelector("strong").textContent = title;
  const [, why, where] = panel.querySelectorAll("p");
  why.textContent = lines[0];
  where.textContent = lines[1];
  const fav = favButton(ep.id);
  if (fav) panel.querySelector(".row").append(fav);
  view.append(panel);
  return undefined;
}

export async function render(view, { id, query }) {
  const data = await api(`/episodes/${id}/transcript`);
  const ep = data.episode;
  if ((ep.audio_type || "") === "video/instagram") { // an Instagram reel: pages/reels.js plays those
    location.replace(`#/reels/play?at=${id}`);
    return undefined;
  }
  // Netflix: only where its player can be laid over the stage (Tamkeen for Windows).
  const nf = isNetflix(ep);
  if (nf && streamingPaused()) return renderStreamingPaused(view, ep); // (Movies/TV switched off while it is finished)
  if (nf && (!netflixBridge() || !(await netflixSupport().catch(() => ({ ok: false }))).ok)) return renderNetflixElsewhere(view, ep);
  if (reader.isPage(ep) && data.words.text.length) return reader.render(view, { id, data, query });
  if (isBook(ep) && data.words.text.length) return (await import("./book.js")).render(view, { id, data, query });
  // (A Netflix title plays at once: its subtitles arrive once Netflix's player has started.)
  if (!nf && (ep.status !== "done" || !data.words.start.length)) return renderPending(view, ep);
  // A Netflix title's words are Netflix's subtitles in the language being learned. Kept in another
  // language (it was watched while learning that one), they aren't shown: Netflix's subtitles in the
  // language being learned now arrive as it plays and take their place. (Unless they are the ones
  // the viewer chose in the player's Subtitles menu: those are shown, in whatever language.)
  const kept = { audio_type: ep.audio_type, language: episodeLanguage(ep), words: data.words.start.length };
  const hideKept = () => otherLanguageSubtitles(kept, kept.words) && nfHandPicked.get(ep.guid) !== kept.language;
  const keptHidden = hideKept();
  if (keptHidden) {
    data.words = { start: [], end: [], text: [], seg: [] };
    data.segments = [];
    data.vowels = null;
    ep.language = studyLanguage();
  }

  const lang = episodeLanguage(ep);
  // Back and forward go by line where there are lines (the owner, 2026-11-30: "back one would go to the line that was
  // shown previously, and forward one would show the next line"); without lines, by 5 seconds as before. (Lines that
  // arrive later, Netflix's subtitles, draw the page afresh.)
  const byLine = data.segments.length > 0;
  const segTexts = new Map(data.segments.map((s) => [s.idx, s.text]));
  await readingsReady(lang); // Japanese and Chinese: the dictionary that splits them into words, if downloaded
  const W = regroupWords(data.words, lang, true, (s) => segTexts.get(s)); // real words for Japanese/Chinese
  const n = W.start.length;
  const starts = Float64Array.from(W.start);
  const ends = Float64Array.from(W.end);
  const segOf = Int32Array.from(W.seg);
  const texts = W.text;
  // Arabic with "Show vowels" on: the words are DRAWN vowelled (vowels.js); `texts` stay as they are.
  let vowels = data.vowels || null;
  let shown = displayWords(texts, vowels, (i) => segOf[i]);

  // ---------- markup ----------
  const img = ep.image || ep.feed_image;
  const vid = isVideo(ep);
  const yt = isYouTube(ep);
  // Played by another company's player that nothing may be drawn over (YouTube's, Netflix's): the
  // clickable captions go under the video and the word popup into the transcript.
  const embed = yt || nf;
  // A word saved from here keeps no sound of its own (YouTube's and Netflix's sound is never taken):
  // the card gets its voice instead (cardvoice.js), or the popup offers "Add audio" (wordbubble.js).
  const voiceless = NO_AUDIO_KINDS.includes(ep.audio_type || "");
  // Captions written by a person are timed per line, not per word (see ytcaptions.js); so are
  // Netflix's subtitles.
  const lineTimed = nf || (yt && ep.model !== "youtube-auto");
  const transcriptHtml = `<div class="transcript-wrap">
        <div class="transcript ar" id="transcript" ${langAttrs(lang)} tabindex="0"></div>
        <button type="button" class="back-to-current primary" id="back" hidden>↓ Back to current</button>
      </div>`;
  // Videos (computer): a slim handle on the transcript panel's edge folds the panel away and back.
  const handleHtml = `<button type="button" class="panel-handle" id="panel-handle">${icon("chevron", 18)}</button>`;
  view.append(h(`
    <div class="player${vid ? " video" : ""}${embed ? " yt" : ""}${nf ? " nf" : ""}">
      <div class="player-head">
        <a class="btn ghost" href="#/feed/${ep.feed_id}" title="Back">←</a>
        ${img ? `<img src="${esc(img)}" alt="" referrerpolicy="no-referrer">` : ""}
        <div class="meta">
          <div class="title" dir="auto">${esc(ep.title)}</div>
          <div class="small muted">${esc(ep.feed_title)} · ${n.toLocaleString()} words</div>
        </div>
        ${yt && channelOf(ep) ? `<span class="follow-wrap">
          <button type="button" class="follow-btn" id="follow" aria-pressed="false"><span class="mark">+</span><span class="label">Follow</span></button>
          <span class="follow-pop" id="follow-pop" hidden>Following</span>
        </span>` : ""}
        <div class="row">
          ${vid ? `<button type="button" id="toggle-panel" title="Show or hide the full transcript (T)" aria-label="Transcript">${icon("transcript", 16)}<span class="lbl">Transcript</span></button>
          <button type="button" class="ghost" id="toggle-cc" title="Show or hide the clickable captions (C)">CC</button>
          <button type="button" class="ghost" id="fullscreen" title="Full screen (F)">⛶</button>` : ""}
          ${nf ? `<button type="button" id="nf-audio" title="Audio" aria-label="Audio" disabled>${icon("sound", 16)}<span class="lbl">Audio</span></button>
          <button type="button" id="nf-subs" title="Subtitles" aria-label="Subtitles" disabled>${icon("subtitles", 16)}<span class="lbl">Subtitles</span></button>` : ""}
          ${embed ? `<button type="button" class="ghost" id="more" title="${nf ? "Text size and full screen" : "Text size, full screen and saving the transcript"}">⋯</button>` : ""}
          <button type="button" class="ghost" id="font-down" title="Smaller text">A−</button>
          <button type="button" class="ghost" id="font-up" title="Larger text">A+</button>
          ${nf ? "" : `<button type="button" id="exp-txt">TXT</button>
          <button type="button" id="exp-srt">SRT</button>
          <button type="button" id="exp-vtt">VTT</button>`}
        </div>
      </div>
      ${embed ? `<div class="stage" id="stage">
        <div class="yt-col">
          <div class="screen" id="screen">${nf ? `<div class="nf-frame" id="nf-frame"><p class="nf-msg">Opening Netflix…</p></div>` : `<div id="yt-frame"></div>`}</div>
          <div class="captions" id="captions" ${langAttrs(lang)}></div>
          <div class="yt-note" id="yt-note" hidden></div>
        </div>
        ${handleHtml}${transcriptHtml}
      </div>` : vid ? `<div class="stage" id="stage">
        <div class="screen" id="screen">
          <video id="video" playsinline></video>
          <div class="captions" id="captions" ${langAttrs(lang)}></div>
        </div>
        ${handleHtml}${transcriptHtml}
      </div>` : transcriptHtml}
      <div class="controls">
        <div class="seekrow">
          <span id="cur">0:00</span>
          <input type="range" id="seek" min="0" max="1" step="0.1" value="0" aria-label="Seek">
          <span id="dur">0:00</span>
        </div>
        <div class="btnrow">
          <span id="loop-chip" class="chip" hidden>⟲ Looping sentence <button type="button" id="loop-off" title="Stop looping">✕</button></span>
          ${byLine ? `<button type="button" id="back5" class="by-line" title="Previous line (←)" aria-label="Previous line">${icon("lineprev", 18)}</button>`
            : `<button type="button" id="back5" title="Back 5 seconds (←)">⟲ 5s</button>`}
          <button type="button" id="play" class="play primary" title="Play/Pause (Space)">▶</button>
          ${byLine ? `<button type="button" id="fwd5" class="by-line" title="Next line (→)" aria-label="Next line">${icon("linenext", 18)}</button>`
            : `<button type="button" id="fwd5" title="Forward 5 seconds (→)">5s ⟳</button>`}
          <select id="speed" title="Playback speed">${SPEEDS.map((s) => `<option value="${s}">${s}×</option>`).join("")}</select>
        </div>
      </div>
    </div>`));

  const $ = (sel) => view.querySelector(sel);
  const tr = $("#transcript");
  pageGuide("player", view.querySelector(".player"), playerSteps("player")); // the "?" in the top bar

  // ---------- audio ----------
  const posKey = `pos:${id}`;
  const startAt = query.get("t") !== null ? Number(query.get("t")) : lsGet(posKey, 0);
  let duration = ep.duration || 0;
  // A YouTube video is driven through an object that behaves like an <audio> element.
  // YouTube's own captions prefer the language being learned; when these captions are in another
  // language, YouTube's are switched on in it (translated by YouTube; see ytmedia.js).
  const study = studyLanguage();
  // YouTube's player starts loading before the transcript is drawn (the owner, 2026-11-20: long videos showed a black
  // screen for a while). Drawing a long video's words (7,500 for 53 minutes) took the page ~0.1 s on a computer, more
  // on a phone, and YouTube's player was only made after it; on Android the two share one thread.
  const ytMedia = yt ? createYouTubeMedia($("#yt-frame"), youTubeId(ep.audio_url) || ep.guid,
    { start: startAt, duration, captions: { lang: study, show: lang !== study } }) : null;
  if (ytMedia) await null; // (its player is made now, before the words are drawn)
  // ... and which words are new (a pass over every word, with the dictionaries) waits until it has loaded.
  const ytLoaded = ytMedia ? new Promise((done) => {
    ytMedia.addEventListener("loadedmetadata", done, { once: true });
    ytMedia.addEventListener("error", done, { once: true });
    setTimeout(done, 5000);
  }) : null;

  // Build transcript HTML in one pass (fast even for 10k+ words).
  const parts = [];
  let w = 0;
  for (const seg of data.segments) {
    parts.push(`<p class="seg" data-s="${seg.idx}" data-t="${formatTime(seg.start)}">`);
    const first = w;
    while (w < n && segOf[w] === seg.idx) {
      if (w > first) parts.push(gap(texts[w - 1], texts[w], lang));
      parts.push(`<span class="w" data-i="${w}">${wordHtml(shown[w], lang)}</span>`);
      w++;
    }
    if (w === first) parts.push(esc(seg.text));
    parts.push("</p>");
  }
  tr.innerHTML = parts.join("");
  // A Netflix title's subtitles come from Netflix once it plays; the page is drawn afresh then.
  // (t(): the transcript is in the language being learned, which the page's translation leaves alone.)
  const nfWaiting = nf ? t("Netflix's {0} subtitles appear here once the title starts playing.", languageName(studyLanguage())) : "";
  if (nf && !n) {
    tr.innerHTML = `<p class="nf-wait" dir="auto"></p>`;
    tr.firstChild.textContent = nfWaiting;
  }
  const wordEls = tr.querySelectorAll(".w");
  const segEls = [...tr.querySelectorAll(".seg")]; // one per line, in order (none while Netflix's are awaited)
  // Words never tapped before are drawn in purple; a tap makes every form of the word "seen".
  // (coloured first: the words where it opens, a podcast reopened at its saved place)
  let startSeg = null;
  for (const seg of data.segments) { if (seg.start <= startAt) startSeg = seg.idx; else break; }
  const startWord = startSeg === null ? 0 : Math.max(0, segOf.indexOf(startSeg));
  const seen = seenWords({ tokens: texts, lang, els: wordEls, wait: ytLoaded, start: startWord });
  // "You know about 85% of this" under the title (prototype know_about; tapped: its useful new words)
  if (feature("know_about")) import("../components/knowabout.js").then((m) => m.headLine(view.querySelector(".player-head .meta"), ep, data)).catch((e) => console.warn(e));
  // From the Classroom (prototype "classroom"): the words the teacher marked important are underlined (classnotes.js).
  if (feature("classroom")) {
    const marked = importantKeys(keptNotes(id));
    if (marked.size) wordEls.forEach((el, i) => { if (marked.has(noteKey(texts[i]))) el.classList.add("tw-important"); });
  }

  // A Netflix title plays in Netflix's own player, in a window laid over the stage (nfmedia.js);
  // its subtitles and soundtrack are switched to the language being learned now (not the one it was
  // first watched in: after a change of language, Netflix's subtitles follow it).
  const audio = yt ? ytMedia
    : nf ? createNetflixMedia($("#screen"), ep.guid, { bridge: netflixBridge(), lang: study, duration,
      onState: (s) => netflixState(s) })
    : vid ? $("#video") : new Audio();
  if (!embed) {
    mediaSound(audio);  // Settings → Sound volume's media slider (YouTube and Netflix keep their own)
    audio.preload = "auto";
    setSource(audio, await audioUrl(id));
  }
  // A podcast's server can put other adverts into every download: the copy that goes with the words stays (soundcopy.js).
  const stopCopy = embed ? () => {} : keepCopy(audio, id, () => audioUrl(id));
  const copy = embed ? null : copyOf(id);
  if (copy && !copy.ok && !vid) {
    const note = h(`<p class="small muted copy-note"></p>`);
    note.textContent = t("The words may not match the sound: this podcast's ads change with every download.");
    $(".seekrow").after(note);
  }
  window.__apsAudio = audio; // handy for debugging from the devtools console
  // A spinner while the video loads, jumps or buffers, then Try again if it takes too long (components/mediawait.js;
  // the owner, 2026-11-20: YouTube showed a black screen until it had loaded). Netflix says "Opening Netflix…".
  // Audio (podcasts, audiobooks, your own audio) has no picture: its line goes beside the time bar (the owner, 2026-11-20: a
  // podcast said "Playback failed" while its audio was still loading). A load that really fails says so there, with
  // Try again, instead of a message that goes away.
  let wantPlay = false; // play was pressed and not since paused: played once it can be (play() turned down while loading)
  // (No guess at the reason: the owner, 2026-12-09, was signed in when it told him to check that. The real reason, where it
  // can be found, comes from explain below.)
  const loadFailed = vid ? t("Couldn't load the video. Press Try again, or play it on your phone.")
    : t("Couldn't load the audio. If it streams from the podcast's server, check your connection.");
  const stopWait = yt ? mediaWait(audio, { screen: $("#screen"), band: $("#captions") })
    : nf ? () => {}
    : mediaWait(audio, { screen: vid ? $("#screen") : null, band: vid ? null : $(".seekrow"), wanted: () => wantPlay, errorText: loadFailed,
      explain: () => mediaProblem(id) }); // (the real reason, where it can be found: a work network blocking Drive, the format…)
  let speed = lsGet("speed", 1);
  $("#speed").value = String(speed);

  audio.addEventListener("loadedmetadata", () => {
    if (Number.isFinite(audio.duration) && audio.duration > 0) duration = audio.duration;
    $("#seek").max = String(duration);
    $("#dur").textContent = formatTime(duration);
    audio.defaultPlaybackRate = speed;
    audio.playbackRate = speed;
    if (startAt > 0 && startAt < duration) audio.currentTime = startAt;
    tick();
  }, { once: true });
  audio.addEventListener("error", () => {
    // (Your own audio and videos: said in place, with Try again, by mediaWait above. A load only interrupted on its way
    // is no failure.)
    if (disposed || !embed) return;
    toast(yt ? audio.errorMessage || "YouTube couldn't play this video." : audio.errorMessage || "Netflix couldn't play this title.", { error: true });
  });

  // ---------- highlight + follow ----------
  let curIdx = -1;
  let follow = true;
  let loop = null; // {start, end, first, last}
  let seeking = false;
  let lastSecond = -1;
  let raf = 0;

  function ensureVisible(el, force = false) {
    const cr = tr.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const topBand = cr.top + cr.height * 0.12;
    const bottomBand = cr.top + cr.height * 0.7;
    if (!force && r.top >= topBand && r.bottom <= bottomBand) return;
    const delta = r.top - cr.top - cr.height * 0.33;
    tr.scrollTo({ top: tr.scrollTop + delta, behavior: Math.abs(delta) > cr.height * 1.5 ? "auto" : "smooth" });
  }

  // ---------- captions (videos): the current line of the transcript, tappable ----------
  const capEl = vid ? $("#captions") : null;
  const segFirst = new Map();
  for (let i = 0; i < n; i++) if (!segFirst.has(segOf[i])) segFirst.set(segOf[i], i);
  let capStart = -1;
  let capEls = [];
  let capHeld = false;
  let bubble = null;
  let cursor = null;  // the controller's highlight in the words (padcursor.js), made further down
  function showCaption(idx) {
    if (cursor && cursor.on) idx = cursor.at;  // the captions show the highlighted word's line while it is out
    // Keep the tapped word in place while its popup is open. (Not on YouTube when the choice is
    // to keep playing: there the popup hangs below the captions, so they can carry on.)
    // (Nor while a finger or the mouse is on a caption word: it may be dragged across to the next words.)
    if (!capEl || capHeld || (bubble && bubble.open && !(embed && !pauseAfterWord()))) return;
    let start = -1;
    let end = -1;
    if (idx >= 0) {
      const first = segFirst.get(segOf[idx]);
      start = first + Math.floor((idx - first) / CAPTION_WORDS) * CAPTION_WORDS;
      end = start;
      while (end + 1 < n && end + 1 < start + CAPTION_WORDS && segOf[end + 1] === segOf[idx]) end++;
    }
    if (start === capStart) return;
    capStart = start;
    capEl.innerHTML = start < 0 ? ""
      : Array.from({ length: end - start + 1 }, (_, k) =>
        `${k ? gap(texts[start + k - 1], texts[start + k], lang) : ""}<span class="w" data-i="${start + k}">${wordHtml(shown[start + k], lang)}</span>`).join("");
    capEls = [...capEl.querySelectorAll(".w")];
    if (start >= 0) seen.paint(capEls, start);
    if (cursor) cursor.repaint();
  }
  const capWord = (i) => (capStart >= 0 ? capEls[i - capStart] : null);
  seen.onPaint = () => { if (capStart >= 0) seen.paint(capEls, capStart); };

  function setActive(idx) {
    if (idx === curIdx) return;
    if (curIdx >= 0) {
      wordEls[curIdx].classList.remove("cur");
      capWord(curIdx)?.classList.remove("cur");
    }
    curIdx = idx;
    showCaption(idx);
    if (idx >= 0) {
      wordEls[idx].classList.add("cur");
      capWord(idx)?.classList.add("cur");
      if (follow) ensureVisible(wordEls[idx]);
    }
  }

  // update() does the per-frame work. It's driven by requestAnimationFrame while playing, and
  // also by the audio's own 'timeupdate' events (~4 Hz), which keep sentence loops and the
  // highlight correct even when the window is hidden and animation frames are paused.
  function tick() {
    raf = 0;
    update();
    if (!audio.paused) raf = requestAnimationFrame(tick);
  }

  let disposed = false;
  let clipEnd = null; // when set, playback pauses at this time (word/sentence preview)
  let clipTimer = 0;
  // Played to near the end without skipping (playcover.js): a podcast episode or a Netflix title then counts toward
  // the creature game's Chorus or Broadcast colouring (game/rules.js finishedEpisode). Not a YouTube video, nor the
  // learner's own files: only episodes from a podcast's feed.
  const featKind = nf ? "netflix" : !yt && !isAudiobookFeed(ep.feed_url) && /^https?:/i.test(String(ep.feed_url || "")) ? "podcast" : null;
  const featId = nf ? String(ep.guid) : String(ep.uid || id);
  let cover = null;
  let coverAt = 0;
  function trackCover(t) {
    if (!featKind || !(duration > 0)) return;
    const now = Date.now();
    if (now - coverAt < 250) return;
    coverAt = now;
    if (!cover || Math.abs(cover.d - duration) >= 2) cover = loadCover(`${featKind}:${featId}`, duration);
    if (track(cover, t, !audio.paused, Number(audio.playbackRate) || 1, now)) {
      saveCover(`${featKind}:${featId}`, cover);
      featEpisode(featKind, featId);
    }
  }
  function update() {
    if (disposed) return;
    let t = audio.currentTime;
    trackCover(t);
    if (clipEnd !== null && t >= clipEnd) {
      // End of a single-word/sentence clip: stop right after it.
      clipEnd = null;
      audio.pause();
    } else if (loop && clipEnd === null && (t >= loop.end || t < loop.start - 0.5)) {
      audio.currentTime = t = loop.start;
    }
    setActive(activeWordIndex(starts, ends, t, 1.5));
    if (!seeking) {
      $("#seek").value = String(t);
      const s = Math.floor(t);
      if (s !== lastSecond) {
        lastSecond = s;
        $("#cur").textContent = formatTime(t);
        if (s % 5 === 0) { lsSet(posKey, t); remember(); }
      }
    }
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
  // For Home's "Continue" button: how far through this is.
  const remember = () => {
    if (!duration) return;
    saveProgress({ id, kind: vid ? "video" : "audio", title: ep.title, sub: ep.feed_title, image: img || "",
                   pos: audio.currentTime || 0, dur: duration });
    if (cover) saveCover(`${featKind}:${featId}`, cover); // (what was really played, so it can be finished another day)
    // Played to the end: the Library's "Watched" label, and its order puts it last (watched.js, libsort.js). Videos and,
    // since the Library sorts everything by it (the owner, 2026-11-21), audio too.
    if (atEnd(audio.currentTime || 0, duration)) markWatched(id);
  };
  audio.addEventListener("timeupdate", update);

  // Playing again brings the transcript back to the word being said, also after scrolling away from
  // it while paused (the owner: "bring the view to the currently highlighted word once audio is unpaused").
  audio.addEventListener("play", () => {
    if (disposed) return;
    $("#play").textContent = "❚❚";
    const was = follow;
    follow = true;
    $("#back").hidden = true;
    if (curIdx >= 0) ensureVisible(wordEls[curIdx], !was);
    kick();
  });
  audio.addEventListener("pause", () => {
    // Any pause ends a word/sentence clip, so the next play continues normally. But not one already played again:
    // an <audio>'s "pause" arrives a moment after pause(), so a piece stopped and the next one started at once
    // (Type what you hear's arrows, Hear it again) would lose the next one's end, and it played on past it (the owner,
    // 2026-11-20: a podcast "isn't pausing … at the right intervals like the YouTube one", whose pause is said at once).
    if (audio.paused) clipEnd = null;
    if (!disposed) { $("#play").textContent = "▶"; lsSet(posKey, audio.currentTime); remember(); kick(); }
  });
  audio.addEventListener("seeked", () => { if (!disposed) kick(); });
  audio.addEventListener("ended", () => {
    markWatched(id);
    if (!disposed) $("#play").textContent = "▶";
  });
  // Manual scrolling is detected from user input (wheel, touch, keys, scrollbar drag), never
  // from 'scroll' events, which our own auto-scroll also fires (possibly late, e.g. when the
  // window is in the background and smooth scrolling stalls).
  function userScrolled() {
    if (follow) { follow = false; $("#back").hidden = false; }
  }
  tr.addEventListener("wheel", userScrolled, { passive: true });
  tr.addEventListener("touchmove", userScrolled, { passive: true });
  tr.addEventListener("keydown", (e) => {
    if (["PageUp", "PageDown", "ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) userScrolled();
  });
  tr.addEventListener("pointerdown", (e) => {
    // Pressing on the scrollbar (left side in RTL, right side in LTR) targets the container itself.
    if (e.target === tr && (e.offsetX < tr.clientLeft || e.offsetX > tr.clientLeft + tr.clientWidth)) userScrolled();
  });
  $("#back").onclick = () => {
    follow = true;
    $("#back").hidden = true;
    if (curIdx >= 0) ensureVisible(wordEls[curIdx], true);
  };

  // ---------- transport ----------
  // A play turned down because the sound was still loading (AbortError: its load was interrupted on the way) is no
  // failure: it plays once it can, unless paused meanwhile (the owner, 2026-11-20: "Playback failed: The fetching
  // process for the media resource was aborted…", then it worked). Other refusals are said.
  const play = () => {
    wantPlay = true;
    return audio.play().then(() => {}, (e) => {
      if (disposed) return;
      if (e && e.name === "AbortError") {
        audio.addEventListener("canplay", () => { if (wantPlay && audio.paused && !disposed) audio.play().catch(() => {}); }, { once: true });
        stopWait.paint?.();
        return;
      }
      wantPlay = false;
      // (A sound that couldn't be loaded at all is said in place, with Try again: mediaWait above.)
      if (!embed && audio.error && audio.error.code !== 1) { stopWait.paint?.(); return; }
      toast(`Playback failed: ${e.message}`, { error: true });
    });
  };
  audio.addEventListener("playing", () => { wantPlay = false; }); // (it plays: nothing is waiting any more)
  /** Paused by the learner (the button, Space, the phone's controls): a play still waiting for the sound is let go. */
  const pause = () => { wantPlay = false; audio.pause(); stopWait.paint?.(); };
  const seekTo = (t, autoplay = true) => {
    clipEnd = null;
    audio.currentTime = Math.max(0, Math.min(t, duration || t));
    follow = true;
    $("#back").hidden = true;
    if (autoplay && audio.paused) play();
    kick();
  };
  // Play while Type what you hear is open does what its round button (the check mark) does: the piece is shown, or the
  // next one plays and stops at its end (the owner, 2026-11-21: "pressing the play button should work exactly like
  // pressing the check mark button"). The same for Space, a controller and the phone's or keyboard's media keys. Pause
  // stays pause. With the panel put away (or finished), Play plays on as always.
  const playPressed = () => {
    if (audio.paused && dict && dict.pressGo()) return;
    clipEnd = null;
    audio.paused ? play() : pause();
  };
  $("#play").onclick = playPressed;
  // Back to the start of the line being heard (again within a second: the line before): the R key. No button of its
  // own (the owner, 2026-11-19 for YouTube: "the second rewind button should be removed"; 2026-11-20 the others, whose
  // bar was cut off on a phone): Back does much the same now.
  const lineStarts = Float64Array.from(data.segments.map((s) => s.start)).sort();
  const lineAgain = () => seekTo(sentenceStart(lineStarts, audio.currentTime), false);
  // Back: the start of the line being heard if more than 1.5 s into it, else the line before (sentencestart.js
  // lineBack); Forward: the next line, nothing after the last. Without lines, 5 seconds. The arrow keys and the phone's
  // skip buttons the same.
  const stepBack = () => (byLine ? seekTo(lineBack(lineStarts, audio.currentTime), false) : seekTo(audio.currentTime - 5, false));
  const stepFwd = () => {
    if (!byLine) { seekTo(audio.currentTime + 5, false); return; }
    const to = lineNext(lineStarts, audio.currentTime);
    if (to !== null) seekTo(to, false);
  };
  $("#back5").onclick = () => (dict ? dict.back() : stepBack()); // (typing: by the piece)
  $("#fwd5").onclick = () => (dict ? dict.next() : stepFwd());
  $("#speed").onchange = (e) => {
    speed = Number(e.target.value);
    audio.playbackRate = speed;
    audio.defaultPlaybackRate = speed;
    lsSet("speed", speed);
  };
  $("#seek").addEventListener("input", (e) => { seeking = true; $("#cur").textContent = formatTime(Number(e.target.value)); });
  $("#seek").addEventListener("change", (e) => { seeking = false; seekTo(Number(e.target.value), false); });

  // ---------- send to a friend: the paper airplane (components/sendmedia.js) ----------
  // First in the banner's row of buttons, for every kind of thing this player plays. It sends
  // what is playing and the moment it has reached; the user's own files can't be sent, and the
  // button says so.
  // (Not a Netflix title: its words are Netflix's subtitles, from the user's own Netflix, for his own study.)
  if (!nf) $(".player-head > .row").prepend(sendButton(() => mediaFromEpisode(ep, { at: audio.currentTime || 0 })));
  // "Correct the transcript" (components/transcripteditor.js): any recording's words put right a line at a time while
  // hearing them; the page is drawn again with them once saved. (Not Netflix: its words are Netflix's own subtitles.)
  if (!nf && data.segments.length) {
    const fix = h(`<button type="button" class="ghost icon" title="Correct the transcript" aria-label="Correct the transcript">${icon("edit", 20)}</button>`);
    fix.onclick = async () => {
      audio.pause();
      (await import("../components/transcripteditor.js")).openTranscriptEditor(ep, {
        onSaved: () => window.dispatchEvent(new HashChangeEvent("hashchange")) });
    };
    $(".player-head > .row").prepend(fix);
  }
  // The favourite heart (prototype favourites, components/favbutton.js): first in the row, for everything played here
  // (a Netflix title too).
  const fav = favButton(ep.id);
  if (fav) $(".player-head > .row").prepend(fav);

  // ---------- an audiobook's next chapter (audiobooks.js) ----------
  // A button to it (it lights up when this chapter ends), and the next chapter is transcribed while
  // this one plays, so the book goes on chapter after chapter without waiting.
  async function nextChapter() {
    let list;
    try { list = (await api(`/episodes?${new URLSearchParams({ feed_id: ep.feed_id, limit: 500 })}`)).items || []; } catch { return; }
    if (disposed) return;
    const at = list.findIndex((x) => String(x.id) === String(ep.id));
    const next = at >= 0 ? list[at + 1] : null;
    if (!next) return; // the last chapter
    const b = h(`<a class="btn ghost next-chapter" href="#/episode/${esc(next.id)}"><span class="lbl">Next chapter</span> ${icon("chevron", 16)}</a>`);
    b.title = t("Next chapter: {0}", next.title);
    b.setAttribute("aria-label", "Next chapter");
    $(".player-head > .row").append(b);
    audio.addEventListener("ended", () => { if (!disposed) b.classList.replace("ghost", "primary"); });
    if (next.status === "new" && !next.transcribe_requested_at) {
      api("/episodes/transcribe", { method: "POST", body: { ids: [next.id] } }).catch(() => {});
    }
  }
  if (isAudiobookFeed(ep.feed_url)) nextChapter();

  // ---------- follow this video's channel (YouTube) ----------
  // An outline while not followed, filled once followed; a small "Following" bubble shows for a
  // moment. Followed channels appear in the Library under YouTube.
  const followBtn = $("#follow");
  let followPopTimer = 0;
  if (followBtn) {
    const channelName = channelOf(ep);
    let following = false;
    const paintFollow = () => {
      followBtn.classList.toggle("on", following);
      followBtn.setAttribute("aria-pressed", String(following));
      followBtn.querySelector(".mark").textContent = following ? "✓" : "+";
      followBtn.querySelector(".label").textContent = following ? "Following" : "Follow";
      followBtn.title = following ? `You follow ${channelName}. Press to stop following.` : `Follow ${channelName}: it appears in Content under YouTube`;
    };
    paintFollow();
    isFollowing(ep).then((yes) => {
      if (disposed) return;
      following = yes;
      paintFollow();
      if (yes) noteWatched(ep).catch(() => {}); // watching it moves the channel to the front of the bar
    }).catch(() => {});
    followBtn.onclick = async () => {
      following = !following;
      paintFollow();
      const pop = $("#follow-pop");
      clearTimeout(followPopTimer);
      pop.hidden = true;
      if (following) {
        buzz("success");
        void pop.offsetWidth; // so the little animation starts again on a second press
        pop.hidden = false;
        followPopTimer = setTimeout(() => { pop.hidden = true; }, 1300);
      }
      try {
        await followChannel(ep, following);
      } catch (e) {
        following = !following;
        pop.hidden = true;
        if (!disposed) paintFollow();
        toast(e.message, { error: true });
      }
    };
  }

  // ---------- YouTube: say which captions these are, and whether the video can be heard in the language ----------
  if (yt) showCaptionNote();
  function showCaptionNote() {
    const note = $("#yt-note");
    const studyName = langInfo(study).name;
    const lines = [];
    let temp = ""; // a note shown for a few seconds only (the dubbed soundtrack: the owner wanted it temporary)
    let retry = false;
    if (lang !== study) {
      // YouTube had none in the language being learned and wouldn't hand over its translation.
      lines.push(`No ${studyName} captions for this video, so these are its ${langInfo(lang).name} ones. YouTube's ${studyName} translation is shown in the video.`);
      retry = !ownCaptionsOnly(state.status && state.status.settings); // (a DLI student in the web app, prototype yt_key_or_extension: YouTube isn't asked)
    } else if (captionKind(ep) === "auto") {
      lines.push("YouTube's automatic captions: they can have mistakes.");
    } else if (captionKind(ep) === "translated") {
      lines.push("Translated by YouTube: it may not match what is said.");
    } else if (captionKind(ep) === "gemini") {
      lines.push("Captions written by Gemini: they can have mistakes.");
    }
    const paint = () => {
      note.innerHTML = lines.map(() => "<p></p>").join("") + (temp ? `<p class="yt-note-temp"></p>` : "");
      note.querySelectorAll("p").forEach((el, i) => { el.textContent = i < lines.length ? lines[i] : temp; });
      if (retry) {
        const again = h(`<button type="button" class="link">Try again</button>`);
        again.onclick = () => tryCaptionsAgain(again);
        note.querySelector("p").append(" ", again);
      }
      note.hidden = !lines.length && !temp;
      if (bubble) fitBubble(); // the phone's popup hangs just below this
    };
    paint();
    // A dubbed version in the language being learned (YouTube's "multi-language audio"). Tamkeen
    // can't choose it from outside YouTube's player, so the way to it is shown: in a box (components/dubtip.js;
    // the owner, 2026-11-20), or, once "Don't show this again" was ticked, a short note under the video.
    dubbedTrack(ep).then((track) => {
      if (!track || disposed) return;
      if (!dubTipOff()) {
        showDubTip({ after: $("#yt-note"), language: studyName, translated: captionKind(ep) === "translated", onClose: () => { if (!disposed) fitBubble(); } });
        fitBubble(); // (the band under the video is taller while it is open)
        return;
      }
      temp = `This video can be heard in ${studyName} too: choose it under ⚙ → Audio track in the video.`;
      paint();
      // Shown for 12 seconds, fading out over the last one (media.css .yt-note-temp), then gone.
      setTimeout(() => { if (disposed) return; temp = ""; paint(); }, 12000);
    }).catch(() => {});
  }
  /** Ask YouTube again for captions in the language being learned (its translation may come now). */
  async function tryCaptionsAgain(btn) {
    btn.disabled = true;
    try {
      const v = await readVideo(youTubeId(ep.audio_url) || ep.guid);
      if (v.language !== study) {
        toast(`YouTube still won't give Tamkeen ${langInfo(study).name} captions for this video.`);
        btn.disabled = false;
        return;
      }
      await saveVideo(v);
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    } catch (e) {
      toast(e.message, { error: true });
      if (!disposed) btn.disabled = false;
    }
  }

  // ---------- Netflix: what its player says (nfmedia.js hands on each answer) ----------
  // On the stage, under the video window: what is happening while there is no picture (opening,
  // a sign-in needed, Netflix's own error). Under the captions: which subtitles and soundtrack.
  let nfMsg = "";
  let nfNote = "";
  let nfMoving = false;
  let nfLast = null;   // Netflix's last answer (its soundtracks and subtitles, for the menus)
  let nfPicked = null; // {lang, at}: subtitles just chosen in the Subtitles menu, until their words arrive
  let nfRedrawn = false;
  function netflixState(s) {
    if (disposed || !s) return;
    nfLast = s;
    let text = "";
    let action = "";
    if (s.gone) { text = "Netflix's player closed."; action = "again"; }
    else if (s.page === "login") { text = "Sign in to Netflix first: open Netflix, sign in there, then press Try again."; action = "signin"; }
    else if (s.page === "profiles") { text = "Netflix asks who's watching: choose your profile in the Netflix window, then press Try again."; action = "signin"; }
    else if (s.error) { text = s.error; action = "again"; }
    else if (s.loading || !s.video) text = "Opening Netflix…";
    const key = `${text}|${action}`;
    if (key !== nfMsg) {
      nfMsg = key;
      const frame = $("#nf-frame");
      frame.innerHTML = `<p class="nf-msg"></p>`;
      frame.firstChild.textContent = text;
      if (text && !action) frame.prepend(h(`<span class="spinner nf-spin" aria-hidden="true"></span>`)); // (opening: it is on its way)
      if (action === "signin") {
        const open = h(`<button type="button">${icon("film", 16)} Open Netflix</button>`);
        open.onclick = () => openNetflix().catch((e) => toast(e.message, { error: true }));
        frame.append(open);
      }
      if (action) {
        const again = h(`<button type="button" class="primary">Try again</button>`);
        again.onclick = () => audio.reload();
        frame.append(again);
      }
    }
    // The Audio and Subtitles menus open once Netflix has listed its soundtracks and subtitles.
    $("#nf-audio").disabled = !trackMenu(s, "audio", study).length;
    $("#nf-subs").disabled = !trackMenu(s, "text", study).length;
    // The subtitles showing in Netflix's player. Turned off: so are the captions under the video.
    // Chosen by hand: their words are shown whatever their language (nfHandPicked).
    const showing = selectedSubtitles(s);
    const off = !!(showing && showing.off);
    if (s.manual && s.manual.text && showing && !showing.off && showing.lang) nfHandPicked.set(ep.guid, showing.lang);
    else if (s.manual && !s.manual.text) nfHandPicked.delete(ep.guid);
    // While there are no words yet, what is happening to the subtitles is said where the words will
    // be (the transcript panel); once there are, any note goes under the captions, as for YouTube.
    const said = subtitleNote(s, { words: n, lang: study });
    const picking = nfPicked && Date.now() - nfPicked.at < 20000 && !off
      ? t("Getting Netflix's {0} subtitles…", languageName(nfPicked.lang)) : "";
    const offLine = off ? t("Subtitles are off.") : "";
    const lines = [said.sound, n ? picking || offLine || said.subs : ""].filter(Boolean);
    const sig = `${lines.join("\n")}|${said.subs}|${picking}|${offLine}`;
    if (sig !== nfNote) {
      nfNote = sig;
      const note = $("#yt-note");
      note.innerHTML = lines.map(() => "<p></p>").join("");
      note.querySelectorAll("p").forEach((el, i) => { el.textContent = lines[i]; });
      note.hidden = !lines.length;
      $("#captions").hidden = off;
      const wait = tr.querySelector(".nf-wait");
      if (wait) wait.textContent = picking || offLine || said.subs || nfWaiting;
      if (bubble) fitBubble();
    }
    // The words kept were hidden for being in another language and are now the subtitles chosen by
    // hand (or the other way round): the page is drawn afresh, the video carrying on.
    if (hideKept() !== keptHidden && !nfMoving && !nfRedrawn) {
      nfRedrawn = true;
      audio.keepShowing = true;
      window.dispatchEvent(new HashChangeEvent("hashchange"));
      return;
    }
    // Netflix went on to another title: the series' episode it chose (this one was opened by the
    // series' own number, so it never got subtitles), or the next episode at the end of one.
    if (s.id && /^\d+$/.test(s.id) && s.id !== ep.guid && !nfMoving) followNetflix(s);
  }
  async function followNetflix(s) {
    const pending = !n;
    const episode = !!(ep.description || (s.info && s.info.episode > 0));
    if (!pending && !episode) { audio.pause(); return; } // a film moving on to something else: stay with this one
    nfMoving = true;
    const info = s.info && (s.info.title || s.info.show) ? s.info : { title: ep.title, show: ep.description || "", image: ep.image || "" };
    try {
      const next = await addNetflix(s.id, info, pending ? ep.guid : null);
      if (disposed) return;
      audio.keepShowing = true; // the same video carries on: only the page around it changes
      location.replace(`#/episode/${next.id}`);
    } catch (e) {
      nfMoving = false;
      toast(e.message, { error: true });
    }
  }
  // ---------- Netflix: the Audio and Subtitles menus ----------
  // Netflix's own controls are hidden while a title plays, so its soundtracks and subtitles are chosen
  // here (Netflix may have Arabic subtitles in MSA and in a dialect, say). A choice is Netflix's own,
  // kept for the rest of the title (netflix-player.js never switches it back). Tamkeen's transcript,
  // captions and look-ups follow the subtitles showing: Netflix fetches their file, which becomes the
  // title's words (app/netflix.py), and the page is drawn afresh with them.
  if (nf) {
    const blank = icon("check", 14).replace("<svg ", '<svg style="visibility:hidden" ');
    const openTracks = (kind, btn) => {
      const items = trackMenu(nfLast, kind, study);
      if (!items.length) return;
      const r = btn.getBoundingClientRect();
      showMenu(r.left, r.bottom + 4, "", items.map((x) => ({
        label: x.name,
        icon: x.on ? icon("check", 14) : blank,
        run: () => {
          if (x.on) return;
          if (kind === "text") nfPicked = x.off ? null : { lang: x.lang, at: Date.now() };
          audio.chooseTrack(kind, x.id);
        },
      })));
      // Netflix's names for its tracks are its own: never translated ("Off" is Tamkeen's).
      document.querySelectorAll("#ctxmenu button").forEach((b, i) => {
        if (items[i] && !items[i].off) { b.setAttribute("translate", "no"); b.dir = "auto"; }
      });
    };
    $("#nf-audio").onclick = (e) => openTracks("audio", e.currentTarget);
    $("#nf-subs").onclick = (e) => openTracks("text", e.currentTarget);
  }

  // Its subtitles arrived (app/netflix.py): the page is drawn afresh with them, the video carrying on.
  const offNetflix = nf ? on("netflix", (e) => {
    if (disposed || !e || e.kind !== "subtitles" || e.episode !== id) return;
    audio.keepShowing = true;
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  }) : null;

  // ---------- clips: play one word or one sentence, then pause ----------
  // (or keep playing from there, if that is what the switch in the word popup says)
  function playClip(start, end, { always = false } = {}) {
    const from = Math.max(0, start - (always ? 0.08 : 0.04));
    if (!always && !pauseAfterWord()) {
      clipEnd = null;
      clearTimeout(clipTimer);
      audio.currentTime = from;
      if (audio.paused) play();
      kick();
      return;
    }
    clipEnd = end + (always ? 0.15 : 0.03);  // just past the word: more would start highlighting the next one
    audio.currentTime = from;
    if (audio.paused) play();
    kick();
    // Backup stop in case animation frames are throttled.
    clearTimeout(clipTimer);
    const ms = ((clipEnd - from) / (audio.playbackRate || 1)) * 1000 + 250;
    clipTimer = setTimeout(() => {
      if (clipEnd !== null && audio.currentTime >= clipEnd - 0.2) { clipEnd = null; audio.pause(); }
    }, ms);
  }

  /** Play words i..j. Where only whole lines are timed, the line they are in is played instead. */
  function playWords(i, j = i) {
    // A word's own times are often tight: room either side, and as long as it takes to say (wordclip.js).
    if (!lineTimed) { playClip(...wordClip({ starts, ends, texts, i, j, lang })); return; }
    let a = i;
    let b = j;
    while (a > 0 && segOf[a - 1] === segOf[i]) a--;
    while (b < n - 1 && segOf[b + 1] === segOf[j]) b++;
    playClip(starts[a], ends[b]);
  }

  // ---------- loop ----------
  function setLoop(first, last) {
    clearLoop();
    loop = { start: starts[first], end: ends[last] + 0.15, first, last };
    for (let i = first; i <= last; i++) wordEls[i].classList.add("loop");
    $("#loop-chip").hidden = false;
    seekTo(loop.start);
  }
  function clearLoop() {
    if (loop) for (let i = loop.first; i <= loop.last; i++) wordEls[i].classList.remove("loop");
    loop = null;
    $("#loop-chip").hidden = true;
  }
  $("#loop-off").onclick = clearLoop;

  // ---------- click a word to look it up (never when selecting text) ----------
  // Dragging across words (mouse), or holding a word and sliding the finger on (touch), looks the
  // words up together (components/phrasepick.js); holding a word and lifting marks it known (or new
  // again) without the popup; holding on for a second opens its menu.
  let down = null;
  tr.addEventListener("pointerdown", (e) => {
    if (e.button === 0) down = { x: e.clientX, y: e.clientY };
  });
  const trPicker = phrasePicker(tr, {
    blockOf: (k) => segOf[k],
    elOf: (k) => wordEls[k] || null,
    onPick: (i, j) => defineAt(i, j),
    onScroll: userScrolled, // (a drag that reached the edge scrolled the words: they stop following the sound)
    onHold: (i, x, y, el) => { if (!seen.toggleKnown(i)) openMenu(x, y, el); },
    onMenu: (i, x, y, el) => openMenu(x, y, el),
  });

  tr.addEventListener("click", (e) => {
    const wEl = e.target.closest(".w");
    if (!wEl || e.detail > 1) return; // ignore the clicks of a double/triple-click (word/line select)
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed && sel.toString().trim()) return; // user is selecting text
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return; // drag
    if (e.shiftKey || e.altKey || e.metaKey || e.ctrlKey) return;
    defineAt(Number(wEl.dataset.i));
  });

  tr.addEventListener("contextmenu", (e) => {
    const wEl = e.target.closest(".w");
    const sel = window.getSelection();
    const hasSel = sel && !sel.isCollapsed && tr.contains(sel.anchorNode);
    if (!wEl && !hasSel) return; // let the default menu appear on empty space
    e.preventDefault();
    openMenu(e.clientX, e.clientY, wEl);
  });

  // ---------- context menu ----------
  function wordIndexAt(node, offset, atEnd) {
    let el = node.nodeType === Node.TEXT_NODE ? node.parentElement : node;
    const wEl = el && el.closest && el.closest(".w");
    if (wEl) return Number(wEl.dataset.i);
    // Boundary between elements: look at neighbouring child nodes.
    let child = node.nodeType === Node.ELEMENT_NODE ? node.childNodes[atEnd ? offset - 1 : offset] : node;
    while (child) {
      const cand = child.nodeType === Node.ELEMENT_NODE
        ? (child.classList.contains("w") ? child : (atEnd ? [...child.querySelectorAll(".w")].pop() : child.querySelector(".w")))
        : null;
      if (cand) return Number(cand.dataset.i);
      child = atEnd ? child.previousSibling : child.nextSibling;
    }
    return -1;
  }

  function selectionWords() {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
    const range = sel.getRangeAt(0);
    if (!tr.contains(range.commonAncestorContainer)) return null;
    let i = wordIndexAt(range.startContainer, range.startOffset, false);
    let j = wordIndexAt(range.endContainer, range.endOffset, true);
    // A range that starts at the very end of a word's text doesn't really include it.
    if (i >= 0 && range.startContainer.nodeType === Node.TEXT_NODE &&
        range.startOffset >= range.startContainer.length && i < n - 1) i++;
    if (j >= 0 && range.endContainer.nodeType === Node.TEXT_NODE && range.endOffset === 0 && j > 0) j--;
    if (i < 0 || j < 0) return null;
    if (j < i) [i, j] = [j, i];
    const text = sel.toString().replace(/\s+/g, " ").trim();
    return text ? { i, j, text } : null;
  }

  // Words saved while this screen is open. Saving shows no message of its own: the popup's Save
  // button and this menu's Save entry change to "Saved" instead.
  const savedHere = new Set();
  const savedKey = (i, j) => `${i}-${j}`;

  function openMenu(x, y, wEl) {
    let target = selectionWords();
    if (!target && wEl) {
      const i = Number(wEl.dataset.i);
      target = { i, j: i, text: texts[i] };
    }
    if (!target) return;
    const { i, j } = target;
    const clean = target.text.replace(EDGE_PUNCT, "") || target.text;
    const [si, sj] = heardSentence(i, j);
    const sentence = sentenceText(si, sj);
    showMenu(x, y, clean, [
      {
        label: savedHere.has(savedKey(i, j)) ? "✓ Saved to vocab" : "★ Save to vocab",
        run: async () => {
          if (savedHere.has(savedKey(i, j))) return;
          try {
            const row = await api("/vocab", {
              method: "POST",
              body: { text: clean, sentence, episode_id: id, start: starts[i], end: ends[j],
                      sent_start: starts[si], sent_end: ends[sj] },
            });
            if (voiceless) voiceNewCard(row, ep.audio_type);  // its voice, now (Settings → Card voices)
            savedHere.add(savedKey(i, j));
            reward({ type: "save" }, wordEls[i]);
            seen.markSeen(i, j);
          } catch (e) { toast(e.message, { error: true }); }
        },
      },
      { label: "📖 Define", run: () => defineAt(i, j) },
      ...seen.menuItems(i, j),
      { label: "⧉ Copy", run: () => copyText(target.text) },
      { label: "▶ Play from here", run: () => seekTo(starts[i]) },
      { label: "⟲ Loop this sentence", run: () => setLoop(si, sj) },
    ]);
  }

  // ---------- definition bubble ----------
  let bubbleTarget = null; // {i, j, si, sj, text}
  let bubbleInPanel = true; // the popup's word was tapped in the transcript panel (not the captions)

  function sentenceText(a, b) { return joinWords(texts.slice(a, b + 1), lang); }
  // The whole sentence a word was heard in, across the transcript's lines (wordlookup.js spokenSentence): what a
  // lookup is asked about and what a saved card keeps, not only the line on screen.
  const punctuated = isPunctuated(texts);
  const heardSentence = (a, b = a) => spokenSentence(texts, segOf, a, b, { starts, ends, punctuated });

  function contextFor(i, j) {
    const [si, sj] = heardSentence(i, j);
    const prev = si > 0 ? heardSentence(si - 1) : null;
    const next = sj < n - 1 ? heardSentence(sj + 1) : null;
    const word = phraseText(texts, i, j, lang);
    return {
      si, sj, word,
      ctx: {
        word,
        lang,
        marked: markWord(texts.slice(si, sj + 1), i - si, j - si, lang),
        before: prev ? sentenceText(prev[0], prev[1]) : "",
        after: next ? sentenceText(next[0], next[1]) : "",
        podcast: ep.feed_title,
        episode: ep.title,
        phrase: isPhrase(i, j), // several words looked up together
      },
    };
  }

  // The popup may not cover YouTube's player, so there it lives in the transcript panel, or
  // under the captions when a caption word was tapped (see defineAt).
  // Quick or detailed lookup: the switch sits with the play controls (podcasts, videos, YouTube).
  $("#speed").after(lookupToggle());
  // (No "Tap words" switch here: the owner, 2026-11-27, "that little click subtitles button does not need to exist on
  // the players". A transcript and the captions are always tappable; the switch stays on books, webpages and My files.)
  // Arabic: the vowels themselves once the computer has made them (vowels.js). Showing them is Settings' switch: the
  // player's own button was taken out (the owner, 2026-11-18: "remove it").
  const redrawVowels = () => {
    shown = displayWords(texts, vowels, (i) => segOf[i]);
    paintWords(wordEls, shown);
    if (capStart >= 0) paintWords(capEls, shown, capStart);
  };
  const stopVowels = watchVowels(id, (v) => { vowels = v; redrawVowels(); });
  // Misheard words, put right in the transcript when a lookup finds them (fixword.js). Only where
  // the words on screen are the stored ones (not Japanese or Chinese, regrouped for display).
  const fixer = wordFixer({
    episodeId: id, texts, editable: W === data.words, contextFor,
    redraw: (first, last) => {
      for (let k = first; k <= last; k++) {
        wordEls[k].textContent = texts[k];
        const c = capWord(k);
        if (c) c.textContent = texts[k];
      }
      if (seen.analyze) seen.analyze(); // the changed words may be new to the learner, or not
    },
  });
  const bubbleHome = vid && !embed ? $("#stage") : $(".transcript-wrap"); // (where the popup goes back to)
  bubble = createWordBubble(bubbleHome, {
    voiceless,
    fetch: (ctx, refresh, opts) => getDefinition(ctx, refresh, opts),
    onCorrect: async (def) => {
      const t = bubbleTarget;
      const done = await fixer.apply(t, def);
      if (done && t === bubbleTarget) t.text = done.word;
      return done;
    },
    onUndoCorrect: async (fx) => {
      const t = bubbleTarget;
      const back = await fixer.undo(t, fx.from);
      if (t === bubbleTarget) t.text = back.word;
      return back;
    },
    onPlayWord: () => bubbleTarget && playWords(bubbleTarget.i, bubbleTarget.j),
    onPlaySentence: () => bubbleTarget && playClip(starts[bubbleTarget.si], ends[bubbleTarget.sj]),
    onPlayFrom: () => bubbleTarget && seekTo(starts[bubbleTarget.i]),
    // The switch was flipped: act on it straight away, as a pause / play button would.
    onPauseMode: (pause) => {
      clipEnd = null;
      clearTimeout(clipTimer);
      if (pause && !audio.paused) audio.pause();
      else if (!pause && audio.paused) play();
    },
    onSettings: () => (location.hash = "#/settings?s=words"),
    onSave: async (def) => {
      const t = bubbleTarget;
      try {
        const row = await api("/vocab", {
          method: "POST",
          body: { ...vocabFromDefinition(def, t.text, lang), sentence: sentenceText(t.si, t.sj),
                  episode_id: id, start: starts[t.i], end: ends[t.j], sent_start: starts[t.si], sent_end: ends[t.sj] },
        });
        if (voiceless) voiceNewCard(row, ep.audio_type);  // its voice, now (Settings → Card voices)
        savedHere.add(savedKey(t.i, t.j));
        reward({ type: "save" }, wordEls[t.i]);
        seen.markSeen(t.i, t.j);
      } catch (e) {
        toast(e.message, { error: true });
        throw e;
      }
    },
  });

  /** Look up words i..j. `where`: {host, docked} to show the popup somewhere else (Type what you hear's panel). */
  function defineAt(i, j = i, anchor = null, where = null) {
    const c = contextFor(i, j);
    bubbleTarget = { i, j, si: c.si, sj: c.sj, text: c.word };
    buzz("tick");
    playWords(i, j);
    // The popup belongs to the transcript the word was tapped in: the captions under the video
    // or the transcript panel beside it.
    // (Shown inside another app's narrow panel, /embed, there is no transcript panel: always docked.)
    const phone = window.matchMedia("(max-width: 640px)").matches && !document.documentElement.classList.contains("embed");
    bubbleInPanel = !(anchor && capEl && capEl.contains(anchor));
    const opts = { saved: savedHere.has(savedKey(i, j)) };
    if (where) {
      Object.assign(opts, where);
    } else if (embed && !bubbleInPanel && !phone) {
      // Tapped in the captions: the popup joins the black bar right under them (it may not cover
      // YouTube's or Netflix's player, so the video gets shorter while it is open). The panel stays as it is.
      Object.assign(opts, { host: $(".yt-col"), docked: true });
    } else if (embed) {
      // Beside the word in the transcript panel (a phone shows the popup as a sheet at the
      // bottom instead, so the panel can stay as it is).
      anchor = wordEls[i];
      opts.host = $(".transcript-wrap");
      follow = true;
      $("#back").hidden = true;
      ensureVisible(wordEls[i]);
    }
    if (!opts.host) opts.host = bubbleHome;
    bubble.show(anchor || wordEls[i], c.ctx, opts);
    fitBubble();
    requestAnimationFrame(() => requestAnimationFrame(fitBubble)); // again once it has taken its place
    reward({ type: "word", key: `${lang}:${c.word.toLowerCase()}` }, anchor || wordEls[i]);
    seen.markSeen(i, j); // looked up: this word, in all its forms, is no longer new
  }

  // ---------- video: captions, transcript panel, full screen ----------
  const playerEl = view.querySelector(".player");
  // Caption words dragged across (or held and slid across) are looked up together; one held and let go
  // is marked known (or new again); held on for a second, its menu opens.
  const capPicker = vid ? phrasePicker(capEl, {
    blockOf: (k) => segOf[k],
    elOf: (k) => capWord(k) || null,
    onPick: (i, j, el) => defineAt(i, j, el),
    onHold: (i, x, y, el) => { if (!seen.toggleKnown(i)) defineAt(i, i, el); },
    onMenu: (i, x, y, el) => openMenu(x, y, el),
    onStart: () => { capHeld = true; },
    onEnd: () => { capHeld = false; },
  }) : null;
  if (vid) {
    capEl.addEventListener("click", (e) => {
      const wEl = e.target.closest(".w");
      if (!wEl) return;
      e.stopPropagation();
      defineAt(Number(wEl.dataset.i), Number(wEl.dataset.i), wEl);
    });
    capEl.addEventListener("contextmenu", (e) => {
      const wEl = e.target.closest(".w");
      if (!wEl) return;
      e.preventDefault();
      openMenu(e.clientX, e.clientY, wEl);
    });
    // Tapping the picture plays/pauses (and closes an open definition). YouTube's and Netflix's
    // players handle their own taps.
    if (!embed) $("#screen").addEventListener("click", (e) => {
      if (e.target.closest(".captions")) return;
      if (bubble.open) { bubble.hide(); return; }
      clipEnd = null;
      audio.paused ? play() : pause();
    });
  }
  /** On a phone the popup is a sheet that stops just above the play controls, so they stay in
   * reach, with its row of buttons resting right on top of them (see media.css). On YouTube it
   * also starts directly under the captions, as part of the same black bar, and never covers
   * them or the video. */
  function fitBubble() {
    if (!window.matchMedia("(max-width: 640px)").matches) return;
    const el = bubble.el;
    const controlsTop = $(".controls").getBoundingClientRect().top;
    el.style.setProperty("--dock-bottom", `${Math.max(0, Math.round(window.innerHeight - controlsTop))}px`);
    if (!embed) return;
    const top = Math.ceil($(".yt-col").getBoundingClientRect().bottom);
    el.style.setProperty("--dock-top", `${top}px`);
    // If something above shifts where "fixed" positions are measured from, correct for it.
    const off = el.hidden || !el.classList.contains("sheet") ? 0 : top - el.getBoundingClientRect().top;
    if (Math.abs(off) > 1) el.style.setProperty("--dock-top", `${top + off}px`);
  }
  function setPanel(open) {
    if (!vid) return;
    if (!open && bubble.open && bubbleInPanel) bubble.hide(); // its word is being folded away
    playerEl.classList.toggle("panel-open", open);
    $("#toggle-panel").classList.toggle("primary", open);
    const handle = $("#panel-handle");
    handle.title = open ? "Hide the transcript (T)" : "Show the transcript (T)";
    handle.setAttribute("aria-label", handle.title);
    handle.setAttribute("aria-expanded", String(open));
    lsSet("videoPanel", open);
    if (open && curIdx >= 0) setTimeout(() => ensureVisible(wordEls[curIdx], true), 300);
    setTimeout(() => { bubble.position(); fitBubble(); }, 300);
  }
  function setCaptions(on) {
    if (!vid) return;
    playerEl.classList.toggle("cc-off", !on);
    $("#toggle-cc").classList.toggle("ghost", !on);
    lsSet("videoCaptions", on);
    fitBubble();
  }
  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else playerEl.requestFullscreen?.().catch((e) => toast(`Full screen isn't available here (${e.message}).`));
  }
  if (vid) {
    setPanel(lsGet("videoPanel", window.innerWidth > 760));
    setCaptions(lsGet("videoCaptions", true));
    $("#toggle-panel").onclick = $("#panel-handle").onclick = () => setPanel(!playerEl.classList.contains("panel-open"));
    $("#toggle-cc").onclick = () => setCaptions(playerEl.classList.contains("cc-off"));
    if (document.fullscreenEnabled) $("#fullscreen").onclick = toggleFullscreen;
    else $("#fullscreen").hidden = true;
  }

  // ---------- "Type what you hear" (dictation: components/dictation.js) ----------
  // The words go away (the transcript, the captions, the popup) and one word, one sentence or a few sentences (the
  // gist) play at a time, from where the learner is; they type it and then see what was really said above what
  // they typed. The video stays. One word at a time only where each word has its own time (not subtitles).
  let dict = null;
  let unArrow = () => {}; // the 5-second buttons as they were, once typing ends
  let dictSentences = null;
  let dictWords = null;
  const dictBtn = dictationButton(() => (dict ? dict.close() : openDictation()));
  const dictShown = dictationOn(); // (not released yet: components/dictation.js)
  // In the play bar, beside the speed, as in the reel player (the owner: 2026-11-19 on YouTube, where up in the banner
  // it went unseen; 2026-11-20 in every player, "I also need podcasts to have a transcription feature").
  if (dictShown) $(".btnrow").append(dictBtn);
  dictBtn.disabled = !n;
  function openDictation() {
    if (dict || !n || disposed || !dictShown) return;
    dictSentences = dictSentences || sentencesFromWords({ texts, starts, ends, segOf, lang, lineTimed });
    if (!dictSentences.length) { toast("There are no sentences to type here yet."); return; }
    if (!dictWords) dictWords = lineTimed ? [] : wordUnits({ texts, starts, ends });
    clearLoop();
    bubble.hide();
    if (cursor) cursor.hide();
    let before = speed;
    dict = dictationPanel({
      words: dictWords, sentences: dictSentences, gist: true, lang, from: audio.currentTime || 0,
      play: (u, mode) => (mode === "word"
        ? playClip(...wordClip({ starts, ends, texts, i: u.i, lang }), { always: true })
        : playClip(u.start, u.end, { always: true })),
      stop: () => { clipEnd = null; if (!audio.paused) audio.pause(); },
      slow: (on) => {
        if (on) { before = speed; if (speed > 0.75) setSpeed(0.75); }
        else if (speed !== before) setSpeed(before);
      },
      // What was said, once checked: a tap on one of its words opens the popup, as in the transcript (the owner,
      // 2026-11-20: "those should be one-click with the popup dictionary"), over the panel.
      // Its words are coloured as the transcript's, and a drag across several looks the phrase up (the owner,
      // 2026-12-13): realWords.
      onReal: (realEl, u) => realWords(realEl, u, {
        texts, lang, seen,
        onPick: (i, j, w) => {
          if (getComputedStyle(playerEl).position === "static") playerEl.style.position = "relative"; // (it is placed in it)
          defineAt(i, j, w, { host: playerEl, docked: false });
        },
      }),
      onClose: () => {
        dict = null;
        if (disposed) return;
        bubble.hide();
        playerEl.classList.remove("dictating");
        dictBtn.paint(false);
        unArrow();
        follow = true;
        $("#back").hidden = true;
        capStart = -1;
        showCaption(curIdx);
        if (curIdx >= 0) ensureVisible(wordEls[curIdx], true);
        fitBubble();
      },
    });
    playerEl.classList.add("dictating");
    $(".controls").before(dict.el);
    // The bar's buttons and the head's leave the box focused (the keyboard button puts it away, as before).
    dict.keepTyping([$(".controls"), $(".player-head .row")], { except: [dictBtn] });
    dictBtn.paint(true);
    unArrow = arrowButtons($("#back5"), $("#fwd5")); // (back and forward step by the piece meanwhile)
  }

  tr.addEventListener("scroll", () => bubble.position(), { passive: true });
  const onFullscreen = () => setTimeout(() => bubble.position(), 100);
  document.addEventListener("fullscreenchange", onFullscreen);
  const onResize = () => { bubble.position(); fitBubble(); };
  window.addEventListener("resize", onResize);
  const onOutside = (e) => {
    if (bubble.open && !e.target.closest(".word-bubble") && !e.target.closest(".w") && !e.target.closest("#ctxmenu")
        && !e.target.closest("#screen") && !e.target.closest(".modal-back")) bubble.hide();  // (.modal-back: a box it opened)
  };
  document.addEventListener("pointerdown", onOutside);

  // ---------- header actions ----------
  const safe = ep.title.replace(/[\\/:*?"<>|]+/g, " ").trim().slice(0, 120) || "transcript";
  // (Netflix's subtitles are not saved out of the app: they are the user's own study, inside it.)
  if (!nf) {
    for (const fmt of ["txt", "srt", "vtt"]) {
      $(`#exp-${fmt}`).onclick = () => download(`/api/episodes/${id}/export/${fmt}`, `${safe}.${fmt}`);
    }
  }
  let fontTimer;
  const changeFont = (d) => {
    const s = state.status?.settings || {};
    const size = Math.max(16, Math.min(56, (s.font_size || 26) + d));
    s.font_size = size;
    document.documentElement.style.setProperty("--ar-size", `${size}px`);
    if (curIdx >= 0) ensureVisible(wordEls[curIdx], true);
    clearTimeout(fontTimer);
    fontTimer = setTimeout(() => saveSettings({ font_size: size }), 400);
  };
  $("#font-down").onclick = () => changeFont(-2);
  $("#font-up").onclick = () => changeFont(2);
  // YouTube's slim banner keeps the less-used buttons in a "more" menu on narrow screens.
  if (embed) {
    $("#more").onclick = (e) => {
      const r = e.currentTarget.getBoundingClientRect();
      const press = (sel) => () => $(sel).click();
      showMenu(r.right, r.bottom + 4, "", [
        { label: "A+  Larger text", run: press("#font-up") },
        { label: "A−  Smaller text", run: press("#font-down") },
        ...($("#fullscreen").hidden ? [] : [{ label: "⛶  Full screen", run: press("#fullscreen") }]),
        ...(nf ? [] : [
          { label: "Save transcript as TXT", run: press("#exp-txt") },
          { label: "Save subtitles as SRT", run: press("#exp-srt") },
          { label: "Save subtitles as VTT", run: press("#exp-vtt") },
        ]),
      ]);
    };
  }

  // ---------- keyboard ----------
  const onKey = (e) => {
    if (e.target.closest("input, select, textarea, button") && e.key === " ") return;
    if (e.target.closest("input, textarea, select")) return;
    if (e.key === " " ) { e.preventDefault(); playPressed(); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); stepBack(); }
    else if (e.key === "ArrowRight") { e.preventDefault(); stepFwd(); }
    else if ((e.key === "r" || e.key === "R") && !e.ctrlKey && !e.metaKey) { if (dict) dict.again(); else lineAgain(); }
    else if (dictShown && (e.key === "w" || e.key === "W") && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); dictBtn.click(); } // (not typed into its box)
    else if (e.key === "Escape") { if (bubble.open) bubble.hide(); else clearLoop(); }
    else if (vid && (e.key === "t" || e.key === "T")) setPanel(!playerEl.classList.contains("panel-open"));
    else if (vid && (e.key === "c" || e.key === "C")) setCaptions(playerEl.classList.contains("cc-off"));
    else if (vid && (e.key === "f" || e.key === "F") && document.fullscreenEnabled) toggleFullscreen();
  };
  document.addEventListener("keydown", onKey);

  // ---------- game controller (gamepad.js; what each button does is in Settings → Controller) ----------
  const lineAt = (t) => { let k = 0; while (k + 1 < lineStarts.length && lineStarts[k + 1] <= t + 0.05) k++; return k; };
  const wordNow = () => (curIdx >= 0 ? curIdx : n ? Math.max(0, activeWordIndex(starts, ends, audio.currentTime + 0.01, 1e9)) : -1);
  const setSpeed = (s) => { const sel = $("#speed"); sel.value = String(s); sel.dispatchEvent(new Event("change")); };
  let normalSpeed = speed < 1 ? 1 : speed;
  // The transcript is on screen (a video's panel can be folded away, leaving only the captions).
  const trShown = () => {
    const r = tr.getBoundingClientRect();
    return r.width > 40 && r.height > 40 && r.right > 0 && r.left < innerWidth && getComputedStyle(tr).visibility !== "hidden";
  };
  // The highlight moves through the words: in the transcript, and in the captions under a video.
  cursor = wordCursor({
    count: () => n,
    elsOf: (i) => (trShown() ? [wordEls[i], capWord(i)] : [capWord(i), wordEls[i]]),
    startAt: wordNow,
    blockOf: (i) => segOf[i],
    onPick: (i, j) => defineAt(i, j, trShown() ? null : capWord(i)),
    onMove: () => {
      follow = false;  // the transcript stays with the highlight, not the word being said
      $("#back").hidden = false;
      showCaption(cursor.at);
    },
    onHide: () => {
      follow = true;
      $("#back").hidden = true;
      if (curIdx >= 0) ensureVisible(wordEls[curIdx], true);
      showCaption(curIdx);
    },
    reveal: (el) => { if (tr.contains(el)) ensureVisible(el); },
  });
  const moveCursor = (dir) => () => cursor.move(dir, actionHeld("lookUp"));
  // Menu: the highlighted word's own menu (the one a right-click or a long press opens), or the word being said's.
  const padWord = () => {
    const i = cursor.on ? cursor.at : wordNow();
    return i >= 0 ? (trShown() ? wordEls[i] : capWord(i) || wordEls[i]) : null;
  };
  const padH = {
    // View: the player's options, the ones without a button of their own on the controller
    options: () => padMenu([
      { label: "Slow down (on / off)", run: () => padH.slower() },
      { label: "Loop this line (on / off)", run: () => padH.loopLine() },
      vid ? { label: "Captions on the video (on / off)", run: () => padH.captions() } : null,
      vid ? { label: "Transcript panel (open / close)", run: () => padH.transcript() } : null,
      n && dictShown ? { label: "Type what you hear (on / off)", run: () => dictBtn.click() } : null,
      { label: "Larger text", run: () => $("#font-up").click() },
      { label: "Smaller text", run: () => $("#font-down").click() },
      vid && document.fullscreenEnabled ? { label: "Full screen", run: () => toggleFullscreen() } : null,
    ]),
    wordMenu: {
      can: () => !!padWord(),
      run: () => { const el = padWord(); const r = el.getBoundingClientRect(); openMenu(r.left, r.bottom + 4, el); focusMenu(); },
    },
    lookUp: () => {
      if (cursor.on) { cursor.pick(); return; }
      const i = wordNow();  // no highlight out: the word being said
      if (i >= 0) defineAt(i, i, trShown() ? null : capWord(i));
    },
    wordLeft: moveCursor("left"),
    wordRight: moveCursor("right"),
    lineUp: moveCursor("up"),
    lineDown: moveCursor("down"),
    // The word popup's ← / →: the word before or after, looked up straight away.
    popupStep: (dir) => {
      const t = bubbleTarget || { i: wordNow(), j: wordNow() };
      if (t.i < 0) return;
      bubble.hide();
      if (cursor.stepOut(t.i, t.j, dir)) cursor.pick();
    },
    playPause: () => $("#play").click(),
    // (the controller's LT / RT stay 5 seconds, as Settings → Controller says: LB / RB step by line)
    back5: () => (dict ? dict.back() : seekTo(audio.currentTime - 5, false)),
    fwd5: () => (dict ? dict.next() : seekTo(audio.currentTime + 5, false)),
    prevLine: () => { if (lineStarts.length) seekTo(lineStarts[Math.max(0, lineAt(audio.currentTime) - 1)], false); },
    nextLine: () => { const k = lineAt(audio.currentTime) + 1; if (k < lineStarts.length) seekTo(lineStarts[k], false); },
    replayLine: () => { if (dict) dict.again(); else if (lineStarts.length) seekTo(lineStarts[lineAt(audio.currentTime)], true); },
    loopLine: () => {
      if (loop) { clearLoop(); return; }
      const i = cursor.on ? cursor.at : wordNow();  // the highlighted word's line, else the one being said
      if (i < 0) return;
      let a = i;
      let b = i;
      while (a > 0 && segOf[a - 1] === segOf[i]) a--;
      while (b < n - 1 && segOf[b + 1] === segOf[i]) b++;
      setLoop(a, b);
    },
    slower: () => {
      if (speed < 1) setSpeed(normalSpeed);
      else { normalSpeed = speed; setSpeed(0.75); }
      toast(speed < 1 ? t("Slowed down to {0}×", speed) : t("Back to {0}× speed", speed));
    },
    saveWord: () => { const b = bubble && bubble.open && bubble.el.querySelector('[data-act="save"]:not([disabled])'); if (b) b.click(); },
    ...(vid ? {
      captions: () => setCaptions(playerEl.classList.contains("cc-off")),
      transcript: () => setPanel(!playerEl.classList.contains("panel-open")),
    } : {}),
    back: () => {
      if (bubble && bubble.open) { bubble.hide(); return true; }
      if (dict) { dict.close(); return true; }
      if (loop) { clearLoop(); return true; }
      if (cursor.hide()) return true;  // the highlight put away: the words follow the sound again
      return false;
    },
  };
  const offPad = controllerArea("video", padH);

  // ---------- media keys ----------
  if ("mediaSession" in navigator && !embed) {
    try {
      navigator.mediaSession.metadata = new MediaMetadata({ title: ep.title, artist: ep.feed_title,
        artwork: img ? [{ src: img }] : [] });
      navigator.mediaSession.setActionHandler("play", () => (dict && dict.pressGo() ? undefined : play())); // (typing: the check mark's way)
      navigator.mediaSession.setActionHandler("pause", pause);
      navigator.mediaSession.setActionHandler("seekbackward", stepBack);
      navigator.mediaSession.setActionHandler("seekforward", stepFwd);
    } catch { /* unsupported */ }
  }

  // Jumped here from search: flash the matching word.
  if (query.get("t") !== null && n) {
    const idx = Math.max(0, activeWordIndex(starts, ends, startAt + 0.01, 1e9));
    requestAnimationFrame(() => {
      ensureVisible(wordEls[idx], true);
      wordEls[idx].classList.add("flash");
      setTimeout(() => wordEls[idx].classList.remove("flash"), 2500);
    });
  }

  // Minutes actually played count toward today's goal, except a YouTube video's: YouTube's rules don't allow
  // rewarding watching, so its time earns nothing (rules.UNPAID_TIME). Words looked up or saved still pay.
  // (Typing what was heard is listening too: the minutes count while the panel is in use.)
  const stopStudy = trackStudy("listen", () => !audio.paused || !!(dict && dict.active()), yt ? "youtube" : null, vid || embed ? "watch" : "listen");
  // (and towards its section's bubble on Content's Home: libraryhome.js watchSection)
  const stopSection = watchSection(sectionOfFeed(ep.feed_url), () => !audio.paused || !!(dict && dict.active()));
  return () => {
    disposed = true;
    stopWait();
    stopCopy();
    if (dict) dict.close();
    stopStudy();
    stopSection();
    stopVowels();
    seen.close();
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    document.removeEventListener("fullscreenchange", onFullscreen);
    clearTimeout(clipTimer);
    bubble.hide();
    window.removeEventListener("resize", onResize);
    document.removeEventListener("pointerdown", onOutside);
    lsSet(posKey, audio.currentTime);
    remember();
    if (offNetflix) offNetflix();
    if (!(nf && audio.keepShowing)) audio.pause(); // (a Netflix title drawn afresh plays on)
    delete window.__apsAudio;
    clearTimeout(followPopTimer);
    if (embed) audio.dispose();
    else {
      audio.removeAttribute("src");
      audio.load();
    }
    cancelAnimationFrame(raf);
    trPicker.destroy();
    if (capPicker) capPicker.destroy();
    document.removeEventListener("keydown", onKey);
    offPad();
    hideMenu();
  };
}
