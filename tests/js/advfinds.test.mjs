// Every Adventure item can be found (prototype adv_finds; the owner, 2026-12-13: "wire them in"): a fallen guardian
// leaves an item (its own Guardian item now and then), a secret's satchel sometimes holds a relic, the Fog altar gives a
// Fog-touched item and the Collector's cracked jar an Echo. With the prototype off, nothing changes.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as CH from "../../web/js/game/advchests.js";
import * as AB from "../../web/js/game/advbattle.js";
import * as IT from "../../web/js/game/advitems.js";
import { AREAS } from "../../web/js/game/advareas.js";
import { GUARDIANS } from "../../web/js/game/advfoes.js";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";

const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const area = (id, seed, finds) => AB.newArea({ area: id, team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask, rand: rng(seed + 1), seed, auto: true, finds });
const me = (a) => a.inst.mine[a.inst.me];
function allChests(fn) {
  const was = { ...CH.CHEST_CHANCE };
  for (const k of Object.keys(CH.CHEST_CHANCE)) CH.CHEST_CHANCE[k] = 1;
  try { return fn(); } finally { Object.assign(CH.CHEST_CHANCE, was); }
}
/** Stand at thing `t` and answer its cards; returns the events. */
function open(a, t) {
  Object.assign(me(a), { x: t.x, y: t.y });
  a.foes.forEach((f) => { f.leave = true; });
  assert.equal(AB.openSeal(a, t.id).ok, true, `${t.kind} opens`);
  const ev = [];
  for (let k = 1; k <= 20 && a.seal; k++) ev.push(...AB.sealAnswer(a, { remembered: true }, 1e6 + 7000 * k));
  AB.closeSeal(a);
  return ev;
}
const tierOf = (id) => IT.itemById(id).tier;
const withTier = (n) => Object.keys(AREAS).find((k) => AREAS[k].tier === n && GUARDIANS[k]);

test("it is out for everyone (released by the owner, 2026-12-14)", () => {
  assert.equal(PROTOTYPES.adv_finds.released, true);
});

test("every item and relic has a place it comes from", () => {
  const from = new Set();
  for (const kind of Object.keys(IT.CHESTS)) for (const tier of Object.keys(IT.CHESTS[kind])) for (const i of IT.itemsOfTier(tier)) from.add(i.id);
  for (const g of Object.values(GUARDIANS)) for (let r = 0; r < 1; r += 0.01) from.add(IT.guardianDrop(g.boss, () => r));
  for (let r = 0; r < 1; r += 0.01) { from.add(IT.rollFogTouched(() => r)); from.add(IT.rollEcho(() => r)); from.add(IT.rollRelic(() => r)); }
  for (const i of IT.ITEMS.filter(IT.inPlay)) assert.ok(from.has(i.id), `${i.id} can be found`);
  for (const r of IT.relicsInPlay()) assert.ok(from.has(r.id), `${r.id} can be found`); // (a relic behind a prototype only while it is on)
  for (const i of IT.itemsOfTier("guardian")) assert.ok(Object.values(GUARDIANS).some((g) => g.boss === i.guardian), `${i.id}'s guardian exists`);
});

test("the Fog altar gives a Fog-touched item and the cracked jar an Echo, each for 1 real card and no letters", () => {
  const r = rng(3);
  for (let i = 0; i < 50; i++) {
    assert.equal(tierOf(CH.roll({ kind: "altar" }, r)[0]), "fog");
    assert.equal(tierOf(CH.roll({ kind: "cracked_jar" }, r)[0]), "echo");
  }
  assert.deepEqual(CH.roll({ kind: "cracked_jar" }, r, { pebble_charm: 2 }), ["echo_pebble"], "an Echo whose partner is held comes first");
  assert.deepEqual(CH.priceOf({ kind: "altar" }, 3), { letters: 0, cards: 1 });
  assert.deepEqual(CH.priceOf({ kind: "cracked_jar" }, 3, 1.5), { letters: 0, cards: 1 });
});

