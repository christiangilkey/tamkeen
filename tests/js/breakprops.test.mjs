// Breakable props (prototype "breakable_props", the owner 2026-12-12): "rocks, trees and many other obstacles shouldn't
// block attacks, they should break instead and allow attacks to pass through". A shot or a beam that meets a rock, a
// tree, a crate... breaks it and flies on; walls, landmarks and the built places' furniture still stop it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { rng } from "../../web/js/game/genome.js";
import { PROPS, TILE, breakFamily, breakProp, breakableAt, blocksShot, findPath, propBreaks } from "../../web/js/game/battlemap.js";
import { newLiveBattle, step, useNow } from "../../web/js/game/livebattle.js";
import * as AB from "../../web/js/game/advbattle.js";

const DT = 1 / 60;
const at = (c, r) => ({ x: c * TILE + 8, y: r * TILE + 8 });
const mk = (type, { moves = ["tackle"], species = "biped", hp = 100, atk = 20, def = 20, spd = 20 } = {}) =>
  ({ name: "", look: { species, beast: "test", type }, type, max: hp, hp, atk, def, spd, moves, heals: 2 });
/** One row of grass with props: a letter is a prop's foot tile (t tree, o boulder, W well). */
const KIND = { t: "tree_birch", o: "boulder", W: "well", c: "crate" };
function arena(row, starts, extra = {}) {
  const tiles = [], propTiles = [], props = [];
  [...row].forEach((ch, x) => { tiles.push("grass"); propTiles.push(KIND[ch] || null); if (KIND[ch]) props.push({ id: KIND[ch], x, y: 0, w: 1, flip: false, ...(extra[x] || {}) }); });
  return { seed: 1, theme: "meadow", cols: row.length, rows: 1, width: row.length * TILE, height: TILE, base: "grass", tiles, props, propTiles, starts };
}
function duel(map, breakProps, moves = ["tackle"]) {
  const b = newLiveBattle({ mine: [mk("ember", { moves })], theirs: [mk("grove")], map, rand: rng(7), breakProps });
  b.ai.foe = null;
  return b;
}
function run(b, secs) {
  const out = [];
  for (let t = 0; t < secs - 1e-9 && !b.quiz; t += DT) out.push(...step(b, DT));
  return out;
}
const kinds = (events, kind) => events.filter((e) => e.kind === kind);

test("which props break: rocks, trees, plants, crates; never walls, landmarks, the built places' furniture", () => {
  for (const id of ["boulder", "boulder_mossy", "rock_big_cracked", "stalagmite"]) assert.equal(breakFamily(id), "stone", id);
  for (const id of ["tree", "tree_willow", "pine_snowy", "palm_date", "log_fallen", "stump_big", "crate", "barrel"]) assert.equal(breakFamily(id), "wood", id);
  for (const id of ["bush_flower", "cactus_round", "mushroom_giant", "reeds", "bramble_hedge", "haystack"]) assert.equal(breakFamily(id), "plant", id);
  assert.equal(breakFamily("crystal_pink"), "crystal");
  for (const id of ["well", "statue", "pillar", "pillar_fallen", "brazier", "lamp_post", "stall", "throne", "chest", "water_wheel", "great_falls"]) assert.equal(breakFamily(id), null, id);
  for (const id of Object.keys(PROPS)) if (PROPS[id].fixed || PROPS[id].shape) assert.equal(breakFamily(id), null, id);
  // on the map: a prop marked solid, one a secret stands by, a landmark, an Adventure area's own prop drawn with another's picture
  assert.equal(propBreaks({ id: "tree", x: 0, y: 0, w: 2 }), "wood");
  for (const p of [{ solid: true }, { taken: true }, { landmark: true }, { adv: "wreck_rock" }]) assert.equal(propBreaks({ id: "rock_big", x: 0, y: 0, w: 2, ...p }), null, JSON.stringify(p));
  assert.equal(propBreaks({ id: "rock_big", adv: "wreck_rock", breaks: "stone" }), "stone", "unless the area says it breaks");
  assert.equal(propBreaks({ id: "tree_willow", adv: "tree_willow" }), "wood", "an area's scattered real prop breaks as itself");
});

test("breaking a prop takes it off the map without touching the map it was copied from", () => {
  const map = arena("..t...", { me: at(0, 0), foe: at(5, 0) });
  const copy = { ...map, tiles: map.tiles.slice() };
  const [x, y] = [2 * TILE + 8, 8];
  assert.equal(breakableAt(copy, x, y), true);
  assert.equal(blocksShot(copy, x, y), true);
  const gone = breakProp(copy, x, y);
  assert.deepEqual(gone, { id: "tree_birch", family: "wood", x: 2, y: 0, w: 1, flip: false });
  assert.equal(blocksShot(copy, x, y), false, "a shot crosses where it stood");
  assert.equal(copy.props.length, 0);
  assert.ok(copy.propTiles !== map.propTiles, "a new key for the ways-through cache");
  assert.equal(map.props.length, 1, "the arena itself is whole");
  assert.equal(map.propTiles[2], "tree_birch");
  assert.equal(breakProp(copy, x, y), null, "nothing left to break");
  assert.ok(findPath(copy, at(0, 0), at(5, 0), { type: "ember", species: "biped" }), "the way through is open");
});

