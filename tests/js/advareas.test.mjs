// Adventure mode's areas (advareas.js) and their hazards (advhazards.js): every area after Willow falls, dressed on a
// real battle map, walkable end to end; each hazard always warns before it acts; the doors keep the run's rules.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as battlemap from "../../web/js/game/battlemap.js";
import * as AR from "../../web/js/game/advareas.js";
import * as HZ from "../../web/js/game/advhazards.js";
import { existsSync, readFileSync } from "node:fs";

const PAL = new Set(readFileSync(new URL("../../game/palette-resurrect64.gpl", import.meta.url), "utf8").match(/#[0-9a-f]{6}/g).map((c) => c.slice(1))); // (the one palette file)
const NEW = AR.AREA_IDS.filter((id) => !AR.AREAS[id].built);
const dressed = (id, seed = 11, variant = null) => {
  const a = AR.AREAS[id];
  const map = battlemap.generateMap(seed, { theme: a.theme, cols: a.cols, rows: a.rows });
  return AR.dressMap(map, id, AR.seeded(seed), battlemap, variant);
};
/** Every walkable tile reachable from the player's start (4-way, props block). */
function reach(map) {
  const { cols, rows } = map, seen = new Uint8Array(cols * rows);
  const ok = (i) => battlemap.TERRAIN[map.tiles[i]] && battlemap.TERRAIN[map.tiles[i]].walk && !map.propTiles[i];
  const s = Math.floor(map.starts.me.y / 16) * cols + Math.floor(map.starts.me.x / 16);
  const q = [s]; seen[s] = 1;
  while (q.length) {
    const i = q.pop(), x = i % cols, y = Math.floor(i / cols);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const xx = x + dx, yy = y + dy, j = yy * cols + xx;
      if (xx < 0 || yy < 0 || xx >= cols || yy >= rows || seen[j] || !ok(j)) continue;
      seen[j] = 1; q.push(j);
    }
  }
  return seen;
}

test("every area has its row: a theme that exists, the run order, its look, its foes and its door word", () => {
  const tiers = {};
  for (const [id, a] of Object.entries(AR.AREAS)) {
    assert.ok(battlemap.THEMES[a.theme], `${id}: theme ${a.theme}`);
    assert.ok(a.name && a.feel && a.word.length >= 2, id);
    assert.ok(a.variants.length >= (a.hidden ? 1 : 2), `${id}: 2-3 variants`);
    for (const c of a.ramps) assert.ok(PAL.has(c), `${id}: ${c} is in the game's palette`);
    assert.ok(["adventure", "adventure_spots", "adventure_deep", "adventure_archive", "adv_starts"].includes(a.flag), id);
    // (a starting area made from what is already there, prototype adv_starts: tier 1, a first area's guardian borrowed
    // until it has its own; its own rules are tests/js/advstarts.test.mjs)
    const borrowed = a.flag === "adv_starts";
    if (borrowed) assert.equal(a.tier, 1, id); else (tiers[a.tier] ||= []).push(id);
    if (a.hidden) assert.equal(a.guardian, null, `${id}: no guardian in a hidden place`);
    else if (borrowed) assert.ok(["shore", "willow"].includes(a.guardian), `${id}: a first area's guardian, borrowed`);
    else assert.equal(a.guardian, id, `${id}: GUARDIANS is keyed by the area`);
    if (!a.built) {
      assert.ok(AR.AREA_PROPS[a.landmark] && AR.AREA_PROPS[a.landmark].landmark, `${id}: its landmark`);
      for (const [p] of a.props) assert.ok(AR.AREA_PROPS[p], `${id}: prop ${p}`);
      for (const [d] of a.decals) assert.ok(AR.AREA_DECALS[d], `${id}: decal ${d}`);
      assert.ok(a.props.length + a.decals.length + 1 >= 3, id);
    }
  }
  assert.deepEqual(tiers[1].sort(), ["shore", "willow"]);
  assert.deepEqual(tiers[2].sort(), ["ember", "storm"]);
  assert.deepEqual(tiers[3].sort(), ["grotto", "mistmere"]);
  assert.deepEqual(tiers[4].sort(), ["dungeon", "fort", "mines"]);
  assert.deepEqual(tiers[5], ["archive"]);
  assert.deepEqual(tiers[0].sort(), ["market", "steps"]);
  // the six fishing spots, each on its own pond (fishing progress opens them)
  assert.deepEqual(["shore", "willow", "ember", "storm", "grotto", "mistmere"].map((id) => AR.AREAS[id].pond), ["tide", "grove", "ember", "spark", "stone", "dusk"]);
});

test("the new ground and props: each drawn as an existing piece until its art lands, and built round a foe", () => {
  for (const [id, g] of Object.entries(AR.GROUND)) {
    assert.ok(battlemap.TERRAIN[g.stand], `${id}: stand-in ${g.stand}`);
    if (g.like) assert.ok(battlemap.TERRAIN[g.like], `${id}: like ${g.like}`);
    assert.ok(AR.AREAS[g.area], id);
    if (g.story) assert.ok([...Object.values(AR.LOCALS).flat(), ...AR.MAKINGS].includes(g.story), `${id}: ${g.story}`);
  }
  for (const [id, p] of Object.entries(AR.AREA_PROPS)) {
    // (drawn as an existing prop, or as a drawn piece of the areas' own: the big frosted trees as their small ones)
    assert.ok(battlemap.PROPS[p.stand] || (AR.AREA_PROPS[p.stand] && AR.AREA_PROPS[p.stand].drawn), `${id}: stand-in ${p.stand}`);
    if (p.story) assert.ok([...Object.values(AR.LOCALS).flat(), ...AR.MAKINGS].includes(p.story), `${id}: ${p.story}`);
  }
  for (const [id, d] of Object.entries(AR.AREA_DECALS)) assert.ok(battlemap.DECALS[d.stand], `${id}: stand-in ${d.stand}`);
  // every local foe of every new area has something in its area built round it (the owner's 6.6)
  const told = new Set([...Object.values(AR.GROUND), ...Object.values(AR.AREA_PROPS), ...Object.values(AR.AREA_DECALS)].map((x) => x.story).filter(Boolean));
  const byHazard = { vent_toad: "vents", static_sprite: "lightning", tide_jelly: "tide", lure_wisp: "fog", moon_moth: "fog", tower_rook: "lightning",
    crossbow_scarecrow: "slits", cave_grub: "rock", glow_bat: "dark", crystal_lurker: "dark", bog_maw: "fog" };
  for (const id of NEW) for (const f of AR.LOCALS[id]) assert.ok(told.has(f) || byHazard[f], `${id}: nothing built round ${f}`);
});

test("each new area dresses a real map: its own ground shows, the landmark stands, and nowhere is cut off", () => {
  const count = (seen) => seen.reduce((s, v) => s + v, 0);
  for (const id of NEW) {
    for (const seed of [3, 11]) {
      const before = battlemap.generateMap(seed, { theme: AR.AREAS[id].theme, cols: AR.AREAS[id].cols, rows: AR.AREAS[id].rows });
      const was = count(reach(before));
      const map = dressed(id, seed);
      assert.equal(map.area, id);
      assert.equal(map.advTiles.length, map.tiles.length);
      const own = new Set(map.advTiles.filter((g) => AR.GROUND[g] && AR.GROUND[g].area === id));
      assert.ok(own.size >= 1, `${id}/${seed}: its own ground (${[...own]})`);
      for (let i = 0; i < map.tiles.length; i++) assert.ok(battlemap.TERRAIN[map.tiles[i]], `${id}: drawn tile ${map.tiles[i]}`);
      assert.ok(map.advProps.some((p) => p.landmark), `${id}/${seed}: its landmark`);
      assert.ok(map.advProps.length >= (AR.AREAS[id].hidden ? 3 : 6), `${id}/${seed}: props (${map.advProps.length})`);
      for (const p of map.props) assert.ok(battlemap.PROPS[p.id], `${id}: drawn prop ${p.id}`);
      for (const p of map.advProps) assert.ok(p.y >= Math.ceil(battlemap.PROPS[p.id].size[1] / 16) - 1, `${id}/${seed}: ${p.adv} hangs off the top (row ${p.y})`);
      // the area's props never cut a way off: every tile reachable without them still is (bar the props' own tiles)
      const withProps = reach(map);
      const bare = { ...map, propTiles: map.propTiles.slice() };
      for (const p of map.advProps) for (let k = 0; k < p.w; k++) bare.propTiles[p.y * map.cols + p.x + k] = null;
      const without = reach(bare);
      for (let i = 0; i < without.length; i++) if (without[i] && !bare.propTiles[i] && !map.propTiles[i]) assert.ok(withProps[i], `${id}/${seed}: tile ${i} cut off by a prop`);
      // and its own ground (bog, ink, rubble) keeps nearly all of the map in reach
      assert.ok(count(without) >= was * 0.9, `${id}/${seed}: reachable ${count(without)} of ${was}`);
    }
  }
});

test("breakable props (prototype breakable_props): a family the battle knows, never a landmark, a secret's or a hazard's", () => {
  const FAMILIES = ["stone", "wood", "plant", "crystal"];
  let some = 0;
  for (const [id, p] of Object.entries(AR.AREA_PROPS)) {
    if (!("breaks" in p)) continue;
    some++;
    assert.ok(FAMILIES.includes(p.breaks), `${id}: breaks as ${p.breaks}`);
    assert.ok(!p.landmark && !p.secret && !p.hazard && !p.water, `${id}: a landmark, secret, hazard or water prop never breaks`);
  }
  assert.ok(some >= 10, `breakable props: ${some}`);
  // a dressed map carries the family on the prop, and the landmark never has one
  for (const id of NEW) {
    const map = dressed(id, 5);
    for (const q of map.advProps) {
      if (q.landmark) assert.ok(!q.breaks, `${id}: the landmark ${q.adv} breaks`);
      else assert.equal(q.breaks, AR.AREA_PROPS[q.adv].breaks, `${id}: ${q.adv}`);
    }
  }
});

test("a drawn ground has its art, and once battlemap takes it (addGround) the map shows it as itself", () => {
  const drawn = Object.values(AR.GROUND).filter((g) => g.drawn);
  assert.ok(drawn.length >= 4, "the shore's four grounds are drawn");
  for (const g of drawn) {
    const files = [`${g.id}.png`, `${g.id}_fill.png`, ...(g.anim ? [`${g.id}_anim.png`, `${g.id}_fill_anim.png`] : [])];
    for (const f of files) assert.ok(existsSync(new URL(`../../web/game-art/battle/terrain/${f}`, import.meta.url)), `${g.id}: ${f}`);
  }
  // a battlemap stand-in with addGround (the real one may not have it yet): the shore then shows its own ground
  const added = [];
  // (TERRAIN without the drawn ids: an earlier test's dressMap may already have added them to the real battlemap)
  const bm = { ...battlemap, TERRAIN: Object.fromEntries(Object.entries(battlemap.TERRAIN).filter(([id]) => !drawn.some((d) => d.id === id))), addGround(id, name, text, o, rankAs) { added.push([id, rankAs]); this.TERRAIN[id] = { id, name, text, ...o }; } };
  assert.deepEqual(AR.registerGround({ TERRAIN: {} }), [], "no addGround: nothing");
  const a = AR.AREAS.shore;
  const map = AR.dressMap(battlemap.generateMap(7, { theme: a.theme, cols: a.cols, rows: a.rows }), "shore", AR.seeded(7), bm);
  assert.deepEqual(added.map(([id]) => id).sort(), drawn.map((g) => g.id).sort());
  for (const [id, rankAs] of added) assert.ok(battlemap.TERRAIN[rankAs], `${id} drawn above ${rankAs}`);
  assert.ok(map.tiles.some((g) => drawn.some((d) => d.id === g)), "the shore's own ground shows as itself");
  assert.equal(bm.TERRAIN.rock_pool.anim, true);
  assert.equal(bm.TERRAIN.shingle.speed, 1.1, "its own numbers win over its stand-in's");
  assert.deepEqual(AR.registerGround(bm), [], "a second call adds nothing");
});

test("a drawn prop has its picture, and once battlemap takes it (addProp) the map stands it as itself", () => {
  const drawn = Object.values(AR.AREA_PROPS).filter((p) => p.drawn);
  assert.ok(drawn.some((p) => p.id === "old_harbour"), "the shore's landmark is drawn");
  for (const p of drawn) assert.ok(existsSync(new URL(`../../web/game-art/battle/terrain/prop_${p.id}.png`, import.meta.url)), `prop_${p.id}.png`);
  const added = [];
  const PROPS = Object.fromEntries(Object.entries(battlemap.PROPS).filter(([id]) => !drawn.some((d) => d.id === id)));
  const bm = { ...battlemap, PROPS, addProp(id, name, w, h, foot, o) { added.push(id); this.PROPS[id] = { id, name, size: [w, h], foot, ...o, art: `battle/terrain/prop_${id}.png` }; } };
  assert.deepEqual(AR.registerProps({ PROPS: {} }), [], "no addProp: nothing");
  const a = AR.AREAS.shore;
  const map = AR.dressMap(battlemap.generateMap(7, { theme: a.theme, cols: a.cols, rows: a.rows }), "shore", AR.seeded(7), bm);
  assert.deepEqual(added.sort(), drawn.map((p) => p.id).sort());
  const lm = map.advProps.find((q) => q.landmark);
  assert.equal(lm.id, "old_harbour", "the landmark stands as itself");
  assert.equal(lm.w, AR.AREA_PROPS.old_harbour.foot);
  assert.deepEqual(AR.registerProps(bm), [], "a second call adds nothing");
});

test("a drawn decal is handed to battlemap (addDecal), and the map lays it as itself", () => {
  const fake = { sea_glass: true };
  const added = [];
  const DECALS = Object.fromEntries(Object.entries(battlemap.DECALS).filter(([id]) => !AR.AREA_DECALS[id]));
  const bm = { ...battlemap, DECALS, addDecal(id, on, o) { added.push(id); this.DECALS[id] = { id, on, variants: 4, size: [16, 16], ...o, art: `battle/terrain/decal_${id}.png` }; } };
  assert.deepEqual(AR.registerDecals({ DECALS: {} }), [], "no addDecal: nothing");
  const was = AR.AREA_DECALS.sea_glass.drawn;
  AR.AREA_DECALS.sea_glass.drawn = fake.sea_glass; // (as if its art had landed)
  try {
    const a = AR.AREAS.shore;
    let laid = false;
    for (let seed = 1; seed < 8 && !laid; seed++) {
      const map = AR.dressMap(battlemap.generateMap(seed, { theme: a.theme, cols: a.cols, rows: a.rows }), "shore", AR.seeded(seed), bm);
      laid = map.decals.some((d) => d.id === "sea_glass" && d.adv === "sea_glass");
    }
    assert.ok(added.includes("sea_glass"));
    assert.ok(laid, "sea glass lies on the shore as itself");
    assert.deepEqual(AR.registerDecals(bm), [], "a second call adds nothing");
  } finally { AR.AREA_DECALS.sea_glass.drawn = was; }
});

test("dressing is the same for the same seed, and a variant's look changes the ground", () => {
  const a = dressed("shore", 5), b = dressed("shore", 5);
  assert.deepEqual(a.advTiles, b.advTiles);
  assert.deepEqual(a.props, b.props);
  const plain = dressed("dungeon", 9, AR.AREAS.dungeon.variants[0]), wet = dressed("dungeon", 9, AR.AREAS.dungeon.variants[1]);
  const n = (m) => m.advTiles.filter((g) => g === "flooded_floor").length;
  assert.ok(n(wet) > n(plain), `flooded ${n(wet)} > ${n(plain)}`);
  assert.equal(AR.pickVariant("shore", 4, 0).loop, undefined, "loop 1 has no night-only variants");
  assert.ok(AR.pickVariant("shore", 4, 1).loop || AR.pickVariant("shore", 4, 1).light === "night", "Go deeper brings the night ones");
});

test("an area opens only with its prototype row and its fishing pond (no strength, only progress)", () => {
  const on = (rows) => (f) => rows.includes(f);
  assert.equal(AR.areaOpen("willow", { feature: on(["adventure"]) }), true);
  assert.equal(AR.areaOpen("shore", { feature: on(["adventure"]) }), false);
  assert.equal(AR.areaOpen("shore", { feature: on(["adventure", "adventure_spots"]) }), true);
  assert.equal(AR.areaOpen("ember", { feature: on(["adventure", "adventure_spots"]), pondOpen: (p) => p !== "ember" }), false);
  assert.deepEqual(AR.lockOf("ember", { feature: on(["adventure", "adventure_spots"]), pondOpen: () => false }), { pond: "ember" });
  assert.equal(AR.areaOpen("dungeon", { feature: on(["adventure", "adventure_spots"]) }), false);
  assert.equal(AR.areaOpen("archive", { feature: on(["adventure_archive"]) }), false, "nothing without the adventure row");
});

test("the doors: two arches to the next tier, a fogged one now and then, the sealed third at most once a run", () => {
  const all = { feature: () => true, pondOpen: () => true };
  const rand = AR.seeded(1);
  for (let k = 0; k < 200; k++) {
    const d1 = AR.doorsFor({ area: "shore", cleared: 1, seen: ["shore"] }, rand, all);
    assert.equal(d1.doors.length, 2);
    assert.deepEqual(d1.doors.map((d) => d.area).sort(), ["ember", "storm"]);
    assert.ok(d1.doors.every((d) => !d.fogged), "no fog at the first Waystone");
    const d2 = AR.doorsFor({ area: "storm", cleared: 2, seen: ["shore", "storm"] }, rand, all);
    assert.deepEqual(d2.doors.map((d) => d.area).sort(), ["grotto", "mistmere"]);
    assert.ok(d2.doors.filter((d) => d.fogged).length <= 1);
    const d3 = AR.doorsFor({ area: "grotto", cleared: 3, seen: ["shore", "storm", "grotto"] }, rand, all);
    assert.ok(d3.doors.length === 2 && d3.doors.every((d) => AR.AREAS[d.area].tier === 4), "the fourth zone is a deep place");
    const d4 = AR.doorsFor({ area: "fort", cleared: 4, seen: ["shore", "storm", "grotto", "fort"] }, rand, all);
    assert.deepEqual(d4.doors.map((d) => d.area), ["archive"], "four zones, then the Archive");
    assert.deepEqual(AR.doorsFor({ area: "archive", cleared: 5, seen: ["shore", "storm", "grotto", "fort", "archive"] }, rand, all).doors, [], "and nothing after it");
    assert.equal(AR.doorsFor({ area: "shore", cleared: 1, sealedShown: true }, rand, all).sealed, null, "once a run");
  }
  let fogged = 0, sealed = 0;
  for (let k = 0; k < 2000; k++) {
    const d = AR.doorsFor({ area: "ember", cleared: 2, seen: ["willow", "ember"] }, rand, all);
    if (d.doors.some((x) => x.fogged)) { fogged++; const f = d.doors.find((x) => x.fogged); assert.ok(f.chests > AR.DOORS.chests && f.guardianX > 1, "richer and harder"); }
    if (d.sealed) { sealed++; assert.ok(["market", "steps"].includes(d.sealed.area)); assert.equal(d.sealed.cards, AR.DOORS.sealedCards); }
  }
  assert.ok(fogged > 250 && fogged < 550, `fogged now and then: ${fogged}/2000`);
  assert.ok(sealed > 500 && sealed < 900, `sealed sometimes: ${sealed}/2000`);
  // after a hidden place the doors go on from the tier you left by (the engine passes tier 1 for it)
  for (let k = 0; k < 50; k++) {
    const after = AR.doorsFor({ area: "market", tier: 1, cleared: 2, seen: ["willow", "storm", "market"], sealedShown: true }, rand, all);
    assert.deepEqual(after.doors.map((d) => d.area).sort(), ["grotto", "mistmere"]);
    assert.equal(after.sealed, null);
  }
  // a locked spot is never a door; there is always a way on
  const noEmber = { feature: () => true, pondOpen: (p) => p !== "ember" };
  for (let k = 0; k < 50; k++) assert.deepEqual(AR.doorsFor({ area: "willow", cleared: 1, seen: ["willow"] }, rand, noEmber).doors.map((d) => d.area), ["storm"]);
  const none = { feature: (f) => f === "adventure", pondOpen: () => true };
  assert.ok(AR.doorsFor({ area: "willow", cleared: 1, seen: ["willow"] }, rand, none).doors.length >= 0);
  // the door's face: the road's word looked up in your language, or nothing under fog
  const face = AR.doorFace({ area: "ember", word: AR.AREAS.ember.word, element: "ember" }, (m) => (m === "fire" ? "نار" : null));
  assert.equal(face.word, "نار");
  assert.equal(AR.doorFace({ area: "ember", fogged: true, chests: 5 }).word, null);
});

// ---------- the hazards ----------
const HAZ_AREAS = Object.entries(HZ.AREA_HAZARDS).filter(([, p]) => p.length).map(([id]) => id);

/** Play a hazard for `secs`, a creature wandering about; returns its events with their time. */
function play(id, secs, seed = 4) {
  const map = dressed(id, seed);
  const rand = AR.seeded(seed + 1);
  const h = HZ.newHazard(id, map, rand);
  const out = [];
  let x = map.starts.me.x, y = map.starts.me.y, t = 0;
  const dt = 1 / 20;
  for (let s = 0; s < secs / dt; s++) {
    t += dt;
    x = Math.max(8, Math.min(map.width - 8, x + Math.sin(t * 0.37) * 60 * dt));
    y = Math.max(8, Math.min(map.height - 8, y + Math.cos(t * 0.23) * 60 * dt));
    const foes = [{ id: 1, x: x + 40, y }, { id: 2, x, y: y - 50 }];
    for (const e of HZ.stepHazard(h, dt, [{ id: "me", me: true, x, y }, ...foes])) out.push({ ...e, t });
  }
  return { h, map, out };
}

test("every area's hazard warns before it acts: nothing hurts without its cue shown at least a second before", () => {
  for (const id of HAZ_AREAS) {
    const { h, out } = play(id, 600);
    assert.ok(h, id);
    const warned = new Map();
    let acted = 0, hurts = 0;
    for (const e of out) {
      if (e.what === "warn") { warned.set(e.cue.id, e.t); continue; }
      if (!e.cue) continue;
      assert.ok(warned.has(e.cue.id), `${id}: ${e.what} without a warning`);
      assert.ok(e.t - warned.get(e.cue.id) >= HZ.WARN_MIN - 0.06, `${id}: ${e.what} warned only ${e.t - warned.get(e.cue.id)} s`);
      if (e.what === "hurt") hurts++; else acted++;
    }
    if (!["grotto", "mistmere"].includes(id)) assert.ok(acted > 3, `${id}: it acts (${acted})`); // (the dark and the fog only hide)
  }
});

test("Lantern bay's tide: a 5 s warning, low ground floods (slow) for 30 s, then ebbs, about every 90 s", () => {
  const { h, out } = play("shore", 400);
  const floods = out.filter((e) => e.what === "flood"), ebbs = out.filter((e) => e.what === "ebb");
  assert.ok(floods.length >= 3 && floods.length <= 5, `floods ${floods.length}`);
  assert.ok(ebbs.length >= floods.length - 1);
  const warn = out.find((e) => e.what === "warn" && e.cue.part === "tide");
  assert.ok(Math.abs(floods[0].t - warn.t - 5) < 0.1);
  const p = h.parts.tide;
  assert.ok(p.low.size > 20, `low ground ${p.low.size} tiles`);
  // while it floods, low ground is slow; high ground isn't
  const i = [...p.low][0], q = { x: (i % h.cols) * 16 + 8, y: Math.floor(i / h.cols) * 16 + 8 };
  p.state = "flood";
  assert.ok(HZ.hazardAt(h, q.x, q.y).speed < 1);
  p.state = "low"; h.cues = [];
  assert.equal(HZ.hazardAt(h, q.x, q.y).speed, 1);
  assert.equal(HZ.tideState(h), "low");
});

test("Ember springs' vents keep their own beat; a Vent toad beaten quiets its vent for good", () => {
  const { h, out } = play("ember", 120);
  const bursts = out.filter((e) => e.what === "burst");
  const v1 = h.parts.vents.list[0];
  const mine = bursts.filter((e) => Math.hypot(e.x - v1.x, e.y - v1.y) < 1).map((e) => e.t);
  for (let k = 2; k < mine.length; k++) assert.ok(Math.abs(mine[k] - mine[k - 1] - v1.beat) < 0.1, "the same rhythm every time");
  assert.equal(HZ.nearestVent(h, v1.x + 3, v1.y), v1.id);
  assert.ok(HZ.quietVent(h, v1.id));
  const later = [];
  for (let s = 0; s < 400; s++) later.push(...HZ.stepHazard(h, 0.05, []));
  assert.ok(!later.some((e) => e.what === "burst" && Math.hypot(e.x - v1.x, e.y - v1.y) < 1));
  // a burst hurts and pushes whoever stands in it, outward, unless shielded
  const c = HZ.HAZARD.vents;
  const h2 = HZ.newHazard("ember", dressed("ember", 4), AR.seeded(9));
  const v = h2.parts.vents.list[0];
  const got = [];
  for (let s = 0; s < 400; s++) got.push(...HZ.stepHazard(h2, 0.05, [{ id: "me", x: v.x + 10, y: v.y }, { id: "safe", x: v.x - 10, y: v.y, safe: true }]));
  const hurt = got.filter((e) => e.what === "hurt" && e.target === "me");
  assert.ok(hurt.length >= 1 && hurt[0].hurt === c.hurt && hurt[0].push[0] > 0);
  assert.ok(!got.some((e) => e.what === "hurt" && e.target === "safe"), "the energy shield: never hurt");
});

test("Stormwatch's lightning: marks near you, iron rods draw strikes off you; a rook calls one, a rook beaten calms it", () => {
  const map = dressed("storm", 4);
  const h = HZ.newHazard("storm", map, AR.seeded(3));
  const rods = h.parts.lightning.rods;
  assert.ok(rods.length >= 4);
  const r = rods[0];
  const c = HZ.callStrike(h, r.x + 20, r.y);
  assert.equal(c.shape.x, r.x, "drawn to the rod");
  assert.equal(c.hurt, 0, "a strike on a rod hurts nobody");
  const far = HZ.callStrike(h, r.x + 900, r.y + 900);
  assert.ok(far.hurt > 0);
  assert.ok(HZ.calmStorm(h, 5));
  const ev = [];
  for (let s = 0; s < 80; s++) ev.push(...HZ.stepHazard(h, 0.05, [{ id: "me", me: true, x: 400, y: 400 }]));
  assert.ok(!ev.some((e) => e.what === "warn" && e.cue.part === "lightning" && e.cue.id > far.id), "no new marks while calm");
  assert.ok(HZ.nearestRod(h, r.x, r.y) === r.id);
  assert.ok(HZ.chargeRod(h, r.id));
});

test("Crystal grotto's dark: a circle round you; hit crystals light and some light stays; a Rat Penat's lantern stays", () => {
  const h = HZ.newHazard("grotto", dressed("grotto", 4), AR.seeded(2));
  const me = { x: 300, y: 300 };
  assert.equal(HZ.lightAt(h, 300, 300, me), 1);
  assert.equal(HZ.lightAt(h, 600, 600, me), 0);
  HZ.lightCrystal(h, 600, 600);
  assert.equal(HZ.lightAt(h, 600, 600, me), 1);
  for (let s = 0; s < 40 * 20; s++) HZ.stepHazard(h, 0.05, []);
  assert.ok(HZ.lights(h).some((l) => l.x === 600 && l.r > 10), "some light stays");
  HZ.hangLantern(h, 900, 300);
  assert.ok(HZ.lightAt(h, 900, 300, me) === 1);
  assert.equal(HZ.lightAt(null, 1, 1), 1, "elsewhere it is never dark");
});

test("Mistmere's fog banks come in from beyond the edge; inside, foes are hidden and aim is shorter; moths pull and thin them", () => {
  const map = dressed("mistmere", 4);
  const h = HZ.newHazard("mistmere", map, AR.seeded(5));
  const b = h.parts.fog.banks[0];
  const inside = HZ.hazardAt(h, b.x, b.y);
  assert.ok(inside.hidden && inside.aim < 1);
  // a bank that drifts off the map comes back from beyond the far edge, never popping up over you
  for (let s = 0; s < 3000; s++) HZ.stepHazard(h, 0.1, []);
  const W = map.cols * 16;
  for (const q of h.parts.fog.banks) assert.ok(q.x > -q.w - 1 && q.x < W + q.w + 1);
  const fresh = HZ.newHazard("mistmere", map, AR.seeded(6));
  const wind = fresh.parts.fog.wind[0];
  fresh.parts.fog.banks[0].x = wind > 0 ? W + 500 : -500;
  HZ.stepHazard(fresh, 0.1, []);
  const nb = fresh.parts.fog.banks[0];
  assert.ok(wind > 0 ? nb.x + nb.w / 2 <= 0 : nb.x - nb.w / 2 >= W, "comes in from off the map");
  assert.ok(HZ.pullFog(h, 100, 100));
  const before = h.parts.fog.banks.map((q) => q.w * q.thin);
  HZ.thinFog(h, h.parts.fog.banks[0].x, h.parts.fog.banks[0].y);
  assert.ok(h.parts.fog.banks[0].thin < 1 && before.length);
});

test("the Sunken dungeon's water gates clank 2 s before they shut; a shut gate is a wall; a Grate rat beaten holds one open", () => {
  const map = dressed("dungeon", 4);
  const h = HZ.newHazard("dungeon", map, AR.seeded(3));
  assert.ok(h.parts.gates.list.length >= 2, `gates ${h.parts.gates.list.length}`);
  const g = h.parts.gates.list[0];
  const ev = [];
  for (let s = 0; s < 30 * 20; s++) ev.push(...HZ.stepHazard(h, 0.05, []).map((e) => ({ ...e, s })));
  const shut = ev.find((e) => e.what === "gate-shut" && e.cue.id && Math.hypot(e.x - g.x, e.y - g.y) < 1);
  assert.ok(shut, "it shuts");
  const w = ev.find((e) => e.what === "warn" && e.cue.id === shut.cue.id);
  assert.ok((shut.s - w.s) * 0.05 >= 1.95);
  g.open = false;
  assert.ok(HZ.blocks(h, g.x, g.y));
  assert.ok(HZ.holdGate(h, HZ.nearestGate(h, g.x, g.y)));
  assert.ok(!HZ.blocks(h, g.x, g.y));
  for (let s = 0; s < 60 * 20; s++) HZ.stepHazard(h, 0.05, []);
  assert.ok(g.open, "held open for good");
});

test("the Old fort's arrow slits, the Echo mines' carts and rock, the Archive's ink tide and shelves", () => {
  const fort = play("fort", 120);
  assert.ok(fort.h.parts.slits.list.length >= 3);
  assert.ok(fort.out.some((e) => e.what === "bolts"));
  const s = fort.h.parts.slits.list[0];
  assert.ok(HZ.quietSlit(fort.h, HZ.nearestSlit(fort.h, s.x, s.y)));
  const mines = play("mines", 200);
  assert.ok(mines.h.parts.carts.lines.length >= 1, "rails laid");
  assert.ok(mines.out.some((e) => e.what === "cart"));
  const sp = mines.h.parts.rock.spots[0];
  assert.ok(HZ.settleRoof(mines.h, sp.x, sp.y) >= 1);
  assert.ok(mines.h.parts.rock.spots[0].settled);
  const arch = play("archive", 200);
  assert.ok(arch.out.some((e) => e.what === "wave"));
  // the ink wave slows whoever it rolls over, while it rolls
  const h = arch.h;
  const wave = { kind: "band", axis: "x", at: 100, w: 56, x: 100, y: 0, dir: 1 };
  h.cues.push({ id: 999, part: "ink", what: "wave", shape: wave, warn: 2, t: 3, lasts: 10, slow: 0.5, acted: true, hits: new Set() });
  assert.equal(HZ.hazardAt(h, 100, 300).speed, 0.5);
  assert.equal(HZ.hazardAt(h, 400, 300).speed, 1);
});

test("no hazard where there is none; every function is safe with no hazard at all", () => {
  for (const id of ["willow", "market", "steps"]) assert.equal(HZ.newHazard(id, dressed(id === "willow" ? "shore" : id, 3), Math.random), null, id);
  assert.deepEqual(HZ.stepHazard(null, 1, []), []);
  assert.deepEqual(HZ.hazardAt(null, 1, 1), { speed: 1, hidden: false, aim: 1, wall: false });
  for (const f of [HZ.quietVent, HZ.holdGate, HZ.quietSlit]) assert.equal(f(null, 1), false);
  assert.equal(HZ.settleRoof(null, 0, 0), 0);
  assert.equal(HZ.callStrike(null, 0, 0), null);
  assert.equal(HZ.nearestVent(null, 0, 0), null);
  assert.equal(HZ.hazardView(null), null);
  const v = HZ.hazardView(play("shore", 30).h);
  assert.ok(v.tide && Array.isArray(v.cues));
});

// ---------- the secrets of the places after Willow falls (advsecrets.js), run in the real engine ----------
import * as AB from "../../web/js/game/advbattle.js";
import * as SX from "../../web/js/game/advsecrets.js";
import * as LBX from "../../web/js/game/livebattle.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng as rngX } from "../../web/js/game/genome.js";
import { HIT_UP } from "../../web/js/game/crowdbattle.js";
const askX = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const areaX = (area, seed) => AB.newArea({ area, team: fighters(null, wildTeam(rngX(seed), 3)), cards: 400, ask: askX, rand: rngX(seed + 1), seed, auto: true });
const meX = (a) => LBX.current(a.inst, "me");
const standAt = (a, p) => { const m = meX(a); m.x = p.x; m.y = p.y + HIT_UP; a.foes.forEach((f) => { f.leave = true; }); AB.step(a, 0.02); };

test("every secret row has a kind, a hint and an opening line; every area but the Market has one", () => {
  for (const [id, row] of Object.entries(AR.AREAS)) {
    if (row.built) continue;
    if (id !== "market") assert.ok((row.secrets || []).length >= 1, `${id} has a secret`);
    for (const s of row.secrets || []) {
      assert.ok(SX.SECRET_KINDS[s.kind], `${id}: ${s.kind} is a kind`);
      const L = SX.SECRET_LINES[s.kind];
      assert.ok(L && L.near && L.open, `${s.kind} has its lines`);
    }
  }
});

test("each secret is placed in the real engine, and opens onto a satchel of 1 real card and no letters", () => {
  for (const [id, row] of Object.entries(AR.AREAS)) {
    if (row.built || !(row.secrets || []).length) continue;
    for (const s of row.secrets) {
      if (["mound", "portal", "plates", "word_stones", "lantern_chain"].includes(s.kind)) continue; // (letters; a road; a crate to push; real cards: their own tests)
      let placed = 0, opened = 0;
      const chance = s.chance; s.chance = undefined; // (one placed by its chance: always, for this)
      for (const seed of [11, 12, 13]) {
        const a = areaX(id, seed);
        const t = a.things.find((x) => x.kind === s.kind && x.secret);
        if (!t) continue;
        placed++;
        const prize = a.things.find((x) => x.in === t.id && x.kind === "satchel");
        assert.ok(prize && prize.hidden && prize.free, `${id}/${s.kind}: a hidden, free satchel`);
        if (t.marks) { // a chain: a wrong step costs nothing; the right ones light, and the last opens it
          const m = meX(a), hp = m.hp;
          if (t.ordered) {
            const wrong = t.marks.find((q) => q.n !== 1);
            standAt(a, wrong);
            assert.equal(wrong.lit, false, `${s.kind}: out of order does not light`);
            assert.equal(meX(a).hp, hp, `${s.kind}: a wrong step does not hurt`);
          }
          for (const q of [...t.marks].sort((x, y) => x.n - y.n)) standAt(a, q);
          assert.ok(t.marks.every((q) => q.lit), `${id}/${s.kind}: all lit`);
          AB.step(a, 0.02);
        } else if (t.kind === "stair") { // under the sea until the tide's ebb shows the steps
          Object.assign(a.hazard.parts.tide, { state: "low", next: 60 });
          standAt(a, t);
          assert.equal(t.open, false, `${id}/stair: shut while the water covers it`);
          Object.assign(a.hazard.parts.tide, { state: "ebb", until: 6 }); // (as the tide's own ebb: 12 s after a flood)
          standAt(a, t);
        } else if (t.walk !== false) standAt(a, t); // a found place (or a guarded one with no guards to spawn)
        else { assert.ok(a.foes.some((f) => f.guard === t.id), `${id}/${s.kind}: guards stand round it`); for (const f of a.foes.filter((o) => o.guard === t.id)) { f.hp = 0; } continue; }
        if (t.open) { opened++; assert.equal(prize.hidden, false, `${id}/${s.kind}: the satchel shows`); }
      }
      s.chance = chance;
      assert.ok(placed >= 2, `${id}/${s.kind}: placed on most maps (${placed}/3)`);
      if (!s.guards || row.secrets.length) assert.ok(opened >= 1 || s.guards, `${id}/${s.kind}: opens (${opened})`);
    }
  }
});

import { hazardDrawer as HZD, floodCells, foamRim } from "../../web/js/game/advhazards-draw.js";
test("high tide is drawn as real water: whole tiles and corner pieces, never see-through squares over the beach", () => {
  const map = dressed("shore", 11), h = HZ.newHazard("shore", map, AR.seeded(11)), t = h.parts.tide;
  t.state = "flood";
  let drawn = 0, filled = 0;
  const ctx = new Proxy({ canvas: { width: 480, height: 300 } }, {
    get: (o, k) => (k in o ? o[k] : k === "drawImage" ? () => drawn++ : k === "fillRect" ? () => filled++ : k === "getTransform" ? () => null : () => ({ addColorStop() {} })),
    set: (o, k, v) => { o[k] = v; return true; },
  });
  const hz = HZD({ ctx, want: () => ({ width: 256, height: 64 }) }), before = [...map.tiles];
  hz.ground({ ...HZ.hazardView(h), cues: [] }, 1000);
  assert.ok(drawn >= floodCells(map, t.low).length, "every cell of the tide drawn");
  assert.equal(filled, 0, "no plain squares");
  assert.deepEqual(map.tiles, before, "the map itself (what you walk on) never changes");
});

test("the tide's foam follows the water's outline round its corners, and only there", () => {
  // a made-up edge sheet: each piece's water is its corners' quarters; and a foam picture whose rows hold their number
  const edge = { width: 64, data: new Uint8ClampedArray(64 * 64 * 4) }, foam = { width: 32, data: new Uint8ClampedArray(32 * 16 * 4) };
  const wet = (m, x, y) => !!(m & (1 << ((y > 7 ? 2 : 0) + (x > 7 ? 1 : 0))));
  for (let m = 0; m < 16; m++) for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (wet(m, x, y)) edge.data[((Math.floor(m / 4) * 16 + y) * 64 + (m % 4) * 16 + x) * 4 + 3] = 255;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 32; x++) { foam.data[(y * 32 + x) * 4] = y + 1; foam.data[(y * 32 + x) * 4 + 3] = 255; }
  const r = foamRim(edge, foam), at = (f, m, x, y) => r.data[((Math.floor(m / 4) * 16 + y) * r.width + f * 64 + (m % 4) * 16 + x) * 4];
  assert.equal(r.width, 128);
  assert.equal(at(1, 3, 5, 7), 1, "a straight edge: the foam's first row along it");
  assert.equal(at(1, 3, 5, 4), 4, "its fourth row four pixels in");
  assert.equal(at(1, 1, 7, 2), 1, "an outer corner: along both its sides");
  assert.equal(at(1, 1, 2, 7), 1);
  assert.equal(at(1, 7, 7, 7), 1, "an inner corner: round the point too, no square end");
  for (let m = 0; m < 16; m++) for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (!wet(m, x, y)) assert.equal(at(1, m, x, y), 0, `piece ${m}: none on the dry side`);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) assert.equal(at(1, 15, x, y), 0, "none in open water");
});

