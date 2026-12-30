// Adventure's bigger world (the owner, 2026-12-23): bigger areas with a Waystone to find (advworld.js, prototype
// adv_big_areas), the second set of secrets (advsecrets2.js, adv_secrets_new), the stall that opens after the guardian
// (advshop.js, adv_shops) and the shared tells (advworldtells.js). With the three switches off, nothing changes.
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as AB from "../../web/js/game/advbattle.js";
import * as A from "../../web/js/game/adventure.js";
import * as AR from "../../web/js/game/advareas.js";
import * as IT from "../../web/js/game/advitems.js";
import * as CH from "../../web/js/game/advchests.js";
import * as SX from "../../web/js/game/advsecrets.js";
import * as WD from "../../web/js/game/advworld.js";
import * as S2 from "../../web/js/game/advsecrets2.js";
import * as SHOP from "../../web/js/game/advshop.js";
import * as LK from "../../web/js/game/advlocks.js";
import * as TL from "../../web/js/game/advworldtells.js";
import * as WW from "../../web/js/game/advworldwords.js";
import { DOOR_LANGS } from "../../web/js/game/advwords.js";
import { HIT_UP } from "../../web/js/game/crowdbattle.js";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { realRules } from "../../tools/game_sim/real-rules.mjs";

const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const area = (id, seed, opts = {}) => { const rand = rng(seed); return AB.newArea({ area: id, team: fighters(null, wildTeam(rand, 3)), cards: 400, ask, rand, seed, auto: false, ...realRules(), ...opts }); };
const me = (a) => a.inst.mine[a.inst.me];
const calm = (a) => { a.foes.length = 0; a.points = -1e9; return a; }; // (no foes: only the thing being tested)
const put = (a, p, feet = true) => Object.assign(me(a), { x: p.x, y: p.y + (feet ? HIT_UP : 0) });
/** The secret's button, pressed where it offers something (prototype secret_buttons; "Look closer" only talks). */
const press = (a) => { const n = AB.nearThing(a); return n && n.kind === "secret" && !n.info ? AB.pressSecret(a, n.key) : []; };
const run = (a, s, dt = 1 / 30) => { const ev = []; for (let t = 0; t < s; t += dt) ev.push(...AB.step(a, dt), ...press(a)); return ev; };
let clock = Date.now() + 10000;
const card = (a) => AB.sealAnswer(a, { remembered: false }, (clock = Math.max(clock, Date.now()) + 9000)); // (never remembered: the answer must not matter)
const D = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const SEEDS = [3, 8, 21, 34, 55, 89, 144, 233];

test("four switches, all hidden; the game hands each to the engine", () => {
  for (const id of ["adv_big_areas", "adv_secrets_new", "adv_shops", "adv_minibosses"]) assert.equal(ON[id], true, id);
});

test("with the switches off an area is the one it was: same map, same things, same fight, step for step", () => {
  for (const id of ["shore", "willow", "storm"]) {
    const play = (opts) => { const a = area(id, 77, { auto: true, ...opts }); const ev = []; for (let i = 0; i < 1500; i++) for (const e of AB.step(a, 1 / 30)) ev.push(e.kind); return { ev, a }; };
    const off = play({ big: false, secrets2: false, shops: false, minibosses: false }), base = play({});
    assert.deepEqual(off.ev, base.ev);
    const { a } = off;
    assert.equal(a.world, null); assert.equal(a.shop, null); assert.equal(a.secretRows, null);
    assert.equal(a.map.cols, AR.AREAS[id].cols); assert.equal(a.map.rows, AR.AREAS[id].rows);
    assert.ok(!a.things.some((t) => S2.SECRET2_KINDS[t.kind] || t.kind === "stall"));
    assert.equal(AB.view(a).adv.world, undefined);
    assert.equal(AB.callLight(a), false);
  }
  // an area with no row of its own is the same with the switch on, too
  const on = area("willow", 77, { big: true });
  assert.equal(on.world, null); assert.equal(on.map.cols, AR.AREAS.willow.cols);
});

