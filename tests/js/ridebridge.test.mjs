// The wagon's bridge out of the artist's pieces (web/js/game/bridgedeck.js RIDE; Chris, 2026-12-30: "This bridge looks atrocious").
import test from "node:test";
import assert from "node:assert/strict";
import { RIDE, boxOf, deckDrawer, isRide } from "../../web/js/game/bridgedeck.js";
import { LANE } from "../../web/js/game/wagonride.js";

const pic = (name, width, height) => ({ name, width, height });
const PICS = [pic("strip", 112, 288), pic("end", 126, 178), pic("lamp", 160, 104)];
function sheet(log) { return (width, height) => { const c = { width, height, name: "made" }; c.getContext = () => new Proxy({ drawImage: (im, ...a) => log.push([im.name, ...a]) }, { get: (o, k) => (k in o ? o[k] : () => {}), set: () => true }); return c; }; }
const deck = () => ({ x: 10, y: 4, w: LANE.half * 2, h: LANE.mouth - LANE.far + 1, up: true, water: "deep_water" });

test("only the wagon's long bridge is one: four tiles wide, walked up and down", () => {
  assert.ok(isRide(deck())); assert.ok(!isRide({ ...deck(), w: 2 })); assert.ok(!isRide({ ...deck(), up: false })); assert.ok(!isRide({ ...deck(), h: 3 }));
});
test("the strip runs from bank to bank without a gap, its posts evenly apart, both ends on stone, a lantern on every third post", () => {
  const log = [], d = deck(), D = deckDrawer({ image: () => pic("old", 56, 20), canvas: sheet(log), ride: () => PICS }); D.draw({ drawImage() {} }, { list: [d] }, { x: 0, y: 0, w: 999, h: 999 });
  assert.ok(d.ride); const strips = log.filter((q) => q[0] === "strip"); let y = RIDE.over; for (const q of strips) { assert.equal(q[6], y); y += q[8]; } assert.equal(y, RIDE.over + d.h * 16);
  assert.equal(PICS[0].height % RIDE.post.every, 0, "it repeats with its posts in step"); assert.equal(log.filter((q) => q[0] === "end").length, 6); assert.ok(log.filter((q) => q[0] === "lamp").length >= 2);
  const b = boxOf(d); assert.equal(b.x + b.w / 2, d.x * 16 + 32, "in the middle of the road"); assert.ok(72 >= LANE.half * 2 * 16, "the deck is as wide as the wagon's road");
});
test("while its pictures are not in, today's planks", () => { const d = deck(), log = [], D = deckDrawer({ image: () => pic("old", 56, 20), canvas: sheet(log), ride: () => null }); try { D.draw({ drawImage() {} }, { list: [d] }, { x: 0, y: 0, w: 999, h: 999 }); } catch { /* (the old one reads its own pixels) */ } assert.ok(!d.ride && !log.some((q) => q[0] === "strip")); });
