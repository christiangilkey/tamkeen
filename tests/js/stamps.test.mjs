// Daily stamps and Keepsake chests (prototype "daily_stamps"): web/js/game/stamps.js, chests.js, rarity.js.
// The two devices meeting are in tests/fixtures/game_merge_stamps.json (gamemerge.test.mjs and test_gamemerge.py).
import { test } from "node:test";
import assert from "node:assert/strict";
import { newState, normalize, dayNumber } from "../../web/js/game/rules.js";
import { DECOR, ITEMS } from "../../web/js/game/data.js";
import { combine } from "../../web/js/game/merge.js";
import {
  AWAY_DAYS, MONTH_PIECES, PIECE_SPOOLS, WEEK, blocked, card, chestsWon, monthOf, noteTime, ready, stamp, stepOn, waiting,
} from "../../web/js/game/stamps.js";
import { DUP, ODDS, PITY, PRICE, RIBBON, buyWithSpools, chestRand, draw, openChest, pityLeft, pool, shelf, since, spools } from "../../web/js/game/chests.js";
import { COTTAGE_THINGS, EPIC, LEGENDARY, MYTHIC, RARE, RARITIES, itemTier, thingById } from "../../web/js/game/rarity.js";
import { TIERS } from "../../web/js/game/loot.js";

const game = () => normalize(newState(11));
const at = (iso) => new Date(iso);
const DAY = 86400000;
/** Stamp on `n` days in a row from `iso` (09:00 local each day). */
function days(g, iso, n, rand = () => 0.4) {
  const out = [];
  let d = at(iso);
  for (let i = 0; i < n; i++) { out.push(stamp(g, d, rand)); d = new Date(d.getTime() + DAY); }
  return out;
}
// (a seeded random number source, so the odds can be checked over many chests)
function seeded(seed = 1) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }

test("stamps: one a day; the week's loop climbs 1..7, day 7 is a chest, then round again", () => {
  const g = game();
  const r = days(g, "2026-12-01T09:00:00", 9);
  assert.deepEqual(r.map((x) => x.step), [1, 2, 3, 4, 5, 6, 7, 1, 2]);
  assert.deepEqual(r[6].chests.map((c) => c.name), [`w:${dayNumber(at("2026-12-07T09:00:00"))}`]);
  assert.equal(stamp(g, at("2026-12-09T20:00:00")), null, "a second stamp the same day");
  assert.equal(blocked(g, at("2026-12-09T21:00:00")), "done");
});

test("stamps: a missed day sends the loop back to 1, but never the month's total", () => {
  const g = game();
  days(g, "2026-12-01T09:00:00", 4);
  const r = stamp(g, at("2026-12-06T09:00:00"));
  assert.equal(r.step, 1);
  assert.equal(r.total, 5);
  assert.equal(stepOn(g, dayNumber(at("2026-12-04T09:00:00"))), 4, "days already stamped keep their step");
});

test("stamps: the month's milestones (7 glow, 14 a Rare-or-better chest, 21 food and a shield, 28 the month's piece and a chest)", () => {
  const g = game();
  const r = days(g, "2026-12-01T09:00:00", 28);
  assert.ok(r[6].grants.some((x) => x.kind === "glow" && x.n >= 150), "7 days: a pile of glow");
  assert.deepEqual(r[13].chests.filter((c) => c.why === "month").map((c) => [c.name, c.floor]), [["m:2026-12:14", RARE]]);
  assert.ok(r[13].chests.some((c) => c.why === "week"), "day 14 is also the loop's day 7");
  assert.ok(r[20].grants.some((x) => x.kind === "supply" && x.id === "shield"));
  assert.equal(r[20].grants.filter((x) => x.kind === "food").reduce((n, x) => n + x.n, 0), 3);
  assert.equal(r[27].piece, MONTH_PIECES[12]);
  assert.ok(g.owned.includes(MONTH_PIECES[12]));
  assert.ok(r[27].chests.some((c) => c.name === "m:2026-12:28"));
  // 4 loop chests and 2 monthly ones
  assert.equal(chestsWon(g).length, 6);
  assert.equal(waiting(g).length, 6);
});

