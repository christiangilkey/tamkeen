// The boss hints' lines, boss by boss (prototype boss_hints; bosshints-rows.js): each fight played in the real engine by
// somebody lost, who must be helped, and by somebody who does what step 3 says, who must find it out and be left alone.
// What a line says of the fight is measured beside it.
import "./fixtures/boss-alone.mjs";
import test from "node:test";
import { GUARDIANS } from "../../web/js/game/advfoes.js";
import { readyVents } from "../../web/js/game/advboss-ifrit.js";
import { TRICKS } from "../../web/js/game/advboss-collector.js";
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
    alone(R); assert.ok(sign > 0 && wrong < sign / 100, `the sign: ${sign}, wrong ${wrong}`); /* (a moment as its body pushes one aside) */ const L = open("mumbler", seed); play(L, 20, (t, ev) => { if (Math.round(t / DT) % 30 === 29) got.heard.push(blow(L, ev)); });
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

// ---------- Static ----------
test("Static: always from the same side one is told to go round; from each piece's own side the pieces come off and one isn't told", () => {
  const G = open("static", 1), move = other(), hit = blows(G, 1.5, 0.05, 7, { move }); play(G, 170, (t, ev) => { const f = G.f; if (!f.show) return; const x = f.x - 44, y = f.y + 4; if (stands(G, x, y)) place(G, x, y); for (const p of f.adv.on || []) if (p.id !== "door") p.left = Math.max(p.left, p.full * 0.5); f.hp = Math.max(f.hp, f.max * 0.6); hit(t, ev); });
  assert.ok(G.kept.has("1"), G.keys().join()); helped(G);
  for (const seed of [1, 2, 3]) {
    const R = open("static", seed), mv = other(), got = { on: [], bare: [] }; let at = 0;
    play(R, 60, (t, ev) => {
      const f = R.f, s = f.adv; if (!s || s.mode !== "whole") return s && s.mode === "spark"; const p = s.on[0], ang = { door: Math.PI, barrel: 0, shield: Math.PI / 2, horn: -Math.PI / 2 }[p.id];
      const ok = [40, 48, 34, 56, 28, 64].map((r) => ({ x: f.x + Math.cos(ang) * r, y: f.y + Math.sin(ang) * r })).find((q) => stands(R, q.x, q.y)); if (ok) place(R, ok.x, ok.y);
      if (t < at || !ok) return; at = t + 1; got.on.push(blow(R, ev, 20, mv())); assert.equal(f.show.struck.bare, false);
    });
    alone(R); assert.ok(R.f.adv.lying.length >= 2);
  }
  const B = open("static", 2); play(B, 1, () => {}); const f = B.f; const on = (() => { place(B, f.x - 44, f.y); return blow(B, [], 10, "tackle"); })(); f.adv.on = f.adv.on.filter((p) => p.id !== "door"); assert.ok(blow(B, [], 10, "ember") < on * 0.5, "a bare side does little");
});
test("Static's spark: struck in the piece it hides in, that piece breaks; struck only in the open one is told", () => {
  const strip = (G) => { let k = 0; while (G.f.adv.on.length && k++ < 200) { const s = [[-44, 4], [-40, 0], [-52, 2]].map(([u, v]) => ({ x: G.f.x + u, y: G.f.y + v })).find((q) => stands(G, q.x, q.y)); if (s) place(G, s.x, s.y); blow(G, [], 20, k % 2 ? "tackle" : "ember"); } }; // (all from one side: the bare side wears the rest down too)
  const G = open("static", 2), mv = other(); let stripped = false, at = 0;
  play(G, 170, (t, ev) => { const f = G.f, s = f.adv; if (t > 1 && !stripped) { stripped = true; strip(G); } if (!stripped || s.mode !== "spark") return; f.hp = Math.max(f.hp, f.max * 0.3); if (!s.hid && t > at) { at = t + 1; blow(G, ev, 2, mv()); } }); helped(G, { start: false, steps: ["4", "5", "6"] });
  const R = open("static", 1); let ready = false, n = 0; play(R, 60, (t, ev) => { const s = R.f.adv; if (t > 1 && !ready) { ready = true; strip(R); } if (!ready || s.mode !== "spark") return; if (s.hid) { const left = s.lying.length; blow(R, ev, 2, mv()); assert.equal(s.lying.length, left - 1); n++; } });
  assert.equal(n, 4); alone(R);
});

