// A raid boss's element (prototype "raid_elements", web/js/game/raidelements.js in crowdbattle.js): it is the element of
// the version it comes in, strong and weak hits are gentle and told, and everybody goes by the host's switch.
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { newGenome } from "../../web/js/game/genome.js";
import { TILE, current } from "../../web/js/game/livebattle.js";
import * as CB from "../../web/js/game/crowdbattle.js";
import { TYPES, matchup } from "../../web/js/game/data.js";
import { RAID_BOSSES } from "../../web/js/game/raid.js";
import { LOOKS } from "../../web/js/game/raidvariants.js";
import { teamFrom } from "../../web/js/game/partylive.js";
import { BOSS_STRONG, BOSS_WEAK, bossMatchup, VERSION_ELEMENT, elementOfVersion, raidMatchup, standing } from "../../web/js/game/raidelements.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const field = () => { const cols = 60, rows = 40; return { seed: 1, theme: "meadow", cols, rows, width: cols * TILE, height: rows * TILE, base: "grass", tiles: Array(cols * rows).fill("grass"), props: [], propTiles: Array(cols * rows).fill(null), starts: { me: { x: 400, y: 400 }, foe: { x: 500, y: 300 } } }; };
const TEAM = ["tide", "grove", "stone"];
const make = (opts = {}) => CB.newCrowdBattle({ players: TEAM.map((type, i) => ({ id: `p${i}`, username: `u${i}`, cards: 300, team: teamFrom([{ ...newGenome(40, type), growth: 0.9 }]) })), map: field(), boss: "forgetting", me: "p0", ask: null, rand: () => 0.5, variants: true, look: "burningpages", ...opts });
/** Garble Rain lands on all three: how hard each is hit, and what the event says. */
function hits(b) {
  b.zones = []; b.nextBossAt = 1e9; b.nextMeaningAt = 1e9; b.mood = null;
  b.players.forEach((p, i) => { const f = current(p.inst, "me"); f.x = 300 + i * 90; f.y = 420; f.grace = 0; });
  const at = (f) => ({ id: 900 + Math.round(f.x), move: "garble_rain", element: "dusk", kind: "circle", x: f.x, y: f.y, r: 24, t: 0, warn: 0.2, landed: false, hit: [], born: 0 });
  b.zones = b.players.map((p) => at(current(p.inst, "me")));
  const ev = []; for (let i = 0; i < 12; i++) ev.push(...CB.step(b, 1 / 30));
  return TEAM.map((_, i) => ev.find((e) => e.kind === "hit" && e.player === `p${i}` && e.boss));
}

test("every version of every boss has one of the six elements, and the switch starts off", () => {
  for (const boss of Object.keys(LOOKS)) for (const look of Object.keys(LOOKS[boss])) assert.ok(TYPES[VERSION_ELEMENT[`${boss}/${look}`]], `${boss}/${look}`);
  assert.equal(elementOfVersion("forgetting", "base"), RAID_BOSSES.forgetting.element);
  assert.equal(ON.raid_elements, true);
});

test("switched off, a raid is as it was: the boss's first element, and nothing new is told or sent", () => {
  const b = make(), v = CB.view(b, "p0");
  assert.equal(b.boss.type, "dusk"); assert.equal(v.raid.elements, false); assert.equal("elements" in CB.snapshot(b), false);
  for (const e of hits(b)) assert.equal(e.mult, 1);
});

test("switched on, the boss is its version's element, and who it hits hard is told", () => {
  const b = make({ elements: true });
  assert.equal(b.boss.type, "ember"); for (const p of b.players) assert.equal(p.inst.theirs[0].type, "ember");
  const [tide, grove, stone] = hits(b);
  assert.deepEqual([tide.mult, grove.mult, stone.mult], ["tide", "grove", "stone"].map((t) => bossMatchup("ember", t)));
  assert.equal(grove.element, "ember"); assert.equal(grove.mult, BOSS_STRONG); assert.equal(tide.mult, BOSS_WEAK);
  assert.ok(grove.dmg > tide.dmg);
});

test("gentler than an ordinary battle, both ways, and never the other way round", () => {
  for (const a of Object.keys(TYPES)) for (const d of Object.keys(TYPES)) {
    const m = matchup(a, d);
    for (const r of [raidMatchup(a, d), bossMatchup(a, d)]) { assert.equal(Math.sign(m - 1), Math.sign(r - 1)); assert.ok(Math.abs(r - 1) <= Math.abs(m - 1)); }
  }
  assert.deepEqual(standing("tide", "ember"), { hits: "strong", takes: "weak" });
  assert.deepEqual(standing("grove", "ember"), { hits: "weak", takes: "strong" });
});

test("guests go by the host's switch, whatever their own says", () => {
  const host = make({ elements: true }), guest = make({ me: "p1" });
  CB.applySnapshot(guest, JSON.parse(JSON.stringify(CB.snapshot(host))), "p1");
  assert.equal(guest.boss.type, "ember"); assert.equal(CB.view(guest, "p1").raid.element, "ember"); assert.equal(CB.view(guest, "p1").foe.type, "ember");
  const old = make(), keen = make({ me: "p1", elements: true });
  CB.applySnapshot(keen, JSON.parse(JSON.stringify(CB.snapshot(old))), "p1");
  assert.equal(keen.boss.type, "dusk"); assert.equal(CB.view(keen, "p1").raid.elements, false);
});
