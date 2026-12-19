// Run with: node --test tests/js/
// Netflix: the browse address and language names (netflix.js), where it can play, the track choice
// and title descriptions shared by the two scripts that run inside Netflix's pages
// (netflix-common.js), those scripts against pretend pages, and the media object the player drives
// (nfmedia.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { CHROME_WEB_STORE_URL, EXTENSION_PAGE, EXTENSION_STORES, extensionStore, storeButtonText, browseAddresses, browseStart, browserTexts, drmAvailable, extensionBrowserTexts, extensionHere,
  EXTENSION_MIN, extensionOld, extensionUpdateLink,
  extensionLink, languageNames, otherLanguageSubtitles, subtitleNote, trackMenu, unavailableReason, unavailableText } from "../../web/js/netflix.js";
import { selectedSubtitles } from "../../web/js/netflix-ttml.js";
import { coveredBy, createNetflixMedia, watchPlacement } from "../../web/js/nfmedia.js";

const read = (name) => readFileSync(new URL(`../../web/js/${name}`, import.meta.url), "utf8");
const COMMON = read("netflix-common.js");
const PLAYER = read("netflix-player.js");
const BROWSER = read("netflix-browser.js");

/** netflix-common.js's rules, run as the windows run them. */
/** A plain copy (objects made inside the pretend windows have another realm's prototypes). */
const J = (x) => JSON.parse(JSON.stringify(x));

function lib() {
  const win = { URL };
  win.window = win;
  vm.runInNewContext(COMMON, win);
  return win.__tamkeenNetflixLib;
}

// Netflix's real subtitle list for a Lebanese series, as its player listed it (2026-10-21, in a
// test window with the owner's account; trimmed). "Off" carries the soundtrack's language and was
// NOT marked as the "none" track.
const REAL_TRACKS = [
  ["ar-LB", "Off", "PRIMARY"], ["ar-LB", "Arabic (Lebanon)", "ASSISTIVE"], ["ar-LB", "Arabic (Lebanon)", "PRIMARY"], ["ar", "Arabic", "PRIMARY"],
  ["en", "English", "ASSISTIVE"], ["es", "Spanish (Latin America)", "PRIMARY"], ["zh-Hant", "Chinese (Traditional)", "PRIMARY"],
  ["en", "English", "PRIMARY"], ["zh-Hans", "Chinese (Simplified)", "PRIMARY"], ["fil", "Filipino", "PRIMARY"], ["fr", "French", "PRIMARY"],
  ["ja", "Japanese", "PRIMARY"], ["ko", "Korean", "PRIMARY"], ["pt-BR", "Portuguese (Brazil)", "PRIMARY"], ["pt", "Portuguese (Portugal)", "PRIMARY"],
  ["ru", "Russian", "PRIMARY"], ["es-ES", "Spanish (Spain)", "PRIMARY"], ["th", "Thai", "PRIMARY"],
].map(([bcp47, displayName, trackType], i) => ({ trackId: `T${i}`, bcp47, displayName, trackType, isNoneTrack: false,
  isForcedNarrative: false, isImageBased: false }));

// ---------- netflix.js ----------

test("Open Netflix starts on titles by language", () => {
  assert.deepEqual(browseAddresses(), ["https://www.netflix.com/browse/original-audio", "https://www.netflix.com/browse/audio",
    "https://www.netflix.com/browse/subtitles"]);
  assert.equal(browseStart(), "https://www.netflix.com/browse/original-audio");
  assert.equal(browseStart("http://127.0.0.1:8931/"), "http://127.0.0.1:8931/browse/original-audio");
});

