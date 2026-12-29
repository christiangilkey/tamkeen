// Adventure's new trees, rocks, bushes and mushrooms (prototype adv_new_props, newprops.js; approved 2026-12-28): only the
// picture changes. And the darker shadow of a pale creature on pale ground (paleshadow.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as AB from "../../web/js/game/advbattle.js";
import * as battlemap from "../../web/js/game/battlemap.js";
import * as NP from "../../web/js/game/newprops.js";
import { isPale } from "../../web/js/game/paleshadow.js";
import { AREAS } from "../../web/js/game/advareas.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const src = (f) => fs.readFileSync(new URL(`../../web/js/game/${f}`, import.meta.url), "utf8");
const area = (id, seed) => AB.newArea({ area: id, team: fighters(null, wildTeam(rng(seed), 3)), cards: 0, ask: () => null, rand: rng(seed + 1), seed, auto: false,
  run: { v: 1, seed, level: 1, area: id, seen: [id], cleared: 0, minutes: 0, letters: 0, items: {}, relic: null, cards: 0, beaten: {}, hp: [], loop: 0 } });
const size = (n) => { const b = fs.readFileSync(new URL(`../../web/game-art/battle/props/${n}.png`, import.meta.url)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

test("a hidden switch of its own, and the rules never hear of it", () => {
  assert.equal(PROTOTYPES.adv_new_props.released, false);
  assert.match(src("livebattle-ui.js"), /const NEWPROPS = ADV && feature\("adv_new_props"\) \? propsDrawer\(/);
  for (const line of src("livebattle-ui.js").split("\n").filter((l) => /NEWPROPS\b/.test(l) && !/const NEWPROPS/.test(l))) assert.match(line, /NEWPROPS && NEWPROPS\./, line.trim());
  for (const f of ["advbattle.js", "battlemap.js", "livebattle.js", "advareas.js"]) assert.doesNotMatch(src(f), /newprops|paleshadow/, f);
});

test("every picture is there, no taller than the prop it stands in for", () => {
  for (const f of NP.PICTURES) assert.ok(fs.existsSync(new URL(`../../web/game-art/${f}`, import.meta.url)), f);
  const mine = new Set([...NP.PICTURES, ...NP.PIECE_FILES, "battle/props/brass_lamp.png"]); // (the last: lampPiece, inside the Marid's lamp)
  for (const f of mine) assert.ok(fs.existsSync(new URL(`../../web/game-art/${f}`, import.meta.url)), f);
  assert.equal(mine.size, fs.readdirSync(new URL("../../web/game-art/battle/props/", import.meta.url)).length);
});

test("in every area: the map is untouched, the choice is settled by the place, a wide one only where there is room, a sandy foot only on sand, and sizes are mixed", () => {
  const worn = {};
  for (const id of Object.keys(AREAS)) for (const seed of [4, 9]) {
    const m = area(id, seed).map, before = JSON.stringify([m.props, m.tiles, [...(m.propTiles || [])]]);
    for (const p of m.props) {
      const n = NP.wears(m, p); assert.equal(n, NP.wears(m, { ...p })); if (!NP.WEAR_IDS.includes(p.id)) { assert.equal(n, null); continue; }
      assert.ok(n, p.id); (worn[p.id] = worn[p.id] || {})[n] = (worn[p.id][n] || 0) + 1;
      const [strip, h] = size(n), w = strip / (n === "great_falls" ? 4 : 1), info = battlemap.PROPS[p.id]; assert.ok(h <= Math.max(info.size[1], 32), `${p.id} ${n}`); assert.ok(w <= info.foot * 16 + 32);
      const i = p.y * m.cols + p.x; if (/_c$|^bush_b$|^mushroom_b$/.test(n) && info.foot === 1) assert.ok(!m.propTiles[i - 1] && !m.propTiles[i + 1], `${n} at ${p.x}, ${p.y}`);
      if (n === "rock_big") assert.ok(["sand", "wet_sand", "red_sand"].includes(m.tiles[i]));
    }
    assert.equal(JSON.stringify([m.props, m.tiles, [...(m.propTiles || [])]]), before, id);
  }
  for (const id of ["boulder", "bush", "mushroom", "tree_willow", "palm"]) assert.ok(Object.keys(worn[id]).length >= 2, `${id}: ${JSON.stringify(worn[id])}`);
  for (const id of ["boulder", "bush"]) for (const [n, k] of Object.entries(worn[id])) assert.ok(k / Object.values(worn[id]).reduce((a, b) => a + b) < 0.8, `${id} ${n}`);
});

test("the second set (2026-12-28): round trees mixed evenly, the falls keep today's pace and hold still with reduce motion, the pads keep their strips", () => {
  const n = {}; for (let x = 1; x < 60; x++) for (let y = 1; y < 60; y++) { const k = NP.wears({ cols: 99, rows: 99, tiles: [], propTiles: null }, { id: "tree", x, y, w: 2 }); n[k] = (n[k] || 0) + 1; }
  assert.equal(Object.keys(n).length, 3); for (const k of Object.values(n)) assert.ok(k > 3481 * 0.28 && k < 3481 * 0.39, JSON.stringify(n));
  assert.equal(size("great_falls")[0], 4 * battlemap.PROPS.great_falls.size[0]); assert.equal(size("great_falls")[1], battlemap.PROPS.great_falls.size[1]);
  assert.match(src("newprops.js"), /propFrame\(p, now, calm\(\)\)/); assert.match(src("livebattle-ui.js"), /propsDrawer\(\{ map, want, calm \}\)/);
  for (const [id, some] of [["willow", true], ["mistmere", false]]) { const m = area(id, 4).map, l = m.decals.filter((d) => d.id === "lily_pads"); assert.ok(l.length); if (some) assert.ok(l.every((d) => NP.afloat(m, d)), "Willow falls' pads all float"); else assert.ok(l.some((d) => !NP.afloat(m, d)), "those on the mud keep today's picture"); }
  assert.deepEqual(size("lily_pad"), [16, 16]); assert.deepEqual(size("lily_pad_big"), [24, 16]);
});

test("only a pale creature on pale ground gets the darker shadow", () => { assert.ok(isPale(0.4, 174)); assert.ok(!isPale(0.4, 93)); assert.ok(!isPale(0.04, 174)); assert.ok(!isPale(0.4, -1)); });
