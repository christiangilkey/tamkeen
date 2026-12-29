// The mini bosses' hints (prototype boss_hints; bosshints-minis.js): each fight played by somebody lost and by somebody
// who does what step 3 says. What all of them share, and the guardians: bosshints.test.mjs, bosshints-bosses.test.mjs.
import test from "node:test";
import { AB, DT, HINTS, alone, assert, blow, blows, far, go, helped, near, open, place, play, stands } from "./bosshints-kit.mjs";

const PLAIN = /till it can hardly walk|take its hat|Be in the air as|Slip through the gap|Run right out|let it charge into|Hit the blue one|into its mouth|hit the sleeping head/;

// ---------- the Alicanto ----------
test("the Alicanto: struck at its food it stays hungry and one is told; left to eat it is open, and one isn't told", () => {
  const G = open("alicanto", 5), hit = blows(G, 0.8, 0.8, 6, { when: () => G.f.adv.mode !== "full" }); play(G, 200, (t, ev) => { if (far(G.me(), G.f) > 90) go(G, (x, y) => far({ x, y }, G.f) < 70, G.f, 50); hit(t, ev); }); helped(G); assert.ok(!G.own.some((s) => PLAIN.test(s)));
  for (const seed of [5, 20]) {
    const R = open("alicanto", seed), got = { hungry: [], full: [] }; let at = 0, sign = 0, wrong = 0;
    play(R, 60, (t, ev) => { const f = R.f; if (far(R.me(), f) > 110 || !f.adv) go(R, (x, y) => far({ x, y }, f) < 90 && R.a.things.every((q) => q.kind !== "gold_lump" || far(q, { x, y }) > 45), f, 60); if (R.H.view().open != null) { sign++; if (f.adv.mode !== "full") wrong++; } f.hp = Math.max(f.hp, f.max * 0.7); if (f.adv && f.adv.mode === "full" && t > at) { at = t + 0.8; got.full.push(blow(R, ev)); } });
    alone(R); assert.ok(sign && !wrong); const K = open("alicanto", seed); play(K, 1, (t, ev) => { go(K, (x, y) => far({ x, y }, K.f) < 80, K.f, 60); if (t > 0.5 && !got.hungry.length) got.hungry.push(blow(K, ev)); }); assert.ok(got.hungry[0] < Math.min(...got.full) * 0.5, JSON.stringify(got));
  }
});