test("Lantern bay's sand mounds: walking onto one digs it open on a few of this run's letters, and nothing else", () => {
  let dug = 0;
  for (const seed of [11, 12, 13]) {
    const a = areaX("shore", seed);
    const ms = a.things.filter((x) => x.kind === "mound" && x.secret);
    assert.ok(ms.length >= 2, `seed ${seed}: mounds placed (${ms.length})`);
    assert.equal(ms.filter((m) => m.first).length, 1, "only the first tells the player");
    for (const m of ms) assert.ok(["sand", "wet_sand"].includes(a.ground.terrainAt(a.map, m.x, m.y).id), "on sand");
    assert.ok(!a.things.some((x) => ms.some((m) => x.in === m.id)), "no satchel behind a mound");
    const before = a.drops.filter((d) => d.kind === "letters").length;
    standAt(a, ms[0]);
    assert.ok(ms[0].open, "dug open");
    assert.ok(a.drops.filter((d) => d.kind === "letters").length > before || a.run.letters > 0, "letters dropped");
    dug++;
  }
  assert.equal(dug, 3);
});

test("Lantern bay has its Little Gull wreck on the map, and the wreck's secret stands by it", () => {
  let by = 0;
  for (const seed of [11, 12, 13]) {
    const a = areaX("shore", seed);
    const gull = (a.map.props || []).filter((p) => p.adv === "little_gull");
    assert.equal(gull.length, 1, `seed ${seed}: one Little Gull`);
    const t = a.things.find((x) => x.kind === "wreck" && x.secret);
    if (t && t.prop && t.prop[0] === gull[0].x && t.prop[1] === gull[0].y) by++;
  }
  assert.ok(by >= 2, `the wreck's hold is the Little Gull's on most maps (${by}/3)`);
});

