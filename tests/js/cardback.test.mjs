// Once a flashcard has closed the player has their creature back: it walks and attacks again within a second and a half, in
// every boss's fight, for an attack's card and for a thing's (Chris, 2026-12-30, El Testigo: "After I read one of the words
// on there ... I got completely frozen, like unable to move or do any of my attacks for a while"). A tap within the boss's
// round body counted as a tap on him and walked to his middle, where the creature already stood.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as AB from "../../web/js/game/advbattle.js";
import * as LB from "../../web/js/game/livebattle.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import * as PL from "../../web/js/game/bossplaces.js";

const DT = 1 / 30, ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const OPTS = { target: true, finds: true, cardMode: true, jump: true, roles: true, high: true, finish: true, cardMoments: true, bossesNew: true, bossIdeas: true, fairWarn: true, echoes: true, crew: true, levelArt: true, places: true, iceStairs: true, isle: true };
const me = (a) => LB.current(a.inst, "me"), boss = (a) => a.foes.find((f) => f.guardian && !f.leave);
const run = (a, s, each = () => false) => { for (let t = 0; t < s; t += DT) { me(a).hp = me(a).max; const g = boss(a); if (g) g.hp = g.max; AB.step(a, DT); if (each(t)) return t; } return null; };
const fight = (area, seed) => { const a = AB.newArea({ area, team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask, rand: rng(seed + 1), seed, auto: false, roads: () => [{ area: "market" }], run: { v: 1, seed, level: 1, area, seen: [area], cleared: 0, minutes: 0, items: {}, letters: 40 }, ...OPTS }); AB.toBoss(a, { quiet: 1 }); run(a, 14, () => !!boss(a) && !PL.holding(a) && a.inst.time > 6); return a; };
/** What stops a creature for a moment by the fight's own rules is no freeze: a blow that stuns, throws or holds it. */
const held = (a) => { const m = me(a); return m.stun > 0 || m.thrown || m.under || m.air || m.dash || a.jump || PL.holding(a) || a.over; };
/** By taps round it alone, some of them on the boss as the screen counts it: the longest it stays where it stands. */
function back(a, what) {
  const g = boss(a); if (!g) return;
  const m = me(a), size = AB.view(a).adv.foes.find((f) => f.id === g.id).size || 32, from = { x: m.x, y: m.y }, dir = [[1, 0.6], [-1, 0.6], [0, 1], [1, -0.3], [-1, -0.3]]; let k = 0, own = 0, n = 0;
  const went = run(a, 6, () => {
    if (held(a)) { from.x = m.x; from.y = m.y; own = 0; return false; }
    if (n++ % 8 === 0) { const [dx, dy] = dir[k++ % dir.length], p = { x: m.x + dx * 44, y: m.y + dy * 44 }, on = Math.hypot(p.x - g.x, p.y - (g.y - size * 0.45)) < Math.max(26, size * 0.55); AB.input(a, { goTo: p, ...(on ? { focus: g.id } : {}) }); }
    own += DT; return Math.hypot(m.x - from.x, m.y - from.y) > 10;
  });
  assert.ok(went !== null && own <= 1.5, `${what}: walks again (${went === null ? "never" : own.toFixed(1)} s)`);
}
function strikes(a, what) {
  let own = 0, most = 0; const m = me(a), g = boss(a); if (!g) return;
  run(a, 12, () => {
    const mv = !held(a) && a.engaged != null && !g.hidden && AB.view(a).moves.find((x) => x.kind === "attack" && x.ready && x.inRange !== false);
    if (a.inst.quiz || a.inst.aiming || m.charging || m.dash || m.recover > 0) return true;
    if (!mv) { AB.input(a, { goTo: { x: g.x + 12, y: g.y + 20 } }); own = 0; return false; } // (cooling down, or too far off: said on the card)
    AB.input(a, { attack: mv.id }); own += DT; most = Math.max(most, own); return false;
  });
  assert.ok(most <= 1.5, `${what}: attacks again (${most.toFixed(1)} s)`);
  if (a.inst.quiz && a.inst.quiz.card) AB.cardAnswer(a, { remembered: true, ms: 900 });
}

for (const area of AB.AREA_IDS) test(`${area}: after an attack's card, and after a card put away`, () => {
  const a = fight(area, 5), g = boss(a); if (!g) return;
  for (const way of ["answered", "put away"]) {
    const m = me(a); Object.assign(m, { x: g.x + 14, y: g.y + 26 }); run(a, 0.2);
    let open = false; run(a, 10, () => { if (a.inst.quiz && a.inst.quiz.card) return (open = true); if (!held(a) && a.engaged != null) { const mv = AB.view(a).moves.find((x) => x.kind === "attack" && x.ready); if (mv) AB.input(a, { attack: mv.id, heavy: true }); } return false; });
    if (open) { run(a, 0.5); if (way === "answered") AB.cardAnswer(a, { remembered: true, ms: 900 }); else AB.cardCancel(a, { drop: true }); assert.ok(!(a.inst.quiz && a.inst.quiz.card)); }
    back(a, `${area}, ${way}`); strikes(a, `${area}, ${way}`);
  }
});