test("a big area: the Waystone stands far off on open ground that can be walked to, any way round, unseen and off the map", () => {
  const ways = new Set();
  for (const seed of SEEDS) {
    const a = area("shore", seed, { big: true }), w = a.world, stone = a.things.find((t) => t.kind === "waystone");
    assert.ok(w, `seed ${seed}`);
    assert.deepEqual([a.map.cols, a.map.rows], [WD.BIG_AREAS.shore.cols, WD.BIG_AREAS.shore.rows]);
    assert.deepEqual({ x: stone.x, y: stone.y }, w.way);
    assert.ok(w.walk >= WD.WAY.min && w.walk < 1500, `${seed}: a walk of ${w.walk} px`);
    const T = 16, i = Math.floor(me(a).y / T) * a.map.cols + Math.floor(me(a).x / T);
    assert.ok(w.home[i] < Infinity, `${seed}: a way there on foot`);
    assert.equal(w.seen, false);
    assert.equal(AB.view(a).adv.world.shown, false);
    assert.ok(D(me(a), w.way) > 200, `${seed}: not in the picture from the start`);
    ways.add(w.way.x < me(a).x ? "west" : "east");
    assert.equal(a.things.filter((t) => t.kind === "satchel" && !t.hidden).length, WD.BIG_AREAS.shore.satchels);
  }
  assert.equal(ways.size, 2, "not always the same way");
});

test("the road leads to it: every stone nearer than the one before it, and walking on one runs the light onward", () => {
  for (const seed of SEEDS) {
    const a = calm(area("shore", seed, { big: true })), w = a.world, T = 16;
    const far = (s) => w.home[Math.floor(s.y / T) * a.map.cols + Math.floor(s.x / T)];
    assert.ok(w.stones.length >= 3, `${seed}: ${w.stones.length} stones`);
    for (let k = 1; k < w.stones.length; k++) assert.ok(!(far(w.stones[k]) > far(w.stones[k - 1]) + 24), `${seed}: stone ${k} is on the way`);
    put(a, w.stones[0], false); run(a, 0.1);
    assert.ok(w.stones[0].lit >= 0 && w.stones[1].lit > w.stones[0].lit, "the next lights after it");
  }
});

test("the wayfarer calls the way in one word, right for where they stand, once each time you come", () => {
  let seen = 0;
  for (const seed of SEEDS) {
    const a = calm(area("shore", seed, { big: true })), f = a.world.folk;
    if (!f) continue;
    seen++;
    assert.equal(f.way, WW.wayWord(f, a.world.way));
    put(a, f, false);
    assert.equal(run(a, 3).filter((e) => e.kind === "wayfarer").length, 1);
  }
  assert.ok(seen >= 7);
});

test("nobody is lost for long: the help comes by looking, not by standing, fighting or answering cards", () => {
  const a = calm(area("shore", 21, { big: true })), w = a.world, m = me(a), home = { x: m.x, y: m.y };
  run(a, 60);
  assert.equal(w.looked, 0, "standing still is not looking"); assert.equal(w.stage, 0);
  const pace = (s) => { const ev = []; for (let i = 0; i < s * 30; i++) { m.x = home.x + (i % 60 < 30 ? i % 30 : 30 - (i % 30)) * 2; m.y = home.y; ev.push(...AB.step(a, 1 / 30)); } return ev; };
  const helps = (ev) => ev.filter((e) => e.kind === "way-help").map((e) => e.stage);
  assert.deepEqual(helps(pace(WD.HELP.hum + 6)), [1]);
  assert.equal(w.light, null);
  assert.deepEqual(helps(pace(WD.HELP.light - WD.HELP.hum + 4)), [2]);
  assert.ok(w.light, "the light is there");
  assert.equal(WD.shown(w), false);
  assert.deepEqual(helps(pace(WD.HELP.map - WD.HELP.light + 6)), [3]);
  assert.equal(WD.shown(w), true, "and at last it is on the map");
  // followed, the light leads there: each point it heads for is nearer than where the player stands
  const b = calm(area("shore", 21, { big: true })), v = b.world, n = me(b), T = 16;
  assert.equal(AB.callLight(b), true); assert.equal(AB.callLight(b), false, "called once");
  for (let i = 0; i < 40 * 30 && !v.seen; i++) { AB.step(b, 1 / 30); if (v.light && i % 10 === 0) AB.input(b, { goTo: { x: v.light.x, y: v.light.y } }); }
  assert.ok(v.seen, "found by following the light"); assert.ok(b.inst.time < 40, `${b.inst.time} s`); assert.ok(n && T);
});

test("seen, it is on the map, the hum stops and the light goes", () => {
  const a = calm(area("shore", 8, { big: true })), w = a.world;
  AB.callLight(a); run(a, 0.5);
  put(a, { x: w.way.x + 60, y: w.way.y + 30 }, false);
  assert.equal(run(a, 0.2).filter((e) => e.kind === "way-seen").length, 1);
  run(a, 2);
  const v = AB.view(a).adv.world;
  assert.equal(v.shown, true); assert.equal(v.hum, null); assert.equal(v.light, null);
});

test("an item that shows the map still does: with a Trail map the Waystone is on it from the start", () => {
  const a = area("shore", 8, { big: true, run: { items: { trail_map: 1 }, letters: 0 } });
  assert.equal(AB.view(a).adv.world.shown, true);
});