test("stamps: the month's total starts again on the 1st; the loop carries on across it", () => {
  const g = game();
  days(g, "2026-11-28T09:00:00", 5);
  const c = card(g, at("2026-12-02T12:00:00"));
  assert.equal(c.month, "2026-12");
  assert.equal(c.total, 2);
  assert.equal(c.step, 5);
  assert.equal(monthOf(dayNumber(at("2026-12-31T23:00:00"))), "2026-12");
});

test("stamps: a month piece already owned gives spools instead, counted once", () => {
  const g = game();
  g.owned.push(MONTH_PIECES[12]);
  const r = days(g, "2026-12-01T09:00:00", 28)[27];
  assert.equal(r.pieceSpools, PIECE_SPOOLS);
  assert.equal(spools(g), PIECE_SPOOLS);
});

test("stamps: back after two weeks away brings a welcome-back chest, Rare or better", () => {
  const g = game();
  stamp(g, at("2026-12-01T09:00:00"));
  const soon = stamp(g, at(`2026-12-${String(1 + AWAY_DAYS).padStart(2, "0")}T09:00:00`));
  assert.ok(!soon.chests.some((c) => c.why === "back"), "13 days missed is not yet away");
  const back = stamp(g, at("2026-12-31T09:00:00"));
  assert.deepEqual(back.chests.filter((c) => c.why === "back").map((c) => c.floor), [RARE]);
});

test("stamps: the clock: set back, no stamp until real time passes the latest seen; 4 hours between stamps", () => {
  const g = game();
  stamp(g, at("2026-12-10T09:00:00"));
  const seen = noteTime(noteTime(0, at("2026-12-10T22:00:00")), at("2026-12-10T12:00:00")); // (the latest of the two)
  assert.equal(seen, at("2026-12-10T22:00:00").getTime());
  assert.equal(blocked(g, at("2026-12-09T10:00:00"), seen), "behind", "the clock set back a day");
  assert.equal(stamp(g, at("2026-12-09T10:00:00"), Math.random, seen), null);
  assert.equal(card(g, at("2026-12-09T10:00:00"), seen).why, "behind");
  assert.equal(blocked(g, at("2026-12-11T00:30:00"), seen), "", "just after midnight, 15 hours on: fine");
  const h = game();
  stamp(h, at("2026-12-10T23:00:00"));
  assert.equal(blocked(h, at("2026-12-11T01:00:00")), "soon", "two hours later across midnight");
  assert.equal(blocked(h, at("2026-12-11T03:30:00")), "");
});

test("rarity: six tiers with the answer rolls' names and colours; creatures and colourings have none", () => {
  assert.equal(RARITIES.length, 6);
  RARITIES.forEach((r, i) => { assert.equal(r.name, TIERS[i].name); assert.equal(r.colour, TIERS[i].colour); });
  // every thing to wear, decoration and cottage piece has a rarity under Mythic (Mythic waits for chest-only art)
  for (const it of [...ITEMS, ...DECOR, ...COTTAGE_THINGS]) assert.ok(itemTier(it) >= 0 && itemTier(it) < MYTHIC, it.id);
  // a colouring's prize: as rare as its colouring is hard to earn (a book's below a raid boss's)
  assert.equal(itemTier(ITEMS.find((it) => it.prize === "papercut")), RARE);
  assert.equal(itemTier(ITEMS.find((it) => it.prize === "glyph")), EPIC);
  assert.equal(itemTier(ITEMS.find((it) => it.prize === "molten")), LEGENDARY);
  for (const it of ITEMS.filter((x) => x.prize)) assert.ok(itemTier(it) >= RARE, it.id);
  assert.equal(itemTier("hat/cap"), itemTier(thingById("hat/cap")));
  assert.equal(itemTier("cottage/chandelier"), EPIC, "a glyph chapter's gift");
  assert.ok(itemTier(ITEMS.find((it) => it.requires)) >= RARE, "a thing that needs a badge");
  assert.ok(itemTier(ITEMS.find((it) => it.price >= 70)) >= LEGENDARY);
});

