// The magic shield (prototype magic_shield; Chris's pick of 2026-12-29), web/js/game/magicshield.js.
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { drawingOf } from "../../web/js/game/render.js";
import * as MS from "../../web/js/game/magicshield.js";

const art = (f) => new URL(`../../web/game-art/${f}`, import.meta.url), src = (f) => readFileSync(new URL(`../../web/js/game/${f}`, import.meta.url), "utf8");
const all = { want: () => ({ width: 576 }) }, on = { on: true, element: "ember", size: "M" };

test("every element, size, state and layer has its strip, as many frames as the table says", () => {
  assert.equal(MS.SHIELD_FILES.length, 180);
  for (const f of MS.SHIELD_FILES) { assert.ok(existsSync(art(f)), f); const b = readFileSync(art(f)), [, , size, state] = f.match(/\/([a-z]+)_([SML])_([a-z]+)_/); assert.equal(b.readUInt32BE(16), MS.SIZES[size].w * MS.STATES[state].n, f); assert.equal(b.readUInt32BE(20), MS.SIZES[size].h, f); }
});
test("the smallest dome that holds the creature", () => { assert.deepEqual([[30, 30], [40, 34], [41, 30], [56, 46], [59, 59], [120, 90]].map(([w, h]) => MS.sizeFor(w, h)), ["S", "S", "M", "M", "L", "L"]); });
test("each creature has the size of its own drawing, whoever was asked for first", () => {
  const size = MS.sizesOf(drawingOf), of = (beast, z) => size({ beast, size: z, species: "x", stage: 3 });
  assert.equal(of("bunny", "s"), "M"); assert.equal(of("cat", "m"), "L"); assert.equal(of("fluffball", "s"), "M"); assert.equal(of("winged_fox", "m"), "L"); assert.equal(of("bunny", "s"), "M");
  assert.equal(MS.sizesOf(() => ({ box: [0, 0, 39, 31], hover: 5 }))({ beast: "a", size: "s" }), "M", "a floating one's height off the ground counts");
});
test("it appears, stands, is struck and goes away, each for its own time", () => {
  const S = MS.magicShields(all), at = (t) => { const q = S.shows("me", t); return q && `${q.state}${q.i}${q.flip ? "<" : ""}`; };
  S.tell("me", { on: false }, 900); assert.equal(at(900), null, "nobody's shield: nothing");
  S.tell("me", on, 1000); assert.deepEqual([1000, 1080, 1319, 1320 + 720 * 2 - 320 + 1].map(at).slice(0, 3), ["appear0", "appear1", "appear3"]); assert.match(at(1400), /^stand/);
  S.tell("me", { ...on, hit: true, right: true }, 3000); S.tell("me", { ...on, hit: true, right: true }, 3100); assert.equal(at(3110), "hit1<", "mirrored for a blow from the right, and played once");
  S.tell("me", on, 3300); assert.match(at(3310), /^stand/);
  S.tell("me", { on: false }, 4000); assert.equal(at(4130), "away1"); assert.equal(at(4400), null);
  S.tell("me", on, 5000); S.struck("me", false, 5500); S.tell("me", { on: false }, 5500); assert.equal(at(5550), "hit0"); assert.equal(at(5810), "away0", "a guard that breaks: the blow, then it goes"); assert.equal(at(6200), null);
});
test("less movement: one still picture, gone at once", () => { const S = MS.magicShields({ ...all, calm: () => true }); S.tell("me", on, 0); assert.equal(S.shows("me", 50).state, "still"); S.tell("me", { on: false }, 100); assert.equal(S.shows("me", 101), null); });
test("the feet stand on the dome's foot point", () => { const S = MS.magicShields(all), d = []; S.tell("me", on, 0); S.draw({ drawImage: (...a) => d.push(a) }, "me", "back", 100.4, 80, 1000); assert.deepEqual(d[0].slice(5, 7), [100 - 36, 80 - 56]); });
test("behind its hidden switch: off, the teal ring, the raid's circle and the guard's bubble are what they were", () => {
  assert.equal(ON.magic_shield, true);
  const ui = src("livebattle-ui.js"); assert.match(ui, /const DOMES = feature\("magic_shield"\) \? magicShields/); assert.match(ui, /if \(DOMES\) return;/); assert.match(ui, /const guard = !DOMES && has\("guard"\)/); assert.match(ui, /if \(DOMES\) domes\(now, put\);/);
  assert.match(src("adventure-draw.js"), /v\.me\.fainted \|\| MAGIC\) return;/);
  assert.match(ui, /cardOpen = !RAID && !b\.cardLive && /, "where the world goes on round a card the dome keeps to the shield's own seconds");
  const things = ui.slice(ui.indexOf("function drawThings("), ui.indexOf("default: drawFlying(")), kinds = [...things.matchAll(/case (\d+):/g)].map((m) => m[1]);
  assert.ok(kinds.length > 12); assert.deepEqual(kinds, [...new Set(kinds)], "each kind of thing has a number of its own (two branches once took 15: whoever was drawn after it vanished)");
  for (const f of ["battle.js", "livebattle.js", "advbattle.js", "crowdbattle.js"]) assert.doesNotMatch(src(f), /magicshield/, `${f}: no rule reads the picture`);
});
