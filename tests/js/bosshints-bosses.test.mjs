// The boss hints' lines, boss by boss (prototype boss_hints; bosshints-rows.js): each fight played in the real engine by
// somebody lost, who must be helped, and by somebody who does what step 3 says, who must find it out and be left alone.
// What a line says of the fight is measured beside it.
import test from "node:test";
import { AB, DT, HINTS, STUCK, alone, assert, blow, blows, far, go, helped, near, open, place, play, stands } from "./bosshints-kit.mjs";

const other = () => { let n = 0; return () => (n++ % 2 ? "tackle" : "ember"); };

// ---------- the Mumbler ----------
test("the Mumbler: standing where it hears one is told; striking and moving on one isn't, and those blows count for more", () => {
  const G = open("mumbler", 1); play(G, 170, blows(G, 1, 0.7)); helped(G); assert.ok(!G.own.some((s) => /Strike, then step/.test(s)), "its own answer waits for the hints");
  for (const seed of [1, 2, 3]) {
    const R = open("mumbler", seed), move = other(), got = { heard: [], not: [] }; let at = 1, sign = 0, wrong = 0;
    play(R, 60, (t, ev) => {
      const f = R.f, s = f.adv; if (!s || !s.ear) return; f.hp = Math.max(f.hp, f.max * 0.7);
      const v = R.H.view(); if (v.open != null) { sign++; if (far(s.ear, R.me()) <= 40) wrong++; }
      go(R, (x, y) => far({ x, y }, s.ear) > 50 && far({ x, y }, f) < 130, f, 40); if (t < at) return; at = t + 1.2; got.not.push(blow(R, ev, 10, move()));
    });
    alone(R); assert.ok(sign > 0 && !wrong, `the sign: ${sign}, wrong ${wrong}`); const L = open("mumbler", seed); play(L, 20, (t, ev) => { if (Math.round(t / DT) % 30 === 29) got.heard.push(blow(L, ev)); });
    assert.ok(Math.max(...got.heard.slice(1)) < Math.min(...got.not.slice(1)), `${got.heard} | ${got.not}`);
  }
});
test("the Mumbler strikes at the place where it heard you, and later a chain close to its ears hurts it", () => {
  const G = open("mumbler", 2); let n = 0, off = 0; const seen = new Set();
  play(G, 40, (t, ev) => { const s = G.f.adv; if (!s || !s.ear) return; for (const z of G.a.zones) if (z.move === "mumbler_slam" && !seen.has(z.id)) { seen.add(z.id); n++; if (Math.hypot(z.x - s.ear.x, z.y + 4 - s.ear.y) > 3) off++; } if (Math.round(t / DT) % 60 === 0) { blow(G, ev); G.f.hp = G.f.max; } go(G, (x, y) => far({ x, y }, s.ear) > 60 && far({ x, y }, G.f) < 150, G.f, 50); });
  assert.ok(n >= 3 && off === 0, `${off} of ${n}`);
  for (const seed of [1, 2, 3, 4]) {
    const R = open("mumbler", seed); let aches = 0, was = null, hp = 0;
    play(R, 90, () => { const f = R.f, s = f.adv; if (!s) return; if (!s.two) { f.hp = f.max * 0.5; return; } const c = s.chains.filter((q) => q.state === "hangs" && far(q, f) < 60)[0]; if (c && R.a.inst.time > c.at + 5) place(R, c.x + (Math.round(R.a.inst.time * 30) % 2 ? 3 : -3), c.y); else { const h = near(R, () => true, s.chains.find((q) => q.state === "hangs") || f, 20); if (h) place(R, h.x, h.y); } if (f.show.ache && f.show.ache.at !== was) { was = f.show.ache.at; aches++; assert.ok(f.hp < hp); } hp = f.hp; });
    assert.ok(aches >= 1, `seed ${seed}: ${aches}`); if (aches >= 2) alone(R);
  }
});
test("the Mumbler's second half: lost in it, one is told of the chains", () => {
  const G = open("mumbler", 1); play(G, 170, (t, ev) => { const s = G.f.adv; G.f.hp = G.f.max * 0.4; if (Math.round(t / DT) % 30 === 0 && s && s.ear) { const c = s.chains.find((q) => q.state === "hangs" && far(q, G.me()) < 24); if (c) go(G, (x, y) => s.chains.every((q) => far(q, { x, y }) > 26)); blow(G, ev, 4); } });
  helped(G, { start: false, steps: ["4", "5", "6"] }); assert.equal(G.keys().filter((k) => k === "turn").length, 1);
});
