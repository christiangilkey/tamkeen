// The guardians' fairness floor and the Si'lat who turns into you (prototype adv_boss_ideas; the owner, 2026-12-24).
import { ON } from "./fixtures/boss-alone.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import * as CB from "../../web/js/game/crowdbattle.js";
import * as FM from "../../web/js/game/advfoemoves.js";
import { CHOOSE, FOE_MOVES } from "../../web/js/game/advfoemoves.js";
import { GUARDIANS, IDEA_ROWS } from "../../web/js/game/advfoes.js";
import { FAIR_WARN, warnOf } from "../../web/js/game/advfair.js";
import { silatDrawer } from "../../web/js/game/advboss-silat-draw.js";
import { ECHOES, SILAT, echoOf, known, most } from "../../web/js/game/advboss-silat.js";
import { BOSS_MOVES } from "../../web/js/game/raid.js";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { hiddenAt, seeingOf, shownAt } from "../../web/js/game/advsight.js";
import { flagsFor } from "../../web/js/game/advlore.js";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { MOVES } from "../../web/js/game/data.js";
import { rng } from "../../web/js/game/genome.js";
import { realRules } from "../../tools/game_sim/real-rules.mjs";
import { DT, guardian, tried } from "../../tools/game_sim/walkout.mjs";

const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const areaOf = (area, s, o) => { const rand = rng(s); return AB.newArea({ area, team: fighters(null, wildTeam(rand, 3)), cards: 400, ask, rand, seed: s, auto: false, ...realRules({ jump: false, ...o }), met: (o && o.met) || [] }); };
const me = (a) => a.inst.mine[a.inst.me];
/** The Si'lat awake, the player beside her, `share` of her health left; stepped till she is in `mode`. */
function silat(seed, mode = "you", share = 1, o = {}) {
  const a = areaOf("willow", seed, { bossIdeas: true, ...o }), f = guardian(a);
  a.foes = [f]; f.hp = f.max * share; const said = [];
  for (let i = 0; i < 40 / DT && !(f.adv && f.adv.mode === mode); i++) { for (const c of a.inst.mine) c.hp = c.max; said.push(...AB.step(a, DT)); }
  assert.equal(f.adv.mode, mode); said.push(...AB.step(a, DT)); // (what she says comes with the next moment)
  return { a, f, said };
}
const run = (a, secs, each = () => {}) => { const ev = []; for (let i = 0; i < secs / DT; i++) { for (const c of a.inst.mine) c.hp = c.max; ev.push(...AB.step(a, DT)); if (each(i * DT) === true) break; } return ev; };
const strike = (a, f, dmg = 10) => { const hp = f.hp, ev = []; AB.hurtFoe(a, f, dmg, ev); return hp - f.hp; };

test("no guardian makes the same attack twice running, in any phase", () => {
  for (const [id, g] of Object.entries(GUARDIANS)) {
    if (g.role) continue; // (El Testigo and the new Si'lat choose for themselves)
    const r = rng(7), f = { hp: 100, max: 100 }; let last = null;
    for (let i = 0; i < 600; i++) {
      f.hp = i < 200 ? 100 : i < 400 ? 60 : 20;
      const id2 = CHOOSE.guardian({ f, info: g, api: { rand: r, event() {} } });
      assert.ok(g.moves.includes(id2) || g.phases.some((p) => p.open === id2 || p.moves.includes(id2))); assert.notEqual(id2, last, `${id}: ${id2} twice`); last = id2;
    }
  }
});

test("the one clear spot is always ground you can walk straight to", () => {
  let n = 0;
  for (const area of ["dungeon", "mines"]) for (let s = 1; s <= 6; s++) {
    const a = areaOf(area, s, { bossIdeas: false }), f = guardian(a), seen = new Set(), m = () => me(a);
    a.foes = [f]; a.hazard = null;
    run(a, 60, () => { f.hp = f.max * 0.4; for (const z of a.zones) if (z.kind === "safe" && !seen.has(z.id)) {
      seen.add(z.id); n++;
      const c = { type: m().type, species: m().species }; assert.ok(a.ground.canStand(a.map, z.x, z.y + CB.HIT_UP, c), `${area} ${s}: the spot is ground`);
      const d = Math.hypot(z.x - m().x, z.y + CB.HIT_UP - m().y); for (let k = 0; k < d; k += 4) assert.ok(a.ground.canStand(a.map, m().x + ((z.x - m().x) * k) / d, m().y + ((z.y + CB.HIT_UP - m().y) * k) / d, c), `${area} ${s}: a wall in the way`);
    } });
  }
  assert.ok(n >= 10, `${n} seen`);
});

