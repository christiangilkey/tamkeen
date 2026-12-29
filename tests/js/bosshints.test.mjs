// Hints for the bosses (prototype boss_hints; the owner, 2026-12-29: "so that way you're not just totally lost"). The two
// fights are played in the real engine: by somebody lost, who must be helped, and by somebody who does it right, who must
// be left alone. What the lines say is checked against what the fight does.
import test from "node:test";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import { DT, guardian } from "../../tools/game_sim/walkout.mjs";
import { realRules } from "../../tools/game_sim/real-rules.mjs";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { wetAt } from "../../web/js/game/advboss-tide.js";
import { HINTS, KEYS, STUCK, clueSpot, hintFlag, hintLevel, newHints, setHintLevel, textOf } from "../../web/js/game/bosshints.js";
import { FLAGS, GUARDIAN_IDS } from "../../web/js/game/advlore.js";
import { WORLD_WORDS } from "../../web/js/game/advworldwords.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const AREA = { tide_leviathan: "shore", geode_warden: "grotto" };
function open(boss, seed, opts = {}) {
  const rand = rng(seed), area = AREA[boss];
  const a = AB.newArea({ area, team: fighters(null, wildTeam(rand, 3)), cards: 400, ask, rand, seed, auto: false, ...realRules({ jump: false, bossIdeas: true }), met: [] });
  const f = guardian(a); a.foes = [f]; a.points = -1e9;
  const said = [], kept = new Set();
  const H = newHints(a, boss, { say: (text, key) => said.push({ key, text, at: a.inst.time, calm: !a.zones.some((z) => !z.landed), dry: f.show && f.show.tide }), keep: (k) => kept.add(k), has: (k) => kept.has(k), ...opts });
  return { a, f, H, said, kept, me: () => a.inst.mine[a.inst.me] };
}
function play(G, secs, each) {
  let t = 0;
  for (let i = 0; i < secs / DT; i++, t += DT) {
    for (const c of G.a.inst.mine) if (!G.mortal) c.hp = c.max;
    G.a.points = -1e9; const more = []; each(t, more);
    const ev = [...AB.step(G.a, DT), ...more]; G.H.hear(ev); G.H.tick();
    if (G.seen) G.seen(ev);
  }
}
const place = (G, x, y) => { const m = G.me(); AB.input(G.a, { move: null }); Object.assign(m, { x, y, vx: 0, vy: 0 }); };
const stands = (G, x, y) => G.a.ground.canStand(G.a.map, x, y, { type: G.me().type, species: G.me().species });
/** A blow every `gap` seconds; it never falls below `floor` of its health. */
const blows = (G, gap, floor, n = 8) => { let at = 0; return (t, ev) => { if (t < at || G.f.hidden) return; at = t + gap; AB.hurtFoe(G.a, G.f, n, ev); G.f.hp = Math.max(G.f.hp, G.f.max * floor); }; };
const near = (G, ok, c, from = 10, to = 170) => { for (let r = from; r <= to; r += 6) for (let k = 0; k < 24; k++) { const x = c.x + Math.cos(k * 0.2618) * r, y = c.y + Math.sin(k * 0.2618) * r; if (stands(G, x, y) && ok(x, y)) return { x, y }; } return null; };

test("off for everybody until the owner says so; every row whole, short, with no long dash, and kept in the save", () => {
  assert.equal(PROTOTYPES.boss_hints.released, false);
  for (const [boss, H] of Object.entries(HINTS)) {
    assert.ok(GUARDIAN_IDS.includes(boss)); assert.ok(WORLD_WORDS[H.word], H.word); assert.equal(H.steps.length, 3); assert.equal(H.steps2.length, 3);
    for (const k of KEYS) {
      const s = textOf(boss, k); assert.ok(s && s.length <= 100, `${boss} ${k}: ${s.length}`); assert.ok(!/[\u2013\u2014]/.test(s), s);
      assert.ok(FLAGS.includes(hintFlag(boss, k)), hintFlag(boss, k));
    }
  }
});

