// Counting the people who use Tamkeen without signing in to Friends (the owner, 2026-12-11, option A): the daily random
// code (social.js dayCode), who sends "I'm here" (anonBeat), the creator's figures (creatorstats.js cleanVisitors,
// onlineNow) and the rules the database file must keep (supabase/v25-anonymous-count.sql).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cleanVisitors, dayText, onlineNow } from "../../web/js/creatorstats.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const src = read("web/js/social.js");
const block = src.slice(src.indexOf('const HERE_KEY = "tamkeenHereCode"'), src.indexOf("/** For the tests: forget"))
  .replace(/^export /gm, "");
/** A fresh copy of the count's code, with its surroundings made up: the age, who is signed in to Friends. */
function load({ age = "ask", user = null } = {}) {
  return new Function("onlineStatus", "currentUser", "guestSb",
    `${block}; return { dayCode, anonBeat, automatedBrowser, CODE_RE };`)(async () => age, async () => user, async () => { throw new Error("no client in a test"); });
}
const store = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), m }; };
const fakeClient = (answer = { error: null }) => {
  const calls = [];
  return { calls, rpc: async (name, args) => { calls.push({ name, args }); return answer; } };
};

test("the code is 32 random letters and numbers, kept all day and new the next (UTC)", () => {
  const { dayCode, CODE_RE } = load();
  const s = store();
  const a = dayCode(s, new Date("2026-12-11T00:05:00Z"));
  assert.match(a, CODE_RE);
  assert.equal(dayCode(s, new Date("2026-12-11T23:55:00Z")), a, "the same all day");
  const b = dayCode(s, new Date("2026-12-12T00:01:00Z"));
  assert.match(b, CODE_RE);
  assert.notEqual(b, a, "a new day, a new code");
  assert.deepEqual(Object.keys(JSON.parse(s.getItem("tamkeenHereCode"))).sort(), ["code", "day"], "nothing else is kept");
  s.setItem("tamkeenHereCode", JSON.stringify({ day: "2026-12-12", code: "not-a-code" }));
  assert.match(dayCode(s, new Date("2026-12-12T08:00:00Z")), CODE_RE, "something odd kept: a new code");
  const off = { getItem() { throw new Error("storage off"); }, setItem() { throw new Error("storage off"); } };
  assert.match(dayCode(off, new Date()), CODE_RE, "storage off: still a code");
});

test("a device not signed in to Friends says \"I'm here\" with its code and nothing else", async () => {
  globalThis.localStorage = store();
  const { anonBeat, CODE_RE } = load({ age: "ask" });
  const c = fakeClient();
  assert.equal(await anonBeat(true, { client: c, now: 1e12 }), true);
  assert.equal(c.calls.length, 1);
  assert.equal(c.calls[0].name, "here");
  assert.deepEqual(Object.keys(c.calls[0].args).sort(), ["device_code", "in_use", "synced_drive"]);
  assert.match(c.calls[0].args.device_code, CODE_RE);
  assert.equal(c.calls[0].args.in_use, true);
  assert.equal(await anonBeat(true, { client: c, now: 1e12 + 10000 }), false, "at most about once a minute");
  assert.equal(await anonBeat(true, { client: c, now: 1e12 + 61000 }), true);
  assert.equal(await anonBeat(false, { client: c, now: 1e12 + 62000 }), true, "\"gone\" always goes");
  assert.equal(c.calls.at(-1).args.in_use, false);
});

test("signed in to Friends, or under 16: nothing is sent", async () => {
  globalThis.localStorage = store();
  for (const who of [{ age: "ok", user: { id: "u1" } }, { age: "young" }]) {
    const { anonBeat } = load(who);
    const c = fakeClient();
    assert.equal(await anonBeat(true, { client: c, now: 1e12 }), false);
    assert.equal(c.calls.length, 0);
  }
  const { anonBeat } = load({ age: "ok", user: null }); // 16 or older but signed out of Friends: counted here
  const c = fakeClient();
  assert.equal(await anonBeat(true, { client: c, now: 1e12 }), true);
});