test("off, nothing of it: today's Si'lat, today's warnings; the raids' rows are never touched", () => {
  assert.equal(ON.adv_boss_ideas, true); assert.equal(ON.adv_fair_warnings, true);
  const a = areaOf("willow", 3, { bossIdeas: false, fairWarn: false }), f = guardian(a); assert.equal(f.guardian, "willow"); a.foes = [f];
  const warns = {}; run(a, 60, () => { for (const z of a.zones) warns[z.move] = z.warn; });
  assert.equal(warns.borrowed_voice, 1); assert.equal(warns.thorn_lash, 1); assert.equal(f.show, undefined);
  for (const id of Object.keys(FAIR_WARN)) {
    const row = [...BOSS_MOVES, ...FOE_MOVES].find((m) => m.id === id); assert.ok(row, id);
    assert.equal(warnOf(row), row.warn || 1); assert.ok(warnOf(row, true) > (row.warn || 1), id);
  }
  const warnIn = (id) => BOSS_MOVES.find((m) => m.id === id).warn; assert.equal(warnIn("thicket_ring"), 1.3); assert.equal(warnIn("flare"), 1.3); assert.ok(!(warnIn("borrowed_voice") > 1));
});

test("off, today's guardians fight as today: none takes a hook of the new fights by having the same name", () => {
  const news = new Set(Object.values(IDEA_ROWS));
  for (const [id, row] of Object.entries(GUARDIANS)) if (!news.has(id)) for (const [table, field] of [["ROLES", "role"], ["TICK", "tick"], ["HURT", "hurt"]]) assert.ok(row[field] || !FM[table][id], `${id} would take ${table}.${id}`);
  for (const area of Object.keys(IDEA_ROWS)) { const a = areaOf(area, 2, { bossIdeas: false }), f = guardian(a); a.foes = [f]; run(a, 6); assert.ok(!f.show, area); }
});

