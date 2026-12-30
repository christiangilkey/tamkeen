// The Adventure update's pieces working together (the owner, 2026-12-23; the branches joined on 2026-12-24): a mini
// boss's key opens its place, a finishing move beats a mini boss, El Testigo loses a limb at each opening, and nothing
// that points at hidden things points at a boss's belongings. Each piece's own tests are in its own file.
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import * as A from "../../web/js/game/adventure.js";
import * as CW from "../../web/js/game/advcrew.js";
import * as LB from "../../web/js/game/livebattle.js";
import * as LK from "../../web/js/game/advlocks.js";
import * as MB from "../../web/js/game/advminiboss.js";
import { FIN, bossBlows, cardsOf } from "../../web/js/game/advcombat.js";
import { FOES } from "../../web/js/game/advfoes.js";
import { FOE_MOVES } from "../../web/js/game/advfoemoves.js";
import { warnsOwn } from "../../web/js/game/advfoefx.js";
import { onlyThere, WITNESS_TUNE } from "../../web/js/game/advboss-moves.js";
import { HIT_UP } from "../../web/js/game/crowdbattle.js";
import { moveById } from "../../web/js/game/data.js";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { AREA_SWITCHES, realRules } from "../../tools/game_sim/real-rules.mjs";

const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const NEW = ["finish", "combos", "moveUps", "cardMoments", "foesNew", "bossesNew", "minibosses", "keys", "crew", "big", "secrets2", "shops"];
const ALL = Object.fromEntries(NEW.map((k) => [k, true]));
const area = (id, seed, opts = {}, run = null) => { const rand = rng(seed); return AB.newArea({ area: id, team: fighters(null, wildTeam(rand, 3)), cards: 400, ask, rand, seed, auto: false, run, ...realRules({ ...ALL, ...opts }) }); };
const me = (a) => a.inst.mine[a.inst.me];
const D = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const step = (a, s, each = null) => { const ev = []; for (let t = 0; t < s && !a.over; t += 1 / 30) { for (const m of a.inst.mine) m.hp = m.max; if (each) each(); ev.push(...AB.step(a, 1 / 30)); const n = AB.nearThing(a); if (n && n.kind === "secret" && !n.info) ev.push(...AB.pressSecret(a, n.key)); } return ev; }; // (its button pressed where it has one: prototype secret_buttons)
const strike = (a) => me(a).moves.find((id) => moveById(id).kind === "attack");
const alone = (a, f = null) => { a.foes = f ? [f] : []; a.points = -1e9; return a; };
/** A finishing move on a worn-down foe, by its button and its cards: what happened. */
function finish(a, f) {
  let cards = 0;
  const all = [];
  while (cards < 9 && !(cards && !f.worn)) { // (a press and a card for every blow)
    Object.assign(me(a), { x: f.x - 40, y: f.y }); a.engaged = f.id;
    AB.input(a, { attack: strike(a) });
    const ev = AB.step(a, 1 / 60);
    assert.ok(ev.some((e) => e.kind === "card-open" && e.finish), `${f.kind}: the attack button is the finishing move`);
    AB.cardAnswer(a, { remembered: cards % 2 === 0, ms: 2500 }); cards++;
    assert.equal(a.inst.quiz, null, "one press, one card");
    all.push(...step(a, 0.6));
  }
  all.push(...step(a, 0.6));
  return { cards, ev: all };
}
/** The mini boss of an area beaten the way a player does it: woken, worn down, finished. Returns what happened. */
function beatMini(a, id) {
  const f = a.foes.find((x) => x.kind === id);
  assert.ok(f, `${id} is there`);
  alone(a, f);
  let woke = 0;
  for (let i = 0; i < 400 && !f.worn; i++) { // (each has its own trick; hit it whenever it can be hit)
    if (!f.hidden) { Object.assign(me(a), { x: f.x + (i % 2 ? 40 : -40), y: f.y }); AB.hurtFoe(a, f, f.max * 0.4, []); }
    step(a, 0.2, () => { f.nextAt = 1e9; }); woke++;
  }
  assert.ok(f.worn, `${id} can be worn down (${woke})`);
  assert.ok(!f.leave, `${id} never falls to a free attack`);
  return { f, ...finish(a, f) };
}

