// Ranked battles for guests (prototype "ranked_guests", supabase/v27-ranked-guests.sql): the server file's rules,
// the guest calls against a stand-in, and the practice rival's numbers.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const sql = readFileSync(new URL("../../supabase/v27-ranked-guests.sql", import.meta.url), "utf8");
const fn = (name) => {
  const at = sql.indexOf(`function ${name}(`);
  assert.ok(at > 0, name);
  return sql.slice(at, sql.indexOf("end $$;", at));
};

test("v27: guests are a pass hash, never a Supabase user, and their tables are closed", () => {
  assert.ok(/pass_hash\s+text not null unique/.test(sql));
  assert.ok(!/references auth\.users/.test(sql), "a guest is never a user");
  for (const tbl of ["ranked_guests", "ranked_guest_queue", "ranked_guest_tries", "ranked_guest_blocks"]) {
    assert.ok(sql.includes(`alter table private.${tbl} enable row level security;`), tbl);
  }
  assert.ok(/revoke all on private\.ranked_guests, private\.ranked_guest_queue, private\.ranked_guest_tries, private\.ranked_guest_blocks\s+from public, anon, authenticated;/.test(sql));
  assert.ok(!/create policy/i.test(sql), "no table rules: everything goes through the functions");
  assert.ok(sql.includes("to_regprocedure('private.ranked_settle(uuid)') is null"), "it asks for v18 first");
  for (const m of sql.matchAll(/do update set[^;]*;/gi)) assert.ok(/\bwhere\b/i.test(m[0]), "every upsert says which row");
});

test("v27: only the guest calls run without signing in; claiming and blocking need an account", () => {
  const anon = sql.slice(sql.lastIndexOf("grant execute on function public.ranked_guest_new()"));
  assert.ok(/to anon, authenticated;/.test(anon));
  for (const f of ["ranked_guest_claim", "ranked_block_guest", "ranked_poll", "ranked_result"]) {
    assert.ok(!new RegExp(`public\\.${f}\\([^)]*\\)[^;]*to anon`).test(sql), f);
    assert.ok(/auth\.uid\(\)/.test(fn(`public.${f}`)) && /Not signed in/.test(fn(`public.${f}`)), f);
  }
  assert.ok(/private\.ranked_poll_for\(uuid, uuid\), private\.ranked_guest_answer\(uuid, uuid\) from public, anon, authenticated;/.test(sql));
});

test("v27: a signed-in player's rating moves only against a signed-in player; a guest's own rating moves", () => {
  const settle = fn("private.ranked_settle");
  assert.ok(/if not m\.a_is_guest and m\.b_is_guest then v_ca := 0; end if;/.test(settle));
  assert.ok(/if not m\.b_is_guest and m\.a_is_guest then v_cb := 0; end if;/.test(settle));
  assert.ok(/elsif m\.a is not null and not m\.b_is_guest then/.test(settle), "no ranked_ratings row moves against a guest");
  assert.ok(/update private\.ranked_guests g set rating = greatest\(g\.rating \+ v_ca, 0\)/.test(settle));
  assert.ok(!/pair_count|v_counted/.test(settle), "still no limit for the same two players (v19, the owner)");
  assert.ok(/'rated', is_guest or not v_rival_guest/.test(fn("private.ranked_poll_for")));
  assert.ok(/'rated', not m\.a_is_guest and not m\.b_is_guest/.test(fn("public.ranked_result")));
});

test("v27: the limits and the carry-over cap", () => {
  assert.ok(/>= 5 then\s+raise exception 'ranked_guest_wait'/.test(fn("public.ranked_guest_new")), "5 new passes a day from one address");
  const join = fn("public.ranked_guest_join");
  assert.ok(/g\.searches >= 60 then raise exception 'daily_limit'/.test(join), "60 searches a day on a pass");
  assert.ok(/>= 25 then\s+raise exception 'ranked_guests_full'/.test(join), "25 guest battles a day in all");
  assert.ok(/interval '30 days'/.test(fn("private.ranked_guest_tidy")), "a pass unused for 30 days goes");
  const claim = fn("public.ranked_guest_claim");
  assert.ok(/least\(g\.rating, 600\)/.test(claim) && /r\.games > 0 or g\.games = 0/.test(claim), "carried once, at most 600, only into an unplayed account");
  assert.ok(/delete from private\.ranked_guests x where x\.id = g\.id;/.test(claim), "the pass is used up");
  assert.ok(/ranked_guest_blocks k where k\.user_id = x\.user_id and k\.guest_id = p_guest/.test(fn("private.ranked_poll_for")), "blocked guests aren't paired");
  assert.ok(/'Guest ' \|\| animals/.test(fn("private.ranked_guest_name")), "random names only");
});

test("v27: the self-test plays the rules (anon list, unrated, carry, limits)", () => {
  const t = readFileSync(new URL("../../supabase/test_rls_ranked_guests.sql", import.meta.url), "utf8");
  for (const s of ["ranked_guest_join,ranked_guest_leave,ranked_guest_me,ranked_guest_new,ranked_guest_poll,ranked_guest_report,ranked_guest_result",
    "player-rating-moved-by-a-guest", "carry-not-capped", "no-daily-guest-cap", "blocked-guest-paired", "raise exception 'RESULTS ok=% bad=[%]'"]) assert.ok(t.includes(s), s);
  const old = readFileSync(new URL("../../supabase/test_rls_ranked.sql", import.meta.url), "utf8");
  assert.ok(old.includes("p.proname not like 'ranked\\_guest\\_%'"), "v18's self-test allows the guest calls");
});

// ---------- the app's side ----------
const mem = new Map();
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
const S = await import("../../web/js/rankedsync.js");
const R = await import("../../web/js/game/ranked.js");

