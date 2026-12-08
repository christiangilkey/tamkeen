// social.js limitedFetch: the online service's sign-in and database requests stop after a time limit, so one the
// network never answers can't hold the sign-in, and with it Friends and the creator bar, for ever (the owner's phone
// at the github.io address, 2026-12-07: Friends stuck on "Loading…", no "online" counter).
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
