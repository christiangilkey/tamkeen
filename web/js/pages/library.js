// Library: feeds sidebar, episode list with live status, multi-select transcription.

import { api, esc, h, fmtDate, fmtDuration, on, toast, requestNotifications, uploadVideo, ownFilesBlocked, openYouTube, platform, netflixSupport, openNetflix, state } from "../app.js";
import { sttConfig } from "../stt.js";
import { localLanguage, localTier } from "../localstt.js";
import { settingsHref } from "../fixes.js";
import { icon } from "../icons.js";
import { studyLanguage } from "../languages.js";
import { allProgress, fraction, isUnfinished, leftLabel } from "../progress.js";
import { watchedIds, watchedPill } from "../watched.js";
import { NETFLIX_FEED, extensionLink, isNetflix, unavailableText } from "../netflix.js";
import { pausedServices, soonTag, streamingPaused } from "../streaming.js";
import { isYouTube, loadFollows, unfollowChannel, videoId as youTubeId } from "../youtube.js";
import { feature } from "../prototype.js";
import { ownCaptionsOnly } from "../ytblocked.js";
import { canWriteHere, readyToTranscribe } from "../components/modeloffer.js";
import { clock, scrollPreviews, startAt } from "../ytpreview.js";
import { STATES, addedAt, arrange, changedCount, cleanChoice, stateOf } from "../libsort.js";
import { channelAddress, followedChannels, smallImage } from "../ytfollow.js";
import { WAY_FOR_KIND, openAddSheet } from "../components/addsheet.js";
import { confirmBox, openModal } from "../components/modal.js";
import { t, uiLanguage } from "../i18n.js";
import { mediaFromEpisode, sendButton } from "../components/sendmedia.js";
import { openContentTest, testButton } from "../components/contenttest.js";
import { troubleshootButton } from "../components/troubleshoot.js";
import { firstVisitTour } from "../components/tour.js";
import { courseIndex, coursePanel } from "../components/coursepanel.js";
import { grammarFor, grammarIndex, grammarPanel } from "../components/grammarpanel.js";
import { VARIETY_KEY, basicsId, dliCourseId, varietyChoice } from "../coursedata.js";
import { varietiesShown } from "../wordlistrule.js";
import { dliPanel, dliShown } from "../components/dlipanel.js";
import { deckSource, dliWordsFor } from "../dliwords.js";
import { wordsTip } from "../components/dlitips.js";
import { conversePanel } from "../components/conversepanel.js";
import { importFiles as importLessonFiles, lessonPanel } from "../components/lessonpanel.js";
import { FOLDERS_EVENT, fileDrag, filesHead, moveTo, openMoveSheet, readFolders } from "../components/myfiles.js";
import { countByFolder, folderOf, itemKey, lessonKey, liveFolders, nameOrder, sortOf } from "../filefolders.js";
import { isLessonInput, lessonDocAccept } from "../lessonfiles.js";
import { classroomPanel } from "../components/classroompanel.js";
import { homeMap } from "../components/homemap.js";
import { inProgress } from "../components/continuecard.js";
import { doorOf, doorsFor, isDoorAll } from "../doors.js";
import { doorsPage, mountMore } from "../components/doorspage.js";
import { ENOUGH_TIME, RECENT_DAYS, localDay, primeUse, recentTime, ringOf, sectionLog, sharesOf, usage, watchSection } from "../libraryhome.js";
import { PRIME_NAME } from "../primevideo.js";
import { definerConfig } from "../define-service.js";
import { cleanProgress } from "../grammardata.js";
import { classroomShown } from "../dliclass.js";
import { AUDIBLE_MESSAGE, AUDIO_FILE_ACCEPT, LIBRIVOX, guessBookTitle, inNameOrder, isAudibleFile, isAudioFileName, isAudiobookFeed,
  isLibrivoxFeed, isOwnBookFeed, splitTitle } from "../audiobooks.js";
import { askBookTitle } from "../components/audiobooksheet.js";
import { canRecord, listenAndSave } from "../components/listenbox.js";
import { dropZone } from "../filedrop.js";
import { BOOK_DROP } from "../books.js";
import { EVENT as FAV_EVENT, favouriteIds, setFavourite } from "../favourites.js";
import { sayFavourite } from "../components/favbutton.js";
import { holdMenu, openItemSheet } from "../components/itemmenu.js";
import { LESSONS_FEED, liveLessons } from "../lessons.js";
import { readState as lessonState, removeLesson } from "../lessonstore.js";

/** The phone (or web app) asked to transcribe Bisaya: only the computer can, with its Bisaya model
 *  (no cloud provider knows the language). The episodes are queued for the computer; this says so. */
export function computerOnlyNotice() {
  const box = openModal({ title: "Bisaya is transcribed on your computer" });
  box.body.append(h(`<div class="stack">
    <p>A phone can't write Bisaya transcripts: the online speech services don't know Bisaya, so they fail or write Tagalog.</p>
    <p>Open Tamkeen on your computer and download the <strong>Bisaya</strong> model there (Settings → Listening &amp; transcripts → Transcription model).
      Your computer then transcribes these episodes, and they show up here with their transcripts the next time both sync.</p>
    <p class="small muted">They're waiting in the queue for your computer now.</p>
    <div><button type="button" class="primary">OK</button></div></div>`));
  box.body.querySelector("button").onclick = box.close;
}

/** On the phone or the web app with no cloud transcription set up, episodes asked for wait for the
 * desktop app. Said once (a new user would otherwise see "Queued" forever with no idea why). */
const WAITING_SEEN = "tamkeenWaitingForComputerSeen";
export function waitingForComputerNotice() {
  try { if (localStorage.getItem(WAITING_SEEN)) return false; localStorage.setItem(WAITING_SEEN, "1"); } catch { /* storage off: say it */ }
  const box = openModal({ title: "Waiting for your computer" });
  box.body.append(h(`<div class="stack">
    <p>These episodes are queued for the Tamkeen desktop app. It writes their transcripts the next time it syncs with this
      device (signed in to the same Google account on both).</p>
    <p>No computer? Press <strong>Write it here</strong> next to an episode, and Tamkeen writes it on this device, free.</p>
    <div class="row"><button type="button" class="primary">OK</button></div></div>`));
  box.body.querySelector("button").onclick = box.close;
  return true;
}

const FILTERS = [
  ["", "All"],
  ["new", "Not started"],
  ["queued", "Queued"],
  ["active", "In progress"],
  ["done", "Done"],
  ["failed", "Failed"],
];
// "Not transcribed" (the chips under a tab's heading, and the Filter popup): everything not done yet, whatever stage
// it is at. The library has no such state, so the list leaves it out of its request and keeps what isn't done itself.
const NOT_TRANSCRIBED = "notdone";
/** Whether a tab's things are transcribed here (reels, Netflix, web pages and books come with their words). */
const transcribable = (kind) => !["reels", "netflix", "pages", "books", "read"].includes(kind);
/** Puts the pictures of `before` (shown, now taken out by a redraw) back in place of the same pictures in `after`, so
 *  none is loaded again: a fresh <img> is blank until it loads, and a redraw made the covers flicker. "The same" is
 *  the same markup (address, class, size), so nothing else about the redrawn part changes. */
function keepPictures(before, after) {
  const shown = new Map();
  for (const img of before) {
    if (!img.complete || !img.naturalWidth) continue;
    const key = img.outerHTML;
    if (!shown.has(key)) shown.set(key, []);
    shown.get(key).push(img);
  }
  if (!shown.size) return;
  for (const img of after) {
    const same = shown.get(img.outerHTML);
    if (same && same.length) img.replaceWith(same.shift());
  }
}
const PAGE = 100;
const CARD_PAGE = 60; // cards drawn at a time (Load more draws the next ones)

export const isVideo = (ep) => (ep.audio_type || "").startsWith("video/");
export const isLocalFeed = (url) => (url || "").startsWith("local:");
export const isPage = (ep) => (ep.audio_type || "") === "text/html";
const isReel = (ep) => (ep.audio_type || "") === "video/instagram";
const PAGES_FEED = "local:pages";
const AUDIO_FEED = "local:audio";
const YOUTUBE_FEED = "local:youtube";
const VIDEOS_FEED = "local:videos";
const REELS_FEED = "local:reels";
const BOOKS_FEED = "local:books";

// The library is a list of kinds, always in this order: a strip on the phone, the side list on the
// computer. Choosing "Podcasts" (or "YouTube", or "Audiobooks") opens a second list with the podcasts
// (or channels, or books). An audiobook is a podcast whose address is a LibriVox chapter feed, or a list
// of the learner's own audiobook files (audiobooks.js), so "Podcasts" leaves those out and "Audiobooks" has
// only them.
// "Words" and "Grammar" come first (they were one "Basics" until the owner split them, 2026-11-28: "one for words and
// another for basic grammar"), and the Library opens on Words until another kind is chosen (lastKind): a total beginner's
// first step before native content, never "the app's course" (the owner, 2026-11-27). Words is the language's most common
// words (components/coursepanel.js; key "courses", kept so links and saved choices still work), Grammar short lessons
// (grammarpanel.js). Both share one panel (#lib-courses) and its Dialect picker.
// "Conversation" is next: speaking practice with the learner's AI (components/conversepanel.js). Like
// Words and Grammar it has no episodes: its own panel takes the place of the list.
// `empty`: what a kind with nothing in it says under "Nothing here yet" (emptyState), with an arrow to the
// + button. Words, Grammar and Conversation are never empty.
const KINDS = [
  // Home: everything in the Library at a glance, as a bubble map (prototype "library_home", components/homemap.js). Its
  // own entry, first; the Library still reopens on the kind used last (the owner, 2026-11-27: "Last section used").
  { key: "home", label: "Home", icon: "home", href: "#/library?show=home", when: () => feature("library_home") },
  // Favourites (prototype "favourites", favourites.js; the owner, 2026-11-28: "a separate favorites folder"): everything
  // marked with the heart, of every kind together, the one marked last first, with chips for one kind at a time.
  // Its list is drawn by loadFavourites; it has no feed of its own and nothing to add (the heart marks things).
  { key: "favourites", label: "Favourites", icon: "heart", href: "#/library?show=favourites", when: () => feature("favourites") },
  { key: "courses", label: "Words", icon: "words", href: "#/library?show=courses", when: () => !noBasics() },
  { key: "grammar", label: "Grammar", icon: "grammar", href: "#/library?show=grammar", when: () => !noBasics() },
  { key: "conversation", label: "Conversation", icon: "speak", href: "#/library?show=conversation" },
  { key: "podcasts", label: "Podcasts", icon: "podcast", href: "#/library?show=podcasts",
    empty: "Add podcasts with the + button below." },
  { key: "youtube", label: "YouTube", icon: "video", feed: YOUTUBE_FEED,
    empty: "Add YouTube videos with the + button below." },
  // Movies/TV (the owner, 2026-11-28: "change the Netflix tab to movies/TV"): Netflix and Prime Video, its two services.
  // Its key stays "netflix", so links (#/library?show=netflix) and saved choices still work; ?show=movies does too.
  // Hidden from everyone but prototype mode while it is unfinished (prototype "movies_tv", the owner, 2026-12-16).
  { key: "netflix", label: "Movies/TV", icon: "film", feed: NETFLIX_FEED, when: () => feature("movies_tv"),
    empty: "Add Netflix shows and films with the + button below." },
  { key: "pages", label: "My webpages", icon: "page", feed: PAGES_FEED,
    empty: "Add webpages with the + button below." },
  { key: "books", label: "Books", icon: "book", feed: BOOKS_FEED,
    empty: "Add a book with the + button below, or pick a free classic." },
  { key: "audiobooks", label: "Audiobooks", icon: "audiobook", href: "#/library?show=audiobooks",
    empty: "Add audiobooks with the + button below: free ones from LibriVox, or files of your own." },
  // The reels themselves are listed here like every other kind; getting new ones has a page of
  // its own (pages/reels.js), reached from the + button.
  { key: "reels", label: "Reels", icon: "reel", feed: REELS_FEED,
    empty: "Add reels with the + button below." },
  // (With folders, prototype my_files_folders, both are in My files instead: myFiles() below.)
  // (As doors, prototype content_doors, both show in Watch and Listen as well as in My files: the owner's Main Chat, 2026-12-26.)
  { key: "videos", label: "My videos", icon: "videofile", feed: VIDEOS_FEED, when: () => !myFiles() || doorsOn(),
    empty: "Add videos of your own with the + button below." },
  { key: "audio", label: "My audio", icon: "audio", feed: AUDIO_FEED, when: () => !myFiles() || doorsOn(),
    empty: "Add audio of your own with the + button below." },
  // Lesson bundles: a teacher's PDF or Word file with its audio, as a passage, tracks and questions (components/lessonpanel.js).
  // Called "My files" and last, with My videos and My audio (the owner, 2026-11-17); its key stays "lessons".
  { key: "lessons", label: "My files", icon: "list", href: "#/library?show=lessons" },
  // DLI students' material (their DLI language's chapters and ICPT decks, components/dlipanel.js): its own entry, for
  // those who have it for the language being learned (the owner, 2026-11-27: "Its own DLI entry", out of Basics, beside
  // the Classroom). Asked each time the list is drawn (`when`): the settings it reads may not be there when this loads.
  { key: "dli", label: "DLI", icon: "lock", href: "#/library?show=dli", when: () => dliShown(studyLanguage()) },
  // The Classroom a DLI teacher and their students share (prototype "classroom"): for them only, as the Class tab is.
  // (Decided when the app opens, from what the online service last said: a new teacher or student sees it next time.)
  ...(classroomShown() ? [{ key: "classroom", label: "Classroom", icon: "folder", href: "#/library?show=classroom" }] : []),
  // Everything behind a door together (prototype "content_doors", doors.js): its first chip, "All".
  { key: "watch", label: "All", icon: "video", href: "#/library?show=watch", when: () => doorsOn(), empty: "Add something with the + button below." },
  { key: "listen", label: "All", icon: "podcast", href: "#/library?show=listen", when: () => doorsOn(), empty: "Add something with the + button below." },
  { key: "read", label: "All", icon: "book", href: "#/library?show=read", when: () => doorsOn(), empty: "Add something with the + button below." },
];
/** Content as doors (prototype "content_doors"; the owner, 2026-12-26: "I like the 5 doors idea"): the doors take the
 *  place of the map and of the strip of sections; a section shows under its door's name, with the door's sections as chips. */
const doorsOn = () => feature("content_doors") && feature("library_home");
let toolsFor = ""; // the door whose tools (filter, search by title, choosing several) are open
// The kinds whose things come with no words to read: a transcript is written from the sound. The computer
// does that itself (Whisper); the phones and the web app need a transcription key (or the computer).
const HEARD_KINDS = ["podcasts", "audiobooks", "reels", "videos", "audio"];
/** A small purple note at the top of a tab that needs a key not added yet (the owner, 2026-11-16): what is
 * needed, why, and a button to Settings. Conversation has its own (conversepanel.js); YouTube explains its
 * own key where it is needed (geminicaptions.js), so it has none. */
function keyNote(kind) {
  if (!HEARD_KINDS.includes(kind) || platform === "desktop") return null;
  const cfg = sttConfig((state.status && state.status.settings) || {});
  if (cfg.on || cfg.blocked) return null;  // (a key is there, or this language is only heard on the computer)
  // Tamkeen's own listening model on this device (prototype local_stt): downloaded, nothing is missing; not yet,
  // the note offers it as well as a key.
  const device = feature("local_stt");
  const mode = sttConfig((state.status && state.status.settings) || {}).mode;
  if (device && mode === "device" && localTier() && localLanguage(studyLanguage())) return null;
  if (device) {
    return h(`<aside class="key-note" role="note">
    <span class="kn-ico" aria-hidden="true">${icon("lock", 18)}</span>
    <span class="kn-text"><strong>Tamkeen can write down what is said</strong>
      <span>These come with no words to read. Press Transcribe and Tamkeen writes them on this device, free, after one download. Your computer or an online service can do it instead.</span></span>
    <a class="kn-go" href="${settingsHref("listening", "localstt")}">Set it up</a>
  </aside>`);
  }
  return h(`<aside class="key-note" role="note">
    <span class="kn-ico" aria-hidden="true">${icon("lock", 18)}</span>
    <span class="kn-text"><strong>Transcripts need a transcription key</strong>
      <span>These come with no words to read, so a speech-to-text service writes them down from the sound, with your own key. The Tamkeen app on a computer can write them for free instead.</span></span>
    <a class="kn-go" href="${settingsHref("listening", "sttkey")}">Add a key</a>
  </aside>`);
}

// My files with folders (prototype "my_files_folders"; the owner, 2026-12-03: "I want the my videos and my audio tabs to be
// combined inside the my files tab ... separated by folders within that tab"): My files is then a list like Favourites,
// of the learner's own videos, audio and lessons (loadMyFiles), with folders (components/myfiles.js, filefolders.js). A
// lesson opened from it (?lesson=…) is still shown by lessonPanel. `filesList`: My files drawn as that list (set by render).
const myFiles = () => feature("my_files_folders");
// (with prototype file_pages, photos of pages too: they make a lesson, a page each)
const myFilesAccept = () => `video/*,.mkv,.mp4,.mov,.webm,.m4v,${AUDIO_FILE_ACCEPT},${lessonDocAccept()}`;
let filesList = false;
/** Kinds with a panel of their own instead of a list of episodes. */
const panelKind = (k) => k === "home" || k === "courses" || k === "grammar" || k === "conversation" || (k === "lessons" && !filesList) || k === "classroom" || k === "dli";
/** A DLI student has their DLI course for the language itself, so Basics goes (prototype "dli_basics"), except that a
 *  DLI Arabic student keeps it for the dialects (showCourses: dialectsOnly). */
const dliStudent = () => feature("dli_basics") && dliShown(studyLanguage());
// (prototype "dli_words": Words has the DLI decks first, then the Frequency words, which DLI students keep: the owner,
// 2026-12-01, "I still want DLI students to have access to the frequency words too")
const noBasics = () => dliStudent() && studyLanguage() !== "ar" && !feature("dli_words");
/** Is `key` a kind this learner has (the DLI entry is only for those with DLI material)? */
const isKind = (key) => KINDS.some((x) => x.key === key && (!x.when || x.when()));
/** Where the Library opens with nothing chosen: Basics, or Podcasts for someone without Basics. */
const firstKind = () => (isKind("home") ? "home" : isKind("courses") ? "courses" : "podcasts");
// The kind showing last time, kept on this device, for the Library tab to open on again.
const LAST_KIND_KEY = "libraryKind";
function lastKind() {
  if (doorsOn()) return "home"; // (as doors, Content always opens on its first screen)
  let k = null;
  try { k = localStorage.getItem(LAST_KIND_KEY); } catch { /* storage off */ }
  return isKind(k) ? k : firstKind();
}
// The arrow from an empty kind's message to the + button: one line in the line icons' style, a gentle
// curve that ends going sideways into the button (the button carries it, so it is beside it wherever
// the button sits: media.css .fab-hint).
const FAB_ARROW = `<svg viewBox="0 0 110 96" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
  <path d="M6 6 C 9 50, 44 80, 101 82"/><path d="M88 71 L102 82 L88 93"/></svg>`;
