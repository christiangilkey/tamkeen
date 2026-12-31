// Adventure: an area's own look decides its light (prototype adv_light, web/js/game/advlight.js).
import { ON } from "./fixtures/before-new-year.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { PROTOTYPES } from "../../web/js/prototype.js";
import * as LT from "../../web/js/game/advlight.js";
import * as AR from "../../web/js/game/advareas.js";
import * as battlemap from "../../web/js/game/battlemap.js";
import { darkAt, nightShare, NIGHT_DARK } from "../../web/js/game/daylight.js";
import { battleSky } from "../../web/js/game/lighting.js";

const src = (f) => fs.readFileSync(new URL(`../../web/js/${f}`, import.meta.url), "utf8");
const map = (area, seedNum = 7) => ({ theme: AR.AREAS[area].theme, seedNum });

test("the switch is hidden, and with it off the screen asks its old rule and draws every air", () => {
  assert.equal(ON.adv_light, true);
  const ui = src("game/adventure-ui.js"), lb = src("game/livebattle-ui.js"), air = src("game/advair-draw.js");
  assert.match(ui, /const look = feature\("adv_light"\) \? LT\.lookOf\(/, "no look unless the switch is on");
  assert.match(ui, /sky: \(\) => \(look && a \? LT\.lookSky\(a\.map, look, \{ inside: [^\n]+ \}\) : null\)/);
  assert.match(lb, /const LOOK = ADV && NET\.look \? NET\.look\(\) : null;/);
  assert.match(lb, /const sky = \(LOOK && NET\.sky && NET\.sky\(\)\) \|\| battleSky\(map, \{ shared: !!NET, hour: hourOf\(\), rain: rainyOn\(\) \}\);/, "off: the battle screen's own sky, as before");
  assert.match(lb, /else if \(LOOK \? UNLIT\[LOOK\.light\] : LIGHT\[map\.light\]\)/);
  assert.match(air, /const air = look \? all\.filter\(\(id\) => airOn\(map\.area, id, look\)\) : all;/);
});

test("every look of every area has a light and a weather the rule knows", () => {
  const lights = new Set(["day", "dusk", "night", "warm", "dark", "dim", "purple"]);
  for (const [id, a] of Object.entries(AR.AREAS)) for (const v of a.variants) {
    assert.ok(lights.has(v.light || a.light), `${id}/${v.id}: light ${v.light}`);
    const sky = LT.lookSky(map(id), { light: v.light, weather: v.weather });
    assert.ok(sky.hour >= 0 && sky.hour < 24 && typeof sky.rain === "boolean", `${id}/${v.id}`);
  }
});

test("a day look is by day, a dusk look at dusk, a night look at night, whatever the seed", () => {
  for (let seed = 1; seed < 400; seed++) {
    const m = { theme: "shore", seedNum: seed * 7919 };
    const day = LT.lookSky(m, { light: "day", weather: "none" });
    assert.ok(LT.DAY_HOURS.includes(day.hour) && darkAt(day.hour) === 0 && !day.indoor, `seed ${seed}: by day`);
    assert.equal(LT.lookSky(m, { light: "dusk", weather: "none" }).hour, LT.DUSK_HOUR);
    assert.equal(LT.lookSky(m, { light: "night", weather: "none" }).hour, LT.NIGHT_HOUR);
    assert.equal(LT.lookSky(m, { light: "warm", weather: "dust" }).hour, 13);
  }
  assert.ok(new Set(Array.from({ length: 200 }, (_, s) => LT.lookSky({ theme: "desert", seedNum: s * 31 + 5 }, { light: "day" }).hour)).size >= 3, "day looks still differ from run to run");
  // dusk reads as dusk: darker than day, well short of night; night is night
  const dusk = nightShare(LT.DUSK_HOUR);
  assert.ok(dusk > 0.15 && dusk < 0.45, `dusk is ${dusk} of night`);
  assert.equal(darkAt(LT.NIGHT_HOUR), NIGHT_DARK);
});

test("dark, dim and purple looks are indoors, lit by their own lamps: no sun, no rain", () => {
  for (const light of ["dark", "dim", "purple"]) {
    const sky = LT.lookSky({ theme: "cave", seedNum: 3 }, { light, weather: "rain" });
    assert.ok(sky.indoor && !sky.rain && Array.isArray(sky.ambient), light);
  }
  assert.deepEqual(LT.lookSky({ theme: "dungeon", seedNum: 3 }, { light: "dim" }), battleSky({ theme: "dungeon", light: "dim" }), "a dim look: the battle screen's own indoors");
  assert.notDeepEqual(LT.lookSky({ theme: "dungeon" }, { light: "purple" }).ambient, LT.lookSky({ theme: "dungeon" }, { light: "dim" }).ambient, "the Archive's purple is its own");
});

test("it rains only where the look says rain or storm", () => {
  for (const [id, a] of Object.entries(AR.AREAS)) for (const v of a.variants) {
    const look = { light: v.light, weather: v.weather }, sky = LT.lookSky(map(id), look);
    const wet = (v.weather === "rain" || v.weather === "storm") && !["dark", "dim", "purple"].includes(v.light);
    assert.equal(sky.rain, wet, `${id}/${v.id}`);
  }
  for (const id of ["wells", "pass", "ember", "fort"]) for (const v of AR.AREAS[id].variants) assert.equal(LT.lookSky(map(id), v).rain, false, `${id}/${v.id}: dry`);
  // inside Cíbola's temple and caves: no sun (so no sunbeams) and no rain, its lamps lit, whatever the look outside
  for (const v of AR.AREAS.wells.variants) assert.deepEqual(LT.lookSky(map("wells"), v, { inside: true }), { indoor: true, hour: 22.5, rain: false, ambient: [184, 162, 146] }, v.id);
  assert.match(src("game/adventure-ui.js"), /LT\.lookSky\(a\.map, look, \{ inside: !!\(a\.map\.canyon && a\.floors && a\.floors\.at > 0\) \}\)/);
});

test("the look is the one the map was dressed in, for every area and loop; a built area gets its look too", () => {
  for (const id of AR.AREA_IDS) {
    const a = AR.AREAS[id];
    for (const loop of [0, 1]) for (let seed = 1; seed <= 12; seed++) {
      const v = AR.pickVariant(id, seed, loop), look = LT.lookOf(id, seed, loop);
      // (a warm look may keep only a share of its orange glow: Cíbola's dusk, advareas `glow`)
      assert.deepEqual(look, { id: v.id, light: v.light, weather: v.weather, ...(v.glow >= 0 && v.light === "warm" ? { glow: v.glow } : {}) }, `${id} seed ${seed} loop ${loop}`);
      if (!a.built && seed <= 2) {
        const m = AR.dressMap(battlemap.generateMap(seed, { theme: a.theme, cols: a.cols, rows: a.rows }), id, AR.seeded(seed), battlemap, v);
        assert.deepEqual([m.light, m.weather, m.variant], [look.light, look.weather, look.id], `${id}: the map's own`);
      }
    }
  }
  assert.equal(LT.lookOf("willow", 0, 1).light, "night", "Willow falls (a built map) wears its night look on a later loop");
  assert.equal(LT.lookOf("nowhere", 1, 0), null);
});

test("the first area of a first run is always by day: its weather kept, a place indoors left as it is", () => {
  for (const id of AR.AREA_IDS) for (let seed = 0; seed < 12; seed++) {
    const usual = LT.lookOf(id, seed, 0), first = LT.lookOf(id, seed, 0, { first: true });
    const indoor = ["dark", "dim", "purple"].includes(usual.light);
    assert.equal(first.light, indoor ? usual.light : "day", `${id} seed ${seed}`);
    assert.equal(first.weather, usual.weather);
    if (!indoor) assert.equal(darkAt(LT.lookSky(map(id, seed), first).hour), 0);
  }
  for (const id of ["shore", "willow", "wells", "pass"]) assert.equal(LT.lookOf(id, 8, 0, { first: true }).light, "day", id);
  const ui = src("game/adventure-ui.js");
  assert.match(ui, /first: !\(cleanBook\(getGame\(\)\.adventure\)\.runs > 0\) && !\(\(run && run\.cleared\) > 0\)/, "no run finished yet, and no area cleared in this one");
});

test("the air that is weather shows only in a look with that weather; other air always", () => {
  const on = (area, id, weather) => LT.airOn(area, id, { light: "day", weather });
  assert.ok(on("pass", "snowfall", "snow") && !on("pass", "snowfall", "none"), "High pass: snow only in its snowing looks");
  assert.ok(on("steps", "snowfall", "snow") && !on("steps", "snowfall", "none"));
  assert.ok(on("wells", "dust", "dust") && !on("wells", "dust", "none"), "Cíbola: blown dust only in its dusty look");
  assert.ok(on("wells", "heat_shimmer", "none"), "not weather: in any weather");
  assert.ok(on("storm", "slanting_rain", "storm") && !on("storm", "slanting_rain", "fog") && on("storm", "mist", "fog") && !on("storm", "mist", "storm"));
  assert.ok(on("storm", "flash", "storm") && !on("storm", "flash", "fog"), "lightning only in a storm, not in the mist look");
  // what belongs to daylight is not drawn at night, and fireflies not by day (the looks' names against what is drawn)
  const at = (area, id, light) => LT.airOn(area, id, { light, weather: "none" });
  for (const [area, id] of [["willow", "rainbow"], ["wells", "heat_shimmer"], ["ember", "heat_shimmer"], ["shore", "gull_shadow"]]) {
    assert.ok(!at(area, id, "night"), `${area}: no ${id} at night`);
    for (const light of ["day", "warm", "dusk"]) assert.ok(at(area, id, light), `${area}: ${id} by ${light}`);
  }
  assert.ok(!at("willow", "firefly", "day") && at("willow", "firefly", "dusk") && at("willow", "firefly", "night"), "fireflies come out at dusk");
  assert.ok(at("shore", "lamp_glow", "night") && at("shore", "spray", "night") && at("mistmere", "moon_glow", "night"), "the rest: at any hour");
  assert.ok(on("fort", "ash", "ash") && !on("fort", "ash", "wind") && on("fort", "flags", "wind"));
  assert.ok(on("ember", "steam_column", "steam") && !on("ember", "steam_column", "ash"));
  assert.ok(on("dungeon", "dust", "drips") && on("dungeon", "dust", "none"), "the dungeon's dust is its own air: no look there is dusty");
  // every area keeps some air in every look, or has a look that is plainly clear
  for (const [id, a] of Object.entries(AR.AREAS)) for (const v of a.variants) {
    const left = (a.air || []).filter((x) => LT.airOn(id, x, v));
    for (const x of (a.air || [])) if (LT.WEATHER_AIR[x] && LT.WEATHER_AIR[x].includes(v.weather)) assert.ok(left.includes(x), `${id}/${v.id}: ${x}`);
  }
  assert.equal(LT.airOn("pass", "snowfall", null), true, "no look (the switch off): everything, as before");
});

test("in the dark the other foes and the loose letters carry a small light, only under the switch", () => {
  const lb = src("game/livebattle-ui.js"), ui = src("game/adventure-ui.js");
  // the battle screen asks Adventure for them only when it is dark at all; without a look (adv_light off) Adventure
  // gives none but a boss hint's light, the pale light on two dark guardians and on the Marid's rods (adv_boss_ideas: only those fights have f.show.halves or .storm)
  assert.match(lb, /const more = NET && NET\.lights && share > 0\.05 \? NET\.lights\(v, share\) : \[\];/);
  assert.match(lb, /lights: \[\.\.\.lamps, \.\.\.own, \.\.\.props, \.\.\.more\]/);
  // every foe near the creature but the engaged one (the screen lights that one already), never a hidden or a leaving one; loose letters, violet
  assert.match(ui, /lights: \(v, share\) => \{\n\s+const adv = v && v\.adv, me = v && v\.me, out = \[\];\n\s+if \(!adv \|\| !me\) return out;/);
  const body = ui.slice(ui.indexOf("lights: (v, share) => {")), gate = body.indexOf("if (!look) return out;"), firsts = body.slice(0, gate);
  assert.ok(gate > 0 && gate < body.indexOf("f.id !== adv.engaged") && gate < body.indexOf("adv.drops"), "foes and letters: only with a look");
  assert.equal(firsts.split("out.push(").length, 5); assert.match(firsts, /if \(a\.ways\) out\.push\(\.\.\.nightLight\(a, share\)\);/, "and Siraj's lantern, prototype muffle_ways: without it no light"); assert.match(firsts, /out\.push\(\.\.\.hintLights\(adv\.hint, performance\.now\(\), share\)\);/); // (and the light on what a boss hint points to, prototype boss_hints: no hint, no light)
  assert.match(firsts, /f\.show && \(f\.show\.halves \|\| f\.show\.storm\)\) out\.push/);
  assert.match(firsts, /if \(!f\.leaving && f\.show && f\.show\.storm\) for \(const r of f\.show\.rods \|\| \[\]\) if \(r\.state === "up" && close\(r\)\) out\.push/); // (and his rods' own sparks)
  assert.match(ui, /if \(!f\.hidden && !f\.leaving && f\.id !== adv\.engaged && close\(f\)\) out\.push\(\[Math\.round\(f\.x\), Math\.round\(f\.y\) - 10, 28, 0\.42 \* share,/);
  assert.match(ui, /for \(const d of adv\.drops \|\| \[\]\) if \(!d\.gone && close\(d\)\) out\.push\(\[Math\.round\(d\.x\), Math\.round\(d\.y\) - 4, 16, 0\.38 \* share, undefined, \[226, 200, 255\]\]\);/);
});