import * as AX from "../../web/js/game/adventure.js";
test("a fog portal: placed by its chance in tier 2-4 areas; walked into, it adds a road to the Lost Steps after the Waystone", () => {
  for (const [id, row] of Object.entries(AR.AREAS)) {
    const has = (row.secrets || []).some((s) => s.kind === "portal");
    assert.equal(has, row.tier >= 2 && row.tier <= 4, `${id}: a portal only in tiers 2-4`);
  }
  const row = AR.AREAS.ember.secrets.find((s) => s.kind === "portal"), was = row.chance;
  row.chance = 1;
  try {
    const a = areaX("ember", 21);
    const t = a.things.find((x) => x.kind === "portal" && x.secret);
    assert.ok(t, "placed");
    assert.equal(a.run.portal, null);
    standAt(a, { x: t.x + 200, y: t.y });
    assert.ok(!t.open, "asleep until walked into");
    standAt(a, t);
    assert.ok(t.open, "woken");
    assert.equal(a.run.portal, "steps");
    assert.equal(AB.result(a).portal, "steps", "carried out of the area");
    const run = AX.newRun({ seed: 3, level: 1, first: "ember" });
    AX.areaDone(run, { ...AB.result(a), won: true });
    assert.equal(run.portal, "steps");
    assert.equal(AX.cleanRun(run).portal, "steps", "kept in a saved run");
    const all = { feature: () => true };
    const { doors, sealed } = AR.doorsFor({ ...run, tier: AX.runTier(run) }, () => 0.01, all);
    const road = doors.find((d) => d.portal);
    assert.ok(road && road.area === "steps", "a road to the Lost Steps");
    assert.ok(!sealed || sealed.area !== "steps", "the sealed door never doubles it");
    const none = AR.doorsFor({ ...run, portal: null, tier: AX.runTier(run) }, () => 0.01, all);
    assert.ok(!none.doors.some((d) => d.portal), "no portal, no road");
    const next = AB.newArea({ area: "storm", team: fighters(null, wildTeam(rngX(4), 3)), cards: 400, ask: askX, rand: rngX(5), seed: 5, auto: true, run });
    assert.equal(next.run.portal, null, "it counts only for the area it was woken in");
  } finally { row.chance = was; }
});