// The handwritten note above the arrow (the owner: "it should say in a handwritten font click here to add
// things"): "Tap" on a touch screen, "Click" with a mouse (media.css .fab-note picks one; both are translated).
const FAB_NOTE = `<span class="fab-note" aria-hidden="true"><span class="fn-tap">Tap here to add things</span><span class="fn-click">Click here to add things</span></span>`;
// Kinds made of several feeds of their own (podcasts, audiobooks) rather than one built-in list.
const manyFeeds = (k) => k === "podcasts" || k === "audiobooks";
// Tapping something in a strip redraws the page; this carries how far down it was scrolled.
let keepScroll = null;
/** The picture for a built-in feed ("My webpages", "My audio", "My videos", "YouTube"). */
const localIcon = (url, size) => icon(url === PAGES_FEED ? "page" : url === BOOKS_FEED ? "book" : url === AUDIO_FEED ? "audio"
  : url === NETFLIX_FEED ? "film" : "video", size);

// What is being done while there is no percentage to show yet (`step` on an episode's news, from
// mobile/src/js/transcribe-service.js on the phones and in the web app, from app/jobs.py on the computer).
const STEPS = {
  audio: "Getting the audio ready…",
  model: "Loading the listening model…",
  starting: "Starting the listening model…", // (all read; being made ready to use)
  scan: "Scanning for speech",
  first: "Transcribing the first part…",
};
const stepWords = (ep) => (ep.step === "model" && ep.step_share >= 1 ? `Loading the listening model… ${ep.step_share}%` : STEPS[ep.step] || "");

/**
 * How an episode's transcribing shows: { cls, label, bar?, busy?, scan?, note? }. `bar` is a percentage that was really
 * measured, 1 to 99; below 1 the label names the step instead, and `busy` asks for a bar that only shows work going
 * on. `note`: the small line below it.
 */
export function statusInfo(ep) {
  const st = statusOf(ep);
  // (carrying on with one half done, the percentage is known while the model is still being loaded: said below it)
  const loading = st.bar && (ep.step === "model" || ep.step === "starting") ? stepWords(ep) : "";
  const note = st.cls === "active" || ep.status === "queued" ? ep.waiting || loading : "";
  return note ? { ...st, note } : st;
}
function statusOf(ep) {
  const p = Math.max(0, Math.min(99, Math.floor(ep.progress || 0)));
  switch (ep.status) {
    case "queued": if (ep.step) return { cls: "active", label: stepWords(ep), busy: true }; // (the computer, loading its model)
      return { cls: "queued", label: ep.for_computer ? "Waiting for your computer" : "Queued" };
    case "downloading": return p ? { cls: "active", label: `Downloading ${p}%`, bar: p } : { cls: "active", label: "Downloading…", busy: true };
    case "transcribing": {
      // The computer's own model scans the recording for speech before it writes (jobs._process sends
      // "scan", 0-100): two bars then, the scan's above the writing's.
      if (typeof ep.scan !== "number") {
        return p ? { cls: "active", label: `Transcribing ${p}%`, bar: p } : { cls: "active", label: stepWords(ep) || "Transcribing", busy: true };
      }
      // (The percentages are on the bars: the label only names the step.)
      const s = Math.floor(ep.scan);
      return { cls: "active", label: s < 100 ? "Scanning for speech" : p ? "Transcribing" : stepWords(ep) || "Transcribing", bar: p, scan: s };
    }
    case "done": return { cls: "done", label: "Done" };
    case "failed": return { cls: "failed", label: "Failed" };
    // Asked for on the phone, for the computer to transcribe when it next syncs.
    default: return ep.transcribe_requested_at ? { cls: "queued", label: "Waiting for your computer" } : { cls: "", label: "Not started" };
  }
}

const BUSY_MS = 2400; // (once across: app.css .progress.busy)
/** The small line under the bar (a wait, or which minutes are being written), or null. A device that transcribes by itself
 * (`waiting` in its news) keeps the line's place while it works, so nothing moves when the line comes. */
export function progressNote(ep, st) {
  if (!st.note && !("waiting" in ep && (ep.status === "downloading" || ep.status === "transcribing"))) return null;
  const note = h(`<div class="waiting"></div>`);
  // (its parts apart, so each is found in the dictionary: "Writing 0:00–2:00 on this device · about 12 min left")
  if (st.note) st.note.split(" · ").forEach((part, i) => {
    if (i) note.append(" · ");
    note.append(Object.assign(document.createElement("span"), { textContent: part }));
  });
  return note;
}

/**
 * The progress bar(s) for a status from statusInfo: one plain bar, or, while the computer's model is at
 * work, the scan for speech (purple) above the writing, each with its percentage. Pointing at them says
 * what they are in a line; tapping or clicking them explains (a phone has no pointing). A bar with nothing
 * measured yet has no number and only shows that work is going on.
 */
export function progressBars(st) {
  // (every bit of news draws the bar afresh: the delay carries its movement on from where it was)
  const busy = `<i style="animation-delay:-${Date.now() % BUSY_MS}ms"></i>`;
  if (st.busy) return h(`<div class="progress busy">${busy}</div>`);
  if (st.bar === undefined) return null;
  if (st.scan === undefined) return h(`<div class="progress"><i style="width:${st.bar}%"></i></div>`);
  const scanning = st.scan < 1, starting = st.scan >= 100 && !st.bar;
  const box = h(`<button type="button" class="steps-bars" title="${esc(t("Scanning finds where people speak; transcribing writes down what they say. Tap to learn more."))}">
      <span class="step-line"><span>Scanning for speech</span><b>${scanning ? "" : `${st.scan}%`}</b></span>
      <span class="progress scan${scanning ? " busy" : ""}">${scanning ? busy : `<i style="width:${st.scan}%"></i>`}</span>
      <span class="step-line"><span>Transcribing</span><b>${st.bar ? `${st.bar}%` : ""}</b></span>
      <span class="progress${starting ? " busy" : ""}">${starting ? busy : `<i style="width:${st.bar}%"></i>`}</span>
    </button>`);
  box.onclick = (e) => { e.stopPropagation(); explainSteps(); };
  return box;
}

function explainSteps() {
  const m = openModal({ title: "What's happening" });
  m.body.append(h(`<div class="steps-explain">
      <p><span class="step-dot scan"></span><strong>Scanning for speech</strong></p>
      <p class="muted">First Tamkeen listens through the whole recording to find where people are talking, and skips the silence and music in between. On a long recording like an audiobook this can take a few minutes.</p>
      <p><span class="step-dot"></span><strong>Transcribing</strong></p>
      <p class="muted">Then it writes down what is said, one part at a time, and this bar moves as each part is written. Long recordings take a while: you can keep using Tamkeen while it works.</p>
      <p class="muted">Why two steps? Skipping the quiet parts makes transcribing faster, and it stops the model from making up words during silence.</p>
    </div>`));
}