test("the leviathan: somebody who stays in the water gets the three steps in turn, each at a calm moment with quiet after it", () => {
  const G = open("tide_leviathan", 1), hit = blows(G, 1, 0.8), { a, f } = G; let hush = 0, broke = 0, lit = 0, wet = 0;
  G.seen = () => { const l = G.said.at(-1); if (l && a.inst.time - l.at < STUCK.quiet - 0.1 && a.zones.some((z) => !z.landed && z.t < 0.1)) broke++; hush = Math.max(hush, G.said.length); };
  play(G, 110, (t, ev) => {
    if (f.show && f.show.tide === "swim" && f.adv.set && !f.show.leap) { const p = near(G, (x, y) => wetAt(a, f.adv, x, y) && [[24, 0], [-24, 0], [0, 20], [0, -20]].every(([q, r]) => wetAt(a, f.adv, x + q, y + r)), f, 20); if (p && !wetAt(a, f.adv, G.me().x, G.me().y)) place(G, p.x, p.y); }
    if (f.show && f.show.tide === "swim" && wetAt(a, f.adv, G.me().x, G.me().y)) { wet++; for (const u of G.H.view().use) { lit++; assert.ok(!wetAt(a, f.adv, u.x, u.y), "what is lit is dry"); } }
    hit(t, ev);
  });
  assert.deepEqual(G.said.map((s) => s.key), ["start", "1", "2", "3"], JSON.stringify(G.said.map((s) => [s.key, Math.round(s.at)])));
  assert.ok(G.said.every((s) => s.calm && s.dry !== "dry")); assert.equal(broke, 0, "nothing is sent while a line is read");
  for (let i = 2; i < 4; i++) assert.ok(G.said[i].at - G.said[i - 1].at >= STUCK.gap);
  assert.ok(wet > 100 && lit > 100, `${lit} lit of ${wet}`); assert.ok(!G.kept.has("found"));
});

test("the leviathan: what the lines say is so, and somebody who does it is left alone", () => {
  for (const seed of [1, 2, 3]) {
    const G = open("tide_leviathan", seed), { a, f } = G, got = { swim: [], dry: [] }; let at = 0, open1 = 0, bad = 0;
    play(G, 80, (t, ev) => {
      const z = a.zones.find((q) => q.move === "lev_leap" && !q.landed), m = G.me();
      if (z && Math.hypot(m.x - z.x, m.y - 14 - z.y) < z.r + 14) { const p = near(G, (x, y) => Math.hypot(x - z.x, y - 14 - z.y) > z.r + 16 && (!f.adv.set || !wetAt(a, f.adv, x, y)), m); if (p) place(G, p.x, p.y); }
      else if (!z && f.show && f.show.tide === "swim" && f.adv.set && wetAt(a, f.adv, m.x, m.y)) { const p = near(G, (x, y) => !wetAt(a, f.adv, x, y), m); if (p) place(G, p.x, p.y); }
      const v = G.H.view(); if (v.open != null) { open1++; if (f.show.tide !== "dry") bad++; }
      if (t > at && f.show && got[f.show.tide]) { at = t + 0.8; const hp = f.hp; AB.hurtFoe(a, f, 10, ev); got[f.show.tide].push(hp - f.hp); f.hp = Math.max(f.hp, f.max * 0.7); }
    });
    assert.ok(Math.max(...got.swim) < Math.min(...got.dry), "in the water it feels less of every blow"); assert.ok(open1 > 60 && !bad, "the sign: on the sand, and only there");
    assert.ok(G.kept.has("found"), `seed ${seed}: found out`); assert.deepEqual(G.said.map((s) => s.key).filter((k) => k > "0" && k < "9"), [], `seed ${seed}: no step needed`);
  }
});

test("its second half: said once, and with steps of its own", () => {
  const G = open("tide_leviathan", 2), { a, f } = G;
  play(G, 100, () => { f.hp = f.max * 0.4; const m = G.me(), s = f.adv; if (s && s.act2 && !s.next && f.show.tide === "swim" && !f.show.leap && !wetAt(a, s, m.x, m.y)) { const p = near(G, (x, y) => [[0, 0], [30, 0], [-30, 0], [0, 26], [0, -26]].every(([q, r]) => wetAt(a, s, x + q, y + r)), f, 20); if (p) place(G, p.x, p.y); } });
  const keys = G.said.map((s) => s.key); assert.equal(keys.filter((k) => k === "turn").length, 1); assert.deepEqual(keys.filter((k) => k >= "4" && k <= "6"), ["4", "5", "6"], keys.join());
});

test("the Geode warden: lost in the dark one is told, step by step; in a light one is not, and its shell cracks", () => {
  for (const right of [false, true]) {
    const G = open("geode_warden", 1), { a, f } = G, hit = blows(G, 1, 0.6, 6); let cracks = 0, was = null, dark = 0, lit = 0;
    play(G, 120, (t, ev) => {
      const z = a.zones.find((q) => q.move === "geode_dark" && !q.landed), m = G.me();
      if (z) { dark++; lit += G.H.view().use.length; const l = f.adv.lights.slice().sort((p, q) => Math.hypot(p.x - m.x, p.y - m.y) - Math.hypot(q.x - m.x, q.y - m.y))[0], inLight = f.adv.lights.some((q) => Math.hypot(q.x - m.x, q.y - m.y) < 28);
        if (right && l && !inLight) place(G, l.x, l.y); if (!right && inLight) { const p = near(G, (x, y) => f.adv.lights.every((q) => Math.hypot(q.x - x, q.y - y) > 48), m); if (p) place(G, p.x, p.y); } }
      hit(t, ev); const c = f.show && f.show.crack; if (c && c.at !== was) { was = c.at; cracks++; }
    });
    const steps = G.said.map((s) => s.key).filter((k) => k >= "1" && k <= "3");
    assert.ok(dark > 0); if (right) { assert.ok(cracks >= 2, `${cracks} cracks`); assert.ok(G.kept.has("found")); assert.ok(steps.length <= 1, steps.join()); } else { assert.equal(cracks, 0); assert.deepEqual(steps, ["1", "2", "3"]); assert.ok(lit > 0); }
    assert.ok(G.said.every((s) => s.calm));
  }
});

