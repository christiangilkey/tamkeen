// Live raid bosses (prototype "raid_live"): the rules (web/js/game/raid.js), that boss moves can never reach a player's
// creature, and the SQL file (supabase/v23-raid-live.sql, never run here: these read it).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as R from "../../web/js/game/raid.js";
import { BOSSES, MOVES, SHOP_MOVES } from "../../web/js/game/data.js";
import { GIFT_MOVES } from "../../web/js/game/gifts.js";
import { cleanTeam, isMove } from "../../web/js/game/remote.js";
import { versionsOf } from "../../web/js/game/raidvariants.js";

test("The Forgetting and the four mythology bosses kept take turns, each with four moves of its own (pictures 33 A, 47)", () => {
  assert.deepEqual(Object.keys(R.RAID_BOSSES), R.RAID_TURNS, "they take turns in this order (picture 33 A)");
  for (const id of Object.keys(R.RAID_BOSSES)) assert.ok(R.raidBossName(id), `${id} has a name`);
  assert.deepEqual(R.RAID_TURNS, ["forgetting", "marid", "ifrit", "silat", "nasnas"], "picture 47's six less the Ghul and the Rukh (cut 2026-12-04), after The Forgetting");
  assert.deepEqual(Object.entries(R.RAID_BOSSES).filter(([, b]) => b.ready).map(([id]) => id), R.RAID_TURNS, "all five approved (the owner, 2026-12-10: \"Decision 3, all of them\")");
  assert.deepEqual([R.RAID_BOSSES.marid.element, R.RAID_BOSSES.ifrit.element], ["spark", "ember"], "the Word Jar's and the Snuffer's elements (picture 47)");
  assert.equal(R.RAID_BOSSES.forgetting.element, "dusk", "always dusk (the owner's pick)");
  assert.deepEqual([...R.RAID_BOSSES.forgetting.moves, R.RAID_BOSSES.forgetting.rage], ["babble_wave", "garble_rain", "fog_bank", "oblivion"]);
  const turns = R.raidTurns(); // (only bosses with versions of their own: the owner, 2026-12-19)
  assert.deepEqual(turns, R.RAID_TURNS, "all five have them, The Forgetting too");
  for (const id of turns) assert.equal(versionsOf(id).length, 3, id);
  { // one a week in turn
    const n = turns.length;
    const seen = Array.from({ length: n + 1 }, (_, k) => R.raidBossFor(new Date(Date.UTC(2027, 0, 4 + 7 * k))));
    assert.deepEqual(new Set(seen.slice(0, n)).size, n, "as many weeks, as many bosses");
    assert.equal(seen[n], seen[0], "then round again");
  }
  const saved = Object.fromEntries(Object.entries(R.RAID_BOSSES).map(([id, b]) => [id, b.ready]));
  try { // a boss not approved never comes up
    for (const [id, b] of Object.entries(R.RAID_BOSSES)) b.ready = id === "marid";
    for (const d of ["2026-12-01", "2027-03-15", "2027-08-30"]) assert.equal(R.raidBossFor(new Date(d)), "marid");
  } finally { for (const [id, r] of Object.entries(saved)) R.RAID_BOSSES[id].ready = r; }
  for (const [id, b] of Object.entries(R.RAID_BOSSES)) {
    assert.equal(b.moves.length, 3, id);
    for (const m of [...b.moves, b.rage]) assert.ok(R.bossMove(m), `${id}: ${m} is a boss move`);
  }
  assert.equal(R.BOSS_MOVES.length, new Set(R.BOSS_MOVES.map((m) => m.id)).size, "no two boss moves share an id");
});

