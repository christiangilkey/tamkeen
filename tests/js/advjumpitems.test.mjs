// The jump's items, prototype adv_jump (the owner, 2026-12-23, asked which sets to build first: "all three"): the jump
// set (Springy moss, Landing bell, Tailwind ribbon, with the Skipping stone), the glide set (Thistledown cloak, Wisp
// bottle, the Wayfarer's whistle, a relic) and the stomp set (Thunder clog, Lamplighter's wick, Unmoored shoes).
// Hidden with the jump; off, no pool, no roll and no moment of play changes. They change how a creature gets about and
// where foes stand: none adds attack, defence or health, none pays letters, none asks whether a card was right.
import "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import * as JP from "../../web/js/game/advjump.js";
import * as IT from "../../web/js/game/advitems.js";
import * as AB from "../../web/js/game/advbattle.js";
import * as LB from "../../web/js/game/livebattle.js";
import * as B from "../../web/js/game/advbook.js";
import * as battlemap from "../../web/js/game/battlemap.js";
import { HIT_UP } from "../../web/js/game/crowdbattle.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";

const DT = 1 / 30, T = battlemap.TILE;
const NEW = ["springy_moss", "landing_bell", "tailwind_ribbon", "thistledown_cloak", "wisp_bottle", "thunder_clog", "lamplighters_wick", "unmoored_shoes"];
const TIER = { springy_moss: "common", landing_bell: "common", tailwind_ribbon: "common", thistledown_cloak: "uncommon", thunder_clog: "uncommon", lamplighters_wick: "uncommon",
  wisp_bottle: "legendary", unmoored_shoes: "fog" };
const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const area = (seed, { jump = true, items = {}, relic = null, foes = ["inkling"], id = "willow" } = {}) => AB.newArea({ area: id, team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask,
  rand: rng(seed + 1), seed, auto: false, jump, foes,
  run: { v: 1, seed, level: 1, area: id, seen: [id], cleared: 0, minutes: 0, letters: 0, items, relic, cards: 0, beaten: {}, hp: [], loop: 0 } });
const me = (a) => a.inst.mine[a.inst.me];
const steps = (a, n, each = null) => { const out = []; for (let i = 0; i < n; i++) { if (each) each(i); out.push(...AB.step(a, DT)); } return out; };
const put = (a, x, y) => { const m = me(a); Object.assign(m, { x, y, vx: 0, vy: 0 }); AB.input(a, { move: null, goTo: null }); };
function withProto(on, fn) { IT.forceProto("adv_jump", on); try { return fn(); } finally { IT.forceProto("adv_jump", null); } }
/** An area with its foes far off and idle, the creature past its first safe moment and standing at the west end of a
 * clear run of open ground `tiles` long (so a jump east meets nothing). */
function field(seed, opts = {}, tiles = 14) {
  const a = area(seed, opts);
  steps(a, 90);
  const m = me(a), c = { type: m.type, species: m.species };
  const open = (cx, cy) => [[-6, -4], [6, -4], [-6, 4], [6, 4], [0, 0]].every(([dx, dy]) => a.ground.canStand(a.map, cx + dx, cy + dy, c) && !a.ground.blocksShot(a.map, cx + dx, cy + dy));
  let at = null;
  for (let r = 4; r < a.map.rows - 4 && !at; r++) for (let col = 4; col + tiles < a.map.cols - 4 && !at; col++) {
    let ok = true;
    for (let k = 0; k < tiles && ok; k++) for (const dy of [-8, 0, 8]) if (!open(col * T + k * T + 8, r * T + 8 + dy)) { ok = false; break; }
    if (ok) at = { x: col * T + 16, y: r * T + 8 };
  }
  assert.ok(at, "a clear run of open ground");
  put(a, at.x, at.y);
  for (const f of a.foes) { f.x = at.x + 600 < a.width ? at.x + 600 : at.x - 600; f.y = at.y; f.nextAt = 1e9; f.state = "wander"; }
  a.field = at;
  return a;
}
/** One whole time in the air, east; `hold`: Jump kept down. Returns { ev, s: seconds in the air, far: px travelled }. */
function leap(a, { hold = false, again = 0, dir = { x: 1, y: 0 } } = {}) {
  const x0 = me(a).x, y0 = me(a).y, ev = [];
  AB.input(a, { jump: dir, jumpHold: hold });
  let n = 0;
  for (let i = 0; i < 240; i++) {
    if (again > 0 && a.jump && AB.canJump(a)) { AB.input(a, { jump: dir }); again--; }
    ev.push(...AB.step(a, DT));
    n++;
    if (i > 2 && !a.jump) break;
  }
  AB.input(a, { jumpHold: false });
  return { ev, s: n * DT, far: Math.hypot(me(a).x - x0, me(a).y - y0) };
}

