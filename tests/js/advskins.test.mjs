// The Word Collector's skins (prototype adv_collector_skins; game/ADVENTURE-COLLECTOR-LOOK.md part 2): won by beating
// him in Adventure, held as tags like Nocturne's and Champion's so any creature may wear one (the owner, 2026-12-13,
// S1 A). As many may be held as the Item book counts wins, up to all five; the first is chosen in the colourings list,
// each later win gives one not yet held. A skin is listed, chosen and given only once it is drawn (VARIANTS `drawn`;
// the owner saw five plain creatures in the list, 2026-12-18); until then wins and skins held wait.
import { test } from "node:test";
import assert from "node:assert/strict";
import { VARIANTS } from "../../web/js/game/data.js";
import { describe, newGenome } from "../../web/js/game/genome.js";
import { COLLECTOR_SKINS, giveSkins, newState, reshape, skinsHeld, skinsOwed, takeSkin, variantOptions } from "../../web/js/game/rules.js";
import { combine } from "../../web/js/game/merge.js";
import { recordRun } from "../../web/js/game/advbook.js";

const proto = (on) => { globalThis.localStorage = { getItem: (k) => (on && k === "tamkeenPrototype" ? "1" : null) }; };
/** A state with two juvenile creatures and `wins` wins over the Collector in its Item book. */
function game(wins = 0) {
  const s = newState(7);
  s.roster.push(newGenome(99, "tide"));
  for (const g of s.roster) g.growth = 0.35;
  for (let i = 0; i < wins; i++) recordRun(s, { won: true, final: true, areas: 9 });
  return s;
}
/** Run `fn` as if exactly the skins `ids` had their art. */
function drawn(ids, fn) {
  const was = COLLECTOR_SKINS.map((id) => [id, VARIANTS[id].drawn]);
  for (const id of COLLECTOR_SKINS) VARIANTS[id].drawn = ids.includes(id);
  try { fn(); } finally { for (const [id, v] of was) { if (v === undefined) delete VARIANTS[id].drawn; else VARIANTS[id].drawn = v; } }
}
const skinsListed = (s, i = 0) => variantOptions(s, s.roster[i]).filter((o) => COLLECTOR_SKINS.includes(o.id));
const seq = (...xs) => { let i = 0; return () => xs[i++ % xs.length]; };

test("five skins, each a colouring with its tag", () => {
  assert.deepEqual(COLLECTOR_SKINS, ["inkbound", "jarlight", "unwritten", "fogwalker", "sealed"]);
  for (const id of COLLECTOR_SKINS) {
    assert.equal(VARIANTS[id].needs, `skin_${id}`);
    assert.ok(VARIANTS[id].name && VARIANTS[id].how && VARIANTS[id].blurb, id);
    assert.ok(!VARIANTS[id].feat, `${id} is not a feat colouring`);
  }
});

test("flag on, no win: listed, locked, not choosable", () => drawn(COLLECTOR_SKINS, () => {
  proto(true);
  const s = game(0);
  const opts = variantOptions(s, s.roster[0]).filter((o) => COLLECTOR_SKINS.includes(o.id));
  assert.equal(opts.length, 5);
  assert.ok(opts.every((o) => !o.open && !o.choose && o.why === "Beat the Word Collector in Adventure"));
  reshape(s, 0, { variant: "jarlight" });
  assert.equal(s.roster[0].variant || null, null);
  assert.deepEqual(skinsHeld(s), []);
}));

test("the first win: nothing given, all five choosable; picking one takes it and puts it on", () => drawn(COLLECTOR_SKINS, () => {
  proto(true);
  const s = game(1);
  assert.deepEqual(giveSkins(s, () => 0), [], "the first is chosen, not given");
  assert.equal(skinsOwed(s), 1);
  assert.ok(variantOptions(s, s.roster[0]).filter((o) => COLLECTOR_SKINS.includes(o.id)).every((o) => o.choose));
  reshape(s, 0, { variant: "fogwalker" });
  assert.equal(s.roster[0].variant, "fogwalker");
  assert.deepEqual(skinsHeld(s), ["fogwalker"]);
  assert.equal(skinsOwed(s), 0);
  assert.ok(variantOptions(s, s.roster[0]).filter((o) => o.id !== "fogwalker" && COLLECTOR_SKINS.includes(o.id)).every((o) => !o.open && !o.choose));
}));

test("any creature may wear a skin won (like Nocturne)", () => drawn(COLLECTOR_SKINS, () => {
  proto(true);
  const s = game(1);
  reshape(s, 0, { variant: "sealed" });
  reshape(s, 1, { variant: "sealed" });
  assert.equal(s.roster[1].variant, "sealed");
  assert.equal(variantOptions(s, s.roster[1]).find((o) => o.id === "sealed").open, true);
}));

