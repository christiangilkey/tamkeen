// Live raid bosses (prototype "raid_live"): the rules (web/js/game/raid.js), that boss moves can never reach a player's
// creature, and the SQL file (supabase/v23-raid-live.sql, never run here: these read it).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as R from "../../web/js/game/raid.js";
import { BOSSES, MOVES, SHOP_MOVES } from "../../web/js/game/data.js";
import { GIFT_MOVES } from "../../web/js/game/gifts.js";
import { cleanTeam, isMove } from "../../web/js/game/remote.js";

test("every weekly boss is a raid boss with four moves of its own", () => {
  assert.deepEqual(Object.keys(R.RAID_BOSSES).sort(), BOSSES.map((b) => b.id).sort());
  for (const [id, b] of Object.entries(R.RAID_BOSSES)) {
    assert.equal(b.moves.length, 3, id);
    for (const m of [...b.moves, b.rage]) assert.ok(R.bossMove(m), `${id}: ${m} is a boss move`);
  }
  assert.equal(R.BOSS_MOVES.length, new Set(R.BOSS_MOVES.map((m) => m.id)).size, "no two boss moves share an id");
});

test("boss moves can never be learned, bought, given, merged or brought into a battle between people", () => {
  assert.ok(R.SEPARATE);
  for (const m of R.BOSS_MOVES) {
    assert.ok(!MOVES.some((x) => x.id === m.id), `${m.id} is not in MOVES`);
    assert.ok(!SHOP_MOVES.some((x) => x.id === m.id), `${m.id} is not sold`);
    assert.ok(!GIFT_MOVES.some((x) => x.id === m.id), `${m.id} can't be given`);
    assert.equal(isMove(m.id), false, `${m.id} is refused when a friend's or ranked team arrives`);
  }
  const sent = cleanTeam([{ type: "ember", stage: "juvenile", moves: ["cinder", "babble_wave", "oblivion"], look: {} }]);
  for (const f of sent) assert.ok(!(f.moves || []).some(R.isBossMove), "a team that arrives loses any boss move");
  assert.deepEqual(R.noBossMoves([{ moves: ["cinder", "erasure"] }])[0].moves, ["cinder"]);
});

test("the boss's health is a share per player, bigger for more cards, and a drop takes that share away", () => {
  const two = R.raidHealth([{ cards: 0 }, { cards: 0 }]), four = R.raidHealth([{ cards: 0 }, { cards: 0 }, { cards: 0 }, { cards: 0 }]);
  assert.equal(two, 2 * R.SHARE_HP);
  assert.equal(four, 2 * two);
  assert.ok(R.raidHealth([{ cards: 5000 }, { cards: 0 }]) > two, "more cards, a bigger share");
  assert.equal(R.raidHealth([{ cards: 0 }]), R.RAID_MIN * R.SHARE_HP, "never less than two players' worth");
  const boss = R.raidBoss("static", [{ cards: 0 }, { cards: 0 }, { cards: 0 }]);
  boss.hp = 1500;
  const taken = R.dropped(boss, 0, [0, 0, 0]);
  assert.equal(boss.hp, 1000);
  assert.equal(boss.max, 1800);
  R.rejoined(boss, taken);
  assert.equal(boss.hp, 1500);
  assert.equal(boss.max, 2700);
  const nearly = { hp: 2, max: 100 };
  R.dropped(nearly, 0, [0, 0]);
  assert.ok(nearly.hp >= 1, "a drop never knocks the boss out");
});

test("the rage move comes only under half health, and never the same move twice running", () => {
  const boss = R.raidBoss("mumbler", [{ cards: 0 }, { cards: 0 }]);
  for (let i = 0; i < 50; i++) assert.notEqual(R.nextBossMove(boss, () => i / 50), "undertow");
  boss.hp = boss.max * 0.4;
  let rage = 0;
  for (let i = 0; i < 50; i++) { const m = R.nextBossMove(boss, () => i / 50, "babble_wave"); assert.notEqual(m, "babble_wave"); if (m === "undertow") rage++; }
  assert.ok(rage > 0);
  assert.ok(R.bossGap(boss, () => 0.5) < R.bossGap({ ...boss, hp: boss.max }, () => 0.5), "faster in a rage");
});

test("a raid's result: battle XP from right answers, no rating", () => {
  const r = R.raidResult({ won: true, wellKnown: 7.9 });
  assert.equal(r.mode, "raid");
  assert.equal(r.wellKnown, 7);
});

// ---------- the SQL file ----------
const SQL = readFileSync(new URL("../../supabase/v23-raid-live.sql", import.meta.url), "utf8");
const bare = SQL.replace(/--[^\n]*/g, "");

test("the SQL file: no table rules, every UPDATE and DELETE has a WHERE, only the listed calls are open", () => {
  assert.ok(!/create policy/i.test(bare), "no reading or writing rule: everything goes through the functions");
  for (const t of ["raid_parties", "raid_members", "raid_wins"]) {
    assert.ok(bare.includes(`alter table public.${t} enable row level security`), `${t}: row-level security on`);
  }
  for (const m of bare.matchAll(/\b(update|delete from)\s+public\.\w+[^;]*;/gi)) assert.ok(/\bwhere\b/i.test(m[0]), `needs a where: ${m[0].slice(0, 80)}`);
  const open = [...bare.matchAll(/create or replace function public\.(\w+)/g)].map((m) => m[1]).sort();
  assert.deepEqual(open, ["raid_invites", "raid_join", "raid_leave", "raid_open", "raid_poll", "raid_report", "raid_start", "raid_week"]);
  for (const name of open) {
    const at = bare.indexOf(`function public.${name}(`), body = bare.slice(at, bare.indexOf("end $$;", at));
    assert.ok(/if me is null then raise exception 'Not signed in'/.test(body), `${name}: signed-in people only`);
  }
  assert.ok(/from public, anon;/.test(bare) && /to authenticated;/.test(bare), "signed-in people only");
  assert.ok(/private\.are_connected\(person, p\.opener\)/.test(bare), "only a friend or guild-mate of the opener may join");
  assert.ok(/private\.blocked_between\(person, m\.user_id\)/.test(bare), "nobody blocked by anyone in the raid");
  assert.ok(/private\.are_connected\(me, w\.user_id\)/.test(bare), "who beat the boss: friends and guild-mates only");
});

test("the SQL file's numbers are the app's numbers", () => {
  assert.ok(bare.includes(`check (boss in (${BOSSES.map((b) => `'${b.id}'`).join(", ")}))`), "the same bosses");
  assert.ok(bare.includes(`>= ${R.RAID_MAX} then raise exception 'raid_full'`) && bare.includes(`p.id) < ${R.RAID_MAX}`), "RAID_MAX");
  assert.ok(bare.includes(`if n < ${R.RAID_MIN} then raise exception 'raid_too_few'`), "RAID_MIN");
  assert.ok(bare.includes(`interval '${R.GATHER_S / 60} minutes'`), "GATHER_S");
});
