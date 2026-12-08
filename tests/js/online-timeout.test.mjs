// social.js limitedFetch: the online service's sign-in and database requests stop after a time limit, so one the
// network never answers can't hold the sign-in, and with it Friends and the creator bar, for ever (the owner's phone
// at the github.io address, 2026-12-07: Friends stuck on "Loading…", no "online" counter). The limit covers the whole
// answer (v0.89.2 stopped it once the answer began, and an answer that stalled midway was still waited on for ever).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../../web/js/social.js", import.meta.url), "utf8");
const start = src.indexOf("export const ONLINE_WAIT_MS");
const end = src.indexOf("/** The Supabase client", start);
const block = src.slice(start, end).replace(/^export /gm, "");
const { limitedFetch } = new Function(`${block}; return { limitedFetch, ONLINE_WAIT_MS };`)();

const never = (seen) => (url, init) => {
  seen.push({ url, init });
  return new Promise((_, reject) => init.signal && init.signal.addEventListener("abort", () => reject(init.signal.reason)));
};

test("a sign-in or database request the network never answers is stopped", async () => {
  for (const url of ["https://x.supabase.co/auth/v1/token?grant_type=refresh_token", "https://x.supabase.co/rest/v1/rpc/am_creator"]) {
    const seen = [];
    const t = Date.now();
    await assert.rejects(limitedFetch(url, { method: "POST" }, { wait: 50, fetcher: never(seen) }), /took too long/);
    assert.ok(Date.now() - t < 2000);
    assert.equal(seen[0].init.method, "POST", "the request itself is unchanged");
  }
});

test("an answered request passes through untouched", async () => {
  const res = await limitedFetch("https://x.supabase.co/rest/v1/profiles", {}, { wait: 50, fetcher: async () => "answer" });
  assert.equal(res, "answer");
});

test("an answer that begins and then stalls is stopped too", async () => {
  // As a real fetch does: the headers come, the body never finishes, and stopping the request ends the body.
  const stalled = (url, init) => {
    let ctl;
    const body = new ReadableStream({ start(c) { ctl = c; } });
    init.signal.addEventListener("abort", () => ctl.error(init.signal.reason));
    return Promise.resolve(new Response(body, { status: 200, headers: { "content-type": "application/json" } }));
  };
  const t = Date.now();
  await assert.rejects(limitedFetch("https://x.supabase.co/auth/v1/token?grant_type=refresh_token", { method: "POST" },
    { wait: 50, fetcher: stalled }), /took too long/);
  assert.ok(Date.now() - t < 2000);
});

test("a stalled answer that ignores the stop signal still can't hold the caller", async () => {
  const deaf = () => Promise.resolve(new Response(new ReadableStream({ start() {} }), { status: 200 }));
  await assert.rejects(limitedFetch("https://x.supabase.co/rest/v1/x", {}, { wait: 50, fetcher: deaf }), /took too long/);
});

test("a whole answer is handed on as it came: status, headers and body", async () => {
  const res = await limitedFetch("https://x.supabase.co/rest/v1/profiles", {}, { wait: 1000,
    fetcher: async () => new Response('[{"id":1}]', { status: 206, statusText: "Partial", headers: { "content-range": "0-0/9" } }) });
  assert.equal(res.status, 206);
  assert.equal(res.statusText, "Partial");
  assert.equal(res.headers.get("content-range"), "0-0/9");
  assert.deepEqual(await res.json(), [{ id: 1 }]);
  const empty = await limitedFetch("https://x.supabase.co/rest/v1/x", { method: "DELETE" }, { wait: 1000,
    fetcher: async () => new Response(null, { status: 204 }) });
  assert.equal(empty.status, 204);
  const refused = await limitedFetch("https://x.supabase.co/auth/v1/token", {}, { wait: 1000,
    fetcher: async () => new Response('{"error":"invalid_grant"}', { status: 400 }) });
  assert.equal(refused.status, 400);
  assert.equal((await refused.json()).error, "invalid_grant");
});

