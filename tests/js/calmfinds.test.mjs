// Run with: node --test tests/js/calmfinds.test.mjs
// Finds said quietly and listed at the end (prototype calm_finds: game/calmfinds.js, haul.js, foundlist.js, findpics.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { GOLD_MS, PLATE_MS, SMALL_MS, WAITING, clear, findsIn, keep, kept, lined, showFor, sorted } from "../../web/js/game/haul.js";
import { findArt, findPic, plateOf } from "../../web/js/game/findpics.js";
import { TIERS } from "../../web/js/game/loot.js";
const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("how long a find shows: short, and never much longer for a big one", () => {
  assert.deepEqual([0, 1, 2, 3, 4, 9].map(showFor), [SMALL_MS, SMALL_MS, PLATE_MS, PLATE_MS, GOLD_MS, GOLD_MS]);
  assert.ok(GOLD_MS <= 3000);
});

test("a small one gives way to the next answer's; what belongs to one answer stays together; plates never pile up", () => {
  const s = (after) => ({ after }), p = (after) => ({ after, plate: true });
  assert.deepEqual(lined([s(1)], s(2)), [s(2)]);
  assert.deepEqual(lined([s(2)], s(2)), [s(2), s(2)]);
  assert.deepEqual(lined([p(1), s(1)], s(2)), [p(1), s(2)]);
  let q = [];
  for (let i = 1; i <= 9; i++) q = lined(q, p(i));
  assert.deepEqual(q.map((x) => x.after), [7, 8, 9]);
  assert.equal(q.length, WAITING);
});

test("the list: Legendary first, Rare and Epic in rows, the small ones added up; nothing lost", () => {
  const glow = (n) => ({ tier: 0, grants: [{ kind: "glow", n }] });
  const list = [glow(3), { tier: 4, grants: [{ kind: "food", id: "food_cake", n: 3 }] }, glow(40), { tier: 1, grants: [{ kind: "supply", id: "shield", n: 1 }] },
    { tier: 2, grants: [{ kind: "food", id: "food_berry", n: 1 }] }, { tier: 3, grants: [{ kind: "supply", id: "xp_boost", n: 1 }, { kind: "gems", n: 1 }] },
    { tier: 2, grants: [{ kind: "food", id: "food_berry", n: 1 }] }, { note: true, art: "icon/glow", text: "Today's cards cleared!" }];
  const out = sorted(list);
  assert.deepEqual(out.best.map((x) => [x.tier, x.n]), [[4, "+3"]]);
  assert.deepEqual(out.rows.map((x) => [x.tier, x.n]), [[3, "+1"], [2, "+2"]], "best first, the same thing once");
  assert.match(out.rows[0].sub, /1/, "a second thing in one find is named too");
  assert.deepEqual(out.small.map((x) => x.n), ["+43", "+1"]);
  assert.equal(out.notes.length, 1);
  assert.equal(findsIn(list), 7);
  assert.deepEqual(list[0], glow(3), "the finds themselves are not changed");
});

test("catches: the same small fish once with its count, a big one with its line", () => {
  const f = (name, tier, sub = "") => ({ tier, name, sub, make: () => null });
  const out = sorted([f("Carp", 0, "20 cm"), f("Carp", 1, "25 cm"), f("Koi", 2, "61 cm · New fish!")]);
  assert.deepEqual(out.small.map((x) => [x.text, x.n]), [["Carp ×2", "×2"]]);
  assert.deepEqual(out.rows.map((x) => [x.text, x.sub]), [["Koi", "61 cm · New fish!"]]);
});

test("finds wait for the next list of their place; a list takes only what it showed", () => {
  keep("vocab", { tier: 0, grants: [] });
  const shown = kept("vocab");
  keep("vocab", { tier: 2, grants: [] });
  keep("battle", { tier: 1, grants: [] });
  clear("vocab", shown);
  assert.deepEqual(kept("vocab").map((e) => e.tier), [2]);
  clear("vocab");
  assert.equal(kept("vocab").length, 0);
  assert.equal(kept("battle").length, 1);
  clear("battle");
});

test("every picture that can be asked for is there", () => {
  const there = (url) => assert.ok(existsSync(fileURLToPath(url)), url);
  for (const a of ["glow", "gem", "coin", "xp", "egg_mystery", "gift", "food_berry", "food_fish", "food_leaf", "food_spark", "food_crystal", "food_cake", "streak_shield", "xp_boost", "luck", "clock", "combo"])
    for (const size of [16, 32]) there(findPic(`icon/${a}`, size));
  assert.equal(findPic("item/hat_anything", 16), findPic("icon/gift", 16));
  for (let i = 0; i < TIERS.length; i++) { there(plateOf(i)); there(plateOf(i, false)); }
  for (const n of ["pouch_small", "sparkle_legendary", "card_mark", "card_mark_used", "too_far"]) there(findArt(n));
});

test("off, the reviewer, the pond, the farm and the battle say it as before", () => {
  const src = read("web/js/pages/review.js");
  assert.match(src, /const CALM = feature\("calm_finds"\);/);
  assert.match(src, /if \(!CALM\) burst\(x, y, 14/);
  assert.match(src, /told\.big && !closed/);
  for (const [f, re] of [["fishing-ui", /if \(feature\("calm_finds"\)\) \{/], ["farmpage", /if \(feature\("calm_finds"\) && wrap\.querySelector\("\.rv-docked"\)\) \{ calmFinds\(\$\("\.farmp-field"\)\)/], ["livebattle-ui", /if \(feature\("calm_finds"\)\) foundList\("battle"/], ["adventure-ui", /const RAIL = feature\("calm_finds"\)/]]) assert.match(read(`web/js/game/${f}.js`), re, f);
  assert.match(read("web/js/game/calmfinds.js"), /\.cf \{[^}]*pointer-events: none/, "it takes no tap");
});