test("a whole run: RUN_STAGES stages, the Archive last, no zone twice, hidden places not counted (Chris, 2026-12-30)", () => {
  assert.equal(AR.RUN_STAGES, 5);
  const only = (...ids) => ({ feature: () => true, pondOpen: (p) => ids.includes(p) });
  for (const opts of [{ feature: () => true, pondOpen: () => true }, only("tide", "ember", "stone"), only()]) for (let seed = 1; seed <= 200; seed++) {
    const rand = AR.seeded(seed), run = AX.newRun({ seed, first: AR.firstArea(rand, opts) }), stages = [AR.stageOf(run)];
    for (let k = 0; k < 12 && run.stage !== "over"; k++) {
      AX.areaDone(run, { won: true, hp: [1] });
      if (run.stage === "over") break;
      const { doors, sealed } = AR.doorsFor({ ...run, tier: AX.runTier(run) }, rand, opts);
      if (sealed) { AX.enterArea(run, sealed.area, { sealed: true }); assert.equal(AR.stageOf(run), stages.at(-1), "a hidden place is no stage"); continue; }
      assert.ok(doors.length, `${run.seen}: a way on`);
      AX.enterArea(run, doors[0].area); stages.push(AR.stageOf(run));
      assert.deepEqual(AX.cleanRun(JSON.parse(JSON.stringify(run))).seen, run.seen, "saved as it is");
    }
    assert.ok(run.won && run.area === "archive");
    assert.equal(new Set(run.seen).size, run.seen.length, "nothing twice");
    if (opts.pondOpen("grove")) assert.deepEqual(stages, [1, 2, 3, 4, 5]);
    assert.equal(stages.at(-1), 5);
  }
});

