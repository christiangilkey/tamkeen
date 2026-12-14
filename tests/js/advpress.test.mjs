// The Adventure map's buttons (open a satchel or chest, wake the Waystone, a door, a shrine, the relic) take one tap,
// even in a busy fight (the owner, v0.94.0: "3 out of 5 times it just won't work at all. Like, I'll press it and it'll
// just move the character or do nothing"). The creature, nudged about by the fight, slipped out of the 30 px reach,
// the button blinked out under the thumb and the tap went to the map (a walk) or found nothing near (openSeal: "far").
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as AB from "../../web/js/game/advbattle.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import * as LB from "../../web/js/game/livebattle.js";

const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const area = (seed = 7) => { const rand = rng(seed); return AB.newArea({ team: fighters(null, wildTeam(rand, 3)), cards: 400, ask, rand, seed, auto: true }); };
const meOf = (a) => LB.current(a.inst, "me");
const UI = readFileSync(new URL("../../web/js/game/adventure-ui.js", import.meta.url), "utf8");

function standBy(a, t, d) { const m = meOf(a); m.x = t.x + d; m.y = t.y; }

test("a satchel once offered stays offered while the creature is nudged a little away; clearly away, it goes", () => {
  const a = area();
  const sat = a.things.find((t) => t.kind === "satchel" || t.kind === "waystone");
  assert.ok(sat, "a satchel or the Waystone in the area");
  standBy(a, sat, AB.TOUCH_R + 5);
  assert.equal(AB.nearThing(a), null, "not offered from beyond its reach");
  standBy(a, sat, AB.TOUCH_R - 10);
  assert.equal(AB.nearThing(a).thing, sat.id);
  standBy(a, sat, AB.TOUCH_R + 12); // (bumped by a hit, a dodge, a step)
  assert.equal(AB.nearThing(a)?.thing, sat.id, "still offered: the button stays under the thumb");
  assert.notEqual(AB.openSeal(a, sat.id).why, "far", "and the tap finds it");
  AB.closeSeal(a);
  standBy(a, sat, AB.TOUCH_R * AB.KEEP_REACH + 2);
  assert.equal(AB.nearThing(a), null, "walked clearly away: gone");
  standBy(a, sat, AB.TOUCH_R + 12);
  assert.equal(AB.nearThing(a), null, "coming back, the usual reach again");
});

test("the map's buttons act as the finger touches them, and that touch never reaches the map", () => {
  const fn = UI.slice(UI.indexOf("export function pressNow("), UI.indexOf("function makeHud("));
  assert.match(fn, /addEventListener\("pointerdown"/);
  assert.match(fn, /e\.stopPropagation\(\);/);
  assert.match(fn, /e\.preventDefault\(\);/);
  assert.match(fn, /addEventListener\("click", \(\) => \{ if \(performance\.now\(\) - pressedAt > 700\) fn\(\); \}\)/, "a key or a screen reader's click still works, once");
  assert.match(UI, /pressNow\(btn, \(\) => use\(\)\);/, "the one button for satchels, chests, the Waystone, doors, roads, shrines, carts");
  assert.match(UI, /pressNow\(relic, /);
  assert.doesNotMatch(UI, /btn\.onclick = /);
});