test("with breakable props a shot breaks the tree in its way and flies on to hit; without, the tree stops it", () => {
  const row = "........t.........";
  const off = duel(arena(row, { me: at(3, 0), foe: at(15, 0) }), false);
  useNow(off, "me", "tackle");
  const evOff = run(off, 1.5);
  assert.equal(kinds(evOff, "hit").length, 0);
  assert.equal(kinds(evOff, "miss")[0].why, "wall");
  assert.equal(kinds(evOff, "prop-break").length, 0);

  const on = duel(arena(row, { me: at(3, 0), foe: at(15, 0) }), true);
  useNow(on, "me", "tackle");
  const evOn = run(on, 1.5);
  const br = kinds(evOn, "prop-break");
  assert.equal(br.length, 1, "the tree breaks");
  assert.equal(br[0].prop, "tree_birch");
  assert.equal(br[0].family, "wood");
  assert.equal(br[0].side, "me");
  assert.deepEqual([br[0].c, br[0].r, br[0].w], [8, 0, 1]);
  assert.equal(kinds(evOn, "hit").length, 1, "and the shot goes on to hit");
  assert.equal(on.map.propTiles[8], null);
});

test("a beam breaks every rock along it as it lands; a well (built) still stops shots", () => {
  const beam = duel(arena(".....o..o.........", { me: at(1, 0), foe: at(13, 0) }), true, ["dawn_ray"]);
  useNow(beam, "me", "dawn_ray");
  const ev = run(beam, 2.5);
  assert.equal(kinds(ev, "prop-break").length, 2);
  assert.equal(kinds(ev, "hit").length, 1);

  const well = duel(arena("........W.........", { me: at(3, 0), foe: at(15, 0) }), true);
  useNow(well, "me", "tackle");
  const evW = run(well, 1.5);
  assert.equal(kinds(evW, "hit").length, 0);
  assert.equal(kinds(evW, "prop-break").length, 0);
  assert.equal(kinds(evW, "miss")[0].why, "wall");
});

test("Adventure: the switch reaches the area's battle; a tree with a paper nest stays", () => {
  for (const seed of [3, 11, 23]) {
    const a = AB.newArea({ team: [mk("ember")], cards: 400, rand: rng(seed), seed, auto: true, breakProps: true });
    assert.equal(a.inst.breakProps, true);
    for (const n of a.nests) {
      const tree = a.map.props.find((p) => (p.x + p.w / 2) * TILE === n.x && (p.y + 1) * TILE === n.y);
      assert.ok(tree && tree.solid && !propBreaks(tree), `seed ${seed}: the nest's tree stands`);
    }
  }
  assert.equal(AB.newArea({ team: [mk("ember")], rand: rng(1), seed: 1 }).inst.breakProps, false, "off unless asked");
});

test("a prop with its own break strip bursts with it, and still breaks as its family (the grotto's pink crystal)", async () => {
  const { BREAK_STRIPS, breakStrip } = await import("../../web/js/game/battlemap.js");
  const { readFileSync, existsSync } = await import("node:fs");
  assert.equal(breakStrip("crystal_pink"), "break_crystal_pink");
  assert.equal(breakFamily("crystal_pink"), "crystal");
  assert.equal(breakStrip("crystal_cluster"), "break_crystal");
  assert.equal(breakStrip("boulder"), "break_stone");
  assert.equal(breakStrip("well"), null);
  for (const id of BREAK_STRIPS) {
    const f = new URL(`../../web/game-art/battle/terrain/break_${id}.png`, import.meta.url);
    assert.ok(existsSync(f), `break_${id}.png`);
    const png = readFileSync(f);
    assert.equal(png.readUInt32BE(20), 48, `break_${id}.png is 48 high`);
    assert.equal(png.readUInt32BE(16) % 48, 0, `break_${id}.png: whole 48 px frames`);
  }
  const UI = readFileSync(new URL("../../web/js/game/livebattle-ui.js", import.meta.url), "utf8");
  assert.match(UI, /strip: arena\.breakStrip\(ev\.prop\) \|\| `break_\$\{fam\}`/);
  assert.match(UI, /want\(`battle\/terrain\/\$\{k\.strip \|\| `break_\$\{k\.family\}`\}\.png`\)/);
});