test("the nine are hidden with the jump: off, in no pool, no roll and not in the Item book; on, each in its own tier", () => {
  withProto(false, () => {
    for (const tier of IT.TIER_IDS) for (const i of IT.itemsOfTier(tier)) assert.ok(!NEW.includes(i.id), i.id);
    assert.ok(!IT.relicsInPlay().some((r) => r.id === "wayfarers_whistle"));
    const r = rng(9);
    for (let k = 0; k < 600; k++) assert.notEqual(IT.rollRelic(r), "wayfarers_whistle");
    const ids = B.bookPages({}).pages.flatMap((p) => p.entries).map((e) => e.id);
    for (const id of [...NEW, "wayfarers_whistle"]) assert.ok(!ids.includes(id), id);
    // the rolls are as they were: the same draws give the same relics and the same Commons as a list without them
    const r1 = rng(4), r2 = rng(4), six = IT.RELICS.filter((x) => !x.proto);
    for (let k = 0; k < 60; k++) assert.equal(IT.rollRelic(r1), six[Math.min(six.length - 1, Math.floor(r2() * six.length))].id);
  });
  withProto(true, () => {
    for (const id of NEW) assert.ok(IT.itemsOfTier(TIER[id]).some((i) => i.id === id), id);
    assert.ok(IT.relicsInPlay().some((r) => r.id === "wayfarers_whistle"));
    const r = rng(9);
    assert.ok(Array.from({ length: 300 }, () => IT.rollRelic(r)).includes("wayfarers_whistle"));
    const pages = B.bookPages({}).pages;
    for (const id of NEW) assert.ok(pages.find((p) => p.tier === TIER[id]).entries.some((e) => e.id === id), id);
    assert.ok(pages.find((p) => p.tier === "relic").entries.some((e) => e.id === "wayfarers_whistle"));
  });
  // a save made with the prototype on keeps them (the ids are known either way)
  for (const id of NEW) assert.ok(IT.ITEM_IDS.includes(id));
  assert.ok(IT.RELIC_IDS.includes("wayfarers_whistle"));
});

test("they never take a fight item's place: a satchel holds one beside its own item now and then, a cart never shows one", () => withProto(true, () => {
  const side = IT.sideItems().map((i) => i.id);
  assert.deepEqual([...side].sort(), [...NEW.filter((id) => id !== "unmoored_shoes"), "skipping_stone"].sort()); // (the shoes are a Fog altar's, with the other Fog-touched)
  const r = rng(17);
  for (const tier of ["common", "uncommon", "legendary"]) for (let k = 0; k < 300; k++) assert.ok(!side.includes(IT.rollItem(r, tier)), tier);
  for (const kind of ["cart", "cart_big", "shrine"]) for (let k = 0; k < 100; k++) for (const id of IT.rollOffer(kind, r)) assert.ok(!side.includes(id), kind);
  let two = 0;
  const seen = new Set();
  for (let k = 0; k < 3000; k++) {
    const ids = IT.rollChest("satchel", r, {});
    assert.ok(!side.includes(ids[0]) && ids.length <= 2);
    if (ids.length === 2) { two++; assert.ok(side.includes(ids[1])); seen.add(ids[1]); }
    assert.equal(IT.rollChest("big", r, {}).length, 1); // (a satchel only)
  }
  assert.ok(Math.abs(two / 3000 - IT.SIDE.chance) < 0.03, `${two} of 3000`);
  assert.equal(seen.size, side.length, "every one of them turns up");
  // off, a satchel makes the very draws it always made: the same items from the same numbers
  withProto(false, () => {
    const draws = (on) => { IT.forceProto("adv_jump", on); let n = 0; const base = rng(23), rand = () => { n++; return base(); }; const out = []; for (let k = 0; k < 200; k++) out.push(IT.rollChest("satchel", rand, {}).join("+")); return { out: out.join(","), n }; };
    const off = draws(false);
    assert.equal(off.n, 200 * 3, "three numbers a satchel: its tier, its item, the Wayfarer's pack");
    assert.ok(!off.out.includes("+"));
    assert.ok(draws(true).n > off.n);
    IT.forceProto("adv_jump", false);
  });
}));

