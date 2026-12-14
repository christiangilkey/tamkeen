// The chests beside the satchel (advchests.js; ADVENTURE-PLAN 6.4): prices, odds, the vault's tier rule, the Muffle
// cart's one of three, and the cloaked chest staying hidden until found, in the real engine (advbattle.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import * as CH from "../../web/js/game/advchests.js";
import * as A from "../../web/js/game/adventure.js";
import * as AB from "../../web/js/game/advbattle.js";
import * as IT from "../../web/js/game/advitems.js";
import * as AR from "../../web/js/game/advareas.js";
import * as LBX from "../../web/js/game/livebattle.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { HIT_UP } from "../../web/js/game/crowdbattle.js";

const askX = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const areaX = (area, seed) => AB.newArea({ area, team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask: askX, rand: rng(seed + 1), seed, auto: true });
const meX = (a) => LBX.current(a.inst, "me");
const standAt = (a, p) => { const m = meX(a); m.x = p.x; m.y = p.y; a.foes.forEach((f) => { f.leave = true; }); AB.step(a, 0.02); };
/** Every new chest in every area (their chances set to 1 for the test). */
function allChests(fn) {
  const was = { ...CH.CHEST_CHANCE };
  for (const k of Object.keys(CH.CHEST_CHANCE)) CH.CHEST_CHANCE[k] = 1;
  try { return fn(); } finally { Object.assign(CH.CHEST_CHANCE, was); }
}
/** Open the chest the creature stands at: its real cards answered right, a few seconds apart. */
function answerAll(a, thing) {
  const ev = [];
  const ok = AB.openSeal(a, thing);
  if (!ok.ok) return { ok, ev };
  let ms = 1e6;
  for (let i = 0; i < 40 && a.seal; i++) {
    ms += 7000;
    ev.push(...AB.sealAnswer(a, { redo: false, correct: true }, ms));
    if (a.seal && a.seal.got >= a.seal.need) break;
  }
  AB.closeSeal(a);
  return { ok, ev };
}

test("prices: letters × fog^1.25; 10 real cards a chest, 15 a vault (the owner, 2026-12-13); a chest a secret hid costs 1 card and no letters", () => {
  const p = (t, fog = 1, mult = 1) => CH.priceOf(t, fog, mult);
  const S = A.SATCHEL_LETTERS; // (a satchel's price: the owner sets it, decision 14)
  assert.deepEqual(p({ kind: "satchel" }), { letters: S, cards: 10 });
  assert.deepEqual(p({ kind: "cloaked" }), { letters: S, cards: 10 });
  assert.deepEqual(p({ kind: "big" }), { letters: 2 * S, cards: 10 });
  assert.deepEqual(p({ kind: "vault" }), { letters: 0, cards: 15 });
  assert.deepEqual(p({ kind: "cart", cart: "small" }), { letters: S, cards: 10 });
  assert.deepEqual(p({ kind: "cart", cart: "big" }), { letters: 2 * S, cards: 10 });
  assert.equal(p({ kind: "big" }, 2).letters, Math.round(2 * S * 2 ** 1.25));
  assert.equal(p({ kind: "vault" }, 3).letters, 0, "a vault never takes letters");
  assert.equal(p({ kind: "big" }, 1, 0.5).letters, S, "the Bargain ribbon's price cut counts");
  assert.deepEqual(p({ kind: "big", free: true }, 3), { letters: 0, cards: 1 });
});

test("odds: a big chest 80% Uncommon, 20% Legendary; a vault always a Legendary; every chest always gives something", () => {
  const r = rng(7), tiers = { uncommon: 0, legendary: 0 };
  for (let i = 0; i < 4000; i++) for (const id of CH.roll({ kind: "big" }, r)) tiers[IT.itemById(id).tier]++;
  assert.ok(Math.abs(tiers.uncommon / 4000 - 0.8) < 0.03 && Math.abs(tiers.legendary / 4000 - 0.2) < 0.03, JSON.stringify(tiers));
  for (let i = 0; i < 200; i++) {
    const v = CH.roll({ kind: "vault" }, r);
    assert.equal(v.length, 1); assert.equal(IT.itemById(v[0]).tier, "legendary");
    for (const kind of ["satchel", "cloaked", "big"]) assert.ok(CH.roll({ kind }, r).length >= 1, `${kind} gives something`);
  }
});

test("a Muffle cart shows three different items of one tier: a small cart a satchel's odds, a big one a big chest's", () => {
  const r = rng(9), tiers = { small: {}, big: {} };
  for (let i = 0; i < 2000; i++) for (const cart of ["small", "big"]) {
    const ids = CH.roll({ kind: "cart", cart }, r);
    assert.equal(ids.length, 3); assert.equal(new Set(ids).size, 3, "three different");
    const tier = IT.itemById(ids[0]).tier;
    for (const id of ids) assert.equal(IT.itemById(id).tier, tier, "the pick is between equals");
    tiers[cart][tier] = (tiers[cart][tier] || 0) + 1;
  }
  assert.ok(!tiers.big.common, "a big cart never shows Commons");
  assert.ok(Math.abs((tiers.big.uncommon || 0) / 2000 - 0.8) < 0.04, JSON.stringify(tiers.big));
  assert.ok((tiers.small.common || 0) / 2000 > 0.7, JSON.stringify(tiers.small));
});

