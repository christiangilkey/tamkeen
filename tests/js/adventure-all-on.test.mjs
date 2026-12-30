// Every hidden part of Adventure switched on together (the join of 2026-12-28): each boss with a place of his own is
// reached by his way in, beaten the way the app asks for with the finishing moves on (worn down four times, seven real
// cards in all), and left by his road into the next area.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as AB from "../../web/js/game/advbattle.js";
import * as A from "../../web/js/game/adventure.js";
import { walkIn } from "./helpers-places.mjs";
import { DRIVE } from "../../web/js/game/wagonride.js";
import * as PL from "../../web/js/game/bossplaces.js";
import { bossBlows } from "../../web/js/game/advcombat.js";
import { moveById } from "../../web/js/game/data.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const src = fs.readFileSync(new URL("../../web/js/game/adventure-ui.js", import.meta.url), "utf8").replaceAll("\r\n", "\n");
/** What the app hands the engine with every switch on: read from the call itself, so a new switch joins by itself. */
const call = src.slice(src.indexOf("a = newArea({ area, team"), src.indexOf("if (a.place) a.place.seen"));
const ALL = Object.fromEntries([...call.matchAll(/(\w+): feature\("\w+"\)/g)].map((m) => [m[1], true]));
/** What a player gets: only the switches that are released (a boss's new room that isn't yet keeps today's place). */
const OUT = Object.fromEntries([...call.matchAll(/(\w+): feature\("(\w+)"\)/g)].map((m) => [m[1], PROTOTYPES[m[2]].released === true]));
const HALLS = { geode_warden: "geodeHall", marid: "lampHall", stone_witness: "testigoHall", static: "staticHall", mumbler: "mumblerHall", nasnas: "nasnasHall", silat: "silatHall" };
const HOME = { silat: "willow", geode_warden: "grotto", marid: "storm", nasnas: "mistmere", tide_leviathan: "shore", ifrit: "ember", mumbler: "dungeon", static: "fort", blank_page: "mines", pass_leviathan: "pass", stone_witness: "wells" };
const ROADS = [{ area: "market", label: { title: "moon" } }, { area: "ruins", fogged: true, label: { title: "key" } }];
const DT = 1 / 30, run = (a, s, out = []) => { for (let t = 0; t < s - 1e-9; t += DT) out.push(...AB.step(a, DT)); return out; };
const thing = (a, kind) => a.things.find((t) => t.kind === kind), me = (a) => a.inst.mine[a.inst.me];

test("the switches are all there", () => { for (const k of ["places", "finish", "bossIdeas", "floors", "jump", "minibosses", "big", "looks"]) assert.equal(ALL[k], true, k); assert.ok(Object.keys(ALL).length >= 25); });
for (const [on, which] of [[ALL, "everything on"], [OUT, "as released"]]) for (const [id, area] of Object.entries(HOME)) for (const seed of [5, 6]) {
  test(`${id}, ${which} (map ${seed}): his way in, seven cards, his road, the next area`, () => {
    const rand = rng(seed), a = AB.newArea({ area, team: fighters(null, wildTeam(rand, 3)), cards: 400, ask: null, rand, seed, v2: true, ...on, roads: () => ROADS.map((d) => ({ ...d })) });
    assert.equal(a.place && a.place.boss, id); a.place.art = true; a.points = -1e9; a.foes.length = 0;
    const w = thing(a, "waystone"); Object.assign(me(a), { x: w.x, y: w.y + 18 }); assert.ok(AB.openSeal(a, w.id).ok);
    let now = Date.now() + 1e5; for (let k = 0; k < A.WAYSTONE_CARDS; k++) AB.sealAnswer(a, { remembered: k % 2 > 0 }, (now += 9000)); AB.closeSeal(a);
    walkIn(a); for (let k = 0; k < 400 && a.place.state === "enter"; k++) AB.step(a, DT); if (HALLS[id]) assert.equal(!!AB.view(a).adv.place.hall, on[HALLS[id]], "his room with the wall, or today's"); assert.equal(a.place.state, "arena");
    const g = a.foes.find((f) => f.guardian); let cards = 0;
    for (let k = 0; k < 60 && a.place.state === "arena"; k++) {
      for (const f of a.inst.mine) { f.hp = f.max; f.fainted = false; }
      // (a paid blow, begun while it was open: advtrick.js. Its trick has its own tests)
      if (!g.worn && !g.leave) { a.paid = { foe: g.id, till: 1e9 }; AB.hurtFoe(a, g, 1e9, []); a.foes = a.foes.filter((f) => f === g || f.guardian); }
      const aim = a.foes.find((f) => f.guardian && f.worn && !f.leave);
      if (aim) {
        a.engaged = aim.id; Object.assign(me(a), { x: aim.x - 40, y: aim.y }); AB.input(a, { attack: me(a).moves.find((m) => moveById(m).kind === "attack") }); AB.step(a, DT);
        while (a.inst.quiz && a.inst.quiz.card) { const ev = AB.cardAnswer(a, { remembered: cards % 2 > 0, ms: 2500 }); if (!ev.some((e) => e.kind === "card-answer")) break; cards++; }
      }
      run(a, 1);
    }
    assert.equal(a.place.state, "won", `${cards} cards`); assert.equal(cards, bossBlows());
    run(a, 1); if (a.place.stair) { run(a, 6); const s = a.place.stair; assert.equal(s.st, "up"); Object.assign(me(a), { x: s.x + 30, y: s.y + 90 }); run(a, 0.3); const sg = AB.view(a).adv.sign; assert.ok(sg && sg.on && sg.out && Math.abs(sg.way.x - s.x) < 40, `${id}: the arrow leads to the stairs`); Object.assign(me(a), { x: s.x, y: s.y + 12 }); AB.input(a, { goTo: { x: s.x, y: s.top } }); for (let k = 0; k < 400 && a.place.state !== "road"; k++) AB.step(a, DT); run(a, 0.5); } // (prototype ice_stairs: walked up)
    else { const out = thing(a, "way_out"), sg = AB.view(a).adv.sign; assert.ok(sg && sg.on && sg.out && !sg.map && sg.way.x === out.x && Math.hypot(sg.to.x - me(a).x, sg.to.y - me(a).y) > 8, `${id}: the arrow leads to the way out`); Object.assign(me(a), { x: out.x, y: out.y + 8 }); AB.usePlaceThing(a, out.id); run(a, PL.CLIMB.end + 0.2); }
    assert.equal(a.place.state, "road");
    const road = thing(a, "road"); Object.assign(me(a), { x: road.x, y: road.y }); run(a, DT); AB.takeRoad(a, road.id); run(a, (on.wagon ? DRIVE.ends : AB.ROAD_ENTER_S) + 0.1);
    const r = AB.result(a); assert.ok(a.over && r.won); if (on.wagon) { assert.equal(r.road, null); assert.deepEqual(r.roadsLeft.doors.map((d) => d.area), ["market"]); } else assert.equal(r.road.area, "market"); // (prototype road_fork: one wagon; the road is chosen on the way)
  });
}
test("a boss beaten in his own place is saved by the resume's own keeper when that is on: a second save beside it would close the screen as \"gone on elsewhere\"", () => {
  const f = src.slice(src.indexOf("  function keepWin() {"), src.indexOf("  function record() {"));
  assert.match(f, /if \(keep\) \{ keep\.save\(\); return; \}/); assert.ok(f.indexOf("keep.save()") < f.indexOf("game.advRun ="));
  assert.equal([...src.slice(src.indexOf("  let shut = () => {};")).matchAll(/game\.advRun = /g)].length, 2, "no other save while an area is open: this one, and the area's end");
});