test("each has its name, its words and its lore, and a picture that exists standing in for its own", () => {
  for (const id of [...NEW, "skipping_stone"]) {
    const i = IT.itemById(id), card = IT.cardOf(id);
    assert.equal(i.proto, "adv_jump", id);
    assert.ok(i.name && i.text && i.lore && card && card.name === i.name, id);
    assert.ok(i.icon && i.icon !== id && IT.itemById(i.icon) && !IT.itemById(i.icon).proto, `${id}: a stand-in from the items already drawn`);
    assert.equal(IT.iconOf(id), i.icon);
    for (const f of [`${i.icon}.png`, `${i.icon}_big.png`]) assert.ok(existsSync(new URL(`../../web/game-art/adventure/items/${f}`, import.meta.url)), f);
  }
  const w = IT.relicById("wayfarers_whistle");
  assert.ok(w && w.proto === "adv_jump" && w.cd === 12 && w.text && w.lore);
  assert.equal(IT.iconOf("wayfarers_whistle"), "muffle_whistle");
  assert.ok(existsSync(new URL("../../web/game-art/adventure/relics/muffle_whistle.png", import.meta.url)));
  assert.equal(IT.iconOf("kettle"), "kettle"); // (an item with its own picture: itself)
  assert.equal(IT.iconOf("rope"), "rope");
  assert.equal(IT.itemById("unmoored_shoes").price, "You slide a tile on landing"); // (a Fog-touched item has its price)
});

test("the reward rules: no attack, defence or health from any of them, nothing on a hit or an answer, no letters", () => {
  const base = { atk: 20, def: 18, max: 100, spd: 20 }, run = { cards: 12, beaten: { inkling: 4 } };
  const all = Object.fromEntries(NEW.map((id) => [id, 3]));
  assert.deepEqual(IT.applyItems(base, all, run), IT.applyItems(base, {}, run));
  assert.deepEqual(IT.liveStats(IT.newItemState(), all, base, { time: 5, still: 3 }), IT.liveStats(IT.newItemState(), {}, base, { time: 5, still: 3 }));
  const hit = { dmg: 10, rand: () => 0.01, held: true };
  assert.deepEqual(IT.onHit(IT.newItemState(), all, hit), IT.onHit(IT.newItemState(), {}, hit));
  for (const right of [true, false]) assert.deepEqual(IT.onAnswer(IT.newItemState(), all, { right, any: true }), []);
  assert.equal(IT.costMult(all), IT.costMult({}));
  assert.equal(IT.dropChance(all), IT.dropChance({}));
  // a landing's fx: a light, a shove; never damage, letters or a heal
  for (const fx of IT.onLand({ ...all, skipping_stone: 3 }, { n: 2 })) assert.ok(["light", "shove"].includes(fx.do) && !("dmg" in fx) && !("frac" in fx), fx.do);
  assert.deepEqual(IT.onLand(all, { n: 2, back: true }), [], "the turn back from a gap too wide is no landing");
  // a hundred jumps with all of them held, a foe beside it: no letters, no item, no card counted, and the foe unhurt
  const a = field(21, { items: { ...all, skipping_stone: 3 } });
  const f = a.foes[0];
  const before = JSON.stringify([a.run.letters, a.run.items, a.run.cards, a.run.beaten]);
  const kinds = new Set();
  for (let k = 0; k < 100; k++) {
    put(a, a.field.x + (k % 2) * 20, a.field.y);
    Object.assign(f, { x: me(a).x + 30, y: me(a).y, hp: f.max });
    for (const e of leap(a, { hold: true, again: 1, dir: { x: 0, y: 0 } }).ev) kinds.add(e.kind);
    assert.equal(f.hp, f.max, "a shove and a light never hurt");
  }
  assert.equal(JSON.stringify([a.run.letters, a.run.items, a.run.cards, a.run.beaten]), before);
  for (const k of kinds) assert.ok(!["letters", "item", "card", "satchel", "capsule", "foe-hurt", "foe-down"].includes(k), k);
});