test("a run saved before runs were longer goes on: from its third zone to a fourth, and to the Archive if it stood at its door", () => {
  const all = { feature: () => true, pondOpen: () => true }, old = { ...AX.newRun({ seed: 3, first: "shore" }), seen: ["shore", "storm", "grotto"], area: "grotto", cleared: 2 };
  const run = AX.areaDone(AX.cleanRun(old), { won: true, hp: [1] });
  assert.equal(AR.stageOf(run), 3);
  assert.ok(AR.doorsFor({ ...run, tier: 3 }, () => 0.5, all).doors.every((d) => AR.AREAS[d.area].tier === 4));
  const inArchive = AX.cleanRun({ ...old, area: "archive", seen: [...old.seen, "archive"], cleared: 3 });
  assert.equal(AR.stageOf(inArchive), 5);
  assert.ok(AX.areaDone(inArchive, { won: true, hp: [1] }).won);
});

test("the Lost Steps wait for 1,000 known words: no sealed door, no fog portal or its road before that (the owner, 2026-12-13)", () => {
  const knowing = (n) => ({ feature: () => true, pondOpen: () => true, known: () => n });
  assert.deepEqual(AR.lockOf("steps", knowing(999)), { words: 1000 });
  assert.equal(AR.areaOpen("steps", knowing(1000)), true);
  assert.equal(AR.areaOpen("market", knowing(0)), true, "the Quiet Market waits on no words");
  assert.equal(AR.areaOpen("steps", { feature: () => true }), true, "no count given (tests, tools): nothing waits on words");
  let r = 7;
  const rand = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  const count = (n) => {
    let steps = 0, market = 0, portal = 0;
    for (let k = 0; k < 1500; k++) {
      const d = AR.doorsFor({ area: "ember", cleared: 2, seen: ["willow", "ember"], portal: "steps" }, rand, knowing(n));
      if (d.sealed && d.sealed.area === "steps") steps++;
      if (d.sealed && d.sealed.area === "market") market++;
      if (d.doors.some((x) => x.portal)) portal++;
    }
    return { steps, market, portal };
  };
  const before = count(500), after = count(1000);
  assert.equal(before.steps, 0, "no sealed door to the Lost Steps before 1,000 words");
  assert.equal(before.portal, 0, "no portal road before 1,000 words");
  assert.ok(before.market > 100, "the sealed door still leads to the Quiet Market");
  assert.ok(after.portal === 1500, "a woken portal's road once 1,000 words are known");
  // the portal itself stands only where its road can be (asked of the run's roads as the area is made)
  const row = AR.AREAS.ember.secrets.find((s) => s.kind === "portal"), was = row.chance;
  row.chance = 1;
  try {
    const run = AX.newRun({ seed: 3, level: 1, first: "ember" });
    const make = (n) => AB.newArea({ area: "ember", team: fighters(null, wildTeam(rngX(4), 3)), cards: 400, ask: askX, rand: rngX(22), seed: 21, auto: true, run,
      roads: ({ portal = null } = {}) => AR.doorsFor({ ...run, cleared: 1, portal, tier: AX.runTier(run) }, () => 0.5, knowing(n)).doors });
    assert.ok(!make(999).things.some((x) => x.kind === "portal"), "no portal before 1,000 words");
    assert.ok(make(1000).things.some((x) => x.kind === "portal"), "a portal once they are known");
  } finally { row.chance = was; }
});