test("where they stand: the altar from tier 2, the cracked jar from tier 3, and only with the prototype on", () => {
  allChests(() => {
    const kinds = (id, finds) => CH.chestsFor({ area: id, calm: false, rand: rng(5), finds }).map((c) => c.kind);
    for (const id of Object.keys(AREAS)) {
      const off = kinds(id, false), on = kinds(id, true), tier = AREAS[id].tier || 1;
      assert.ok(!off.includes("altar") && !off.includes("cracked_jar"), `${id}: nothing new with the prototype off`);
      assert.ok(!on.includes("fog_altar"), `${id}: the usable altar takes the inert one's place`);
      assert.equal(on.includes("altar"), tier >= 2, `${id} (tier ${tier}) altar`);
      assert.equal(on.includes("cracked_jar"), tier >= 3, `${id} (tier ${tier}) cracked jar`);
    }
  });
});

test("in the engine: opening the altar and the jar puts a Fog-touched item and an Echo in the bag", () => {
  const id = withTier(3);
  allChests(() => {
    const a = area(id, 11, true);
    a.run.items.lucky_feather = 1;
    const altar = a.things.find((t) => t.kind === "altar"), jar = a.things.find((t) => t.kind === "cracked_jar");
    assert.ok(altar && jar, "both stand in a tier 3 area");
    const ev = open(a, altar);
    const got = ev.find((e) => e.kind === "item");
    assert.ok(got && tierOf(got.item) === "fog", "a Fog-touched item");
    assert.equal(a.run.letters, 0, "no letters taken");
    open(a, jar);
    assert.ok(Object.keys(a.run.items).some((k) => IT.itemById(k) && IT.itemById(k).tier === "echo"), "an Echo");
    assert.equal(a.run.items.lucky_feather, undefined, "the Echo took its partner's copies");
  });
});

/** Wake the area's guardian and beat it; returns the events of its fall. */
function beatGuardian(a) {
  const way = a.things.find((t) => t.kind === "waystone");
  Object.assign(me(a), { x: way.x, y: way.y });
  AB.openSeal(a, way.id);
  for (let k = 1; k <= 20 && a.seal; k++) AB.sealAnswer(a, { remembered: true }, 1e6 + 7000 * k);
  AB.closeSeal(a);
  const g = a.foes.find((f) => f.guardian);
  assert.ok(g, "the guardian woke");
  const ev = [];
  AB.hurtFoe(a, g, g.hp + 1, ev);
  return ev;
}

test("a fallen guardian leaves an item in the bag: its own now and then, else an Uncommon; none with the prototype off", () => {
  const off = area("willow", 21, false);
  const before = IT.itemCount(off.run.items);
  assert.ok(!beatGuardian(off).some((e) => e.kind === "guardian-item"));
  assert.equal(IT.itemCount(off.run.items), before);
  let own = 0;
  for (let s = 0; s < 40; s++) {
    const a = area("willow", 100 + s, true);
    const n = IT.itemCount(a.run.items);
    const ev = beatGuardian(a);
    const gi = ev.find((e) => e.kind === "guardian-item");
    assert.ok(gi, "it leaves something");
    assert.equal(IT.itemCount(a.run.items), n + 1, "straight into the bag");
    assert.ok(gi.item === "silat_thorn" || tierOf(gi.item) === "uncommon", gi.item);
    if (gi.item === "silat_thorn") own++;
  }
  assert.ok(own >= 1 && own <= 15, `the Si'lat thorn ${own} times in 40`);
});

test("a secret's satchel holds a relic about 1 time in 3, with the prototype on only", () => {
  const count = (finds) => {
    let free = 0, relics = 0;
    for (let s = 0; s < 120; s++) {
      for (const id of ["willow", "shore", "grotto", "mistmere"]) {
        const a = area(id, 300 + s, finds);
        for (const t of a.things.filter((x) => x.kind === "satchel" && x.free)) {
          free++;
          if (t.holds && IT.relicById(t.holds[0])) relics++;
        }
      }
    }
    return { free, relics };
  };
  assert.equal(count(false).relics, 0);
  const on = count(true);
  assert.ok(on.free > 30, `secrets found: ${on.free}`);
  assert.ok(on.relics / on.free > 0.2 && on.relics / on.free < 0.47, `${on.relics} of ${on.free}`);
});