test("Springy moss: a jump carries 15% farther a copy, 45% at most; the Unmoored shoes: twice as far, then a slide", () => {
  assert.equal(IT.jumpLenMult({}), 1);
  assert.ok(Math.abs(IT.jumpLenMult({ springy_moss: 1 }) - 1.15) < 1e-9);
  assert.ok(Math.abs(IT.jumpLenMult({ springy_moss: 3 }) - 1.45) < 1e-9);
  assert.ok(Math.abs(IT.jumpLenMult({ springy_moss: 9 }) - 1.45) < 1e-9);
  assert.ok(Math.abs(IT.jumpLenMult({ springy_moss: 3, unmoored_shoes: 2 }) - 2.9) < 1e-9, "more shoes carry no farther");
  const far = (items) => { const a = field(22, { items }); const l = leap(a); steps(a, 12); return { jump: l.far, end: me(a).x - a.field.x, s: l.s }; };
  const plain = far({}), moss = far({ springy_moss: 2 }), shoes = far({ unmoored_shoes: 1 });
  assert.ok(Math.abs(plain.jump - JP.JUMP.len) < 2.5 && Math.abs(plain.end - JP.JUMP.len) < 2.5, `plain ${plain.jump}`);
  assert.ok(Math.abs(moss.jump - JP.JUMP.len * 1.3) < 2.5, `two moss ${moss.jump}`);
  assert.ok(Math.abs(moss.s - plain.s) < DT * 1.5, "no longer in the air");
  assert.ok(Math.abs(shoes.jump - JP.JUMP.len * 2) < 5, `the shoes ${shoes.jump}`); // (its slide begins the moment it lands)
  assert.ok(Math.abs(shoes.end - (JP.JUMP.len * 2 + 16)) < 3, `and a tile's slide after: ${shoes.end}`);
  // the slide stops at what a walker can't enter: it never ends up in the pond
  const a = field(22, { items: { unmoored_shoes: 1 } });
  const islet = a.jumpSpots.find((s) => s.id === "islet");
  put(a, islet.x - 5.5 * T - 1 - JP.JUMP.len * 2, islet.y); // (so the jump comes down on the bank's very edge)
  leap(a);
  steps(a, 15);
  const m = me(a);
  assert.ok(a.ground.canStand(a.map, m.x, m.y, { type: m.type, species: m.species }), "still on the bank");
});

test("Landing bell: it walks a fifth faster for 2 s after a landing (a second more a copy), and no faster otherwise", () => {
  const walk = (a) => LB.speedOf(me(a).spd);
  const a = field(23, { items: { landing_bell: 1 } });
  steps(a, 5);
  const w0 = walk(a);
  leap(a);
  steps(a, 3);
  assert.ok(Math.abs(walk(a) / w0 - 1.2) < 0.01, `just landed: × ${(walk(a) / w0).toFixed(3)}`);
  steps(a, Math.round(1.6 / DT));
  assert.ok(Math.abs(walk(a) / w0 - 1.2) < 0.01, "still, 1.7 s on");
  steps(a, Math.round(0.6 / DT));
  assert.ok(Math.abs(walk(a) / w0 - 1) < 0.01, "over after 2 s");
  assert.equal(IT.bellSeconds({ landing_bell: 3 }), 4);
  // without the bell a landing changes nothing; attack and defence are never touched
  const b = field(23);
  steps(b, 5);
  const s0 = { atk: me(b).atk, def: me(b).def, spd: me(b).spd };
  leap(b);
  steps(b, 3);
  assert.deepEqual({ atk: me(b).atk, def: me(b).def, spd: me(b).spd }, s0);
  const s1 = { atk: me(a).atk, def: me(a).def };
  leap(a);
  steps(a, 3);
  assert.deepEqual({ atk: me(a).atk, def: me(a).def }, s1);
});