test("the Little Gull is washed up on the beach: its whole footing on sand, wet sand or shingle, never the grass", () => {
  for (let seed = 1; seed <= 40; seed++) {
    const map = dressed("shore", seed);
    const g = map.advProps.find((p) => p.adv === "little_gull");
    assert.ok(g, `seed ${seed}: the wreck is placed`);
    for (let k = 0; k < g.w; k++) for (const j of [g.y * map.cols + g.x + k, (g.y - 1) * map.cols + g.x + k]) {
      assert.ok(AR.AREA_PROPS.little_gull.on.includes(map.advTiles[j]), `seed ${seed}: ${map.advTiles[j]} under the wreck`);
    }
  }
});

test("plates and crates: push the crate along its lane onto the plate and the satchel shows; a lost crate slides back", () => {
  for (const id of ["dungeon", "fort"]) {
    const row = AR.AREAS[id].secrets.find((x) => x.kind === "plates"), was = row.chance;
    row.chance = 1;
    try {
      let solved = 0;
      for (const seed of [11, 12, 13]) {
        const a = areaX(id, seed);
        const t = a.things.find((x) => x.kind === "plates" && x.secret);
        if (!t) continue;
        const c = t.crate, prize = a.things.find((x) => x.in === t.id);
        assert.ok(prize && prize.hidden && prize.free, `${id}: a hidden, free satchel`);
        const T = 16, ux = Math.sign(t.x - c.x), uy = Math.sign(t.y - c.y);
        assert.equal(Math.hypot(t.x - c.x, t.y - c.y), 3 * T, "the plate three tiles down the crate's lane");
        // a crate taken far off slides back to its start (nothing lost)
        c.x = c.x0 + 10 * T * (ux || 1); AB.step(a, 0.02);
        assert.deepEqual([c.x, c.y], [c.x0, c.y0], `${id}: the lost crate is back`);
        // walk in behind it and push it home, a few pixels a step
        for (let k = -20; k <= 3 * T + 4 && !t.open; k += 3) standAt(a, { x: c.x0 + ux * (k - 12), y: c.y0 + uy * (k - 12) });
        assert.ok(t.done && t.open, `${id}/${seed}: the plate is pressed`);
        assert.equal(prize.hidden, false, `${id}: the satchel shows`);
        solved++;
      }
      assert.ok(solved >= 2, `${id}: placed and solved on most maps (${solved}/3)`);
    } finally { row.chance = was; }
  }
});

