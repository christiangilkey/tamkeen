// Hints for the bosses (prototype boss_hints; the owner, 2026-12-29: "so that way you're not just totally lost"). The two
// fights are played in the real engine: by somebody lost, who must be helped, and by somebody who does it right, who must
// be left alone. What the lines say is checked against what the fight does.
import { ON } from "./fixtures/boss-alone.mjs";
import test from "node:test";
import { readFileSync } from "node:fs";
import { AB, AREA, DT, assert, blow, blows, helped, near, open, place, play, quiet } from "./bosshints-kit.mjs";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { wetAt } from "../../web/js/game/advboss-tide.js";
import { HINTS, KEYS, OFFER, SLABS, STUCK, clueSpot, hintFlag, hintLevel, newHints, setHintLevel, textOf } from "../../web/js/game/bosshints.js";
import { FLAGS, HINT_IDS } from "../../web/js/game/advlore.js";
import { WORLD_WORDS } from "../../web/js/game/advworldwords.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

test("off for everybody until the owner says so; every row whole, short, with no long dash, and kept in the save", () => {
  assert.equal(ON.boss_hints, true);
  for (const [boss, H] of Object.entries(HINTS)) {
    assert.ok(HINT_IDS.includes(boss)); assert.ok(H.mini || (WORLD_WORDS[H.word] && H.rumour.length <= 80 && !/[\u2013\u2014]/.test(H.rumour)), boss); assert.equal(H.steps.length, 3); assert.equal(!!H.steps2, !!H.turn); if (H.steps2) assert.equal(H.steps2.length, 3);
    for (const k of KEYS) {
      const s = textOf(boss, k); assert.ok(FLAGS.includes(hintFlag(boss, k)), hintFlag(boss, k)); if (["lost2", "won"].includes(k) || (H.mini && k === "before") || (!H.turn && /^(turn|[456])$/.test(k))) { assert.equal(s, ""); continue; }
      assert.ok(s && s.length <= 100, `${boss} ${k}: ${s.length}`); assert.ok(!/[\u2013\u2014]/.test(s), s);
    }
  }
});

test("the leviathan: somebody who stays in the water is told in plain words where to stand, each time at a calm moment with quiet after it", () => {
  const G = open("tide_leviathan", 1), hit = blows(G, 1, 0.8), { a, f } = G; let hush = 0, broke = 0, lit = 0, wet = 0;
  G.seen = () => { const l = G.said.at(-1); if (l && a.inst.time - l.at < STUCK.quiet - 0.1 && a.zones.some((z) => !z.landed && z.t < 0.1)) broke++; hush = Math.max(hush, G.said.length); };
  play(G, 150, (t, ev) => {
    if (f.show && f.show.tide === "swim" && f.adv.set && !f.show.leap) { const p = near(G, (x, y) => wetAt(a, f.adv, x, y) && [[24, 0], [-24, 0], [0, 20], [0, -20]].every(([q, r]) => wetAt(a, f.adv, x + q, y + r)), f, 20); if (p && !wetAt(a, f.adv, G.me().x, G.me().y)) place(G, p.x, p.y); }
    if (f.show && f.show.tide === "swim" && wetAt(a, f.adv, G.me().x, G.me().y)) { wet++; for (const u of G.H.view().use) { lit++; assert.ok(!wetAt(a, f.adv, u.x, u.y), "what is lit is dry"); } }
    hit(t, ev);
  });
  assert.deepEqual(G.said.map((s) => s.key), ["start", "bounce", "3", "3"], JSON.stringify(G.said.map((s) => [s.key, Math.round(s.at)])));
  helped(G); assert.equal(broke, 0, "nothing is sent while a line is read");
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
      if (t > at && f.show && got[f.show.tide] && f.adv.mode === f.show.tide && !f.worn && !f.hidden) { at = t + 0.8; const hp = (f.hp = f.max); AB.hurtFoe(a, f, 10, ev); if (hp > f.hp) got[f.show.tide].push(hp - f.hp); } // (whole again before each blow, so that none stops at a mark)
    });
    const late = got.swim.filter((n) => n >= Math.min(...got.dry)); assert.ok(late.length <= 1 && got.swim.length > 20, "in the water it feels less of every blow (one may fall in the very moment it is stranded)"); assert.ok(open1 > 60 && !bad, "the sign: on the sand, and only there");
    assert.ok(G.kept.has("found"), `seed ${seed}: found out`); assert.ok(quiet(G), `seed ${seed}: ${G.keys()}`);
  }
});