test("a browser run by a program is never counted; people's browsers, phones and the desktop window are", async () => {
  globalThis.localStorage = store();
  const win = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)";
  // As read from the real ones, 2026-12-19: --headless=new with a debugging port says webdriver false.
  const robots = [
    { webdriver: false, userAgent: `${win} HeadlessChrome/159.0.0.0 Safari/537.36 Edg/159.0.0.0` },
    { webdriver: false, userAgent: `${win} HeadlessChrome/159.0.0.0 Safari/537.36` },
    { webdriver: true, userAgent: `${win} Chrome/159.0.0.0 Safari/537.36` },
  ];
  for (const nav of robots) {
    const { anonBeat } = load();
    const c = fakeClient();
    assert.equal(await anonBeat(true, { client: c, now: 1e12, nav }), false);
    assert.equal(await anonBeat(false, { client: c, now: 1e12 + 61000, nav }), false, "nor \"gone\"");
    assert.equal(c.calls.length, 0, nav.userAgent);
  }
  const people = [
    { webdriver: false, userAgent: `${win} Chrome/159.0.0.0 Safari/537.36 Edg/159.0.0.0` }, // Edge, and the desktop app's window
    { webdriver: false, userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.0.0 Mobile Safari/537.36" },
    { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148" },
    undefined,
  ];
  for (const nav of people) {
    const { anonBeat } = load();
    const c = fakeClient();
    assert.equal(await anonBeat(true, { client: c, now: 1e12, nav }), true);
    assert.equal(c.calls.length, 1);
  }
  const { automatedBrowser } = load();
  assert.equal(automatedBrowser(null), false);
  assert.doesNotMatch(block, /localhost|127\.0\.0\.1|location\./, "never judged by the address: the desktop app runs on a local one");
});

test("a database without the count (v25 not run) is asked once, not every minute", async () => {
  globalThis.localStorage = store();
  const { anonBeat } = load();
  const c = fakeClient({ error: { code: "PGRST202", message: "Could not find the function public.here" } });
  assert.equal(await anonBeat(true, { client: c, now: 1e12 }), false);
  assert.equal(await anonBeat(true, { client: c, now: 1e12 + 120000 }), false);
  assert.equal(c.calls.length, 1);
});

test("the creator's figures: whole numbers, newest day first, null without v25", () => {
  assert.equal(cleanVisitors(null), null);
  assert.equal(cleanVisitors({ online: 3 }), null, "an answer that isn't the count's");
  const v = cleanVisitors({ online_signed_in: 4, online_not_signed_in: "7", online_sync_only: 2.4, today_signed_in: 9,
    today_not_signed_in: 30, today_sync_only: -5, days: [{ day: "2026-12-10", not_signed_in: 20, sync_only: 3 },
      { day: "2026-12-11", not_signed_in: 30, sync_only: 0 }, { day: "<b>", not_signed_in: 1 }], extra: "dropped" });
  assert.deepEqual(v, { online_signed_in: 4, online_not_signed_in: 7, online_sync_only: 2, today_signed_in: 9, today_not_signed_in: 30,
    today_sync_only: 0, days: [{ day: "2026-12-11", not_signed_in: 30, sync_only: 0 }, { day: "2026-12-10", not_signed_in: 20, sync_only: 3 }] });
  assert.deepEqual(onlineNow({ online: 4 }, v), { all: 13, signedIn: 4, without: 9, known: true });
  assert.deepEqual(onlineNow({ online: 4 }, null), { all: 4, signedIn: 4, without: 0, known: false }, "no v25: as before");
  assert.match(dayText("2026-12-03"), /3/);
});

test("the database file: signed-out devices may only say \"I'm here\"; the figures are the creator's alone", () => {
  const sql = read("supabase/v25-anonymous-count.sql");
  assert.match(sql, /grant execute on function public\.here\(text, boolean, boolean\) to anon, authenticated;/);
  assert.match(sql, /revoke all on function public\.creator_visitors\(\) from public, anon;/);
  assert.match(sql, /if not private\.is_creator\(me\) then raise exception 'not_creator'/);
  assert.match(sql, /alter table private\.anon_here enable row level security;/);
  assert.match(sql, /alter table private\.anon_days enable row level security;/);
  assert.doesNotMatch(sql, /create policy/i, "no reading or writing rule: only through the functions");
  assert.match(sql, /code ~ '\^\[0-9a-f\]\{32\}\$'/, "a code is only 32 letters and numbers");
  assert.match(sql, /v_new >= 300/, "a cap on new codes a minute");
  assert.match(sql, /interval '1 day'/, "codes go a day after they were last seen");
  assert.match(sql, /- 90;/, "daily totals go after 90 days");
  for (const word of ["email", "user_id uuid", "ip", "user_agent"]) assert.ok(!new RegExp(`\\b${word}\\b`).test(sql.replace(/--.*$/gm, "")), `nothing like ${word} is kept`);
  assert.match(read("supabase/test_rls_anon_count.sql"), /RESULTS ok=% bad=/);
});

test("the privacy policy says what is counted", () => {
  const p = read("docs/privacy.html");
  assert.match(p, /id="count"/);
  assert.match(p, /random code made on your device, which changes every day/);
});