test("El Testigo: after every stone read, from right in front of him", () => {
  let reads = 0;
  for (const seed of [5, 9]) { const a = fight("wells", seed); for (let i = 0; i < 4; i++) {
    const near = () => { const g = boss(a), m = me(a); if (i > 1) Object.assign(m, { x: g.x + 50, y: g.y + 44 }); };
    let t = null; run(a, 25, () => { near(); return !!(t = a.things.find((q) => q.kind === "stone" && !q.secret && !q.lit && !q.heard)); }); if (!t) break;
    const m = me(a); Object.assign(m, { x: t.x, y: t.y + 16 }); if (!AB.openSeal(a, t.id).ok) continue;
    AB.sealAnswer(a, { remembered: true, word: { text: "x" }, ms: 900 }); run(a, 0.32); AB.closeSeal(a); reads++; const g = boss(a); Object.assign(m, { x: g.x + 10, y: g.y + 24 }); run(a, 0.05);
    back(a, `stone ${i}`); strikes(a, `stone ${i}`);
  } }
  assert.ok(reads >= 4, `${reads} stones read`);
});

for (const area of AB.AREA_IDS) test(`${area}: every tap on the boss from right beside its middle moves the creature`, () => {
  const a = fight(area, 5), g = boss(a); if (!g) return; const m = me(a); let took = 0;
  const size = AB.view(a).adv.foes.find((f) => f.id === g.id).size; if (size < AB.BIG_FOE) return;
  for (const [dx, dy] of [[44, 10], [-44, 10], [30, -30], [-30, -30]]) {
    Object.assign(m, { x: g.x + 6, y: g.y + 8 }); run(a, 0.1); if (held(a)) continue; const p = { x: g.x + dx, y: g.y + dy }; if (!a.ground.canStand(a.map, p.x, p.y, { type: m.type })) continue;
    const from = { x: m.x, y: m.y }; let stopped = false; run(a, 1.5, (t) => { if (held(a)) stopped = true; if (t % 0.4 < DT) AB.input(a, { goTo: p, focus: g.id }); return Math.hypot(m.x - from.x, m.y - from.y) > 14; });
    if (stopped) continue; took++; assert.ok(Math.hypot(m.x - from.x, m.y - from.y) > 14, `${dx},${dy}: ${Math.hypot(m.x - from.x, m.y - from.y).toFixed(0)} px`); assert.equal(a.picked, g.id, "and it is the one aimed at");
  }
  if (area === "wells") assert.ok(took >= 3);
});

test("a tap on him from far off still brings the creature into reach", () => {
  const a = fight("wells", 5), g = boss(a), m = me(a), at = AB.view(a).adv.foes.find((f) => f.id === g.id);
  const far = [[150, 40], [-150, 40], [120, 70]].map(([x, y]) => ({ x: g.x + x, y: g.y + y })).find((p) => a.ground.canStand(a.map, p.x, p.y, { type: m.type })); assert.ok(far);
  Object.assign(m, far); AB.input(a, { goTo: { x: at.x, y: at.y - 60 }, focus: g.id }); run(a, 6, () => Math.hypot(m.x - g.x, m.y - g.y) < 60); assert.ok(Math.hypot(m.x - g.x, m.y - g.y) < 60); assert.equal(a.picked, g.id);
});
test("the screen: a thing to use goes before the foe over it", () => {
  const ui = readFileSync(new URL("../../web/js/game/livebattle-ui.js", import.meta.url), "utf8");
  assert.match(ui, /thing = tapped != null \? thingAt\(target\) : null/); assert.match(ui, /else if \(tapped != null && !thing\)/);
});
test("El Testigo: a tap on the spot straight behind him goes round him, not against him", () => {
  // (the walk on and the push that keeps two creatures apart held each other: it stood pinned on him for four seconds)
  let n = 0;
  for (const seed of [5, 9, 7]) { const a = fight("wells", seed); for (let k = 0; k < 6; k++) for (const R of [64, 80]) {
    const g = boss(a), m = me(a), an = (k * Math.PI) / 3 + 0.3, c = Math.cos(an), s = Math.sin(an) * 0.8, p = { x: g.x + c * R, y: g.y + s * R }, from = { x: g.x - c * 50, y: g.y - s * 50 };
    if (![p, from].every((q) => a.ground.canStand(a.map, q.x, q.y, { type: m.type }))) continue;
    Object.assign(m, from); run(a, 0.1); if (held(a)) { run(a, 2); continue; }
    AB.input(a, { goTo: p }); let own = 0; const there = run(a, 8, () => { if (!held(a)) own += DT; return Math.hypot(m.x - p.x, m.y - p.y) < 16; });
    n++; assert.ok(there !== null && own < 3.5, `seed ${seed}, ${Math.round(c * R)},${Math.round(s * R)}: ${there === null ? "never there" : own.toFixed(1) + " s"}`);
  } }
  assert.ok(n >= 20, `${n} tried`);
});
