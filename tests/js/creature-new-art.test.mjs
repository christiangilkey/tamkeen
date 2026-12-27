// The creatures' new looks (prototype "creatures_new_art"; web/js/game/creatureart.js, beasts_new.js, made by
// tools/game_art/beasts.py build-new). Off: every creature and egg is what it was. On: a kind with a new look shows it
// in every stage, one without doesn't change, and nothing that isn't a picture is different.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";

const kept = new Map();
globalThis.localStorage = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };

const { PROTOTYPES, setPrototype } = await import("../../web/js/prototype.js");
const { BEASTS, ITEMS, canWear } = await import("../../web/js/game/data.js");
const { NEW_LOOKS } = await import("../../web/js/game/beasts_new.js");
const { newLook } = await import("../../web/js/game/creatureart.js");
const { animAt, beastHeight, dashOf, drawingOf, eggFile } = await import("../../web/js/game/render.js");
const { beastOf, bodyHue, describe, newGenome } = await import("../../web/js/game/genome.js");
const { fighter } = await import("../../web/js/game/battle.js");

const art = (f) => new URL(`../../web/game-art/${f}`, import.meta.url);
const pngSize = (f) => { const b = readFileSync(art(f)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
const SLOTS = ["hat", "face", "neck", "held", "back"];
const genomeOf = (id) => {
  const type = BEASTS.find((b) => b.id === id).type;
  for (let seed = 1; ; seed++) if (beastOf({ seed, type }).id === id) return { ...newGenome(seed, type), seed, type, growth: 0 };
};
beforeEach(() => { kept.clear(); PROTOTYPES.creatures_new_art.released = false; });

test("off (everyone today): every drawing and egg is the old one", () => {
  assert.equal(PROTOTYPES.creatures_new_art.released, false);
  for (const b of BEASTS) {
    assert.equal(newLook(b.id), null);
    const grown = drawingOf({ beast: b.id, size: "m" }), baby = drawingOf({ beast: b.id, size: "s" });
    assert.deepEqual(grown, { ...b, dir: `creature/beast/${b.id}/`, key: b.id });
    assert.deepEqual(baby, { ...b.young, id: b.id, dir: `creature/beast/${b.id}/hatchling/`, key: `${b.id}/s`, baby: true });
    assert.equal(eggFile(genomeOf(b.id)), `egg/${b.type}.png`);
    assert.equal(canWear(b.id, { slot: "back" }), !b.wings);
  }
});

test("on: a kind with a new look shows it as an egg, a baby and grown; the others don't change", () => {
  setPrototype(true);
  for (const b of BEASTS) {
    const n = NEW_LOOKS[b.id];
    const grown = drawingOf({ beast: b.id, size: "m" }), baby = drawingOf({ beast: b.id, size: "s" });
    assert.equal(grown.dir, n ? `creature/beast/new/${b.id}/` : `creature/beast/${b.id}/`);
    assert.equal(baby.dir, `creature/beast/${n && n.young ? "new/" : ""}${b.id}/hatchling/`, "no new baby yet: the old one");
    assert.equal(baby.baby, true);
    assert.equal(grown.anims, (n || b).anims);
    assert.equal(baby.anims, ((n && n.young) || b.young).anims);
    const g = genomeOf(b.id), own = n && n.egg ? `creature/beast/new/${b.id}/egg.png` : `egg/${b.type}.png`;
    assert.equal(eggFile(g), own, "by its genome");
    assert.equal(eggFile(describe(g)), own, "and by its look");
    // what decides its strength and its place in the game is the old entry's
    for (const k of ["id", "name", "type", "set", "plan", "hue"]) assert.equal(grown[k], b[k], `${b.id} ${k}`);
  }
  assert.equal(drawingOf({ beast: "cat", size: "m" }).dir, "creature/beast/new/cat/");
  assert.ok(beastHeight({ beast: "cat", size: "m" }) > beastHeight({ beast: "cat", size: "s" }));
});

test("an egg of an unknown element is still drawn", () => {
  for (const on of [false, true]) { setPrototype(on); for (const g of [null, undefined, {}, { type: "nope", seed: 4 }]) assert.match(eggFile(g), /^(egg\/ember|creature\/beast\/new\/\w+\/egg)\.png$/); }
});

test("nothing about the new look is kept: a creature, its strength and its colours are the same on and off", () => {
  const of = () => BEASTS.map((b) => { const g = { ...genomeOf(b.id), growth: 0.6 }; return [g, describe(g), bodyHue(g), { ...fighter({ tags: [], attacks: [] }, g), look: null }]; });
  const off = JSON.stringify(of());
  PROTOTYPES.creatures_new_art.released = true; // (this one alone: other prototypes may change battles)
  assert.equal(JSON.stringify(of()), off);
});

test("every new look's numbers and pictures agree, whatever number of frames its walk has", () => {
  for (const [id, n] of Object.entries(NEW_LOOKS)) {
    const old = BEASTS.find((b) => b.id === id);
    assert.ok(old, `${id} is one of the creatures`);
    for (const k of ["name", "type", "set", "plan", "hue"]) assert.ok(!(k in n), `${id}: ${k} stays in beasts.js`);
    if (n.egg) assert.deepEqual(pngSize(`creature/beast/new/${id}/egg.png`), [32, 32]);
    for (const [look, dir] of [[n, ""], ...(n.young ? [[n.young, "hatchling/"]] : [])]) {
      const [cw, ch] = look.anims.cell;
      assert.deepEqual(SLOTS.filter((s) => !look.sockets[s]), [], `${id}: all five points`);
      assert.ok([4, 8].includes(look.anims.idle.frames), "breathing, or a flier's eight ready-drawn frames");
      assert.ok(look.anims.walk.frames >= 6 && look.anims.walk.frames <= 8);
      assert.equal(!!look.anims.fly, n.wings, `${id}: flies exactly when it has wings`);
      for (const [name, a] of Object.entries(look.anims)) {
        if (name === "cell") continue;
        assert.equal(a.ms.length, a.frames);
        for (const s of SLOTS) { assert.equal(a.at[s].length, a.frames); assert.ok(a.at[s].flat().every((v) => Math.abs(v) <= 20)); }
        assert.deepEqual(pngSize(`creature/beast/new/${id}/${dir}${name}.png`), [cw * a.frames, ch * 2]);
        if (look.shirt) assert.deepEqual(pngSize(`creature/beast/new/${id}/${dir}${name}_shirt.png`), [cw * a.frames, ch]);
      }
    }
  }
});

test("Bayun's eight walking frames all come round, and it still walks when asked to fly", () => {
  setPrototype(true);
  const look = { beast: "cat", size: "m" }, a = NEW_LOOKS.cat.anims.walk;
  let t = 0; const seen = [];
  for (const ms of a.ms) { seen.push(animAt(look, "walk", t + 1).frame); t += ms; }
  assert.deepEqual(seen, [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.equal(animAt(look, "walk", t + 1).frame, 0);
  assert.equal(animAt(look, "fly", 0).anim, "walk");
});

test("a leap for a dash, a seat for a sleep: only where one is drawn, and only while the new look shows", () => {
  const fawn = { beast: "fawn", size: "m" }, griffin = { beast: "griffin", size: "m" };
  for (const b of BEASTS) for (const size of ["m", "s"]) { // off: a dash flies or walks, sleep is the idle
    const look = { beast: b.id, size };
    assert.equal(dashOf(look), "fly");
    assert.deepEqual(animAt(look, "rest", 700), animAt(look, "idle", 700));
  }
  setPrototype(true);
  assert.equal(animAt(fawn, dashOf(fawn), 5000).anim, "leap");
  assert.equal(animAt(fawn, "walk", 100).anim, "walk");
  assert.equal(animAt(griffin, "rest", 0).anim, "rest");
  assert.equal(animAt(griffin, "idle", 0).anim, "idle", "awake it stands");
  assert.equal(animAt(griffin, dashOf(griffin), 0).anim, "fly");
  assert.equal(animAt({ beast: "cat", size: "m" }, dashOf({ beast: "cat", size: "m" }), 0).anim, "walk");
});

test("a kind that lost its wings may wear something on its back only while its new look shows", () => {
  const cape = ITEMS.find((i) => i.slot === "back");
  const real = NEW_LOOKS.winged_fox;
  NEW_LOOKS.winged_fox = { ...NEW_LOOKS.cat, wings: false };
  try {
    assert.equal(canWear("winged_fox", cape), false);
    setPrototype(true);
    assert.equal(canWear("winged_fox", cape), true);
    assert.equal(canWear("griffin", cape), false);
  } finally { if (real) NEW_LOOKS.winged_fox = real; else delete NEW_LOOKS.winged_fox; }
});

test("no screen picks an egg's picture by itself: they all ask render.eggFile", () => {
  const root = new URL("../../web/js/", import.meta.url);
  const bad = [];
  (function walk(dir) {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const u = new URL(e.name + (e.isDirectory() ? "/" : ""), dir);
      if (e.isDirectory()) walk(u);
      else if (/\.js$/.test(e.name) && !/^(data|creatureart)\.js$/.test(e.name) && /["'`}]egg\/\$\{/.test(readFileSync(u, "utf8"))) bad.push(e.name);
    }
  })(root);
  assert.deepEqual(bad, []);
  assert.ok(existsSync(art("egg/dusk.png")), "the old eggs are still there");
});
