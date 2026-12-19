// Run with: node --test tests/js/
// YouTube's "Sign in to confirm you're not a bot" (the web app's go-between server gets it at random): the
// refusal is named plainly, never got around, and the learner is offered what works instead (ytblocked.js): in the
// web app the video in YouTube's own player, or the Tamkeen app; Google's Gemini with the learner's own key.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BLOCKED_TEXT, CLIENTS, CaptionError, fetchCaptions, oembedFacts } from "../../web/js/ytcaptions.js";
import { blockedOffer, REFUSED_LINE } from "../../web/js/ytblocked.js";
import { MAX_SECONDS } from "../../web/js/ytgemini.js";

const BOT = { playabilityStatus: { status: "LOGIN_REQUIRED", reason: "Sign in to confirm you’re not a bot" } };

/** A pretend YouTube that asks "are you a bot" about every video, noting what it was asked. */
function botCheck() {
  const seen = [];
  return { seen, request: async (req) => { seen.push(req); return { status: 200, text: JSON.stringify(BOT) }; } };
}
const opts = (request) => ({ language: "ar", languageName: "Arabic", taught: ["ar", "en"], request });

test("YouTube's bot check is a refusal of its own, with the video's id for Gemini", async () => {
  const yt = botCheck();
  await assert.rejects(fetchCaptions("lo3KyF50IGE", opts(yt.request)), (e) => {
    assert.ok(e instanceof CaptionError);
    assert.equal(e.code, "blocked");
    assert.equal(e.message, BLOCKED_TEXT);
    assert.deepEqual(e.video, { videoId: "lo3KyF50IGE", title: "", channel: "", duration: 0, live: false });
    return true;
  });
  // Only the player question, once per way of asking, and never a caption download or anything else after the refusal.
  assert.equal(yt.seen.length, CLIENTS.length);
  assert.ok(yt.seen.every((r) => r.method === "POST" && r.url.startsWith("https://www.youtube.com/youtubei/v1/player")));
});