import * as CHX from "../../web/js/game/advchests.js";
test("word stones and the lantern chain: each lit by 1 real card with no letters and no item; the prize shows only once all are lit", () => {
  for (const [id, kind, mark, prizeKind] of [["storm", "word_stones", "stone", "satchel"], ["mistmere", "word_stones", "stone", "satchel"], ["mines", "lantern_chain", "lantern", "big"]]) {
    const row = AR.AREAS[id].secrets.find((x) => x.kind === kind), was = row.chance;
    row.chance = 1;
    try {
      let solved = 0;
      for (const seed of [11, 12, 13]) {
        const a = areaX(id, seed);
        const t = a.things.find((x) => x.kind === kind && x.secret);
        if (!t) continue;
        const marks = a.things.filter((x) => x.group === t.id), prize = a.things.find((x) => x.in === t.id);
        assert.ok(marks.length >= 3 && marks.every((x) => x.kind === mark && !x.secret && !x.open), `${id}/${seed}: ${marks.length} ${mark}s`);
        assert.ok(prize && prize.kind === prizeKind && prize.hidden && prize.free, `${id}: a hidden, free ${prizeKind}`);
        assert.deepEqual(CHX.roll(marks[0], () => 0.5, {}), [], "a stone or lantern holds nothing");
        a.run.letters = 0; // (they cost no letters)
        marks.forEach((m, i) => {
          const items = JSON.stringify(a.run.items);
          standAt(a, m);
          const near = AB.nearThing(a);
          assert.ok(near && near.thing === m.id && near.kind === mark && near.cards === 1 && near.letters === 0 && near.can, `${id}: the ${mark}'s button`);
          assert.ok(AB.openSeal(a, m.id).ok, "its seal opens");
          assert.ok(AB.view(a).adv.shield, "the shield is up while its card is open");
          const ev = AB.sealAnswer(a, { redo: false, correct: true }, Date.now() + 9000);
          AB.closeSeal(a);
          const lit = ev.find((e) => e.kind === "lit");
          assert.ok(m.lit && lit && lit.got === i + 1 && lit.need === marks.length, `${id}: lit ${i + 1} of ${marks.length}`);
          assert.ok(!ev.some((e) => e.kind === "satchel" || e.kind === "item"), "no item from a stone");
          assert.equal(JSON.stringify(a.run.items), items, "the satchel is unchanged");
          assert.equal(AB.nearThing(a), null, "a lit one is done with");
          AB.step(a, 0.02);
          if (i < marks.length - 1) assert.ok(!t.open && prize.hidden, `${id}: the prize waits (${i + 1} of ${marks.length})`);
        });
        AB.step(a, 0.02);
        assert.ok(t.open && !prize.hidden, `${id}/${seed}: every one lit, the prize shows`);
        assert.ok(marks.every((x) => x.spent), "they go quiet");
        solved++;
      }
      assert.ok(solved >= 2, `${id}: placed and solved on most maps (${solved}/3)`);
    } finally { row.chance = was; }
  }
});

