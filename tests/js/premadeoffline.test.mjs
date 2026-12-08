// The DLI students' podcast when the feed can't be read (2026-12-08): a student unlocked DLI on a network that
// blocks the web app's go-between server, the podcast was followed with no episodes, remembered as added, and never
// filled. POST /premade (mobile/src/js/backend.js, the phone's and web app's server) now makes each episode the
// feed didn't give from the item itself, with the id the feed's own reading gives it, so a later read of the feed
// adds no twin. And web/js/dlicontent.js remembers a podcast as added only once its transcripts are there.
//
// backend.js can't be loaded whole outside the app (IndexedDB, the native bridge), so its own code for the route,
// addFeed and readFeed is lifted out of the file and run here against a library in memory: the real code, not a copy.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { episodeUid, feedUid, normalizeUrl } from "../../mobile/src/js/shared-logic.js";
import { newEpisodeRecords, parseFeed } from "../../mobile/src/js/rss.js";
import { checkPayload } from "../../web/js/dli.js";

const root = new URL("../../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const BACKEND = read("mobile/src/js/backend.js");

/** A top-level `async function name(...) {...}` of backend.js, as written there. */
function lift(name) {
  const start = BACKEND.indexOf(`async function ${name}(`);
  assert.ok(start >= 0, name);
  return BACKEND.slice(start, BACKEND.indexOf("\n}\n", start) + 2);
}
/** The POST /premade route's handler, as written there. */
function liftPremade() {
  const head = '["POST", /^\\/premade$/, ';
  const start = BACKEND.indexOf(head);
  assert.ok(start >= 0, "the /premade route");
  const end = BACKEND.indexOf("\n  }],\n", start);
  return BACKEND.slice(start + head.length, end + 4);
}

const FEED = "https://feed.podbean.com/arabic101/feed.xml";
const N = 50;
const guidOf = (n) => `arabic101.podbean.com/e/unit-${n}-guid`;
const audioOf = (n) => `https://mcdn.podbean.com/mf/web/x/unit-${String(n).padStart(2, "0")}.mp3`;
const titleOf = (n) => `Unit ${String(n).padStart(2, "0")}`;
const PAYLOAD = {
  format: 1, rev: 1794033795.87, model: "faster-whisper:large-v3:cuda",
  segments: [[0.24, 3.14, "مرحبا بكم"], [3.2, 5.0, "في الدرس"]],
  words: { start: [0.24, 1.1, 3.2, 3.9], end: [1.0, 3.14, 3.8, 5.0], text: ["مرحبا", "بكم", "في", "الدرس"], seg: [0, 0, 1, 1] },
};
// The podcast as the DLI index lists it (web/js/dli.js cleanIndex): Unit 01 first, as the feed lists it.
const POD = { id: "arabic101", title: "Arabic101", feed: FEED,
              episodes: Array.from({ length: N }, (_, i) => ({ guid: guidOf(i + 1), audio: audioOf(i + 1), title: titleOf(i + 1) })) };
// The same 50 in the feed itself, Unit 01 published last.
const XML = `<?xml version="1.0"?><rss version="2.0"><channel><title>Arabic101</title><description>d</description>${
  POD.episodes.map((e, i) => `<item><title>${e.title}</title><guid isPermaLink="false">${e.guid}</guid>
    <enclosure url="${e.audio}" type="audio/mpeg" length="1"/><pubDate>${new Date(Date.UTC(2020, 0, 1) + (N - i) * 86400000).toUTCString()}</pubDate></item>`).join("")
}</channel></rss>`;

/** The route, addFeed and readFeed of backend.js on a library in memory. `reachable`: can the feed be read? */
function phone({ reachable = false } = {}) {
  let open = reachable;
  const lib = { feeds: [], episodes: [] };
  const store = new Map();
  const kv = { get: async (k) => store.get(k), set: async (k, v) => { store.set(k, v); } };
  const stored = new Map();
  let clock = 1_800_000_000;
  const deps = {
    console: { warn() {} }, // (addFeed's "couldn't read the feed": expected here)
    ApiError: class ApiError extends Error {}, lib, kv, now: () => clock,
    transcripts: { put: async (uid, p) => { stored.set(uid, p); } },
    cloud: { cancel() {}, jobOf: () => null },
    changed() {}, feedOut: (f) => ({ id: f.uid }), FEED_WAITING: "Episodes appear after your computer syncs this feed.",
    feedOf: (uid) => lib.feeds.find((f) => f.uid === uid), builtIn: (f) => !!(f && String(f.url || "").startsWith("local:")),
    liveEpisodes: () => lib.episodes.filter((e) => !e.deleted), isLanguage: (l) => l === "ar", studyLanguage: () => "ar",
    isAudiobookFeed: () => false, tidyTitle: (x) => x, checkPayload, episodeUid, feedUid, normalizeUrl, parseFeed, newEpisodeRecords,
    downloadFeed: async () => { if (!open) throw new Error("Failed to fetch"); return XML; },
  };
  const names = Object.keys(deps);
  const make = new Function(...names, `${lift("readFeed")}\n${lift("addFeed")}\nreturn { readFeed, addFeed, premade: ${liftPremade()} };`);
  const api = make(...names.map((k) => deps[k]));
  const post = (body) => api.premade(null, null, body);
  return { lib, stored, post, api, tick: () => { clock += 3600; }, reach: () => { open = true; } };
}

/** What web/js/dlicontent.js addPodcast sends: every item with its title and place, then the transcripts asked for. */
async function addPodcast(post, { follow = true } = {}) {
  const base = { feed_url: POD.feed, language: "ar", title: POD.title };
  const item = (e) => ({ guid: e.guid, audio_url: e.audio, title: e.title, order: POD.episodes.indexOf(e) });
  const first = await post({ ...base, follow, items: POD.episodes.map(item) });
  let stored = 0;
  const need = first.need.map((i) => POD.episodes[i]);
  for (let i = 0; i < need.length; i += 5) {
    const r = await post({ ...base, follow: false, items: need.slice(i, i + 5).map((e) => ({ ...item(e), payload: PAYLOAD })) });
    stored += r.stored;
  }
  return { first, stored };
}

test("an unreadable feed: the podcast still arrives with all 50 episodes, each transcribed, in the podcast's order", async () => {
  const p = phone({ reachable: false });
  const { first, stored } = await addPodcast(p.post);
  assert.equal(first.added_feed, true);
  assert.equal(first.missing, 0, "no episode is missing any more");
  assert.equal(first.need.length, N);
  assert.equal(stored, N);
  const fuid = await feedUid(normalizeUrl(FEED));
  const eps = p.lib.episodes.filter((e) => e.feed_uid === fuid);
  assert.equal(eps.length, N);
  for (const [i, e] of POD.episodes.entries()) {
    const ep = eps.find((x) => x.guid === e.guid);
    assert.ok(ep, e.guid);
    assert.equal(ep.uid, await episodeUid(fuid, e.guid), "the id the feed's own reading gives it");
    assert.equal(ep.audio_url, e.audio);
    assert.equal(ep.title, e.title);
    assert.ok(ep.transcript_rev > 0 && p.stored.has(ep.uid), "transcribed");
    if (i) assert.ok(ep.published < eps.find((x) => x.guid === POD.episodes[i - 1].guid).published, "Unit 01 newest, as in the feed");
  }
  // Run again (after each sync): nothing changes, all kept.
  const again = await addPodcast(p.post, { follow: false });
  assert.equal(again.first.kept, N);
  assert.equal(p.lib.episodes.length, N);
});

test("when the feed can be read later, no episode comes twice", async () => {
  const p = phone({ reachable: false });
  await addPodcast(p.post);
  const feed = p.lib.feeds[0];
  assert.equal(feed.description, "Episodes appear after your computer syncs this feed.", "still waiting for its feed");
  // The network lets it through now (the hourly feed check, or another place).
  p.reach();
  p.tick();
  assert.equal(await p.api.readFeed(feed, {}), 0, "every episode of the feed is there already");
  assert.equal(p.lib.episodes.length, N);
  assert.equal(feed.title, "Arabic101", "its own name from the feed now");
  assert.ok(p.lib.episodes.every((e) => e.transcript_rev > 0), "transcripts kept");
});

test("a readable feed works as before: the feed's own episodes get the transcripts, none made", async () => {
  const p = phone({ reachable: true });
  const { first, stored } = await addPodcast(p.post);
  assert.equal(first.missing, 0);
  assert.equal(stored, N);
  assert.equal(p.lib.episodes.length, N);
  assert.equal(p.lib.episodes.find((e) => e.guid === guidOf(1)).published, Date.UTC(2020, 0, 1) / 1000 + N * 86400,
    "the feed's own date kept");
});

test("an episode the learner deleted stays deleted, and a podcast not asked for isn't followed", async () => {
  const p = phone({ reachable: false });
  await addPodcast(p.post);
  const gone = p.lib.episodes.find((e) => e.guid === guidOf(3));
  gone.deleted = 1;
  const r = await p.post({ feed_url: FEED, language: "ar", follow: false, items: POD.episodes.map((e) => ({ guid: e.guid, audio_url: e.audio, title: e.title })) });
  assert.equal(r.missing, 1);
  assert.equal(p.lib.episodes.length, N, "not made again");
  const other = phone({ reachable: false });
  const none = await other.post({ feed_url: FEED, follow: false, items: [{ guid: guidOf(1), audio_url: audioOf(1) }] });
  assert.equal(none.feed_id, null);
  assert.equal(other.lib.episodes.length, 0);
});

test("dlicontent remembers a podcast as added only once its transcripts are there; the DLI page says so only then", () => {
  const src = read("web/js/dlicontent.js");
  assert.match(src, /export const podcastReady = \(r\) => !!\(r && r\.feedId && \(r\.stored \|\| 0\) \+ \(r\.kept \|\| 0\) > 0\);/);
  assert.match(src, /if \(!once && podcastReady\(r\)\) \{\n\s+s = await saveSettings\(\{ dli_added:/);
  assert.equal((src.match(/dli_added:/g) || []).length, 1, "saved nowhere else");
  assert.match(src, /title: e\.title, order: pod\.episodes\.indexOf\(e\)/, "each item carries its title and place");
  const panel = read("web/js/components/dlipanel.js");
  assert.match(panel, /if \(podcastReady\(r\)\) toast\(t\("\{0\} is in your podcasts, every episode already transcribed\."/);
});