test("the pieces are all off for players, and chain effects never go live without the finishing moves", () => {
  for (const id of new Set(NEW.map((k) => AREA_SWITCHES[k]))) assert.equal(ON[id], true, id);
  assert.ok(!PROTOTYPES.adv_combos.released || PROTOTYPES.adv_finishers.released); // (without them a Blaze could beat a foe nobody answered a card for)
  assert.ok(!PROTOTYPES.adv_card_moments.released || PROTOTYPES.adv_finishers.released); // (a held attack that asks a card has no place where every attack already does)
  assert.equal(AREA_SWITCHES.keys, AREA_SWITCHES.minibosses);
});

test("every mini boss: beaten by a finishing move of its own two cards, it leaves its key, and the key opens a place in that same area", () => {
  for (const m of Object.values(MB.MINIBOSSES)) for (const id of [m.area, ...(m.also || []).filter((x) => x !== "canyon")]) {
    let a = null;
    for (const seed of [3, 4, 5, 6]) { a = area(id, seed); if (a.foes.some((f) => f.kind === m.id)) break; }
    const place = a.things.find((t) => (id === "wells" ? t.kind === "feather_door" : LK.LOCK_KINDS[t.kind] && t.key === m.drops));
    assert.ok(place && !place.open, `${m.id} in ${id}: its place stands there, shut`);
    if (place.kind === "bowl_mat") a.run.items = { ...a.run.items, thorn_vest: 1 }; // (they swap: something to give)
    const at = () => Object.assign(me(a), place.kind === "feather_door" ? { x: place.x - 8, y: place.y + HIT_UP } : { x: place.x, y: place.y + 14 + HIT_UP });
    assert.ok(!MB.hasKey(a.run, m.drops));
    const got = beatMini(a, m.id);
    assert.equal(got.cards, cardsOf(got.f, FOES[m.id]), m.id);
    assert.equal(got.cards, 2, `${m.id}: a mini boss's two cards`);
    assert.deepEqual(got.ev.filter((e) => e.kind === "key").map((e) => e.key), [m.drops]);
    assert.ok(MB.hasKey(a.run, m.drops));
    alone(a);
    const ev = step(a, 1, at);
    assert.ok(place.open, `${m.id} in ${id}: the key opens ${place.kind}`);
    assert.ok([...got.ev, ...ev].some((e) => e.kind === "secret"));
  }
});

test("no key, no way in: standing at each place opens nothing", () => {
  for (const [key, l] of Object.entries(LK.LOCKS)) {
    const a = alone(area(l.area, 5)), t = a.things.find((x) => x.key === key);
    step(a, 1, () => Object.assign(me(a), { x: t.x, y: t.y + 14 + HIT_UP }));
    assert.ok(!t.open, key);
  }
});

test("a key won in one area is still held after the Waystone and a saved and opened run, and opens the later place", () => {
  const a = area("mines", 4);
  beatMini(a, "bluecap");
  let run = A.areaDone(A.newRun({ seed: 4, first: "shore" }), AB.result(a));
  run = A.cleanRun(JSON.parse(JSON.stringify(run)));
  assert.ok(MB.hasKey(run, "blue_lantern") && LK.holdsKey(run, "blue_lantern"));
  const b = area("grotto", 6, {}, run), t = b.things.find((x) => x.kind === "lamp_door");
  assert.ok(!b.foes.some((f) => f.kind === "bluecap"), "beaten once a run");
  alone(b); step(b, 1, () => Object.assign(me(b), { x: t.x, y: t.y + 14 + HIT_UP }));
  assert.ok(t.open);
});

test("Cíbola: the Alicanto keeps to its own cave, its gold flecks lead to the cave's mouth, and it never leaves by the stairs", () => {
  for (const seed of [1, 2, 3, 4]) {
    const a = area("wells", seed), f = a.foes.find((x) => x.kind === "alicanto"), nest = a.map.minibossSpot, mouth = a.map.links.find((l) => l.name === "roost").up;
    assert.ok(f && D(f, nest) < 2, `${seed}`);
    const flecks = a.things.filter((t) => t.kind === "gold_fleck");
    assert.ok(flecks.length >= 2 && Math.min(...flecks.map((t) => D(t, mouth))) < 60 && flecks.every((t) => D(t, mouth) < 340), `${seed}: by the cave's mouth`);
    alone(a, f); f.state = "chase";
    const door = a.map.links.find((l) => l.name === "roost").down;
    step(a, 3, () => Object.assign(me(a), { x: door.x, y: door.y })); // (out by the way in)
    assert.ok(!f.follow && D(f, nest) < 200);
  }
});

