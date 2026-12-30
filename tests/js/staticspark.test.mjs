// Static's spark (web/js/game/advboss-static.js) always gets to the next piece of scrap, whatever stands in between. It used
// to run straight at it and turn on the spot before a wall for the rest of the fight (found 2026-12-29: the fort of seed 1, and
// one fight in ten where the giant had been led about first), so it never hid and couldn't be found out.
import "./fixtures/boss-alone.mjs";
import { test } from "node:test";
import { assert, blow, far, go, open, place, play, stands } from "./bosshints-kit.mjs";

/** Fights it down to the spark, led to another part of the fort first (`led`); the longest it was ever out between two hiding places. */
function longest(seed, led) {
  const G = open("static", seed); let from = null, last = 0, max = 0, bare = false, step = 0, hides = 0, was = null;
  play(G, 50, (t, ev) => {
    const f = G.f, s = f.adv; if (t < 1) return;
    if (!bare) {
      bare = true; const w = { x: f.x, y: f.y };
      for (let k = 0; led && k < 30; k++) { const g = seed * 2.4 + k * 1.7, r = 40 + ((seed * 37 + k * 53) % 200), x = w.x + Math.cos(g) * r, y = w.y + Math.sin(g) * r, way = stands(G, x, y) && G.a.ground.findPath(G.a.map, w, { x, y }, { type: "stone" }); if (way && way.length) { f.x = x; f.y = y; break; } }
      for (let k = 0; k < 300 && s.on.length; k++) { f.hp = f.max; const o = [[-44, 4], [-40, 0], [-52, 2], [44, 4], [0, 44], [0, -44]].map(([u, v]) => ({ x: f.x + u, y: f.y + v })).find((q) => stands(G, q.x, q.y)); if (o) place(G, o.x, o.y); blow(G, ev, 20, k % 2 ? "tackle" : "ember"); }
      f.hp = f.max * 0.3;
    }
    if (s.mode !== "spark") return;
    if (from == null) from = last = t;
    if (s.hid) { last = t; if (s.hid.id !== was) { was = s.hid.id; hides++; } }
    max = Math.max(max, t - last);
    if (t > step) { step = t + 6; go(G, (x, y) => far({ x, y }, f) > 60 && far({ x, y }, f) < 120, f, 60, 130); } // (somebody who walks about and never finds it)
  });
  assert.ok(from != null, `fort ${seed}: down to the spark`); assert.ok(hides >= 5, `fort ${seed}: hid ${hides} times`);
  return max;
}
test("the spark always reaches its next hiding place, in a hundred forts, and wherever in them the giant fell apart", () => {
  for (let seed = 1; seed <= 100; seed++) for (const led of seed <= 40 ? [false, true] : [true]) { const s = longest(seed, led); assert.ok(s <= 6, `fort ${seed}${led ? ", led away" : ""}: ${s.toFixed(1)} s in the open`); }
});
test("with nothing left to hide in it dashes and stops for breath, and never stands still for good", () => {
  for (const seed of [1, 9, 18, 335, 356]) {
    const G = open("static", seed); let bare = false, still = 0, max = 0, was = null, rests = 0;
    play(G, 30, (t, ev) => {
      const f = G.f, s = f.adv; if (t < 1) return;
      if (!bare) { bare = true; for (let k = 0; k < 300 && s.on.length; k++) { f.hp = f.max; place(G, ...[[-44, 4], [44, 4], [0, 44], [0, -44]].map(([u, v]) => [f.x + u, f.y + v]).find(([x, y]) => stands(G, x, y)) || [f.x, f.y]); blow(G, ev, 20, k % 2 ? "tackle" : "ember"); } f.hp = f.max * 0.3; }
      if (s.mode !== "spark") return; s.lying = [];
      if (was && far(was, f) < 0.01 && !f.act) still += 1 / 30; else { if (still > 0.3) rests++; still = 0; } was = { x: f.x, y: f.y }; max = Math.max(max, still);
    });
    assert.ok(max < 3 && rests >= 3, `fort ${seed}: ${max.toFixed(1)} s, ${rests} stops`);
  }
});
