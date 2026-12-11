// A picture on the back of a flashcard (prototype "card_pictures"): found with Openverse (api.openverse.org)
// by the card's short meaning ("dog"), or the learner's own photo. No screen code here (the tests run it
// without a browser); the picker is components/picturepick.js and the picture on a card components/cardpic.js.
//
// Openverse's rules (docs.openverse.org/terms_of_service.html, read 2026-11-23) and what this file does for them:
//   - Anonymous use is allowed, within its rate limits: per device 20 searches a minute, 200 a day, and 1000
//     thumbnails a day (the X-RateLimit headers). Every device asks Openverse itself (each from its own address,
//     never through the web app's Cloudflare go-between: Openverse answers web pages, Access-Control-Allow-Origin *),
//     so no one address asks for everybody. "Add pictures" for many cards goes one card every BATCH_GAP_MS and stops
//     for the day at BATCH_DAY_CAP searches (leaving room for the picker); a 429 stops it at once.
//   - No key: an app key ("standard" tier) is optional and only raises the limits, and a key inside an app anyone
//     can open is no secret. Nothing personal is sent: only the words searched for, no-referrer, no cookies.
//   - "Must not scrape the catalog": a search is only ever for one card's meaning, and only the one picture chosen
//     is downloaded (as Openverse's own small thumbnail).
//   - Attribution: each picture keeps its creator, licence and source link with the card, and the card shows
//     "Photo: name · CC BY 2.0" linking to the source (creditText).
//   - "Made using Openverse but not endorsed or certified by Openverse": the picker and Settings say so (NOTICE).
//   - Only licences that allow commercial use (Tamkeen will be a paid app): CC0, public domain, CC BY, CC BY-SA.
//     Never NC (non-commercial) or ND (no derivatives). Openverse's own license_type=commercial lets ND through,
//     so the list is given exactly, and every result is checked again here (cleanResult).
//
// Wikimedia Commons (commons.wikimedia.org) is the backup (the owner's pick, 2026-11-29: "Card pictures B"; prototype
// "card_pictures_commons" until he says release), asked when Openverse is down, refuses, or finds nothing (findPictures). Its rules (Wikimedia User-Agent policy, API etiquette,
// Robot policy, Commons:Licensing and reuse pages, read 2026-11-29):
//   - No key or account. Every request names the app (Api-User-Agent: a browser's own User-Agent can't be set):
//     "Tamkeen/1.0 (https://learntamkeen.com)", a website and no personal email, as the policy allows. One request at a
//     time and far under 5 a second (a card every BATCH_GAP_MS). Thumbnails only, at a standard width (COMMONS_THUMB).
//   - Commons accepts no non-commercial or no-derivatives files; even so only the same four licences are kept, read from
//     each file's own licence (commonsLicense). Files with personality-rights, trademark or similar warnings are
//     skipped (their commercial use may need consent), as are files Commons marks non-free.
//   - Commons has no safe search: a file whose title, description or categories name nudity, sex, gore and the like is
//     skipped (UNSAFE), so is one filed under people (birth years, portraits, musicians...: the wrong "Run" for "run",
//     and a person's picture may need their consent), and paintings, drawings, maps, diagrams and logos come last (ART).
//   - The right meaning: Wikidata (same rules) is asked which item the word names exactly ("apple" the fruit, never Apple
//     Inc, a company, song or name: NOT_A_THING); Commons then gives files that depict that item, else a plain search.
//   - Commons answers web pages (Access-Control-Allow-Origin *, Api-User-Agent allowed), so every version asks it itself.
//
// Where a picture lives: a small JPEG (PICTURE_SIDE px at most, about 20-30 KB) as its own file in the learner's
// Drive app folder, p_<card uid>_<version>.jpg (app/sync/engine.py, mobile/src/js/sync.js), and a copy on each
// device, so it shows offline. The card itself only carries `picture`, a short JSON text: its version and credit.

import { feature } from "./prototype.js";
import { EXCLUDED_SOURCES, unsafeMeta, unsafeOpenverse, unsafeQuery, unsafeText } from "./picturesafe.js";

/** Is the content filter on (picturesafe.js; row picture_filter, on for everyone unless the owner says otherwise)? */
export const filterOn = () => feature("picture_filter");
/** Is this search one no picture is looked for (picturesafe.js unsafeQuery, with the filter on)? */
export const blockedQuery = (query) => filterOn() && !!unsafeQuery(query);

export const API = "https://api.openverse.org/v1/images/";
export const LICENSES = ["cc0", "pdm", "by", "by-sa"];
export const PICTURE_SIDE = 360;
export const QUALITY = 0.75;
export const MAX_BYTES = 400 * 1024;       // what a device accepts as a card's picture (the server too)
export const PAGE_SIZE = 12;               // pictures shown in the picker at a time
export const BATCH_GAP_MS = 4000;          // "Add pictures": one card every 4 s (15 a minute, under 20)
export const BATCH_DAY_CAP = 150;          // ... and at most 150 searches a day on this device (of Openverse's 200)
export const DOWN = "Openverse isn't answering right now. Try again later.";
export const TIMEOUT_MS = 20000;          // a search that hasn't answered by then is given up on
export const NOTICE = "Pictures found with Openverse. Tamkeen isn't endorsed or certified by Openverse.";
export const NOTICE_BOTH = "Pictures found with Openverse and Wikimedia Commons. Tamkeen isn't endorsed or certified by either.";
/** Is Wikimedia Commons the backup here (prototype mode, until the owner releases it)? */
export const commonsOn = () => feature("card_pictures_commons");
/** The notice for wherever pictures are found ("made with Openverse, not endorsed": Openverse's terms). */
export const noticeText = () => (commonsOn() ? NOTICE_BOTH : NOTICE);
export const BOTH_DOWN = "The picture sites aren't answering right now. Try again later.";
export const COMMONS_API = "https://commons.wikimedia.org/w/api.php";
export const APP_AGENT = "Tamkeen/1.0 (https://learntamkeen.com)";
export const COMMONS_THUMB = 500;         // a standard thumbnail width (others are refused); made 360 px on the device