test("openSea: the biggest water and big bodies at the map's edge are the sea; small pools and puddles, inland or at the edge, are not", () => {
  const cols = 30, rows = 20, g = Array(cols * rows).fill("sand");
  for (let y = 12; y < rows; y++) for (let x = 0; x < cols; x++) g[y * cols + x] = "deep_water"; // (the sea along the bottom)
  for (let y = 4; y < 7; y++) for (let x = 5; x < 9; x++) g[y * cols + x] = "shallows"; // (an inland pool, 12 tiles)
  g[0 * cols + 20] = g[0 * cols + 21] = "shallows"; // (a puddle at the top edge)
  const sea = AR.openSea(g, cols, rows, (t) => t === "deep_water" || t === "shallows");
  assert.equal(sea[15 * cols + 10], 1, "the sea");
  assert.equal(sea[5 * cols + 6], 0, "not the inland pool");
  assert.equal(sea[0 * cols + 20], 0, "not a puddle at the edge");
});

test("Lantern bay: wet sand and the tide only along the open sea (an inland pool keeps a plain bank), the tide's foam only where it meets dry land", () => {
  const W = (t) => t === "deep_water" || t === "shallows" || t === "kelp_bed"; // (kelp lies on the shallows, laid after the coast)
  let pools = 0;
  for (const seed of [11, 12, 13, 14, 15, 16]) {
    const map = dressed("shore", seed), { cols, rows } = map, tiles = map.advTiles || map.tiles;
    const sea = AR.openSea(map.tiles, cols, rows, W);
    const nearSea = (i, d) => { const x = i % cols, y = Math.floor(i / cols); for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < cols && yy < rows && sea[yy * cols + xx]) return true; } return false; };
    for (let i = 0; i < tiles.length; i++) if (tiles[i] === "wet_sand") assert.ok(nearSea(i, 3), `${seed}: wet sand at ${i % cols},${Math.floor(i / cols)} is by the open sea`);
    for (let i = 0; i < map.tiles.length; i++) if (W(map.tiles[i]) && !sea[i]) pools++;
    const h = HZ.newHazard("shore", map, AR.seeded(seed));
    const tide = h.parts.tide;
    for (const i of tide.low) assert.ok(nearSea(i, 9), `${seed}: the tide rises from the open sea only`);
    // its foam: on the drawn water's edge only (rim 15: none), so never where it faces the sea or at the map's border
    const cells = floodCells(map, tide.low);
    for (const { cx, cy, rim } of cells) {
      const at = [[cx - 1, cy - 1], [cx, cy - 1], [cx - 1, cy], [cx, cy]].map(([x, y]) => Math.max(0, Math.min(rows - 1, y)) * cols + Math.max(0, Math.min(cols - 1, x)));
      at.forEach((i, k) => { if (tide.low.has(i) || W(map.tiles[i])) assert.ok(rim & (1 << k), `${seed}: no foam facing the water (${map.tiles[i]} at ${cx},${cy})`); });
    }
    assert.ok(cells.filter((c) => c.rim !== 15).length > 10, `${seed}: foam along the dry side`);
  }
  assert.ok(pools > 0, "the maps tried have inland pools to keep plain");
});
