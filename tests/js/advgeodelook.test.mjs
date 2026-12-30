// The Geode warden's own pictures (prototype adv_geode_look, web/js/game/advboss-geode-look.js): run with node --test
import { ON } from "./fixtures/before-new-year.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ATTACKS, CELL, DIR, OFF, STRIPS, frameOf, geodeBody } from "../../web/js/game/advboss-geode-look.js";
import { artSwitches } from "../../web/js/game/artgate.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const foe = (more = {}, show = {}) => ({ face: -1, moving: false, act: null, leaving: false, leaveT: 0, show: { geode: "stands", t: 0, left: 9, now: 5, lights: [], ...show }, ...more });

test("hidden, and each sheet has its frames and a row for every number of crystals off", () => {
  assert.equal(ON.adv_geode_look, true);
  for (const [n, frames] of Object.entries(STRIPS)) {
    const b = readFileSync(new URL(`../../web/game-art/${DIR}${n}.png`, import.meta.url));
    assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20)], [frames * CELL, (OFF + 1) * CELL], n);
    assert.deepEqual(artSwitches(`${DIR}${n}.png`), ["adv_geode_look"], `${n} waits for the switch`);
  }
});
test("the frame follows the fight: its row the crystals off, the warning's frames till it lands, never one past the sheet", () => {
  for (let left = 0; left <= 9; left++) assert.equal(frameOf(foe({}, { left }), 0).row, 9 - left);
  for (const [move, [strip, w]] of Object.entries(ATTACKS)) for (let t = 0; t <= 1.0001; t += 0.02) {
    const q = frameOf(foe({ act: { move, t: Math.min(1, t), warnEnd: 0.85 } }), 0);
    assert.equal(q.strip, strip); assert.equal(t < 0.85 ? q.i < w : q.i >= w, true, `${move} ${t}`); assert.ok(q.i < STRIPS[strip]);
  }
  for (let k = 0; k <= 1; k += 0.05) { assert.equal(frameOf(foe({}, { geode: "curls", t: k }), 900).strip, "crouch"); assert.ok(frameOf(foe({ leaving: true, leaveT: k }), 0).i < 8); }
  assert.equal(frameOf(foe({}, { crack: { at: 4.8 } }), 0).strip, "hurt");
  assert.deepEqual([frameOf(foe({ rise: 0 }), 0).i, frameOf(foe({ rise: 1 }), 0).strip], [7, "idle"]);
  assert.equal(frameOf(foe({ moving: true }), 999, true).i, 0, "calm: he stands still");
});
test("without his pictures he is drawn as before", () => {
  assert.equal(geodeBody({ ctx: null, want: () => null, calm: () => false })(foe(), 0, 0, 0), null);
});