const SOURCES = ["openverse", "commons"];  // where a found picture came from (app/pictures.py SOURCES)
const LICENSE_NAMES = { cc0: "CC0", pdm: "Public domain", by: "CC BY", "by-sa": "CC BY-SA" };
const SAFE_ID = /^[A-Za-z0-9-]{1,64}$/;
const VERSION = /^[a-f0-9]{8,16}$/;

/** What to search Openverse for: the card's short meaning, its first sense only, without "to " / "a " / "the ",
 * brackets or notes ("to eat (food); meal" → "eat"). "" when there is nothing to search for. */
export function searchQuery(meaning) {
  let s = String(meaning || "").replace(/\([^)]*\)|\[[^\]]*\]|\{[^}]*\}/g, " ");
  s = s.split(/[;,/|•·\n]| - | – /)[0] || "";
  s = s.replace(/[“”"«»…?!.:]+/g, " ").replace(/\s+/g, " ").trim();
  s = s.replace(/^(to|a|an|the|be)\s+(?=\S)/i, "").replace(/^(to|a|an|the)\s+(?=\S)/i, "");
  const words = s.split(" ").filter(Boolean).slice(0, 4);
  return words.join(" ").slice(0, 60);
}

/** The search address: only the licences that allow commercial use, nothing marked mature. */
export function searchUrl(query, { page = 1, pageSize = PAGE_SIZE } = {}) {
  const q = new URLSearchParams({ q: String(query || "").slice(0, 200), license: LICENSES.join(","), mature: "false",
                                  page_size: String(pageSize), page: String(Math.max(1, Math.min(20, page | 0))) });
  // (collections known for nudity in art, graphic medical pictures and 3D models: never asked, picturesafe.js)
  if (filterOn()) q.set("excluded_source", EXCLUDED_SOURCES.join(","));
  return `${API}?${q}`;
}

const text = (x, n) => String(x == null ? "" : x).replace(/\s+/g, " ").trim().slice(0, n);
const httpsUrl = (x) => (/^https?:\/\/[^\s"<>]+$/i.test(String(x || "")) ? String(x).slice(0, 500) : "");

/** One search result as the picker uses it, or null when it may not be used (a licence that isn't allowed, no
 * id, marked mature, or no thumbnail). */
export function cleanResult(r) {
  if (!r || typeof r !== "object") return null;
  const license = String(r.license || "").toLowerCase();
  if (!LICENSES.includes(license) || r.mature === true || !SAFE_ID.test(String(r.id || ""))) return null;
  // (Openverse's own mark for a result that may be sensitive: skipped, students use this)
  if (Array.isArray(r.unstable__sensitivity) && r.unstable__sensitivity.length) return null;
  const thumb = httpsUrl(r.thumbnail) || `${API}${r.id}/thumb/`;
  return {
    id: String(r.id), thumb, title: text(r.title, 200), creator: text(r.creator, 120), creator_url: httpsUrl(r.creator_url),
    license, license_version: text(r.license_version, 10), license_url: httpsUrl(r.license_url),
    source: httpsUrl(r.foreign_landing_url), provider: text(r.source || r.provider, 40),
    width: Number(r.width) || 0, height: Number(r.height) || 0,
    // (its tags, only to rank the results: rankPictures. Not kept with the card.)
    tags: (Array.isArray(r.tags) ? r.tags : []).slice(0, 30).map((t) => text(t && t.name, 40)).filter(Boolean),
  };
}

/** Search Openverse. `fetcher` is fetch (tests give their own). Returns {results, pages}; a refused search throws
 * an Error whose `rate` is true when it was the rate limit (try again later). */
export async function searchPictures(query, { page = 1, pageSize = PAGE_SIZE, fetcher = globalThis.fetch, timeoutMs = TIMEOUT_MS } = {}) {
  const q = String(query || "").trim();
  if (!q || blockedQuery(q)) return { results: [], pages: 0, ...(q ? { blocked: true } : {}) };
  let res;
  const stop = typeof AbortController === "function" ? new AbortController() : null;
  const timer = stop ? setTimeout(() => stop.abort(), timeoutMs) : 0;
  try {
    res = await fetcher(searchUrl(q, { page, pageSize }), { credentials: "omit", referrerPolicy: "no-referrer", headers: { Accept: "application/json" },
                                                          ...(stop ? { signal: stop.signal } : {}) });
  } catch {
    // (A refused or timed-out search while the device is online is Openverse having trouble: its error pages carry no
    // header that lets a web page read them, so they look like a lost connection here. Seen 2026-11-23.)
    const online = typeof navigator === "undefined" || navigator.onLine !== false;
    if ((stop && stop.signal.aborted) || online) throw Object.assign(new Error(DOWN), { down: true });
    throw Object.assign(new Error("Couldn't reach Openverse. Check the internet connection and try again."), { offline: true });
  } finally {
    clearTimeout(timer);
  }
  if (res.status === 429) {
    throw Object.assign(new Error("Openverse asks Tamkeen to slow down: try again in a while."), { rate: true });
  }
  if (!res.ok) throw Object.assign(new Error(`Openverse didn't answer (${res.status}). Try again later.`), { down: res.status >= 500 });
  const data = await res.json();
  const results = (Array.isArray(data && data.results) ? data.results : [])
    .filter((r) => !(filterOn() && unsafeOpenverse(r)))  // (its title, tags, maker, links: picturesafe.js)
    .map(cleanResult).filter(Boolean);
  return { results, pages: Math.max(0, Number(data && data.page_count) || 0) };
}

// ---------------------------------------------------------------- Wikimedia Commons, the backup

// Words that, in a file's title, description or categories, mean it isn't for a student's flashcard.
const UNSAFE = /\b(nud(e|es|ity|ism|ist|ists)|naked|sex(ual|uality|y)?|erotic\w*|porn\w*|genital\w*|penis|phallus|vagina|vulva|breasts?|nipples?|topless|bare[- ]chested|buttocks|bdsm|fetish\w*|lingerie|underwear|bikinis?|corpses?|dead bod(y|ies)|gore|wounds?|injur(y|ies)|autopsy|executions?|lynching|torture|hanging|suicide|swastikas?|nazis?|drugs?|cannabis)\b/i;
// Kinds of file ranked after photos (a painting or a map is rarely what a word's card wants).
const ART = /\b(paintings?|drawings?|illustrations?|engravings?|lithographs?|etchings?|sculptures?|statues?|manuscripts?|artworks?|frescos?|mosaics?|posters?|logos?|maps?|diagrams?|charts?|flags?|coats? of arms|screenshots?|icons?|cartoons?|caricatures?|clip ?art|stamps?|banknotes?|coins?)\b/i;
// Commons' marks of a good picture (chosen by its community).
const GOOD = /\b(featured pictures|quality images|valued images)\b/i;
// Categories of pictures of people: skipped (a name that happens to match, and a person's picture may need consent).
const PEOPLE = /\b(\d{3,4} births|\d{3,4} deaths|births|deaths|portraits?|people of|musicians|singers|rappers|actors|actresses|politicians|athletes|footballers|basketball players|baseball players|celebrities|interviews?|headshots?|selfies?|press conferences?|speeches|speaking at)\b/i;
// Commons' own warnings on a file whose commercial use may need someone's consent (a person, a trademark, a design...).
const RESTRICTED = /personality|trademark|insignia|ngo|costume|design|currency/i;
const plain = (html) => String(html || "").replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/&quot;/g, '"')
  .replace(/&#0?39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();

/** A Commons file's licence as one of ours ({license, version}), or null when it isn't one we keep. */
export function commonsLicense(short) {
  const s = String(short || "").trim();
  if (/\bn[cd]\b/i.test(s)) return null;
  if (/^cc0\b/i.test(s)) return { license: "cc0", version: "" };
  if (/^(public domain|pd\b|pd-)/i.test(s)) return { license: "pdm", version: "" };
  const m = /^cc[- ]by(-sa)?[- ](\d\.\d)\b/i.exec(s);
  return m ? { license: m[1] ? "by-sa" : "by", version: m[2] } : null;
}

/** One Commons file (a page of the search's answer) as a picker result, or null when it may not be used. */
export function commonsResult(page, query = "") {
  const ii = page && Array.isArray(page.imageinfo) ? page.imageinfo[0] : null;
  if (!ii || !SAFE_ID.test(String(page.pageid || ""))) return null;
  const meta = ii.extmetadata || {};
  const val = (k) => (meta[k] && meta[k].value != null ? String(meta[k].value) : "");
  if (!/^image\/(jpeg|png|webp)$/i.test(String(ii.mime || ""))) return null;
  if (val("NonFree") && val("NonFree") !== "false") return null;
  if (RESTRICTED.test(val("Restrictions"))) return null;
  const lic = commonsLicense(val("LicenseShortName"));
  if (!lic) return null;
  const title = text(plain(val("ObjectName")) || String(page.title || "").replace(/^File:/, "").replace(/\.[a-z0-9]+$/i, ""), 200);
  const cats = val("Categories").replace(/\|/g, " · ");
  if (UNSAFE.test(`${title} ${plain(val("ImageDescription"))} ${cats}`) || PEOPLE.test(`${title} ${cats}`)) return null;
  if (filterOn() && unsafeText(`${title} ${plain(val("ImageDescription"))} ${cats} ${plain(val("Artist"))} ${ii.descriptionurl || ""}`)) {
    return null;  // (the content filter's words, in every language: picturesafe.js)
  }
  const thumb = httpsUrl(ii.thumburl);
  if (!thumb || (Number(ii.width) || 0) < 200) return null;
  // (Commons' own order is kept, a good picture a little ahead, paintings, maps and the like behind)
  let score = 0;
  if (GOOD.test(cats)) score += 1;
  if (ART.test(`${title} ${cats}`)) score -= 3;
  return {
    id: String(page.pageid), thumb, title, creator: text(plain(val("Artist")), 120), creator_url: "",
    license: lic.license, license_version: lic.version, license_url: httpsUrl(val("LicenseUrl")),
    source: httpsUrl(ii.descriptionurl), provider: "wikimedia", origin: "commons",
    width: Number(ii.width) || 0, height: Number(ii.height) || 0, score, index: Number(page.index) || 0,
    tags: cats.split(" · ").map((c) => text(c, 60)).filter(Boolean).slice(0, 30),  // (its categories, to rank it: rankPictures)
  };
}

/** The Commons search address: files (bitmaps) matching the words, or depicting Wikidata item `item` ("Q89"), with
 * licence, author, categories and a thumbnail. */
export function commonsUrl(query, { page = 1, pageSize = 20, item = "" } = {}) {
  const words = String(query || "").slice(0, 200);
  // (the words AND the item: a file only depicting an apple somewhere in a market scene doesn't rank first)
  const what = /^Q\d{1,12}$/.test(item) ? `${words} haswbstatement:P180=${item}` : words;
  const q = new URLSearchParams({
    action: "query", format: "json", origin: "*", generator: "search", gsrnamespace: "6",
    gsrsearch: `${what} filetype:bitmap`, gsrlimit: String(pageSize),
    gsroffset: String((Math.max(1, Math.min(20, page | 0)) - 1) * pageSize), prop: "imageinfo",
    iiprop: "url|extmetadata|mime|size", iiurlwidth: String(COMMONS_THUMB),
    iiextmetadatafilter: "LicenseShortName|LicenseUrl|Artist|Restrictions|NonFree|Categories|ObjectName|ImageDescription",
  });
  return `${COMMONS_API}?${q}`;
}

// Wikidata items that are not the everyday thing a word names (Apple Inc, a song, a surname...).
const NOT_A_THING = /\b(company|corporation|business|record label|label|song|single by|album|band|musical group|rock group|pop group|film|movie|television|tv series|book series|film series|episode|audio track|track by|given name|family name|surname|name|village|parish|town|city|municipality|county|province|commune|river in|ship|sloop|video game|software|framework|service|brand|trademark|magazine|newspaper|novel|book by|character|fictional|franchise|comics?|manga|anime|musician|singer|rapper|politician|president|governor|actor|actress|footballer|wikimedia|disambiguation|journal|website|organization|team|club)\b/i;

let wikidataRest = 0;  // (Wikidata asked Tamkeen to slow down: not asked again before then)
/** Wikidata's items for `words` in language `lang` (wbsearchentities: id, label, description, what matched), null when
 * Wikidata doesn't answer (or asked to wait: then not asked again for as long as it said). One request. */
async function wikidataSearch(words, lang, { fetcher, timeoutMs }) {
  if (Date.now() < wikidataRest) return null;
  const q = new URLSearchParams({ action: "wbsearchentities", search: words, language: lang, uselang: "en", type: "item", limit: "10",
                                  format: "json", origin: "*" });
  const stop = typeof AbortController === "function" ? new AbortController() : null;
  const timer = stop ? setTimeout(() => stop.abort(), timeoutMs) : 0;
  try {
    const res = await fetcher(`https://www.wikidata.org/w/api.php?${q}`, { credentials: "omit", referrerPolicy: "no-referrer",
      headers: { Accept: "application/json", "Api-User-Agent": APP_AGENT }, ...(stop ? { signal: stop.signal } : {}) });
    if (res.status === 429) {
      const wait = Number(res.headers && typeof res.headers.get === "function" ? res.headers.get("retry-after") : 0) || 60;
      wikidataRest = Date.now() + Math.min(3600, Math.max(10, wait)) * 1000;
    }
    if (!res.ok) return null;
    const data = await res.json();
    return (Array.isArray(data && data.search) ? data.search : []).filter((x) => x && /^Q\d{1,12}$/.test(String(x.id || "")));
  } catch {
    return null;  // (no help from Wikidata: the plain search is used)
  } finally {
    clearTimeout(timer);
  }
}

// Small words, and words that say nothing a picture could show, left out of a meaning's words (senseWords).
const STOP_WORDS = new Set([
  "a", "an", "the", "of", "to", "in", "on", "at", "by", "for", "from", "with", "without", "and", "or", "as", "is",
  "are", "be", "been", "its", "it", "that", "which", "who", "whom", "this", "these", "those", "their", "his", "her",
  "into", "onto", "off", "out", "up", "down", "over", "under", "than", "then", "also", "used", "use", "using", "one",
  "two", "four", "any", "all", "some", "such", "other", "others", "form", "type", "kind", "part", "member", "item",
  "thing", "things", "object", "objects", "group", "set", "class", "instance", "something", "someone", "person",
  "people", "professional", "profession", "occupation", "position", "role", "field", "area", "order", "taxon",
  "species", "genus", "family", "category", "concept", "process", "state", "general", "common", "usually", "often",
  "typically", "especially", "various", "certain", "large", "small", "long", "short", "new", "old", "major", "minor",
  "main", "earth's", "adj", "adv", "noun", "verb", "pl", "masc", "fem"
]);
/** A word's rough stem, to compare words in a title or tags with a meaning's ("mammals" and "mammal", "medical" and
 * "medicine": the first five letters of the word without a plural s). */
export const stemOf = (w) => {
  let x = String(w || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
  if (x.length > 4 && /[^s]s$/.test(x)) x = x.slice(0, -1);
  return x.slice(0, 5);
};
/** The stems of the words in `text` that say something (no small words, nothing under 3 letters). */
export function stemsOf(text) {
  const out = new Set();
  for (const w of String(text || "").toLowerCase().split(/[^\p{L}\p{N}']+/u)) {
    if (w.length >= 3 && !STOP_WORDS.has(w)) out.add(stemOf(w));
  }
  return out;
}

/** The words in brackets that say which meaning a card's word has ("spring (season)" → season, "letter (of the
 * alphabet); handwriting" → alphabet). Not grammar notes ("(adj.)") or other forms ("(doctora: female doctor)"). */
export function meaningHints(meaning) {
  const first = (String(meaning || "").split(/[;,/|•·\n]| - | – /)[0] || "");
  const out = [];
  for (const m of first.matchAll(/\(([^)]{1,60})\)/g)) {
    if (/[:=]/.test(m[1])) continue;
    for (const w of stemsOf(m[1])) out.push(w);
  }
  return out.slice(0, 4);
}

const exactly = (x, w) => {  // (an item named `w` itself, or by one of its other names: never an acronym, "BAT" for "bat")
  const said = String((x.match && x.match.text) || x.label || "");
  return (said.toLowerCase() === w && said !== said.toUpperCase()) || String(x.label || "").toLowerCase() === w;
};
const SENSES_KEY = "tk_pic_senses";  // (what Wikidata said for a card's word, kept on the device: asked once per word)
function sensesKept() {
  try {
    const all = JSON.parse(localStorage.getItem(SENSES_KEY) || "{}");
    return all && typeof all === "object" && !Array.isArray(all) ? all : {};
  } catch { return {}; }
}
function keepSense(key, sense) {
  try {
    const all = sensesKept();
    delete all[key];
    all[key] = sense || 0;
    const keys = Object.keys(all);
    for (const k of keys.slice(0, Math.max(0, keys.length - 400))) delete all[k];  // (the 400 newest)
    localStorage.setItem(SENSES_KEY, JSON.stringify(all));
  } catch { /* no storage: asked again next time */ }
}

/** The card's meaning as a Wikidata item, to find its pictures by: {id, label, words (stems of words that go with that
 * meaning), avoid (stems of the word's other meanings), not (films, series, brands... named with the word: "doctor who")},
 * or null when Wikidata knows no thing of that name. `word` and `lang`: the card's own word in its language. The item
 * both name is the meaning ("doctor" and "médico": physician, never a doctoral degree or Doctor Who; "spring" and
 * "primavera": the season). `hints`: meaningHints. Wikidata is asked once or twice, one request after the other, and
 * its answer kept on the device (SENSES_KEY: the words looked up, nothing else), so a word is looked up once. */
export async function cardSense(query, { word = "", lang = "", hints = [], fetcher = globalThis.fetch, timeoutMs = TIMEOUT_MS } = {}) {
  const w = String(query || "").trim().toLowerCase();
  if (!w) return null;
  const own = String(word || "").trim();
  const ask = own && lang && lang !== "en" && own.toLowerCase() !== w;
  const key = `${w}\n${ask ? `${lang}:${own}` : ""}\n${hints.join(" ")}`;
  const cache = fetcher === globalThis.fetch && typeof localStorage !== "undefined";  // (tests give their own fetcher: never kept)
  if (cache) {
    const kept = sensesKept()[key];
    if (kept !== undefined) return kept || null;
  }
  const en = await wikidataSearch(w, "en", { fetcher, timeoutMs });
  if (!en) return null;  // (Wikidata not answering: nothing kept, asked again next time)
  let sure = true;
  const things = en.filter((x) => exactly(x, w) && x.description && !NOT_A_THING.test(String(x.description)));  // (no description: too little known)
  let sense = null;
  if (things.length) {
    const listed = ask ? await wikidataSearch(own, lang, { fetcher, timeoutMs }) : [];
    if (!listed) sure = false;  // (the card's own word not looked up: this meaning is used, but not kept)
    const theirs = new Set((listed || []).map((x) => x.id));
    const said = (x) => `${x.label || ""} ${x.description || ""} ${(x.match && x.match.text) || ""}`;
    const rank = (x, i) => [hints.some((h) => stemsOf(said(x)).has(h)) ? 0 : 1, theirs.has(x.id) ? 0 : 1,
                            theirs.has(x.id) && String(x.label || "").toLowerCase() !== w ? 1 : 0, i];
    const order = things.map((x, i) => [rank(x, i), x]).sort((a, b) => {
      for (let k = 0; k < 4; k++) if (a[0][k] !== b[0][k]) return a[0][k] - b[0][k];
      return 0;
    });
    const pick = order[0][1];
    const words = stemsOf(said(pick));
    for (const h of hints) words.add(h);
    const self = stemsOf(w);
    for (const x of self) words.delete(x);
    const avoid = new Set();
    // (the word's other meanings, unless the card's own word has them too: "fire" and "fuego" both name a blaze)
    for (const x of things) if (x !== pick && !theirs.has(x.id)) for (const st of stemsOf(said(x))) if (!words.has(st) && !self.has(st)) avoid.add(st);
    // (films, series, brands, software... whose name has the word in it: "Doctor Who", "Spring Framework"; never "house mouse")
    const not = [];
    for (const x of en) {
      const name = String(x.label || "").toLowerCase().replace(/[^\p{L}\p{N}' -]+/gu, " ").replace(/\s+/g, " ").trim();
      const rest = name.split(" ").filter((p) => p !== w);
      if (x === pick || x.id === pick.id || !NOT_A_THING.test(String(x.description || "")) || !new RegExp(`(^| )${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}( |$)`).test(name)) continue;
      if (!rest.length || rest.every((p) => p === "the" || p === "a" || p === "an") || name.length > 40) continue;  // (never "the teacher")
      if (!not.includes(name)) not.push(name);
    }
    sense = { id: pick.id, label: String(pick.label || ""), words: [...words].slice(0, 24), avoid: [...avoid].slice(0, 24), not: not.slice(0, 3) };
  }
  if (cache && sure) keepSense(key, sense);
  return sense;
}

/** The Wikidata item a word names exactly ("apple" → Q89, the fruit; "doctor" → physician), or "" (no such item, or only
 * a company, song, name... of that name). One request (wbsearchentities). */
export async function wikidataItem(word, { fetcher = globalThis.fetch, timeoutMs = TIMEOUT_MS } = {}) {
  const sense = await cardSense(word, { fetcher, timeoutMs });
  return sense ? sense.id : "";
}

/** Search Wikimedia Commons (the same answer shape as searchPictures). Throws `down` / `offline` errors like it. First
 * the files depicting the word's Wikidata item (wikidataItem), else (or when none) a plain search for the words. */
export async function searchCommons(query, { page = 1, pageSize = 20, fetcher = globalThis.fetch, timeoutMs = TIMEOUT_MS,
                                             item = undefined } = {}) {
  const q = String(query || "").trim();
  if (!q || blockedQuery(q)) return { results: [], pages: 0, ...(q ? { blocked: true } : {}) };
  const sense = item === undefined ? await wikidataItem(q, { fetcher, timeoutMs }) : item;
  if (sense) {
    const found = await commonsSearch(q, { page, pageSize, fetcher, timeoutMs, depicts: sense });
    if (found.results.length) return { ...found, depicts: sense };
  }
  return commonsSearch(q, { page, pageSize, fetcher, timeoutMs });
}

async function commonsSearch(q, { page, pageSize, fetcher, timeoutMs, depicts = "" }) {
  let res;
  const stop = typeof AbortController === "function" ? new AbortController() : null;
  const timer = stop ? setTimeout(() => stop.abort(), timeoutMs) : 0;
  try {
    res = await fetcher(commonsUrl(q, { page, pageSize, item: depicts }), { credentials: "omit", referrerPolicy: "no-referrer",
      headers: { Accept: "application/json", "Api-User-Agent": APP_AGENT }, ...(stop ? { signal: stop.signal } : {}) });
  } catch {
    const online = typeof navigator === "undefined" || navigator.onLine !== false;
    if ((stop && stop.signal.aborted) || online) throw Object.assign(new Error(BOTH_DOWN), { down: true });
    throw Object.assign(new Error("Couldn't reach Openverse. Check the internet connection and try again."), { offline: true });
  } finally {
    clearTimeout(timer);
  }
  if (res.status === 429) throw Object.assign(new Error(BOTH_DOWN), { rate: true });
  if (!res.ok) throw Object.assign(new Error(BOTH_DOWN), { down: true });
  const data = await res.json();
  const pagesObj = (data && data.query && data.query.pages) || {};
  const results = Object.values(pagesObj).map((p) => commonsResult(p, q)).filter(Boolean)
    .sort((a, b) => b.score - a.score || a.index - b.index);
  return { results, pages: data && data.continue ? page + 1 : page };
}

/** Pictures for a card: Openverse first; Wikimedia Commons when Openverse is down, refuses, or finds nothing (only with
 * `useCommons`: prototype card_pictures_commons; without it Openverse alone, as before). `from` asks one of them only
 * ("openverse" / "commons", for "More pictures"). Returns {results, pages, from}.
 * With `card` (the picker and "Add pictures"), the card's meaning is looked up first (cardSense: the card's word in its
 * own language says which meaning) and both sites are asked: Openverse without the films and series named with the
 * word, Commons for files depicting that very thing; the two answers ranked together (rankPictures), `from` "both". */
export async function findPictures(query, { page = 1, from = "", openverse = searchPictures, commons = searchCommons, useCommons = commonsOn(),
                                            card = null, sense = undefined, ...opts } = {}) {
  // (a search on the filter's list is never sent to either site: picturesafe.js unsafeQuery)
  if (blockedQuery(query)) return { results: [], pages: 0, from: "", blocked: true };
  if (card && useCommons && from !== "openverse" && from !== "commons") {
    const q = String(query || "").trim();
    const own = q.toLowerCase() === searchQuery(card.meaning).toLowerCase();  // (the card's own meaning, not words typed in)
    const s = sense !== undefined ? sense
      : await cardSense(q, own ? { word: card.text, lang: card.language, hints: meaningHints(card.meaning) } : {});
    if (s) return findBoth(q, s, { page, openverse, commons, ...opts });
  }
  if (!useCommons) return { ...(await openverse(query, { page, ...opts })), from: "openverse" };
  let first = null;
  if (from !== "commons") {
    try {
      const found = await openverse(query, { page, ...opts });
      if (found.results.length || from === "openverse") return { ...found, from: "openverse" };
    } catch (e) {
      if (from === "openverse") throw e;
      first = e;
    }
  }
  try {
    const found = await commons(query, { page, ...opts });
    return { ...found, from: "commons" };
  } catch (e) {
    if (first && first.offline && e.offline) throw first;
    throw Object.assign(new Error(BOTH_DOWN), { down: !!(e.down || (first && first.down)), rate: !!(e.rate && (!first || first.rate)) });
  }
}

/** Openverse's search words for a meaning: the word, without the films, series and brands named with it
 * (`doctor -"doctor who"`). Left as the plain words when that would trip the content filter. */
export function openverseWords(query, sense) {
  const q = String(query || "").trim();
  const not = (sense && Array.isArray(sense.not) ? sense.not : []).filter((n) => /^[\p{L}\p{N}' -]{1,40}$/u.test(n)).slice(0, 3);
  const words = not.length ? `${q} ${not.map((n) => `-"${n}"`).join(" ")}` : q;
  return blockedQuery(words) ? q : words;
}

async function findBoth(q, sense, { page, openverse, commons, pageSize = PAGE_SIZE, ...opts }) {
  const size = Math.max(pageSize, 20);  // (more asked for than shown: the best of them are shown)
  const [ov, cm] = await Promise.allSettled([
    openverse(openverseWords(q, sense), { ...opts, page, pageSize: size }),
    commons(q, { ...opts, page, pageSize: size, item: sense.id }),
  ]);
  if (ov.status === "rejected" && cm.status === "rejected") {
    const [a, b] = [ov.reason || {}, cm.reason || {}];
    if (a.offline && b.offline) throw a;
    throw Object.assign(new Error(BOTH_DOWN), { down: !!(a.down || b.down), rate: !!(a.rate && b.rate) });
  }
  const ovFound = ov.status === "fulfilled" ? ov.value : { results: [], pages: 0 };
  const cmFound = cm.status === "fulfilled" ? cm.value : { results: [], pages: 0 };
  const depicts = cmFound.depicts === sense.id;
  const extra = depicts ? sharedWords(cmFound.results, q) : [];
  const results = rankPictures([...ovFound.results.map((r, i) => ({ r, i, o: 0 })), ...cmFound.results.map((r, i) => ({ r, i, o: 1, depicts }))],
                               q, sense, { extra }).slice(0, pageSize);
  // (from "both": "More pictures" asks both again, for the next page of each)
  return { results, pages: Math.max(Number(ovFound.pages) || 0, Number(cmFound.pages) || 0), from: "both", sense: sense.id };
}

// Commons categories that say how a file came to Commons, not what it shows (sharedWords leaves them out).
const HOW_FILED = /^(self-published|uploaded|files? |photographs taken|taken (with|on|in)|flickr|images? |featured|quality|valued|pictures? |photos? |cc[- ]|pd[- ]|pd$|items with|media |pages |gfdl|licen|created with|selected by|wiki|supported by|\d)|\b(1[89]|20)\d\d\b|wikidata|wikipedia|template|information|geograph|gwtoolset|batch|museum|artworks?|location|merged|public domain|author died|license|unidentified|candidates/i;
// Stems too general to say what a picture shows (sharedWords leaves them out).
const VAGUE_SHARED = new Set(["image", "photo", "pictu", "view", "work", "unite", "state", "red", "blue", "green", "white", "black", "three", "two",
  "many", "more", "year", "betwe", "insid", "img", "with", "near", "day", "night", "front", "back", "side", "left", "right", "top"]);

/** Words that pictures depicting the meaning share (Commons files' titles and categories: "classroom", "school" for a
 * teacher; "rodents" for a mouse), two files at least (a series of photos counting once); only what they show, not how
 * they were filed. Openverse photos
 * with these words in their tags are the right meaning too (rankPictures `extra`). */
export function sharedWords(results, query) {
  const self = stemsOf(query);
  const count = new Map();
  const series = new Map();  // (one series of photos, "Teacher in a classroom 06", "... 16", counts once)
  for (const r of results || []) {
    const k = `${String(r.title || "").toLowerCase().replace(/[^\p{L}]+/gu, " ").trim()}\n${String(r.creator || "").toLowerCase()}`;
    const cats = (Array.isArray(r.tags) ? r.tags : []).filter((c) => !HOW_FILED.test(c));
    const words = series.get(k) || new Set();
    for (const w of stemsOf(`${r.title || ""} ${cats.join(" ")}`)) if (!self.has(w) && !VAGUE_SHARED.has(w) && !/\d/.test(w)) words.add(w);
    series.set(k, words);
  }
  for (const words of series.values()) for (const w of words) count.set(w, (count.get(w) || 0) + 1);
  return [...count].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 16).map(([w]) => w);
}

// Words in a picture's title or tags that say it isn't the thing itself: fiction, toys and costumes, posters, screens,
// documents, exhibits. Ranked after the others (rankPictures), never left out.
const OFF_TOPIC = /\b(doctor who|tardis|daleks?|cyberm[ae]n|batman|superman|spider-?man|marvel|star wars|star trek|pok[eé]mon|disney|mickey|minecraft|lego|cosplay|costumes?|toys?|figurines?|action figures?|plush|comics?|cartoons?|anime|movies?|films?|tv series|television|episodes?|trailers?|posters?|banners?|logos?|screenshots?|memes?|slides?|infographics?|quotes?|typography|signs?|signage|menus?|dropdown|web ?pages?|websites?|diagrams?|charts?|maps?|exhibits?|exhibitions?|museums?|masks?|mascots?|statues?|sculptures?|illustrations?|drawings?|paintings?|clip ?art|icons?|emojis?|stickers?|covers?|stamps?|coins?|banknotes?|graffiti|murals?|advert\w*|ads|fig(ure)?\.? ?\d+)\b|\w\.0\d\d\b/gi;  // ("teacher.001": a slide)

/** Search results from Openverse (`o` 0) and Commons (`o` 1) in the order to show them: by how well each fits the
 * meaning (its words in the title, the meaning's own words in its title or tags, a Commons file depicting the meaning,
 * words Commons' pictures of it share, a painting or map behind), fiction, toys, posters and the like and the word's other
 * meanings after; otherwise each site's own
 * order, taking turns. The same picture from both sites shown once, and two at most from one series of photos (one
 * title, one photographer) before the others. Returns the results. */
export function rankPictures(entries, query, sense = null, { extra = [] } = {}) {
  const self = stemsOf(query);
  const words = new Set(sense ? sense.words : []);
  const shared = new Set(extra.filter((w) => !words.has(w)));
  const avoid = new Set(sense ? sense.avoid : []);
  const seen = new Map();
  const scored = [];
  for (const e of entries) {
    const r = e.r;
    if (!r) continue;
    const title = String(r.title || "");
    const tags = (Array.isArray(r.tags) ? r.tags : []).join(" · ");
    // (the same picture from both sites: Commons' own number in Openverse's link, or the same title by the same person)
    const same = String(r.source || "").match(/curid=(\d+)/);
    const named = title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    const keys = [named ? `${named}\n${String(r.creator || "").toLowerCase()}` : "", same ? `c${same[1]}` : "", e.o === 1 ? `c${r.id}` : ""].filter(Boolean);
    if (keys.some((k) => seen.has(k) && seen.get(k) !== e.o)) continue;
    for (const k of keys) if (!seen.has(k)) seen.set(k, e.o);
    const inTitle = stemsOf(title);
    const all = new Set([...inTitle, ...stemsOf(tags)]);
    let score = 0;
    if (self.size && [...self].every((x) => inTitle.has(x))) score += 2;
    let fits = 0;
    for (const x of words) if (all.has(x)) fits++;
    // (an Openverse photo sharing two or more words with what Commons' pictures of the meaning show: one is too often chance)
    if (e.o === 0 && [...shared].filter((x) => all.has(x)).length >= 2) fits++;
    score += Math.min(2, fits);
    let other = 0;
    for (const x of avoid) if (all.has(x)) other++;
    score -= Math.min(2, other);
    const off = (text) => [...text.matchAll(OFF_TOPIC)].some((m) => !self.has(stemOf(m[0].split(/\s+/).pop())) && !words.has(stemOf(m[0].split(/\s+/).pop())));
    if (off(title)) score -= 2;
    else if (off(tags)) score -= 1;
    if (e.depicts) score += 1;
    score += Math.min(0, Number(r.score) || 0);  // (Commons' own marks: a painting or map behind. Featured pictures aren't put
    // ahead here: one that only shows the thing somewhere, a rocket's flame for "fire", would come before plain photos of it)
    scored.push({ r, score, i: e.i, o: e.o });
  }
  scored.sort((a, b) => b.score - a.score || a.i - b.i || a.o - b.o);
  // (two at most from one series of photos, "Teacher in a classroom 06", "... 16" by one photographer, before the others:
  // the rest after. Different people's photos all called "Fire" aren't a series.)
  const series = new Map(), first = [], later = [];
  for (const x of scored) {
    const name = String(x.r.title || "").toLowerCase().replace(/[^\p{L}]+/gu, " ").trim();
    const k = name ? `${name}\n${String(x.r.creator || "").toLowerCase()}` : "";
    const n = (series.get(k) || 0) + 1;
    series.set(k, n);
    (k && n > 2 ? later : first).push(x.r);
  }
  return [...first, ...later];
}

/** A new picture's version: a short random hex text (part of its file's name, so a changed picture is a new file). */
export function newVersion(random = Math.random) {
  let s = "";
  while (s.length < 12) s += Math.floor(random() * 16).toString(16);
  return s;
}

/** What a card keeps about its picture (the `picture` field, as JSON): from an Openverse or Commons result, or "own". */
export function pictureMeta(result, version = newVersion()) {
  if (!result) return { v: version, src: "own" };
  return { v: version, src: result.origin === "commons" ? "commons" : "openverse", id: result.id, title: result.title, by: result.creator, by_url: result.creator_url,
           lic: result.license, lic_v: result.license_version, lic_url: result.license_url, url: result.source };
}

/** A card's picture from its `picture` field (a JSON text, or already an object), checked; null when it has none. */
export function pictureOf(card) {
  let p = card && card.picture;
  if (!p) return null;
  if (typeof p === "string") {
    try { p = JSON.parse(p); } catch { return null; }
  }
  return cleanMeta(p);
}

/** A picture's details as they may be stored (the same check as app/api/vocab.py clean_picture): null if wrong. */
export function cleanMeta(p) {
  if (!p || typeof p !== "object" || !VERSION.test(String(p.v || ""))) return null;
  if (p.src === "own") return { v: p.v, src: "own" };
  if (!SOURCES.includes(p.src) || !LICENSES.includes(String(p.lic || "")) || !SAFE_ID.test(String(p.id || ""))) return null;
  return { v: p.v, src: p.src, id: String(p.id), title: text(p.title, 200), by: text(p.by, 120), by_url: httpsUrl(p.by_url),
           lic: p.lic, lic_v: text(p.lic_v, 10), lic_url: httpsUrl(p.lic_url), url: httpsUrl(p.url) };
}

/** The picture's file name (in Drive, and on each device): p_<card uid>_<version>.jpg. */
export const pictureFile = (uid, meta) => (meta && VERSION.test(meta.v) && /^\w{1,64}$/.test(String(uid || "")) ? `p_${uid}_${meta.v}.jpg` : "");

/** The licence's short name: "CC BY 2.0", "CC0", "Public domain". */
export function licenseName(lic, version = "") {
  const name = LICENSE_NAMES[lic] || "";
  if (!name) return "";
  return lic === "by" || lic === "by-sa" ? `${name}${version ? ` ${version}` : ""}` : name;
}

/** The small credit under a picture: "Photo: Jane Doe · CC BY 2.0" ("" for the learner's own picture). */
export function creditText(meta) {
  if (!meta || !SOURCES.includes(meta.src)) return "";
  const who = meta.by || "unknown";
  return `Photo: ${who} · ${licenseName(meta.lic, meta.lic_v)}`;
}

/** What a card's picture is called inside Anki: tk-<uid>-p-<v>.jpg (app/pictures.py anki_name). */
export const ankiName = (uid, meta) => (pictureFile(uid, meta) ? `tk-${uid}-p-${meta.v}.jpg` : "");

const escHtml = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#x27;" }[c]));
/** The Anki note's image field for a card's picture: the picture and its credit, linked to where it came from
 * (app/pictures.py anki_field: the same text). */
export function ankiImageField(meta, name) {
  if (!name) return "";
  let out = `<img src="${escHtml(name)}">`;
  const credit = creditText(meta);
  if (credit) out += `<div class="tk-credit">${meta.url ? `<a href="${escHtml(meta.url)}">${escHtml(credit)}</a>` : escHtml(credit)}</div>`;
  return out;
}

// ---------------------------------------------------------------- going gently: searches counted per day

const QUOTA_KEY = "tk_openverse_day";
/** Today's count of searches on this device ({day, n}), from `store` (localStorage; tests give a Map-like one). */
export function searchesToday(store, day) {
  try {
    const raw = JSON.parse(store.getItem(QUOTA_KEY) || "null");
    return raw && raw.day === day ? Number(raw.n) || 0 : 0;
  } catch { return 0; }
}
export function countSearch(store, day) {
  const n = searchesToday(store, day) + 1;
  try { store.setItem(QUOTA_KEY, JSON.stringify({ day, n })); } catch { /* a full or blocked storage: no count */ }
  return n;
}
/** Is there room for one more search by "Add pictures" today? */
export const batchRoom = (store, day) => searchesToday(store, day) < BATCH_DAY_CAP;

/** The cards "Add pictures" would give a picture: in the language being learned, with a meaning, without one, not
 * already tried (`tried`: a Set of uids searched for and found nothing). */
export function cardsWanting(cards, tried = new Set()) {
  return (cards || []).filter((v) => v && !v.deleted && !pictureOf(v) && searchQuery(v.meaning) && !blockedQuery(searchQuery(v.meaning))
    && !tried.has(v.uid || v.id));
}

/** A card's picture as it may be shown (and exported): none when the content filter catches it by what the picture
 * keeps (its title, maker, link: picturesafe.js unsafeMeta). It stays on the card, only not shown. */
export function safePicture(card) {
  const meta = pictureOf(card);
  return meta && filterOn() && unsafeMeta(meta) ? null : meta;
}

/** The first picture that fits a card: the first usable result (Openverse ranks them; Commons' are ranked above). */
export const firstPicture = (results) => (results || []).find(Boolean) || null;
