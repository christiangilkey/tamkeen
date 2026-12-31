// The Library's "+" button opens this: every way of adding something, in one clean sheet, so the
// Library itself only shows what is already there. Shared by the desktop app and the phone.
//
// Each way opens the flow it always had: a podcast's feed address (or Trending), YouTube in the
// app's own browser, the Web page screen (pages/websites.js, route #/sites: paste an address, your
// saved sites and news sites, all on one screen), a video or audio file of your own, Instagram
// reels, and audiobooks (components/audiobooksheet.js: your own files, and LibriVox's free books).

import { esc, h, platform, toast, openNetflix, openYouTube, netflixSupport } from "../app.js";
import { icon } from "../icons.js";
import { langInfo, studyLanguage } from "../languages.js";
import { extensionLink, extensionStore, storeButtonText, unavailableText } from "../netflix.js";
import { t, uiLanguage } from "../i18n.js";
import { COUNTRIES, chooseCountry, chosenCountry, handmadeOnly, searchAddress, setHandmadeOnly, topicAddress, topicsFor } from "../youtube-home.js";
import { openModal } from "./modal.js";
import { audiobookStep } from "./audiobooksheet.js";
import { addOnBox, onPhone } from "./addonlink.js";
import { primeNote } from "../primevideo.js";
import { disneyNote } from "../disneyplus.js";
import { feature } from "../prototype.js";
import { streamingPaused, wipBanner, wipTag } from "../streaming.js";

const WAYS = [
  { key: "podcast", label: "Podcast", icon: "podcast", text: "What's trending in your language, or search for a show by name or paste its feed address", step: true },
  { key: "youtube", label: "YouTube", icon: "video", text: "Pick a topic and watch with clickable captions", step: true },
  { key: "netflix", label: "Netflix", icon: "film", text: "Watch shows and films with their subtitles as words you can click", step: true },
  { key: "page", label: "Web page", icon: "page", text: "Import an article to read with clickable words", step: true },
  { key: "book", label: "Book", icon: "book", text: "A free classic, or your own EPUB, PDF, TXT, Kindle or Word file", step: true },
  { key: "audiobook", label: "Audiobook", icon: "audiobook", text: "Free audiobooks from LibriVox, or audiobook files of your own", step: true },
  { key: "reels", label: "Reels", icon: "reel", text: "Short Instagram videos to watch on your phone" },
  { key: "video", label: "Video file", icon: "videofile", text: "A video of your own, from this device" },
  { key: "audio", label: "Audio file", icon: "audio", text: "A recording of your own, from this device" },
];

/** A way's name in the sheet: Netflix's way covers Prime Video too, through the extension, so it is Movies/TV, as in the
 *  Library (the owner, 2026-11-28: "change the Netflix tab to movies/TV"). */
const labelOf = (w) => (w.key === "netflix" && feature("prime_video") ? "Movies/TV" : w.label);

/** Ways that are a screen of their own. Podcast opens Trending, which starts loading at once, with
 *  the feed-address box there too (the owner: it "should automatically start loading the trending in the
 *  language podcasts" and not put the learner straight into typing in the RSS box). */
const GO_TO = { page: "#/sites", reels: "#/reels", podcast: "#/discover" };

/** Ways that are a screen of their own only from their own tab's +. Books: straight to the free classics
 *  (pages/books.js), whose first button adds a book of your own (the owner: it "should automatically open up
 *  the free classics, but put the button to put your own book at the very top", only for the Books tab's +).
 *  Book chosen from the list of every way keeps its step with both. */
const TAB_GO_TO = { book: "#/books" };

/** The way to add that goes with each kind of thing the Library shows (its tabs on the left): the +
 * button opens straight on it (the owner: "it should just bring the add content page that corresponds
 * to the already selected content type tab"). Courses have none, so there it shows every way. */