test("chests: the odds add up and hold over many chests; pity is published and works", () => {
  assert.ok(Math.abs(ODDS.reduce((a, b) => a + b, 0) - 1) < 1e-9);
  const rand = seeded(7);
  const n = 200000;
  const seen = ODDS.map(() => 0);
  for (let i = 0; i < n; i++) seen[draw(rand())]++;
  ODDS.forEach((p, i) => assert.ok(Math.abs(seen[i] / n - p) < Math.max(0.004, p * 0.25), `${RARITIES[i].name}: ${seen[i] / n} vs ${p}`));
  assert.equal(draw(0.999999, RARE) >= RARE, true);
  // pity: never 10 chests in a row without an Epic or better
  const g = game();
  const r2 = seeded(3);
  let run = 0, worst = 0;
  for (let i = 0; i < 400; i++) {
    const c = openChest(g, `w:${1000 + i}`, { rand: r2, now: i + 1 });
    run = c.rolled >= EPIC ? 0 : run + 1;
    worst = Math.max(worst, run);
  }
  assert.ok(worst < PITY[2].every, `longest run without an Epic: ${worst}`);
  assert.ok(pityLeft(g).epic >= 1 && pityLeft(g).epic <= PITY[2].every);
  assert.equal(since(g, MYTHIC) < PITY[0].every, true);
});

test("chests: no repeats until a rarity is complete, then spools; each chest opens once", () => {
  const g = game();
  const commons = pool().filter((it) => itemTier(it) === 0);
  // own every Common but one: a Common roll must give that one
  const last = commons[commons.length - 1];
  for (const it of commons) if (it !== last) g.owned.push(it.id);
  const r = openChest(g, "w:5000", { rand: () => 0.9999, now: 1 });
  assert.equal(r.tier, 0);
  assert.equal(r.id, last.id);
  assert.equal(r.spools, RIBBON);
  assert.equal(openChest(g, "w:5000", { rand: () => 0.9999 }), null, "opened already");
  const dup = openChest(g, "w:5001", { rand: () => 0.9999, now: 2 });
  assert.equal(dup.dup, true);
  assert.equal(dup.spools, RIBBON + DUP[0]);
  assert.equal(spools(g), RIBBON * 2 + DUP[0]);
});

test("chests: what a chest may give, and never a colouring's prize, a badge's thing, a keepsake or a month piece", () => {
  const months = new Set(Object.values(MONTH_PIECES));
  for (const it of pool({ cottage: true })) {
    assert.ok(!it.prize && !it.requires && !it.chapter && !months.has(it.id), it.id);
  }
  assert.ok(pool({ cottage: true }).some((it) => it.slot === "cottage"));
  assert.ok(!pool().some((it) => it.slot === "cottage"), "cottage pieces only with the decorating prototype");
});

test("chests: a Mythic roll with no Mythic pieces yet gives the best rarity that has some", () => {
  const g = game();
  const r = openChest(g, "w:6000", { rand: () => 0.001, now: 1 }); // (the draw counts from the rarest down)
  assert.equal(r.rolled, MYTHIC);
  assert.equal(r.tier, LEGENDARY);
  assert.equal(since(g, MYTHIC), 0, "it still counts as a Mythic for the pity");
});

test("chests: the spool shelf sells what is missing, rarest first, and spools are spent per device", () => {
  const g = game();
  g.chests = { opened: { "w:1": { t: 1, r: 0, i: "", s: 120 } } };
  const list = shelf(g);
  assert.ok(list.length > 50);
  assert.ok(list[0].tier >= list[list.length - 1].tier);
  const rare = list.find((x) => x.tier === RARE);
  assert.equal(buyWithSpools(g, rare.id), "");
  assert.ok(g.owned.includes(rare.id));
  assert.equal(spools(g), 120 - PRICE[RARE]);
  assert.equal(g.spoolsSpent, PRICE[RARE]);
  assert.match(buyWithSpools(g, rare.id), /already/);
  const dear = list.find((x) => x.price > spools(g));
  assert.match(buyWithSpools(g, dear.id), /more spools/);
});