test("file uploads and functions get no time limit", async () => {
  for (const url of ["https://x.supabase.co/storage/v1/object/avatars/a.webp", "https://x.supabase.co/functions/v1/thing"]) {
    const seen = [];
    limitedFetch(url, { method: "POST" }, { wait: 10, fetcher: (u, init) => { seen.push(init); return new Promise(() => {}); } });
    assert.equal(seen[0].signal, undefined, url);
  }
});

test("the caller's own stop signal still works", async () => {
  const mine = new AbortController();
  const p = limitedFetch("https://x.supabase.co/rest/v1/x", { signal: mine.signal }, { wait: 60000, fetcher: never([]) });
  mine.abort(new Error("stopped by the caller"));
  await assert.rejects(p, /stopped by the caller/);
});

test("both online clients use it", () => {
  assert.equal((src.match(/global: \{ fetch: limitedFetch \}/g) || []).length, 2);
});

test("loading the online library has a time limit, and is tried again after it", async () => {
  const start = src.indexOf("/** The online library, loaded once.");
  const fn = src.slice(start, src.indexOf(String.fromCharCode(10) + "}", start) + 2).replace("import.meta.url", "\"https://app.test/js/social.js\"");
  const added = [];
  const head = { append: (s) => added.push(s) };
  const document = { head, createElement: () => ({ remove() {} }) };
  const window = {};
  const { loadLibrary, again } = new Function("window", "document", `let loading = null; ${fn}; return { loadLibrary, again: () => loading };`)(window, document);
  await assert.rejects(loadLibrary(50), /Couldn't load the online features/);
  assert.equal(again(), null, "a failed load is forgotten, so the next call tries again");
  const p = loadLibrary(1000);
  assert.equal(added.length, 2);
  window.supabase = {};
  added[1].onload();
  await p;
});

test("Friends never waits on Loading… with no end", () => {
  const page = readFileSync(new URL("../../web/js/pages/friends.js", import.meta.url), "utf8");
  // my own game profile: only a moment
  assert.match(page, /await Promise\.race\(\[published, new Promise\(\(r\) => setTimeout\(r, PUBLISH_WAIT_MS\)\)\]\)/);
  assert.doesNotMatch(page, /await published;/);
  // past the time limit: a "Still connecting" notice with Try again
  assert.match(page, /class="muted friends-wait">Loading…/);
  assert.match(page, /Still connecting to the online service…[\s\S]*?social\.ONLINE_WAIT_MS\)/);
  // signed in but not reached: not the sign-in card
  assert.match(page, /if \(!st && social\.hasSavedSession\(\)/);
});

test("one online client, however many parts of the app ask for it at once", async () => {
  const start = src.indexOf("/** The Supabase client");
  const block = src.slice(start, src.indexOf("function friendly(", start)).replace(/^export /gm, "");
  const made = [];
  const window = { supabase: { createClient: (url, key, opts) => { made.push(opts.auth.storageKey); return { n: made.length }; } } };
  const loadLibrary = () => new Promise((r) => setTimeout(r, 10)); // (the library arrives a moment later)
  const { sb, guestSb } = new Function("window", "loadLibrary", "limitedFetch", "SUPABASE_URL", "SUPABASE_KEY",
    `let client = null; ${block}; return { sb, guestSb };`)(window, loadLibrary, () => {}, "u", "k");
  const all = await Promise.all([sb(), sb(), sb(), guestSb(), guestSb(), sb()]);
  assert.deepEqual(made, ["aps-social-auth", "aps-guest-none"]);
  assert.ok(all.slice(0, 3).every((c) => c === all[0]) && all[5] === all[0]);
  assert.equal(all[3], all[4]);
  assert.equal(await sb(), all[0]);
});

test("the creator's online counter asks again each minute until it gets a yes", () => {
  const bar = readFileSync(new URL("../../web/js/components/creatorbar.js", import.meta.url), "utf8");
  const start = bar.slice(bar.indexOf("export function creatorBar"));
  assert.match(start, /if \(!yes\) yes = await isCreator\(\)/);
  assert.match(start, /timer = setInterval\(tick, EVERY_MS\)/);
  assert.doesNotMatch(start, /isCreator\(\)\.then\(\(yes\) => \{\s*if \(!alive \|\| !yes\) return;/);
});