export const WAY_FOR_KIND = {
  podcasts: "podcast", youtube: "youtube", netflix: "netflix", pages: "page", books: "book",
  audiobooks: "audiobook", reels: "reels", videos: "video", audio: "audio",
};

/**
 * Open the sheet. `pickFile("video" | "audio")` starts choosing a file of your own, and
 * `addAudiobookFiles(files)` adds chosen files as one audiobook (the Library handles the upload and
 * shows its progress). `start` (a WAYS key) opens straight on that way, with "All the ways to add" to
 * go back to the list; `only`: just these ways (a door's, prototype content_doors), and `link(form, opened)` puts a box
 * for a YouTube link above them; a way with no step of its own (a file, Reels, a web page) is gone straight to.
 */
export function openAddSheet({ pickFile, addAudiobookFiles, start = "", only = null, link = null }) {
  if (start === "video" || start === "audio") { pickFile(start); return; } // still inside the tap
  if (GO_TO[start] || TAB_GO_TO[start]) { location.hash = GO_TO[start] || TAB_GO_TO[start]; return; }
  const sheet = openModal({ title: "Add to your library" });
  const { body } = sheet;
  sheet.el.querySelector(".modal-box").classList.add("add-sheet");
  const lang = studyLanguage();
  const langName = langInfo(lang).name;

  function list() {
    sheet.setTitle("Add to your library");
    body.innerHTML = "";
    if (link) {
      const form = h(`<form class="yt-link" novalidate><input type="url" placeholder="Paste a YouTube link" aria-label="Paste a YouTube link" autocomplete="off" spellcheck="false" dir="ltr" enterkeyhint="go">
        <button type="submit">Open</button><p class="yt-link-bad" role="alert" hidden></p></form>`);
      link(form, () => sheet.close());
      body.append(form);
    }
    const box = h(`<div class="add-ways"></div>`);
    for (const w of only ? WAYS.filter((x) => only.includes(x.key)) : WAYS) {
      if (w.key === "netflix" && !feature("movies_tv")) continue; // (Movies/TV hidden but in prototype mode: "movies_tv")
      const b = h(`<button type="button" class="add-way" data-way="${w.key}">
        <span class="aw-ico">${icon(w.icon, 24)}</span>
        <span class="aw-text"><strong>${labelOf(w)}</strong><span>${esc(w.text)}</span></span>
        ${w.step ? `<span class="aw-go">${icon("chevron", 18)}</span>` : ""}</button>`);
      b.onclick = () => choose(w.key);
      if (w.key === "netflix" && streamingPaused()) { // (Movies/TV switched off while it is finished: streaming.js)
        b.disabled = true;
        b.querySelector("strong").append(" ", wipTag());
        const say = b.querySelector(".aw-text > span");
        say.textContent = t("Netflix, Prime Video and Disney+. Coming soon.");
        say.translate = false; // (already translated)
        b.querySelector(".aw-go")?.remove();
      }
      box.append(b);
    }
    body.append(box);
  }

  function choose(key) {
    if (key === "video" || key === "audio") {
      sheet.close();
      pickFile(key); // still inside the tap, so the phone lets the file chooser open
      return;
    }
    if (GO_TO[key]) { // a screen of its own: no step in between
      sheet.close();
      location.hash = GO_TO[key];
      return;
    }
    step(key);
  }

  /** One way's own small form, with a way back to the list. */
  function step(key) {
    const w = WAYS.find((x) => x.key === key);
    sheet.setTitle(labelOf(w));
    body.innerHTML = "";
    const back = h(`<button type="button" class="ghost aw-back">‹ All the ways to add</button>`);
    back.onclick = list;
    body.append(back);
    const box = h(`<div class="aw-step"></div>`);
    body.append(box);
    if (key === "youtube") youtubeStep(box);
    else if (key === "netflix") netflixStep(box);
    else if (key === "audiobook") audiobookStep(box, { sheet, lang, langName, addFiles: addAudiobookFiles });
    else bookStep(box);
    box.querySelector("input")?.focus();
  }

  /** A busy button while `work` runs; the sheet closes when it succeeds. */
  async function run(button, busyText, work) {
    const label = button.innerHTML;
    button.disabled = true;
    button.textContent = busyText;
    try {
      await work();
      sheet.close();
    } catch (err) {
      toast(err.message, { error: true });
    } finally {
      button.disabled = false;
      button.innerHTML = label;
    }
  }

  /** YouTube: a menu of topics (youtube-home.js TOPICS), each opening YouTube on this month's
   * videos about it in the language being learned; then the options every topic follows, and a
   * search for anything else. */
  function youtubeStep(box) {
    const web = window.TAMKEEN_WEB === true; // the web app lists YouTube's videos on its own page (#/youtube)
    const where = () => ({ mobile: platform !== "desktop", country: chosenCountry(lang), handmade: handmadeOnly() });
    const open = (address, hash) => {
      sheet.close();
      if (web) location.hash = hash;
      else openYouTube(address).catch((err) => toast(err.message, { error: true }));
    };
    const grid = h(`<div class="yt-topics"></div>`);
    for (const t of topicsFor(lang)) {
      const b = h(`<button type="button" class="yt-topic" data-topic="${t.key}">${icon(t.icon, 22)}<span></span></button>`);
      b.querySelector("span").textContent = t.label.replace("{0}", langName);
      b.onclick = () => open(topicAddress(lang, t.key, where()), t.key === "popular" ? "#/youtube" : `#/youtube?topic=${t.key}`);
      grid.append(b);
    }
    box.append(grid);
    const countries = COUNTRIES[lang] || [];
    if (countries.length > 1) {
      const row = h(`<label class="aw-country" title="Open YouTube starts on this week's most-watched videos from this country">
        <span class="muted">Popular in</span> <select></select></label>`);
      const pick = row.querySelector("select");
      for (const [code, name] of countries) pick.append(new Option(name, code));
      pick.value = chosenCountry(lang);
      pick.onchange = () => chooseCountry(lang, pick.value);
      box.append(row);
    }
    const handmade = h(`<label class="aw-country" title="Leaves out videos that only have YouTube's automatic captions, which are often wrong and have no punctuation">
        <input type="checkbox"> Only videos with handmade subtitles</label>`);
    const tick = handmade.querySelector("input");
    tick.checked = handmadeOnly();
    tick.onchange = () => setHandmadeOnly(tick.checked);
    box.append(handmade);
    // Anything else: YouTube's own search (with nothing typed, YouTube itself).
    const search = h(`<form class="aw-form" role="search">
        <input type="search" placeholder="Search YouTube" aria-label="Search YouTube" dir="auto" autocomplete="off">
        <button type="submit">${icon("search", 18)} Search</button>
      </form>`);
    search.onsubmit = (e) => {
      e.preventDefault();
      const words = search.querySelector("input").value.trim();
      open(searchAddress(lang, words, where()), words ? `#/youtube?q=${encodeURIComponent(words)}` : "#/youtube");
    };
    box.append(search);
    box.append(h(`<p class="small muted aw-note">Tap a video there and it opens here, with its captions as words you can click. The video needs captions.</p>`));
  }

  /** Netflix: on a Windows computer, a button that opens Netflix on its titles in the language
   * being learned (netflix.js); in the web app on a computer the same once the browser extension is
   * there (Netflix opens in a new tab), and before that where to get it; elsewhere, why it isn't there. */
  function netflixStep(box) {
    if (streamingPaused()) { box.append(wipBanner()); return; } // (switched off while it is finished: streaming.js)
    const wait = h(`<p class="small muted aw-note">Checking…</p>`);
    box.append(wait);
    netflixSupport().catch(() => ({ ok: false, reason: "" })).then((support) => {
      const { ok, reason, extension } = support;
      wait.remove();
      // (prototype prime_video: the browser add-on works with Prime Video too; components/addonlink.js)
      const prime = feature("prime_video");
      if (ok) {
        const open = h(`<button type="button" class="primary aw-wide">${icon("film", 18)} Open Netflix</button>`);
        open.onclick = () => {
          sheet.close();
          openNetflix().catch((err) => toast(err.message, { error: true }));
        };
        box.append(open, extension
          ? h(`<p class="small muted aw-note">Netflix opens in a new tab, on its titles in ${esc(langName)}. Sign in there with your own Netflix account and pick something to watch: Tamkeen's subtitle bar shows its ${esc(langName)} subtitles as words you can click. Words you save there come back here.</p>`)
          : h(`<p class="small muted aw-note">Netflix opens on its titles in ${esc(langName)}. Sign in there with your own Netflix account, then pick something to watch: it plays here, with its ${esc(langName)} subtitles as words you can click.</p>`));
        if (prime) box.append(addOnBox(false));
        return;
      }
      if (reason === "web-computer") { // the web app on a computer: the extension is all it takes
        const { title, lines } = unavailableText(reason);
        const note = h(`<div class="aw-unavailable"><strong></strong><p></p><p class="small muted"></p></div>`);
        note.querySelector("strong").textContent = title;
        note.querySelectorAll("p")[0].textContent = lines[0];
        note.querySelectorAll("p")[1].textContent = lines[1];
        // In the Chrome Web Store (netflix.js CHROME_WEB_STORE_URL): "Add to Chrome", straight there;
        // until then the page that explains how to add it by hand.
        const store = extensionStore(navigator.userAgent);
        const get = store.url
          ? h(`<a class="btn primary aw-wide" target="_blank" rel="noopener">${icon("puzzle", 18)} <span></span></a>`)
          : h(`<a class="btn primary aw-wide" target="_blank" rel="noopener">${icon("puzzle", 18)} Get the Tamkeen extension</a>`);
        if (store.url) get.querySelector("span").textContent = storeButtonText(store.browser);
        get.href = extensionLink(navigator.userAgent, uiLanguage());
        box.append(note, get, h(`<p class="small muted aw-note">Once it is added, reload this page and choose Netflix again.</p>`));
        if (prime) { const p = h(`<p class="small muted aw-note"></p>`); p.textContent = primeNote(false); box.append(p); }
        if (feature("disney_plus")) { const p = h(`<p class="small muted aw-note"></p>`); p.textContent = disneyNote(false); box.append(p); } // (prototype)
        return;
      }
      const { title, lines } = unavailableText(reason);
      const note = h(`<div class="aw-unavailable"><strong></strong><p></p><p class="small muted"></p></div>`);
      note.querySelector("strong").textContent = title;
      note.querySelectorAll("p")[0].textContent = lines[0];
      note.querySelectorAll("p")[1].textContent = lines[1];
      box.append(note);
      if (prime) box.append(addOnBox(onPhone(support)));
    });
  }

  function bookStep(box) {
    box.append(h(`<a class="btn primary aw-wide" href="#/books">${icon("book", 18)} Free classics</a>`),
      h(`<p class="small muted aw-note">Famous books in the language you're learning, free because they are in the public domain.</p>`),
      h(`<div class="aw-or">or</div>`),
      h(`<button type="button" class="aw-wide">${icon("plus", 18)} Add a book of your own</button>`),
      h(`<p class="small muted aw-note">EPUB, PDF, TXT, Kindle AZW3 or Word, without DRM.</p>`));
    box.querySelector("a.aw-wide").onclick = () => sheet.close();
    box.querySelector("button.aw-wide").onclick = async () => {
      sheet.close();
      (await import("../pages/books.js")).uploadBook();
    };
  }

  if (WAYS.some((w) => w.key === start && w.step)) step(start);
  else list();
  return sheet;
}