test("El Testigo: asleep in the court from the start, worn down four times; each opening folds a limb, the last one beats him", () => {
  const a = alone(area("wells", 5)), s = a.things.find((t) => t.kind === "sleeping_boss"), w = a.things.find((t) => t.kind === "waystone");
  assert.ok(D(s, a.map.bossSpot) < 2);
  Object.assign(me(a), { x: w.x, y: w.y + 16 });
  assert.ok(AB.openSeal(a, w.id).ok);
  for (let i = 0; i < 40 && a.phase === "explore"; i++) AB.sealAnswer(a, { ms: 2000, uid: "c" + i }, 1e12 + i * 5000);
  AB.closeSeal(a);
  const g = a.foes.find((f) => f.guardian);
  assert.equal(g.guardian, "witness");
  step(a, WITNESS_TUNE.wakeS + 0.3, () => { g.nextAt = 1e9; });
  let all = 0;
  for (let k = 0; k < 4; k++) {
    assert.ok(!g.leave, `standing before opening ${k + 1}`);
    a.paid = { foe: g.id, till: 1e9 }; AB.hurtFoe(a, g, 1e9, []);
    step(a, 0.5, () => { g.nextAt = 1e9; });
    assert.equal(g.show.pose, "down", `opening ${k + 1}: down on its bad limb`);
    assert.ok(!a.zones.some((z) => z.foe === g.id && !z.landed), "and attacks nothing");
    const got = finish(a, g); all += got.cards;
    step(a, 0.4, () => { g.nextAt = 1e9; });
    if (k < 3) assert.equal(g.show.still.length, k + 1, `a limb has folded after opening ${k + 1}`);
  }
  assert.equal(all, bossBlows()); // (three openings of one card, the last of four)
  assert.equal(a.phase, "cleared");
});

test("a mini boss worn down in the middle of a leap comes down, and is itself again when it gets its breath back", () => {
  const a = area("storm", 5), f = a.foes.find((x) => x.kind === "kui"); alone(a, f);
  Object.assign(me(a), { x: f.x + 60, y: f.y }); AB.hurtFoe(a, f, 1, []);
  let up = false;
  for (let i = 0; i < 900 && !up; i++) { step(a, 1 / 30, () => Object.assign(me(a), { x: f.x + 60, y: f.y })); up = f.show.air > 0.1; }
  assert.ok(up, "it leaps");
  AB.hurtFoe(a, f, 1e9, []); step(a, 0.2);
  assert.ok(f.worn && f.show.air < 0 && f.show.pose === "wobble");
  step(a, 11, () => Object.assign(me(a), { x: f.x + 60, y: f.y }));
  assert.ok(!f.worn && !f.sagged);
});

test("the Kui's ring draws its own warning: nothing in the fight's own state says so, and no other move does", () => {
  assert.deepEqual(FOE_MOVES.filter((m) => warnsOwn(m.id)).map((m) => m.id), ["kui_ring"]);
});

test("what belongs to a boss is no secret to point at: Siraj's lantern and Jamshid's cup leave it alone", () => {
  for (const id of ["wells", "storm", "mistmere"]) {
    const a = area(id, 5), own = a.things.filter((t) => t.secret && onlyThere(t));
    assert.ok(own.length, id);
    a.crew = [{ ...(a.crew[0] || {}), kind: "siraj", x: 0, y: 0, winded: 0, state: "walk", t: 0 }];
    for (const t of own) { Object.assign(a.crew[0], { x: t.x, y: t.y }); assert.ok(!CW.view(a).glints.some((g) => g.x === t.x && g.y === t.y), `${id} ${t.kind}`); }
  }
});

test("everything on, in every area: it starts, plays ten seconds and ends in a result that saves", () => {
  for (const id of ["shore", "willow", "wells", "pass", "ember", "storm", "grotto", "mistmere", "dungeon", "fort", "mines", "archive"]) for (const seed of [2, 9]) {
    const a = area(id, seed, { moments: true, jump: true, high: true, floors: true, keep: true }, null);
    const ev = step(a, 10); assert.ok(Array.isArray(ev) && AB.view(a).adv, id);
    const at = a.things.map((t) => t.id); assert.equal(new Set(at).size, at.length, `${id}: every thing its own id`);
    const run = A.areaDone(A.newRun({ seed, first: "shore" }), AB.result(a));
    assert.ok(A.cleanRun(JSON.parse(JSON.stringify(run))), id);
  }
});