// ---------- the Nasnas ----------
/** Somebody who doesn't get out of its leap. */
const inIts = (G) => { const z = leapOf(G), m = G.me(); if (z && Math.abs((m.x - z.x) * z.dy - (m.y - 4 - z.y) * z.dx) > 8) { const p = near(G, (x, y) => { const u = x - z.x, v = y - 4 - z.y; return Math.abs(u * z.dy - v * z.dx) < 5 && u * z.dx + v * z.dy > 20 && u * z.dx + v * z.dy < z.len - 10; }, m, 0, 90); if (p) place(G, p.x, p.y); } };
const leapOf = (G) => G.a.zones.find((z) => z.move === "nas_leap" && !z.landed);
test("the Nasnas: struck by its leap again and again one is told; stepping aside as it leaps they crash, it lies open, and one isn't told", () => {
  const G = open("nasnas", 1), hit = blows(G, 1, 0.7); play(G, 170, (t, ev) => { inIts(G); hit(t, ev); }); helped(G);
  for (const seed of [1, 2, 3]) {
    const R = open("nasnas", seed), got = { apart: [], whole: [] }; let at = 0, sign = 0, wrong = 0;
    play(R, 80, (t, ev) => {
      const f = R.f, z = leapOf(R); if (!f.show) return; f.hp = Math.max(f.hp, f.max * 0.7); if (R.H.view().open != null) { sign++; if (f.adv.mode !== "whole") wrong++; }
      if (z) go(R, (x, y) => Math.abs((x - z.x) * z.dy - (y - 4 - z.y) * z.dx) > z.w / 2 + 16, R.me());
      if (t < at) return; at = t + 0.7; if (f.show.halves === "whole") got.whole.push(blow(R, ev)); else if (f.show.halves === "flesh") got.apart.push(blow(R, ev));
    });
    alone(R); assert.ok(sign && !wrong); assert.ok(Math.min(...got.whole) > Math.max(...got.apart));
  }
});
test("the Nasnas's second half: beside the fog half, the other's leap runs into it; away from it one is told", () => {
  const second = (G) => { if (G.f.adv && G.f.adv.mode === "apart" && !G.f.adv.act2) G.f.hp = G.f.max * 0.45; return !!(G.f.adv && G.f.adv.act2); };
  const G = open("nasnas", 1), hit = blows(G, 1, 0.3, 3); play(G, 190, (t, ev) => { if (!second(G)) return; const b = G.a.foes.find((o) => o.of === G.f.id), z = leapOf(G); if (b && !z && far(b, G.me()) < 70) go(G, (x, y) => far(b, { x, y }) > 80 && far(b, { x, y }) < 120); inIts(G); hit(t, ev); }); helped(G, { start: false, steps: ["4", "5", "6"] });
  let ok = 0; for (const seed of [1, 2, 3, 4]) {
    const R = open("nasnas", seed); let till = 0; play(R, 90, () => { if (!second(R)) return; R.f.hp = R.f.max * 0.45; const b = R.a.foes.find((o) => o.of === R.f.id), z = leapOf(R); if (!b) return; if (z) { till = R.a.inst.time + 0.35; go(R, (x, y) => Math.abs((x - z.x) * z.dy - (y - 4 - z.y) * z.dx) > z.w / 2 + 16); } else if (R.a.inst.time > till) go(R, (x, y) => far(b, { x, y }) < 34 && far(b, { x, y }) > 18, b, 20); });
    if (R.kept.has("found") && !R.steps().length) ok++;
  }
  assert.equal(ok, 4);
});