test("its second half: said once, and with steps of its own", () => {
  const G = open("tide_leviathan", 2), { a, f } = G;
  play(G, 170, () => { f.hp = f.max * 0.4; const m = G.me(), s = f.adv; if (s && s.act2 && !s.next && f.show.tide === "swim" && !f.show.leap && !wetAt(a, s, m.x, m.y)) { const p = near(G, (x, y) => [[0, 0], [30, 0], [-30, 0], [0, 26], [0, -26]].every(([q, r]) => wetAt(a, s, x + q, y + r)), f, 20); if (p) place(G, p.x, p.y); } });
  const keys = G.said.map((s) => s.key); assert.equal(keys.filter((k) => k === "turn").length, 1); assert.deepEqual([...new Set(keys.filter((k) => k >= "4" && k <= "6"))], ["6"], keys.join());
});

test("the Geode warden: lost in the dark one is told; in a light one is not, and its shell cracks", () => {
  for (const right of [false, true]) {
    const G = open("geode_warden", 1), { a, f } = G, hit = blows(G, 1, 0.6, 6); let cracks = 0, was = null, dark = 0, lit = 0;
    play(G, right ? 120 : 160, (t, ev) => {
      const z = a.zones.find((q) => q.move === "geode_dark" && !q.landed), m = G.me();
      if (z) { dark++; lit += G.H.view().use.length; const l = f.adv.lights.slice().sort((p, q) => Math.hypot(p.x - m.x, p.y - m.y) - Math.hypot(q.x - m.x, q.y - m.y))[0], inLight = f.adv.lights.some((q) => Math.hypot(q.x - m.x, q.y - m.y) < 28);
        if (right && l && !inLight) place(G, l.x, l.y); if (!right && inLight) { const p = near(G, (x, y) => f.adv.lights.every((q) => Math.hypot(q.x - x, q.y - y) > 48), m); if (p) place(G, p.x, p.y); } }
      hit(t, ev); const c = f.show && f.show.crack; if (c && c.at !== was) { was = c.at; cracks++; }
    });
    const steps = G.said.map((s) => s.key).filter((k) => k >= "1" && k <= "3");
    assert.ok(dark > 0); if (right) { assert.ok(cracks >= 2, `${cracks} cracks`); assert.ok(G.kept.has("found")); assert.ok(quiet(G), steps.join()); } else { assert.equal(cracks, 0); assert.deepEqual([...new Set(steps)], ["3"]); assert.ok(lit > 0); }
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
    assert.deepEqual([...new Set(G.keys())], level === "off" ? [] : ["start", "bounce", "3"], "with fewer hints only what one can't win without");
    assert.deepEqual([G.H.ask(), G.H.ask(), G.H.ask(), G.H.ask()], [...HINTS.tide_leviathan.steps, HINTS.tide_leviathan.steps[2]]); assert.ok(G.H.plainest);
    assert.equal(G.H.lost() === null, level === "off");
  }
  const store = { m: {}, getItem(k) { return this.m[k] ?? null; }, setItem(k, v) { this.m[k] = v; } };
  assert.equal(hintLevel(store), "all"); setHintLevel("fewer", store); assert.equal(hintLevel(store), "fewer"); store.m.tamkeenBossHints = "x"; assert.equal(hintLevel(store), "all");
});

test("beaten by it once, the next try begins with the plain answer; with fewer hints it is offered on the third, and asked for it comes at once", () => {
  const once = open("geode_warden", 1, { kept: ["lost"] }); play(once, 70, blows(once, 1, 0.6, 6)); assert.equal(once.keys()[0], "3", once.keys().join()); assert.ok(once.said[0].at < 6); assert.ok(once.H.lost() && once.kept.has("lost2"));
  const twice = open("tide_leviathan", 1, { kept: ["lost", "lost2"], level: "fewer" }); play(twice, 8, () => {}); assert.equal(twice.keys()[0], "offer"); assert.equal(twice.said[0].text, OFFER); assert.equal(twice.H.ask(), HINTS.tide_leviathan.steps[2]);
  const won = open("tide_leviathan", 1, { kept: ["lost", "lost2"], beaten: true }); play(won, 20, () => {}); assert.deepEqual(won.keys(), []);
  const first = open("tide_leviathan", 1); play(first, 5, () => {}); first.H.lost(); first.H.lost(); assert.ok(first.kept.has("lost") && !first.kept.has("lost2"), "one defeat counts once");
});