test("daily raid bosses (prototype raid_daily, the owner's picks 3 A and 4 A): a new boss each day, approved ones only", () => {
  const day = (y, m, d, hour = 12) => new Date(y, m, d, hour); // (the player's own days, as raidBossOfDay counts them)
  const saved = Object.fromEntries(Object.entries(R.RAID_BOSSES).map(([id, b]) => [id, b.ready]));
  try {
    for (const [id, b] of Object.entries(R.RAID_BOSSES)) b.ready = id === "marid"; // only the Marid approved
    for (let k = 0; k < 10; k++) assert.equal(R.raidBossOfDay(day(2026, 11, 10 + k)), "marid", "only the Marid is approved: it every day");
    R.RAID_BOSSES.ifrit.ready = true; // one more approved: the two take turns, a day each
    const two = Array.from({ length: 6 }, (_, k) => R.raidBossOfDay(day(2027, 0, 4 + k)));
    assert.deepEqual(new Set(two), new Set(["marid", "ifrit"]));
    for (let k = 1; k < two.length; k++) assert.notEqual(two[k], two[k - 1], "a different boss each day");
    assert.ok(!two.includes("silat"), "a boss not approved never comes up");
    for (const b of Object.values(R.RAID_BOSSES)) b.ready = true; // all approved: each the same share, in turn
    const n = R.raidTurns().length;
    const seen = Array.from({ length: 4 * n }, (_, k) => R.raidBossOfDay(day(2027, 0, 4 + k)));
    for (const id of R.raidTurns()) assert.equal(seen.filter((x) => x === id).length, 4, `${id}: four days in ${4 * n}`);
    assert.deepEqual(seen.slice(0, n).sort(), [...R.raidTurns()].sort(), "as many days, as many bosses");
    assert.equal(R.raidBossOfDay(day(2027, 0, 4, 0)), R.raidBossOfDay(day(2027, 0, 4, 23)), "the same boss all day");
    assert.notEqual(R.raidBossOfDay(day(2027, 0, 4, 23)), R.raidBossOfDay(day(2027, 0, 5, 0)), "a new one at midnight");
  } finally { for (const [id, r] of Object.entries(saved)) R.RAID_BOSSES[id].ready = r; }
  { // as they are: daily turns, in RAID_TURNS order, then round again
    const turns = R.raidTurns(), n = turns.length;
    const days = Array.from({ length: 2 * n }, (_, k) => R.raidBossOfDay(day(2027, 1, 1 + k)));
    assert.deepEqual(new Set(days.slice(0, n)).size, n, "as many days, as many bosses");
    assert.deepEqual(days.slice(n), days.slice(0, n), "then the same again");
    const at = turns.indexOf(days[0]);
    assert.deepEqual(days.slice(0, n), [...turns.slice(at), ...turns.slice(0, at)], "in RAID_TURNS order");
  }
  const ui = readFileSync(new URL("../../web/js/game/raid-ui.js", import.meta.url), "utf8");
  assert.match(ui, /const daily = \(\) => feature\("raid_daily"\);/);
  assert.match(ui, /daily\(\) \? raidBossOfDay\(date\) : raidBossFor\(date\)/, "the week's boss without the prototype");
  assert.match(ui, /raids\.open\(boss\.id, week\)/, "the reward and the server's rows stay weekly (pick 3 A: no new SQL)");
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
  assert.deepEqual(R.noBossMoves([{ moves: ["cinder", "fog_bank"] }])[0].moves, ["cinder"]);
});