test("rankedsync: a guest is made once, kept on the device, and plays with the pass", async () => {
  const PASS = "a".repeat(64);
  const calls = [];
  const answers = {
    ranked_guest_new: { status: "ok", pass: PASS, name: "Guest Falcon 12", rating: 0, games: 0, wins: 0 },
    ranked_guest_me: { status: "ok", name: "Guest Falcon 12", rating: 40, games: 2, wins: 2 },
    ranked_guest_join: { status: "waiting", waited: 0, window: 100 },
    ranked_guest_poll: { status: "matched", match: "m9", seed: 5, host: false, rated: true, me: { rating: 40, games: 2 },
      rival: { id: null, guest: false, username: "rival_1", rating: 60, games: 9 } },
    ranked_guest_report: { status: "settled", outcome: "won", change: 21, rated: true, rating: 61 },
  };
  S.useGuestClient({ rpc: async (name, args) => { calls.push([name, args]); return { data: answers[name], error: null }; } });
  assert.equal(await S.guestMe(), null, "no guest yet: nothing asked");
  assert.equal(calls.length, 0);
  const g = await S.guestNew();
  assert.equal(g.name, "Guest Falcon 12");
  assert.equal(S.guestPass(), PASS);
  assert.deepEqual(await S.guestMe(), { rating: 40, games: 2, wins: 2, tier: "bronze", name: "Guest Falcon 12" });
  assert.equal((await S.guest.joinQueue()).status, "waiting");
  const m = await S.guest.pollQueue();
  assert.equal(m.rated, true);
  assert.equal(m.rival.guest, false);
  assert.deepEqual(await S.guest.report("m9", "won"), { status: "settled", outcome: "won", change: 21, rating: 61, rated: true });
  assert.deepEqual(calls.at(-1), ["ranked_guest_report", { pass: PASS, match: "m9", said: "won" }]);
  answers.ranked_guest_me = { status: "gone" };
  assert.equal(await S.guestMe(), null, "a deleted pass is forgotten");
  assert.equal(S.guestPass(), null);
  S.useGuestClient(null);
});

test("rankedsync: a signed-in player against a guest is told it is unrated; signing in carries the guest rating", async () => {
  const q = S.readQueue({ status: "matched", match: "m1", seed: 1, host: true, rated: false, me: { rating: 300, games: 20 },
    rival: { id: null, guest: true, guest_id: "g-1", username: "Guest Otter 4", rating: 80, games: 3 } });
  assert.equal(q.rated, false);
  assert.deepEqual([q.rival.guest, q.rival.guestId, q.rival.id], [true, "g-1", null]);
  assert.equal(S.readResult({ status: "settled", outcome: "lost", change: 0, rated: false, rating: 300 }).rated, false);
  mem.set(S.GUEST_KEY, "b".repeat(64));
  const calls = [];
  S.useClient({ rpc: async (name, args) => { calls.push([name, args]); return { data: { status: "carried", rating: 120 }, error: null }; } });
  assert.deepEqual(await S.claimGuest(), { status: "carried", rating: 120 });
  assert.deepEqual(calls[0], ["ranked_guest_claim", { pass: "b".repeat(64) }]);
  assert.equal(S.guestPass(), null, "the pass is used up");
  assert.equal(await S.claimGuest(), null);
  S.useClient(null);
});

test("rankedsync: the guest limits say what to do", () => {
  assert.match(S.rankedError({ message: "ranked_guests_full" }).message, /full for today/);
  assert.match(S.rankedError({ message: "ranked_guest_wait" }).message, /Too many new guests/);
  assert.match(S.rankedError({ message: "daily_limit" }).message, /enough ranked searching/);
});

test("ranked: the practice rival comes after 20 seconds and plays like the rating", () => {
  assert.equal(R.PRACTICE_S, 20);
  assert.ok(R.PRACTICE_S < R.GIVE_UP_S);
  assert.deepEqual(R.practiceRival(0), { skill: 0.45, foeForm: 0.55 });
  assert.deepEqual(R.practiceRival(1000), { skill: 0.85, foeForm: 0.85 });
  assert.deepEqual(R.practiceRival(99999), R.practiceRival(1000));
  assert.ok(R.practiceRival(500).skill > R.practiceRival(100).skill);
});

test("ranked-ui: guests and the practice rival are behind the switch; the practice rival is never ranked", () => {
  const ui = readFileSync(new URL("../../web/js/game/ranked-ui.js", import.meta.url), "utf8");
  assert.ok(/if \(who !== "ok" && feature\("ranked_guests"\)\) \{ guestCard\(\); return; \}/.test(ui));
  assert.ok(/feature\("ranked_guests"\) \? \(\) =>/.test(ui), "the practice rival only with the switch");
  const practice = ui.slice(ui.indexOf("export function practiceBattle"));
  assert.ok(/mode: "rental"/.test(practice) && !/ranked\.|report/.test(practice), "no ranked call in a practice battle");
  // the rival's creatures are labelled "Practice rival" on the battle screen, not "Rival"
  assert.ok(/mode: "rental", practice: true,/.test(practice));
  const lb = readFileSync(new URL("../../web/js/game/livebattle-ui.js", import.meta.url), "utf8");
  assert.ok(/setup\.practice \? t\("Practice rival"\) : t\("Rival"\)/.test(lb));
  assert.ok(/match\.asGuest \? social\.guestSb\(\) : social\.sb\(\)/.test(ui), "a guest plays on the never-signed-in client");
  const proto = readFileSync(new URL("../../web/js/prototype.js", import.meta.url), "utf8");
  assert.ok(/ranked_guests: \{[^\n]*released: false/.test(proto));
});