test("a relic taken from a satchel goes in the relic slot, not the bag", () => {
  const a = area("willow", 41, true);
  const t = { kind: "satchel", free: true, holds: ["storm_bottle"] };
  Object.assign(t, { id: 9999, x: me(a).x, y: me(a).y, open: false });
  a.things.push(t);
  const ev = open(a, t);
  assert.ok(ev.some((e) => e.kind === "relic" && e.item === "storm_bottle"));
  assert.equal(a.run.relic, "storm_bottle");
  assert.equal(a.run.items.storm_bottle, undefined);
});

test("a relic found while one is held: both are shown and the player keeps one; never a silent swap", () => {
  const a = area("willow", 43, true);
  const ev0 = [];
  AB.addItem(a, "fog_bell", ev0);
  assert.equal(a.run.relic, "fog_bell");
  const t = { kind: "satchel", free: true, holds: ["storm_bottle"], id: 9998, x: me(a).x, y: me(a).y, open: false };
  a.things.push(t);
  const ev = open(a, t);
  const offer = ev.find((e) => e.kind === "offer");
  assert.ok(offer, "a choice, not a swap");
  assert.deepEqual(offer.choices, ["storm_bottle", "fog_bell"]);
  assert.equal(a.run.relic, "fog_bell", "nothing changed yet");
  assert.ok(CH.choosing(t), "the player can come back to choose");
  const kept = AB.pickOffer(a, t.id, "fog_bell");
  assert.ok(!kept.some((e) => e.kind === "relic"), "keeping the old one changes nothing");
  assert.equal(a.run.relic, "fog_bell");
  // the new one taken instead, in another area
  const b = area("willow", 44, true);
  AB.addItem(b, "fog_bell", []);
  const u = { kind: "satchel", free: true, holds: ["rope"], id: 9997, x: me(b).x, y: me(b).y, open: false };
  b.things.push(u);
  open(b, u);
  AB.pickOffer(b, u.id, "rope");
  assert.equal(b.run.relic, "rope");
  // the very relic held, found again: an item instead
  const c = area("willow", 45, true);
  AB.addItem(c, "rope", []);
  const w = { kind: "satchel", free: true, holds: ["rope"], id: 9996, x: me(c).x, y: me(c).y, open: false };
  c.things.push(w);
  const evc = open(c, w);
  assert.ok(evc.some((e) => e.kind === "item") && !evc.some((e) => e.kind === "offer"));
});

test("with the prototype on, every chest an area rolls still finds a spot (the areas team's room check)", () => {
  const rng32 = (seed) => { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
  let rolled = 0, placed = 0;
  for (const id of Object.keys(AREAS).filter((k) => AREAS[k].tier >= 1 && AREAS[k].tier <= 4 && !AREAS[k].hidden)) for (let seed = 1; seed <= 3; seed++) {
    const a = area(id, seed, true);
    const r = rng32(Math.imul((seed ^ 0xc4e57) >>> 0, 2654435761) >>> 0); // (placeChests' own draws, advbattle.js)
    for (let k = 0; k < 4; k++) r();
    const want = CH.chestsFor({ ...a, rand: r });
    const kinds = new Set(want.map((c) => c.kind));
    const got = a.things.filter((t) => kinds.has(t.kind) && !t.free && !t.secret && t.kind !== "satchel" && t.kind !== "capsule").length;
    rolled += want.length; placed += Math.min(got, want.length);
    assert.ok(got >= want.length, `${id} seed ${seed}: ${got} of ${want.length} placed`);
  }
  assert.ok(rolled > 30 && placed === rolled);
});

test("with the prototype off, an area's random draws are exactly as before (the same things in the same places)", () => {
  for (const id of ["willow", "grotto", "mistmere"]) {
    const x = area(id, 77, false), y = area(id, 77, undefined);
    assert.deepEqual(x.things.map((t) => [t.kind, Math.round(t.x), Math.round(t.y)]), y.things.map((t) => [t.kind, Math.round(t.x), Math.round(t.y)]));
  }
});
