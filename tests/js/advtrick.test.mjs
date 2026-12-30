// A boss needs its trick (web/js/game/advtrick.js; Chris, 2026-12-30: "all I did is I just mashed buttons until I killed
// them"): without it down to the mark, never past it; it says so; the trick is always on offer; no flashcard for a blow
// that bounces off. Run with: node --test tests/js/advtrick.test.mjs
import { test } from "node:test";
import { lineOf } from "../../web/js/game/advcombat.js";
import { ASKS, newMark, shutNow, stops } from "../../web/js/game/advtrick.js";
import { GUARDIANS } from "../../web/js/game/advfoes.js";
import { GUARDIAN_HINTS } from "../../web/js/game/bosshints-rows.js";
import { PIECES } from "../../web/js/game/advboss-static.js";
import { MINI_HINTS } from "../../web/js/game/bosshints-minis.js";
import { readyVents } from "../../web/js/game/advboss-ifrit.js";
import { AB, DT, assert, blow, far, go, open, play } from "./bosshints-kit.mjs";

const rowOf = (f) => GUARDIANS[f.guardian];
test("each of them has its words, short enough for the screen, and a test of its own for a blow without the trick", () => {
  assert.equal(Object.keys(ASKS).length, 19, "every boss shows what to use");
  for (const [id, A] of Object.entries(ASKS).filter(([, q]) => q.need)) {
    for (const k of ["float", "bounce", "now"]) assert.ok(A[k] || k === "bounce", `${id} ${k}`);
    assert.ok(A.float.length <= 30 && (A.bounce || "").length <= 60 && A.now.length <= 40, id); assert.ok(!/—/.test(A.float + A.bounce + A.now));
    if (GUARDIAN_HINTS[id]) assert.equal(typeof GUARDIAN_HINTS[id].weak, "function");
  }
});

test("every one of them: blows without its trick stop at the mark, say so and cost no flashcard; with it the next one stuns, and the next mark asks for it again", () => {
  for (const [id, A] of Object.entries(ASKS).filter(([b, q]) => q.need && GUARDIAN_HINTS[b])) {
    const G = open(id, 1, { finish: true }), { a, f } = G, row = rowOf(f), got = []; let held = 0, stunned = false;
    play(G, 45, () => {
      if (!f.adv || !f.show || f.hidden || f.under || f.worn || stunned) return stunned; const m = G.me();
      if (id === "mumbler" && f.adv.ear) Object.assign(m, { x: f.adv.ear.x, y: f.adv.ear.y }); // (right where it listens)
      if (!stops(a, f, row, m)) { if (A.deeds) { stunned = true; return true; } if (id === "static" && f.hp > f.max * 0.9) blow(G, [], 1); return; } // (Static: till the piece on this side is off. Deeds: its trick has worked by itself, as the fight shows it)
      const e = []; AB.hurtFoe(a, f, f.max * 0.4, e); held++; got.push(...e); a.engaged = f.id; a.chosen = a.chosen || {}; assert.equal(f.worn || null, null, `${id}: worn without its trick`);
      if (held > 2) assert.equal(a.inst.cardFor("tackle", true), "free", `${id}: no flashcard for a blow that bounces`);
    });
    assert.ok(held > 5, `${id}: ${held}`); assert.ok(f.hp >= lineOf(f, row), id); assert.ok(got.some((e) => e.kind === "foe-weak" && e.mark), id);
    if (!A.deeds || f.worn || f.leave) continue;
    if (stops(a, f, row, G.me())) continue; f.hidden = f.under = false; AB.hurtFoe(a, f, f.max * 2, []); assert.ok(f.worn, `${id}: its trick, then a blow`); f.worn = false; assert.ok(stops(a, f, row, G.me()), `${id}: and once more for the next mark`);
  }
});

test("the Ifrit: any number of blows while he burns stop at the mark, and say so; one blow while he is out stuns him", () => {
  const G = open("ifrit", 1, { finish: true }), { a, f } = G, got = []; let burns = 0, seen = 0;
  play(G, 30, (t, ev) => { if (G.H.view().point) seen++; if (!f.adv || !f.adv.back || f.show.fire !== "burns") return; for (const v of readyVents(a, f.adv, f.x, f.y)) if (far(v, f) < 30) { f.x += (f.x < v.x ? -1 : 1) * 4; } burns++; const e = []; AB.hurtFoe(a, f, f.max * 0.4, e); got.push(...e); ev.push(...e); });
  assert.ok(burns > 100); assert.equal(f.worn || null, null); assert.equal(f.hp, lineOf(f, rowOf(f)) + 1);
  assert.ok(shutNow(a, f, rowOf(f), G.me(), lineOf(f, rowOf(f)))); assert.ok(AB.view(a).adv.foes.find((q) => q.id === f.id).fin.shut || a.engaged !== f.id);
  assert.ok(got.some((e) => e.kind === "foe-weak" && !e.mark) && got.filter((e) => e.kind === "foe-weak" && e.mark).length > 50);
  assert.ok(G.said.some((s) => s.key === "bounce")); assert.ok(seen * DT > 1.5 && seen * DT < 9, `the arrow, briefly: ${seen * DT}`);
  a.engaged = f.id; a.chosen = a.chosen || {}; assert.equal(a.inst.cardFor("tackle", true), "free", "a held attack that would bounce asks no flashcard");
  f.adv.mode = "out"; f.adv.at = a.inst.time; f.show.fire = "out"; assert.equal(a.inst.cardFor("tackle", true), "card");
  AB.hurtFoe(a, f, f.max * 0.05, []); assert.ok(f.worn, "stunned"); assert.equal(a.inst.cardFor("tackle", false), "finish");
});