test("Tailwind ribbon: a tenth faster a copy (three tenths at most) while no foe is after it, and not in a fight", () => {
  assert.ok(Math.abs(IT.tailwind({ tailwind_ribbon: 2 }) - 0.2) < 1e-9);
  assert.equal(IT.tailwind({ tailwind_ribbon: 9 }), IT.TAILWIND_MAX);
  const walk = (a) => LB.speedOf(me(a).spd);
  const plain = field(24), a = field(24, { items: { tailwind_ribbon: 2 } });
  steps(plain, 5); steps(a, 5);
  assert.ok(Math.abs(walk(a) / walk(plain) - 1.2) < 0.01, `alone: × ${(walk(a) / walk(plain)).toFixed(3)}`);
  // a foe comes for it: the wind drops
  for (const x of [plain, a]) { const f = x.foes[0]; Object.assign(f, { x: me(x).x + 60, y: me(x).y, state: "chase" }); steps(x, 5); }
  assert.ok(Math.abs(walk(a) / walk(plain) - 1) < 0.01, `a foe after it: × ${(walk(a) / walk(plain)).toFixed(3)}`);
});

test("Thistledown cloak: Jump held, it comes down slower and half as far again; let go, a jump is as ever", () => {
  assert.equal(IT.driftMore({}), 0);
  assert.equal(IT.driftMore({ thistledown_cloak: 1 }), 0.5);
  assert.equal(IT.driftMore({ thistledown_cloak: 9 }), 1);
  const plain = leap(field(25)), tap = leap(field(25, { items: { thistledown_cloak: 1 } })), held = leap(field(25, { items: { thistledown_cloak: 1 } }), { hold: true });
  assert.ok(Math.abs(tap.far - plain.far) < 0.5 && Math.abs(tap.s - plain.s) < 1e-9, "not held: the same jump");
  assert.ok(Math.abs(held.far - plain.far * 1.5) < 3, `held: ${held.far} px against ${plain.far}`);
  assert.ok(Math.abs(held.s - plain.s * 1.5) < DT * 2.5, `held: ${held.s} s in the air against ${plain.s}`);
  // held with no cloak: nothing
  const none = leap(field(25), { hold: true });
  assert.ok(Math.abs(none.far - plain.far) < 0.5 && Math.abs(none.s - plain.s) < 1e-9);
  // it drifts into nothing that stops a jump, and a hop on the spot only comes down slower
  const hop = field(25, { items: { thistledown_cloak: 1 } });
  const l = leap(hop, { hold: true, dir: { x: 0, y: 0 } });
  assert.ok(l.far < 1 && l.s > plain.s * 1.3);
});