test("the word-sealed vault stands only in areas of tier 2 and later; none of the new chests in a hidden place", () => {
  allChests(() => {
    const kinds = (area, calm = false) => CH.chestsFor({ area, calm, rand: rng(3) }).map((c) => c.kind);
    for (const area of ["shore", "willow"]) assert.ok(!kinds(area).includes("vault"), `${area} (tier 1): no vault`);
    for (const area of ["ember", "storm", "grotto", "dungeon"]) assert.ok(kinds(area).includes("vault"), `${area}: a vault`);
    assert.deepEqual(kinds("ember", true), [], "a hidden place: none");
  });
  // and by chance: over many areas of tier 2, about the plan's share
  let n = 0;
  for (let s = 0; s < 400; s++) if (CH.chestsFor({ area: "ember", rand: rng(s) }).some((c) => c.kind === "vault")) n++;
  assert.ok(Math.abs(n / 400 - CH.CHEST_CHANCE.vault) < 0.08, `vaults ${n}/400`);
});

test("in the real engine: a big chest takes its letters and 10 cards and gives an item; a vault 15 cards and a Legendary", () => {
  allChests(() => {
    const a = areaX("ember", 21);
    a.run.letters = 5000;
    for (const kind of ["big", "vault"]) {
      const t = a.things.find((x) => x.kind === kind);
      assert.ok(t, `${kind} placed`);
      standAt(a, t);
      const near = AB.nearThing(a);
      assert.equal(near.kind, kind);
      const price = CH.priceOf(t, near.letters ? near.letters / (2 * A.SATCHEL_LETTERS) : 1);
      assert.equal(near.cards, kind === "big" ? 10 : 15);
      if (kind === "vault") assert.equal(near.letters, 0);
      const before = a.run.letters, items = Object.values(a.run.items).reduce((s, n) => s + n, 0);
      const { ok, ev } = answerAll(a, t.id);
      assert.ok(ok.ok, `${kind} opens`);
      assert.ok(t.open, `${kind} is open`);
      assert.equal(before - a.run.letters, near.letters, `${kind}: its letters taken`);
      const got = ev.find((e) => e.kind === "satchel" && e.chest === kind);
      assert.ok(got, `${kind}: an item`);
      if (kind === "vault") assert.equal(IT.itemById(got.item).tier, "legendary");
      assert.ok(Object.values(a.run.items).reduce((s, n) => s + n, 0) > items, "the item is the run's");
      void price;
    }
  });
});

test("in the real engine: a Muffle cart opens on three and gives exactly the one taken, once", () => {
  allChests(() => {
    const a = areaX("shore", 31);
    a.run.letters = 5000;
    const t = a.things.find((x) => x.kind === "cart");
    assert.ok(t, "a cart placed");
    standAt(a, t);
    const items0 = { ...a.run.items };
    const { ev } = answerAll(a, t.id);
    const shown = ev.find((e) => e.kind === "offer" && e.chest === "cart");
    assert.ok(shown && shown.choices.length === 3, "three shown");
    assert.deepEqual(a.run.items, items0, "nothing given before a pick");
    // the shield stays up from the cards closing until the sheet goes (taken, or closed to choose later)
    assert.ok(CH.choosing(t) && a.picking === t.id && AB.view(a).adv.shield, "shield up while choosing, after the cards");
    assert.ok(!ev.some((e) => e.kind === "shield-pop"), "no pop as the cards close");
    assert.deepEqual(AB.closeOffer(a).map((e) => e.kind), ["shield-pop"], "sheet closed: the shield pops");
    assert.ok(!a.picking && !AB.view(a).adv.shield);
    standAt(a, t);
    assert.ok(AB.holdOffer(a, t.id), "back at the cart, the sheet open again");
    assert.ok(AB.view(a).adv.shield, "shield up again while its sheet is open");
    assert.equal(AB.nearThing(a).kind, "pick", "walking back to it: still to choose");
    assert.equal(AB.openSeal(a, t.id).ok, false, "no cards to answer for the pick");
    assert.deepEqual(AB.pickOffer(a, t.id, "not_an_item"), [], "only one of its three");
    const pick = shown.choices[1];
    const got = AB.pickOffer(a, t.id, pick);
    assert.ok(got.some((e) => e.kind === "satchel" && e.item === pick));
    assert.ok(got.some((e) => e.kind === "shield-pop") && !a.picking, "taking one brings the shield down");
    const gained = Object.keys(a.run.items).filter((k) => (a.run.items[k] || 0) > (items0[k] || 0));
    assert.equal(gained.length, 1, "exactly one item");
    assert.deepEqual(AB.pickOffer(a, t.id, shown.choices[0]), [], "and only once");
    assert.equal(AB.nearThing(a), null, "the cart is done");
  });
});

