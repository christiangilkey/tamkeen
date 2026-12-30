// Shirts cut to fit the creatures drawn afresh (prototype "creature_shirts", with "creatures_new_art";
// web/js/game/shirtfit.js, cloth.js and <anim>_fit_shirt.png, made by tools/game_art/shirts.py). Off: a shirt is what it
// was. On: every shirt the game sells lies on every new creature that has a torso, grown and baby, in every action, with
// the very pixels of the art session's sheets; and nothing a player has or has on is changed.
import "./fixtures/before-new-year.mjs";
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const kept = new Map();
globalThis.localStorage = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };

const { PROTOTYPES } = await import("../../web/js/prototype.js");
const { BEASTS, ITEMS, canWear } = await import("../../web/js/game/data.js");
const { NEW_LOOKS } = await import("../../web/js/game/beasts_new.js");
const { CLOTH } = await import("../../web/js/game/cloth.js");
const { clothOf, layShirt } = await import("../../web/js/game/shirtfit.js");
const { PALETTE } = await import("../../web/js/game/skins.js");
const { composeCreature } = await import("../../web/js/game/render.js");
const { beastOf, newGenome } = await import("../../web/js/game/genome.js");
const { equip, fits, normalize, wearProblem } = await import("../../web/js/game/rules.js");
const { install, readPng } = await import("./minicanvas.mjs");
install();

const png = (f) => readPng(fileURLToPath(new URL(f, import.meta.url)));
const art = (id, baby, f) => png(`../../web/game-art/creature/beast/new/${id}/${baby ? "hatchling/" : ""}${f}.png`);
const SHIRTS = ITEMS.filter((it) => it.slot === "shirt").map((it) => it.id);
const LOOKS = Object.entries(NEW_LOOKS).flatMap(([id, n]) => [[id, false, n], ...(n.young ? [[id, true, n.young]] : [])]).filter(([, , b]) => b.shirt);
const actions = (b) => Object.keys(b.anims).filter((k) => k !== "cell");
const genomeOf = (id) => {
  const type = BEASTS.find((b) => b.id === id).type;
  for (let seed = 1; ; seed++) if (beastOf({ seed, type }).id === id) return { ...newGenome(seed, type), seed, type, growth: 1 };
};
const lookOf = (beast, equipped = {}, more = {}) => ({ beast, size: "m", stage: "juvenile", equipped, ...more });
const same = (a, b) => a.width === b.width && Buffer.compare(Buffer.from(a.data), Buffer.from(b.data)) === 0;
const different = (a, b) => { let n = 0; for (let i = 0; i < a.data.length; i += 4) if ([0, 1, 2, 3].some((k) => a.data[i + k] !== b.data[i + k])) n++; return n; };
beforeEach(() => { kept.clear(); PROTOTYPES.creatures_new_art.released = false; PROTOTYPES.creature_shirts.released = false; });

test("every shirt the game sells has a fabric in the game's colours, and no fabric is left over", () => {
  assert.deepEqual(SHIRTS.map((id) => id.slice(6)).sort(), Object.keys(CLOTH).sort());
  for (const id of SHIRTS) {
    const c = clothOf(id);
    assert.ok(c.ramps.length && c.ramps.every((r) => r.length === 3), id);
    for (const r of CLOTH[id.slice(6)].ramps) for (const h of r.split(" ")) assert.ok(PALETTE.includes(h), `${id} ${h}`);
    if (c.tile) for (const row of c.tile) for (const k of row) assert.ok(row.length === c.tile[0].length && k < c.ramps.length, id);
  }
  assert.equal(clothOf(undefined), null);
  assert.equal(clothOf("shirt/constructor"), null);
});

test("every new creature with a torso has a shirt in every frame of every action, grown and baby", () => {
  assert.equal(LOOKS.length, 34);
  for (const [id, baby, b] of LOOKS) for (const name of actions(b)) {
    const map = art(id, baby, `${name}_fit_shirt`), [cw, ch] = b.anims.cell, n = b.anims[name].frames, w = cw * n, who = `${id} ${baby ? "baby" : "grown"} ${name}`;
    assert.deepEqual([map.width, map.height], [w, ch * 3], who);
    for (let f = 0; f < n; f++) {
      let cloth = 0;
      for (let y = 0; y < ch; y++) for (let x = f * cw; x < (f + 1) * cw; x++) {
        const at = (l) => map.data.subarray(((l * ch + y) * w + x) * 4, ((l * ch + y) * w + x) * 4 + 4);
        const what = at(2);
        if (!what[3]) continue;
        assert.equal(what[2], 255);
        if (what[0] === 0) { cloth++; assert.ok((at(1)[0] & 3) < 3, who); } else assert.ok(what[0] - 2 < PALETTE.length, who);
      }
      const few = who === "treasure_golem baby attack" && f === 4 ? 1 : 10; // (Bulgasari curls up as it strikes: the final masks leave a glimpse of shirt there, accepted 2026-12-28)
      assert.ok(cloth >= few, `${who} ${f}: ${cloth} pixels of shirt`);
    }
  }
});