test("Wisp bottle: a jump that ends over the pond floats on to the islet; without it, back to the bank", () => {
  const go = (items) => {
    const a = field(11, { items });
    const islet = a.jumpSpots.find((s) => s.id === "islet");
    put(a, islet.x - 5.5 * T - 8, islet.y);
    return { a, islet, bank: { x: me(a).x, y: me(a).y }, l: leap(a) };
  };
  const none = go({});
  assert.ok(none.l.ev.some((e) => e.kind === "jump-back") && Math.hypot(me(none.a).x - none.bank.x, me(none.a).y - none.bank.y) < 3);
  const got = go({ wisp_bottle: 1 });
  assert.ok(got.l.ev.some((e) => e.kind === "jump-float"), "it floats");
  assert.ok(!got.l.ev.some((e) => e.kind === "jump-back"));
  assert.ok(Math.abs(me(got.a).x - got.islet.x) <= 1.6 * T && Math.abs(me(got.a).y - got.islet.y) <= 1.6 * T, `on the islet: ${Math.round(me(got.a).x - got.islet.x)}`);
  assert.ok(got.l.s < JP.JUMP.s + 1.5 + 3 * DT, "within its second and a half");
  // floating it is low: not clear of a low attack, and it takes no second float on the way
  const b = field(11, { items: { wisp_bottle: 1 } });
  const islet = b.jumpSpots.find((s) => s.id === "islet");
  put(b, islet.x - 5.5 * T - 8, islet.y);
  AB.input(b, { jump: { x: 1, y: 0 } });
  steps(b, Math.round((JP.JUMP.s + 0.2) / DT));
  assert.ok(b.jump && b.jump.float, "floating over the water");
  assert.equal(JP.clear(b.jump), false);
  assert.equal(AB.view(b).adv.jump.float, true);
  // steered away from every bank, its time runs out over the water: back to footing, never left standing in the pond
  const c = field(11, { items: { wisp_bottle: 1 } });
  const isl = c.jumpSpots.find((s) => s.id === "islet");
  put(c, isl.x - 5.5 * T - 8, isl.y);
  AB.input(c, { jump: { x: 1, y: 0 } });
  let n = 0;
  for (let i = 0; i < 200 && (c.jump || i < 3); i++) { if (c.jump && c.jump.float) AB.input(c, { move: { x: 0, y: i % 2 ? 1 : -1 } }); AB.step(c, DT); n++; } // (it dithers on the spot)
  const m = me(c);
  assert.ok(!c.jump && a_fits(c, m), "down on ground its feet fit");
  assert.ok(n * DT < JP.JUMP.s + 1.5 + JP.JUMP.back + 4 * DT);
});
const a_fits = (a, m) => [[-6, -4], [5.99, -4], [-6, 3.99], [5.99, 3.99]].every(([dx, dy]) => a.ground.canStand(a.map, m.x + dx, m.y + dy, { type: m.type, species: m.species }));

test("the Wayfarer's whistle: a dash of 80 px the way it is going, too low to clear an attack, ready again in 12 s", () => {
  const a = field(26, { relic: "wayfarers_whistle" });
  assert.equal(AB.view(a).adv.relic, "wayfarers_whistle");
  const x0 = me(a).x;
  AB.input(a, { move: { x: 1, y: 0 } });
  steps(a, 3);
  const x1 = me(a).x;
  const ev = AB.useRelic(a);
  assert.ok(ev.some((e) => e.kind === "relic-used") && ev.some((e) => e.kind === "jump" && e.dash));
  assert.ok(a.jump && a.jump.dash);
  assert.equal(JP.clear(a.jump), false, "a dash is low");
  let n = 0;
  while (a.jump && n < 60) { AB.step(a, DT); n++; }
  AB.input(a, { move: null });
  assert.ok(Math.abs(me(a).x - x1 - IT.DASH_LEN) < 4, `dashed ${Math.round(me(a).x - x1)} px (from ${Math.round(x1 - x0)} px of walking)`);
  assert.ok(n * DT <= JP.DASH.s + 2 * DT, "quick");
  assert.ok(IT.relicWait(a.ist, a.inst.time) > 11, "then it waits");
  assert.deepEqual(AB.useRelic(a), []);
  // standing still it dashes the way it faces; with cards open it keeps its breath (no wait spent)
  const b = field(26, { relic: "wayfarers_whistle" });
  me(b).face = -1;
  const bx = me(b).x;
  // (west of the run's west end may be anything: only that it never dashes east)
  AB.useRelic(b);
  steps(b, 12);
  assert.ok(me(b).x <= bx + 0.5);
  const c = field(26, { relic: "wayfarers_whistle" });
  c.seal = { thing: 0, kind: "satchel", got: 0, need: 1 };
  assert.deepEqual(AB.useRelic(c), []);
  assert.equal(IT.relicWait(c.ist, c.inst.time), 0);
  // a low attack that lands in the middle of the dash lands on it
  const d = field(26, { relic: "wayfarers_whistle" });
  const hp = me(d).hp, f = d.foes[0];
  AB.input(d, { move: { x: 1, y: 0 } });
  AB.useRelic(d);
  d.zones.push({ id: ++d.seq, kind: "line", x: me(d).x - 10, y: me(d).y - HIT_UP, dx: 1, dy: 0, w: 30, len: 140, move: "bolt", element: "dusk", foe: f.id, t: 0, warn: 0.12, landed: false, hit: false, look: null, after: null, high: false });
  steps(d, 8);
  assert.ok(me(d).hp < hp, "hit in the dash");
});