test("a long walk never fills the area with foes, and the waves still come where the player is", () => {
  const a = area("shore", 34, { big: true, auto: true });
  for (let i = 0; i < 30 * 240 && !a.over; i++) { AB.step(a, 1 / 30); for (const f of a.inst.mine) f.hp = f.max; if (a.inst.quiz && a.inst.quiz.card) AB.cardAnswer(a, { remembered: true, ms: 2000 }); if (a.inst.aiming) AB.fire(a); assert.ok(a.foes.filter((f) => !f.leave).length <= WD.CROWD.most + 2); }
  // foes far away don't count as awake
  const m = me(a); a.foes = [{ x: m.x + 2000, y: m.y, state: "chase" }, { x: m.x + 100, y: m.y, state: "chase" }];
  assert.equal(WD.crowd(a, m), 1);
});

// ---------- the secrets ----------
test("the new secrets take the place of the area's own: as many prizes as before, each a satchel for one card and no letters", () => {
  for (const [id, p] of Object.entries(S2.PLACES2)) {
    const own = AR.AREAS[id].secrets;
    for (const s of p.own) assert.ok(own.some((o) => o.kind === s), `${id}: ${s} is one of its own`);
    const before = own.reduce((s, o) => s + (o.chance === undefined ? 1 : o.chance), 0);
    for (const seed of SEEDS) {
      const rows = S2.secretsFor(id, own, seed);
      assert.ok(Math.abs(rows.filter((r) => r.kind !== "rock_door").length - before) <= 0.5, `${id}: ${rows.length} secrets, ${before} before`);
      const a = area(id, seed, { secrets2: true, big: seed % 2 === 0 });
      for (const k of p.add) assert.ok(a.things.some((t) => t.kind === k), `${id}/${seed}: ${k} stands`);
      for (const t of a.things.filter((x) => x.in && x.kind === "satchel")) assert.deepEqual(CH.priceOf(t, 3), { letters: 0, cards: 1 });
    }
  }
  assert.deepEqual(S2.secretsFor("willow", AB.SECRETS.willow, 5).filter((r) => r.kind !== "rock_door"), AB.SECRETS.willow);
  assert.deepEqual(S2.secretsFor("archive", [], 5), []);
  for (const k of Object.keys(S2.SECRET2_KINDS)) { assert.ok(!SX.SECRET_KINDS[k], `${k}: a name of its own`); const L = S2.SECRET2_LINES[k]; assert.ok(L && L.open && (L.near || k === "rock_door"), k); }
});
test("the sign's three spots over many shore maps: none hidden, none in water, and nothing beside one that looks like another", () => {
  let n = 0, nearer = 0;
  for (let seed = 1; seed <= 90; seed++) {
    const a = area("shore", seed, { secrets2: true, big: true, levelArt: true }), t = a.things.find((x) => x.kind === "dig_sign"); assert.ok(t, `${seed}: a sign`);
    t.patches.forEach((p, i) => {
      const others = [t, ...t.patches.filter((_, k) => k !== i)]; n++;
      assert.ok(S2.fairPatch(a.map, p, others, 0), `${seed}: patch ${i} can be seen`);
      if (!S2.fairPatch(a.map, p, others, 1)) { nearer++; assert.ok(S2.fairPatch(a.map, p, others, 0.6), `${seed}: patch ${i}, by the ${p.by}, is a fair clue`); }
    });
  }
  assert.equal(n, 270); assert.ok(nearer <= 5, `${nearer} a little nearer`);
});
const secret = (kind, seed = 21) => { const a = calm(area("shore", seed, { secrets2: true })); a.things = a.things.filter((t) => t.kind === kind || a.things.some((s) => s.kind === kind && t.in === s.id)); return { a, t: a.things.find((x) => x.kind === kind), prize: a.things.find((x) => x.in) }; };