// ---------- the Word Collector ----------
const AREA_OF = Object.fromEntries(Object.entries(GUARDIANS).map(([k, g]) => [g.boss, k]));
const ALL9 = Object.keys(TRICKS).filter((k) => !k.startsWith("own_"));
/** Doing what the third step says about each of his tricks. */
const ANSWER = {
  tide_leviathan(G, t) { const z = G.a.zones.find((q) => q.id === t.cast); go(G, (x, y) => t.pools.every((q) => far(q, { x, y }) > q.r + 8) && (!z || z.t < 0.3 || Math.hypot(x - z.x, y - 4 - z.y) > z.r + 16)); },
  silat(G, t, ev, hit) { hit(t.wrote === "ember" ? "tackle" : "ember"); },
  ifrit(G, t) { const f = G.f, w = t.wells[0], n = far(w, f) || 1; go(G, (x, y) => far({ x, y }, { x: w.x + ((w.x - f.x) / n) * 26, y: w.y + ((w.y - f.y) / n) * 26 }) < 7); },
  marid(G, t) { if (t.cast) return; const f = G.f, w = t.pens[0], n = far(w, f) || 1; go(G, (x, y) => far({ x, y }, { x: w.x + ((w.x - f.x) / n) * 18, y: w.y + ((w.y - f.y) / n) * 18 }) < 6); },
  geode_warden(G, t) { go(G, (x, y) => far({ x, y }, t.lights[0]) < 10); },
  nasnas(G, t) { const z = G.a.zones.find((q) => q.id === t.cast); if (z && z.t > 0.3) go(G, (x, y) => Math.abs((x - z.x) * z.dy - (y - 4 - z.y) * z.dx) > z.w / 2 + 16); },
  blank_page(G, t, ev, hit) { const z = G.a.zones.find((q) => q.id === t.cast && !q.landed); if (z) go(G, (x, y) => Math.hypot(x - z.x, y - 4 - z.y) > z.r + 16); else if (t.gap && G.a.inst.time > t.at + 0.4) { go(G, (x, y) => far({ x, y }, t.gap) < 10); hit("tackle"); } },
  mumbler(G, t, ev, hit) { go(G, (x, y) => far({ x, y }, t.ear) > 50 && far({ x, y }, G.f) < 100, G.f, 40); hit("tackle"); },
  static(G, t, ev, hit) { const s = { x: G.f.x + Math.cos(t.side) * 44, y: G.f.y + Math.sin(t.side) * 44 }; if (go(G, (x, y) => far({ x, y }, s) < 12)) hit("tackle"); },
  own_jar(G, t, ev) { const j = G.a.foes.find((o) => o.id === t.jar); if (j && !j.leave) AB.hurtFoe(G.a, j, 50, ev); },
  own_pen(G, t) { const z = G.a.zones.find((q) => q.id === t.cast && !q.landed); if (z) go(G, (x, y) => Math.abs((x - z.x) * z.dy - (y - 4 - z.y) * z.dx) > z.w / 2 + 16); else if (t.pen && G.a.inst.time > t.at + 0.4) go(G, (x, y) => far({ x, y }, t.pen) < 12); },
  own_flood(G, t) { if (t.lights) go(G, (x, y) => far({ x, y }, t.lights[0]) < 10); },
};
test("the Word Collector: every trick has its steps, the second says whose it is, and doing what the third says sends words home and is never told", () => {
  for (const id of Object.keys(TRICKS)) {
    const G = open("word_collector", 4, { run: { beaten: Object.fromEntries(ALL9.map((k) => [k, 1])) } }); let at = 0;
    play(G, 60, (t, ev) => {
      const f = G.f, s = f.adv; if (!s || !s.tricks.length) return; if (s.tricks[0] !== id) { s.tricks = [id, id, id]; for (const j of s.jars) j.trick = id; } f.hp = f.max;
      if (!s.trick) { go(G, (x, y) => far({ x, y }, f) < 80 && far({ x, y }, f) > 40, f, 45); return; }
      ANSWER[id](G, s.trick, ev, (move) => { if (t < at) return; at = t + 1; blow(G, ev, 2, move); });
    });
    assert.ok((G.f.adv.won || 0) >= 2, `${id}: ${G.f.adv.log}`); alone(G);
    const said = [G.H.ask(), G.H.ask(), G.H.ask()]; assert.equal(new Set(said).size, 3); if (!id.startsWith("own_")) assert.ok(said[1].includes(GUARDIANS[AREA_OF[id]].name), said[1]); for (const s of said) assert.ok(s.length <= 100 && !/[\u2013\u2014{]/.test(s), s);
  }
});
test("the Word Collector: not answering his trick one is told, step by step, and again from the start in the next act", () => {
  const G = open("word_collector", 3, { run: { beaten: Object.fromEntries(ALL9.map((k) => [k, 1])) } }); let act = 0;
  play(G, 260, (t, ev) => { const f = G.f, s = f.adv; if (!s || !s.tricks.length) return; const id = ["marid", "own_pen", "own_pen"]; if (s.tricks[0] !== "marid") { s.tricks = id; s.jars.forEach((j, i) => (j.trick = id[i])); } if (G.steps().length >= 3) act = 1; f.hp = f.max * (act ? 0.6 : 0.9); const k = s.trick; if (k && k.pens) go(G, (x, y) => k.pens.every((p) => far(p, { x, y }) > 60) && far(f, { x, y }) < 110); if (k && k.pen) go(G, (x, y) => far(k.pen, { x, y }) > 30); });
  assert.deepEqual(G.steps().slice(0, 6), ["1", "2", "3", "1", "2", "3"], G.keys().join()); const t0 = G.H.state.at, first = G.said.filter((s) => s.key === "3")[0]; assert.ok(first.at - t0 >= STUCK.plain && first.at - t0 < 170, String(first.at - t0));
  assert.match(G.said.filter((s) => s.key === "2")[0].text, /The Marid/); assert.match(G.said.filter((s) => s.key === "3").at(-1).text, /pen/);
});

// ---------- the Si'lat ----------
test("the Si'lat: always the same attack, and never as her face shows, one is told; changing attacks and striking then, one isn't", () => {
  const G = open("silat", 1); let at = 0; play(G, 170, (t, ev) => { const f = G.f; f.hp = Math.max(f.hp, f.max * 0.7); if (!f.show || f.show.silat !== "you" || t < at) return; at = t + 1; blow(G, ev); }); helped(G); assert.ok(!G.own.some((s) => /Try another one|Hit her now/.test(s)), G.own.join(" | "));
  for (const seed of [1, 2, 3]) {
    const R = open("silat", seed), mv = other(), got = { known: [], slip: [], fresh: [] }; let k = 0, next = 0, sign = 0, wrong = 0;
    play(R, 60, (t, ev) => { const f = R.f; if (!f.show) return; f.hp = Math.max(f.hp, f.max * 0.7); if (R.H.view().open != null) { sign++; if (f.show.silat !== "slip") wrong++; } if (t < next) return; if (f.show.silat === "slip") { next = t + 0.7; got.slip.push(blow(R, ev, 10, mv())); } else if (f.show.silat === "you" && k++ % 30 === 0) got.fresh.push(blow(R, ev, 10, mv())); });
    alone(R); assert.ok(sign && !wrong); const K = open("silat", seed); let n = 0; play(K, 14, (t, ev) => { if (K.f.show && K.f.show.silat === "you" && n++ % 20 === 0) got.known.push(blow(K, ev)); });
    assert.ok(Math.min(...got.known) < Math.min(...got.fresh) && Math.min(...got.slip) > got.fresh[0], JSON.stringify(got));
  }
});
test("the Si'lat, two of her: the bush keeps still, only she leaves thorns; striking the bush one is told, striking her one isn't", () => {
  for (const right of [false, true]) for (const seed of [1, 2]) {
    const G = open("silat", seed); let was = null, moved = 0, bushMoved = 0, at = 0, twos = 0;
    play(G, right ? 90 : 230, (t, ev) => {
      const f = G.f, s = f.adv; if (!s || !f.show) return; f.hp = f.max * 0.5; const b = G.a.foes.find((o) => o.of === f.id);
      if (s.mode !== "two" || !b) { was = null; if (!right && s.mode === "you" && t > at) { at = t + 1; blow(G, ev, 4); } return; }
      if (was) { moved += far(was.f, f); bushMoved += far(was.b, b); } else twos = t; was = { f: { x: f.x, y: f.y }, b: { x: b.x, y: b.y } };
      if (t > twos + 1.5) blow(G, ev, 4, "ember", right ? f : b);
    });
    assert.ok(moved > 0 && bushMoved < 1, `${moved} ${bushMoved}`); if (right) alone(G); else if (seed === 1) helped(G, { start: false, steps: ["4", "5", "6"] });
  }
});

// ---------- the Ifrit ----------
const vents = (G) => { const s = G.f.adv; return s && s.vents ? readyVents(G.a, s, G.me().x, G.me().y) : []; };
test("the Ifrit: away from the vents one is told; with a vent between you and him it bursts under him, he is open, and one isn't told", () => {
  const G = open("ifrit", 1), hit = blows(G, 1, 0.7); play(G, 170, (t, ev) => { const f = G.f, s = f.adv; if (!s || !s.back) return; if (s.mode === "burns") for (const v of vents(G)) if (far(v, f) < 40) { f.x += (f.x < v.x ? -1 : 1) * 3; } hit(t, ev); }); helped(G);
  let ok = 0; for (const seed of [1, 2, 3, 4]) {
    const R = open("ifrit", seed), got = { burns: [], out: [] }; let at = 0, sign = 0, wrong = 0, outs = 0, was = null;
    play(R, 80, (t, ev) => {
      const f = R.f, s = f.adv; if (!s || !f.show) return; f.hp = Math.max(f.hp, f.max * 0.7); if (R.H.view().open != null) { sign++; if (s.mode !== "out") wrong++; } if (f.show.outAt !== was) { was = f.show.outAt; outs++; }
      if (s.mode === "burns" && s.back) { const v = vents(R).sort((p, q) => far(p, f) - far(q, f))[0]; if (v) { const n = far(v, f) || 1, T = { x: v.x + ((v.x - f.x) / n) * 46, y: v.y + ((v.y - f.y) / n) * 46 }; if (n > 12) go(R, (x, y) => far({ x, y }, T) < 14, T, 0); } }
      if (t > at) { at = t + 0.8; const k = f.show.fire; if (got[k]) got[k].push(blow(R, ev)); }
    });
    assert.ok(sign && !wrong); assert.ok(Math.min(...got.out) > Math.max(...got.burns)); if (outs >= 3 && R.kept.has("found") && !R.steps().length) ok++;
  }
  assert.ok(ok >= 3, `${ok} of 4`);
});
test("the Ifrit's second half: his leap onto a vent puts him out; anywhere else one is told", () => {
  const half = (G) => { const s = G.f.adv; if (!s || !s.back) return false; G.f.hp = G.f.max * 0.45; return !!s.act2; };
  const G = open("ifrit", 1), hit = blows(G, 1, 0.3, 3); play(G, 190, (t, ev) => { if (!half(G)) return; const all = vents(G); go(G, (x, y) => all.every((v) => far(v, { x, y }) > 50)); hit(t, ev); }); helped(G, { start: false, steps: ["4", "5", "6"] });
  let ok = 0; for (const seed of [1, 2, 3, 4]) {
    const R = open("ifrit", seed); let till = 0;
    play(R, 110, () => { if (!half(R)) return; const z = R.a.zones.find((q) => q.move === "fire_leap" && !q.landed); if (z) till = R.a.inst.time + 2.2; if (R.a.inst.time < till) { const p = z || R.f; if (!z || z.t > 0.3) go(R, (x, y) => far({ x, y }, p) > 60, R.me(), 10); return; } const v = vents(R)[0]; if (v && far(v, R.f) > 30) go(R, (x, y) => far({ x, y }, v) < 6, v, 0); });
    if (R.kept.has("found") && R.H.state.good[1] >= 2 && !R.steps().length) ok++; else console.log("ifrit", seed, R.H.state.good, R.keys().join());
  }
  assert.ok(ok >= 3, `${ok} of 4`);
});

// ---------- the Marid ----------
const bolt = (G) => G.a.zones.find((q) => q.move === "marid_bolt" && !q.landed);
/** Behind the rod that is easiest to get behind. */
const behind = (G) => { const f = G.f; for (const r of f.adv.rods.filter((o) => o.state === "up").sort((p, q) => far(p, f) - far(q, f))) { const n = far(r, f) || 1, x = r.x + ((r.x - f.x) / n) * 24, y = r.y + ((r.y - f.y) / n) * 24; if (n > 24 && stands(G, x, y)) { go(G, (u, v) => far({ x: u, y: v }, { x, y }) < 4, { x, y }, 0); return r; } } return null; };
const bare = (G) => go(G, (x, y) => { const f = G.f, n = far({ x, y }, f); return n > 50 && n < 110 && G.f.adv.rods.every((r) => { const u = (x - f.x) / n, v = (y - f.y) / n; return Math.abs((r.x - f.x) * v - (r.y - f.y) * u) > 22 || (r.x - f.x) * u + (r.y - f.y) * v < 0; }); });
test("the Marid: out in the open one is told of the rods; behind one his bolt comes back at him, and one isn't told", () => {
  for (const second of [false, true]) {
    const G = open("marid", 1), hit = blows(G, 1, 0.3, 4); play(G, 210, (t, ev) => { const f = G.f; if (!f.adv || !f.show) return; f.hp = f.max * (second ? 0.45 : 0.9); if (!bolt(G)) bare(G); hit(t, ev); });
    helped(G, second ? { start: false, steps: ["4", "5", "6"] } : {}); assert.ok(!G.own.some((s) => /Get behind another/.test(s)));
    let ok = 0; for (const seed of [1, 2, 3, 4]) {
      const R = open("marid", seed); let was = 0, hp = 0, big = 1e9, one = 0; R.f.x += 0;
      play(R, 90, (t, ev) => { const f = R.f, s = f.adv; if (!s || !f.show) return; if (s.back > was) { if (was) big = Math.min(big, hp - f.hp); was = s.back; } f.hp = f.max * (second && s.back ? 0.45 : 0.9); hp = f.hp; if (!bolt(R)) { const z = R.a.zones.find((q) => q.foe === f.id && !q.landed); if (z) go(R, (x, y) => R.a.zones.every((q) => q.landed || !q.r || Math.hypot(q.x - x, q.y + 4 - y) > q.r + 16)); else behind(R); } if (!one) one = blow(R, ev, 10); });
      if (R.H.state.good[second ? 1 : 0] >= 2 && R.steps().length <= (second ? 1 : 0)) ok++; assert.ok(big > one * 3, `${big} against ${one}`);
    }
    assert.ok(ok >= 3, `${ok} of 4, ${second}`);
  }
});

// ---------- El Testigo ----------
const writing = (G) => G.a.things.find((t) => t.of === G.f.id && t.kind === "stone" && !t.secret && !t.lit);
let clock = Date.now() + 1e9;
/** Reads out what is lit, right or wrong. */
function readOut(G, remembered) { const t = writing(G); place(G, t.x, t.y + 6); if (!AB.openSeal(G.a, t.id).ok) return false; AB.sealAnswer(G.a, { remembered, ms: 2500, uid: "w", word: { uid: "w", text: "w" } }, (clock += 1e7)); AB.closeSeal(G.a); return true; }
test("El Testigo: never read to, one is told where the words are; read to, right or wrong, it listens, and one isn't told", () => {
  for (const second of [false, true]) {
    const G = open("stone_witness", 1), hit = blows(G, 1, 0.3, 4); play(G, 210, (t, ev) => { G.f.hp = G.f.max * (second ? 0.4 : 0.9); hit(t, ev); }); helped(G, second ? { start: false, steps: ["4", "5", "6"] } : {}); assert.ok(!G.own.some((s) => /Go and read them/.test(s)));
    for (const seed of [1, 2, 3]) {
      const R = open("stone_witness", seed); let reads = 0, lit = 0, hands = 0;
      play(R, 90, () => { const f = R.f; if (!f.adv || f.leave || f.adv.bowed) return; if (!second && R.H.state.part) return true; if (second && f.adv.wakeAt != null && !reads) f.hp = f.max * 0.4; if (writing(R) && !R.a.seal && f.show.pose !== "listen" && (!second || writing(R).hand)) { const u = HINTS.stone_witness.use(R.a, f, R.me())[0]; if (u && Math.hypot(u.x - writing(R).x, u.y - writing(R).y) < 2) lit++; if (writing(R).hand) hands++; if (readOut(R, reads % 2 === 0)) reads++; } else if (second && f.show.still && f.show.still.length >= 2 && !writing(R)) go(R, (x, y) => { const d = far({ x, y }, f); return d > 45 && d < 80 && y > f.y; }, f, 46); });
      assert.ok(reads >= 2 && lit >= 2 && R.f.adv.reads === reads, `${reads} ${lit} ${R.f.adv.reads}`); if (second) assert.ok(hands >= 1); alone(R);
    }
  }
});

test("a guardian's first frame, before its own first step has given it anything to remember: no hint row trips over it", () => {
  for (const boss of Object.values(GUARDIANS).map((g) => g.boss)) {
    if (!HINTS[boss]) continue;
    const G = open(boss, 1), was = G.f.adv; G.f.show ||= {}; G.f.adv = undefined;
    assert.doesNotThrow(() => G.H.hear([{ kind: "foe-hit", foe: G.f.id }, { kind: "hit", target: "me", foe: G.f.id, move: "x", dmg: 1 }]), boss);
    G.f.adv = was;
  }
});