test("the boss's health is the same share per player, and a drop takes that share away", () => {
  const many = (n) => Array.from({ length: n }, () => ({ cards: 0 }));
  const two = R.raidHealth(many(2)), four = R.raidHealth(many(4)), eight = R.raidHealth(many(8));
  assert.equal(four, 4 * R.SHARE_HP);
  assert.equal(R.SHARE_HP, Math.round(Math.round(1360 * 0.7) / 2 * 1.3), "30% less health than before 2026-12-12, then half of that, then 30% back up (the owner, 2026-12-13)");
  assert.equal(eight, 2 * four, "4 players and up: the same share each");
  assert.equal(two, Math.round(2 * R.SHARE_HP * R.SMALL_SHARE[2]), "a pair's shares are a little smaller (picture 45 A)");
  assert.ok(two < 2 * R.SHARE_HP && R.raidHealth(many(3)) < 3 * R.SHARE_HP, "small raids are softened (45 A)");
  assert.equal(R.raidHealth([{ cards: 5000 }, { cards: 0 }]), two, "every player adds the same, however many cards (the owner's pick, 11 B)");
  assert.equal(R.raidHealth([{ cards: 0 }]), two, "never less than two players' worth");
  const boss = R.raidBoss("forgetting", many(3));
  const full = boss.max;
  boss.hp = 1200; // (under its full health: 3 shares of SHARE_HP, softened)
  const taken = R.dropped(boss, 0, [0, 0, 0]);
  assert.equal(boss.hp, 800, "a third of what it has left goes with the third player");
  assert.equal(boss.max, full - Math.round(full / 3));
  R.rejoined(boss, taken);
  assert.equal(boss.hp, 1200);
  assert.equal(boss.max, full);
  const nearly = { hp: 2, max: 100 };
  R.dropped(nearly, 0, [0, 0]);
  assert.ok(nearly.hp >= 1, "a drop never knocks the boss out");
});

test("the rage move comes only under half health, and never the same move twice running", () => {
  const boss = R.raidBoss("forgetting", [{ cards: 0 }, { cards: 0 }]);
  for (let i = 0; i < 50; i++) assert.notEqual(R.nextBossMove(boss, () => i / 50), "oblivion");
  boss.hp = boss.max * 0.4;
  let rage = 0;
  for (let i = 0; i < 50; i++) { const m = R.nextBossMove(boss, () => i / 50, "babble_wave"); assert.notEqual(m, "babble_wave"); if (m === "oblivion") rage++; }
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
  assert.ok(bare.includes(`check (boss in (${Object.keys(R.RAID_BOSSES).map((id) => `'${id}'`).join(", ")}))`), "the same bosses");
  assert.ok(bare.includes(`not in (${Object.keys(R.RAID_BOSSES).map((id) => `'${id}'`).join(", ")}) then raise exception 'raid_bad_boss'`), "raid_open takes only raid bosses");
  assert.ok(bare.includes(`>= ${R.RAID_MAX} then raise exception 'raid_full'`) && bare.includes(`p.id) < ${R.RAID_MAX}`), "RAID_MAX");
  assert.ok(bare.includes(`if n < ${R.RAID_MIN} then raise exception 'raid_too_few'`), "RAID_MIN");
  assert.ok(bare.includes(`interval '${R.GATHER_S / 60} minutes'`), "GATHER_S");
});

// ---------- what the server answers, checked (raidsync.js) ----------
import * as RS from "../../web/js/raidsync.js";
const U1 = "11111111-1111-1111-1111-111111111111", U2 = "22222222-2222-2222-2222-222222222222";

test("a raid from the server is checked: ids as ids, names cut, unknown bosses and states refused", () => {
  const r = RS.readRaid({ raid: U1, state: "open", boss: "static", week: 2900, seed: 77, opener: U2, host: true, players: 99, age: 12,
    members: [{ id: U2, username: "a".repeat(80), me: false }, { id: "<img>", username: "x" }, { id: U1, username: "me", me: true, said: "won" }] });
  assert.equal(r.raid, U1);
  assert.equal(r.members.length, 2, "a member without a real id is dropped");
  assert.equal(r.members[0].username.length, 20);
  assert.equal(r.players, R.RAID_MAX);
  assert.equal(r.members[1].said, "won");
  assert.equal(RS.readRaid({ raid: U1, boss: "not_a_boss" }).state, "gone");
  assert.equal(RS.readRaid({ state: "gone" }).state, "gone");
  assert.equal(RS.readRaid({ raid: U1, boss: "static", state: "weird" }).state, "gone");
  const inv = RS.readInvites([{ raid: U1, boss: "fade" }, { raid: U2, boss: "mumbler", opener: "pal", members: ["pal", "b"] }]);
  assert.deepEqual(inv.map((x) => x.raid), [U2]);
  assert.deepEqual(RS.readWeek({ mine: true, beaten: ["a", 5, "b"], open: -3 }), { mine: true, beaten: ["a", "b"], open: 0 });
});