test("stamps: the latest time seen is each device's own: a device with its clock days ahead holds back no other", () => {
  const a = game();
  stamp(a, at("2026-12-10T09:00:00"));
  const b = JSON.parse(JSON.stringify(a));
  a.clock = { pc: 3 };
  b.clock = { phone: 3 };
  stamp(b, at("2027-03-01T09:00:00")); // (the phone's clock is three months ahead)
  const m = combine(a, b);
  assert.equal(m.stamps.seen, undefined, "never joined");
  assert.equal(blocked(m, at("2026-12-11T09:00:00"), noteTime(0, at("2026-12-11T08:00:00"))), "", "the computer stamps the next day");
});

test("stamps: an egg nobody has played doesn't count yet (sync would throw its stamp away)", () => {
  const g = game();
  assert.equal(ready(g), false);
  g.xp = 3;
  assert.equal(ready(g), true);
});

test("chests: a chest's roll is fixed by its name and the player: two devices opening it apart get the same thing", () => {
  const a = game();
  days(a, "2026-12-01T09:00:00", 7);
  const b = JSON.parse(JSON.stringify(a));
  const name = waiting(a)[0].name;
  const ra = openChest(a, name, { now: 10 });
  const rb = openChest(b, name, { now: 20 });
  assert.equal(ra.id, rb.id);
  assert.equal(ra.tier, rb.tier);
  assert.equal(ra.spools, rb.spools);
  const x = chestRand(a, "w:1"), y = chestRand(b, "w:1"), z = chestRand(a, "w:2");
  const u = [x(), x()];
  assert.deepEqual([y(), y()], u, "the same numbers on both");
  assert.notDeepEqual([z(), z()], u, "another chest, other numbers");
  assert.notDeepEqual((() => { const o = chestRand(normalize(newState(12)), "w:1"); return [o(), o()]; })(), u, "another player, other numbers");
  // and over many chests the fixed rolls still keep to the odds
  const tiers = ODDS.map(() => 0);
  for (let i = 0; i < 20000; i++) tiers[draw(chestRand(a, `w:${i}`)())]++;
  ODDS.forEach((p, i) => assert.ok(Math.abs(tiers[i] / 20000 - p) < Math.max(0.006, p * 0.35), `${RARITIES[i].name}: ${tiers[i] / 20000} vs ${p}`));
});

test("chests: a month piece already owned (its spools kept as \"p:<month>\") is no chest for the pity", () => {
  const g = game();
  openChest(g, "w:1", { rand: () => 0.9999, now: 1 });
  const before = since(g, EPIC);
  g.chests.opened["p:2026-12"] = { t: 2, r: 0, i: "", s: PIECE_SPOOLS };
  assert.equal(since(g, EPIC), before);
});

test("stamps and chests: two devices stamping and opening apart, then meeting, count each day and chest once", () => {
  const a = game();
  days(a, "2026-12-01T09:00:00", 7);
  const b = JSON.parse(JSON.stringify(a));
  b.clock = { phone: 9 };
  a.clock = { pc: 9 };
  // both open the day-7 chest offline
  openChest(a, waiting(a)[0].name, { rand: () => 0.2, now: 10 });
  openChest(b, waiting(b)[0].name, { rand: () => 0.2, now: 20 });
  stamp(b, at("2026-12-08T09:00:00"));
  const m = combine(a, b);
  assert.equal(m.stamps.days.length, 8);
  assert.equal(Object.keys(m.chests.opened).length, 1);
  assert.equal(m.owned.length, a.owned.length, "one piece, not two");
  assert.equal(m.chests.opened[`w:${dayNumber(at("2026-12-07T09:00:00"))}`].t, 10, "the earlier opening");
  assert.equal(waiting(m).length, 0);
});

test("stamps: the week's gifts never pay coins (cards pay glow, battles pay coins) and nothing adds strength", () => {
  const g = game();
  const coins = g.coins;
  days(g, "2026-12-01T09:00:00", 28);
  assert.equal(g.coins, coins);
  assert.equal(WEEK.length, 7);
});
