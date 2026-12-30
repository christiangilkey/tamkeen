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

// ---------- the Dokkaebi ----------
test("the Dokkaebi: standing in its arms one is told; treading on its print, out of the ring and at its hat, one isn't", () => {
  const G = open("dokkaebi", 5); play(G, 200, (t, ev) => { const f = G.f, z = G.a.zones.find((q) => q.move === "dokkaebi_grab" && !q.landed); if (!f.adv || !f.adv.mode || f.adv.mode === "rest") go(G, (x, y) => far({ x, y }, f) < 70, f, 50); if (z) go(G, (x, y) => Math.hypot(x - z.x, y - 4 - z.y) < 12, { x: z.x, y: z.y }, 0); f.hp = f.max; }); helped(G); assert.ok(!G.own.some((s) => PLAIN.test(s)));
  let ok = 0; for (const seed of [5, 8, 20]) {
    const R = open("dokkaebi", seed); let trod = 0, tripped = 0, sign = 0;
    play(R, 60, () => {
      const f = R.f, s = f.adv; if (!s || !s.mode || s.mode === "rest") { go(R, (x, y) => far({ x, y }, f) < 80, f, 60); return; } if (s.mode === "race" && R.H.view().open != null) sign++;
      const z = R.a.zones.find((q) => q.foe === f.id && !q.landed), hat = R.a.things.find((q) => q.kind === "magic_hat"), p = (f.show.prints || []).find((q) => q.last && !q.row);
      if (z) go(R, (x, y) => Math.hypot(x - z.x, y - 4 - z.y) > z.r + 16); else if (hat && s.mode === "race" && R.a.inst.time > s.at + 0.6) go(R, (x, y) => far({ x, y }, hat) < 10, hat, 0); else if (s.mode === "hat" && p && R.a.inst.time > s.at + 0.6 && far(p, R.me()) < 60) { place(R, p.x, p.y); trod++; } if (s.mode === "grab" && s.trip) tripped++;
    });
    assert.ok(trod && tripped && sign, `${trod} ${tripped} ${sign}`); if (R.kept.has("found") && !R.steps().length) ok++;
  }
  assert.equal(ok, 3);
});

// ---------- the Kui ----------
test("the Kui: struck by its rings one is told, of the gap or of the jump; in the gap its thunder rolls back and hurts it, and one isn't told", () => {
  const ring = (G) => G.a.zones.find((q) => q.move === "kui_ring"), out = (z, x, y) => { const g = Math.atan2(y - 4 - z.y, x - z.x) - z.gapAt; return Math.abs(Math.atan2(Math.sin(g), Math.cos(g))); };
  for (const jump of [false, true]) {
    const G = open("kui", 5, { jump }), hit = blows(G, 1, 0.8, 4); play(G, 200, (t, ev) => { const f = G.f, z = ring(G); if (far(G.me(), f) > 110) go(G, (x, y) => far({ x, y }, f) < 90 && far({ x, y }, f) > 50, f, 60); if (z && z.gap && out(z, G.me().x, G.me().y) < 1.2) go(G, (x, y) => out(z, x, y) > 1.6 && far({ x, y }, f) < 100 && far({ x, y }, f) > 45, f, 50); hit(t, ev); }); helped(G); assert.ok(!G.own.some((s) => PLAIN.test(s))); assert.match(G.said.find((s) => s.key === "3").text, jump ? /^Jump over the ring!/ : /^One side of each ring is open/);
  }
  let ok = 0; for (const seed of [5, 9, 20]) {
    const R = open("kui", seed); let last = 0, back = null, took = 0, lit = 0;
    play(R, 60, () => { const f = R.f, z = ring(R); if (f.show && f.show.back && f.show.back.at !== back) { back = f.show.back.at; took++; } if (took > 0) last = Math.max(last, f.max - f.hp); if (z && z.gap) { go(R, (x, y) => out(z, x, y) < 0.12 && far({ x, y }, f) > 60 && far({ x, y }, f) < 100, f, 62); for (const u of HINTS.kui.use(R.a, f, R.me())) { lit++; assert.ok(out(z, u.x, u.y) < 0.1); } } else { const w = R.a.zones.find((q) => q.foe === f.id && !q.landed && q.r); if (w) go(R, (x, y) => Math.hypot(x - w.x, y - 4 - w.y) > w.r + 20 && far({ x, y }, f) < 110); else if (far(R.me(), f) > 100) go(R, (x, y) => far({ x, y }, f) < 90, f, 60); } });
    assert.ok(lit); if (took >= 2 && last > 0 && R.kept.has("found") && !R.steps().length) ok++;
  }
  assert.equal(ok, 3);
});