test("a missing SQL file says raids aren't switched on yet", () => {
  assert.equal(RS.raidError({ code: "PGRST202", message: "Could not find the function public.raid_week" }).message, "Raids aren't switched on yet.");
  assert.match(RS.raidError({ message: "raid_not_allowed" }).message, /friends and guild-mates/);
});

// ---------- the battle screen's link (raidlive.js) ----------
import { raidNet } from "../../web/js/game/raidlive.js";
import { newGenome } from "../../web/js/game/genome.js";
import { TILE } from "../../web/js/game/livebattle.js";

test("raidNet: the screen gets an ordinary-looking battle; a guest's question comes from its own words", async () => {
  const cols = 40, rows = 20;
  const field = () => ({ seed: 1, theme: "meadow", cols, rows, width: cols * TILE, height: rows * TILE, base: "grass", tiles: Array(cols * rows).fill("grass"),
    props: [], propTiles: Array(cols * rows).fill(null), starts: { me: { x: 6 * TILE + 8, y: 10 * TILE + 8 }, foe: { x: 34 * TILE + 8, y: 10 * TILE + 8 } } });
  const raid = { raid: U1, boss: "forgetting", seed: 5, opener: U1, members: [{ id: U1, username: "host" }, { id: U2, username: "guest" }] };
  const clock = { t: 10 }, ears = {}, q = { [U1]: [], [U2]: [] };
  const tp = (me, them) => ({ send: (m) => q[them].push(JSON.parse(JSON.stringify(m))), onMessage: (f) => { ears[me] = f; }, joined: () => true, close: () => {} });
  const g = (s) => ({ ...newGenome(s, "ember"), growth: 0.9, loadout: ["tackle"] });
  const nets = { [U1]: raidNet({ raid, me: U1, team: [g(3)], transport: tp(U1, U2), now: () => clock.t, makeMap: field, rand: () => 0.5 }),
                 [U2]: raidNet({ raid, me: U2, team: [g(9)], transport: tp(U2, U1), now: () => clock.t, makeMap: field, rand: () => 0.5 }) };
  const deliver = () => { for (const id of [U1, U2]) for (const m of q[id].splice(0)) ears[id](m); };
  const both = Promise.all([nets[U1].connect(), nets[U2].connect()]);
  for (let i = 0; i < 6; i++) { deliver(); await Promise.resolve(); }
  await both;
  const ask = (w) => () => ({ uid: w, prompt: w, sentence: "", options: ["right", "b", "c", "d"], answer: 0 });
  const faces = { [U1]: nets[U1].start({ ask: ask("h") }), [U2]: nets[U2].start({ ask: ask("g") }) };
  assert.equal(nets[U2].guest, true);
  assert.equal(faces[U2].mode, "raid");
  nets[U1].battle.nextBossAt = 1e9;
  const tick = (s) => { for (let t = 0; t < s; t += 1 / 30) { clock.t += 1 / 30; for (const id of [U1, U2]) { deliver(); nets[id].engine.step(faces[id], 1 / 30); } } };
  tick(0.4);
  nets[U2].engine.input(faces[U2], { attack: "tackle" });
  tick(0.5);
  assert.equal(faces[U2].quiz && faces[U2].quiz.q.prompt, "g", "the guest is asked its own word");
  assert.equal(faces[U1].quiz, null, "the host isn't asked the guest's question");
  const v = nets[U2].view();
  assert.equal(v.foe.boss, true);
  assert.equal(v.allies.length, 1);
  nets[U1].stop(); nets[U2].stop();
});