test("the Geode warden's second half: two blows as it curls round a light, and only then the sign", () => {
  const G = open("geode_warden", 2), { a, f } = G; let curls = 0, sign = 0, wrong = 0, knocked = 0, hits = 0, at = 0, was = "", left = 0;
  play(G, 90, (t, ev) => {
    if (!f.show) return; if (t < 12) { f.hp = f.max * 0.6; return; } f.hp = Math.max(1, Math.min(f.hp, f.max * 0.45));
    const c = f.show.geode === "curls"; if (c && was !== "curls") { curls++; hits = 0; left = f.show.left; }
    if (!c && was === "curls" && hits === 2 && f.show.left === left - 1) knocked++;
    was = f.show.geode; if (G.H.view().open != null) { sign++; if (!c) wrong++; }
    if (c && hits < 2 && t > at) { at = t + 0.5; hits++; AB.hurtFoe(a, f, 1, ev); }
  });
  assert.ok(curls > 0 && sign > 0 && !wrong); assert.ok(knocked > 0, `${knocked} of ${curls}`);
});

test("fewer: no step by itself; off: nothing at all; asked for, each is plainer than the last", () => {
  for (const level of ["fewer", "off"]) {
    const G = open("tide_leviathan", 1, { level }), hit = blows(G, 0.5, 0.8); play(G, 60, hit);
    assert.deepEqual(G.said.map((s) => s.key), level === "off" ? [] : ["start"]);
    assert.deepEqual([G.H.ask(), G.H.ask(), G.H.ask(), G.H.ask()], [...HINTS.tide_leviathan.steps, HINTS.tide_leviathan.steps[2]]); assert.ok(G.H.plainest);
    assert.equal(G.H.lost() === null, level === "off");
  }
  const store = { m: {}, getItem(k) { return this.m[k] ?? null; }, setItem(k, v) { this.m[k] = v; } };
  assert.equal(hintLevel(store), "all"); setHintLevel("fewer", store); assert.equal(hintLevel(store), "fewer"); store.m.tamkeenBossHints = "x"; assert.equal(hintLevel(store), "all");
});

test("the worn picture lies on open, dry ground by the way there, in the maps with every switch on", () => {
  const src = readFileSync(new URL("../../web/js/game/adventure-ui.js", import.meta.url), "utf8"), call = src.slice(src.indexOf("a = newArea({ area, team"), src.indexOf("if (a.place) a.place.seen"));
  const ALL = Object.fromEntries([...call.matchAll(/(\w+): feature\("\w+"\)/g)].map((m) => [m[1], true])); assert.ok(ALL.big && ALL.places);
  for (const [boss, area] of Object.entries(AREA)) for (let seed = 1; seed <= 8; seed++) {
    const rand = rng(seed), a = AB.newArea({ area, team: fighters(null, wildTeam(rand, 3)), cards: 400, ask: null, rand, seed, v2: true, ...ALL }), w = a.things.find((q) => q.kind === "waystone"), p = clueSpot(a, w, a.inst.mine[a.inst.me], (x, y) => wetAt(a, {}, x, y));
    assert.ok(p, `${boss} ${seed}`); assert.ok(!wetAt(a, {}, p.x, p.y)); const d = Math.hypot(p.x - w.x, p.y - w.y); assert.ok(d >= 78 && d <= 194);
    assert.ok(!a.map.props.some((q) => (q.x + (q.w || 1)) * 16 > p.x - 18 && q.x * 16 < p.x + 18 && (q.y + (q.h || 1)) * 16 > p.y - 11 && q.y * 16 < p.y + 11), "nothing stands on it");
  }
});

test("a line of the fight's own that takes a hint's place: the hint comes again after it", () => {
  const G = open("tide_leviathan", 1); let n = 0;
  play(G, 20, () => { if (!n && G.said.length === 1) { n = 1; G.H.hear([{ kind: "say", text: "x" }]); } });
  assert.deepEqual(G.said.map((s) => s.key).slice(0, 2), ["start", "start"]); assert.ok(G.said[1].at - G.said[0].at >= 2.5); assert.equal(G.said.filter((s) => s.key === "start").length, 2);
});