test("the Ifrit: a vent is ready within 8 s, all through the fight, however often they burst; and they go with him", () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const G = open("ifrit", seed, { finish: true }), { a, f } = G; let dry = 0, worst = 0, n = 0;
    play(G, 150, (t) => {
      if (!f.adv || !f.adv.back) return; if (t > 60) { f.hp = Math.min(f.hp, f.max * 0.45); }
      const v = readyVents(a, f.adv, f.x, f.y); dry = v.length ? 0 : dry + DT; worst = Math.max(worst, dry);
      const now = readyVents(a, f.adv, G.me().x, G.me().y)[0]; if (now && f.adv.mode === "burns") { go(G, (x, y) => far({ x, y }, now) < 10, now, 0); if (!now.telling && far(now, f) > 30 && n < 400) { n++; f.x = now.x; f.y = now.y; } }
    });
    assert.ok(worst < 8, `seed ${seed}: ${worst.toFixed(1)} s without a vent`);
    const of = () => a.hazard.parts.vents.list.filter((v) => v.boss).length; assert.ok(of() >= 3);
    f.brk = 3; f.adv.mode = "out"; f.show.fire = "out"; f.adv.at = a.inst.time; AB.hurtFoe(a, f, f.max * 2, []); assert.ok(of() >= 3, "stunned for the last time he may still get his breath back");
  }
});

test("the Static: past the mark only from the side of the loosest piece, which is lit, and is the one away from you", () => {
  const G = open("static", 2, { finish: true }), { a, f } = G, row = rowOf(f), D = [];
  play(G, 6, () => f.adv && f.adv.mode === "whole" && f.adv.lit);
  const m = G.me(), at = (id) => { const p = PIECES.find((q) => q.id === id); return { x: f.x + Math.cos(p.at) * 40, y: f.y + Math.sin(p.at) * 40 }; };
  f.hp = lineOf(f, row) + 1; for (const p of f.adv.on) D.push([p.id, stops(a, f, row, { ...m, ...at(p.id) })]);
  assert.deepEqual(D.filter(([, shut]) => !shut).map(([id]) => id), [f.adv.lit]);
});

test("the Si'lat: the attack she has copied bounces off at the mark, any other counts while her face shows", () => {
  const G = open("silat", 2, { finish: true }), { a, f } = G, row = rowOf(f), m = G.me();
  play(G, 4, () => !!(f.adv && f.show)); f.hp = lineOf(f, row) + 1; f.show.silat = "slip"; f.adv.fav = "tackle";
  assert.ok(stops(a, f, row, m, "tackle")); assert.ok(!stops(a, f, row, m, "ember")); f.show.silat = "you"; assert.ok(stops(a, f, row, m, "ember"));
});

test("the Geode warden: worn down to the mark, its dark comes again within 8 s and there is a light to stand in; standing there opens it", () => {
  const G = open("geode_warden", 2, { finish: true }), { a, f } = G; let gap = 0, worst = 0, opened = 0;
  play(G, 60, (t) => {
    if (t < 4 || !f.adv) return; f.hp = lineOf(f, rowOf(f)) + 1; f.adv.atMark ??= a.inst.time; f.worn = false;
    const z = a.zones.find((q) => q.foe === f.id && q.move === "geode_dark" && !q.landed); gap = z ? 0 : gap + DT; if (t > 12) worst = Math.max(worst, gap);
    if (z && z.spots.length) Object.assign(G.me(), { x: z.spots[0].x, y: z.spots[0].y + 14 }); if ((f.adv.darks || 0) > opened) opened = f.adv.darks;
  });
  assert.ok(worst < 8, `${worst.toFixed(1)} s without the dark`); assert.ok(opened >= 3, `${opened}`);
});

test("the mini bosses: a blow without the trick bounces at the mark, and after 6 s there goes through all the same; not Kui", () => {
  for (const id of Object.keys(MINI_HINTS)) {
    const f = { hp: 1, max: 100, kind: id, adv: { atMark: 5, lamps: [], heads: [] }, show: {} }, a = { finish: true, inst: { time: 8 }, foes: [f], things: [], myLast: null }, m = { x: 0, y: 0 }, shut = () => stops(a, f, { mini: true, id }, m);
    if (id === "kui") { assert.ok(!shut(), id); continue; }
    assert.ok(shut(), id); a.inst.time = 11.5; assert.ok(!shut(), `${id}: after 6 s`);
  }
  const f = { hp: 1, max: 100, kind: "dokkaebi", adv: { hats: 1 }, show: {} }, a = { finish: true, inst: { time: 8 } }, no = () => stops(a, f, { mini: true, id: "dokkaebi" }, { x: 0, y: 0 });
  assert.ok(!no(), "a hat taken"); newMark(f, { mini: true, id: "dokkaebi" }); assert.ok(no(), "the next mark asks for another");
});