test("Thunder clog: landing from a second jump shoves a foe near back a step and hurts nothing; a first jump does not", () => {
  const set = (items) => { const a = field(27, { items }); const f = a.foes[0]; Object.assign(f, { x: me(a).x + 26, y: me(a).y, hp: f.max, state: "wander" }); return { a, f }; };
  const one = set({ thunder_clog: 1, skipping_stone: 1 });
  const d0 = one.f.x - me(one.a).x;
  leap(one.a, { dir: { x: 0, y: 0 } });
  assert.ok(Math.abs(one.f.x - me(one.a).x - d0) < 6, "one jump: no shove");
  steps(one.a, 15); // (the wait on the ground before the next jump)
  Object.assign(one.f, { x: me(one.a).x + 26, y: me(one.a).y });
  const ev = leap(one.a, { dir: { x: 0, y: 0 }, again: 1 }).ev;
  assert.deepEqual(ev.filter((e) => e.kind === "jump").map((e) => e.n), [1, 2]);
  assert.ok(ev.some((e) => e.kind === "item-proc" && e.do === "shove"));
  assert.ok(one.f.x - me(one.a).x > 26 + IT.SHOVE_PX - 6, `shoved to ${Math.round(one.f.x - me(one.a).x)} px`);
  assert.equal(one.f.hp, one.f.max, "no damage");
  // out of reach it is left alone; without the clog two jumps shove nothing
  const far = set({ thunder_clog: 1, skipping_stone: 1 });
  Object.assign(far.f, { x: me(far.a).x + 70 });
  leap(far.a, { dir: { x: 0, y: 0 }, again: 1 });
  assert.ok(Math.abs(far.f.x - me(far.a).x - 70) < 6);
  const no = set({ skipping_stone: 1 });
  assert.ok(!leap(no.a, { dir: { x: 0, y: 0 }, again: 1 }).ev.some((e) => e.kind === "item-proc" && e.do === "shove"));
  assert.equal(IT.amount({ thunder_clog: 3 }, "thunder_clog"), 60, "a wider shove a copy");
});