test("the sign: its word names what the right patch lies by; a wrong patch costs nothing and tells the word", () => {
  for (const seed of SEEDS) {
    const { a, t, prize } = secret("dig_sign", seed);
    assert.equal(t.patches.length, 3);
    assert.deepEqual(t.patches.map((p) => p.by).sort(), S2.DIG_BY.slice().sort());
    assert.equal(t.patches[t.right].by, t.word);
    const wrong = (t.right + 1) % 3, hp = me(a).hp, letters = a.run.letters;
    put(a, t.patches[wrong]);
    const ev = run(a, S2.NEED.digS + 0.5);
    assert.deepEqual(ev.filter((e) => e.kind === "secret-sign").map((e) => e.word), [t.word]);
    assert.ok(!t.open && me(a).hp >= hp && a.run.letters === letters);
    put(a, t.patches[t.right]);
    assert.ok(run(a, S2.NEED.digS + 0.5).some((e) => e.kind === "secret" && e.what === "dig_sign"));
    assert.equal(prize.hidden, false);
    assert.ok(D(prize, t.patches[t.right]) < 12, "the satchel lies where it was dug");
  }
  // walking over a patch doesn't dig
  const { a, t } = secret("dig_sign", 3), p = t.patches[t.right];
  for (let k = 0; k < 60; k++) { put(a, { x: p.x - 12 + (k % 24), y: p.y }); AB.step(a, 1 / 30); }
  assert.ok(!t.open);
});

test("the statue turns as you come near and looks straight at what is buried; it opens only there", () => {
  for (const seed of SEEDS) {
    const { a, t, prize } = secret("gazer", seed);
    assert.ok(Math.abs(Math.atan2(t.spot.y - t.y, t.spot.x - t.x) - t.look) < 1e-9);
    const d = D(t, t.spot); assert.ok(d > 100 && d < 320, `${d}`);
    run(a, 1); const far = t.turn;
    put(a, { x: t.x + 30, y: t.y + 20 }); run(a, 2);
    assert.ok(far <= 1 && t.turn === 1 && !t.open);
    put(a, t.spot);
    assert.ok(run(a, 0.2).some((e) => e.kind === "secret" && e.what === "gazer"));
    assert.equal(prize.hidden, false);
  }
});

test("the worn ring: three times round, either way; back and forth is not round", () => {
  for (const way of [1, -1]) {
    const { a, t } = secret("worn_ring", 21);
    const at = (ang) => put(a, { x: t.x + Math.cos(ang) * 34, y: t.y + Math.sin(ang) * 34 });
    const ev = [];
    for (let k = 0; k <= 60 * 2 + 2; k++) { at((way * k * Math.PI * 2) / 60); ev.push(...AB.step(a, 1 / 30)); }
    assert.equal(ev.filter((e) => e.kind === "secret-step").length, 2, "a word at each time round");
    assert.ok(!t.open);
    for (let k = 2; k <= 64; k++) { at((way * k * Math.PI * 2) / 60); ev.push(...AB.step(a, 1 / 30)); }
    assert.ok(t.open);
  }
  const { a, t } = secret("worn_ring", 21);
  for (let k = 0; k < 600; k++) { put(a, { x: t.x + Math.cos(Math.sin(k / 10)) * 34, y: t.y + Math.sin(Math.sin(k / 10)) * 34 }); AB.step(a, 1 / 30); }
  assert.ok(!t.open);
});

test("the bud opens with cards answered in the area, however they went, and gives when you come back", () => {
  const { a, t } = secret("bud", 21);
  run(a, 0.2); assert.equal(t.stage, 0);
  a.run.cards += S2.NEED.cards / 2; run(a, 0.1); assert.equal(t.stage, 2);
  a.inst.answers.cards += S2.NEED.cards / 2; run(a, 0.1); assert.equal(t.stage, 4);
  assert.ok(!t.open, "not until you are there");
  put(a, t); run(a, 0.2); assert.ok(t.open);
});

test("a rock door: only in rock, reached on foot, no word and no button before it; walk up, the stone slides, then the chest at its own price", () => {
  const whats = new Set(); let n = 0;
  for (const id of ["dungeon", "fort"]) for (const seed of SEEDS) {
    const a = calm(area(id, seed, { secrets2: true })), doors = a.things.filter((t) => t.kind === "rock_door");
    assert.ok(doors.length >= 1 && doors.length <= 2, `${id}/${seed}: ${doors.length}`);
    for (const t of doors) {
      n++; whats.add(t.what);
      const c = a.things.find((o) => o.id === t.chest);
      assert.ok(c.hidden && !c.free && D(t, a.inst.starts.me) >= S2.ROCK.min);
      put(a, { x: t.x, y: t.y + 40 }); assert.deepEqual(run(a, 0.5).filter((e) => e.kind === "secret-near" && e.what === "rock_door"), []);
      assert.ok(!t.open);
      put(a, { x: t.x, y: t.y + 9 }); const ev = run(a, 0.3);
      assert.ok(ev.some((e) => e.kind === "secret" && e.what === "rock_door") && c.hidden, "the stone first");
      run(a, 1); assert.equal(c.hidden, false);
      assert.deepEqual(CH.priceOf(c, 1), CH.priceOf({ kind: c.kind }, 1));
      a.foes.length = 0; put(a, { x: t.x, y: t.y + 9 }); AB.step(a, 1 / 30);
      assert.equal(AB.nearThing(a).thing, c.id, "in reach from the sill");
    }
  }
  assert.ok(n > 16 && whats.size === 3, [...whats].join(" "));
  assert.ok(!area("shore", 8, { secrets2: true }).things.some((t) => t.kind === "rock_door"), "no rock, no door");
  assert.deepEqual(S2.rockFaces({ cols: 2, rows: 2, tiles: [], rockDoors: [{ x: 40, y: 64 }] }, () => false), [{ x: 40, y: 64 }]);
});