test("the shirts are the art session's, pixel for pixel (some frames of the approved sheets)", () => {
  const cases = JSON.parse(readFileSync(new URL("../fixtures/shirts/proofs.json", import.meta.url)));
  const sheet = png("../fixtures/shirts/proofs.png");
  assert.ok(cases.length >= 8);
  cases.forEach(({ id, baby, anim, frame, shirt, at: [px, py] }, n) => {
    const b = baby ? NEW_LOOKS[id].young : NEW_LOOKS[id], [cw, ch] = b.anims.cell, own = art(id, baby, anim), w = own.width;
    layShirt(own.data, w, ch, art(id, baby, `${anim}_fit_shirt`).data, clothOf(shirt), PALETTE);
    let seen = 0;
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      const i = (y * w + frame * cw + x) * 4, X = px + x, Y = py + y, j = ((n * 64 + Y) * sheet.width + X) * 4;
      const got = own.data[i + 3] ? [...own.data.subarray(i, i + 4)] : [0, 0, 0, 0];
      const want = X >= 0 && Y >= 0 && X < 80 && Y < 64 ? [...sheet.data.subarray(j, j + 4)] : [0, 0, 0, 0];
      if (want[3]) seen++;
      assert.deepEqual(got, want, `${id} ${anim} ${frame} ${shirt} at ${x}, ${y}`);
    }
    assert.ok(seen > 200);
  });
});

test("off: a shirt on a creature is what it was; on: only the new looks' shirts change", async () => {
  const wear = { shirt: "shirt/checked", hat: "hat/party_hat" };
  const frames = async () => Object.fromEntries(await Promise.all(["cat", "griffin", "jellyfish"].map(async (id) => [id, await composeCreature(lookOf(id, wear), { anim: "walk", frame: 1 })])));
  const old = await frames();
  PROTOTYPES.creature_shirts.released = true; // (alone it does nothing: the old looks have no such masks)
  const alone = await frames();
  for (const id of Object.keys(old)) assert.ok(same(alone[id], old[id]), id);
  PROTOTYPES.creatures_new_art.released = true;
  PROTOTYPES.creature_shirts.released = false;
  const before = await frames();
  PROTOTYPES.creature_shirts.released = true;
  const fit = await frames();
  assert.ok(different(fit.cat, before.cat) > 40);
  assert.ok(different(fit.griffin, before.griffin) > 40);
  assert.ok(same(fit.jellyfish, before.jellyfish)); // (never had one on)
});

test("a skin, what is held, a hat and a neck item go with a shirt: the cloth keeps its colours, the rest lies over it", async () => {
  PROTOTYPES.creatures_new_art.released = PROTOTYPES.creature_shirts.released = true;
  const pose = { anim: "idle", frame: 0 }, shirt = { shirt: "shirt/plain" }, teal = new Set(CLOTH.plain.ramps[0].split(" "));
  const count = (c) => { let n = 0; for (let i = 0; i < c.data.length; i += 4) if (c.data[i + 3] && teal.has([0, 1, 2].map((k) => c.data[i + k].toString(16).padStart(2, "0")).join(""))) n++; return n; };
  const plain = await composeCreature(lookOf("cat", shirt), pose), bare = await composeCreature(lookOf("cat"), pose);
  assert.ok(count(plain) - count(bare) > 100);
  const skin = { tint: { kind: "twin", hue: 200 } };
  assert.ok(count(await composeCreature(lookOf("cat", shirt, skin), pose)) > 100);
  const dressed = await composeCreature(lookOf("cat", { ...shirt, neck: "neck/scarf", hat: "hat/party_hat" }), pose);
  assert.ok(different(dressed, plain) > 20 && count(dressed) > 60);
  // Minairó's case makes room for a cape: no hole is left in the cloth where it was
  const his = await composeCreature(lookOf("fluffball", shirt), pose), caped = await composeCreature(lookOf("fluffball", { ...shirt, back: "back/cape_red" }), pose);
  assert.equal(count(caped), count(his));
});

test("Amabie has no place for a shirt, and is told so; whoever owns or wears one keeps it", () => {
  const it = ITEMS.find((x) => x.slot === "shirt"), g = genomeOf("jellyfish"), cat = genomeOf("cat");
  assert.equal(wearProblem(g, it), "");
  PROTOTYPES.creatures_new_art.released = true;
  assert.equal(wearProblem(g, it), "");
  PROTOTYPES.creature_shirts.released = true;
  assert.equal(wearProblem(g, it), "shirt");
  assert.equal(wearProblem(g, { id: "shirt/x", slot: "shirt" }), "shirt"); // (what Dress up asks for the whole slot)
  for (const b of BEASTS) assert.equal(canWear(b.id, it), b.id !== "jellyfish", b.id);
  assert.ok(fits(cat, it));
  // Dress up and the shop have words for it
  const src = (f) => readFileSync(new URL(`../../web/js/game/${f}`, import.meta.url), "utf8");
  assert.match(src("dressfeed-ui.js"), /shirt: "It has no place for a shirt\."/);
  assert.equal(src("shop.js").match(/=== "shirt" \?/g).length, 2);
  // a save where Amabie has a shirt on, opened, dressed and saved again with the switch on: nothing is gone
  const state = normalize({ coins: 5, owned: [it.id, "hat/party_hat"], roster: [{ ...g, equipped: { shirt: it.id, hat: "hat/party_hat" } }, { ...cat, equipped: {} }], active: 0 });
  assert.deepEqual(state.roster[0].equipped, { shirt: it.id, hat: "hat/party_hat" });
  assert.ok(state.owned.includes(it.id));
  state.creature ||= state.roster[0];
  equip(state, "shirt", it.id); // (refused quietly: it stays as it is)
  assert.equal(state.roster[0].equipped.shirt, it.id);
});