test("the sprouts where she steps are the drawn ones: up, standing, down, never past the picture; painted till it is in", () => {
  const seen = [], paint = []; let img = { width: 120 };
  const ctx = new Proxy({}, { get: (t, k) => (k === "drawImage" ? (...q) => seen.push(q) : k === "fillRect" ? (...q) => paint.push(q) : k in t ? t[k] : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
  const S = silatDrawer({ ctx, twin: null, want: (f) => (f === "boss/silat/sprout.png" ? img : null) }), at = (age) => S.ground({ adv: { foes: [{ show: { now: 10, steps: [{ x: 50, y: 60, at: 10 - age }] } }] } });
  for (const age of [0, 0.1, 1, 4.5, 4.9]) at(age);
  assert.deepEqual(seen.map((q) => q[1] / 24), [0, 1, 2, 3, 4]); assert.deepEqual(seen[2].slice(5), [38, 46, 24, 16]); assert.equal(paint.length, 0);
  S.foe({ x: 50, y: 60, face: 1, show: { silat: "you", t: 0 } }, 0, () => {}); assert.deepEqual(seen.splice(5).map((q) => [q[1] / 24, q[5] + 12, q[6] + 14]), [[2, 35, 64], [2, 65, 64]]); assert.equal(paint.length, 0); // and at her own feet, a clump each side
  img = null; at(1); assert.equal(seen.length, 5); assert.ok(paint.length > 0);
});

test("the longer warnings have a switch of their own; the new fights always have them", () => {
  const warnsOf = (o) => { const a = areaOf("willow", 3, o), f = guardian(a), w = {}; a.foes = [f]; run(a, 60, () => { f.hp = f.max; for (const z of a.zones) w[z.move] = z.warn; }); return [f.guardian, w]; };
  const [g1, w1] = warnsOf({ fairWarn: true, bossIdeas: false }); assert.equal(g1, "willow"); assert.equal(w1.thorn_lash, FAIR_WARN.thorn_lash);
  const [g2, w2] = warnsOf({ bossIdeas: true }); assert.equal(g2, "silat_you"); assert.equal(w2.thorn_lash, FAIR_WARN.thorn_lash);
  const a = areaOf("fort", 3, { bossIdeas: false, fairWarn: false }), f = guardian(a), w = {}; a.foes = [f]; run(a, 60, () => { for (const z of a.zones) w[z.move] = z.warn; }); assert.equal(w.alarm_cone, 1, "a fight that is not new keeps its own");
});

test("on, every guardian's attacks can be walked out of, with no jump", () => {
  for (const area of ["shore", "willow", "ember", "storm", "grotto", "mistmere", "dungeon", "fort", "mines", "archive"]) {
    const out = {};
    for (let s = 1; s <= 3; s++) { const a = areaOf(area, s, { fairWarn: true }), f = guardian(a); tried(a, f, 60, out, { start: s, reach: 142 }); }
    if (process.env.SHOW) console.log(area, out);
    for (const [id, t] of Object.entries(out)) {
      if (!([...BOSS_MOVES, ...FOE_MOVES].find((m) => m.id === id).power > 0)) continue; // (setting out jars hurts nobody)
      assert.ok(t.shut <= Math.max(1, t.n * 0.1), `${area} ${id}: no way out, ${t.shut} of ${t.n}`);
      assert.ok(t.hit <= Math.max(2, t.n * 0.3), `${area} ${id}: struck ${t.hit} of ${t.n}`); // (rolling rings have one narrow way, and few are seen)
    }
  }
});

test("she turns into you, asks no card, and sends back the attack you use most", () => {
  const { a, f, said } = silat(1);
  assert.equal(f.guardian, "silat_you"); assert.ok(said.some((e) => e.kind === "say" && /turns into you/.test(e.text)));
  assert.equal(f.show.silat, "you");
  assert.equal(most(["a", "b", "a", "c"]), "a"); assert.equal(most(["a", "b"]), "b");
  assert.equal(known(["a", "a"]), null); assert.equal(known(["a", "a", "a"]), "a"); assert.equal(known(["a", "b", "a", "b", "a", "b"]), null, "two by turns is enough");
  for (const m of MOVES) if (m.kind === "attack") { const id = echoOf(a.formOf(m.id)); assert.ok(ECHOES.includes(id), m.id); }
  const cone = MOVES.find((m) => a.formOf(m.id) === "cone").id; f.adv.used = [cone, cone, "tackle"]; f.adv.echo = false;
  const moves = []; run(a, 30, () => { for (const z of a.zones) if (z.foe === f.id && !moves.some((q) => q.id === z.id)) moves.push(z); });
  const order = moves.map((z) => z.move).filter((x, i, l) => x !== l[i - 1]);
  assert.ok(order.includes("silat_near"), order.join()); assert.ok(order.every((x) => ["silat_near", "thorn_lash", "bramble_snare"].includes(x)));
  assert.equal(a.inst.quiz, null, "no card");
});

test("the attack she knows does half as much, never nothing; another counts in full; while her face shows, more", () => {
  const { a, f } = silat(2), s = f.adv; a.myLast = { id: "tackle", n: 9 };
  assert.equal(strike(a, f), 10);
  s.used = ["tackle", "tackle", "tackle"]; s.fav = known(s.used); assert.equal(strike(a, f), 10 * SILAT.known);
  a.myLast = { id: "cinder", n: 10 }; assert.equal(strike(a, f), 10);
  s.mode = "slip"; s.until = 1e9; assert.equal(strike(a, f), 10 * SILAT.slip);
  a.myLast = { id: "tackle", n: 11 }; assert.ok(strike(a, f) > 0);
});

test("after sending one back her own face slips out, longer when she missed", () => {
  for (const hit of [false, true]) {
    const { a, f } = silat(3); f.adv.used = ["tackle"]; f.adv.echo = false; let from = 0, to = 0, struck = false;
    run(a, 30, (t) => { const z = a.zones.find((q) => ECHOES.includes(q.move) && !q.landed); if (z && !hit) me(a).grace = 0, Object.assign(me(a), { x: f.x - z.dx * 40 || me(a).x, y: f.y - z.dy * 40 || me(a).y }); if (a.zones.some((q) => ECHOES.includes(q.move) && q.hit)) struck = true;
      if (f.adv.mode === "slip" && !from) from = t; if (from && f.adv.mode !== "slip") { to = t; return true; } });
    assert.ok(from && to, "it slips"); assert.ok(Math.abs(to - from - (struck ? SILAT.slipS : SILAT.slipMissS)) < 0.15, `${to - from} ${struck}`);
  }
});

test("half beaten there are two of you: she steps and leaves thorns, the bush keeps still; nobody waits long", () => {
  let above = 0;
  for (let seed = 1; seed <= 8; seed++) {
    const { a, f, said } = silat(seed, "two", 0.5), b = a.foes.find((o) => o.kind === "silat_bush");
    assert.ok(b, `seed ${seed}`); assert.ok(said.some((e) => e.kind === "say" && /two of you/.test(e.text)));
    assert.ok(Math.hypot(b.x - f.x, b.y - f.y) > 50); for (const o of [b, f]) assert.ok(Math.hypot(o.x - me(a).x, o.y - me(a).y) < 110, "both in sight");
    if (Math.min(b.y, f.y) < me(a).y - 20) above++;
    const at = { x: b.x, y: b.y }, from = f.show.steps.length; let walked = 0, x = f.x, secs = 0;
    AB.input(a, { move: null });
    const view = AB.view(a).adv.foes; assert.equal(view.length, 2); assert.equal(view[0].name, view[1].name); assert.equal(Math.round(view[0].hp), Math.round(view[1].hp));
    run(a, 9, (t) => { if (a.foes.includes(b)) { assert.deepEqual({ x: b.x, y: b.y }, at); walked += Math.abs(f.x - x); x = f.x; } if (f.adv.mode !== "two") { secs = t; return true; } });
    assert.ok(secs > 0 && secs <= SILAT.twoS + 0.2, `${secs}`); assert.ok(walked > 10, "she steps"); assert.ok(f.show.steps.length > 0 && from >= 0);
    assert.ok(!a.foes.some((o) => o.kind === "silat_bush"));
  }
  assert.equal(above, 0, "none high up, where her words are written");
});

test("both of the two stand in plain sight: no tree in front, nothing of the screen's over them", () => {
  let n = 0, alone = 0; // (alone: no room in plain sight that time, so she comes back by herself)
  for (let seed = 1; seed <= 16; seed++) {
    const a = areaOf("willow", seed, { bossIdeas: true }), f = guardian(a); a.foes = [f]; f.hp = f.max * 0.5;
    a.seeing = () => { const m = me(a), x0 = m.x - 125, y0 = m.y - 134; return { x0, y0, x1: x0 + 250, y1: y0 + 220, under: [{ x0, y0, x1: x0 + 250, y1: y0 + 64 }, { x0: x0 + 180, y0, x1: x0 + 250, y1: y0 + 50 }] }; };
    let was = null;
    run(a, 40, () => { const s = f.adv || {}, b = a.foes.find((o) => o.kind === "silat_bush"); if (s.mode !== was) { if (s.mode === "two") { n++; for (const o of [f, b]) { assert.ok(!hiddenAt(a, o.x, o.y), `seed ${seed}: behind something`); assert.ok(shownAt(a, o.x, o.y), `seed ${seed}: off the screen or under it`); } } else if (was === "hide") alone++; was = s.mode; } });
  }
  assert.ok(n >= 16 && (process.env.SHOW && console.log("two of you", n, "alone", alone), alone <= n * 0.4), `${n} times, ${alone} with no room`);
});

test("the whole hint is said once ever; after that only that there are two", () => {
  const first = silat(1, "two", 0.5).said.filter((e) => e.kind === "say" && /two of you/.test(e.text)), again = silat(1, "two", 0.5, { met: ["silat"] }).said.filter((e) => e.kind === "say" && /two of you/.test(e.text));
  assert.match(first[0].text, /shadow/); assert.equal(first[0].taught, "silat"); assert.equal(again[0].text, "There are two of you!"); assert.equal(again[0].taught, undefined);
  assert.deepEqual(flagsFor("met", "silat"), ["met-silat"]);
});

test("finding her is worth far more than the bush, which goes up in a ring you can leave; both do some damage", () => {
  const one = silat(4, "two", 0.5), hit = strike(one.a, one.f); assert.equal(hit, 10 * SILAT.found);
  run(one.a, 0.1); assert.equal(one.f.adv.mode, "slip"); assert.ok(!one.a.foes.some((o) => o.kind === "silat_bush")); assert.equal(strike(one.a, one.f), 10 * SILAT.slip);
  const two = silat(4, "two", 0.5), b = two.a.foes.find((o) => o.kind === "silat_bush"), hp = two.f.hp; AB.hurtFoe(two.a, b, 10, []);
  assert.equal(hp - two.f.hp, 10 * SILAT.bush); AB.hurtFoe(two.a, b, 10, []); assert.equal(hp - two.f.hp, 10 * SILAT.bush, "once");
  run(two.a, 0.1); const z = two.a.zones.find((q) => q.move === "silat_thorns"); assert.ok(z && z.warn >= 1 && !two.a.foes.includes(b)); assert.equal(two.f.adv.mode, "you");
  const burn = silat(5, "two", 0.5); AB.hurtFoe(burn.a, burn.a.foes.find((o) => o.kind === "silat_bush"), 1, [], { burn: true }); run(burn.a, 0.1); assert.equal(burn.f.adv.mode, "two", "a fire on the ground finds nobody out");
});

test("she can fall while there are two of her, and with finishing moves on (adv_finishers) the bush goes as she is worn down", () => {
  const { a, f } = silat(6, "two", 0.5); f.hp = 5; strike(a, f, 10); assert.ok(f.leave > 0); run(a, 0.2); assert.ok(!a.foes.some((o) => o.kind === "silat_bush"));
  const w = silat(6, "two", 0.52, { finish: true }); w.a.paid = { foe: w.f.id, till: 1e9 }; strike(w.a, w.f, w.f.max); run(w.a, 0.2);
  assert.ok(w.f.worn, "worn down"); assert.ok(!w.a.foes.some((o) => o.kind === "silat_bush"));
});

test("while there are two, the aim goes to the one you walk up to, with no tap", () => {
  const { a, f } = silat(4, "two", 0.5), b = a.foes.find((o) => o.kind === "silat_bush"), m = me(a);
  for (const o of [b, f, b]) { a.picked = null; Object.assign(m, { x: o.x + (m.x > o.x ? 20 : -20), y: o.y + 6 }); run(a, 0.1); assert.equal(a.engaged, o.id); }
});

test("the screen tells what the player can see: its window, less the buttons, the map and the message box; and it can always be asked", () => {
  const box = (left, top, width, height, hidden = false) => ({ hidden, offsetWidth: width, getBoundingClientRect: () => ({ left, top, width, height, right: left + width, bottom: top + height }) });
  const s = seeingOf({ x: 100, y: 200, w: 250, h: 200 }, box(20, 60, 500, 400), [box(440, 70, 70, 60), box(20, 400, 50, 50, true), null]);
  assert.deepEqual([s.x0, s.y0, s.x1, s.y1], [100, 200, 350, 400]);
  assert.deepEqual(s.under, [{ x0: 310, y0: 205, x1: 345, y1: 235 }, { x0: 100, y0: 200, x1: 350, y1: 248 }]);
  assert.equal(seeingOf(null, box(0, 0, 1, 1)), null); assert.equal(seeingOf({ x: 0, y: 0, w: 1, h: 1 }, null), null);
  // (it once named the battle's `net`, which the run's display can't reach: every boss that asked froze the game)
  const src = readFileSync(new URL("../../web/js/game/adventure-ui.js", import.meta.url), "utf8"), from = src.indexOf("function makeHud("), hud = src.slice(from, src.indexOf("\n}\n", from)).replace(/\/\/.*$/gm, "");
  assert.equal(spawnSync(process.execPath, ["--check", "--input-type=module"], { input: src }).status, 0, "the file can be read by the browser at all");
  assert.match(hud, /a\.seeing = /); assert.doesNotMatch(hud, /\bnet\b[.\s]/);
});

test("stunned, the Si'lat loses your shape: she turns into you again once she is up", () => {
  const { a, f } = silat(4, "you", 1, { finish: true }); assert.equal(f.show.silat, "you"); a.points = -1e9; a.paid = { foe: f.id, till: 1e9 }; // (a paid blow: advtrick.js)
  for (let k = 0; k < 60 && !f.worn; k++) AB.hurtFoe(a, f, f.max * 0.1, a.fired); assert.ok(f.worn);
  const step = (s, till) => { for (let t = 0; t < s && !till(); t += 1 / 30) { for (const c of a.inst.mine) c.hp = c.max; AB.step(a, 1 / 30); } };
  f.worn.until = a.inst.time; step(2, () => !f.worn && f.upAt == null); assert.equal(f.show.silat, "turn"); assert.ok(f.show.t < 0.1);
  step(3, () => f.show.silat === "you"); assert.equal(f.show.silat, "you"); assert.equal(f.act, null, "no attack out of the turn");
});