// ---------- the stall ----------
const roads = () => [{ area: "ember" }];
const openStall = (seed, extra = {}) => { const a = calm(area("shore", seed, { big: true, shops: true, roads, run: { items: {}, letters: 500, hp: [0.4, 0.4, 0.4] }, ...extra })); a.phase = "cleared"; run(a, 0.1); put(a, { x: a.shop.x, y: a.shop.y + 12 }, false); return a; };

test("the stall: always in a big area, shut until the guardian falls, near the way in and far from the Waystone", () => {
  for (const seed of SEEDS) {
    const a = calm(area("shore", seed, { big: true, shops: true, roads })), s = a.shop;
    assert.ok(s, `${seed}`); assert.equal(s.up, false);
    assert.ok(D(s, me(a)) < 430 && D(s, a.world.way) > 300, `${seed}`);
    put(a, { x: s.x, y: s.y + 12 }, false);
    assert.equal(run(a, 1).filter((e) => e.kind === "shop-shut").length, 1);
    const n = AB.nearThing(a); assert.ok(!n || n.kind !== "stall", "nothing to press while it is shut");
    a.phase = "cleared";
    assert.equal(run(a, 0.2).filter((e) => e.kind === "shop-open").length, 1);
    assert.equal(AB.nearThing(a).kind, "stall");
  }
  let n = 0;
  for (let seed = 1; seed <= 120; seed++) if (area("storm", seed * 17, { shops: true }).shop) n++;
  assert.ok(n > 18 && n < 56, `about ${SHOP.SHOP_CHANCE} of ordinary areas: ${n} of 120`);
  for (const id of ["archive", "wells", "market"]) for (const seed of SEEDS) assert.equal(area(id, seed, { shops: true }).shop, null, id);
});

test("a ware is paid for in letters and real cards, once, whatever the answers were; soup heals, the cup is yours", () => {
  const a = openStall(21), s = a.shop;
  const near = AB.nearThing(a);
  assert.deepEqual(near.wares.map((w) => w.id), ["soup", "cup", "shown"]);
  assert.equal(AB.openSeal(a, s.id).ok, false, "the counter is not a chest");
  for (const w of near.wares) {
    const letters = a.run.letters, hp = a.inst.mine.map((m) => m.hp / m.max), had = { ...a.run.items };
    assert.deepEqual(AB.openWare(a, s.id, w.id), { ok: true, cards: w.cards });
    const ev = [];
    for (let k = 0; k < w.cards; k++) { if (k < w.cards - 1) assert.equal(a.run.letters, letters, "nothing is paid before the last card"); ev.push(...card(a)); }
    AB.closeSeal(a);
    assert.equal(a.run.letters, letters - w.letters);
    assert.ok(ev.some((e) => e.kind === "shop-sold" && e.ware === w.id));
    if (w.heal) a.inst.mine.forEach((m, i) => assert.ok(m.hp / m.max >= Math.min(1, hp[i] + w.heal) - 0.02));
    if (w.item) assert.equal(a.run.items[w.item], (had[w.item] || 0) + 1);
    assert.equal(AB.openWare(a, s.id, w.id).ok, false, "one of each");
  }
  assert.ok(!AB.nearThing(a) || AB.nearThing(a).kind !== "stall", "an empty counter offers nothing");
});

test("left before its last card a ware costs nothing; without the letters it doesn't open", () => {
  const a = openStall(21), s = a.shop;
  AB.openWare(a, s.id, "soup"); AB.closeSeal(a);
  assert.equal(a.run.letters, 500); assert.ok(!s.wares.find((w) => w.id === "soup").sold);
  a.run.letters = 0;
  assert.deepEqual(AB.openWare(a, s.id, "soup"), { ok: false, why: "letters" });
});