test("in the real engine: a cloaked chest stays hidden until the creature comes close, then opens like a satchel", () => {
  allChests(() => {
    const a = areaX("shore", 41);
    a.run.letters = 5000;
    const t = a.things.find((x) => x.kind === "cloaked");
    assert.ok(t, "placed");
    assert.equal(t.found, false);
    assert.equal(CH.seen(t), false);
    // right next to it but not yet found by a step: no button
    const m = meX(a); m.x = t.x; m.y = t.y;
    assert.equal(AB.nearThing(a), null, "unseen: nothing to open");
    standAt(a, { x: t.x + CH.FIND_R + 30, y: t.y });
    assert.equal(t.found, false, "still hidden from further off");
    standAt(a, t);
    assert.equal(t.found, true, "found up close");
    const near = AB.nearThing(a);
    assert.equal(near.kind, "cloaked");
    assert.deepEqual({ letters: near.letters, cards: near.cards }, CH.priceOf({ kind: "satchel" }, near.letters / A.SATCHEL_LETTERS || 1));
    const { ev } = answerAll(a, t.id);
    assert.ok(ev.some((e) => e.kind === "satchel" && e.chest === "cloaked"));
  });
  void HIT_UP;
});

test("a word shrine: 3 real cards and no letters, three different Uncommons, one taken with the shield up while choosing", () => {
  assert.deepEqual(CH.priceOf({ kind: "shrine" }, 3), { letters: 0, cards: 3 });
  const r = rng(12);
  for (let i = 0; i < 200; i++) {
    const ids = CH.roll({ kind: "shrine" }, r);
    assert.equal(new Set(ids).size, 3);
    for (const id of ids) assert.equal(IT.itemById(id).tier, "uncommon");
  }
  allChests(() => {
    const a = areaX("ember", 51);
    a.run.letters = 0; // (a shrine takes no letters)
    const t = a.things.find((x) => x.kind === "shrine");
    assert.ok(t, "placed");
    standAt(a, t);
    const near = AB.nearThing(a);
    assert.equal(near.kind, "shrine"); assert.equal(near.cards, 3); assert.equal(near.letters, 0); assert.ok(near.can);
    const { ev } = answerAll(a, t.id);
    const shown = ev.find((e) => e.kind === "offer" && e.chest === "shrine");
    assert.ok(shown && shown.choices.length === 3);
    assert.ok(AB.view(a).adv.shield, "shield up while choosing");
    const got = AB.pickOffer(a, t.id, shown.choices[2]);
    assert.ok(got.some((e) => e.kind === "satchel" && e.chest === "shrine" && e.item === shown.choices[2]));
    assert.ok(!AB.view(a).adv.shield || a.inst.time < a.popUntil, "the shield comes down (popping)");
    assert.equal(AB.nearThing(a), null, "used");
  });
});

test("the brazier and the Fog altar stand in their areas but do nothing until the engine builds their effects", () => {
  allChests(() => {
    const a = areaX("grotto", 61);
    for (const kind of ["brazier", "fog_altar"]) {
      const t = a.things.find((x) => x.kind === kind);
      assert.ok(t, `${kind} placed in a tier 3 area`);
      standAt(a, t);
      assert.equal(AB.nearThing(a), null, `${kind}: no button yet`);
      assert.deepEqual(AB.usePlace(a, t.id), [], `${kind}: use does nothing yet`);
    }
    const low = CH.chestsFor({ area: "storm", rand: rng(5) }).map((c) => c.kind);
    assert.ok(low.includes("brazier") && !low.includes("fog_altar"), "the altar from tier 3 only");
    // once the engine marks one ready, nearThing offers it and usePlace calls its use()
    const was = CH.PLACES.brazier.ready, use = CH.PLACES.brazier.use;
    try {
      CH.PLACES.brazier.ready = true; CH.PLACES.brazier.use = (aa, t) => { t.used = true; return [{ kind: "lit" }]; };
      const t = a.things.find((x) => x.kind === "brazier");
      standAt(a, t);
      assert.equal(AB.nearThing(a).kind, "use");
      assert.deepEqual(AB.usePlace(a, t.id), [{ kind: "lit" }]);
      assert.equal(AB.nearThing(a), null, "used once");
    } finally { CH.PLACES.brazier.ready = was; CH.PLACES.brazier.use = use; }
  });
});

test("about 3 extra chests an area besides the satchels (the owner's decision 10 C, 2026-12-13: 1.5 times as often)", () => {
  const areas = Object.keys(AR.AREAS).filter((k) => AR.AREAS[k].tier >= 1 && AR.AREAS[k].tier <= 3);
  let n = 0, extra = 0;
  for (const area of areas) for (let seed = 1; seed <= 6; seed++) {
    n++;
    extra += areaX(area, seed).things.filter((t) => CH.isChest(t) && !CH.lights(t) && t.kind !== "satchel").length;
  }
  const mean = extra / n;
  assert.ok(mean > 2.7 && mean < 3.7, `extra chests an area: ${mean.toFixed(2)}`);
});