// ---------- the Dahu ----------
test("the Dahu: staying in its ring one is told; out of the ring it falls over and lies open, and one isn't told", () => {
  const G = open("dahu", 5), hit = blows(G, 1, 0.8, 4); play(G, 200, (t, ev) => { if (!G.f.adv || !G.f.adv.mode || G.f.adv.mode === "rest") go(G, (x, y) => far({ x, y }, G.f) < 90, G.f, 60); hit(t, ev); }); helped(G); assert.ok(!G.own.some((s) => PLAIN.test(s)));
  for (const seed of [5, 9, 20]) {
    const R = open("dahu", seed), got = { up: [], down: [] }; let at = 0, sign = 0, wrong = 0;
    play(R, 60, (t, ev) => { const f = R.f, s = f.adv; if (!s || !s.mode || s.mode === "rest") { go(R, (x, y) => far({ x, y }, f) < 90, f, 60); return; } f.hp = Math.max(f.hp, f.max * 0.7); if (R.H.view().open != null) { sign++; if (s.mode !== "down") wrong++; } if (s.mode === "lap" && t > 6) go(R, (x, y) => Math.hypot(x - s.c.x, (y - s.c.y) / 0.8) > s.r + 20, s.c, 80); if (t > at && s.mode !== "wait") { at = t + 0.7; (s.mode === "down" ? got.down : got.up).push(blow(R, ev)); } });
    alone(R); assert.ok(sign && !wrong); assert.ok(Math.min(...got.down) > Math.max(...got.up) * 2);
  }
});

// ---------- the Karkadann ----------
test("the Karkadann: away from the stones one is told; with a stone behind you it runs into it, and that hurts it more than blows do", () => {
  const G = open("karkadann", 5), hit = blows(G, 1, 0.8, 4), stones = (R) => R.a.things.filter((t) => t.kind === "horn_stone" && t.of === R.f.id && t.hits < 2);
  play(G, 200, (t, ev) => { const f = G.f; if (!f.adv || !f.adv.mode || f.adv.mode === "rest") { go(G, (x, y) => far({ x, y }, f) < 80, f, 60); return; } if (f.adv.stones && !G.a.zones.some((z) => z.foe === f.id && !z.landed)) go(G, (x, y) => { const d = far({ x, y }, f); return d > 40 && d < 100 && stones(G).every((q) => { const n = d || 1, u = (x - f.x) / n, v = (y - f.y) / n, al = (q.x - f.x) * u + (q.y - f.y) * v; return al < 0 || Math.abs((q.x - f.x) * v - (q.y - f.y) * u) > 40; }); }, f, 45); hit(t, ev); }); helped(G); assert.ok(!G.own.some((s) => PLAIN.test(s)));
  let ok = 0, fell = 0; for (const seed of [5, 9, 20, 30]) {
    const R = open("karkadann", seed); let till = 0, hp = 0, n = 0, one = 0;
    play(R, 60, (t, ev) => {
      const f = R.f, s = f.adv; if (!s || !s.mode || s.mode === "rest") { go(R, (x, y) => far({ x, y }, f) < 80, f, 60); return; } if ((s.stones || 0) > n) { n = s.stones; if (n > 1) { fell++; assert.ok(hp - f.hp > one * 2 || f.leave, `${hp - f.hp} ${one}`); } } hp = f.hp; if (!stones(R).length) return true;
      const z = R.a.zones.find((q) => q.foe === f.id && !q.landed); if (z) { till = R.a.inst.time + 0.5; if (z.kind === "line") { if (z.t > 0.2) go(R, (x, y) => Math.abs((x - z.x) * z.dy - (y - 4 - z.y) * z.dx) > z.w / 2 + 16); } else go(R, (x, y) => Math.hypot(x - z.x, y - 4 - z.y) > z.r + 20); return; }
      if (R.a.inst.time < till) return; if (!one) one = blow(R, ev, 10);
      for (const q of stones(R).sort((p, o) => far(p, f) - far(o, f))) { const d = far(q, f) || 1, x = q.x + ((f.x - q.x) / d) * 26, y = q.y + ((f.y - q.y) / d) * 26; if (d > 90 && d < 200 && stands(R, x, y)) { go(R, (u, v) => far({ x: u, y: v }, { x, y }) < 5, { x, y }, 0); break; } }
    });
    if (R.kept.has("found") && !R.steps().length) ok++;
  }
  assert.ok(ok >= 3 && fell >= 5, `${ok} of 4, ${fell} stones`);
});

// ---------- the Bluecap ----------
test("the Bluecap: left to fly on one is told; its lamp struck each time it is caught at the last, and one isn't told", () => {
  const G = open("bluecap", 5); play(G, 200, () => { const f = G.f; if (!f.adv || !f.adv.mode || f.adv.mode === "rest") go(G, (x, y) => far({ x, y }, f) < 80, f, 50); }); helped(G); assert.ok(!G.own.some((s) => PLAIN.test(s)));
  for (const seed of [5, 9, 20]) {
    const R = open("bluecap", seed); let at = 0, dark = 0, sign = 0, wrong = 0;
    play(R, 40, (t, ev) => { const f = R.f, s = f.adv; if (!s || !s.mode || s.mode === "rest") { go(R, (x, y) => far({ x, y }, f) < 80, f, 50); return; } f.hp = Math.max(f.hp, f.max * 0.5); if (R.H.view().open != null) { sign++; if (s.mode !== "caught") wrong++; } if (s.mode === "in" && t > at) { at = t + 1.2; const l = R.a.things.find((q) => q.id === s.lamp); assert.ok(l.blue); blow(R, ev, 4); R.next = l; } if (R.next && s.mode === "fly") { if (!R.next.lit) dark++; R.next = null; } });
    alone(R); assert.ok(sign && !wrong && dark >= 3, `${sign} ${wrong} ${dark}`);
  }
});

