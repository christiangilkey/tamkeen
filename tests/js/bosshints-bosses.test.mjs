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

// ---------- Blank Page ----------
test("Blank Page: striking from anywhere one is told of the white gaps; from a gap a blow counts again, and one isn't told", () => {
  const G = open("blank_page", 1), hit = blows(G, 1, 0.7); play(G, 170, (t, ev) => { const s = G.f.adv; if (s && s.gaps) go(G, (x, y) => s.gaps.every((g) => far(g, { x, y }) > g.r + 6) && G.a.zones.every((z) => z.landed || z.move !== "page_rub" || Math.hypot(z.x - x, z.y + 4 - y) > 50)); hit(t, ev); });
  helped(G);
  for (const seed of [1, 2, 3]) {
    const R = open("blank_page", seed), move = other(), took = { plain: [], gap: [] }; let at = 0, sign = 0;
    play(R, 70, (t, ev) => {
      const f = R.f, s = f.adv; if (!s || !f.show) return; f.hp = Math.max(f.hp, f.max * 0.7);
      const z = R.a.zones.find((q) => q.move === "page_rub" && !q.landed), g = s.gaps[s.gaps.length - 1]; if (R.H.view().open != null) sign++;
      if (z) go(R, (x, y) => Math.hypot(x - z.x, y - 4 - z.y) > z.r + 16); else if (g) go(R, (x, y) => far({ x, y }, g) < 12, g, 0);
      if (z || t < at) return; at = t + 1.5; const hp = f.hp, inGap = !!g; blow(R, ev, 10, move()); took.w = { hp, inGap, till: t + 1.1 };
      }); alone(R); assert.ok(sign > 0);
    const E = open("blank_page", seed); let done = null; play(E, 30, (t, ev) => { const s = E.f.adv, g = s && s.gaps[0]; if (done) return t > done.till; if (g && !E.a.zones.some((z) => !z.landed)) { place(E, g.x, g.y); done = { hp: E.f.hp, till: t + 1.2 }; done.first = blow(E, ev, 10); } }); assert.ok(done.hp - E.f.hp > done.first * 1.5, "it counts again");
  }
});
test("Blank Page lying down: the fold it slapped is clean, and a blow from it counts again", () => {
  const G = open("blank_page", 1), hit = blows(G, 1, 0.2, 2); play(G, 170, (t, ev) => { const s = G.f.adv; G.f.hp = G.f.max * 0.45; if (s && s.mode === "lies" && G.H.view().open != null) { const l = s.clean.lane, p = near(G, (x, y) => Math.abs(y - G.f.y) < 60 && !(Math.abs(y - G.f.y - [-31, 0, 31][l]) < 18), G.me(), 6, 90); if (p) place(G, p.x, p.y); } hit(t, ev); });
  helped(G, { start: false, steps: ["4", "5", "6"] });
  let ok = 0; for (const seed of [1, 2, 3]) {
    const R = open("blank_page", seed), move = other(); let at = 0;
    play(R, 70, (t, ev) => {
      const f = R.f, s = f.adv; if (!s) return; f.hp = f.max * 0.45; if (s.mode !== "lies") return;
      const z = R.a.zones.find((q) => q.move === "page_half" && !q.landed), Y = [-31, 0, 31];
      if (z) { go(R, (x, y) => Math.abs(y - f.y - Y[z.lane]) > 22 && Math.abs(y - f.y) < 60 && Math.abs(x - f.x) < 60, f, 20); return; }
      if (!s.clean) { go(R, (x, y) => Math.abs(y - f.y) < 40 && Math.abs(x - f.x) < 50, f, 4); return; }
      go(R, (x, y) => Math.abs(y - f.y - Y[s.clean.lane]) < 8 && Math.abs(x - f.x) < 44, f, 4); if (t > at) { at = t + 1.2; blow(R, ev, 4, move()); }
    }); if (R.kept.has("found") && !R.steps().length) ok++;
  }
  assert.ok(ok >= 2, `${ok} of 3`);
});