test("the names Netflix's language menu may use for each language", () => {
  assert.deepEqual(languageNames("ar"), ["Arabic", "العربية"]);
  assert.deepEqual(languageNames("zh"), ["Mandarin", "Chinese", "Cantonese", "中文"]);
  assert.deepEqual(languageNames("tl"), ["Filipino", "Tagalog"], "no name twice");
  assert.deepEqual(languageNames("pt"), ["Portuguese", "Brazilian Portuguese", "Português (Brasil)"]);
  assert.deepEqual(languageNames("ko"), ["Korean", "한국어"]);
  for (const lang of ["es", "fr", "ja", "ru", "it", "ca", "ceb", "th", "de", "fa", "hi", "en"]) {
    const names = languageNames(lang);
    assert.ok(names.length >= 1 && names.every((n) => n.length <= 40 && /^[\p{L}\p{M} ()'.-]+$/u.test(n)), lang);
  }
});

test("where Netflix can play, and what is said elsewhere", () => {
  assert.equal(unavailableReason({ platform: "desktop", overlay: true, drm: true }), "");
  assert.equal(unavailableReason({ platform: "desktop", overlay: true, drm: false }), "no-drm");
  assert.equal(unavailableReason({ platform: "desktop", overlay: false }), "desktop-os");
  assert.equal(unavailableReason({ platform: "android" }), "android");
  assert.equal(unavailableReason({ platform: "android", ios: true }), "iphone");
  assert.equal(unavailableReason({ platform: "android", web: true, phone: true }), "web-phone");
  assert.equal(unavailableReason({ platform: "android", web: true, ios: true }), "web-phone");
  assert.equal(unavailableReason({ platform: "android", web: true }), "web-computer");
  assert.equal(unavailableReason({ platform: "android", web: true, extension: true }), "", "the web app on a computer, with the extension");
  assert.equal(unavailableReason({ platform: "android", web: true, phone: true, extension: true }), "web-phone", "never on a phone");
  assert.equal(unavailableReason({ platform: "android", extension: true }), "android");
  for (const reason of ["android", "iphone", "web-phone", "desktop-os", "no-drm", "?"]) {
    const { title, lines } = unavailableText(reason);
    assert.ok(title && lines.length === 2 && lines.every((l) => l.length > 20), reason);
    assert.match(lines[1], /Windows computer/);
  }
  const web = unavailableText("web-computer");
  assert.match(web.title, /extension/);
  assert.match(web.lines[0], /browser extension/);
  assert.notEqual(unavailableText("android").lines[0], unavailableText("iphone").lines[0]);
});

test("the extension: where to get it, and whether it is here", () => {
  const chrome = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Safari/537.36";
  const was0 = { ...EXTENSION_STORES };
  Object.assign(EXTENSION_STORES, { chrome: "", edge: "", firefox: "" }); // (as before the store has it)
  try {
    assert.equal(extensionLink(chrome), EXTENSION_PAGE, "not in a store yet: the install page");
    assert.equal(extensionLink(chrome, "es"), `${EXTENSION_PAGE}?lang=es`, "in the user's language");
    assert.equal(extensionLink(`${chrome} Edg/141.0`, "en"), EXTENSION_PAGE);
    assert.equal(extensionLink(chrome, "<x>"), EXTENSION_PAGE);
  } finally {
    Object.assign(EXTENSION_STORES, was0);
  }
  assert.ok(Object.values(EXTENSION_STORES).every((v) => v === "" || /^https:\/\//.test(v)));
  assert.ok(CHROME_WEB_STORE_URL === "" || /^https:\/\/chromewebstore\.google\.com\//.test(CHROME_WEB_STORE_URL));
  assert.equal(EXTENSION_STORES.chrome, CHROME_WEB_STORE_URL, "the one constant");
  // Once the Chrome Web Store has it: "Add to Chrome" there, Edge too; Firefox keeps the install page.
  const was = { ...EXTENSION_STORES };
  try {
    const listing = "https://chromewebstore.google.com/detail/tamkeen-for-netflix/abcdefghijklmnopabcdefghijklmnop";
    Object.assign(EXTENSION_STORES, { chrome: listing, edge: "", firefox: "" });
    assert.deepEqual(extensionStore(chrome), { browser: "chrome", url: listing });
    assert.deepEqual(extensionStore(`${chrome} Edg/141.0`), { browser: "edge", url: listing });
    assert.deepEqual(extensionStore("Mozilla/5.0 (X11; Linux x86_64; rv:141.0) Gecko/20100101 Firefox/141.0"), { browser: "firefox", url: "" });
    assert.equal(extensionLink(chrome, "es"), listing);
    assert.equal(extensionLink("Mozilla/5.0 Firefox/141.0", "es"), `${EXTENSION_PAGE}?lang=es`);
    assert.equal(storeButtonText("chrome"), "Add to Chrome");
    assert.equal(storeButtonText("edge"), "Add to Edge");
    EXTENSION_STORES.chrome = "javascript:alert(1)";
    assert.equal(extensionStore(chrome).url, "", "only a real address");
  } finally {
    Object.assign(EXTENSION_STORES, was);
  }
  assert.deepEqual(extensionStore(chrome), { browser: "chrome", url: CHROME_WEB_STORE_URL });
  assert.equal(extensionHere({ documentElement: { dataset: { tamkeenExtension: "0.34.2" } } }), true);
  assert.equal(extensionHere({ documentElement: { dataset: {} } }), false);
  assert.equal(extensionHere(null), false);
  const texts = extensionBrowserTexts("ar");
  assert.match(texts.tap, /subtitle bar/);
  assert.equal(texts.signin, browserTexts("ar").signin);
});

test("in Netflix's page: the language can arrive after the page script starts (the extension)", () => {
  const page = watchPage("https://www.netflix.com/watch/81946364", { lang: "" });
  page.tick();
  assert.deepEqual(page.log, [], "nothing chosen without a language");
  page.win.__tamkeenNetflixCfg.lang = "ar";
  page.tick(); // the soundtrack (already Arabic)
  page.tick();
  assert.deepEqual(page.log, ["text T2"], "then the subtitles in it");
});

test("the extension's Netflix tab: the language menu only, titles left to Netflix", () => {
  const page = browsePage("https://www.netflix.com/browse/original-audio", { later: true,
    links: [["English", "/browse/original-audio/en"], ["Arabic", "/browse/original-audio/ar"]] });
  assert.equal(page.active, false, "waits for its settings");
  assert.equal(typeof page.win.__tamkeenNetflixStart, "function");
  page.win.__tamkeenNetflixStart({ lang: "ar", names: ["Arabic"], hosts: ["www.netflix.com"], browse: [], text: {}, handOver: false });
  assert.deepEqual(page.clicked, ["Arabic"], "the language chosen as on the computer");
  const e = page.click({ tagName: "A", href: "https://www.netflix.com/watch/80001001", getAttribute: () => null, querySelector: () => null, closest: () => null });
  assert.ok(!e.prevented, "a title picked plays right there, in Netflix's player");
  const watch = browsePage("https://www.netflix.com/watch/81946364", { later: true });
  watch.win.__tamkeenNetflixStart({ lang: "ar", names: ["Arabic"], hosts: ["www.netflix.com"], browse: [], text: {}, handOver: false });
  assert.deepEqual([watch.watched, watch.went], [[], []], "a watch page stays as it is");
});

test("the notes say what happened to the subtitles and the soundtrack", () => {
  const playing = (extra) => ({ page: "watch", video: true, ...extra });
  assert.deepEqual(subtitleNote(playing({ subs: { status: "chosen" } }), { words: 0, lang: "ar" }),
    { sound: "", subs: "Getting Netflix's Arabic subtitles…" });
  assert.deepEqual(subtitleNote(playing({ subs: { status: "chosen" } }), { words: 120, lang: "ar" }), { sound: "", subs: "" });
  assert.equal(subtitleNote({ page: "login", subs: { status: "waiting" } }, { lang: "ar" }).subs, "", "nothing is being got while Netflix wants a sign-in");
  assert.match(subtitleNote(playing({ subs: { status: "none" } }), { lang: "ar" }).subs, /no Arabic subtitles for this title/);
  assert.match(subtitleNote(playing({ subs: { status: "image" } }), { lang: "ja" }).subs, /only as pictures/);
  assert.match(subtitleNote(playing({ subs: { status: "failed" } }), { lang: "es" }).subs, /didn't switch its subtitles to Spanish/);
  assert.deepEqual(subtitleNote(playing({ audio: { status: "switched" }, subs: { status: "chosen" } }), { words: 5, lang: "ar" }),
    { sound: "Playing Netflix's Arabic soundtrack.", subs: "" });
});

test("protected video: asks for the systems Netflix uses", async () => {
  const asked = [];
  const nav = { requestMediaKeySystemAccess: async (s) => { asked.push(s); if (s !== "com.microsoft.playready.recommendation") throw new Error("no"); } };
  assert.equal(await drmAvailable(nav), true);
  assert.deepEqual(asked, ["com.widevine.alpha", "com.microsoft.playready.recommendation"]);
  assert.equal(await drmAvailable({ requestMediaKeySystemAccess: async () => { throw new Error("none"); } }), false);
  assert.equal(await drmAvailable({}), false);
  assert.equal(await drmAvailable(null), false);
});

// ---------- netflix-common.js ----------

test("subtitles: the language being learned, never Off or the forced lines, the dialect being heard", () => {
  const L = lib();
  const pick = (lang, audio) => { const c = L.chooseTextTrack(REAL_TRACKS, lang, audio); return c && `${c.track.bcp47} ${c.track.displayName} ${c.track.trackType}`; };
  assert.equal(pick("ar", "ar-LB"), "ar-LB Arabic (Lebanon) PRIMARY", "not 'Off', though it is ar-LB and PRIMARY and not marked as none");
  assert.equal(pick("ar", "en"), "ar-LB Arabic (Lebanon) PRIMARY", "Netflix's order when the soundtrack isn't Arabic");
  assert.equal(pick("es", "en"), "es Spanish (Latin America) PRIMARY");
  assert.equal(pick("zh", "zh"), "zh-Hans Chinese (Simplified) PRIMARY", "the app teaches simplified characters");
  assert.equal(pick("pt", "en"), "pt-BR Portuguese (Brazil) PRIMARY", "the app's Portuguese is Brazil's");
  assert.equal(pick("tl", "en"), "fil Filipino PRIMARY");
  assert.equal(pick("en", "ar-LB"), "en English PRIMARY", "ordinary subtitles before those for the hard of hearing");
  assert.equal(pick("fa", "en"), null);
  assert.equal(pick("", "en"), null);
  const t = (bcp47, extra = {}) => ({ bcp47, displayName: bcp47, trackType: "PRIMARY", ...extra });
  assert.equal(L.chooseTextTrack([t("ar", { isForcedNarrative: true }), t("ar", { isNoneTrack: true })], "ar", "ar"), null);
  const img = L.chooseTextTrack([t("ja", { isImageBased: true })], "ja", "ja");
  assert.equal(img.image, true, "only as pictures: said, not read");
  assert.equal(L.chooseTextTrack([t("ja", { isImageBased: true }), t("ja", { trackType: "ASSISTIVE" })], "ja", "ja").image, false);
  assert.equal(L.chooseTextTrack([t("ar-EG"), t("ar")], "ar", "ar").track.bcp47, "ar", "the dialect heard first");
  for (const off of ["Off", "Aus", "Desactivados", "Désactivés", "オフ", "关闭", "إيقاف"]) assert.ok(L.isOff({ displayName: off }), off);
  assert.ok(!L.isOff({ displayName: "Arabic" }) && L.isOff({ displayName: "Arabic", isNoneTrack: true }));
});

test("soundtrack: switched to the language being learned, never to audio description", () => {
  const L = lib();
  const tracks = [{ bcp47: "en", displayName: "English [Original]", isNative: true }, { bcp47: "ar", displayName: "Arabic - Audio Description" },
    { bcp47: "ar", displayName: "Arabic" }];
  assert.equal(L.chooseAudioTrack(tracks, "ar", tracks[0]).displayName, "Arabic");
  assert.equal(L.chooseAudioTrack(tracks, "ar", tracks[2]), null, "already Arabic");
  assert.equal(L.chooseAudioTrack(tracks, "fr", tracks[0]), null, "no French soundtrack");
  assert.equal(L.chooseAudioTrack([{ bcp47: "ar", displayName: "Arabic", trackType: "ASSISTIVE" }], "ar", tracks[0]), null);
  assert.equal(L.chooseAudioTrack([{ bcp47: "es-ES", displayName: "Spanish (Spain)" }, { bcp47: "es", displayName: "Spanish", isNative: true }], "es", tracks[0]).bcp47, "es");
});

test("subtitles: closed captions and the forced lines are never the first choice", () => {
  const L = lib();
  const tr = (trackId, displayName, extra = {}) => ({ trackId, bcp47: "en", displayName, trackType: "PRIMARY", ...extra });
  const pick = (list) => { const c = L.chooseTextTrack(list, "en", "en"); return c && c.track.trackId; };
  assert.equal(pick([tr("a", "English [CC]"), tr("b", "English", { rawTrackType: "subtitles" })]), "b", "'[CC]' in the name");
  assert.equal(pick([tr("c", "English", { rawTrackType: "closedcaptions" }), tr("d", "English (US)")]), "d", "Netflix's closed-captions kind");
  assert.equal(pick([tr("e", "English (SDH)"), tr("f", "English", { trackType: "ASSISTIVE" }), tr("g", "English")]), "g");
  assert.equal(pick([tr("h", "English [CC]")]), "h", "captions when there is nothing else");
  assert.equal(pick([tr("i", "English", { isForcedNarrative: true })]), null, "the forced lines alone: none");
  assert.ok(L.isCaptions({ trackType: "ASSISTIVE" }) && L.isCaptions({ displayName: "Deutsch [CC]" }) && !L.isCaptions({ displayName: "English" }));
});

test("the menus' tracks: Netflix's lists, keys, the one in use, Off", () => {
  const L = lib();
  const text = L.menuTracks(REAL_TRACKS, "text");
  assert.equal(text.length, REAL_TRACKS.length - 1, "Netflix's 'Off' is left out (the menu has its own)");
  assert.deepEqual(J(text[0]), { id: "T1", bcp47: "ar-LB", lang: "ar", name: "Arabic (Lebanon)", cc: true, image: false, described: false, native: false });
  assert.equal(text.find((x) => x.bcp47 === "fil").lang, "tl", "Netflix's Filipino is Tamkeen's Tagalog");
  assert.deepEqual(J(L.menuTracks([{ trackId: "F", bcp47: "en", displayName: "English", isForcedNarrative: true }, null, "x"], "text")), []);
  const audio = L.menuTracks([{ bcp47: "en", displayName: "English [Original]", isNative: true }, { bcp47: "en", displayName: "English - Audio Description" }], "audio");
  assert.deepEqual(J(audio.map((x) => [x.id, x.described, x.native])), [["#0", false, true], ["#1", true, false]], "no trackId: keyed by place");
  assert.equal(L.currentKey(REAL_TRACKS, REAL_TRACKS[7], "text"), "T7");
  assert.equal(L.currentKey(REAL_TRACKS, { trackId: "T5", bcp47: "es" }, "text"), "T5", "a copy of the track, by its trackId");
  assert.equal(L.currentKey(REAL_TRACKS, REAL_TRACKS[0], "text"), "off", "Netflix's Off (named so)");
  assert.equal(L.currentKey(REAL_TRACKS, { trackId: "X", bcp47: "ar", isForcedNarrative: true }, "text"), "off", "only the forced lines: off");
  assert.equal(L.currentKey(REAL_TRACKS, null, "text"), "");
  assert.equal(L.currentKey([{ bcp47: "ja", displayName: "Japanese" }], { bcp47: "ja", displayName: "Japanese" }, "audio"), "#0");
  assert.equal(L.findTrack(REAL_TRACKS, "T9").bcp47, "fil");
  assert.equal(L.findTrack(REAL_TRACKS, "nope"), null);
  assert.equal(L.offTrack(REAL_TRACKS).trackId, "T0");
  assert.equal(L.offTrack([{ trackId: "O", displayName: "Off" }, { trackId: "N", isNoneTrack: true }]).trackId, "N", "the 'none' track first");
  assert.equal(L.offTrack([]), null);
});

test("the automatic choice: once per title, again when the language changes, never over the viewer's own", () => {
  const L = lib();
  const c = {};
  assert.deepEqual(J(L.planChoice(c, "s1", "ar")), { audio: true, text: true }, "a title starts: both");
  assert.deepEqual(J(L.planChoice(c, "s1", "ar")), { audio: false, text: false }, "once: never forced again");
  assert.deepEqual(J(L.planChoice(c, "s1", "")), { audio: false, text: false }, "no language known: nothing");
  assert.equal(L.choseByHand(c, "text"), false);
  assert.deepEqual(J(L.planChoice(c, "s1", "ja")), { audio: true, text: false }, "the language changed: not the subtitles chosen by hand");
  assert.equal(L.choseByHand(c, "audio"), false, "subtitles chosen by hand stay after a new soundtrack");
  assert.deepEqual(J(L.planChoice(c, "s1", "fr")), { audio: false, text: false }, "both chosen by hand: nothing");
  assert.deepEqual(J(L.planChoice(c, "s2", "fr")), { audio: true, text: true }, "the next title: chosen afresh");
  const d = {};
  L.planChoice(d, "x", "ar");
  assert.equal(L.choseByHand(d, "audio"), true, "a new soundtrack by hand: the learning language's subtitles once more");
});

test("a title's description: a film, an episode, a series opened by its own number", () => {
  const L = lib();
  const film = L.titleInfo({ type: "movie", title: "بيت الجدة", runtime: 5400, boxart: [{ url: "http://x/a.jpg" }, { url: "https://occ/b.jpg" }] }, "80001001");
  assert.equal(film.title, "بيت الجدة");
  assert.equal(film.duration, 5400);
  assert.equal(film.image, "https://occ/b.jpg", "only https pictures");
  const show = { type: "show", title: "حكايات الحي", currentEpisode: 80002002, boxart: [{ url: "https://occ/show.jpg" }],
    seasons: [{ seq: 1, episodes: [{ id: 80002001, seq: 1, title: "الصباح", runtime: 1500 }, { episodeId: 80002002, seq: 2, title: "المساء",
      stills: [{ url: "https://occ/e2.jpg" }] }] }] };
  const ep1 = L.titleInfo(show, "80002001");
  assert.deepEqual([ep1.id, ep1.show, ep1.season, ep1.episode, ep1.episode_title, ep1.duration, ep1.image],
    ["80002001", "حكايات الحي", 1, 1, "الصباح", 1500, "https://occ/show.jpg"]);
  const next = L.titleInfo(show, "80002000");
  assert.deepEqual([next.id, next.episode, next.image], ["80002002", 2, "https://occ/e2.jpg"], "the episode Netflix plays next");
  assert.equal(L.titleInfo(null, "1").title, "");
  assert.equal(L.watchId("/watch/81946364?trackId=264163088&tctx=x"), "81946364");
  assert.equal(L.watchId("https://www.netflix.com/title/81946364"), "");
});

// ---------- netflix-player.js (inside Netflix's watch page, in the video window) ----------

// `sessions`: Netflix's player sessions, newest last ({sid, movie, player}; by default one, the title's),
// `videos`: the page's <video>s ({w, h} gives one a size), `viewport`: the window's size ({w, h}),
// `vars`: CSS variables on <html> (the extension's bar and sidebar), `ext`: <html> has class tk-ext.
function watchPage(href, { tracks = REAL_TRACKS, audio = null, prompt = false, lang = "ar", sessions = null, videos = null,
  viewport = null, vars = {}, ext = false, api = "text" } = {}) {
  let now = 1000;
  const log = [];
  const timers = [];
  const classes = new Set(ext ? ["tk-ext"] : []);
  let currentAudio = audio || { bcp47: "ar-LB", displayName: "Arabic (Lebanon) [Original]" };
  const audioList = [currentAudio, { bcp47: "ar", displayName: "Arabic" }, { bcp47: "en", displayName: "English" }];
  let currentText = tracks[0];
  let sid = "s1";
  const video = { duration: 1500, ended: false, playbackRate: 1, currentTime: 34.5, paused: false,
    play: () => { log.push("video play"); video.paused = false; }, pause: () => { log.push("video pause"); video.paused = true; } };
  let t = 12000;
  let paused = false;
  const p = {
    getCurrentTime: () => t, seek: (ms) => { log.push(`seek ${ms}`); t = ms; }, play: () => { log.push("play"); paused = false; },
    pause: () => { log.push("pause"); paused = true; }, isPaused: () => paused, getPlaybackRate: () => 1,
    setPlaybackRate: (r) => log.push(`rate ${r}`), getTextTrackList: () => tracks, getTextTrack: () => currentText,
    setTextTrack: (x) => { log.push(`text ${x.trackId}`); currentText = x; return Promise.resolve(); },
    getAudioTrackList: () => audioList,
    getAudioTrack: () => currentAudio, setAudioTrack: (x) => { log.push(`audio ${x.displayName}`); currentAudio = x; },
  };
  if (api === "timed") { // (the names Netflix's player uses since 2026: getTimedTextTrackList...)
    Object.assign(p, { getTimedTextTrackList: p.getTextTrackList, getTimedTextTrack: p.getTextTrack, setTimedTextTrack: p.setTextTrack });
    delete p.getTextTrackList; delete p.getTextTrack; delete p.setTextTrack;
  }
  // ({w, h}: a <video>'s size; parent {w, h}: the size of Netflix's box around it. Attributes are kept.)
  const sized = (v) => {
    if (!v || v.w === undefined) return v;
    const attrs = {};
    const parentElement = v.parent ? { getBoundingClientRect: () => ({ width: v.parent.w, height: v.parent.h }), parentElement: null } : null;
    return { ...v, attrs, parentElement, getBoundingClientRect: () => ({ width: v.w, height: v.h }),
      setAttribute: (k, x) => { attrs[k] = String(x); }, removeAttribute: (k) => { delete attrs[k]; }, hasAttribute: (k) => k in attrs };
  };
  let shown = videos ? videos.map(sized) : [video];
  let list = sessions;
  const doc = {
    documentElement: { classList: { toggle: (c, on) => (on ? classes.add(c) : classes.delete(c)), contains: (c) => classes.has(c) },
      style: { getPropertyValue: (name) => vars[name] || "" }, appendChild() {} },
    head: { appendChild() {} },
    createElement: () => ({ style: {} }),
    querySelectorAll: (sel) => (sel === "video" ? shown : sel === "video[data-tk-picture]" ? shown.filter((v) => v.attrs && "data-tk-picture" in v.attrs) : []),
    querySelector: (sel) => (prompt && /interrupt/.test(sel) ? { getBoundingClientRect: () => ({ width: 300, height: 100 }), innerText: "Are you still watching?", querySelector: () => ({ click: () => log.push("continue") }) } : null),
  };
  const url = new URL(href);
  const win = {
    URL, document: doc, location: { href: url.href, hostname: url.hostname, pathname: url.pathname },
    setInterval: (fn) => { timers.push(fn); return 0; }, Date: { now: () => now }, isFinite, Math, Number, String,
    __tamkeenNetflixCfg: { lang, hosts: ["www.netflix.com", "netflix.com"] },
    innerWidth: viewport ? viewport.w : undefined, innerHeight: viewport ? viewport.h : undefined,
    netflix: { appContext: { state: { playerApp: {
      getAPI: () => ({ videoPlayer: {
        getAllPlayerSessionIds: () => (list ? list.map((s) => s.sid) : [sid]),
        getVideoPlayerBySessionId: (id) => {
          const s = list && list.find((x) => x.sid === id);
          if (!s) return p;
          const own = s.player || p;
          return s.movie ? { ...own, getMovieId: () => s.movie } : own;
        } } }),
      getState: () => ({ videoPlayer: { videoMetadata: { 81946364: { _metadata: { video: { type: "movie", title: "Film", runtime: 1500 } } } } } }),
    } } } },
  };
  if (api === "none") delete win.netflix; // Netflix's player API can't be reached
  win.window = win;
  win.top = win;
  vm.runInNewContext(COMMON, win);
  vm.runInNewContext(PLAYER, win);
  return { win, log, classes, tick: () => timers.forEach((fn) => fn()), wait: (ms) => { now += ms; }, api: win.__tamkeenNetflixPlayer,
    learn: (code) => { win.__tamkeenNetflixCfg.lang = code; }, // the extension says the language being learned changed
    nextTitle: (s) => { sid = s; },                              // Netflix moves on (a new player session)
    netflixSets: (x) => { currentText = x; },                    // Netflix itself changes the subtitles
    page: ({ videos: v, sessions: s }) => { if (v) shown = v.map(sized); if (s) list = s; } }; // Netflix's page changes
}

/** A player session of a preview (a trailer in a small card): logs what is done to it. */
function previewPlayer(log) {
  return {
    getCurrentTime: () => 3000, isPaused: () => false, getPlaybackRate: () => 1, getDuration: () => 60000,
    getAudioTrackList: () => [{ bcp47: "en", displayName: "English" }, { bcp47: "ar", displayName: "Arabic" }],
    getAudioTrack: () => ({ bcp47: "en", displayName: "English" }), setAudioTrack: () => log.push("preview audio"),
    getTextTrackList: () => REAL_TRACKS, getTextTrack: () => REAL_TRACKS[0], setTextTrack: () => { log.push("preview text"); },
  };
}

test("in Netflix's page: soundtrack first, then the subtitles, then only the picture shows", () => {
  const page = watchPage("https://www.netflix.com/watch/81946364?trackId=1", { audio: { bcp47: "en", displayName: "English [Original]" } });
  assert.ok(page.api, "it runs on Netflix");
  assert.ok(page.classes.has("tk-only-video"), "a player and a video: Netflix's own controls and subtitles are hidden");
  assert.deepEqual(page.log, ["audio Arabic"], "the Arabic soundtrack is chosen first");
  page.tick();
  assert.equal(page.log.length, 1, "the subtitles wait a moment: their list follows the soundtrack");
  page.wait(1600);
  page.tick();
  assert.deepEqual(page.log, ["audio Arabic", "text T3"], "then Arabic subtitles (ar, as the soundtrack heard is plain Arabic)");
  const s = page.api.state();
  assert.deepEqual([s.page, s.id, s.ready, s.video, s.t, s.d, s.paused, s.ended], ["watch", "81946364", true, true, 12, 1500, false, false]);
  assert.deepEqual([s.subs.status, s.subs.bcp47, s.audio.status], ["chosen", "ar", "switched"]);
  assert.equal(s.info.title, "Film");
  page.api.cmd("seek", 22.25);
  page.api.cmd("rate", 9);
  page.api.cmd("pause");
  assert.deepEqual(page.log.slice(2), ["seek 22250", "rate 2", "pause"], "seconds to Netflix's milliseconds; a rate it can play");
  assert.equal(page.api.state().paused, true);
});

test("in Netflix's page: an Arabic soundtrack stays, Lebanese subtitles for Lebanese speech", () => {
  const page = watchPage("https://www.netflix.com/watch/81946364");
  page.tick();
  assert.deepEqual(page.log, ["text T2"], "no soundtrack change; ar-LB PRIMARY, never 'Off'");
  assert.equal(page.api.state().audio.status, "already");
});

test("in Netflix's page: the language being learned changes while a title plays: switched once, then left alone", () => {
  const page = watchPage("https://www.netflix.com/watch/81946364");
  page.tick();
  assert.deepEqual(page.log, ["text T2"]);
  page.learn("en"); // switched to English in Tamkeen
  page.tick();
  assert.deepEqual(page.log, ["text T2", "audio English"], "Netflix's English soundtrack");
  page.wait(1600);
  page.tick();
  assert.deepEqual(page.log, ["text T2", "audio English", "text T7"], "then English subtitles (not the closed captions)");
  for (let i = 0; i < 5; i++) { page.wait(1000); page.tick(); }
  assert.equal(page.log.length, 3, "chosen once: not forced every tick");
  page.netflixSets(REAL_TRACKS[11]); // something else changes Netflix's subtitles
  page.tick();
  assert.equal(page.log.length, 3, "never switched back");
  const s = page.api.state();
  assert.deepEqual([s.learning, s.subs.status, s.subs.bcp47, s.tracks.textNow, s.manual.text], ["en", "chosen", "en", "T11", false]);
  assert.equal(s.tracks.audio.length, 3);
  assert.equal(s.tracks.text.length, REAL_TRACKS.length - 1);
});

test("in Netflix's page: tracks chosen in Tamkeen's menus are kept for the title, Off included", () => {
  const page = watchPage("https://www.netflix.com/watch/81946364");
  page.tick();
  page.api.cmd("text", "T11"); // Japanese subtitles, by hand
  assert.deepEqual(page.log, ["text T2", "text T11"]);
  let s = page.api.state();
  assert.deepEqual([s.subs.status, s.subs.bcp47, s.tracks.textNow, s.manual.text], ["manual", "ja", "T11", true]);
  page.learn("fr");
  page.tick();
  page.wait(2000);
  page.tick();
  assert.deepEqual(page.log, ["text T2", "text T11"], "a new language in Tamkeen: no French soundtrack, and the subtitles chosen by hand stay");
  page.api.cmd("audio", "#2"); // the English soundtrack, by hand
  page.wait(2000);
  page.tick();
  assert.deepEqual(page.log, ["text T2", "text T11", "audio English"], "the subtitles chosen by hand still stay");
  page.api.cmd("text", "off");
  s = page.api.state();
  assert.deepEqual([page.log.at(-1), s.subs.status, s.tracks.textNow], ["text T0", "off", "off"], "Off: Netflix's own Off");
  page.api.cmd("text", "no-such-track");
  assert.equal(page.log.at(-1), "text T0", "an unknown track: nothing");
  page.nextTitle("s2"); // the next episode
  page.tick();
  page.tick();
  assert.equal(page.log.at(-1), "text T10", "the next title: French subtitles for the language being learned, chosen afresh");
  assert.equal(page.api.state().manual.text, false);
});

test("in Netflix's page: a soundtrack chosen by hand brings the learning language's subtitles back once", () => {
  const page = watchPage("https://www.netflix.com/watch/81946364");
  page.tick();
  page.api.cmd("audio", "#2");
  assert.deepEqual(page.log, ["text T2", "audio English"]);
  assert.equal(page.api.state().audio.status, "manual");
  page.netflixSets(REAL_TRACKS[7]); // Netflix's list follows the soundtrack: it switched to English subtitles
  page.wait(1600);
  page.tick();
  assert.deepEqual(page.log, ["text T2", "audio English", "text T2"], "Arabic subtitles again (they weren't chosen by hand)");
  for (let i = 0; i < 4; i++) { page.wait(1000); page.tick(); }
  assert.equal(page.log.length, 3);
});

test("in Netflix's page: no subtitles in the language, a question from Netflix, another website", () => {
  const none = watchPage("https://www.netflix.com/watch/81946364", { tracks: REAL_TRACKS.filter((x) => !x.bcp47.startsWith("ar")) });
  none.tick();
  assert.equal(none.api.state().subs.status, "none");
  const asking = watchPage("https://www.netflix.com/watch/81946364", { prompt: true });
  assert.ok(!asking.classes.has("tk-only-video"), "Netflix's question stays visible and can be answered there");
  assert.equal(asking.api.state().prompt, "Are you still watching?");
  asking.api.cmd("continue");
  assert.ok(asking.log.includes("continue"));
  const login = watchPage("https://www.netflix.com/login");
  assert.equal(login.api.state().page, "login");
  assert.equal(watchPage("https://www.netflix.com.evil.example/watch/1234").api, undefined);
});

// The owner's report (2026-10-31): "if i hover over a title it blacks everything and shows this, making
// it impossible to navigate" — Netflix's page all black but for a preview card 427 x 241 at its top left.
const WATCH = "https://www.netflix.com/watch/81946364";
const STAGE = { w: 1415, h: 797 }; // the size of the owner's screenshot (the video window over the stage)

test("in Netflix's page: a preview playing on a title Netflix offers doesn't black out the page", () => {
  const plog = [];
  const title = { sid: "watch-1", movie: 81946364 };
  const page = watchPage(WATCH, { viewport: STAGE, sessions: [title], videos: [{ w: 1415, h: 797 }] });
  assert.ok(page.classes.has("tk-only-video"), "the title playing: only its picture shows");
  page.page({ videos: [] }); // it ended: Netflix shows titles to pick
  page.tick();
  assert.ok(!page.classes.has("tk-only-video"), "Netflix's own screen shows");
  // The pointer rests on one: Netflix plays its preview in a small card, with a player of its own (the newest).
  page.page({ videos: [{ w: 427, h: 241 }], sessions: [title, { sid: "preview-modal-7", movie: 80000001, player: previewPlayer(plog) }] });
  for (let i = 0; i < 5; i++) { page.wait(1000); page.tick(); }
  assert.ok(!page.classes.has("tk-only-video"), "the preview isn't the title: Netflix's page stays usable");
  assert.deepEqual(plog, [], "the preview's soundtrack and subtitles are left alone");
  assert.equal(page.api.state().sid, "watch-1", "the title's own player is the one reported");
});

test("in Netflix's page: only a picture that fills the window is the title playing", () => {
  const shrunk = watchPage(WATCH, { viewport: STAGE, videos: [{ w: 400, h: 225 }] });
  assert.ok(!shrunk.classes.has("tk-only-video"), "the end credits shrunk into a corner: Netflix's own end screen shows");
  const card = watchPage(WATCH, { viewport: { w: 480, h: 270 }, videos: [{ w: 300, h: 169 }] });
  assert.ok(!card.classes.has("tk-only-video"), "in a small window too");
  const wide = watchPage(WATCH, { viewport: STAGE, videos: [{ w: 1415, h: 590 }] });
  assert.ok(wide.classes.has("tk-only-video"), "a wide film, letterboxed: it fills the width");
  const both = watchPage(WATCH, { viewport: STAGE, videos: [{ w: 1415, h: 797 }, { w: 427, h: 241 }] });
  assert.ok(both.classes.has("tk-only-video"), "the title's picture is the biggest, whatever else plays");
  // The browser extension sizes the picture into the space its bar and sidebar leave, and says how much they take.
  const box = { viewport: { w: 1440, h: 900 }, videos: [{ w: 1060, h: 640 }] };
  const ext = watchPage(WATCH, { ...box, ext: true, vars: { "--tk-side": "380px", "--tk-bar": "260px" } });
  assert.ok(ext.classes.has("tk-only-video"), "the extension's video box: still only the picture");
  assert.ok(!watchPage(WATCH, box).classes.has("tk-only-video"), "(that size in the whole window is not the title)");
});

// The owner (2026-11-16): in Chrome, with the extension, "hovering over a show on Netflix's browse pages
// makes the page go black". (The Chrome he tried it in had a copy of the extension from 2026-10-23, from
// before the two fixes for this; these keep them.)
test("on Netflix's browse pages: a preview or a trailer playing never blacks out the page", () => {
  for (const href of ["https://www.netflix.com/browse", "https://www.netflix.com/browse/original-audio/ar",
    "https://www.netflix.com/browse?jbv=81946364", "https://www.netflix.com/title/81946364", "https://www.netflix.com/search?q=x"]) {
    for (const ext of [false, true]) {
      const plog = [];
      // the pointer resting on a title: its preview in a card; the home page's trailer across the top
      const page = watchPage(href, { viewport: STAGE, ext, sessions: [{ sid: "motion-preview-7", movie: 80000001, player: previewPlayer(plog) }],
        videos: [{ w: 1415, h: 797, parent: { w: 1415, h: 797 } }, { w: 427, h: 241, parent: { w: 427, h: 331 } }] });
      for (let i = 0; i < 5; i++) { page.wait(1000); page.tick(); }
      assert.ok(!page.classes.has("tk-only-video"), `${href}${ext ? " (extension)" : ""}: Netflix's page shows`);
      assert.deepEqual(plog, [], "the preview's soundtrack and subtitles are left alone");
    }
  }
});

test("in the extension: its video box stretches only the title's picture, and Netflix's end screen still shows", () => {
  // The extension stretches the title's picture into the space its bar and sidebar leave (content/netflix.js),
  // so the picture's own size can't tell any more whether Netflix still shows it full size: Netflix's box
  // around it can. Before, once stretched it always "filled", and the page stayed black over Netflix's end screen.
  const vars = { "--tk-side": "380px", "--tk-bar": "260px" };
  const page = watchPage(WATCH, { ext: true, vars, viewport: { w: 1440, h: 900 }, videos: [{ w: 1060, h: 640, parent: { w: 1440, h: 900 } }] });
  assert.ok(page.classes.has("tk-only-video"), "the title playing: only its picture, in the video box");
  const title = page.win.document.querySelectorAll("video")[0];
  assert.ok("data-tk-picture" in title.attrs, "marked as the picture the video box stretches");
  // A preview starts elsewhere on the page (Netflix's player is still full size): only the title is stretched.
  page.page({ videos: [{ w: 1060, h: 640, parent: { w: 1440, h: 900 } }, { w: 427, h: 241, parent: { w: 427, h: 241 } }] });
  page.tick();
  const [t2, preview] = page.win.document.querySelectorAll("video");
  assert.ok(page.classes.has("tk-only-video"));
  assert.ok("data-tk-picture" in t2.attrs && !("data-tk-picture" in preview.attrs), "the preview keeps its own size");
  // Stretched by the box, equal in size to the title: still not taken for it.
  page.page({ videos: [{ w: 1060, h: 640, parent: { w: 1440, h: 900 } }, { w: 1060, h: 640, parent: { w: 427, h: 241 } }] });
  page.tick();
  assert.ok("data-tk-picture" in page.win.document.querySelectorAll("video")[0].attrs, "the title's, whatever the stretched sizes say");
  // The title ends: Netflix shrinks its player into a corner (the picture itself still stretched by the box).
  page.page({ videos: [{ w: 1060, h: 640, parent: { w: 400, h: 225 } }] });
  page.tick();
  assert.ok(!page.classes.has("tk-only-video"), "Netflix's end screen shows");
  assert.deepEqual(page.win.document.querySelectorAll("video[data-tk-picture]"), [], "and nothing is stretched over it");
  // Without a box of Netflix's around it to measure, the picture's own size against the video box, as before.
  const bare = watchPage(WATCH, { ext: true, vars, viewport: { w: 1440, h: 900 }, videos: [{ w: 1060, h: 640 }] });
  assert.ok(bare.classes.has("tk-only-video"));
});

test("which of Netflix's players is the title's, and which pictures fill the window", () => {
  const L = lib();
  const movie = (s) => (s === "watch-1" ? 81946364 : 80000001);
  assert.equal(L.titleSession(["watch-1", "x-2"], "81946364", movie), "watch-1", "the one playing the title in the address");
  assert.equal(L.titleSession(["a", "b"], "81946364", (s) => (s === "a" ? "81946364" : "")), "a");
  assert.equal(L.titleSession(["watch-1", "motion-billboard-2"], "", null), "watch-1", "named for the watch page");
  assert.equal(L.titleSession(["s1", "s2"], "1", () => { throw new Error("no"); }), "s2", "unnamed: the newest, as before");
  assert.equal(L.titleSession(["s1", "previewModal-2"], "", null), "s1", "never a preview's");
  assert.equal(L.titleSession(["previewModal-2"], "", null), "");
  assert.equal(L.titleSession([], "1", null), "");
  assert.equal(L.titleSession(null, "1", null), "");
  assert.ok(L.fills({ width: 1415, height: 797 }, STAGE));
  assert.ok(L.fills({ width: 1415, height: 500 }, STAGE), "letterboxed");
  assert.ok(!L.fills({ width: 427, height: 241 }, STAGE), "the preview card in the owner's screenshot");
  assert.ok(L.fills(null, STAGE) && L.fills({ width: 1, height: 1 }, { w: 0, h: 0 }), "sizes not known: as before");
});

test("the subtitles follow the language being learned after it changes", () => {
  const ep = { audio_type: "video/netflix", language: "ar" };
  assert.equal(otherLanguageSubtitles(ep, 900, "es"), true, "Arabic subtitles kept, Spanish learned now: Netflix's Spanish ones instead");
  assert.equal(otherLanguageSubtitles(ep, 900, "ar"), false);
  assert.equal(otherLanguageSubtitles(ep, 0, "es"), false, "no words yet");
  assert.equal(otherLanguageSubtitles({ audio_type: "video/youtube", language: "ar" }, 900, "es"), false, "only Netflix titles");
  assert.equal(otherLanguageSubtitles({ audio_type: "video/netflix" }, 900, "ar"), false, "from before other languages: Arabic");
});

// The owner (2026-10-31): "while Im watching there should be a way for me to change between the audio
// track and the subtitle track (which tamkeen should automatically recognize and change in tamkeens
// player to the newly selected subtitles) … in arabic on netflix they will sometimes put subtitles in
// MSA and dialect, I want users to be able to switch it at will".
test("the player's Audio and Subtitles menus: Netflix's tracks, the language being learned first", () => {
  const page = watchPage(WATCH);
  page.tick();
  const s = J(page.api.state());
  const subs = trackMenu(s, "text", "ar");
  assert.deepEqual(subs.slice(0, 4).map((x) => [x.id, x.name, x.on]),
    [["off", "Off", false], ["T1", "Arabic (Lebanon) [CC]", false], ["T2", "Arabic (Lebanon)", true], ["T3", "Arabic", false]],
    "Off first, then the Arabic ones (the Lebanese ones chosen for the Lebanese speech, its closed captions told apart), MSA among them");
  assert.ok(subs.some((x) => x.id === "T7" && x.lang === "en"), "other languages Tamkeen teaches too");
  const audio = trackMenu(s, "audio", "ar");
  assert.deepEqual(audio.map((x) => [x.name, x.on]), [["Arabic (Lebanon) [Original]", true], ["Arabic", false], ["English", false]]);
  assert.ok(!audio.some((x) => x.off), "no Off for the sound");
  // Subtitles Tamkeen can't make words of are left out: drawn as pictures, or in a language it doesn't teach.
  const odd = { page: "watch", tracks: { textNow: "B", text: [{ id: "A", name: "Svenska", lang: "sv" }, { id: "B", name: "日本語", lang: "ja", image: true },
    { id: "C", name: "Español", lang: "es" }] } };
  assert.deepEqual(trackMenu(odd, "text", "es").map((x) => x.id), ["off", "C"]);
  assert.deepEqual(trackMenu({ page: "login" }, "text"), [], "nothing listed yet: the menus stay shut");
  assert.deepEqual(trackMenu(null, "audio"), []);
});

test("choosing MSA instead of the dialect: Netflix switches, and the subtitles showing are MSA's", () => {
  const page = watchPage(WATCH);
  page.tick();
  assert.deepEqual(selectedSubtitles(page.api.state()), { off: false, id: "T2", bcp47: "ar-LB", base: "ar", lang: "ar", name: "Arabic (Lebanon)",
    cc: false, image: false });
  const s = page.api.cmd("text", "T3"); // "Arabic" (MSA) in the Subtitles menu
  assert.equal(page.log.at(-1), "text T3");
  assert.deepEqual([selectedSubtitles(s).bcp47, s.manual.text, s.subs.status], ["ar", true, "manual"],
    "Tamkeen's transcript follows these (app/netflix.py selected_subtitles)");
  for (let i = 0; i < 4; i++) { page.wait(1000); page.tick(); }
  assert.equal(page.log.at(-1), "text T3", "never switched back to the dialect");
  assert.equal(selectedSubtitles(page.api.cmd("text", "off")).off, true, "Off: Tamkeen's captions hide");
});

test("the Netflix player: a soundtrack or subtitles chosen in the menus go to Netflix's player", async () => {
  const bridge = fakeBridge();
  const timers = fakeTimers();
  const media = createNetflixMedia(null, "80001001", { bridge, lang: "ar", place: false, timers, clock: () => 0 });
  assert.equal(await media.chooseTrack("text", "T3"), null, "not before Netflix's player is ready");
  await timers.run();
  await media.chooseTrack("text", "T3");
  await media.chooseTrack("audio", "#2");
  await media.chooseTrack("text", "off");
  await media.chooseTrack("seek", "5");
  assert.deepEqual(bridge.calls.filter((c) => c[0] === "do").map((c) => c.slice(1)), [["text", "T3"], ["audio", "#2"], ["text", "off"]]);
  media.dispose();
});

// ---------- netflix-browser.js (the Netflix window) ----------

function browsePage(href, { metadata = {}, links = [], toggles = [], session = {}, local = {}, later = false } = {}) {
  const listeners = {};
  const timers = [];
  const went = [];
  const watched = [];
  const clicked = [];
  let url = new URL(href);
  const store = (init) => { const m = new Map(Object.entries(init)); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), m }; };
  const sessionStorage = store(session);
  const localStorage = store(local);
  const el = (tag, text, extra = {}) => ({ tagName: tag, textContent: text, closest: () => null, click: () => clicked.push(text), ...extra });
  const linkEls = links.map(([text, path]) => el("A", text, { href: new URL(path, url).href }));
  const toggleEls = toggles.map((text) => el("DIV", text));
  const doc = {
    body: { appendChild() {} }, documentElement: { appendChild() {} },
    createElement: () => ({ style: {}, attachShadow: () => ({ appendChild() {} }), isConnected: true }),
    querySelector: () => null,
    querySelectorAll: (sel) => (/aria-haspopup/.test(sel) ? toggleEls : /a\[href/.test(sel) ? linkEls : sel === "video" ? [] : []),
    get title() { return "Netflix"; },
  };
  const win = {
    URL, document: doc, Promise, encodeURIComponent, String, Number, setTimeout: () => 0, clearTimeout() {},
    setInterval: (fn) => { timers.push(fn); return 0; },
    location: { get href() { return url.href; }, get hostname() { return url.hostname; }, get pathname() { return url.pathname; },
      get origin() { return url.origin; }, assign: (v) => went.push(v), replace: (v) => went.push(v) },
    history: { length: 2, back: () => went.push("back") },
    addEventListener: (type, fn) => { listeners[type] = fn; },
    sessionStorage, localStorage,
    fetch: async (u) => { const id = new URL(u).searchParams.get("movieid"); return { ok: !!metadata[id], json: async () => metadata[id] }; },
    pywebview: { api: { watch_title: async (id, info) => { watched.push([id, info]); return { ok: true }; } } },
    __tamkeenNetflix: { lang: "ar", names: ["Arabic", "العربية"], hosts: ["www.netflix.com", "netflix.com"],
      browse: ["https://www.netflix.com/browse/original-audio", "https://www.netflix.com/browse/audio", "https://www.netflix.com/browse/subtitles"],
      text: {} },
  };
  if (later) delete win.__tamkeenNetflix; // the extension: its settings come a moment later
  win.window = win;
  win.top = win;
  vm.runInNewContext(COMMON, win);
  vm.runInNewContext(BROWSER, win);
  const click = (target) => {
    const e = { button: 0, target, composedPath: () => [target], preventDefault() { this.prevented = true; }, stopImmediatePropagation() {} };
    listeners.click(e);
    return e;
  };
  const settle = () => new Promise((r) => setTimeout(r, 5));
  return { win, click, went, watched, clicked, settle, sessionStorage, localStorage, tick: () => timers.forEach((fn) => fn()), active: !!listeners.click,
    go(to) { url = new URL(to, url); } };
}

test("the Netflix window: does nothing on other websites", () => {
  assert.equal(browsePage("https://www.youtube.com/").active, false);
  assert.equal(browsePage("https://www.netflix.com.evil.example/browse").active, false);
  assert.equal(browsePage("https://www.netflix.com/browse").active, true);
});

test("the Netflix window: picking a film hands it to Tamkeen with its name", async () => {
  const page = browsePage("https://www.netflix.com/browse/original-audio/ar", {
    metadata: { 80001001: { video: { type: "movie", title: "بيت الجدة", runtime: 5400 } } } });
  const card = { tagName: "A", href: "https://www.netflix.com/watch/80001001?tctx=0%2C0", getAttribute: (k) => (k === "aria-label" ? "بيت الجدة" : null),
    querySelector: () => null, closest: () => null };
  const e = page.click(card);
  assert.ok(e.prevented, "Netflix doesn't start playing it here");
  await page.settle();
  assert.equal(page.watched.length, 1);
  const [id, info] = page.watched[0];
  assert.equal(id, "80001001");
  assert.equal(info.title, "بيت الجدة");
  assert.equal(info.duration, 5400);
  const other = page.click({ tagName: "A", href: "https://www.netflix.com/title/80001001", closest: () => null });
  assert.ok(!other.prevented, "a title's page is left to Netflix");
});

test("the Netflix window: a series opened by its own number becomes the episode Netflix would play", async () => {
  const page = browsePage("https://www.netflix.com/browse/original-audio/ar", {
    metadata: { 80002000: { video: { type: "show", title: "حكايات الحي", currentEpisode: 80002001,
      seasons: [{ seq: 1, episodes: [{ id: 80002001, seq: 1, title: "الصباح" }] }] } } } });
  page.click({ tagName: "A", href: "https://www.netflix.com/watch/80002000", getAttribute: () => null, querySelector: () => null, closest: () => null });
  await page.settle();
  const [id, info] = page.watched[0];
  assert.deepEqual([id, info.show, info.season, info.episode, info.episode_title], ["80002001", "حكايات الحي", 1, 1, "الصباح"]);
});

test("the Netflix window: a watch page opened by Netflix's own buttons is handed over and left", async () => {
  const page = browsePage("https://www.netflix.com/watch/81946364?trackId=1");
  await page.settle();
  assert.equal(page.watched[0][0], "81946364");
  assert.ok(page.went.includes("back"), "back to where the title was picked, so it doesn't play here too");
});

test("the Netflix window: chooses the language being learned on Browse by Languages", () => {
  const page = browsePage("https://www.netflix.com/browse/original-audio", { links: [["English", "/browse/original-audio/en"], ["Arabic", "/browse/original-audio/ar"]] });
  assert.deepEqual(page.clicked, ["Arabic"]);
  assert.equal(page.sessionStorage.getItem("tamkeen-nf-done"), "1");
  // A menu that builds its list only when opened: opened first, then the language picked.
  const menu = browsePage("https://www.netflix.com/browse/original-audio", { toggles: ["Original Language", "English"] });
  assert.deepEqual(menu.clicked, ["Original Language"]);
  menu.tick();
  assert.deepEqual(menu.clicked, ["Original Language", "English"]);
  // Already chosen: nothing clicked, and remembered for next time.
  const done = browsePage("https://www.netflix.com/browse/original-audio/ar", { toggles: ["Original Language", "Arabic"] });
  assert.deepEqual(done.clicked, []);
  assert.equal(done.localStorage.getItem("tamkeen-nf-language:ar"), "https://www.netflix.com/browse/original-audio/ar");
  // Next time it goes straight there.
  const again = browsePage("https://www.netflix.com/browse/original-audio", { local: { "tamkeen-nf-language:ar": "https://www.netflix.com/browse/original-audio/ar" } });
  assert.deepEqual(again.went, ["https://www.netflix.com/browse/original-audio/ar"]);
});

test("the Netflix window: Netflix's home instead of titles by language tries the other addresses", () => {
  const page = browsePage("https://www.netflix.com/browse");
  assert.deepEqual(page.went, ["https://www.netflix.com/browse/original-audio"]);
  page.tick();
  page.tick();
  page.tick();
  assert.deepEqual(page.went, ["https://www.netflix.com/browse/original-audio", "https://www.netflix.com/browse/audio",
    "https://www.netflix.com/browse/subtitles"], "then it stops and says to use Netflix's own menu");
  assert.equal(page.sessionStorage.getItem("tamkeen-nf-done"), "1");
});

// ---------- nfmedia.js ----------

function fakeBridge({ open = { ok: true, reused: false } } = {}) {
  const calls = [];
  const st = { ready: true, video: true, page: "watch", id: "80001001", t: 10, d: 120, paused: true, ended: false, rate: 1, error: "" };
  return {
    calls, st,
    open: async (...a) => { calls.push(["open", ...a]); return open; },
    place: async (r) => { calls.push(["place", r.visible]); return { ok: true }; },
    do: async (c, v) => { calls.push(["do", c, v]); if (c === "play") st.paused = false; if (c === "pause") st.paused = true; if (c === "seek") st.t = v; return { ok: true }; },
    state: async () => ({ ...st }),
    release: async () => { calls.push(["release"]); return { ok: true }; },
  };
}
function fakeTimers() {
  let queue = [];
  return {
    setTimeout: (fn) => { queue.push(fn); return queue.length; }, clearTimeout() {},
    async run(times = 1) {
      for (let k = 0; k < times; k++) {
        const now = queue;
        queue = [];
        now.forEach((fn) => fn());
        await new Promise((r) => setTimeout(r, 2));
      }
    },
  };
}

test("the Netflix player behaves like an <audio> element", async () => {
  const bridge = fakeBridge();
  const timers = fakeTimers();
  let clock = 0;
  const seen = [];
  const media = createNetflixMedia(null, "80001001", { bridge, lang: "ar", place: false, timers, clock: () => clock,
    onState: (s) => seen.push(s.page) });
  const events = [];
  for (const name of ["loadedmetadata", "play", "pause", "timeupdate", "seeked", "ended", "error"]) media.addEventListener(name, () => events.push(name));
  await timers.run();
  assert.deepEqual(bridge.calls[0], ["open", "80001001", "ar"]);
  assert.ok(events.includes("loadedmetadata") && events.includes("timeupdate"));
  assert.equal(media.duration, 120);
  assert.equal(media.currentTime, 10);
  assert.equal(media.paused, true);
  assert.deepEqual(seen.slice(0, 1), ["watch"]);
  // Play: at once on screen, and Netflix is told.
  await media.play();
  assert.equal(media.paused, false);
  assert.ok(bridge.calls.some((c) => c[1] === "play"));
  clock += 300;
  assert.ok(Math.abs(media.currentTime - 10.3) < 1e-9, "between answers the position runs on with the clock");
  clock += 5000;
  assert.ok(media.currentTime <= 10.6 + 1e-9, "but never far ahead of Netflix's last answer");
  // A jump: in seconds, and the position stays at the target until Netflix gets there.
  media.currentTime = 22;
  assert.equal(media.currentTime, 22);
  await timers.run(2);
  assert.deepEqual(bridge.calls.filter((c) => c[1] === "seek").pop(), ["do", "seek", 22]);
  assert.ok(events.includes("seeked"));
  // Rate and pause.
  media.playbackRate = 0.75;
  await timers.run();
  assert.deepEqual(bridge.calls.filter((c) => c[1] === "rate").pop(), ["do", "rate", 0.75]);
  media.pause();
  assert.equal(media.paused, true);
  assert.ok(events.includes("pause") && events.includes("play"));
  // The end, once; an error, once per message.
  bridge.st.ended = true;
  clock += 2000;
  await timers.run(2);
  assert.equal(events.filter((e) => e === "ended").length, 1);
  bridge.st.error = "Pardon the interruption";
  await timers.run(2);
  assert.equal(events.filter((e) => e === "error").length, 1);
  assert.equal(media.errorMessage, "Pardon the interruption");
  // Load afresh, then let go.
  await media.reload();
  assert.deepEqual(bridge.calls.filter((c) => c[0] === "open").pop(), ["open", "80001001", "ar", true]);
  media.dispose();
  await timers.run();
  assert.deepEqual(bridge.calls.at(-1), ["release"]);
});

test("the Netflix player: reopened mid-title (the page drawn afresh), it carries on where it is", async () => {
  const bridge = fakeBridge({ open: { ok: true, reused: true, t: 41.5 } });
  const timers = fakeTimers();
  const media = createNetflixMedia(null, "80001001", { bridge, place: false, timers, clock: () => 0 });
  await timers.run();
  media.currentTime = 40; // the place kept by the page a moment ago
  await timers.run();
  assert.ok(!bridge.calls.some((c) => c[1] === "seek"), "no jump back of a second or two");
  media.currentTime = 90;
  await timers.run();
  assert.ok(bridge.calls.some((c) => c[1] === "seek" && c[2] === 90), "a real jump still goes through");
  const failed = createNetflixMedia(null, "1", { bridge: { ...fakeBridge({ open: { ok: false, error: "No Netflix here" } }) }, place: false, timers });
  let error = "";
  failed.addEventListener("error", () => { error = failed.errorMessage; });
  await timers.run();
  assert.equal(error, "No Netflix here");
});

function fakeWindow() {
  const handlers = {};
  const els = [];
  const reports = [];
  const frames = [];
  const doc = { hidden: false, body: {}, addEventListener() {}, removeEventListener() {}, querySelectorAll: () => els };
  const win = {
    document: doc, innerWidth: 1280, innerHeight: 800,
    requestAnimationFrame: (fn) => { frames.push(fn); return frames.length; }, cancelAnimationFrame() {},
    frame: () => frames.splice(0).forEach((fn) => fn()),
    setInterval: (fn) => { handlers.interval = fn; return 1; }, clearInterval() {},
    addEventListener: (t, fn) => { handlers[t] = fn; }, removeEventListener() {},
    ResizeObserver: class { constructor(fn) { handlers.resize = fn; } observe() {} disconnect() {} },
    MutationObserver: class { constructor(fn) { handlers.mutate = fn; } observe() {} disconnect() {} },
  };
  return { win, handlers, els, reports };
}

test("the stage's place is reported when it changes, and hidden under a box", () => {
  const { win, handlers, els } = fakeWindow();
  let box = { left: 8, top: 160, width: 722, height: 406 };
  const stage = { isConnected: true, getBoundingClientRect: () => ({ ...box, right: box.left + box.width, bottom: box.top + box.height }) };
  const reports = [];
  const stop = watchPlacement(stage, (r) => reports.push(r), win);
  assert.deepEqual(reports[0], { x: 8, y: 160, w: 722, h: 406, vw: 1280, vh: 800, visible: true });
  handlers.interval();
  assert.equal(reports.length, 1, "nothing changed: nothing reported");
  box = { left: 8, top: 160, width: 722, height: 250 };
  handlers.resize();
  handlers.resize();
  win.frame();
  assert.equal(reports.at(-1).h, 250);
  assert.equal(reports.length, 2, "several changes in one frame: one report");
  els.push({ hidden: false, closest: () => null, getBoundingClientRect: () => ({ left: 300, top: 300, right: 900, bottom: 500, width: 600, height: 200 }) });
  handlers.mutate();
  win.frame();
  assert.equal(reports.at(-1).visible, false, "a box over the stage hides the video");
  els.pop();
  handlers.mutate();
  win.frame();
  assert.equal(reports.at(-1).visible, true);
  stop({ hide: false });
  assert.equal(reports.at(-1).visible, true, "drawn afresh: left where it is");
  const again = watchPlacement(stage, (r) => reports.push(r), win);
  again();
  assert.equal(reports.at(-1).visible, false, "the player left: hidden");
});

test("only a box that is shown over the stage counts", () => {
  const rect = { x: 0, y: 100, w: 700, h: 400 };
  const box = (r, extra = {}) => ({ hidden: false, closest: () => null, getBoundingClientRect: () => r, ...extra });
  const doc = (list) => ({ querySelectorAll: () => list });
  assert.equal(coveredBy(doc([box({ left: 800, top: 100, right: 1000, bottom: 300, width: 200, height: 200 })]), rect), false, "beside it");
  assert.equal(coveredBy(doc([box({ left: 600, top: 450, right: 900, bottom: 700, width: 300, height: 250 })]), rect), true, "over a corner");
  assert.equal(coveredBy(doc([box({ left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 })]), rect), false, "not shown");
  assert.equal(coveredBy(doc([box({ left: 0, top: 0, right: 900, bottom: 900, width: 900, height: 900 }, { hidden: true })]), rect), false, "hidden");
});

// ---------- 2026-12: Netflix's player with the newer subtitle calls, and without its API ----------

test("in Netflix's page: a player with only getTimedTextTrackList / setTimedTextTrack still gets the subtitles chosen", () => {
  // The student's "the captions didn't really work": asking only for getTextTrackList found no subtitles,
  // so none were chosen and Netflix downloaded none.
  const page = watchPage("https://www.netflix.com/watch/81946364", { api: "timed" });
  page.tick();
  assert.deepEqual(page.log, ["text T2"], "Lebanese Arabic subtitles chosen through setTimedTextTrack");
  const s = page.api.state();
  assert.equal(s.api, "timed");
  assert.equal(s.subs.status, "chosen");
  assert.equal(s.tracks.text.length, REAL_TRACKS.length - 1, "the Subtitles menu has Netflix's list");
  assert.equal(s.tracks.textNow, "T2");
  page.api.cmd("text", "T11");
  assert.deepEqual(page.log, ["text T2", "text T11"], "the menu's choice goes through the newer call too");
  assert.equal(page.api.state().tracks.textNow, "T11");
});

test("in Netflix's page: without Netflix's player API the <video> keeps the subtitles in step (and is never seeked)", () => {
  const page = watchPage("https://www.netflix.com/watch/81946364", { api: "none" });
  page.tick();
  const s = page.api.state();
  assert.deepEqual([s.page, s.ready, s.api, s.t, s.d, s.paused], ["watch", false, "video", 34.5, 1500, false]);
  page.api.cmd("pause");
  page.api.cmd("seek", 99);
  page.api.cmd("play");
  assert.deepEqual(page.log, ["video pause", "video play"], "play and pause on the picture; no seeking around Netflix");
});

test("an extension too old for Netflix is noticed, and the update link goes to the right place", () => {
  const page = (version) => ({ documentElement: { dataset: version === null ? {} : { tamkeenExtension: version } } });
  for (const v of ["0.35.0", "0.50.0", "0.88.0"]) assert.equal(extensionOld(page(v)), true, v);
  for (const v of [EXTENSION_MIN, "0.88.10", "0.98.1", "1.0.0"]) assert.equal(extensionOld(page(v)), false, v);
  assert.equal(extensionOld(page(null)), false, "no extension isn't an old one");
  assert.equal(extensionOld(page("dev")), false, "a version that can't be read isn't called old");
  const link = extensionUpdateLink("Mozilla/5.0 Chrome/149.0.0.0 Safari/537.36", "es");
  if (!CHROME_WEB_STORE_URL) assert.ok(link.startsWith(EXTENSION_PAGE) && link.endsWith("#updating"), link);
  assert.match(readFileSync(new URL("../../extension/install.html", import.meta.url), "utf8"), /id="updating"/);
});