import { practiceNet } from "../../web/js/game/raidlive.js";
import { current } from "../../web/js/game/livebattle.js";
test("the word stones light from the screen too: a right answer through the screen's question lights the stone (the owner, 2026-12-13)", () => {
  // (the screen reads the question through the net's quiz getter, which marks it stone: true; that used to overwrite
  // which stone it was, so the player's own right answers said "The stone lights up!" and lit nothing)
  const cols = 60, rows = 40;
  const field = () => ({ seed: 1, theme: "meadow", cols, rows, width: cols * TILE, height: rows * TILE, base: "grass", tiles: Array(cols * rows).fill("grass"),
    props: [], propTiles: Array(cols * rows).fill(null), starts: { me: { x: 10 * TILE + 8, y: 20 * TILE + 8 }, foe: { x: 30 * TILE + 8, y: 20 * TILE + 8 } } });
  const g = (s) => ({ ...newGenome(s, "ember"), growth: 0.9, loadout: ["tackle"] });
  const net = practiceNet({ boss: "forgetting", team: [g(3)], makeMap: field, seed: 7 });
  const face = net.start({ ask: () => ({ uid: "w", prompt: "w", sentence: "", options: ["right", "b", "c", "d"], answer: 0 }) });
  const b = net.battle;
  b.nextBossAt = 1e9; b.nextMeaningAt = 1e9;
  b.boss.hp = Math.floor(b.boss.max * R.SHIELD_AT) - 1;
  net.engine.step(face, 0.05);
  assert.ok(b.shield, "the fog shields the boss at half its health");
  const f = current(b.byId.get("me").inst, "me");
  let broke = false;
  for (let k = 0; k < R.STONES; k++) {
    Object.assign(f, { x: b.shield.stones[k].x, y: b.shield.stones[k].y });
    net.engine.step(face, 0.05);
    const q = face.quiz;
    assert.ok(q && q.stone, `standing at stone ${k} asks a word`);
    const ev = net.engine.answer(face, q.q.answer);
    if (k < R.STONES - 1) assert.equal(b.shield.stones[k].lit, true, `stone ${k} is lit`);
    broke = ev.some((e) => e.kind === "shield-break");
  }
  assert.ok(broke, "all four lit: the shield breaks");
  assert.equal(b.shield, null);
});

test("a raid asks this week's words first; with fewer than 20, the newest older ones fill in (the owner's picks 10 + 40 A)", () => {
  const now = new Date(2027, 0, 6, 12); // a Wednesday
  const monday = new Date(2027, 0, 4).getTime() / 1000;
  const w = (i, at) => ({ uid: `w${i}`, text: `word${i}`, meaning: `m${i}`, created_at: at });
  const old = Array.from({ length: 40 }, (_, i) => w(i, monday - 86400 * (i + 1)));
  const few = [w(100, monday + 3600), w(101, monday + 7200)];
  const got = R.raidWords([...old, ...few], now);
  assert.equal(got.length, R.RAID_WORDS_MIN);
  assert.deepEqual(got.slice(0, 2).map((v) => v.uid).sort(), ["w100", "w101"], "this week's first");
  assert.equal(got[2].uid, "w0", "then the newest older word");
  const many = Array.from({ length: 30 }, (_, i) => w(200 + i, monday + 60 * (i + 1)));
  const all = R.raidWords([...old, ...many], now);
  assert.equal(all.length, 30, "a big week: all of this week's words, nothing older");
  assert.ok(all.every((v) => v.uid >= "w200"));
  assert.equal(R.raidWords([w(1, (monday + 60) * 1000)], now).length, 1, "milliseconds read as well");
});

import { finishBattle, newState } from "../../web/js/game/rules.js";
test("a practice raid pays battle XP only: no coins, no rating (picture 13 A)", () => {
  const s = newState();
  const before = s.coins;
  const out = finishBattle(s, { mode: "raid", won: true, practice: true, right: 3, wrong: 0, wellKnown: 0 });
  assert.equal(out.coins, 0);
  assert.equal(s.coins, before);
  assert.equal(out.rating, 0);
  assert.ok(out.xp > 0);
});