export async function render(view, { feedId: routeFeed, query }) {
  let feedId = routeFeed;
  // (Asked here, not when this file loads: the app shell is still starting up at that point.)
  const phone = platform === "android";
  // Which kind is showing: what the address or the feed says (a feed's own address is set in
  // renderStrips). The Library tab itself (plain #/library) opens on the kind chosen last time (the
  // owner: "having it default to courses each time is annoying"), or Courses the first time.
  // (DLI was a tab of Basics until 2026-11-27: its old address, ?show=courses&tab=dli, opens the DLI entry.)
  if (query.get("show") === "courses" && query.get("tab") === "dli" && isKind("dli")) query.set("show", "dli");
  if (query.get("show") === "movies") query.set("show", "netflix"); // (Movies/TV's own address; its key is "netflix")
  if (myFiles() && !doorsOn() && ["videos", "audio"].includes(query.get("show"))) query.set("show", "lessons"); // (My videos, My audio: in My files)
  filesList = myFiles() && !query.get("lesson");
  // A link to one of Basics' old tabs opens its own kind now, even with Home first: #/library?tab=basics Words,
  // ?tab=grammar (also ?show=courses&tab=grammar) Grammar.
  if ((!query.get("show") || query.get("show") === "courses") && query.get("tab") === "grammar" && isKind("grammar")) query.set("show", "grammar");
  if (!query.get("show") && query.get("tab") === "basics" && isKind("courses")) query.set("show", "courses");
  let kind = isKind(query.get("show")) ? query.get("show") : feedId ? "podcasts"
    : [...query.keys()].length ? firstKind() : lastKind();
  const doors = doorsOn();
  const flat = phone || doors; // (no list at the side: on a phone, and as doors)
  const filter = query.get("status") || "";
  // YouTube: the followed channel whose videos are showing ("" = all of them, recently watched first).
  const channel = query.get("channel") || "";
  let follows = [];
  const selected = new Set();
  let offset = 0;
  let feeds = [];

  // The Library shows only what is there. Every way of adding something sits behind the round +
  // button (components/addsheet.js). One header row stays at the top while the list scrolls:
  // the kinds (on the phone; the computer keeps them in its side list), the status pills and the
  // title filter, then ticking several at once.
  view.append(h(`
    <div class="library${phone ? "" : " desk"}${doors ? " as-doors" : ""}">
      ${flat ? "" : `<aside class="sidebar">
        <div class="feed-list" id="feed-list"></div>
        <div class="feed-list sub-list" id="podcast-list" hidden></div>
        <button type="button" id="refresh" class="ghost refresh-btn" title="Check feeds for new episodes and sync with Google Drive (picks up anything queued on your phone)">⟳ Refresh &amp; sync</button>
      </aside>`}
      ${doors ? `<header class="door-band" id="door-band" hidden>
        <div class="door-head"><a class="btn ghost icon" href="#/library" title="Back" aria-label="Back">${icon("chevronLeft", 24)}</a><h1></h1>
          <button type="button" class="ghost icon" id="door-tools" title="Filter" aria-label="Filter" aria-expanded="false">${icon("filter", 24)}</button></div></header>
        <nav class="feed-list door-chips" id="feed-list" hidden></nav>` : ""}
      <section class="lib-main">
        <div class="lib-bar">
          ${phone && !doors ? `<div class="feed-list kind-row" id="feed-list"></div>` : ""}
          <div class="filter-row">
            <div class="tabs" id="tabs"></div>
            <button type="button" id="lib-filter" class="ghost lib-filter" hidden title="What to show, and in what order">${icon("filter", 18)} <span>Filter</span> <b class="n" hidden></b></button>
            <input type="search" id="title-filter" placeholder="Filter by title" aria-label="Filter by title">
          </div>
          <div class="toolbar">
            <label class="switch"><input type="checkbox" id="select-all"> Select all</label>
            <button type="button" id="transcribe-selected" class="primary" disabled>Transcribe selected</button>
            <button type="button" id="delete-selected" class="ghost danger" hidden title="Remove the ticked episodes from Content for good, on every device">Delete selected</button>
            <button type="button" id="watch-selected" class="primary" hidden>Watch these reels</button>
            <span class="spacer"></span>
            ${flat ? `<button type="button" id="refresh" class="ghost icon" title="Check for new episodes and sync with Google Drive" aria-label="Refresh and sync">${icon("refresh", 20)}</button>` : ""}
          </div>
        </div>
        <form class="yt-link" id="yt-link" hidden novalidate>
          <input type="url" id="yt-link-in" placeholder="Paste a YouTube link" aria-label="Paste a YouTube link" autocomplete="off" spellcheck="false" dir="ltr" enterkeyhint="go">
          <button type="submit" id="yt-link-go">Open</button>
          <p class="yt-link-bad" id="yt-link-bad" role="alert" hidden></p>
        </form>
        ${flat ? `<div class="feed-list sub-list" id="podcast-list" hidden></div>` : ""}
        <div class="lib-courses" id="lib-courses" hidden>
          <label class="course-variety" id="course-variety" hidden>
            <span>Dialect</span>
            <select id="variety-pick" aria-label="Which Arabic to learn"></select>
          </label>
          <div id="dli-words-tip"></div>
          <div class="vocab-tabs" role="tablist" id="course-tabs" hidden>
            <button type="button" role="tab" data-tab="basics" hidden>${icon("learn", 18)} <span class="words-label">Frequency words</span></button>
            <button type="button" role="tab" data-tab="grammar" hidden>${icon("book", 18)} <span>Grammar</span></button>
          </div>
          <div class="course" id="course" hidden></div>
          <div class="course grammar" id="grammar" hidden></div>
          <p class="course-note" id="no-courses" hidden></p>
        </div>
        <div class="lib-converse" id="lib-converse" hidden></div>
        <div class="lib-lessons" id="lib-lessons" hidden></div>
        <div class="lib-classroom" id="lib-classroom" hidden></div>
        <div class="lib-dli" id="lib-dli" hidden></div>
        <div class="lib-home" id="lib-home" hidden></div>
        <div id="lib-head"></div>
        <div class="lib-chips" id="lib-chips" hidden></div>
        <div class="upload-status" id="upload-status" hidden>
          <div class="small"><span id="upload-name"></span> <span class="muted" id="upload-pct"></span></div>
          <div class="progress"><i id="upload-bar"></i></div>
          <button type="button" class="ghost" id="upload-cancel" hidden>Cancel</button>
        </div>
        <div class="episodes" id="episodes"></div>
        <div class="row" style="justify-content:center;margin-top:12px"><button type="button" id="more" hidden>Load more</button></div>
      </section>
      ${doors ? `<div class="door-add"><button type="button" class="primary" id="add-fab">${icon("plus", 20)} <span></span></button></div>`
        : `<button type="button" class="add-fab" id="add-fab" title="Add to your library" aria-label="Add to your library">${icon("plus", 28)}<span class="fab-hint">${FAB_NOTE}${FAB_ARROW}</span></button>`}
      <input type="file" id="video-file" accept="video/*,.mkv" hidden>
      <input type="file" id="audio-file" accept="${AUDIO_FILE_ACCEPT}" hidden>
      <input type="file" id="lesson-files" accept="${lessonDocAccept()},${AUDIO_FILE_ACCEPT}" multiple hidden>
      <input type="file" id="my-files-pick" accept="${myFilesAccept()}" multiple hidden>
    </div>`));

  // Looked up in the page itself, not in `view`: on the computer the page is built in a holder and
  // then moved onto the screen (see route() in app.js).
  const root = view.lastElementChild;
  // The time spent in the kind showing counts towards its bubble on Home (libraryhome.js watchSection): while it is
  // touched, scrolled or typed in, within the last two minutes. (Playing or reading something counts in its player.)
  let touchedAt = Date.now();
  const touched = () => { touchedAt = Date.now(); };
  const TOUCH = ["pointerdown", "keydown", "wheel", "scroll"];
  for (const ev of TOUCH) view.addEventListener(ev, touched, { passive: true, capture: true });
  const stopSection = watchSection(() => kind, () => kind !== "home" && root.isConnected && Date.now() - touchedAt < 120000);
  const $ = (sel) => root.querySelector(sel);
  const listEl = $("#episodes");
  // ("You know about 85% of this" under each item, prototype know_about: components/knowabout.js)
  if (feature("know_about")) import("../components/knowabout.js").then((m) => m.watchList(listEl)).catch((e) => console.warn(e));
  let titleQuery = "";

  // Prototype yt_gemini_key_web: the "Paste a YouTube link" box (shown by renderStrips under YouTube). (`opened`: once
  // the video is on its way; the + sheet of the Watch door has the same box.)
  const wireLink = (form, opened = () => {}) => form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const input = form.querySelector("input");
    const go = form.querySelector("button");
    const bad = form.querySelector(".yt-link-bad");
    const id = youTubeId(input.value);
    bad.hidden = !!id;
    bad.textContent = id ? "" : input.value.trim() ? "That isn't a YouTube video link." : "Paste a YouTube link first.";
    if (!id) { input.focus(); return; }
    if (go.disabled) return;
    go.disabled = true;
    const busy = toast(ownCaptionsOnly(state.status && state.status.settings) ? "Opening…" : "Getting captions…");
    const done = () => { if (busy && busy.remove) busy.remove(); };
    try {
      const { watchVideo } = await import("../youtube.js");
      await watchVideo(id, null, { beforeOffer: done });
      input.value = "";
      opened();
    } catch (err) {
      if (!err || !err.quiet) toast((err && err.message) || "Couldn't open this video.", { error: true, fix: false });
    } finally {
      done();
      go.disabled = false;
    }
  });
  wireLink($("#yt-link"));

  // ----- the doors (prototype content_doors): the door's name over its sections -----
  const has = (k) => isKind(k);
  function renderDoor() {
    const door = doorOf(kind);
    const list = $("#feed-list");
    $("#door-band").hidden = !door;
    list.hidden = true;
    root.dataset.door = door ? door.key : "";
    if (!door) return;
    $("#door-band h1").textContent = t(door.label);
    if (toolsFor !== door.key) toolsFor = filter ? door.key : "";
    paintTools();
    $("#add-fab span").textContent = t(kind === "watch" || kind === "youtube" ? "Find a video or paste a link" : "Add to your library");
    list.innerHTML = "";
    const keys = [...(door.all ? [door.key] : []), ...door.kinds.filter(has)];
    if (keys.length < 2) return; // (one section only: nothing to choose between)
    list.setAttribute("aria-label", t(door.label));
    for (const key of keys) {
      const k = KINDS.find((x) => x.key === key);
      const el = h(`<a class="lc-chip${key === kind ? " on" : ""}"${key === kind ? ` aria-current="page"` : ""} href="${hrefOf(k)}"></a>`);
      el.textContent = t(k.label);
      list.append(el);
    }
    list.hidden = false;
    const on = list.querySelector(".on"); // (in sight, when the chips don't all fit)
    if (on) list.scrollLeft += on.getBoundingClientRect().left - list.getBoundingClientRect().left - 40;
  }
  /** Filter, search by title and choosing several, folded away behind the icon beside the door's name. */
  function paintTools() {
    const open = !!toolsFor;
    root.classList.toggle("tools-open", open);
    const b = $("#door-tools");
    b.setAttribute("aria-expanded", String(open));
    b.classList.toggle("on", open || changedCount(readChoice(), filter) > 0);
  }
  if (doors) {
    mountMore();
    $("#door-tools").onclick = () => { toolsFor = toolsFor ? "" : root.dataset.door; paintTools(); };
  }

  // ----- feeds -----
  /** The kinds and, under "Podcasts" or "YouTube", the podcasts or channels (strips on the phone). */
  function renderStrips() {
    // A built-in list opened by its own address belongs to its kind; one that doesn't exist
    // yet (nothing added) shows an empty page for that kind.
    const current = feedId ? feeds.find((x) => x.id === feedId) : null;
    if (current) kind = isAudiobookFeed(current.url) ? "audiobooks" : (KINDS.find((k) => k.feed === current.url) || { key: "podcasts" }).key;
    if (myFiles() && !doors && (kind === "videos" || kind === "audio")) { kind = "lessons"; feedId = null; } // (their own address: My files)
    else if (!manyFeeds(kind) && !panelKind(kind)) {
      const own = feeds.find((x) => x.url === KINDS.find((k) => k.key === kind).feed);
      if (own) feedId = own.id;
    }
    const remember = (el) => el.addEventListener("click", () => { keepScroll = view.scrollTop; });
    root.dataset.kind = kind; // which row of ways to add something shows (computer)
    const list = $("#feed-list");
    if (doors) renderDoor();
    else list.innerHTML = "";
    for (const k of doors ? [] : KINDS) {
      if (k.when && !k.when()) continue;
      const own = k.feed ? feeds.find((x) => x.url === k.feed) : null;
      const href = k.href ? k.href : own ? `#/feed/${own.id}` : `#/library?show=${k.key}`;
      const el = h(`<a class="feed-item${k.key === kind ? " active" : ""}" href="${href}">
        <div class="ph all">${icon(k.icon, 24)}</div><div><div class="t">${k.label}</div></div></a>`);
      remember(el);
      list.append(el);
    }
    // Phone: the kinds are one sideways line; keep the chosen one in sight (say, Reels at the far end).
    const chosen = list.querySelector(".active");
    // (measured on screen: offsetLeft counts from another box, which left the chosen one half off the end; 40px keeps it
    // clear of the faded edge, scrollhint.js)
    if (phone && chosen && !doors) list.scrollLeft = Math.max(0, list.scrollLeft + chosen.getBoundingClientRect().left - list.getBoundingClientRect().left - 40);
    // Prototype yt_gemini_key_web: "Paste a YouTube link" at the top of the YouTube kind (the owner, 2026-12-22: "the
    // YouTube tab should have a paste link section here"); it opens the video as tapping one in the list does.
    $("#yt-link").hidden = !(kind === "youtube" && feature("yt_gemini_key_web"));
    const strip = $("#podcast-list");
    strip.hidden = !manyFeeds(kind) && kind !== "youtube";
    strip.innerHTML = "";
    if (kind === "youtube") {
      // "Recently watched" first, then the followed channels, the one watched most recently first.
      const base = feedId ? `#/feed/${feedId}` : "#/library?show=youtube";
      const recent = h(`<a class="feed-item${channel ? "" : " active"}" href="${base}"><div class="ph all">${icon("recent", 22)}</div><div><div class="t">Recently watched</div></div></a>`);
      remember(recent);
      strip.append(recent);
      const followed = followedChannels(follows, studyLanguage());
      for (const c of followed) {
        const el = h(`<a class="feed-item${c.name === channel ? " active" : ""}" href="${channelHref(base, c.name)}">
          ${channelPicture(c)}<div style="min-width:0"><div class="t" dir="auto">${esc(c.name)}</div></div></a>`);
        remember(el);
        strip.append(el);
      }
      if (!followed.length) strip.append(h(`<p class="small muted" style="padding:6px;align-self:center">Channels you follow appear here. Press Follow under a video.</p>`));
      strip.querySelector(".active")?.scrollIntoView({ block: "nearest", inline: "nearest" });
      return;
    }
    if (kind === "audiobooks") {
      // "All audiobooks" (your books, with where you got to) first, then each book, the one listened to most recently first.
      const all = h(`<a class="feed-item${feedId ? "" : " active"}" href="#/library?show=audiobooks"><div class="ph all">${icon("audiobook", 22)}</div><div><div class="t">All audiobooks</div></div></a>`);
      remember(all);
      strip.append(all);
      for (const f of myBooks()) {
        const el = h(`<a class="feed-item${f.id === feedId ? " active" : ""}" href="#/feed/${f.id}">
          ${f.image ? `<img src="${esc(f.image)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<div class="ph all">${icon("audiobook", 20)}</div>`}
          <div style="min-width:0"><div class="t" dir="auto" translate="no">${esc(splitTitle(f.title).title)}</div>
          <div class="small muted">${f.done_count || 0}/${f.episode_count} transcribed</div></div></a>`);
        remember(el);
        strip.append(el);
      }
      strip.querySelector(".active")?.scrollIntoView({ block: "nearest", inline: "nearest" });
      return;
    }
    if (kind !== "podcasts") return;
    // "All episodes" first, then the podcasts, the one listened to most recently first.
    const heard = lastHeard();
    const podcasts = feeds.filter((x) => !isLocalFeed(x.url) && !isAudiobookFeed(x.url))
      .map((x, i) => ({ f: x, last: heard.get(x.title) || 0, i }))
      .sort((a, b) => b.last - a.last || a.i - b.i);
    const all = h(`<a class="feed-item${feedId ? "" : " active"}" href="#/library?show=podcasts"><div class="ph all">${icon("podcast", 22)}</div><div><div class="t">All episodes</div></div></a>`);
    remember(all);
    strip.append(all);
    for (const { f } of podcasts) {
      const el = h(`<a class="feed-item${f.id === feedId ? " active" : ""}" href="#/feed/${f.id}">
        ${f.image ? `<img src="${esc(f.image)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<div class="ph"></div>`}
        <div style="min-width:0"><div class="t">${esc(f.title)}</div>
        <div class="small muted">${f.done_count || 0}/${f.episode_count} transcribed${f.last_error ? " · ⚠" : ""}</div></div></a>`);
      remember(el);
      strip.append(el);
    }
    if (!podcasts.length) strip.append(h(`<p class="small muted" style="padding:6px;align-self:center">Your podcasts will appear here.</p>`));
    strip.querySelector(".active")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  /** When each podcast or book was last listened to (by its title, as progress.js keeps it). */
  function lastHeard() {
    const heard = new Map();
    for (const p of allProgress()) if (p.sub) heard.set(p.sub, Math.max(heard.get(p.sub) || 0, p.ts || 0));
    return heard;
  }
  /** The learner's audiobooks, the one listened to most recently first (then the newest added). (A book of
   *  their own files that was removed is an empty list, kept for sync: not shown.) */
  function myBooks() {
    const heard = lastHeard();
    return feeds.filter((x) => isAudiobookFeed(x.url) && (!isOwnBookFeed(x.url) || x.episode_count > 0))
      .map((f, i) => ({ f, last: heard.get(f.title) || 0, i }))
      .sort((a, b) => b.last - a.last || (b.f.created_at || 0) - (a.f.created_at || 0) || a.i - b.i).map((x) => x.f);
  }
  /** The chapter of book `f` played most recently on this device (progress.js), or null. */
  function lastChapter(f) {
    let best = null;
    for (const p of allProgress()) if (p.sub === f.title && p.kind === "audio" && (!best || (p.ts || 0) > (best.ts || 0))) best = p;
    return best;
  }
  const channelHref = (base, name) => `${base}${base.includes("?") ? "&" : "?"}channel=${encodeURIComponent(name)}`;
  /** A channel's round picture, or the first letter of its name until one is known. */
  const channelPicture = (c) => (c.image
    ? `<img class="round" src="${esc(smallImage(c.image))}" alt="" loading="lazy" referrerpolicy="no-referrer">`
    : `<div class="ph all round">${esc([...c.name][0] || "?")}</div>`);
  const youtubeShowing = () => { const f = feeds.find((x) => x.id === feedId); return !!f && f.url === YOUTUBE_FEED; };
  const reelsShowing = () => { const f = feeds.find((x) => x.id === feedId); return !!f && f.url === REELS_FEED; };
  const netflixShowing = () => { const f = feeds.find((x) => x.id === feedId); return !!f && f.url === NETFLIX_FEED; };

  /** "Free classics" (the shelf, pages/books.js) and "Add a file" (your own book). */
  function bookButtons() {
    const row = h(`<div class="row" style="margin-top:8px;gap:8px;flex-wrap:wrap">
      <a class="btn primary" href="#/books">${icon("book", 16)} Free classics</a>
      <button type="button" class="ghost">${icon("plus", 16)} Add a file</button></div>`);
    row.querySelector("button").onclick = async () => (await import("./books.js")).uploadBook();
    return row;
  }

  async function loadFeeds() {
    [feeds, follows] = await Promise.all([api("/feeds"), loadFollows().catch(() => [])]);
    const PICS = "#lib-head img, #feed-list img, #podcast-list img";
    const before = [...view.querySelectorAll(PICS)];
    renderStrips();
    renderHead();
    keepPictures(before, view.querySelectorAll(PICS)); // (the heading's and the lists' pictures: not loaded again)
  }

  /** A kind with nothing in it: "Nothing here yet", how to add some with the + button, and the arrow
   * to the button (shown while the page has the `lib-is-empty` class: media.css .fab-hint). */
  function emptyState(k) {
    const el = h(`<div class="lib-empty">
      <span class="le-icon">${icon(k.icon, 34)}</span>
      <h2 class="le-title">Nothing here yet</h2>
      <p class="le-text">${k.empty}</p>
    </div>`);
    if (k.key === "books") el.append(bookButtons());
    if (k.key === "audio") { const row = listenRow(); if (row) el.append(row); }
    if (k.key === "netflix" && streamingPaused()) { // (switched off while it is finished: streaming.js)
      el.querySelector(".le-title").textContent = t("Movies/TV");
      el.querySelector(".le-text").remove();
    }
    // (Movies/TV before any Netflix title: its two services, as its heading has them once there is one)
    // (switched off while it is finished: a banner, then Netflix, Prime Video and Disney+, each "Coming soon": streaming.js)
    if (k.key === "netflix" && !feeds.some((f) => f.url === NETFLIX_FEED)) el.append(streamingPaused() ? pausedServices() : movieServices());
    return el;
  }
  /** Movies/TV's two services (the owner, 2026-11-28: "change the Netflix tab to movies/TV"), side by side: Netflix,
   * with "Open Netflix" where it plays here, "Get the Tamkeen extension" in the web app on a computer, or where it works
   * instead (a phone); and Prime Video, with the extension's box (components/addonlink.js). */
  function movieServices() {
    const box = h(`<div class="mtv-services"><section class="mtv-svc mtv-netflix"><h2 class="mtv-name">${icon("film", 18)} <span></span></h2>
      <p class="small muted mtv-text">Titles you watched from Netflix. They play from Netflix, in Tamkeen on a Windows
      computer or in a web browser with the Tamkeen extension; their subtitles are the transcript.</p></section></div>`);
    box.querySelector(".mtv-netflix .mtv-name span").textContent = "Netflix"; // (the services' own names, never translated)
    netflixSupport().then((support) => {
      if (!box.isConnected) return;
      const netflix = box.querySelector(".mtv-netflix");
      if (support.ok) {
        const row = h(`<div class="row"><button type="button">${icon("film", 16)} Open Netflix</button></div>`);
        row.querySelector("button").onclick = () => openNetflix().catch((err) => toast(err.message, { error: true }));
        netflix.append(row);
      } else if (support.reason === "web-computer") {
        const row = h(`<div class="row"><a class="btn primary" target="_blank" rel="noopener">${icon("puzzle", 16)} Get the Tamkeen extension</a></div>`);
        row.querySelector("a").href = extensionLink(navigator.userAgent, uiLanguage());
        netflix.append(row);
      } else {
        const note = h(`<p class="small mtv-text"></p>`); // (a phone: where Netflix works instead)
        note.textContent = unavailableText(support.reason).lines[1];
        netflix.append(note);
      }
      if (feature("prime_video")) {
        const prime = h(`<section class="mtv-svc mtv-prime"><h2 class="mtv-name">${icon("tv", 18)} <span></span></h2></section>`);
        prime.querySelector("span").textContent = PRIME_NAME;
        box.append(prime);
        addOnHere(prime);
      }
    }).catch(() => {});
    return box;
  }
  /** (prototype prime_video) The browser extension's box for Netflix and Prime Video (components/addonlink.js),
   * at the end of `box`: where to get it on a computer, a plain note on a phone. */
  function addOnHere(box) {
    Promise.all([netflixSupport(), import("../components/addonlink.js")]).then(([support, { addOnBox, onPhone }]) => {
      if (box.isConnected) box.append(addOnBox(onPhone(support), { compact: true }));
    }).catch(() => {});
  }
  /** My audio's Listen button: record from the microphone until Stop, then it is added and transcribed
   * like an audio file of the learner's own (components/listenbox.js). None where nothing can record. */
  function listenRow() {
    if (!canRecord()) return null;
    const row = h(`<div class="row lr-row"><button type="button" class="primary lr-listen" title="Record from the microphone until you press Stop, then transcribe it">${icon("mic", 16)} Listen</button></div>`);
    row.querySelector("button").onclick = listen;
    return row;
  }
  async function listen() {
    // (On a phone or the web app the recording goes to Google Drive: say so before, not after, recording.)
    const blocked = ownFilesBlocked();
    if (blocked) { toast(blocked, { error: true }); return; }
    const ep = await listenAndSave({
      save: (file, { title, duration, onProgress }) => uploadVideo(file, onProgress, { title, duration, recording: true }),
    });
    if (!ep) return;
    toast(`Added “${ep.title}”. ${ep.note || "It's being transcribed now."}`);
    if (!(await keptInMyFiles(ep))) location.hash = `#/feed/${ep.feed_id}`;
    scheduleReload();
  }
  /** Show (or stop showing) the empty state's arrow: while the heading says the kind is empty (no list
   * of it yet) or its list came back empty. It points the other way if the + button is on the left. */
  const empty = { head: false, list: false };
  function markEmpty(part, on) {
    empty[part] = on;
    root.classList.toggle("lib-is-empty", empty.head || empty.list);
    // Nothing to filter, tick or transcribe yet: the status tabs and their buttons wait (a new user saw
    // "Queued 0 · Failed 0 · Transcribe selected" over an empty page).
    const bare = empty.head || empty.list;
    for (const q of [".filter-row", "#select-all", "#transcribe-selected"]) {
      const el = root.querySelector(q);
      const box = el && (el.closest("label.switch") || el);
      if (box) box.style.display = bare ? "none" : "";
    }
    if (empty.head || empty.list) aimHint();
  }
  const aimHint = () => {
    const fab = $("#add-fab");
    const r = fab.getBoundingClientRect();
    if (r.width) fab.classList.toggle("hint-flip", r.left + r.width / 2 < window.innerWidth / 2);
  };
  window.addEventListener("resize", aimHint);

  function renderHead() {
    const head = $("#lib-head");
    head.innerHTML = "";
    root.classList.toggle("courses-kind", panelKind(kind)); // (no list, no + button: the kind's own panel instead)
    root.classList.toggle("converse-kind", kind === "conversation");
    root.classList.toggle("lessons-kind", kind === "lessons");
    root.classList.toggle("classroom-kind", kind === "classroom");
    root.classList.toggle("dli-kind", kind === "dli");
    root.classList.toggle("home-kind", kind === "home");
    root.classList.toggle("shelf-kind", kind === "audiobooks" && !feedId);
    if (!doors) try { localStorage.setItem(LAST_KIND_KEY, kind); } catch { /* storage off */ }
    // A kind with nothing in it yet (say, no YouTube videos) has no list of its own.
    const emptyKind = !feedId && kind !== "podcasts" && kind !== "favourites" && kind !== "lessons" && !panelKind(kind) && !isDoorAll(kind) && !(kind === "audiobooks" && myBooks().length)
      ? KINDS.find((k) => k.key === kind) : null;
    markEmpty("head", !!emptyKind);
    root.classList.toggle("favourites-kind", kind === "favourites");
    // (as doors: a built-in list's heading only says the door's or the chip's name again. A show's, a channel's and a
    // folder's stay: nothing else on the page is their name)
    const shown = feeds.find((x) => x.id === feedId);
    root.classList.toggle("plain-head", doors && !channel && !query.get("folder") && (!shown || isLocalFeed(shown.url)));
    $("#add-fab").style.display = kind === "favourites" ? "none" : ""; // (nothing is added to Favourites: the heart marks things)
    if (kind === "courses" || kind === "grammar") { showCourses(); return; }
    if (kind === "conversation") { showConversation(); return; }
    if (kind === "lessons" && !filesList) { showLessons(); return; }
    if (kind === "lessons") { showTeachersLessons(); return; } // (the folders and the list: loadMyFiles)
    if (kind === "classroom") { showClassroom(); return; }
    if (kind === "dli") { showDli(); return; }
    if (kind === "home") { showHome(); return; }
    const note = keyNote(kind);
    if (note) head.append(note);
    $(".lib-main").classList.toggle("empty-kind", !!emptyKind);
    if (emptyKind) {
      head.append(emptyState(emptyKind));
      return;
    }
    if (isDoorAll(kind)) return; // (the door's name is its heading)
    if (!feedId && kind === "audiobooks") {
      head.append(bookShelf());
      return;
    }
    if (kind === "favourites") {
      head.append(h(`<div class="lib-head"><div class="meta"><h1>Favourites</h1>
        <div class="desc small">Everything you marked with the heart, the one marked last at the top.</div></div></div>`));
      return;
    }
    if (!feedId) {
      head.append(h(`<div class="lib-head"><div class="meta"><h1>All episodes</h1></div></div>`));
      return;
    }
    const f = feeds.find((x) => x.id === feedId);
    if (!f) { location.hash = "#/library?show=podcasts"; return; }
    if (isAudiobookFeed(f.url)) { // (a book of the learner's own files is a "local:" list too: this first)
      head.append(bookHead(f));
      return;
    }
    if (f.url === PAGES_FEED) {
      head.append(h(`<div class="lib-head"><div class="ph video-ph">${icon("page", 44)}</div><div class="meta"><h1>${esc(f.title)}</h1>
        <div class="desc small">Web pages you imported. Open one to read it with every word clickable. Press + to add more.</div></div></div>`));
      return;
    }
    if (f.url === BOOKS_FEED) {
      const el = h(`<div class="lib-head"><div class="ph video-ph">${icon("book", 44)}</div><div class="meta"><h1>${esc(f.title)}</h1>
        <div class="desc small">Books you're reading, a page at a time with every word clickable.</div></div></div>`);
      el.querySelector(".meta").append(bookButtons());
      head.append(el);
      return;
    }
    if (f.url === REELS_FEED) {
      head.append(h(`<div class="lib-head"><div class="ph video-ph">${icon("video", 44)}</div><div class="meta"><h1>${esc(f.title)}</h1>
        <div class="desc small">Your Instagram reels. They play from Instagram on your phone, one after another, with the
        words underneath. Tick some to watch just those.</div>
        <div class="row" style="margin-top:8px">
          <a class="btn ghost" href="#/reels/play" title="Play every reel, one after another">▶ Watch all</a>
        </div></div></div>`));
      return;
    }
    if (f.url === YOUTUBE_FEED) {
      const followed = followedChannels(follows, studyLanguage());
      const base = `#/feed/${feedId}`;
      if (channel) {
        // One channel's videos, with a way to find more of them and to stop following.
        const c = followed.find((x) => x.name === channel) || { name: channel, id: "", image: "" };
        const el = h(`<div class="lib-head">${channelPicture(c).replace('class="', 'class="channel-pic ')}<div class="meta"><h1 dir="auto">${esc(c.name)}</h1>
          <div class="desc small">Videos you've watched from this channel.</div>
          <div class="row" style="margin-top:8px">
            <button type="button" id="channel-more" title="Open this channel on YouTube inside the app. Tap a video there and it opens in Tamkeen's player">${icon("video", 16)} More from this channel</button>
            ${followed.includes(c) ? `<button type="button" class="ghost" id="channel-unfollow">Unfollow</button>` : ""}
          </div></div></div>`);
        el.querySelector("#channel-more").onclick = () => openYouTube(channelAddress(c, { mobile: phone })).catch((err) => toast(err.message, { error: true }));
        const un = el.querySelector("#channel-unfollow");
        if (un) un.onclick = async () => {
          try {
            await unfollowChannel(c.name);
            toast(`Stopped following ${c.name}. Its videos stay under Recently watched.`);
            location.hash = base;
          } catch (err) { toast(err.message, { error: true }); }
        };
        head.append(el);
      }
      // "Recently watched" has no heading of its own: the list of kinds already says it is YouTube.
      return;
    }
    if (f.url === NETFLIX_FEED) {
      // Movies/TV: its two services side by side (stacked on a phone), each with what it needs here (movieServices).
      const el = h(`<div class="lib-head"><div class="ph video-ph">${icon("film", 44)}</div><div class="meta"><h1>Movies/TV</h1></div></div>`);
      el.querySelector(".meta").append(streamingPaused() ? pausedServices() : movieServices()); // (switched off: streaming.js)
      head.append(el);
      return;
    }
    if (isLocalFeed(f.url)) {
      const what = f.url === AUDIO_FEED ? "Audio" : "Video";
      const el = h(`<div class="lib-head"><div class="ph video-ph">${localIcon(f.url, 44)}</div><div class="meta"><h1>${esc(f.title)}</h1>
        <div class="desc small">${what} files you added yourself. They're transcribed on your computer and stored in your
        Google Drive, so every device can play them. Press + to add more.</div></div></div>`);
      const row = f.url === AUDIO_FEED ? listenRow() : null;
      if (row) el.querySelector(".meta").append(row);
      head.append(el);
      return;
    }
    const el = h(`<div class="lib-head">
      ${f.image ? `<img src="${esc(f.image)}" alt="" referrerpolicy="no-referrer">` : ""}
      <div class="meta">
        <h1 style="unicode-bidi:plaintext">${esc(f.title)}</h1>
        <div class="desc small" style="unicode-bidi:plaintext">${esc(f.description)}</div>
        <div class="row" style="margin-top:8px">
          <label class="switch" title="Queue new episodes for transcription automatically when they appear">
            <input type="checkbox" id="auto" ${f.auto_transcribe ? "checked" : ""}> Auto-transcribe new episodes
          </label>
          <span class="spacer"></span>
          <span class="small muted">${f.last_error ? `⚠ Last refresh failed: ${esc(f.last_error)}` : f.last_checked ? `Checked ${new Date(f.last_checked * 1000).toLocaleString()}` : ""}</span>
          <button type="button" class="ghost danger" id="remove-feed">Remove podcast</button>
        </div>
      </div></div>`);
    head.append(el);
    el.querySelector("#auto").onchange = async (e) => {
      await api(`/feeds/${feedId}`, { method: "PATCH", body: { auto_transcribe: e.target.checked } });
      toast(e.target.checked ? "New episodes will be transcribed automatically." : "Auto-transcribe turned off.");
    };
    el.querySelector("#remove-feed").onclick = async () => {
      if (!(await confirmBox(t("Remove “{0}”?", f.title), "Its transcripts and downloaded audio will be deleted. Saved vocab is kept.", { ok: "Remove", danger: true }))) return;
      await api(`/feeds/${feedId}`, { method: "DELETE" });
      location.hash = "#/library?show=podcasts";
    };
  }

  // ----- audiobooks -----
  /** "Continue" (the chapter played last) or "Start listening" (the first chapter), for a book's heading and its row. */
  function continueLink(f, { big = false } = {}) {
    const last = lastChapter(f);
    const a = h(`<a class="btn ${big ? "primary" : "ghost"}">${icon("play", 16)} <span></span></a>`);
    a.querySelector("span").textContent = last ? (isUnfinished(last) ? "Continue" : "Listen again") : "Start listening";
    if (last) {
      a.href = `#/episode/${last.id}`;
      a.title = last.title || "";
      return a;
    }
    // The first chapter, once it is transcribed (until then the chapter list says how it is coming on).
    a.href = `#/feed/${f.id}`;
    a.onclick = async (e) => {
      e.preventDefault();
      const first = (await api(`/episodes?${new URLSearchParams({ feed_id: f.id, limit: 1 })}`).catch(() => ({ items: [] }))).items[0];
      if (first && first.status === "done") location.hash = `#/episode/${first.id}`;
      else if (first && first.status === "new" && !first.transcribe_requested_at) transcribe([first.id]);
      else toast("Its first chapter is still being transcribed. It opens here once it's ready.");
    };
    return a;
  }
  /** The learner's audiobooks, each with its cover, author, chapters and a way to carry on. */
  function bookShelf() {
    const box = h(`<div class="ab-shelf"></div>`);
    for (const f of myBooks()) {
      const { title, author } = splitTitle(f.title);
      const el = h(`<div class="ab-mine">
        <a class="ab-mine-open" href="#/feed/${f.id}">
          ${f.image ? `<img class="ab-cover" src="${esc(f.image)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<span class="ab-cover ph">${icon("audiobook", 24)}</span>`}
          <span class="ab-info"><span class="ab-title" dir="auto" translate="no"></span>
            <span class="ab-author small muted" dir="auto" translate="no"></span>
            <span class="small muted">${f.done_count || 0}/${f.episode_count} transcribed</span></span>
        </a></div>`);
      el.querySelector(".ab-title").textContent = title;
      el.querySelector(".ab-author").textContent = author;
      el.append(continueLink(f));
      box.append(el);
    }
    if (myBooks().some((f) => isLibrivoxFeed(f.url))) box.append(librivoxCredit());
    return box;
  }
  const librivoxCredit = (href = LIBRIVOX) => {
    const p = h(`<p class="small muted ab-credit">Free public-domain recordings from <a target="_blank" rel="noopener">LibriVox</a>, read by volunteers.</p>`);
    p.querySelector("a").href = href;
    return p;
  };
  /** One book's heading: cover, title, author, what it is about, Continue, and removing it. */
  function bookHead(f) {
    const { title, author } = splitTitle(f.title);
    const el = h(`<div class="lib-head ab-head">
      ${f.image ? `<img src="${esc(f.image)}" alt="" referrerpolicy="no-referrer">` : `<div class="ph video-ph">${icon("audiobook", 44)}</div>`}
      <div class="meta">
        <h1 dir="auto" translate="no"></h1>
        <div class="ab-author muted" dir="auto" translate="no"></div>
        <div class="desc small" style="unicode-bidi:plaintext" translate="no"></div>
        <div class="row" style="margin-top:8px;flex-wrap:wrap">
          <span class="ab-go"></span>
          <span class="spacer"></span>
          <button type="button" class="ghost danger" id="remove-feed">Remove audiobook</button>
        </div>
      </div></div>`);
    el.querySelector("h1").textContent = title;
    el.querySelector(".ab-author").textContent = author;
    el.querySelector(".desc").textContent = f.description || "";
    el.querySelector(".ab-go").append(continueLink(f, { big: true }));
    const own = isOwnBookFeed(f.url);
    if (!own) el.querySelector(".meta").append(librivoxCredit(f.link && /^https:\/\/librivox\.org\//.test(f.link) ? f.link : LIBRIVOX));
    el.querySelector("#remove-feed").onclick = async () => {
      if (!(await confirmBox(t("Remove “{0}”?", title), own
        ? "Its files and transcripts are removed from this device and from your Google Drive. Saved vocab is kept."
        : "Its transcripts and downloaded audio will be deleted. Saved vocab is kept.", { ok: "Remove", danger: true }))) return;
      try {
        if (own) {
          // A book of the learner's own files: its chapters are deleted like any file of theirs (on every
          // device, and from Drive); the empty list stays, for sync, and is no longer shown.
          const items = (await api(`/episodes?${new URLSearchParams({ feed_id: feedId, limit: 500 })}`)).items || [];
          if (items.length) await api("/episodes/delete", { method: "POST", body: { ids: items.map((x) => x.id) } });
        } else {
          await api(`/feeds/${feedId}`, { method: "DELETE" });
        }
        location.hash = "#/library?show=audiobooks";
      } catch (err) { toast(err.message, { error: true }); }
    };
    return el;
  }

  // ----- episodes -----
  function renderTabs(counts) {
    const n = (k) => {
      if (!k) return Object.values(counts).reduce((a, b) => a + b, 0);
      if (k === "active") return (counts.downloading || 0) + (counts.transcribing || 0);
      return counts[k] || 0;
    };
    const tabs = $("#tabs");
    tabs.innerHTML = "";
    for (const [key, label] of FILTERS) {
      const b = h(`<button type="button" class="${key === filter ? "active" : ""}">${label} <span class="n">${n(key)}</span></button>`);
      b.onclick = () => {
        const base = feedId ? `#/feed/${feedId}` : "#/library";
        const keep = new URLSearchParams(feedId ? {} : { show: "podcasts" }); // "All episodes" sits under Podcasts
        if (key) keep.set("status", key);
        if (channel) keep.set("channel", channel); // stay on the same YouTube channel
        location.hash = keep.size ? `${base}?${keep}` : base;
      };
      tabs.append(b);
    }
  }

  let stopPreviews = null; // the YouTube list's previews (ytpreview.js), while it shows
  let watchedNow = null;  // the videos watched to the end (watched.js), read once for each list drawn
  function epRow(ep) {
    const img = ep.image || ep.feed_image;
    const pic = img ? `<img src="${esc(img)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<div class="ph"></div>`;
    // A reel or YouTube video watched to the end: "Watched" in the brand's purple on its picture.
    const seen = (isReel(ep) || isYouTube(ep)) && (watchedNow || (watchedNow = watchedIds())).has(String(ep.id));
    const row = h(`<div class="ep" data-id="${ep.id}">
      <input type="checkbox" class="sel" aria-label="Select episode">
      ${seen ? `<span class="thumb">${pic}${watchedPill()}</span>` : pic}
      <div class="info">
        <div class="title" dir="auto"></div>
        <div class="sub">${isAudiobookFeed(ep.feed_url) ? fmtDuration(ep.duration) /* a chapter: no date, its length */
          : `${feedId ? "" : `${esc(ep.feed_title)} · `}${isReel(ep) && ep.description ? `@${esc(ep.description)} · ` : ""}${fmtDate(ep.published)}${ep.duration ? ` · ${isReel(ep) && ep.duration < 60 ? `${Math.round(ep.duration)} s` : fmtDuration(ep.duration)}` : ""}`}</div>
      </div>
      <div class="status"></div>
    </div>`);
    const title = row.querySelector(".title");
    if (isVideo(ep)) title.dataset.video = "1";
    if (ep.status === "done" || isVideo(ep)) {
      const a = h(`<a href="#/episode/${ep.id}"></a>`);
      a.textContent = ep.title;
      title.append(a);
    } else {
      title.textContent = ep.title;
    }
    row.querySelector(".sel").checked = selected.has(ep.id);
    row.querySelector(".sel").onchange = (e) => {
      e.target.checked ? selected.add(ep.id) : selected.delete(ep.id);
      updateSelection();
    };
    row._ep = ep;
    holdMenu(row, () => row._ep, { onChange: () => loadEpisodes(), canDelete, onDelete: () => deleteItem(row), more: () => moreActions(row),
      lift: (p, openMenu) => !!row.__lift && row.__lift(p, openMenu) }); // (press and hold, or right-click: prototype mark_watched; held, a file in My files can be slid onto a folder)
    renderStatus(row);
    return row;
  }

  // The Library as YouTube shows it (prototype library_feed; the owner, 2026-11-21: YouTube's first, then "do the same with
  // the other pages … This should be for every tab"): a big picture (the cover, the video's frame, or the kind's icon) with
  // its length on it and a line for how far you got (or Watched / Read / Listened to once finished), the channel's or
  // podcast's round picture beside the title, and on YouTube the card in the middle of the screen playing silently in
  // YouTube's own player (ytpreview.js; never Netflix, Instagram or anything else). The picture and the title open it.
  // (The class stays "yt-card", where it began.)
  let progressNow = null;  // where each thing was got to (progress.js), read once for each list drawn
  const progressMap = () => progressNow || (progressNow = new Map(allProgress().map((x) => [String(x.id), x])));
  const kindIcon = (ep) => (isYouTube(ep) ? "video" : isReel(ep) ? "reel" : isNetflix(ep) ? "film" : isPage(ep) ? "page"
    : (ep.audio_type || "") === "text/book" ? "book" : isAudiobookFeed(ep.feed_url) ? "audiobook" : isVideo(ep) ? "videofile"
    : isLocalFeed(ep.feed_url) ? "audio" : "podcast");
  const KIND_OF_ICON = { video: "youtube", reel: "reels", film: "netflix", page: "pages", book: "books", audiobook: "audiobooks",
    videofile: "videos", audio: "audio", podcast: "podcasts" };
  /** What "finished" is called for this kind (the Filter popup, and the label on a finished one's picture). */
  // "Read" as in finished, not the button that opens a page ("Leído", not "Leer"): its own key, shown as "Read" in English.
  const readDone = () => { const s = t("Read (finished)"); return s === "Read (finished)" ? "Read" : s; };
  const doneWord = (k) => (["pages", "books", "read"].includes(k) ? readDone() :["podcasts", "audiobooks", "audio", "listen"].includes(k) ? t("Listened to") : t("Watched"));
  const notDoneWord = (k) => (["pages", "books", "read"].includes(k) ? t("Not read") : ["podcasts", "audiobooks", "audio", "listen"].includes(k) ? t("Not listened to") : t("Not watched"));
  /** As doors, the line under a title: what is left of it, or its length (where the small picture doesn't carry it), then
   *  where it is from and when it was added. A book's chapter: only its length, as in the book's own list. */
  function doorSub(ep, from, going) {
    const long = !["podcast", "audiobook", "audio", "reel"].includes(kindIcon(ep)) || !ep.duration ? "" : isReel(ep) && ep.duration < 60 ? `${Math.round(ep.duration)} s` : fmtDuration(ep.duration);
    const parts = [going ? leftLabel(going) : long];
    if (!(feedId && isAudiobookFeed(ep.feed_url))) parts.push(from, fmtDate(addedAt(ep)));
    return parts.filter(Boolean).map(esc).join(" · ");
  }
  function card(ep) {
    const yt = isYouTube(ep);
    const id = yt ? youTubeId(ep.audio_url) || ep.guid || "" : "";
    const p = progressMap().get(String(ep.id)) || null;
    const state = stateOf(ep, p, watchedNow || (watchedNow = watchedIds()));
    const got = p ? fraction(p) : 0;
    const reading = isPage(ep) || (ep.audio_type || "") === "text/book";
    // Under the title: the channel, the reel's maker or the podcast, and when it was added.
    const from = yt ? ep.description || "" : isReel(ep) ? (ep.description ? `@${ep.description}` : "")
      : isLocalFeed(ep.feed_url) && !isAudiobookFeed(ep.feed_url) ? "" : ep.feed_title || "";
    const c = yt ? followedChannels(follows, studyLanguage()).find((x) => x.name === from) || { name: from, image: "" } : null;
    const round = yt && from ? `<a class="yt-chan" href="${channelHref("#/library?show=youtube", from)}" aria-label="${esc(from)}">${channelPicture(c)}</a>`
      : !isLocalFeed(ep.feed_url) && ep.feed_image && ep.feed_id ? `<a class="yt-chan" href="#/feed/${ep.feed_id}" aria-label="${esc(from)}"><img class="round" src="${esc(ep.feed_image)}" alt="" loading="lazy" referrerpolicy="no-referrer"></a>` : "";
    // A card drawn before that would look the same is kept as it is, its picture already showing: drawing it again
    // loaded every cover afresh, and they flickered (the owner, 2026-11-21: "thumbnails flickering in podcasts").
    const sig = JSON.stringify([ep.title, ep.image, ep.feed_image, ep.feed_id, ep.feed_url, ep.duration, ep.audio_type, ep.audio_url,
      ep.published, ep.created_at, from, c && c.image, state, Math.round(got * 100), doneWord(KIND_OF_ICON[kindIcon(ep)])]);
    const kept = reusable.get(String(ep.id));
    if (kept && kept.dataset.sig === sig) {
      reusable.delete(String(ep.id));
      kept._ep = ep;
      kept.querySelector(".sel").checked = selected.has(ep.id);
      renderStatus(kept);
      return kept;
    }
    const row = h(`<div class="ep yt-card" data-id="${ep.id}" data-state="${state}" data-pic="${kindIcon(ep)}">
      <div class="yt-pic">
        <a class="yt-open" href="#/episode/${ep.id}" tabindex="-1" aria-hidden="true">
          <span class="yt-ph">${icon(kindIcon(ep), 44)}</span>
          ${ep.duration && !reading ? `<span class="yt-len">${clock(ep.duration)}</span>` : ""}
          ${state === "done" ? `<span class="watched-pill"></span>` : got > 0.02 ? `<span class="yt-got"><i style="width:${Math.round(got * 100)}%"></i></span>` : ""}
        </a>
      </div>
      <div class="yt-meta${round ? "" : " bare"}">
        ${round}
        <div class="info">
          <div class="title" dir="auto"></div>
          <div class="sub" dir="auto">${doors ? doorSub(ep, from, state === "progress" && p) : `${from ? `${esc(from)} · ` : ""}${fmtDate(addedAt(ep))}`}</div>
        </div>
      </div>
      <div class="yt-actions"><input type="checkbox" class="sel" aria-label="Select episode"><div class="status"></div></div>
    </div>`);
    const pill = row.querySelector(".watched-pill");
    if (pill) pill.textContent = doneWord(KIND_OF_ICON[kindIcon(ep)]);
    const pic = row.querySelector(".yt-pic");
    if (id) { pic.dataset.video = id; pic.dataset.start = String(startAt(p)); }
    const small = ep.image || ep.feed_image || "";
    // YouTube's bigger picture (the list's own is the small one), the small one if YouTube has no big one. A square
    // picture (a podcast's or a book's cover) is shown whole, not cut to the shape of a video.
    const src = id ? `https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg` : small;
    if (src) {
      const img = h(`<img alt="" loading="lazy" referrerpolicy="no-referrer">`);
      img.onload = () => {
        if (!id && img.naturalWidth && img.naturalWidth / img.naturalHeight < 1.3) pic.classList.add("square");
        pic.classList.add("has-pic");
      };
      img.onerror = () => { if (small && img.getAttribute("src") !== small) img.src = small; else img.remove(); };
      img.src = src;
      row.querySelector(".yt-open").prepend(img);
    }
    const a = h(`<a href="#/episode/${ep.id}"></a>`);
    a.textContent = ep.title;
    const title = row.querySelector(".title");
    if (isVideo(ep)) title.dataset.video = "1";
    title.append(a);
    row.querySelector(".sel").checked = selected.has(ep.id);
    row.querySelector(".sel").onchange = (e) => {
      e.target.checked ? selected.add(ep.id) : selected.delete(ep.id);
      updateSelection();
    };
    row._ep = ep;
    row.dataset.sig = sig;
    holdMenu(row, () => row._ep, { onChange: () => loadEpisodes(), canDelete, onDelete: () => deleteItem(row), more: () => moreActions(row),
      lift: (p, openMenu) => !!row.__lift && row.__lift(p, openMenu) }); // (press and hold, or right-click: prototype mark_watched; held, a file in My files can be slid onto a folder)
    if (doors) { // (the same menu from a button, so it isn't only for those who know to hold)
      const b = h(`<button type="button" class="ghost icon yt-more" title="More options" aria-label="More options" aria-haspopup="menu">${icon("more", 20)}</button>`);
      b.onclick = () => openItemSheet(row._ep, { onChange: () => loadEpisodes(), onDelete: canDelete(row._ep) || row._file ? () => deleteItem(row) : null, more: moreActions(row) });
      row.append(b);
    }
    renderStatus(row);
    return row;
  }

  // ----- the Filter popup (prototype library_feed, libsort.js): what to show and in what order, kept for each tab -----
  // It also holds the transcription states the pills above the list had (All, Not started, Queued, In progress, Done,
  // Failed), with their counts, where the tab's things are transcribed. They are still the library's own, by address.
  const choiceKey = () => `libChoice:${kind}`;
  function readChoice() {
    try { return cleanChoice(JSON.parse(localStorage.getItem(choiceKey()) || "null")); } catch { return cleanChoice(null); }
  }
  function keepChoice(c) {
    try { localStorage.setItem(choiceKey(), JSON.stringify(c)); } catch { /* storage off: for this visit only */ }
  }
  let countsNow = {};
  let playedNow = { progress: 0, new: 0, done: 0 }; // how many of the list are in progress, new and finished
  /** The list with transcription state `v` ("" = all): it is in the address, so Back undoes it. */
  function goStatus(v) {
    const base = feedId ? `#/feed/${feedId}` : "#/library";
    const keep = new URLSearchParams(feedId ? {} : { show: isDoorAll(kind) ? kind : "podcasts" }); // "All episodes" sits under Podcasts
    if (v) keep.set("status", v);
    if (channel) keep.set("channel", channel);
    location.hash = keep.size ? `${base}?${keep}` : base;
  }
  /** How many have transcription state `k` ("" = all, "active", NOT_TRANSCRIBED), from the library's counts. */
  const statusCount = (k) => {
    const all = Object.values(countsNow).reduce((x, y) => x + y, 0);
    if (!k) return all;
    if (k === "active") return (countsNow.downloading || 0) + (countsNow.transcribing || 0);
    if (k === NOT_TRANSCRIBED) return all - (countsNow.done || 0);
    return countsNow[k] || 0;
  };
  // ----- the chips under a tab's heading (the owner, 2026-11-21: "buttons to select transcribed only podcasts …
  // and watched versus not watched"): one tap for what the Filter popup holds, kept in step with it -----
  function paintChips() {
    const box = $("#lib-chips");
    box.innerHTML = "";
    const chip = (label, count, on, run) => {
      const b = h(`<button type="button" class="lc-chip${on ? " on" : ""}" aria-pressed="${on}"><span class="l"></span> <span class="n"></span></button>`);
      b.querySelector(".l").textContent = label;
      b.querySelector(".n").textContent = String(count);
      b.onclick = run;
      return b;
    };
    const group = (label, chips) => {
      const g = h(`<div class="lc-group" role="group"></div>`);
      g.setAttribute("aria-label", label);
      g.append(...chips);
      box.append(g);
    };
    const c = readChoice();
    const show = new Set(c.show);
    const played = show.size === STATES.length ? "" : show.size === 1 && show.has("done") ? "done"
      : show.size === 2 && !show.has("done") ? "not" : "other";
    const setShow = (list) => { keepChoice(cleanChoice({ ...c, show: list })); paintFilterButton(); loadEpisodes(); };
    const p = playedNow;
    // One row of on/off chips, no "All" (prototype "library_chips"; the owner, 2026-11-27: "Why is this bar doubled in
    // podcast?"): "Not listened to" (or Not watched / Not read) and, where things are transcribed, "Transcribed". With
    // neither on, everything shows; both on, only what is both. The same choices as before underneath: what to show is
    // kept for each tab (readChoice), the transcription state is in the address (goStatus), so Back undoes it.
    if (feature("library_chips")) {
      const notDone = played === "not", done = filter === "done";
      const chips = [chip(notDoneWord(kind), p.progress + p.new, notDone, () => setShow(notDone ? [...STATES] : ["progress", "new"]))];
      if (transcribable(kind)) chips.push(chip(t("Transcribed"), statusCount("done"), done, () => goStatus(done ? "" : "done")));
      group(t("Show only"), chips);
      box.hidden = false;
      return;
    }
    group(t("Finished or not"), [
      chip(t("All"), p.progress + p.new + p.done, played === "", () => setShow([...STATES])),
      chip(doneWord(kind), p.done, played === "done", () => setShow(["done"])),
      chip(notDoneWord(kind), p.progress + p.new, played === "not", () => setShow(["progress", "new"])),
    ]);
    if (transcribable(kind)) {
      group(t("Transcription"), [
        chip(t("All"), statusCount(""), !filter, () => goStatus("")),
        chip(t("Transcribed"), statusCount("done"), filter === "done", () => goStatus("done")),
        chip(t("Not transcribed"), statusCount(NOT_TRANSCRIBED), filter === NOT_TRANSCRIBED, () => goStatus(NOT_TRANSCRIBED)),
      ]);
    }
    box.hidden = false;
  }
  function paintFilterButton() {
    const b = $("#lib-filter");
    const n = changedCount(readChoice(), filter);
    const badge = b.querySelector(".n");
    badge.hidden = !n;
    badge.textContent = String(n);
    b.classList.toggle("on", n > 0);
    if (doors) paintTools();
  }
  function openFilter() {
    const c = readChoice();
    const transcribed = transcribable(kind);
    const m = openModal({ title: t("Show and sort"), cls: "lib-filter-back" });
    const tick = (v) => `<label class="lf-opt"><input type="checkbox" name="show" value="${v}"${c.show.includes(v) ? " checked" : ""}> <span class="lf-l" data-v="${v}"></span></label>`;
    const pick = (v) => `<label class="lf-opt"><input type="radio" name="sort" value="${v}"${c.sort === v ? " checked" : ""}> <span class="lf-l" data-v="${v}"></span></label>`;
    const n = statusCount;
    const body = h(`<div class="lf">
      <h3>Show</h3>
      <div class="lf-opts">${tick("progress")}${tick("new")}${tick("done")}</div>
      <h3>Sort by</h3>
      <div class="lf-opts">${pick("suggested")}${pick("newest")}${pick("oldest")}${pick("shortest")}${pick("longest")}</div>
      <div class="lf-trans"${transcribed ? "" : " hidden"}>
        <h3>Transcription</h3>
        <div class="lf-opts lf-status"></div>
      </div>
      <div class="lf-foot"><button type="button" class="ghost lf-reset">Reset</button><button type="button" class="primary lf-ok">Done</button></div>
    </div>`);
    const names = {
      progress: t("In progress"), new: t("New"), done: doneWord(kind),
      suggested: t("In progress, then new, then finished"), newest: t("Newest added"), oldest: t("Oldest added"),
      shortest: t("Shortest"), longest: t("Longest"),
    };
    for (const l of body.querySelectorAll(".lf-l")) l.textContent = names[l.dataset.v];
    // (with "Not transcribed", as the chips have it, after Done)
    const states = FILTERS.flatMap((f) => (f[0] === "done" ? [f, [NOT_TRANSCRIBED, "Not transcribed"]] : [f]));
    for (const [v, label] of states) {
      const o = h(`<label class="lf-opt"><input type="radio" name="status" value="${v}"${v === filter ? " checked" : ""}> <span>${label}</span> <span class="n">${n(v)}</span></label>`);
      body.querySelector(".lf-status").append(o);
    }
    const save = () => {
      const show = [...body.querySelectorAll('input[name="show"]:checked')].map((x) => x.value);
      const sort = (body.querySelector('input[name="sort"]:checked') || {}).value;
      keepChoice(cleanChoice({ show, sort }));
      paintFilterButton();
      loadEpisodes();
    };
    for (const x of body.querySelectorAll('input[name="show"], input[name="sort"]')) x.onchange = save;
    const toStatus = (v) => { m.close(); goStatus(v); };
    for (const x of body.querySelectorAll('input[name="status"]')) x.onchange = () => toStatus(x.value);
    body.querySelector(".lf-reset").onclick = () => {
      keepChoice(cleanChoice(null));
      for (const x of body.querySelectorAll('input[name="show"]')) x.checked = true;
      body.querySelector('input[name="sort"][value="suggested"]').checked = true;
      paintFilterButton();
      if (filter) { toStatus(""); return; }
      loadEpisodes();
    };
    body.querySelector(".lf-ok").onclick = () => m.close();
    m.body.append(body);
    // Reset and Done stay in sight on a short phone screen: they sit under the list, which scrolls by itself.
    m.body.after(body.querySelector(".lf-foot"));
  }

  /** Can `ep` be deleted from Content here (Netflix titles and the built-in lists: not a podcast's own episodes)? */
  const canDelete = (ep) => isNetflix(ep) || isLocalFeed(ep.feed_url);
  /** Delete the card or row `row`'s item, after asking (what is removed, by kind). From its Delete button or the hold
   *  menu's Delete (components/itemmenu.js). */
  async function deleteItem(row) {
    const ep = row._ep;
    if (row._file && row._file.rec) { await removeFileLesson(row._file.rec); return; } // (My files: the whole lesson)
    const ask = isNetflix(ep) ? [t("Remove “{0}” from your Netflix titles?", ep.title), "Saved vocab is kept.", "Remove"]
      : isPage(ep) ? [t("Delete “{0}” from your webpages?", ep.title), "Saved vocab is kept.", "Delete"]
      : isYouTube(ep) ? [t("Remove “{0}” from your YouTube videos?", ep.title), "Saved vocab is kept.", "Remove"]
      : ep.audio_type === "video/instagram" ? [t("Remove “{0}” from your reels?", ep.title), "Saved vocab is kept.", "Remove"]
      : [t("Delete “{0}”?", ep.title), isVideo(ep)
        ? "The video and its transcript are removed from this device and from your Google Drive. Saved vocab is kept."
        : "The audio and its transcript are removed from this device and from your Google Drive. Saved vocab is kept.", "Delete"];
    if (!(await confirmBox(ask[0], ask[1], { ok: ask[2], danger: true }))) return;
    try {
      await api(`/episodes/${ep.id}`, { method: "DELETE" });
      row.remove();
      scheduleReload();
    } catch (e) { toast(e.message, { error: true }); }
  }
  /** The card's last button: Delete where it can be deleted; on Favourites, "Take out of favourites" in its place, so
   *  nobody deletes the whole thing meaning only to leave Favourites (the owner via the Main Chat, 2026-11-28). Delete is
   *  still in the hold menu there. */
  function removeButton(row, btn) {
    const ep = row._ep;
    if (kind === "favourites") btn(t("Take out of favourites"), "ghost", () => { setFavourite(ep.id, false); sayFavourite(false); });
    else if (row._file && row._file.rec) btn("Remove", "ghost danger", () => deleteItem(row)); // (a lesson in My files)
    else if (canDelete(ep)) btn("Delete", "ghost danger", () => deleteItem(row));
  }

  /** As doors: where an item stands with its words, always in the same place and of the same height (libraryhome.css
   *  .dr-state): "Ready", a Transcribe button, the step it is at, or why it failed (the owner, 2026-12-28: it wasn't clear
   *  "which are downloaded or not"). Send, Test, Move and Delete are in the row's own menu (yt-more).
   *  "Ready" is about the words. The sound is another matter: only the computer keeps it, and only there is that said;
   *  a phone and the web app play it from the internet each time. */
  function paintState(row) {
    const ep = row._ep, st = statusInfo(ep), box = row.querySelector(".status");
    const state = ep.status === "done" ? "ready" : ep.status === "failed" ? "failed" : st.cls || "new";
    const el = h(`<div class="dr-state" data-state="${state}"></div>`);
    const button = (cls, label, fn) => { const b = h(`<button type="button" class="${cls}">${label}</button>`); b.onclick = fn; el.append(b); return b; };
    const small = (text) => { const x = h(`<small dir="auto"></small>`); x.textContent = text; return x; };
    if (state === "ready") {
      const say = h(`<span class="ds-say"><b class="ds-ready"><i aria-hidden="true">${icon("check", 16)}</i><span></span></b></span>`);
      say.querySelector("b > span").textContent = t("Ready");
      if (platform === "desktop" && ep.has_audio) say.append(small(t("Sound saved on this computer")));
      el.append(say);
    } else if (state === "failed") {
      const why = button("ghost ds-say ds-why", `<b>${icon("important", 16)}<span></span></b>`, () => explainFailed(ep));
      why.querySelector("b > span").textContent = t("Failed");
      if (ep.error) why.append(small(ep.error));
      button("ghost ds-act", "Retry", () => transcribe([ep.id]));
    } else if (state === "new") button("ghost ds-act", "Transcribe", () => transcribe([ep.id]));
    else {
      // Waiting or at work: the step and how far, a bar, and what it waits for or which minutes are being written.
      const scanning = st.scan !== undefined && st.scan < 100;
      const share = scanning ? st.scan : st.bar;
      const say = st.scan === undefined ? h(`<span class="ds-say"></span>`)
        : h(`<button type="button" class="ghost ds-say" title="${esc(t("Scanning finds where people speak; transcribing writes down what they say. Tap to learn more."))}"></button>`);
      if (st.scan !== undefined) say.onclick = explainSteps;
      const step = h(`<b><span></span></b>`);
      step.firstElementChild.textContent = scanning ? "Scanning for speech" : st.label;
      if (st.scan !== undefined && share) step.append(` ${share}%`);
      say.append(step);
      if (state === "active") say.append(progressBars(share ? { bar: share } : { busy: true }));
      const note = progressNote(ep, st);
      if (note) say.append(note);
      el.append(say);
      if (canWriteHere(ep)) button("ghost ds-act", "Write it here", () => transcribe([ep.id], { force: true }));
      else button("ghost icon ds-stop", icon("close", 20), () => stopWriting(ep)).setAttribute("aria-label", t("Cancel"));
    }
    box.replaceChildren(el);
  }
  const stopWriting = (ep) => api(`/episodes/${ep.id}/cancel`, { method: "POST" }).then(() => scheduleReload(), (e) => toast(e.message, { error: true }));
  /** Why it failed, whole (its row has one line of it), with what to check when the provider refused. */
  function explainFailed(ep) {
    const m = openModal({ title: t("Failed") });
    const p = h(`<p></p>`);
    p.textContent = ep.error || "";
    m.body.append(p);
    const fix = /\b(Groq|OpenAI)\b/.test(ep.error || "") ? troubleshootButton(ep.error, { service: "stt" }) : null;
    if (fix) m.body.append(fix);
  }

  function renderStatus(row) {
    const ep = row._ep;
    const card = row.classList.contains("yt-card"); // (its picture and title open it: no Watch button)
    if (doors && card && !isNetflix(ep)) { paintState(row); return; }
    const st = statusInfo(ep);
    const box = row.querySelector(".status");
    box.innerHTML = "";
    const line = h(`<div class="row"><span class="pill ${st.cls}">${st.label}</span></div>`);
    const btn = (label, cls, fn) => {
      const b = h(`<button type="button" class="${cls}">${label}</button>`);
      b.onclick = fn;
      line.append(b);
    };
    if (isNetflix(ep)) {
      // Nothing to transcribe (its words are Netflix's subtitles) and never sent to a friend: they
      // came from the user's own Netflix, for his own study.
      line.querySelector(".pill").className = "pill done";
      line.querySelector(".pill").textContent = "Netflix";
      if (streamingPaused()) {
        // Movies/TV switched off while it is finished (streaming.js): the title stays, greyed, "Coming soon", and
        // doesn't open (nothing links to it here; the player says the same if it is reached another way).
        row.classList.add("ep-paused");
        line.querySelector(".pill").replaceWith(soonTag());
        removeButton(row, btn);
        box.append(line);
        for (const a of row.querySelectorAll(`a[href="#/episode/${ep.id}"]`)) a.removeAttribute("href");
        const title = row.querySelector(".title");
        if (title.querySelector("a")) title.textContent = ep.title;
        return;
      }
      btn("Watch", "primary", () => (location.hash = `#/episode/${ep.id}`));
      removeButton(row, btn);
      box.append(line);
      const title = row.querySelector(".title");
      if (!title.querySelector("a")) {
        title.innerHTML = "";
        const a = h(`<a href="#/episode/${ep.id}"></a>`);
        a.textContent = ep.title;
        title.append(a);
      }
      return;
    }
    switch (ep.status) {
      case "done":
        if (!card) btn(isVideo(ep) ? "Watch" : isPage(ep) ? "Read" : "Open", "primary", () => (location.hash = `#/episode/${ep.id}`));
        break;
      case "failed":
        btn("Retry", "", () => transcribe([ep.id]));
        break;
      case "queued":
      case "downloading":
      case "transcribing":
        if (canWriteHere(ep)) btn("Write it here", "", () => transcribe([ep.id], { force: true }));
        btn("Cancel", "ghost", async () => { await api(`/episodes/${ep.id}/cancel`, { method: "POST" }); });
        break;
      default:
        btn("Transcribe", "", () => transcribe([ep.id]));
    }
    if (isVideo(ep) && ep.status !== "done" && !card) btn("Watch", "ghost", () => (location.hash = `#/episode/${ep.id}`));
    // Send to a friend: every kind. The user's own files go as their words only, so once transcribed.
    const media = mediaFromEpisode(ep);
    if (media && (media.kind !== "text" || media.ready)) line.append(sendButton(() => mediaFromEpisode(row._ep)));
    if (feature("content_test")) line.append(testButton(() => row._ep)); // (prototype content_test: questions from the learner's own AI)
    if (row._file) btn(`${icon("folder", 16)} <span>${esc(t("Move"))}</span>`, "ghost mf-move", () => moveFile(row._file)); // (My files' folders)
    removeButton(row, btn);
    if (st.cls === "active") {
      // At work: the words change length as it goes, so they have a line of their own and never push the buttons about.
      const own = h(`<div class="row"></div>`);
      own.append(line.querySelector(".pill"));
      box.append(own);
    }
    box.append(line);
    const bars = progressBars(st);
    if (bars) box.append(bars);
    // The phone's own cloud transcription waiting for something (mobile/src/js/transcribe-service.js):
    // the internet to come back, the app to be back on screen, the provider's "slow down".
    const note = progressNote(ep, st);
    if (note) box.append(note);
    if (ep.status === "failed" && ep.error) {
      const err = h(`<div class="err"></div>`);
      err.textContent = ep.error;
      // A cloud transcription the provider refused (a key, credit, the connection): what to check.
      const fix = /\b(Groq|OpenAI)\b/.test(ep.error) ? troubleshootButton(ep.error, { service: "stt" }) : null;
      if (fix) err.append(" ", fix);
      box.append(err);
    }
    // Title becomes a link once done (videos can be watched straight away).
    const title = row.querySelector(".title");
    if ((ep.status === "done" || isVideo(ep)) && !title.querySelector("a")) {
      title.innerHTML = "";
      const a = h(`<a href="#/episode/${ep.id}"></a>`);
      a.textContent = ep.title;
      title.append(a);
    }
  }

  async function transcribe(ids, { force = false } = {}) {
    // (nothing here to write it down with yet: the speech model is offered first, modeloffer.js)
    if (!(await readyToTranscribe(() => transcribe(ids), { force }))) return;
    requestNotifications();
    try {
      const r = await api("/episodes/transcribe", { method: "POST", body: { ids } });
      // Show it at once: the rows say Queued and the tabs' numbers move. (The computer's server also
      // reports each one; the phone, leaving them for the computer, has nothing that would.)
      const queued = new Set(r.queued || []);
      for (const row of listEl.querySelectorAll(".ep")) {
        if (!row._ep || !queued.has(row._ep.id) || ["downloading", "transcribing", "done"].includes(row._ep.status)) continue;
        row._ep.status = "queued";
        row._ep.for_computer = !!r.note && !r.here;
        renderStatus(row);
      }
      scheduleCounts();
      if (r.computer_only) { computerOnlyNotice(); return; }
      if (!r.queued.length) toast("Those episodes are already queued or in progress.");
      else if (r.note && !r.here) { if (!waitingForComputerNotice()) toast(r.note); }
      else toast(`Queued ${r.queued.length} episode${r.queued.length > 1 ? "s" : ""} for transcription.`);
    } catch (e) {
      toast(e.message, { error: true });
    }
  }

  function updateSelection() {
    const b = $("#transcribe-selected");
    b.disabled = selected.size === 0;
    b.textContent = selected.size ? `Transcribe selected (${selected.size})` : "Transcribe selected";
    const d = $("#delete-selected");
    d.hidden = selected.size === 0;
    d.textContent = `Delete selected (${selected.size})`;
    // Reels are never transcribed from here (they arrive with their words): ticking them is for
    // watching just those, so the button for that appears instead, once any are ticked.
    const reels = reelsShowing();
    b.hidden = reels || netflixShowing(); // (Netflix titles come with their words too)
    const w = $("#watch-selected");
    w.hidden = !reels || selected.size === 0;
    w.textContent = selected.size === 1 ? "▶ Watch this reel" : `▶ Watch these ${selected.size} reels`;
  }

  async function loadEpisodes(append = false) {
    if (panelKind(kind)) return; // no episodes: renderHead shows the courses, or the conversations
    if (kind === "favourites") { await loadFavourites(append); return; }
    if (kind === "lessons" && filesList) { await loadMyFiles(append); return; }
    if (!append) offset = 0;
    if (isDoorAll(kind)) { await loadCards(null, append); return; }
    if (!feedId && kind !== "podcasts") { // nothing of this kind yet, or the audiobooks' shelf: renderHead shows it
      renderTabs({});
      $("#lib-chips").hidden = true;
      listEl.innerHTML = "";
      $("#more").hidden = true;
      showListEmpty(false);
      return;
    }
    const params = new URLSearchParams({ limit: PAGE, offset });
    if (feedId) params.set("feed_id", feedId);
    else params.set("scope", "podcasts"); // "All episodes" sits under Podcasts
    if (filter && filter !== NOT_TRANSCRIBED) params.set("status", filter);
    if (titleQuery) params.set("q", titleQuery);
    if (channel && youtubeShowing()) params.set("channel", channel);
    if (cardsShowing()) { await loadCards(params, append); return; }
    const data = await api(`/episodes?${params}`);
    renderTabs(data.counts);
    $("#lib-chips").hidden = true; // (an audiobook's chapters: in the book's order, no chips)
    updateSelection();
    if (!append) listEl.innerHTML = "";
    let items = filter === NOT_TRANSCRIBED ? data.items.filter((ep) => ep.status !== "done") : data.items;
    if (!append) listed = new Map();
    for (const ep of items) listed.set(String(ep.id), ep.status);
    if (youtubeShowing() && !channel) {
      // "Recently watched": the video opened last comes first (a video never opened here counts from when it was added).
      const opened = new Map(allProgress().map((p) => [String(p.id), (p.ts || 0) / 1000]));
      const last = (ep) => Math.max(opened.get(String(ep.id)) || 0, ep.published || 0);
      items = [...items].sort((a, b) => last(b) - last(a));
    }
    watchedNow = watchedIds();
    listEl.classList.remove("yt-feed");
    root.classList.remove("cards-kind");
    $("#lib-filter").hidden = true;
    if (stopPreviews) { stopPreviews(); stopPreviews = null; }
    if (doors) { // (a book's chapters: the doors' own rows, in the book's order)
      progressNow = null;
      reusable = new Map();
      listEl.classList.add("yt-feed");
    }
    for (const ep of items) listEl.append(doors ? card(ep) : epRow(ep));
    offset += data.items.length;
    $("#more").hidden = offset >= data.total;
    // Nothing at all (not just nothing matching a filter): the kind's empty state, which takes the
    // heading's place. A podcast's own empty feed keeps the plain line.
    const f = feedId ? feeds.find((x) => x.id === feedId) : null;
    const emptyKind = data.total || filter || titleQuery || (channel && youtubeShowing()) ? null
      : f ? KINDS.find((k) => k.feed && k.feed === f.url) : KINDS.find((k) => k.key === "podcasts");
    if (!append) showListEmpty(!!emptyKind);
    if (emptyKind) listEl.append(emptyState(emptyKind));
    else if (!data.total) {
      listEl.append(h(`<div class="empty">${feeds.length ? "No episodes match this filter." : "Press + to add a podcast, a video or a web page."}</div>`));
    }
  }
  /** Cards (prototype library_feed): every one of the list fetched (the order needs them all: what is in progress or
   *  finished is known on this device, not to the library), put in the Filter's order, and drawn a page at a time. */
  let arranged = [], drawn = 0;
  let reusable = new Map(); // id -> the card drawn last time, kept if it would look the same (card())
  let listed = new Map();   // id -> state of everything in the list (drawn or not), for the live updates below
  async function loadCards(params, append) {
    if (!append) {
      let all = [];
      let data = null;
      if (!params) { all = await doorEpisodes(); data = countsOf(all); all = all.filter(asked); }
      else params.set("limit", "500");
      for (let at = 0; params && at < 5000; at += 500) {
        params.set("offset", String(at));
        data = await api(`/episodes?${params}`);
        all.push(...data.items);
        if (!data.items.length || all.length >= data.total) break;
      }
      countsNow = data.counts || {};
      renderTabs(countsNow);
      watchedNow = watchedIds();
      progressNow = null;
      const pool = filter === NOT_TRANSCRIBED ? all.filter((ep) => ep.status !== "done") : all;
      playedNow = { progress: 0, new: 0, done: 0 };
      for (const ep of pool) playedNow[stateOf(ep, progressMap().get(String(ep.id)) || null, watchedNow)] += 1;
      arranged = arrange(pool, readChoice(), progressMap(), watchedNow);
      drawn = 0;
      reusable = new Map([...listEl.querySelectorAll(".yt-card[data-sig]")].map((el) => [el.dataset.id, el]));
      listed = new Map(pool.map((ep) => [String(ep.id), ep.status]));
      listEl.innerHTML = "";
      listEl.classList.add("yt-feed");
      root.classList.add("cards-kind");
      $("#lib-filter").hidden = false;
      paintFilterButton();
      updateSelection();
      const f = feedId ? feeds.find((x) => x.id === feedId) : null;
      const emptyKind = data.total || filter || titleQuery || (channel && youtubeShowing()) ? null
        : f ? KINDS.find((k) => k.feed && k.feed === f.url) : KINDS.find((k) => k.key === (params ? "podcasts" : kind));
      showListEmpty(!!emptyKind);
      if (emptyKind) { $("#lib-chips").hidden = true; listEl.append(emptyState(emptyKind)); $("#more").hidden = true; return; }
      paintChips();
      if (!arranged.length) listEl.append(h(`<div class="empty">No episodes match this filter.</div>`));
      if (!stopPreviews && !doors) stopPreviews = scrollPreviews(listEl); // (not as doors: its pictures are smaller than YouTube lets its player be) (YouTube's cards only: no other card has data-video)
    }
    for (const ep of arranged.slice(drawn, drawn + CARD_PAGE)) {
      const row = card(ep);
      // Where the finished ones start, in the usual order: a small "Watched" (or Listened to, Read) heading above them
      // (prototype mark_watched; the owner's mock-up, 2026-11-28). Not when they are all there is.
      const before = listEl.lastElementChild; // (the card drawn last, if any)
      if (feature("mark_watched") && row.dataset.state === "done" && before && before.classList.contains("yt-card") && before.dataset.state !== "done" && readChoice().sort === "suggested") {
        const head = h(`<h3 class="lib-done-head"></h3>`);
        head.textContent = doneWord(kind);
        listEl.append(head);
      } else if (doors && row.dataset.state !== "done" && readChoice().sort === "suggested"
        && (before ? before.dataset.state !== row.dataset.state : row.dataset.state === "progress")) { // (as doors: what is under way and what is new have their headings too)
        const head = h(`<h3 class="lib-done-head"></h3>`);
        head.textContent = t(row.dataset.state === "progress" ? "In progress" : "New");
        listEl.append(head);
      }
      listEl.append(row);
    }
    drawn = Math.min(arranged.length, drawn + CARD_PAGE);
    $("#more").hidden = drawn >= arranged.length;
  }
  // ----- a door's "All" (prototype content_doors): the things of every section behind it, in one list -----
  /** Everything of the door showing, whatever its state (the filters below pick from it). */
  async function doorEpisodes() {
    const kinds = doorOf(kind).kinds.filter(has);
    const mine = feeds.filter((f) => kinds.includes(kindOfFeed(f, true)));
    const lists = await Promise.all(mine.map((f) => feedEpisodes(f.url).catch(() => [])));
    return lists.flat();
  }
  /** How many of `items` there are in each state, as the library counts a list. */
  function countsOf(items) {
    const counts = {};
    for (const ep of items) counts[ep.status] = (counts[ep.status] || 0) + 1;
    return { counts, total: items.length };
  }
  /** Does `ep` pass the transcription state in the address and the title typed in? */
  const asked = (ep) => (!filter || filter === NOT_TRANSCRIBED || ep.status === filter || (filter === "active" && ["downloading", "transcribing"].includes(ep.status)))
    && (!titleQuery || (ep.title || "").toLowerCase().includes(titleQuery.toLowerCase()));
  /** Whether this list is drawn as cards: the prototype, and not an audiobook's chapters (kept in the book's order). */
  function cardsShowing() {
    if (!feature("library_feed")) return false;
    const f = feedId ? feeds.find((x) => x.id === feedId) : null;
    return !(f && isAudiobookFeed(f.url));
  }

  // ----- Favourites (prototype favourites): what is marked with the heart, every kind together -----
  // Asked for by id (GET /episodes?ids=...), in the order they were marked (the one marked last first). Chips choose one
  // kind ("of" in the address, so Back undoes it); each card has its heart, to take it out here.
  const favOf = query.get("of") || "";
  let lessonsByUid = null; // a lesson's passage and tracks' uids -> the lesson, for opening a lesson from here
  async function lessonOf(ep) {
    if (!lessonsByUid) {
      lessonsByUid = new Map();
      try {
        for (const rec of Object.values(await lessonState())) {
          if (rec.gone) continue;
          for (const uid of [rec.passage, ...rec.tracks.map((tr) => tr.uid)]) if (uid) lessonsByUid.set(uid, rec);
        }
      } catch { /* no lessons */ }
    }
    return lessonsByUid.get(String(ep.uid || ep.id)) || null;
  }
  async function loadFavourites(append) {
    if (append) { // (Load more: the next cards of the same list)
      for (const ep of arranged.slice(drawn, drawn + CARD_PAGE)) listEl.append(await favCard(ep));
      drawn = Math.min(arranged.length, drawn + CARD_PAGE);
      $("#more").hidden = drawn >= arranged.length;
      return;
    }
    const ids = favouriteIds();
    const found = [];
    for (let i = 0; i < ids.length && i < 2000; i += 400) {
      const chunk = ids.slice(i, i + 400);
      const data = await api(`/episodes?${new URLSearchParams({ ids: chunk.join(","), limit: "500" })}`).catch(() => ({ items: [] }));
      found.push(...(data.items || []));
    }
    if (!root.isConnected) return;
    const rank = new Map(ids.map((id, i) => [id, i]));
    const all = found.filter((ep) => rank.has(String(ep.id)) && !(doors && isNetflix(ep) && !has("netflix"))).sort((a, b) => rank.get(String(a.id)) - rank.get(String(b.id)));
    const kindOf = (ep) => (ep.feed_url === LESSONS_FEED ? "lessons" : KIND_OF_ICON[kindIcon(ep)] || "podcasts");
    const q = titleQuery.toLowerCase();
    arranged = all.filter((ep) => (!favOf || kindOf(ep) === favOf) && (!q || (ep.title || "").toLowerCase().includes(q)));
    drawn = 0;
    watchedNow = watchedIds();
    progressNow = null;
    reusable = new Map();
    listed = new Map(all.map((ep) => [String(ep.id), ep.status]));
    listEl.innerHTML = "";
    listEl.classList.add("yt-feed");
    root.classList.add("cards-kind");
    $("#lib-filter").hidden = true;
    renderTabs({});
    updateSelection();
    showListEmpty(false);
    // The chips: All, then each kind there are favourites of, in the Library's order, with how many.
    const box = $("#lib-chips");
    box.innerHTML = "";
    const counts = new Map();
    for (const ep of all) counts.set(kindOf(ep), (counts.get(kindOf(ep)) || 0) + 1);
    const go = (of) => { location.hash = `#/library?${new URLSearchParams(of ? { show: "favourites", of } : { show: "favourites" })}`; };
    const chip = (label, n, on, of) => {
      const b = h(`<button type="button" class="lc-chip${on ? " on" : ""}" aria-pressed="${on}"><span class="l"></span> <span class="n"></span></button>`);
      b.querySelector(".l").textContent = label;
      b.querySelector(".n").textContent = String(n);
      b.onclick = () => go(on ? "" : of);
      return b;
    };
    const group = h(`<div class="lc-group" role="group"></div>`);
    group.setAttribute("aria-label", t("Show only"));
    group.append(chip(t("All"), all.length, !favOf, ""));
    for (const k of KINDS) if (counts.has(k.key) && (!doors || has(k.key))) group.append(chip(t(k.label), counts.get(k.key), favOf === k.key, k.key));
    box.append(group);
    box.hidden = counts.size < 2 && !favOf; // (one kind only: nothing to choose between)
    if (!all.length) {
      listEl.append(h(`<div class="lib-empty">
        <span class="le-icon">${icon("heart", 34)}</span>
        <h2 class="le-title">No favourites yet</h2>
        <p class="le-text">Tap the heart at the top of anything you play or read, and it is kept here: reels, videos, podcasts, books, Movies/TV, webpages and your own files.</p>
      </div>`));
      if (doors) listEl.querySelector(".le-text").textContent = t("Tap the heart at the top of anything you play or read, and it is kept here.");
      $("#more").hidden = true;
      return;
    }
    if (!arranged.length) listEl.append(h(`<div class="empty">No favourites match this filter.</div>`));
    for (const ep of arranged.slice(0, CARD_PAGE)) listEl.append(await favCard(ep));
    drawn = Math.min(arranged.length, CARD_PAGE);
    $("#more").hidden = drawn >= arranged.length;
    if (!stopPreviews && !doors) stopPreviews = scrollPreviews(listEl);
  }
  /** A favourite's card: the Library's own card, with "Take out of favourites" in place of Delete (removeButton); a
   *  lesson's opens the lesson (My files). */
  async function favCard(ep) {
    const row = card(ep);
    if (ep.feed_url === LESSONS_FEED) {
      const rec = await lessonOf(ep);
      if (rec) for (const a of row.querySelectorAll('a[href^="#/episode/"]')) a.href = `#/library?${new URLSearchParams({ show: "lessons", lesson: rec.id })}`;
    }
    return row;
  }
  // A heart tapped here, or a mark from another device: the list is drawn again (soon, once).
  let favTimer = 0;
  const onFavs = () => { if (kind !== "favourites") return; clearTimeout(favTimer); favTimer = setTimeout(() => loadEpisodes(), 300); };
  window.addEventListener(FAV_EVENT, onFavs);

  // ----- My files with folders (prototype my_files_folders): the learner's own videos, audio and lessons -----
  // One list, the thing added last first, with chips for one kind (the owner's picks: folders at the top of the list,
  // things mixed). At the top level the folders and what is in no folder; ?folder=<id> shows only that folder's things.
  const fileFolder = query.get("folder") || "";
  const filesHref = (folder = "", lesson = "") => `#/library?${new URLSearchParams({ show: "lessons", ...(folder ? { folder } : {}), ...(lesson ? { lesson } : {}) })}`;
  const FILE_KINDS = [["videos", "My videos"], ["audio", "My audio"], ["lessons", "Lessons"]];
  /** Every episode of a built-in list (none if it isn't there yet). */
  async function feedEpisodes(url) {
    const f = feeds.find((x) => x.url === url);
    if (!f) return [];
    const out = [];
    const params = new URLSearchParams({ feed_id: f.id, limit: "500" });
    for (let at = 0; at < 5000; at += 500) {
      params.set("offset", String(at));
      const data = await api(`/episodes?${params}`);
      out.push(...data.items);
      if (!data.items.length || out.length >= data.total) break;
    }
    return out;
  }
  let filesTurn = 0; // (only the newest load draws: an older one still on its way is dropped)
  async function loadMyFiles(append) {
    if (append) {
      for (const it of arranged.slice(drawn, drawn + CARD_PAGE)) listEl.append(fileCard(it));
      drawn = Math.min(arranged.length, drawn + CARD_PAGE);
      $("#more").hidden = drawn >= arranged.length;
      return;
    }
    const turn = ++filesTurn;
    const [vids, auds, lessonEps, lessons, folderState] = await Promise.all([feedEpisodes(VIDEOS_FEED), feedEpisodes(AUDIO_FEED),
      feedEpisodes(LESSONS_FEED), lessonState().catch(() => ({})), readFolders()]);
    // (not root.isConnected: moving around inside the Library, the next page is built off the screen, app.js route())
    if (turn !== filesTurn) return;
    // A lesson is shown by its passage's card (or its first track's), and opens as a lesson.
    const byUid = new Map(lessonEps.map((ep) => [String(ep.uid || ep.id), ep]));
    const items = [
      ...vids.map((ep) => ({ ep, key: itemKey(ep), kind: "videos", at: addedAt(ep) })),
      ...auds.map((ep) => ({ ep, key: itemKey(ep), kind: "audio", at: addedAt(ep) })),
      ...liveLessons(lessons, courseLang).map((rec) => ({ rec, key: lessonKey(rec.id), kind: "lessons", at: rec.made,
        ep: byUid.get(rec.passage) || rec.tracks.map((tr) => byUid.get(tr.uid)).find(Boolean) || null })),
    ];
    for (const it of items) it.folder = folderOf(folderState, it.key);
    const folders = liveFolders(folderState, courseLang);
    const open = folders.some((f) => f.id === fileFolder) ? fileFolder : "";
    const counts = countByFolder(folderState, items, (it) => it.key);
    // The top: the folders (or the open folder's heading), and My audio's Listen button.
    const head = $("#lib-head");
    head.innerHTML = "";
    const top = filesHead({ state: folderState, counts, folder: open, lang: courseLang, hrefOf: (id) => filesHref(id), onChange: () => loadEpisodes(),
      onPaste: (file) => addFilesHere([file]) }); // (prototype paste_text: the text as a .txt file, like one chosen with +)
    const rec = listenRow();
    if (rec) top.querySelector(".meta").append(rec);
    head.append(top);
    // The things at this level, one kind at a time with the chips (?of=videos|audio|lessons), in the order chosen for
    // the folders too (the owner's pick 10): A to Z by title, otherwise the newest at the top.
    const titleOf = (it) => (it.rec ? it.rec.title : (it.ep && it.ep.title) || "");
    const byTitle = sortOf(folderState) === "az";
    const here = items.filter((it) => it.folder === open).sort((a, b) => (byTitle && nameOrder(titleOf(a), titleOf(b))) || b.at - a.at);
    const q = titleQuery.toLowerCase();
    arranged = here.filter((it) => (!favOf || it.kind === favOf) && (!q || titleOf(it).toLowerCase().includes(q)));
    drawn = 0;
    watchedNow = watchedIds();
    progressNow = null;
    reusable = new Map();
    listed = new Map(here.filter((it) => it.ep).map((it) => [String(it.ep.id), it.ep.status]));
    listEl.innerHTML = "";
    listEl.classList.add("yt-feed");
    root.classList.add("cards-kind");
    $("#lib-filter").hidden = true;
    renderTabs({});
    updateSelection();
    showListEmpty(false);
    const box = $("#lib-chips");
    box.innerHTML = "";
    const n = new Map();
    for (const it of here) n.set(it.kind, (n.get(it.kind) || 0) + 1);
    const go = (of) => { location.hash = `#/library?${new URLSearchParams({ show: "lessons", ...(open ? { folder: open } : {}), ...(of ? { of } : {}) })}`; };
    const chip = (label, count, on, of) => {
      const b = h(`<button type="button" class="lc-chip${on ? " on" : ""}" aria-pressed="${on}"><span class="l"></span> <span class="n"></span></button>`);
      b.querySelector(".l").textContent = label;
      b.querySelector(".n").textContent = String(count);
      b.onclick = () => go(on ? "" : of);
      return b;
    };
    const group = h(`<div class="lc-group" role="group"></div>`);
    group.setAttribute("aria-label", t("Show only"));
    group.append(chip(t("All"), here.length, !favOf, ""));
    for (const [k, label] of FILE_KINDS) if (n.has(k)) group.append(chip(t(label), n.get(k), favOf === k, k));
    box.append(group);
    box.hidden = n.size < 2 && !favOf; // (one kind only: nothing to choose between)
    if (!here.length) {
      if (open && !liveFolders(folderState, courseLang, open).length) listEl.append(h(`<div class="empty">Nothing in this folder yet. Add something with the + button, or use Move on anything in My files.</div>`));
      else if (!items.length && !folders.length) { // (folders of their own but nothing in them yet: the folders show)
        listEl.append(emptyState({ key: "files", icon: "list", empty: "Add videos, audio and lesson files of your own with the + button below." }));
        showListEmpty(true);
      }
      $("#more").hidden = true;
      return;
    }
    if (!arranged.length) listEl.append(h(`<div class="empty">Nothing here matches this filter.</div>`));
    for (const it of arranged.slice(0, CARD_PAGE)) listEl.append(fileCard(it));
    drawn = Math.min(arranged.length, CARD_PAGE);
    $("#more").hidden = drawn >= arranged.length;
    if (!stopPreviews && !doors) stopPreviews = scrollPreviews(listEl);
  }
  /** A card in My files: the Library's own card, with Move; a lesson's opens the lesson and is removed as a lesson. */
  function fileCard(it) {
    if (!it.ep) { // (a lesson whose passage and tracks aren't on this device yet: a plain row)
      const row = h(`<a class="lsn-row" href="${filesHref(fileFolder, it.rec.id)}"><span class="lsn-row-ico">${icon("list", 22)}</span>
        <span class="lsn-row-text"><strong></strong></span></a>`);
      row.querySelector("strong").textContent = it.rec.title;
      return row;
    }
    const row = card(it.ep);
    row._file = it;
    fileDrag(row, { key: it.key, from: it.folder, title: it.rec ? it.rec.title : it.ep.title }); // (onto a folder: the owner's pick 11)
    if (it.rec) {
      for (const a of row.querySelectorAll('a[href^="#/episode/"]')) a.href = filesHref(fileFolder, it.rec.id);
      const a = row.querySelector(".title a");
      if (a) a.textContent = it.rec.title;
      row.querySelector(".sel").hidden = true; // (Delete selected is for episodes: a lesson is removed as a whole)
    }
    renderStatus(row);
    return row;
  }
  /** The hold menu's own entries: Move to a folder (My files); as doors, also what a row there has no room for: Test (once
   *  there are words to ask about), a video's channel, and Cancel where the row's button is "Write it here". */
  const doorActions = (ep) => [
    ...(feature("content_test") && ep.status === "done" && !isNetflix(ep) ? [{ label: t("Test yourself on this"), icon: "target", run: () => openContentTest(ep) }] : []),
    ...(isYouTube(ep) && ep.description && ep.description !== channel ? [{ label: t("More from this channel"), icon: "video", run: () => { location.hash = channelHref("#/library?show=youtube", ep.description); } }] : []),
    ...(canWriteHere(ep) ? [{ label: t("Cancel"), icon: "close", run: () => stopWriting(ep) }] : []),
  ];
  const moreActions = (row) => [...(doors ? doorActions(row._ep) : []),
    ...(row._file ? [{ label: t("Move to a folder"), icon: "folder", run: () => moveFile(row._file) }] : [])];
  async function moveFile(it) {
    await openMoveSheet(it.key, it.rec ? it.rec.title : it.ep.title, courseLang, it.folder);
    loadEpisodes();
  }
  async function removeFileLesson(rec) {
    if (!(await confirmBox(t("Remove {0}?", rec.title), rec.from ? t("It's removed from this device and your others. Your teacher keeps what you handed in.")
      : t("Its passage, questions, answers and own audio files are removed from this device and your others."), { ok: t("Remove"), danger: true }))) return;
    try { await removeLesson(rec); } catch (e) { toast(e.message, { error: true }); }
    scheduleReload();
  }
  /** Something of the learner's own was just added (a file, a recording): in My files it is put in the folder open, and
   *  stays in sight. False where My files isn't the list showing (the caller goes to its own list). */
  async function keptInMyFiles(ep) {
    if (!(kind === "lessons" && filesList)) return false;
    if (fileFolder) await moveTo(itemKey(ep), fileFolder).catch(() => {});
    return true;
  }
  /** Files for My files (the + button's choices, or dropped): a lesson if there is a PDF, Word or text file among them
   *  (its MP3s with it), otherwise each video or audio file of its own, one after another. */
  async function addFilesHere(files) {
    if (files.some(isLessonInput)) {
      await importLessonFiles(files, { onDone: async (rec) => {
        if (fileFolder) await moveTo(lessonKey(rec.id), fileFolder).catch(() => {});
        location.hash = filesHref(fileFolder, rec.id);
      } });
      return;
    }
    for (const file of files) if (/^(video|audio)\//.test(file.type || "") || isAudioFileName(file.name) || /\.(mkv|mp4|mov|webm|m4v)$/i.test(file.name)) await addOwnFile(file);
  }
  // A folder made, renamed or deleted, or something moved (here, or from another device on a phone): drawn again.
  let foldersTimer = 0;
  const onFolders = () => { if (!(kind === "lessons" && filesList)) return; clearTimeout(foldersTimer); foldersTimer = setTimeout(() => loadEpisodes(), 300); };
  window.addEventListener(FOLDERS_EVENT, onFolders);

  function showListEmpty(on) {
    $(".lib-main").classList.toggle("list-empty", on);
    markEmpty("list", on);
  }

  // ----- courses: Words or Grammar, for the language being learned -----
  // The kind says which (they were two tabs of Basics until 2026-11-28; the tab row is no longer shown). Each panel is
  // built the first time it shows.
  // Learning Arabic, with a dialect course published: a drop-down above the tabs picks Standard Arabic
  // (MSA, the default) or a dialect (coursedata.js varietiesOffered; the choice is kept on this device).
  // Each kind has its own Grammar and Basics courses ("ar-lev", "en-ar-lev"), in the same panels.
  let closeCourse = null, closeGrammar = null, grammarChoice = null, coursesAsked = false;
  let variety = "", basicsCourse = "";
  // Prototype "dli_words": a DLI deck chosen in the list picker in place of a Frequency list (dliwords.js), and the decks
  // there are ({ key, decks } or null). Words opens on the first deck in each visit (the owner: "be the default selected").
  let dliPick = null, dliWords = null;
  const DLI_PICK = `wordsList:${studyLanguage()}`; // (sessionStorage: the list chosen in this visit)
  const courseLang = studyLanguage();
  const showCourseTab = (tab) => {
    for (const b of root.querySelectorAll("#course-tabs [data-tab]")) {
      const on = b.dataset.tab === tab;
      b.classList.toggle("on", on);
      b.setAttribute("aria-selected", String(on));
    }
    $("#course").hidden = tab !== "basics";
    $("#grammar").hidden = tab !== "grammar";
    if (tab === "basics" && !closeCourse) {
      closeCourse = dliPick ? coursePanel($("#course"), courseLang, { course: dliCourseId(dliPick), source: deckSource(dliPick, courseLang, dliWords.key) })
        : coursePanel($("#course"), courseLang, { course: basicsCourse, openNext: query.get("unit") === "next" });
    }
    if (tab === "grammar" && !closeGrammar && grammarChoice) closeGrammar = grammarPanel($("#grammar"), courseLang, grammarChoice);
  };
  for (const b of root.querySelectorAll("#course-tabs [data-tab]")) {
    b.onclick = () => {
      try { sessionStorage.setItem("courseTab", b.dataset.tab); } catch { /* storage off */ }
      showCourseTab(b.dataset.tab);
    };
  }
  // ----- conversation: speaking practice (components/conversepanel.js), built the first time it shows -----
  let closeConverse = null;
  // ----- lessons: lesson bundles (components/lessonpanel.js), built the first time they show -----
  let closeLessons = null;
  function showLessons() {
    $("#lib-lessons").hidden = false;
    if (!closeLessons) {
      closeLessons = lessonPanel($("#lib-lessons"), courseLang, { openId: query.get("lesson") || "",
        onBack: myFiles() ? () => { location.hash = filesHref(fileFolder); } : null });
    }
  }
  /** My files as a list (prototype my_files_folders): only "From your teachers" comes from the lessons panel, above it. */
  function showTeachersLessons() {
    $("#lib-lessons").hidden = false;
    if (!closeLessons) closeLessons = lessonPanel($("#lib-lessons"), courseLang, { assignedOnly: true, onOpen: (rec) => { location.hash = filesHref(fileFolder, rec.id); } });
  }
  // ----- the Classroom a DLI teacher and their students share (components/classroompanel.js, prototype "classroom") -----
  let closeClassroom = null;
  // ----- Home: the bubble map (components/homemap.js, prototype "library_home") -----
  let closeHome = null;
  async function showHome() {
    $("#lib-home").hidden = false;
    if (doors) {
      let variety = "";
      try { variety = courseLang === "ar" ? localStorage.getItem(VARIETY_KEY) || "" : ""; } catch { /* storage off */ }
      await doorsPage($("#lib-home"), { doors: doorsFor(has), nameOf: (k) => t(KINDS.find((x) => x.key === k).label), lang: courseLang, variety,
        dli: dliShown(courseLang), movies: has("netflix") });
      return;
    }
    const kinds = KINDS.filter((k) => k.key !== "home" && (!k.when || k.when()))
      .map((k) => ({ key: k.key, label: k.label, icon: k.icon, href: hrefOf(k) }));
    // Movies/TV's bubble counts Prime Video's titles too, from the words saved there (its titles aren't kept in the
    // Library: the light way, primevideo.js; libraryhome.js primeUse).
    const cards = kinds.some((k) => k.key === "netflix") && feature("prime_video") ? await api("/vocab").catch(() => []) : [];
    if (!root.isConnected) return;
    // The plum ring: only while something is missing on this device (libraryhome.js ringOf), from the app's own checks.
    let aiKey = false;
    try { aiKey = !!definerConfig().key; } catch { /* no settings yet */ } // (both versions of define-service.js have it)
    const stt = sttConfig((state.status && state.status.settings) || {});
    const netflix = await netflixSupport().catch(() => null);
    if (!root.isConnected) return;
    const rings = {};
    for (const k of kinds) { const r = ringOf(k.key, { platform, aiKey, stt, netflix }); if (r) rings[k.key] = r; }
    if (closeHome) closeHome();
    // What was played or read last and isn't finished (moved here from Home: components/continuecard.js), on the
    // map's own stage (the owner: it must "mesh well" with the map; components/homemap.js).
    const going = await inProgress(3).catch(() => []);
    if (!root.isConnected) return;
    const resume = going.map((it) => ({ ...it, href: `#/episode/${it.id}`, left: leftLabel(it), frac: fraction(it), section: sectionOf(it) }));
    const box = $("#lib-home");
    box.innerHTML = `<div class="lh-mapbox"></div>`;
    // Sized by what is done in each section lately (the owner, 2026-11-29: "what you interact with the most, not
    // necessarily what has the most content"): its share of the time spent over the last week, or further back until
    // that takes in three days with use (libraryhome.js recentTime). Too little counted yet (a new learner, or
    // since this came in): by what is in each, as before, with no percentages.
    const lately = recentTime(sectionLog(), courseLang);
    const spent = Object.fromEntries(kinds.map((k) => [k.key, lately.seconds[k.key] || 0]));
    const byTime = Object.values(spent).reduce((a, b) => a + b, 0) >= ENOUGH_TIME;
    closeHome = homeMap(box.querySelector(".lh-mapbox"), { kinds, uses: byTime ? spent : homeUsage(cards), shares: byTime ? sharesOf(spent) : null,
      days: localDay() - lately.from + 1, rings, lang: courseLang, resume });
  }
  /** How much each kind is used, from what this device knows: the things kept in each (episodes, books, pages…), the
   *  ones opened in the last RECENT_DAYS (progress.js, matched to their feed by its title), the grammar lessons finished
   *  and the conversations had. (libraryhome.js usage weighs them.) */
  /** The kind a feed's things are in (its bubble on the Home map). */
  const kindOfFeed = (f, own = false) => {
    const k = isAudiobookFeed(f.url) ? "audiobooks" : isLocalFeed(f.url) ? (KINDS.find((x) => x.feed === f.url) || {}).key : "podcasts";
    return myFiles() && !own && (k === "videos" || k === "audio") ? "lessons" : k; // (with folders they are in My files' bubble)
  };
  /** The kind something in progress is in: its feed's (found by title, as progress.js keeps it), else by what it is. */
  function sectionOf(item) {
    const f = feeds.find((x) => x.title === item.sub);
    return (f && kindOfFeed(f)) || (item.kind === "page" ? "pages" : item.kind === "video" ? "youtube" : "podcasts");
  }
  function homeUsage(cards = []) {
    const items = {}, recent = {};
    const add = (to, k, n = 1) => { if (k) to[k] = (to[k] || 0) + n; };
    const prime = primeUse(cards); // (Movies/TV: Prime Video's titles, from the words saved there; they aren't in the Library)
    add(items, "netflix", prime.items); add(recent, "netflix", prime.recent);
    for (const f of feeds) add(items, kindOfFeed(f), f.episode_count || 0);
    if (feature("favourites")) add(items, "favourites", favouriteIds().length);
    const since = Date.now() - RECENT_DAYS * 86400000;
    for (const p of allProgress()) {
      if (!p.ts || p.ts < since) continue;
      const f = feeds.find((x) => x.title === p.sub);
      add(recent, f ? kindOfFeed(f) : p.kind === "page" ? "pages" : "");
    }
    try { add(recent, "grammar", Object.keys(cleanProgress((state.status && state.status.settings || {}).grammar_progress)).length); } catch { /* none */ }
    try {
      const done = JSON.parse(localStorage.getItem("converseDone") || "{}");
      add(recent, "conversation", Object.values(done).reduce((s, d) => s + (Number(d && d.times) || 1), 0));
    } catch { /* storage off */ }
    return usage(items, recent);
  }
  /** Where a kind's entry in the list goes (its own address, or its built-in list's feed). */
  function hrefOf(k) {
    const own = k.feed ? feeds.find((x) => x.url === k.feed) : null;
    return k.href ? k.href : own ? `#/feed/${own.id}` : `#/library?show=${k.key}`;
  }
  // ----- DLI: a DLI student's material for the language being learned (components/dlipanel.js) -----
  let closeDli = null;
  function showDli() {
    $("#lib-dli").hidden = false;
    if (!closeDli) closeDli = dliPanel($("#lib-dli"), courseLang);
  }
  function showClassroom() {
    $("#lib-classroom").hidden = false;
    if (!closeClassroom) closeClassroom = classroomPanel($("#lib-classroom"), courseLang);
  }
  function showConversation() {
    $("#lib-converse").hidden = false;
    if (!closeConverse) closeConverse = conversePanel($("#lib-converse"), courseLang);
  }
  function showCourses() {
    $("#lib-courses").hidden = false;
    if (coursesAsked) return;
    coursesAsked = true;
    Promise.all([courseIndex(), grammarIndex(), kind === "grammar" ? null : dliWordsFor(courseLang)]).then(([courses, grammar, decks]) => {
      if (!root.isConnected) return;
      const offered = varietiesShown(courseLang, courses, grammar, dliStudent()); // (the games' "Find new cards" keeps the same rule: wordlistrule.js)
      dliWords = decks;
      if (dliWords) { pickList(courses, grammar, offered); return; }
      if (dliStudent() && !offered.length) { // (no dialect published: nothing in Words or Grammar for a DLI student)
        const note = $("#no-courses");
        note.hidden = false;
        note.textContent = kind === "grammar" ? "There are no grammar lessons for this language yet." : "There is no word list for this language yet.";
        return;
      }
      const pick = $("#variety-pick");
      pick.innerHTML = offered.map((v) => `<option value="${esc(v.id)}">${esc(v.name)}</option>`).join("");
      $("#course-variety").hidden = !offered.length;
      let kept = "";
      try { kept = localStorage.getItem(VARIETY_KEY) || ""; } catch { /* storage off */ }
      variety = varietyChoice(offered, kept);
      pick.value = variety;
      pick.onchange = () => {
        variety = varietyChoice(offered, pick.value);
        try { localStorage.setItem(VARIETY_KEY, variety); } catch { /* storage off */ }
        openCourses(courses, grammar);
      };
      openCourses(courses, grammar);
    });
  }
  /**
   * Words for a DLI student (prototype "dli_words"): one picker for the list shown, the DLI decks first, chosen when Words
   * opens, then, under a labelled divider, the Frequency words (each kind of Arabic for Arabic). A native drop-down with
   * its groups: the divider and its label are the group's heading.
   */
  function pickList(courses, grammar, offered) {
    const pick = $("#variety-pick");
    const deckOpts = dliWords.decks.map((d) => `<option value="dli:${esc(d.id)}" translate="no">${esc(d.title)}</option>`).join("");
    const freqOpts = (offered.length ? offered : [{ id: "", name: t("Frequency words") }])
      .map((v) => `<option value="${esc(v.id)}">${esc(v.name)}</option>`).join("");
    pick.innerHTML = `<optgroup label="${esc(t("DLI decks"))}">${deckOpts}</optgroup><optgroup label="${esc(t("Frequency words"))}">${freqOpts}</optgroup>`;
    pick.setAttribute("aria-label", t("Which word list"));
    $("#course-variety span").textContent = t("Word list");
    $("#course-variety").hidden = false;
    let kept = null; // (nothing chosen yet in this visit: the first deck)
    try { kept = sessionStorage.getItem(DLI_PICK); } catch { /* storage off */ }
    // (a list asked for by the address, ?list=dli:ar-basic: Vocab's DLI tip, components/dlitips.js)
    const asked = query.get("list");
    if (asked && [...pick.options].some((o) => o.value === asked)) {
      kept = asked;
      try { sessionStorage.setItem(DLI_PICK, asked); } catch { /* storage off */ }
    }
    const valid = kept !== null && [...pick.options].some((o) => o.value === kept);
    const choose = (value) => {
      const id = value.startsWith("dli:") ? value.slice(4) : null;
      dliPick = id ? dliWords.decks.find((d) => d.id === id) || null : null;
      if (!id) {
        let was = "";
        try { was = localStorage.getItem(VARIETY_KEY) || ""; } catch { /* storage off */ }
        variety = varietyChoice(offered, offered.some((v) => v.id === value) ? value : was);
      }
      pick.value = dliPick ? `dli:${dliPick.id}` : (offered.length ? variety : "");
      wordsTip($("#dli-words-tip"), dliPick); // (prototype dli_vocab_tip: how a unit's words are taken, on the Basic Course)
    };
    choose(valid ? kept : `dli:${dliWords.decks[0].id}`);
    pick.onchange = () => {
      choose(pick.value);
      try { sessionStorage.setItem(DLI_PICK, pick.value); } catch { /* storage off */ }
      if (!dliPick && offered.length) { try { localStorage.setItem(VARIETY_KEY, variety); } catch { /* storage off */ } }
      openCourses(courses, grammar);
    };
    openCourses(courses, grammar);
  }

  /** Words or Grammar (the kind showing) for the kind of Arabic chosen (or the language learned). */
  async function openCourses(courses, grammar) {
    if (closeCourse) closeCourse();
    if (closeGrammar) closeGrammar();
    closeCourse = closeGrammar = null;
    $("#course").innerHTML = "";
    $("#grammar").innerHTML = "";
    $("#course").hidden = $("#grammar").hidden = true;
    const want = variety;
    basicsCourse = basicsId(courseLang, variety);
    if (dliPick && kind !== "grammar") { showCourseTab("basics"); return; } // (a DLI deck: dliwords.js)
    const basics = !!(courses && courses.courses && courses.courses[basicsCourse]);
    const choice = await grammarFor(courseLang, variety, grammar).catch(() => null);
    if (!root.isConnected || want !== variety) return; // (another kind was picked meanwhile)
    grammarChoice = choice;
    const note = $("#no-courses");
    note.hidden = !!(basics || choice);
    if (!basics && !choice) {
      $("#course-tabs").hidden = true;
      note.textContent = kind === "grammar" ? "There are no grammar lessons for this language yet." : "There is no word list for this language yet.";
      return;
    }
    root.querySelector('#course-tabs [data-tab="basics"]').hidden = !basics;
    // (its name is "Frequency words" whatever the list's length, a dialect's 300 too: the owner, 2026-11-27)
    root.querySelector('#course-tabs [data-tab="grammar"]').hidden = !choice;
    $("#course-tabs").hidden = false;
    const tab = kind === "grammar" ? "grammar" : "basics";
    $("#course-tabs").hidden = true; // (Words and Grammar are kinds of their own now)
    if (tab === "grammar" ? !choice : !basics) {
      note.hidden = false;
      note.textContent = tab === "grammar" ? "There are no grammar lessons for this language yet." : "There is no word list for this language yet.";
      return;
    }
    showCourseTab(tab);
  }

  // ----- wiring -----
  $("#refresh").onclick = async (e) => {
    const button = e.currentTarget;
    const label = button.innerHTML;
    button.disabled = true;
    if (!phone) button.textContent = "Refreshing…"; // the phone's is an icon on its own
    try {
      const r = await api(feedId ? `/feeds/refresh?feed_id=${feedId}` : "/feeds/refresh", { method: "POST" });
      const found = r.new_episodes ? `${r.new_episodes} new episode(s).` : "No new episodes.";
      toast(r.already_running ? "Already refreshing…" : r.synced ? `${found} Synced with Google Drive.` : found);
      await loadFeeds();
      await loadEpisodes();
    } catch (err) {
      toast(err.message, { error: true });
    } finally {
      button.disabled = false;
      button.innerHTML = label;
    }
  };
  $("#select-all").onchange = (e) => {
    listEl.querySelectorAll(".ep").forEach((row) => {
      const cb = row.querySelector(".sel");
      cb.checked = e.target.checked;
      e.target.checked ? selected.add(row._ep.id) : selected.delete(row._ep.id);
    });
    updateSelection();
  };
  $("#transcribe-selected").onclick = async () => {
    await transcribe([...selected]);
    selected.clear();
    $("#select-all").checked = false;
    listEl.querySelectorAll(".sel").forEach((cb) => (cb.checked = false));
    updateSelection();
  };
  $("#delete-selected").onclick = async (e) => {
    const n = selected.size;
    if (!n) return;
    const ask = n === 1 ? t("Delete this episode?") : t("Delete these {0} episodes?", n);
    const more = n === 1
      ? "This removes it from Content on every device, together with the audio and transcript. A deleted podcast episode does not come back when the podcast is refreshed. Saved vocab is kept. This can't be undone."
      : "This removes them from Content on every device, together with the audio and transcript. A deleted podcast episode does not come back when the podcast is refreshed. Saved vocab is kept. This can't be undone.";
    if (!(await confirmBox(ask, more, { ok: "Delete", danger: true }))) return;
    e.target.disabled = true;
    try {
      const r = await api("/episodes/delete", { method: "POST", body: { ids: [...selected] } });
      toast(r.deleted === 1 ? "Deleted 1 episode." : `Deleted ${r.deleted} episodes.`);
      selected.clear();
      $("#select-all").checked = false;
      updateSelection();
      await loadFeeds();
      await loadEpisodes();
    } catch (err) {
      toast(err.message, { error: true });
    } finally {
      e.target.disabled = false;
    }
  };
  $("#watch-selected").onclick = () => {
    // In the order they are listed here (not the order they were ticked in).
    const ids = [...listEl.querySelectorAll(".ep")].map((row) => row._ep.id).filter((id) => selected.has(id));
    if (ids.length) location.hash = `#/reels/play?at=${ids[0]}&only=${ids.join(",")}`;
  };
  $("#more").onclick = () => loadEpisodes(true);
  $("#lib-filter").onclick = openFilter;
  // The + button: the way of adding that goes with the tab showing (a book on Books, a podcast on
  // Podcasts…), with every other way one tap back; on Courses, every way.
  $("#add-fab").onclick = () => {
    const sheet = (start) => openAddSheet({
      pickFile: (k) => $(k === "audio" ? "#audio-file" : "#video-file").click(),
      addAudiobookFiles: addBookFiles,
      start,
      ...(isDoorAll(kind) ? { only: doorOf(kind).ways } : {}),
      link: kind === "watch" && feature("yt_gemini_key_web") ? wireLink : null,
    });
    // (My files: straight to the device's file picker, any of the learner's own files; the owner's pick 4, 2026-12-04)
    if (kind === "lessons" && filesList) { $("#my-files-pick").click(); return; }
    sheet(WAY_FOR_KIND[kind] || "");
  };
  /** Show the upload bar's progress: `frac` of the file being sent, `name` (and "2/10" for a book's files). */
  const showUpload = (name, frac) => {
    $("#upload-status").hidden = false;
    $("#upload-name").textContent = name;
    $("#upload-pct").textContent = `${Math.round(frac * 100)}%`;
    $("#upload-bar").style.width = `${frac * 100}%`;
  };
  /**
   * Add audiobook files of the learner's own as one book: its chapters are the files, in file-name order;
   * only the first is transcribed now (the player transcribes each next chapter as the learner gets to it).
   * Audible's copy-protected files are refused with a word on why; anything not audio is left out.
   */
  async function addBookFiles(picked) {
    if (picked.some((f) => isAudibleFile(f.name))) toast(AUDIBLE_MESSAGE); // (plain: something the learner can put right)
    const files = inNameOrder(picked.filter((f) => !isAudibleFile(f.name) && (isAudioFileName(f.name) || (f.type || "").startsWith("audio/"))));
    if (!files.length) {
      if (!picked.some((f) => isAudibleFile(f.name))) toast("Choose audio files (MP3, M4B, M4A, AAC, OGG, Opus, FLAC, WAV…).", { error: true });
      return;
    }
    const title = await askBookTitle(guessBookTitle(files.map((f) => f.name)), files.length);
    if (title === null) return;
    const key = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
    const btn = $("#add-fab");
    btn.disabled = true;
    let first = null;
    try {
      for (const [i, file] of files.entries()) {
        const name = files.length > 1 ? `${i + 1}/${files.length} · ${file.name}` : file.name;
        showUpload(name, 0);
        const ep = await uploadVideo(file, (frac) => showUpload(name, frac), { book: { key, title }, transcribe: i === 0 });
        if (!first) first = ep;
      }
      toast(first.here === false || /computer/i.test(first.note || "")
        ? `Added “${title}”. Your computer will transcribe its first chapter the next time it syncs.`
        : `Added “${title}”. Its first chapter is being transcribed now.`);
      location.hash = `#/feed/${first.feed_id}`;
      scheduleReload();
    } catch (err) {
      toast(err.message, { error: true });
      if (first) location.hash = `#/feed/${first.feed_id}`; // (the chapters sent so far are there)
    } finally {
      btn.disabled = false;
      $("#upload-status").hidden = true;
    }
  }
  // My files' lesson choice (prototype my_files_folders): a teacher's PDF or Word file with its MP3s (addFilesHere).
  $("#lesson-files").onchange = (e) => {
    const files = [...e.target.files];
    e.target.value = "";
    if (files.length) addFilesHere(files);
  };
  // My files' + button (prototype my_files_folders): videos, audio and lesson files picked together, sorted out the
  // same way as files dropped on My files (addFilesHere).
  $("#my-files-pick").onchange = (e) => {
    const files = [...e.target.files];
    e.target.value = "";
    if (files.length) addFilesHere(files);
  };
  // Video and audio files are added the same way; the file's type decides where it goes.
  $("#video-file").onchange = $("#audio-file").onchange = (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (file) addOwnFile(file);
  };
  /** Add one video or audio file of the learner's own (chosen with the + button, or dropped on My videos or My audio). */
  async function addOwnFile(file) {
    const btn = $("#add-fab");
    if (isAudibleFile(file.name)) { toast(AUDIBLE_MESSAGE); return; } // (copy-protected: never opened)
    const box = $("#upload-status");
    btn.disabled = true;
    box.hidden = false;
    $("#upload-name").textContent = file.name;
    // (prototype video_convert: a phone's HEVC video is first made into a copy computers play, which can be stopped)
    const stopper = new AbortController();
    const cancel = $("#upload-cancel");
    cancel.onclick = () => { cancel.disabled = true; stopper.abort(); };
    const paint = (frac, stage) => {
      const pct = Math.round(frac * 100);
      cancel.hidden = stage !== "convert";
      $("#upload-pct").textContent = stage === "convert" ? t("Making a copy computers can play: {0}%", pct) : `${pct}%`;
      $("#upload-bar").style.width = `${frac * 100}%`;
    };
    paint(0);
    try {
      const ep = await uploadVideo(file, paint, { signal: stopper.signal });
      toast(`Added “${ep.title}”. ${ep.note || "It's being transcribed now."}`);
      if (ep.kept) keptBox(ep.kept); // (too long for a toast, which shows for a second)
      if (await keptInMyFiles(ep)) scheduleReload();
      else { location.hash = `#/feed/${ep.feed_id}`; scheduleReload(); }
    } catch (err) {
      toast(err.message, { error: !err.cancelled });
    } finally {
      btn.disabled = false;
      box.hidden = true;
      cancel.hidden = true;
      cancel.disabled = false;
    }
  }
  /** Prototype video_convert: why a phone's HEVC video was added as it was, in a box with OK (it needs reading). */
  function keptBox(text) {
    const m = openModal({ title: t("Added as it was") });
    const p = h(`<p class="muted confirm-text"></p>`);
    p.textContent = text;
    const row = h(`<div class="confirm-buttons"><button type="button" class="primary">OK</button></div>`);
    row.firstElementChild.onclick = () => m.close();
    m.body.append(p, row);
    row.firstElementChild.focus();
  }
  // Files dropped on the tab showing (prototype drag_drop, filedrop.js): the same import as its + button, with the
  // same kinds of file. My files has its own (components/lessonpanel.js); other tabs take no files.
  const DROPS = {
    videos: { label: "Drop to add to My videos", hint: "A video file of your own: MP4, MKV, MOV, WebM…", accept: "video/*,.mkv",
      multiple: false, wrongKind: "That isn't a video file. Drop a video here, such as an MP4, MKV, MOV or WebM file.",
      onFiles: ([file]) => addOwnFile(file) },
    audio: { label: "Drop to add to My audio", hint: "A recording of your own: MP3, M4A, WAV, OGG, FLAC…", accept: AUDIO_FILE_ACCEPT,
      multiple: false, wrongKind: "That isn't an audio file. Drop a recording here, such as an MP3, M4A, WAV or OGG file.",
      onFiles: ([file]) => addOwnFile(file) },
    // (the audiobook import itself sorts the files: Audible's are refused with a word on why, others are left out)
    audiobooks: { label: "Drop to add an audiobook", hint: "Several files become one book, a chapter each, in file-name order.",
      accept: `${AUDIO_FILE_ACCEPT},.aa,.aax`, check: "some",
      wrongKind: "Those aren't audio files. Drop audiobook files here (MP3, M4B, M4A, AAC, OGG, Opus, FLAC, WAV…).",
      onFiles: (files) => addBookFiles(files) },
    books: { ...BOOK_DROP, onFiles: async ([file]) => (await import("./books.js")).addBook(file, studyLanguage()) },
  };
  // My files as a list (prototype my_files_folders): videos, audio and lesson files, into the folder open (addFilesHere).
  if (filesList) DROPS.lessons = { label: "Drop to add to My files", accept: myFilesAccept(), check: "some",
    hint: "Videos and audio of your own, or a lesson: a PDF or Word file with its MP3s.",
    wrongKind: "Drop videos, audio, or a lesson's PDF or Word file here.", onFiles: (files) => addFilesHere(files) };
  if (doors) Object.assign(DROPS, { watch: DROPS.videos, listen: DROPS.audio, read: DROPS.books }); // (a door's "All": its own-file kind)
  // (single files: one at a time, as the + button takes them)
  for (const d of Object.values(DROPS)) if (d.multiple === false && !d.many) d.many = "Drop one file at a time here.";
  // (the list beside the kinds, not the kinds themselves: a drop on My videos while My audio shows would mislead)
  const offDrop = dropZone($(".lib-main") || root, {
    active: () => !!DROPS[kind],
    label: () => (DROPS[kind] ? DROPS[kind].label : ""),
    hint: () => (DROPS[kind] ? DROPS[kind].hint : ""),
    get accept() { return DROPS[kind] ? DROPS[kind].accept : ""; },
    get multiple() { return DROPS[kind] ? DROPS[kind].multiple !== false : true; },
    get check() { return DROPS[kind] ? DROPS[kind].check || "all" : "all"; },
    get many() { return DROPS[kind] ? DROPS[kind].many : ""; },
    get wrongKind() { return DROPS[kind] ? DROPS[kind].wrongKind : ""; },
    onFiles: (files) => DROPS[kind].onFiles(files),
    say: toast,
  });
  let debounce;
  $("#title-filter").oninput = (e) => {
    clearTimeout(debounce);
    debounce = setTimeout(() => { titleQuery = e.target.value.trim(); loadEpisodes(); }, 250);
  };

  // Live status updates: patch rows in place.
  let reloadTimer;
  const scheduleReload = () => {
    clearTimeout(reloadTimer);
    reloadTimer = setTimeout(() => { loadFeeds(); loadEpisodes(); }, 400);
  };
  let countsTimer;
  const scheduleCounts = () => {
    if (kind === "favourites" || (kind === "lessons" && filesList)) { scheduleReload(); return; } // (its chips are its own: drawn with its list)
    clearTimeout(countsTimer);
    countsTimer = setTimeout(async () => {
      if (isDoorAll(kind)) countsNow = countsOf(await doorEpisodes()).counts; // (every section's, not only the podcasts')
      else {
        const params = new URLSearchParams({ limit: 1 });
        if (feedId) params.set("feed_id", feedId);
        else params.set("scope", "podcasts");
        countsNow = (await api(`/episodes?${params}`)).counts || {};
      }
      renderTabs(countsNow);
      if (!$("#lib-chips").hidden) paintChips();
      loadFeeds();
    }, 400);
  };
  // The last state heard of each episode not drawn here (another podcast's, or past the cards drawn so far). Every
  // progress tick of a transcription carries its state too: compared with nothing, each tick looked like a change and
  // redrew the whole list about once a second, every cover loading again (the owner, 2026-11-21: "thumbnails
  // flickering in podcasts").
  const lastStatus = new Map();
  const offEp = on("episode", (e) => {
    const row = listEl.querySelector(`.ep[data-id="${e.id}"]`);
    const id = String(e.id);
    const prev = row ? row._ep.status : lastStatus.has(id) ? lastStatus.get(id) : listed.get(id);
    if (e.status) lastStatus.set(id, e.status);
    if (row) {
      Object.assign(row._ep, e);
      renderStatus(row);
    }
    // Counts/filters only change on status transitions, not on progress ticks.
    if (e.status && e.status !== prev) {
      if (listed.has(id)) listed.set(id, e.status);
      // (what the list holds changes only with a filter on; new episodes come with a "feeds" event)
      if (filter) scheduleReload();
      else scheduleCounts();
    }
  });
  const offFeeds = on("feeds", scheduleReload);
  const offRe = on("reconnected", scheduleReload);

  await loadFeeds();
  await loadEpisodes();
  if (keepScroll !== null) { // came from a tap in a strip: stay where the reader was
    view.scrollTop = keepScroll;
    keepScroll = null;
  }
  firstVisitTour("library", root, doors ? [
    { target: ".dr-top", title: t("Carry on"), text: t("What you last played or read waits here. With nothing started yet, it is your next common word.") },
    { target: ".doors", title: t("What would you like to do?"),
      text: t("Learn has words and grammar. Watch, Listen and Read have your videos, podcasts, books and webpages. Speak is conversation practice. Your own files and favourites are below them.") },
    { target: '[data-door="class"].door', title: t("From your class"), text: t("What your teacher shares with you, and your course.") },
    { target: ".door-chips", title: t("One kind at a time"), text: t("Tap a name to see only that kind.") },
    { target: "#door-tools", title: t("Filter"), text: t("Show only some of the list, change its order, find a title, or tick several at once.") },
    { target: "#episodes .dr-state", title: t("Ready to read along?"),
      text: t("Ready means its words are here to read and tap. If it says Transcribe, press it and Tamkeen writes them down first.") },
    { target: "#episodes .yt-more", title: t("More options"), text: t("Test yourself, share, mark as finished, keep as a favourite, move or delete.") },
    { target: "#add-fab", title: t("Add"), text: t("Add something new to learn from.") },
    { target: ".top-more", anywhere: true, title: t("More"), text: t("Help and sync are in here.") },
  ] : [
    { target: "#feed-list", title: "What to show",
      text: "Switch between Words, Grammar, podcasts, YouTube videos, webpages, books, audiobooks, reels and your own videos." },
    { target: "#lib-courses", title: "Words and Grammar, for a start",
      text: "New to the language? Words teaches the most common words, 50 at a time, and Grammar has short lessons for making sentences of your own: enough to start on real podcasts, videos and books." },
    { target: "#podcast-list", title: "Your podcasts and channels", text: "Tap one to see only its episodes or videos." },
    { target: "#tabs", title: "Filter by progress",
      text: "Show everything, or only what's not started, waiting, being transcribed, done or failed. The numbers count each." },
    { target: "#episodes .ep", title: "An episode",
      text: "Transcribe writes down its words so you can read along and tap any word. Once done, Open plays it with its transcript." },
    { target: "#add-fab", title: "Add",
      text: "Add something to learn from. It opens on the kind of thing this tab shows, with every other kind one tap back." },
  ]);

  return () => {
    if (stopPreviews) stopPreviews();
    stopSection();
    for (const ev of TOUCH) view.removeEventListener(ev, touched, { capture: true });
    offDrop();
    offEp(); offFeeds(); offRe(); clearTimeout(reloadTimer); clearTimeout(countsTimer); window.removeEventListener("resize", aimHint);
    window.removeEventListener(FAV_EVENT, onFavs); clearTimeout(favTimer);
    window.removeEventListener(FOLDERS_EVENT, onFolders); clearTimeout(foldersTimer);
    if (closeCourse) closeCourse(); if (closeGrammar) closeGrammar(); if (closeDli) closeDli();
    if (closeConverse) closeConverse();
    if (closeLessons) closeLessons();
    if (closeClassroom) closeClassroom();
  };
}