test("later wins give one not yet held, at random, never more than the wins, at most five", () => drawn(COLLECTOR_SKINS, () => {
  proto(true);
  const s = game(1);
  assert.equal(takeSkin(s, "inkbound"), true);
  assert.equal(takeSkin(s, "jarlight"), false, "one win, one skin");
  recordRun(s, { won: true, final: true, areas: 9 });
  assert.deepEqual(giveSkins(s, () => 0), ["jarlight"], "the first of those not held, for a draw of 0");
  recordRun(s, { won: true, final: true, areas: 9 });
  recordRun(s, { won: true, final: true, areas: 9 });
  assert.deepEqual(giveSkins(s, seq(0.99, 0.99)), ["sealed", "fogwalker"]);
  for (let i = 0; i < 4; i++) recordRun(s, { won: true, final: true, areas: 9 });
  assert.deepEqual(giveSkins(s, () => 0.5), ["unwritten"]);
  assert.deepEqual(skinsHeld(s).sort(), [...COLLECTOR_SKINS].sort());
  assert.equal(skinsOwed(s), 0);
  assert.deepEqual(giveSkins(s, () => 0.5), []);
}));

test("a run that is not a win over the Collector owes nothing", () => {
  proto(true);
  const s = game(0);
  recordRun(s, { won: true, final: false, areas: 3 });
  recordRun(s, { won: false, final: false, areas: 1 });
  assert.equal(skinsOwed(s), 0);
});

test("skins held on two devices are joined, and the wins counted are the most of either", () => drawn(COLLECTOR_SKINS, () => {
  proto(true);
  const a = game(1), b = game(2);
  takeSkin(a, "inkbound");
  takeSkin(b, "jarlight"); giveSkins(b, () => 0.5); // (of inkbound, unwritten, fogwalker, sealed: fogwalker)
  const both = combine(a, b);
  assert.deepEqual(skinsHeld(both).sort(), ["inkbound", "jarlight", "fogwalker"].sort());
  assert.equal(skinsOwed(both), 0, "more held than wins: none owed, none taken away");
}));

test("not drawn: not listed, not chosen, not given, and the run's end says nothing; the win waits for the art", () => {
  proto(true);
  const s = game(1);
  drawn([], () => {
    assert.deepEqual(skinsListed(s), []);
    assert.equal(skinsOwed(s), 0);
    assert.deepEqual(giveSkins(s, () => 0), []);
    assert.equal(takeSkin(s, "inkbound"), false);
    reshape(s, 0, { variant: "inkbound" });
    assert.equal(s.roster[0].variant || null, null);
    assert.deepEqual(skinsHeld(s), []);
  });
  drawn(["jarlight"], () => { // the first one drawn appears by itself, and the win made before it counts
    assert.deepEqual(skinsListed(s).map((o) => [o.id, o.choose]), [["jarlight", true]]);
    assert.equal(skinsOwed(s), 1);
    assert.equal(takeSkin(s, "inkbound"), false, "still not drawn");
    reshape(s, 0, { variant: "jarlight" });
    assert.equal(s.roster[0].variant, "jarlight");
    assert.deepEqual(skinsHeld(s), ["jarlight"]);
  });
});

test("more wins than skins drawn: the drawn ones are given, the rest wait for theirs", () => {
  proto(true);
  const s = game(4);
  drawn(["inkbound", "sealed"], () => {
    assert.equal(skinsOwed(s), 2);
    assert.equal(takeSkin(s, "sealed"), true);
    assert.deepEqual(giveSkins(s, () => 0.99), ["inkbound"]);
    assert.equal(skinsOwed(s), 0);
    assert.deepEqual(giveSkins(s, () => 0), []);
  });
  drawn(COLLECTOR_SKINS, () => assert.equal(skinsOwed(s), 2, "two of the four wins still to come"));
});

test("a skin held or worn before its art stays: not listed, kept, still worn, can be taken off, back when drawn", () => {
  proto(true);
  const s = game(1);
  s.tags.push("skin_fogwalker");
  for (const g of s.roster) g.variant = "fogwalker";
  drawn([], () => {
    assert.deepEqual(skinsListed(s), []);
    assert.deepEqual(giveSkins(s, () => 0), []);
    assert.equal(s.roster[1].variant, "fogwalker");
    assert.equal(describe(s.roster[1]).tint, null, "its usual colours");
    reshape(s, 1, { show: "hatchling" });
    reshape(s, 1, { show: null });
    assert.equal(s.roster[1].variant, "fogwalker", "another change of look leaves it on");
    reshape(s, 0, { variant: null });
    assert.equal(s.roster[0].variant, null);
    assert.deepEqual(skinsHeld(s), ["fogwalker"]);
  });
  drawn(["fogwalker"], () => {
    assert.deepEqual(skinsListed(s).map((o) => [o.id, o.open]), [["fogwalker", true]]);
    reshape(s, 0, { variant: "fogwalker" });
    assert.equal(s.roster[0].variant, "fogwalker");
  });
});

test("a skin not drawn yet keeps the creature's usual colours (no tint)", () => {
  const g = newGenome(5, "ember");
  g.growth = 0.35;
  g.variant = "inkbound";
  assert.equal(describe(g).tint, null);
  g.variant = "holo";
  assert.deepEqual(describe(g).tint, { kind: "holo" });
});

test.after(() => { delete globalThis.localStorage; });
