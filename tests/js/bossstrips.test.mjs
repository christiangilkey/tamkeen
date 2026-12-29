// The bosses drawn as strips (bossstrips.js, bossplace-grab.js; prototypes adv_boss_art, adv_boss_places, raid_boss_art):
// every strip is cut as its picture is, a blow shows the moment it lands, the leviathan's leap ends where its warning lies,
// and the Marid's way in never lets go of the creature halfway.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { pngPixels } from "./pngpixels.mjs";
import * as B from "../../web/js/game/bossstrips.js";
import * as AB from "../../web/js/game/advbattle.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { GRAB } from "../../web/js/game/bossplaces.js";
import { GRAB_FILES, grabCarries, grabEye } from "../../web/js/game/bossplace-grab.js";

const size = (f) => { const b = fs.readFileSync(new URL(`../../web/game-art/${f}`, import.meta.url)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
test("every strip holds as many pictures as the code takes from it", () => {
  for (const [boss, S] of Object.entries(B.STRIPS)) for (const [n, [count]] of Object.entries(S.s)) assert.deepEqual(size(B.stripFile(boss, n)), [S.w * count, S.h], `${boss} ${n}`);
  for (const [n, q] of Object.entries(B.WATER_FX)) for (const side of q.two ? ["back", "front"] : [""]) assert.deepEqual(size(B.fxFile(n, side)), [q.w * q.s[0], q.h], n);
  for (const n of B.WAKES) for (const side of ["back", "front"]) assert.equal(size(B.fxFile(`${n}_wake`, side))[0], 128 * B.STRIPS.tide_leviathan.s[n][0], n);
  assert.deepEqual(GRAB_FILES.map(size), [[142 * 12, 127], [142 * 6, 127], [216, 64], [216, 64], [320, 64], [240, 48]]);
});
test("the picture of the blow shows as the attack lands, whatever the boss and the attack", () => {
  for (const [boss, moves] of Object.entries({ ifrit: ["smoke_breath", "ember_spit", "x"], silat: ["thorn_lash", "bramble_snare", "x"], word_collector: ["jar_toss", "ink_tide", "the_collection", "x"], tide_leviathan: ["tidal_slam", "undertow", "x"] })) for (const move of moves) for (const pre of boss === "word_collector" ? ["", "last_"] : [""]) {
    const [strip, key] = B.blowOf(boss, move, pre); assert.ok(B.STRIPS[boss].s[strip] && key < B.STRIPS[boss].s[strip][0], `${boss} ${strip}`);
    assert.deepEqual(B.pose(boss, { move, left: 0, pre }), { strip, i: key }); assert.deepEqual(B.pose(boss, { move, past: 0, pre }), { strip, i: key });
    assert.match(B.pose(boss, { move, left: 5000, pre }).strip, /warn$/);
  }
});
test("the leap: dive, under, swell, out of the water, and its head down as the warning ends", () => {
  const parts = []; for (let t = 0; t < B.LEAP.warn; t += 0.02) { const q = B.leapAt(t, B.LEAP.warn); if (parts.at(-1) !== q.part) parts.push(q.part); }
  assert.deepEqual(parts, ["dive", "under", "swell", "fly"]); assert.equal(B.leapAt(B.LEAP.warn - 0.001, B.LEAP.warn).i, 8);
});
const area = (drawn) => AB.newArea({ area: "shore", team: fighters(null, wildTeam(rng(3), 3)), cards: 90, ask: () => null, rand: rng(8), seed: 3, auto: false, v2: true, bossIdeas: true, drawn });
test("the longer leap is for the drawn pictures only, and nothing in it touches what an attack does", () => {
  assert.equal(area(true).drawn, true); assert.ok(!area(false).drawn); assert.ok(!area(undefined).drawn);
  const src = fs.readFileSync(new URL("../../web/js/game/advboss-tide.js", import.meta.url), "utf8"); assert.ok(!/drawn[^\n]*(power|dmg|damage|\.hp)/.test(src));
});
test("the Marid's hand has the creature from the lift to the spout without a jump, from either side, and the view holds still", () => {
  for (const dx of [-30, 30]) {
    const way = { x: 400, y: 200 }, me = { x: way.x + 45 + dx, y: way.y + 20 }, eyes = new Set(); let was = null;
    for (let g = 0; g < GRAB.ends; g += 0.01) {
      const p = { way, grab: g, t: 0 }, at = grabCarries(p, me), e = grabEye(p, me); eyes.add(`${e.x},${e.y}`);
      if (g < GRAB.lifts - 0.02) assert.equal(at, null); else if (g < GRAB.held) assert.ok(at === null || (at.x === me.x && at.y === me.y), "it stays where it stood till the hand has shut round it"); if (at && was) assert.ok(Math.hypot(at.x - was.x, at.y - was.y) < 14, `${g.toFixed(2)}`); was = at;
    }
    assert.equal(eyes.size, 1); assert.ok(Math.abs(was.x - (way.x + 45)) < 1); assert.equal(was.shrink.a, 0);
  }
});
test("the drawn Marid inside his lamp and on it are the same size of picture", () => {
  for (const n of ["idle", "move", "warn", "attack_bolt", "attack_call", "attack_rod", "tear_rods", "hurt", "turn"]) assert.deepEqual(size(`boss/marid_free/${n}.png`), size(`boss/marid_lamp/${n}.png`), n);
  assert.ok(pngPixels(fs.readFileSync(new URL("../../web/game-art/boss/marid_grab/hand_front.png", import.meta.url))).w === 216);
});
test("a boss's pictures are asked for once he can come, not as soon as his area opens", async () => {
  const { comingUp } = await import("../../web/js/game/advboss-dress.js"), v = (x, foes = []) => ({ me: { x, y: 0 }, adv: { foes, things: [{ kind: "waystone", x: 1000, y: 0 }] } });
  assert.equal(comingUp(v(0)), false); assert.equal(comingUp(v(700)), true); assert.equal(comingUp(v(0, [{ kind: "rat" }])), false); assert.equal(comingUp(v(0, [{ boss: "ifrit" }])), true);
});