test("a boss's drawn strips have the frames raid.js expects (BOSS_ART: attack and faint in 6)", () => {
  // bosses redrawn at 6 frames so far; each joins this list when its animations are redone
  const redone = ["ifrit", "silat", "nasnas", "marid", "forgetting"];
  const png = (p) => { const b = readFileSync(p); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; };
  for (const id of redone) {
    for (const [anim, n] of Object.entries(R.BOSS_ART.anims)) {
      const { w, h } = png(new URL(`../../web/game-art/boss/${id}/${anim}.png`, import.meta.url));
      assert.equal(h, R.BOSS_ART.frame, `${id} ${anim}: frame height`);
      assert.equal(w, R.BOSS_ART.frame * n, `${id} ${anim}: ${n} frames side by side`);
    }
  }
});

test("patterns (decisions 85-89): three per boss, never before two ordinary moves, never the same one twice running", () => {
  for (const [id, b] of Object.entries(R.RAID_BOSSES)) {
    assert.equal(b.patterns.length, 3, id);
    for (const m of b.patterns) {
      assert.ok(R.bossMove(m) && R.bossMove(m).pattern, `${id}: ${m} is a pattern move`);
      assert.equal(R.moveBoss(m), id, `${m} belongs to ${id}`);
      assert.ok(!b.moves.includes(m) && b.rage !== m);
    }
  }
  const boss = R.raidBoss("marid", [{ cards: 0 }, { cards: 0 }]);
  const pats = R.RAID_BOSSES.marid.patterns;
  for (let i = 0; i < 40; i++) for (const since of [0, 1]) assert.ok(!pats.includes(R.nextBossMove(boss, () => i / 40, "crackle", since)), "not before two ordinary moves");
  for (let i = 0; i < 40; i++) { const m = R.nextBossMove(boss, () => (i % 10) / 25, pats[0], 2); assert.notEqual(m, pats[0], "never the same pattern twice running"); }
  // a long fight, the way crowdbattle.js keeps count: about one attack in four is a pattern
  let seed = 7, since = 0, last = null, n = 0, run = 0, longest = 0;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 4000; i++) {
    const m = R.nextBossMove(boss, rand, last, since);
    const p = pats.includes(m);
    n += p; since = p ? 0 : since + 1; last = m;
    run = p ? run + 1 : 0; longest = Math.max(longest, run);
  }
  assert.equal(longest, 1, "never two patterns in a row");
  assert.ok(n / 4000 > 0.18 && n / 4000 < 0.3, `a pattern ${(n / 40).toFixed(0)}% of the time`);
});