test("Lamplighter's wick: each landing leaves a light for 4 s, a foe standing in it misses its next attack, six lights at most", () => {
  const a = field(28, { items: { lamplighters_wick: 1 } });
  const f = a.foes[0];
  const ev = leap(a, { dir: { x: 0, y: 0 } }).ev;
  assert.ok(ev.some((e) => e.kind === "item-proc" && e.do === "light"));
  assert.equal(a.lights.length, 1);
  assert.equal(AB.view(a).adv.lights.length, 1);
  assert.ok(/misses its next attack/.test(IT.itemById("lamplighters_wick").text), "the item's text says it");
  Object.assign(f, { x: me(a).x + 20, y: me(a).y });
  const hp = f.hp, speed = f.slowK;
  const seen = steps(a, 3);
  assert.equal(seen.filter((e) => e.kind === "dazzled" && e.foe === f.id).length, 1, "dazzled once");
  assert.equal(f.dazed, true);
  assert.equal(AB.view(a).adv.foes.find((o) => o.id === f.id).dazed, true, "the screen can mark it");
  assert.equal(f.slowK, speed, "no slow any more");
  steps(a, 20);
  assert.equal(a.lights.length, 1);
  assert.equal(f.dazedBy.length, 1, "the same light dazzles it once");
  // its next attack misses, every wave of it; the one after lands
  const strike = () => {
    f.nextAt = 0; f.state = "chase"; Object.assign(f, { x: me(a).x + 20, y: me(a).y });
    const out = []; let n = 0;
    while (n++ < 400 && !out.some((e) => e.kind === "dazzle-miss" || (e.kind === "hit" && e.target === "me"))) { me(a).grace = 0; Object.assign(f, { x: me(a).x + 20, y: me(a).y }); out.push(...AB.step(a, DT)); }
    return out;
  };
  const first = strike();
  assert.ok(first.some((e) => e.kind === "dazzle-miss"), "the dazzled attack misses");
  assert.ok(!first.some((e) => e.kind === "hit" && e.target === "me"), "and does no harm");
  assert.equal(f.dazed, false);
  assert.ok(f.dazeRest > a.inst.time - 6 && f.dazeRest <= a.inst.time + IT.LIGHT.rest, "then a rest before a light can dazzle it again");
  assert.ok(!AB.view(a).adv.foes.find((o) => o.id === f.id).dazed);
  a.lights.length = 0; f.dazeRest = 0;
  const second = strike();
  assert.ok(second.some((e) => e.kind === "hit" && e.target === "me"), "the next one lands");
  assert.ok(f.hp >= hp, "a light never hurts");
  // a new light dazzles it again only after the rest; a guardian never
  f.dazeRest = a.inst.time + 5;
  a.lights.push({ id: 9001, x: f.x, y: f.y, r: IT.LIGHT.r, at: a.inst.time, until: a.inst.time + 4 });
  steps(a, 3);
  assert.equal(f.dazed, false, "resting");
  f.dazeRest = 0;
  steps(a, 3);
  assert.equal(f.dazed, true, "a new light, after the rest");
  assert.match(readFileSync(new URL("../../web/js/game/advbattle.js", import.meta.url), "utf8"), /if \(f\.leave \|\| f\.guardian \|\| f\.dazed \|\|/, "never a guardian");
  // never more than six lights
  const b = field(28, { items: { lamplighters_wick: 9 } });
  for (let k = 0; k < 9; k++) { leap(b, { dir: { x: 0, y: 0 } }); steps(b, Math.ceil((JP.JUMP.wait + 0.05) / DT)); }
  assert.ok(b.lights.length <= IT.LIGHT.most && b.lights.length >= 5, `${b.lights.length} lights`);
});

test("with every one of them held and Jump kept down, jumping without looking is still clear under half the time", () => {
  const a = field(29, { items: { skipping_stone: 3, thistledown_cloak: 2, springy_moss: 3, wisp_bottle: 1, unmoored_shoes: 1, landing_bell: 1, lamplighters_wick: 1, thunder_clog: 1 } });
  let clear = 0, n = 0;
  for (let i = 0; i < 1800; i++) {
    if (i % 300 === 0) put(a, a.field.x, a.field.y);
    AB.input(a, { jump: { x: 0, y: 0 }, jumpHold: true });
    AB.step(a, DT);
    n++;
    if (a.jump && JP.clear(a.jump)) clear++;
  }
  assert.ok(clear / n > 0.2 && clear / n < 0.5, `clear ${(clear / n).toFixed(2)} of the time`);
});

test("off: an area plays the same moments whether or not a run happens to hold them (nothing reads them)", () => {
  const all = Object.fromEntries(NEW.map((id) => [id, 2]));
  const play = (items) => {
    const a = area(31, { jump: false, items, foes: ["thornhog"] });
    const out = [];
    for (let i = 0; i < 400; i++) {
      if (i === 30) AB.input(a, { goTo: { x: me(a).x + 90, y: me(a).y + 40 } });
      if (i % 40 === 0) AB.input(a, { jump: true, jumpHold: true });
      const ev = AB.step(a, DT);
      const m = me(a);
      out.push([Math.round(m.x * 100), Math.round(m.y * 100), Math.round(m.hp * 100), m.spd, ev.map((e) => e.kind).join(",")].join("|"));
    }
    return out.join("\n");
  };
  assert.equal(play(all), play({}));
});
