// "Press W A S D to move" in battles on a computer (prototype "walk_hint"; the owner, 2026-12-18: "its not obvious to
// students in the battles ... that they can move around with wasd"). walkhint.js: when it shows and when it stops.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LEARNED, WALK_HINT_S, walkHint, walkedWithKeys } from "../../web/js/game/walkhint.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const shelf = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };
/** Seconds it is on screen over `s` seconds of frames. */
const seen = (tip, s, can = true) => { let n = 0; for (let i = 0; i < Math.round(s * 60); i++) if (tip.frame(1 / 60, can)) n++; return n / 60; };

test("it is a prototype: hidden from everyone but the owner", () => {
  assert.ok(PROTOTYPES.walk_hint, "a row in prototype.js");
  assert.equal(PROTOTYPES.walk_hint.released, false);
});

test("it waits until the player can walk, shows for about 4 seconds, and goes for good", () => {
  const tip = walkHint(shelf());
  assert.equal(seen(tip, 10, false), 0, "not while they can't walk");
  assert.ok(Math.abs(seen(tip, 10) - WALK_HINT_S) < 0.1);
  assert.equal(seen(tip, 10), 0, "once a battle");
});

test("a card that opens hides it, and it comes back for the seconds it had left", () => {
  const tip = walkHint(shelf());
  assert.ok(seen(tip, 1) > 0.9);
  assert.equal(seen(tip, 5, false), 0);
  assert.ok(Math.abs(seen(tip, 10) - (WALK_HINT_S - 1)) < 0.1);
});

test("walking by any means takes it away at once; only the keys count as learning them", () => {
  for (const keys of [true, false]) {
    const store = shelf(), tip = walkHint(store);
    seen(tip, 1);
    tip.walked(keys);
    assert.equal(seen(tip, 10), 0);
    assert.equal(walkedWithKeys(store), keys ? 1 : 0);
  }
});

test("walked with the keys in two battles: it never shows again; every frame of one battle counts once", () => {
  const store = shelf();
  for (let i = 0; i < LEARNED; i++) {
    const tip = walkHint(store);
    assert.ok(seen(tip, 1) > 0, `battle ${i + 1}`);
    for (let k = 0; k < 100; k++) tip.walked(true);
    assert.equal(walkedWithKeys(store), i + 1);
  }
  assert.equal(seen(walkHint(store), 10), 0);
});

test("clicking first and the keys later in the same battle still counts as the keys", () => {
  const store = shelf(), tip = walkHint(store);
  tip.walked(false);
  tip.walked(true);
  assert.equal(walkedWithKeys(store), 1);
});

test("a browser that keeps nothing still gets the hint, with no error", () => {
  for (const store of [undefined, { getItem() { throw new Error("no"); }, setItem() { throw new Error("no"); } }]) {
    const tip = walkHint(store);
    assert.ok(seen(tip, 1) > 0);
    tip.walked(true);
    assert.equal(seen(tip, 1), 0);
  }
});

test("the battle screen: its words, the keys left to right, behind the numbers, no clicks taken, and who sees it", () => {
  const read = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
  const ui = read("web/js/game/livebattle-ui.js"), css = read("web/css/app.css");
  assert.ok(ui.includes('t("Press W A S D to move")'));
  assert.ok(ui.includes('dir="ltr" translate="no" aria-hidden="true"><b>W</b><b>A</b><b>S</b><b>D</b>'));
  assert.ok(ui.indexOf('class="lb-walk"') < ui.indexOf('class="lb-floats"'));
  assert.match(css, /\.lb-walk \{[^}]*pointer-events: none/);
  const can = ui.slice(ui.indexOf("const canWalkByKeys"), ui.indexOf("// ----- potions"));
  for (const part of ['device === "keys"', "!finger.matches", "!padInUse()", "!paused()", "!b.over", "WALK ||", "!b.quiz"]) assert.ok(can.includes(part), part);
});