// ---------- the Berberoka ----------
test("the Berberoka: the fish left lying one is told; run over they fly into its mouth and hurt it, the flood is smaller, and one isn't told", () => {
  const flood = (G) => G.a.zones.find((q) => q.move === "berberoka_flood" && !q.landed), wide = [];
  const G = open("berberoka", 5), hit = blows(G, 1, 0.8, 4); play(G, 200, (t, ev) => { const f = G.f, fish = G.a.things.filter((q) => q.kind === "bait_fish"); if (!f.adv || !f.adv.mode || f.adv.mode === "rest") go(G, (x, y) => far({ x, y }, f) < 90, f, 60); else if (fish.length) go(G, (x, y) => fish.every((q) => far(q, { x, y }) > 26) && far({ x, y }, f) > 60 && far({ x, y }, f) < 120, f, 64); const z = flood(G); if (z) wide.push(z.r); hit(t, ev); }); helped(G); assert.ok(!G.own.some((s) => PLAIN.test(s)));
  for (const seed of [5, 9, 20]) {
    const R = open("berberoka", seed); let fed = 0, hp = 0, less = 1e9;
    play(R, 50, () => { const f = R.f, s = f.adv; if (!s || !s.mode || s.mode === "rest") { go(R, (x, y) => far({ x, y }, f) < 90, f, 60); return; } if (s.took > fed) { assert.ok(f.hp < hp || f.leave); } fed = s.took || 0; f.hp = Math.max(f.hp, f.max * 0.7); hp = f.hp; const z = flood(R), q = R.a.things.find((o) => o.kind === "bait_fish" && !o.fed); if (z) { less = Math.min(less, z.r); go(R, (x, y) => far({ x, y }, f) > z.r + 24, f, 60); } else if (s.mode === "drink" && q && R.a.inst.time > s.at + 1) { const u = HINTS.berberoka.use(R.a, f, R.me())[0]; assert.ok(u && R.a.things.some((o) => o.kind === "bait_fish" && Math.hypot(o.x - u.x, o.y - u.y) < 2)); place(R, u.x, u.y); } });
    alone(R); assert.ok(less < Math.max(...wide), `${less} ${Math.max(...wide)}`);
  }
});

// ---------- the Amphisbaena ----------
test("the Amphisbaena: at its waking head one is told; at the sleeping one it bites itself, and one isn't told", () => {
  const head = (G, way) => { const s = G.f.adv; return { x: s.c.x + Math.cos(s.ang) * 46 * way, y: s.c.y + Math.sin(s.ang) * 39 * way }; }, by = (G, way) => { const h = head(G, way), s = G.f.adv; go(G, (x, y) => far({ x, y }, h) < 26 && far({ x, y }, s.c) > 30 && far({ x, y }, h) + 12 < far({ x, y }, head(G, -way)), h, 4); };
  const G = open("amphisbaena", 5), hit = blows(G, 1, 0.8, 4, { when: () => G.f.adv.mode === "up" && G.f.adv.on === 1 }); play(G, 200, (t, ev) => { const s = G.f.adv; if (!s || !s.mode || s.mode === "rest") { go(G, (x, y) => far({ x, y }, G.f) < 80, G.f, 40); return; } if (s.mode === "up") by(G, 1); hit(t, ev); }); helped(G); assert.ok(!G.own.some((s) => PLAIN.test(s)));
  for (const seed of [5, 9, 20]) {
    const R = open("amphisbaena", seed); let at = 0, bites = 0, bit = null, hp = 0, sign = 0, wrong = 0;
    play(R, 50, (t, ev) => { const f = R.f, s = f.adv; if (!s || !s.mode || s.mode === "rest") { go(R, (x, y) => far({ x, y }, f) < 80, f, 40); return; } if (f.show.bit && f.show.bit.at !== bit) { bit = f.show.bit.at; bites++; assert.ok(f.hp < hp || f.leave); } f.hp = Math.max(f.hp, f.max * 0.6); hp = f.hp; if (R.H.view().open != null) { sign++; if (s.on !== -1) wrong++; } if (s.mode !== "up") return; by(R, -1); if (t > at && s.on === -1) { at = t + 1.5; blow(R, ev, 4); hp = f.hp; } });
    alone(R); assert.ok(bites >= 3 && sign && !wrong, `${bites} ${sign} ${wrong}`);
  }
});