test("each boss attack's own art (decision 84 A): every file BOSS_FX lists is there, with its frames", () => {
  const png = (p) => { const b = readFileSync(p); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; };
  for (const [move, parts] of Object.entries(R.BOSS_FX)) {
    assert.ok(R.isBossMove(move), move);
    for (const [part, n] of Object.entries(parts)) {
      assert.ok(["hit", "mark", "land"].includes(part), `${move}: ${part}`);
      const { w, h } = png(new URL(`../../web/game-art/boss/fx/${move}_${part}.png`, import.meta.url));
      assert.equal(w, h * n, `${move} ${part}: ${n} square frames in a row`);
    }
  }
  for (const id of Object.keys(R.RAID_BOSSES)) assert.ok(/^#[0-9a-f]{6}$/.test(R.lookOf(R.RAID_BOSSES[id].moves[0]).fill), `${id} has its own warning colour`);
});

// ---------- the focus shield in raids (prototype pve_focus; the owner, 2026-12-16) ----------
import * as LBF from "../../web/js/game/livebattle.js";
import * as CBF from "../../web/js/game/crowdbattle.js";
import { rng } from "../../web/js/game/genome.js";
const focusField = () => { const cols = 60, rows = 40; return { seed: 1, theme: "meadow", cols, rows, width: cols * TILE, height: rows * TILE, base: "grass", tiles: Array(cols * rows).fill("grass"),
  props: [], propTiles: Array(cols * rows).fill(null), starts: { me: { x: 10 * TILE + 8, y: 20 * TILE + 8 }, foe: { x: 30 * TILE + 8, y: 20 * TILE + 8 } } }; };
const focusAsk = () => ({ uid: "w", prompt: "w", sentence: "", options: ["right", "b", "c", "d"], answer: 0 });
const fg = (s) => ({ ...newGenome(s, "ember"), growth: 0.9, loadout: ["tackle"] });
/** A practice raid (no allies unless given), its card opened by the player's first move. */
function focusRaid({ focus = true, allies = [], seed = 7 } = {}) {
  const net = practiceNet({ boss: "forgetting", team: [fg(3)], makeMap: focusField, seed, focus, allies });
  const face = net.start({ ask: focusAsk });
  const b = net.battle;
  b.nextMeaningAt = 1e9;
  return { net, face, b, me: b.byId.get("me") };
}
function openRaidCard(r) {
  const f = current(r.me.inst, "me");
  Object.assign(r.b.boss, { x: f.x + 40, y: f.y });
  r.net.engine.input(r.face, { attack: "tackle" });
  for (let k = 0; k < 5 && !r.me.inst.quiz; k++) r.net.engine.step(r.face, 0.02);
  assert.ok(r.me.inst.quiz, "the card is open");
}

test("focus, solo: the boss holds its next attack while the card's shield is up, and strikes once it drops (no stalling)", () => {
  const r = focusRaid();
  r.b.nextBossAt = 1e9;
  openRaidCard(r);
  r.b.nextBossAt = 0;
  for (let k = 0; k < 40; k++) r.net.engine.step(r.face, 0.05); // 2 s
  assert.equal(r.b.zones.length, 0, "held");
  let at = null;
  for (let k = 0; k < 40 && at === null; k++) { r.net.engine.step(r.face, 0.05); if (r.b.zones.length) at = k; }
  assert.ok(at !== null, "it struck after the 3 s, with no answer");
  assert.ok(r.me.inst.quiz, "the card still open");
  assert.equal(LBF.focusOn(r.me.inst), false);
});

test("focus, solo: answered, the shield drops and the held attack comes at once", () => {
  const r = focusRaid();
  r.b.nextBossAt = 1e9;
  openRaidCard(r);
  r.b.nextBossAt = 0;
  for (let k = 0; k < 10; k++) r.net.engine.step(r.face, 0.05);
  assert.equal(r.b.zones.length, 0);
  r.net.engine.answer(r.face, 0);
  r.me.inst.aiming = null;
  r.net.engine.step(r.face, 0.05);
  assert.ok(r.b.zones.length > 0);
});

test("focus: a zone the boss starts after the card opened doesn't hurt the focused player; one already on its way does", () => {
  for (const before of [true, false]) {
    const r = focusRaid();
    r.b.nextBossAt = 1e9;
    const f = current(r.me.inst, "me");
    const zone = () => ({ id: 9000, move: R.RAID_BOSSES.forgetting.moves[0], born: r.b.time, element: "dusk", kind: "circle", x: f.x, y: f.y - CBF.HIT_UP, r: 40, t: 0, warn: 0.4, landed: false, hit: [] });
    if (before) r.b.zones.push(zone());
    openRaidCard(r);
    if (!before) r.b.zones.push(zone());
    const hp = f.hp;
    for (let k = 0; k < 20; k++) r.net.engine.step(r.face, 0.05);
    if (before) assert.ok(f.hp < hp, "already on its way: it lands");
    else assert.equal(f.hp, hp, "started under the shield: blocked");
  }
});

test("focus off, or on with no card open: a seeded raid plays exactly as before (no random numbers drawn)", () => {
  const run = (focus) => {
    const b = CBF.newCrowdBattle({ players: [{ id: "me", team: [fg(3)], cards: 50 }, { id: "two", team: [fg(5)], cards: 50 }], map: focusField(), seed: 11,
      boss: "forgetting", me: "me", ask: focusAsk, rand: rng(11), focus, autoAnswer: { right: 0.75, delay: 2.2 } });
    b.nextMeaningAt = 1e9;
    const log = [];
    for (let k = 0; k < 600; k++) { CBF.step(b, 0.05); log.push(`${b.lastMove}|${b.zones.length}|${Math.round(b.boss.x)}|${Math.round(b.boss.hp)}`); }
    return [log.join(","), b.rand()];
  };
  assert.deepEqual(run(true), run(false));
});

test("focus, two players over raidNet: the guest opens a card (on the host) and the host's boss turns to the other player", async () => {
  const cols = 40, rows = 20;
  const field = () => ({ seed: 1, theme: "meadow", cols, rows, width: cols * TILE, height: rows * TILE, base: "grass", tiles: Array(cols * rows).fill("grass"),
    props: [], propTiles: Array(cols * rows).fill(null), starts: { me: { x: 6 * TILE + 8, y: 10 * TILE + 8 }, foe: { x: 34 * TILE + 8, y: 10 * TILE + 8 } } });
  const raid = { raid: U1, boss: "forgetting", seed: 5, opener: U1, members: [{ id: U1, username: "host" }, { id: U2, username: "guest" }] };
  const clock = { t: 10 }, ears = {}, q = { [U1]: [], [U2]: [] };
  const tp = (me, them) => ({ send: (m) => q[them].push(JSON.parse(JSON.stringify(m))), onMessage: (f) => { ears[me] = f; }, joined: () => true, close: () => {} });
  const nets = { [U1]: raidNet({ raid, me: U1, team: [fg(3)], transport: tp(U1, U2), now: () => clock.t, makeMap: field, rand: () => 0.5, focus: true }),
                 [U2]: raidNet({ raid, me: U2, team: [fg(9)], transport: tp(U2, U1), now: () => clock.t, makeMap: field, rand: () => 0.5, focus: true }) };
  const deliver = () => { for (const id of [U1, U2]) for (const m of q[id].splice(0)) ears[id](m); };
  const both = Promise.all([nets[U1].connect(), nets[U2].connect()]);
  for (let i = 0; i < 6; i++) { deliver(); await Promise.resolve(); }
  await both;
  const faces = { [U1]: nets[U1].start({ ask: focusAsk }), [U2]: nets[U2].start({ ask: focusAsk }) };
  const host = nets[U1].battle;
  host.nextBossAt = 1e9; host.nextMeaningAt = 1e9;
  const tick = (s) => { for (let t = 0; t < s; t += 1 / 30) { clock.t += 1 / 30; for (const id of [U1, U2]) { deliver(); nets[id].engine.step(faces[id], 1 / 30); } } };
  tick(0.3);
  host.boss.target = U2;
  host.boss.replan = 99;
  nets[U2].engine.input(faces[U2], { attack: "tackle" });
  tick(0.4);
  const guestOnHost = host.byId.get(U2);
  assert.ok(guestOnHost.inst.quiz, "the guest's card is open on the host");
  assert.equal(LBF.focusOn(guestOnHost.inst), true, "its shield is up on the host");
  assert.equal(host.boss.target, U1, "the boss turned to the other player");
  assert.ok(faces[U2].focus, "the guest's screen offers I don't know");
  nets[U2].engine.answer(faces[U2], LBF.IDK);
  tick(0.3);
  assert.equal(guestOnHost.inst.answers.idk, 1, "the guest's honest I don't know reached the host");
  assert.equal(guestOnHost.inst.answers.wrong, 0);
  nets[U1].stop(); nets[U2].stop();
});

test("the raid block names the boss and describes it nowhere (the owner, 2026-12-20)", () => {
  const read = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
  const ui = read("web/js/game/raid-ui.js");
  assert.ok(!ui.includes("boss.text"), "no line under the boss's name");
  assert.ok(!/fr-boss-text"><strong><\/strong><span>/.test(ui));
  assert.ok(!read("web/css/app.css").includes(".fr-boss-text span"));
});