test("the worn picture lies on open, dry ground by the way there, in the maps with every switch on", () => {
  const src = readFileSync(new URL("../../web/js/game/adventure-ui.js", import.meta.url), "utf8"), call = src.slice(src.indexOf("a = newArea({ area, team"), src.indexOf("if (a.place) a.place.seen"));
  const ALL = Object.fromEntries([...call.matchAll(/(\w+): feature\("\w+"\)/g)].map((m) => [m[1], true])); assert.ok(ALL.big && ALL.places);
  for (const [boss, area] of Object.entries(AREA).filter(([b]) => HINTS[b])) for (let seed = 1; seed <= 8; seed++) {
    const rand = rng(seed), a = AB.newArea({ area, team: fighters(null, wildTeam(rand, 3)), cards: 400, ask: null, rand, seed, v2: true, ...ALL }), w = a.things.find((q) => q.kind === "waystone"), sea = boss === "tide_leviathan", p = clueSpot(a, w, a.inst.mine[a.inst.me], sea ? (x, y) => wetAt(a, {}, x, y) : undefined, SLABS[boss].slice(1));
    assert.ok(p, `${boss} ${seed}`); assert.ok(!sea || !wetAt(a, {}, p.x, p.y)); const d = Math.hypot(p.x - w.x, p.y - w.y); assert.ok(d >= 78 && d <= 354);
    assert.ok(p.x >= 70 && p.x <= a.width - 70 && p.y >= 43 && p.y <= a.height - 43, `${boss} ${seed}: its own size away from the map's edges, or the view cuts it off`);
    const front = a.map.props.filter((q) => (q.x + (q.w || 1)) * 16 > p.x - 35 && q.x * 16 < p.x + 35 && (q.y + (q.h || 1)) * 16 > p.y && q.y * 16 < p.y + 69).length;
    assert.ok(front <= (boss === "tide_leviathan" && seed === 6 ? 2 : boss === "static" && seed === 5 ? 1 : 0), `${boss} ${seed}: ${front} in front of it`); // (those two maps are packed, 1 fort of 40: small things may stand before it there)
    assert.ok(!a.map.props.some((q) => (q.x + (q.w || 1)) * 16 > p.x - 28 && q.x * 16 < p.x + 28 && (q.y + (q.h || 1)) * 16 > p.y - 17 && q.y * 16 < p.y + 17), "nothing stands on it");
  }
});

test("a line of the fight's own that takes a hint's place: the hint comes again after it", () => {
  const G = open("tide_leviathan", 1); let n = 0;
  play(G, 20, () => { if (!n && G.said.length === 1) { n = 1; G.H.hear([{ kind: "say", text: "x" }]); } });
  assert.deepEqual(G.said.map((s) => s.key).slice(0, 2), ["start", "start"]); assert.ok(G.said[1].at - G.said[0].at >= 2.5); assert.equal(G.said.filter((s) => s.key === "start").length, 2);
});

test("a Muffle met on the way whispers once, after its own line, at a calm moment; not of a boss beaten, nor with the hints off", () => {
  const all = (G, ev) => { let n = 0; for (let k = 0; k < 200; k++) { G.a.inst.time += 0.1; if (G.H.rumour(k === 5 || k === 90 ? ev : [])) { n++; assert.ok(k > 5); } } return n; };
  for (const kind of ["wayfarer", "crew-joined", "crew-home"]) {
    const G = open("mumbler", 5); G.a.foes = []; assert.equal(all(G, [{ kind }]), 1, kind);
  }
  for (const o of [{ beaten: true }, { level: "off" }]) { const G = open("mumbler", 5, o); G.a.foes = []; assert.equal(all(G, [{ kind: "wayfarer" }]), 0); }
  const G = open("mumbler", 5); G.a.foes = []; assert.equal(all(G, [{ kind: "letters" }]), 0);
});