test("the words no longer blame music, and say what happened", () => {
  assert.doesNotMatch(BLOCKED_TEXT, /music/i);
  assert.match(BLOCKED_TEXT, /prove it's a person/);
  for (const web of [true, false]) {
    const o = blockedOffer({ web, hasKey: true, seconds: 600 });
    assert.doesNotMatch(o.title + o.text + o.more, /music/i);
    assert.doesNotMatch(o.title + o.text + o.more, /another (video|one)/i, "others are refused as well: never send people on to the next");
  }
  assert.match(blockedOffer({ web: true, paste: true }).text, /doesn't try to get around/, "the web app says Tamkeen respects the check");
});

test("another refusal (an age check, a private video) is not taken for the bot check", async () => {
  const age = async () => ({ status: 200, text: JSON.stringify({ playabilityStatus: { status: "LOGIN_REQUIRED", reason: "Sign in to confirm your age" } }) });
  await assert.rejects(fetchCaptions("lo3KyF50IGE", opts(age)), (e) => e.code === "unavailable" && !e.video);
});

test("the offer in the web app: the video here first, then the app; Gemini only for a learner with a key", () => {
  assert.deepEqual(pick(blockedOffer({ web: true, hasKey: false, seconds: 600 })), { primary: "watch", others: ["app"], long: false });
  assert.deepEqual(pick(blockedOffer({ web: true, hasKey: true, seconds: 600 })), { primary: "watch", others: ["app", "gemini"], long: false });
  // Too long for Gemini: watching has no such limit.
  assert.deepEqual(pick(blockedOffer({ web: true, hasKey: true, seconds: MAX_SECONDS + 1, maxSeconds: MAX_SECONDS })), { primary: "watch", others: ["app"], long: true });
  // Nobody is sent off for an AI key, and the words say what watching here can't do.
  const o = blockedOffer({ web: true, seconds: 600 });
  assert.doesNotMatch(o.title + o.text + o.more, /key|Gemini/);
  assert.match(o.text, /can't tap the words/);
  assert.match(o.title + o.text, /right now|for now/);
  // Refusals are random, one request at a time: never "most videos", and this one may open later.
  for (const words of [o.text, blockedOffer({ web: true, paste: true }).text, REFUSED_LINE]) {
    assert.doesNotMatch(words, /most/i);
    assert.match(words, /[Ss]ome videos open .*some don't/);
    assert.match(words, /may open .*later/);
  }
  // A length YouTube didn't give (0) is not "too long".
  assert.equal(blockedOffer({ web: true, hasKey: true, seconds: 0 }).long, false);
});
test("the offer in an installed app is as it was (it was asked from the learner's own connection)", () => {
  assert.deepEqual(pick(blockedOffer({ web: false, hasKey: true, seconds: 600 })), { primary: "gemini", others: [], long: false });
  assert.deepEqual(pick(blockedOffer({ web: false, hasKey: false })), { primary: "key", others: [], long: false });
  assert.deepEqual(pick(blockedOffer({ web: false, hasKey: true, seconds: MAX_SECONDS + 1, maxSeconds: MAX_SECONDS })), { primary: null, others: [], long: true });
  assert.match(blockedOffer({ web: false, hasKey: true, seconds: 600 }).text, /Gemini/);
});
const pick = ({ primary, others, long }) => ({ primary, others, long });

test("after one refusal the list says so above the videos, and stops when one opens", () => {
  const page = readFileSync(new URL("../../mobile/src/js/web-youtube.js", import.meta.url), "utf8");
  assert.match(page, /REFUSED_LINE/);
  assert.match(page, /refused = again = true/);
  assert.match(page, /refused = false/);
  assert.doesNotMatch(REFUSED_LINE, /try another/i);
  assert.match(REFUSED_LINE, /still watch it here/);
});

test("watching here uses YouTube's own player, let go of when the popup closes", () => {
  const popup = readFileSync(new URL("../../web/js/components/geminicaptions.js", import.meta.url), "utf8");
  assert.match(popup, /createYouTubeMedia\(/);
  assert.match(popup, /stop = \(\) => media\.dispose\(\)/);
  assert.match(popup, /onClose: \(\) => \{ stop\(\);/);
});

test("a blocked video's name comes from YouTube's oEmbed address, read safely", async () => {
  const seen = [];
  const ok = async (req) => { seen.push(req); return { status: 200, text: JSON.stringify({ title: "فيلم سوسو", author_name: "Toyor Baby" }) }; };
  assert.deepEqual(await oembedFacts("lo3KyF50IGE", ok), { title: "فيلم سوسو", channel: "Toyor Baby" });
  const u = new URL(seen[0].url);
  assert.equal(u.origin + u.pathname, "https://www.youtube.com/oembed");
  assert.equal(u.searchParams.get("url"), "https://www.youtube.com/watch?v=lo3KyF50IGE");
  assert.equal(seen[0].method, "GET");
  // Refused, broken or unreachable: nameless, never an error.
  for (const bad of [async () => ({ status: 401, text: "Unauthorized" }), async () => ({ status: 200, text: "<html>" }),
    async () => { throw new Error("offline"); }]) {
    assert.deepEqual(await oembedFacts("lo3KyF50IGE", bad), { title: "", channel: "" });
  }
  // Not a video id: not asked at all.
  let asked = false;
  assert.deepEqual(await oembedFacts("../../x", async () => { asked = true; return { status: 200, text: "{}" }; }), { title: "", channel: "" });
  assert.equal(asked, false);
});

test("the web app's YouTube page hands the refusal to the shared offer, not its own music message", () => {
  const page = readFileSync(new URL("../../mobile/src/js/web-youtube.js", import.meta.url), "utf8");
  assert.doesNotMatch(page, /music/i);
  assert.doesNotMatch(page, /offerFix\("getapp"/);
  assert.match(page, /watchVideo\(v\.id, null, \{ video: \{/);
  const yt = readFileSync(new URL("../../web/js/youtube.js", import.meta.url), "utf8");
  assert.match(yt, /e\.code === "blocked"/);
  assert.match(yt, /reason: blocked \? "blocked" : ""/);
});

test("the go-between server still lets nothing new through for YouTube", () => {
  // The fix is on the learner's side only: the server's allowed POST addresses are unchanged (no new endpoints,
  // nothing that would make it look like YouTube's own apps or pages).
  const worker = readFileSync(new URL("../../webapp/worker.js", import.meta.url), "utf8");
  const posts = /const POST_ALLOWED = \[([^\]]+)\]/.exec(worker)[1].match(/"[^"]+"/g);
  assert.deepEqual(posts, ['"https://www.youtube.com/youtubei/v1/player"', '"https://m.youtube.com/youtubei/v1/search?"', '"https://m.youtube.com/youtubei/v1/browse?"']);
});
