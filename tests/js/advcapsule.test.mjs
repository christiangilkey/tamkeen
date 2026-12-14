// Letter capsules instead of hint cards in Adventure (the owner, 2026-12-13): advcapsule.js drops them, advchests.js
// prices and opens them like a chest (1 real card, no letters), and they give loose letters, never an item.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as CAP from "../../web/js/game/advcapsule.js";
import * as CH from "../../web/js/game/advchests.js";
import * as A from "../../web/js/game/adventure.js";
import * as I from "../../web/js/game/advitems.js";

const read = (p) => readFileSync(new URL(`../../web/js/game/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const area = (over = {}) => ({ run: { items: {}, minutes: 0, cleared: 0, letters: 0 }, level: 1, seed: 7, seq: 0, things: [], width: 1200, height: 900,
  inst: { time: 0, me: 0, mine: [{ x: 600, y: 450, type: "tide" }] }, ...over });

test("a capsule is a chest of 1 real card and no letters, holding no item", () => {
  const t = { kind: "capsule" };
  for (const fog of [1, 2, 4]) assert.deepEqual(CH.priceOf(t, fog), { letters: 0, cards: 1 });
  assert.deepEqual(CH.roll(t, Math.random, {}), []);
  assert.ok(CH.givesLetters(t) && CH.isChest(t));
  assert.ok(!CH.lights(t) && !CH.isOffer(t));
  assert.ok(!CH.givesLetters({ kind: "satchel" }));
});

test("its letters: BASE (2) at the start of a run, rising with the fog as a foe's do, and the Capsule pouch adds 25% a copy", () => {
  assert.equal(CAP.BASE, 2);
  const a = area();
  assert.equal(CAP.lettersFor(a), 2);
  assert.equal(CAP.lettersFor(a, 3), A.lettersFor(2, 3));
  assert.ok(CAP.lettersFor(a, 3) > CAP.lettersFor(a, 2));
  const b = area({ run: { items: { hint_pouch: 2 }, minutes: 0, cleared: 0 } });
  assert.equal(CAP.lettersFor(b), Math.round(2 * 1.5));
});

test("they turn up now and then: not before FIRST, at most MAX lying about, at most AREA_MAX an area, near the creature", () => {
  const a = area();
  CAP.tick(a, 0.1);
  assert.equal(a.things.length, 0, "none at once");
  let dropped = 0;
  for (let s = 0; s < 600; s++) {
    a.inst.time = s;
    const ev = CAP.tick(a, 1, []);
    dropped += ev.filter((e) => e.kind === "capsule-appears").length;
    assert.ok(a.things.filter((t) => t.kind === "capsule" && !t.open).length <= CAP.MAX);
    // the player opens the oldest one every 40 s
    if (s % 40 === 39) { const t = a.things.find((x) => x.kind === "capsule" && !x.open); if (t) { t.open = true; t.openAt = s; } }
  }
  assert.ok(dropped >= 3 && dropped <= CAP.AREA_MAX, `dropped ${dropped}`);
  for (const t of a.things) assert.ok(Math.hypot(t.x - 600, t.y - 450) <= 151, "near the creature");
  assert.ok(!a.things.some((t) => t.open && a.inst.time - t.openAt > 1), "opened ones are cleared away");
  // Wanderer's lantern / the Muffle whistle drop one now, but still never more than MAX lying about
  const b = area();
  assert.ok(CAP.drop(b));
  assert.ok(CAP.drop(b));
  assert.equal(CAP.drop(b), null);
  assert.equal(CAP.tick(area({ calm: true, inst: { time: 99, me: 0, mine: [{ x: 600, y: 450 }] } }), 1, []).length, 0, "none in a hidden place");
});

test("no hint cards in Adventure: the items that used them now bring or fill capsules (same ids, so saves keep them)", () => {
  assert.equal(I.itemById("hint_pouch").name, "Capsule pouch");
  assert.ok(I.newFight(I.newItemState(), { wanderers_lantern: 1 }).some((f) => f.do === "capsule"));
  assert.ok(/letter capsule/.test(I.relicById("muffle_whistle").text));
  assert.equal(I.hintRate, undefined);
  assert.equal(I.onHint, undefined);
  const AB = read("advbattle.js");
  assert.match(AB, /inst\.nextHint = Infinity;/);
  assert.doesNotMatch(AB, /IT\.hintRate|IT\.onHint|case "hint"/);
  assert.match(AB, /CAP\.tick\(a, h, events\);/);
  assert.match(AB, /if \(CH\.givesLetters\(t\)\) \{/);
});