test("the stall is never the best way to an item: more letters than the chest that rolls one, and as many cards", () => {
  const big = CH.priceOf({ kind: "big" }, 2), shown = SHOP.priceOf(SHOP.SHOP_WARES.find((w) => w.id === "shown"), 2);
  assert.ok(shown.letters >= big.letters * 1.5 && shown.cards >= big.cards);
  const src = readFileSync(new URL("../../web/js/game/advshop.js", import.meta.url), "utf8").replace(/\/\/.*|\/\*[\s\S]*?\*\//g, "");
  assert.doesNotMatch(src, /coins|gems|money|remembered|correct/i);
});

test("Jamshid's cup is sold at the stall and rolled nowhere else, and adds nothing to a fight", () => {
  IT.forceProto("adv_shops", true);
  try {
    const cup = IT.itemById("jamshids_cup"); assert.ok(cup && cup.shop);
    const r = rng(5);
    for (let k = 0; k < 3000; k++) assert.notEqual(IT.rollItem(r, "uncommon"), "jamshids_cup");
    for (let k = 0; k < 600; k++) for (const kind of ["shrine", "cart_big"]) assert.ok(!IT.rollOffer(kind, r, 3).includes("jamshids_cup"));
    const base = { max: 100, atk: 10, def: 5, spd: 14 };
    assert.deepEqual(IT.applyItems(base, { jamshids_cup: 1 }, {}), IT.applyItems(base, {}, {}));
    assert.equal(IT.farSight({ jamshids_cup: 1 }), true); assert.equal(IT.farSight({}), false);
  } finally { IT.forceProto("adv_shops", null); }
  assert.ok(A.cleanRun({ ...A.newRun({ seed: 1, first: "shore" }), items: { jamshids_cup: 1 } }).items.jamshids_cup, "a saved run keeps it");
});

// ---------- a mini boss's key and its door ----------
test("the lamp door: seen early and shut; with the Bluecap's lantern it opens, and a word shrine stands there", () => {
  let far = 0;
  for (const seed of SEEDS) {
    const a = calm(area("grotto", seed, { minibosses: true })), t = a.things.find((x) => x.kind === "lamp_door"), shrine = t && a.things.find((x) => x.in === t.id);
    assert.ok(t, `${seed}`); far = Math.max(far, D(t, me(a)));
    put(a, { x: t.x, y: t.y + 22 });
    assert.equal(run(a, 1).filter((e) => e.kind === "secret-near" && e.what === "lamp_door").length, 1);
    assert.ok(!t.open && shrine.hidden, "no key, no way in");
    a.run.beaten.bluecap = 1; // (the mini boss beaten in this run: that is the key, adventure-contracts.md)
    assert.ok(run(a, 0.3).some((e) => e.kind === "secret" && e.what === "lamp_door"));
    assert.ok(t.open && !shrine.hidden);
    assert.deepEqual(CH.priceOf(shrine, 2), { letters: 0, cards: 1 });
  }
  assert.ok(far < 480, "near the way in");
});
test("a key goes on with the run and through a save, by what the run already keeps; the switch off, no door", () => {
  const base = { ...A.newRun({ seed: 1, first: "shore" }), beaten: { bluecap: 1 } };
  assert.equal(LK.holdsKey(A.cleanRun(base), "blue_lantern"), true);
  assert.equal(LK.holdsKey(A.newRun({ seed: 1, first: "shore" }), "blue_lantern"), false); assert.equal(LK.holdsKey(base, "nothing"), false);
  assert.ok(!area("grotto", 8, {}).things.some((t) => t.kind === "lamp_door"));
  for (const [k, l] of Object.entries(LK.LOCKS)) { assert.ok(AR.AREAS[l.area] && LK.LOCK_KINDS[l.kind] && LK.LOCK_LINES[l.kind], k); }
});

/** The lock of `key` in its own area, the player standing at it; `opts` for newArea. */
const lockAt = (key, seed, opts = {}) => {
  const l = LK.LOCKS[key], a = calm(area(l.area, seed, { minibosses: true, ...opts })), t = a.things.find((x) => x.kind === l.kind);
  return { a, t, l };
};
const stepUp = ({ a, t, l }) => { a.run.beaten[l.boss] = 1; put(a, { x: t.x, y: t.y + 14 }); return run(a, 0.3); };
test("all seven locked places: placed near the way in on every map, one an area, shut without the key, each with its own inside", () => {
  assert.equal(Object.keys(LK.LOCKS).length, 7);
  assert.equal(new Set(Object.values(LK.LOCKS).map((l) => l.area)).size, 7); assert.equal(new Set(Object.values(LK.LOCKS).map((l) => l.kind)).size, 7);
  for (const key of Object.keys(LK.LOCKS)) {
    let near = 0;
    for (const seed of SEEDS) {
      const { a, t, l } = lockAt(key, seed);
      assert.ok(t, `${key} ${seed}: not placed`);
      if (D(t, a.inst.starts.me) <= 480) near++;
      put(a, { x: t.x, y: t.y + 14 });
      const ev = run(a, 0.6);
      assert.ok(!t.open && !ev.some((e) => e.kind === "secret"), `${key}: shut without its key`);
      assert.equal(ev.filter((e) => e.kind === "secret-near" && e.what === l.kind).length, 1);
    }
    assert.ok(near >= SEEDS.length - 1, `${key}: seen early (${near} of ${SEEDS.length})`);
  }
});
test("nothing new stands hidden behind a tree's crown, and the lamp door gives light in the grotto's dark", () => {
  let hidden = 0, all = 0;
  for (const key of ["odd_hat", "ledge_bell", "hide_drum"]) for (const seed of SEEDS) { const { a, t } = lockAt(key, seed); all++; if (WD.behindCrown(a.map, t.x, t.y, 56, 40)) hidden++; }
  for (const seed of SEEDS) for (const t of area("shore", seed, { secrets2: true, shops: true, big: true }).things) if (["dig_sign", "gazer", "worn_ring", "bud", "stall"].includes(t.kind)) { const a = area("shore", seed, { secrets2: true, shops: true, big: true }); all++; if (WD.behindCrown(a.map, t.x, t.y)) hidden++; }
  assert.ok(hidden <= 1, `${hidden} of ${all}`);
  const L = lockAt("blue_lantern", 8), n = L.a.hazard.lights.length; run(L.a, 0.1); assert.equal(L.a.hazard.lights.length, n + 1);
  stepUp(L); assert.equal(L.a.hazard.lights.length, n + 2);
});
test("the bell: a relic, for a card", () => {
  const L = lockAt("ledge_bell", 8), ev = stepUp(L), c = L.a.things.find((x) => x.in === L.t.id);
  assert.ok(ev.some((e) => e.kind === "secret" && e.what === "bell_post") && !c.hidden);
  assert.deepEqual(CH.priceOf(c, 3), { letters: 0, cards: 1 }); assert.ok(IT.relicById(c.holds[0]));
});
test("the hat: they swap an Uncommon of yours for a Legendary, once; with nothing to give they wait", () => {
  const unc = IT.itemsOfTier("uncommon").slice(0, 2).map((i) => i.id), empty = lockAt("odd_hat", 8);
  stepUp(empty); assert.ok(!empty.t.open);
  const L = lockAt("odd_hat", 8, { run: { items: { [unc[0]]: 2, [unc[1]]: 1 }, letters: 0 } }), { a, t } = L;
  stepUp(L); assert.ok(t.open);
  const mat = a.things.find((x) => x.mat); assert.equal(mat.wares.length, 2);
  put(a, { x: mat.x, y: mat.y + 8 }); AB.step(a, 1 / 30);
  const near = AB.nearThing(a); assert.equal(near.kind, "stall"); assert.equal(near.mat, true);
  const w = near.wares[0]; assert.ok(unc.includes(w.takes) && IT.itemById(w.item).tier === "legendary" && w.letters === 0 && w.cards === LK.INSIDE.swapCards);
  const had = a.run.items[w.takes]; assert.ok(AB.openWare(a, mat.id, w.id).ok);
  assert.equal(a.run.items[w.takes], had, "nothing goes before the last card");
  for (let k = 0; k < w.cards; k++) card(a);
  assert.equal(a.run.items[w.takes] || 0, had - 1); assert.equal(a.run.items[w.item], 1);
  assert.ok(!mat.wares.some((x) => !x.sold), "one swap, then they are gone");
});
test("the horn: everyone is healed, and whoever fainted stands up", () => {
  const L = lockAt("broken_horn", 8), { a } = L;
  a.inst.mine.forEach((m, k) => { m.hp = m.max * 0.2; if (k === 2) Object.assign(m, { fainted: true, hp: 0 }); });
  stepUp(L);
  assert.deepEqual(a.inst.mine.map((m) => [m.fainted, Math.round((m.hp / m.max) * 100)]), [[false, 100], [false, 100], [false, 50]]);
});
test("the drum: foes come down in the ring; the last one beaten, two big chests at a card each", () => {
  for (const seed of SEEDS) {
    const L = lockAt("hide_drum", seed), { a, t } = L; stepUp(L);
    const ring = a.things.find((x) => x.id === t.ring), chests = a.things.filter((x) => x.in === ring.id), foes = a.foes.filter((f) => f.guard === ring.id);
    assert.equal(chests.length, 2);
    assert.ok(foes.length >= 1 && !ring.open && chests.every((c) => c.hidden), `${seed}: ${foes.length} foes`);
    const out = []; for (const f of foes) { f.hp = 1; AB.hurtFoe(a, f, 999, out); }
    run(a, 0.2);
    assert.ok(ring.open && chests.every((c) => !c.hidden && CH.priceOf(c, 4).cards === 1 && CH.priceOf(c, 4).letters === 0), `${seed}`);
  }
});
test("the plug: heaps of letters, a card each", () => {
  const L = lockAt("reed_plug", 8), { a } = L; assert.ok(!a.things.some((x) => x.heap)); stepUp(L);
  const heaps = a.things.filter((x) => x.heap); assert.equal(heaps.length, LK.INSIDE.heaps);
  assert.ok(heaps.every((h) => CH.givesLetters(h) && CH.priceOf(h, 1).cards === 1));
});
test("the two-ended key: a road to a hidden place after the Waystone, or a store room where none is open yet", () => {
  const roads = (open) => ({ portal = null } = {}) => [{ area: "fort" }, ...(portal && open.includes(portal) ? [{ area: portal, portal: true }] : [])];
  const L = lockAt("double_key", 8, { roads: roads(["steps"]) }); const ev = stepUp(L);
  assert.equal(L.a.run.portal, "steps"); assert.equal(AB.result(L.a).portal, "steps"); assert.ok(ev.some((e) => e.what === "two_lock_door"));
  const S = lockAt("double_key", 8, { roads: roads([]) }), ev2 = stepUp(S);
  assert.equal(S.a.run.portal, null); assert.ok(ev2.some((e) => e.what === "two_lock_store"));
  assert.ok(S.a.things.some((x) => x.kind === "big" && x.free && D(x, S.t) < 30));
  for (const k of ["two_lock_store", "drum_ring", ...Object.values(LK.LOCKS).map((l) => l.kind)]) assert.ok(LK.LOCK_LINES[k].open, k);
});

// ---------- the tells and the words ----------
test("the tells: nothing from afar, quiet, short, never two things in step, and one still mark with reduced motion", () => {
  const share = (o) => { let n = 0; for (let ms = 0; ms < 60000; ms += 20) if (TL.tellAt(ms, o) >= 0) n++; return n / 3000; };
  assert.equal(share({ id: 1, d: TL.FAR + 1 }), 0);
  assert.ok(share({ id: 1, d: 150 }) < 0.13 && share({ id: 1, d: 150 }) > 0.05);
  assert.ok(share({ id: 1, d: 40 }) < 0.25);
  assert.equal(share({ id: 1, d: 100, still: true }), 1);
  assert.equal(TL.wobbleOf(1234, { id: 1, d: 10, still: true }), 0);
  const starts = [1, 2, 3, 4].map((id) => { for (let ms = 1; ms < 6000; ms++) if (TL.tellAt(ms, { id, d: 150 }) >= 0 && TL.tellAt(ms - 1, { id, d: 150 }) < 0) return ms; return -1; });
  assert.equal(new Set(starts).size, 4);
  const marks = [];
  const g = new Proxy({}, { get: (_, k) => (k === "fillRect" ? (...r) => marks.push(r) : () => {}), set: () => true });
  for (const k of TL.TELL_KINDS) { const n = marks.length; assert.equal(TL.drawTell(g, k, 100, 100, 0, { id: 0, d: 30, still: true }), true); assert.ok(marks.length > n, k); }
  // a used, open or hidden thing says nothing
  assert.equal(TL.drawTells(g, [{ id: 1, kind: "satchel", x: 0, y: 0, open: true }, { id: 2, kind: "satchel", x: 0, y: 0, hidden: true }, { id: 3, kind: "waystone", x: 0, y: 0 }], { x: 0, y: 0 }, 0, true), 0);
  assert.equal(TL.drawTells(g, [{ id: 1, kind: "satchel", x: 0, y: 0 }], { x: 0, y: 0 }, 0, true), 1);
});

test("the world's words: every study language has each one, and no language's four winds are alike", () => {
  for (const [id, row] of Object.entries(WW.WORLD_WORDS)) { assert.equal(row.length, DOOR_LANGS.length, id); for (const w of row) assert.ok(typeof w === "string" && w.length, id); }
  DOOR_LANGS.forEach((lang, i) => {
    assert.equal(new Set(["north", "south", "east", "west"].map((k) => WW.WORLD_WORDS[k][i])).size, 4, lang);
    assert.equal(new Set(S2.DIG_BY.map((k) => WW.WORLD_WORDS[k][i])).size, 3, lang);
  });
  assert.deepEqual(WW.worldWord("north", "es", "en"), { word: "norte", meaning: "north", same: false });
  assert.equal(WW.worldWord("north", "en", "en").same, true);
});
