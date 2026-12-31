// The time of year's theme over the game's outdoor places (prototype "winter_theme", web/js/game/theme.js and
// theme-ui.js; the owner, 2026-12-23: "Right now, let's just get the winter one done"). Looks only: with the switch off,
// the Settings switch off or outside its dates, everything is as it was.
import { SNOWY_IN } from "../../web/js/game/newprops.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";

const store = new Map();
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
const { PROTOTYPES, setPrototype } = await import("../../web/js/prototype.js");
const theme = { ...(await import("../../web/js/game/theme.js")), ...(await import("../../web/js/game/snowmap.js")) };
const { DECALS, PROPS, SHEETS, TERRAIN, drawCorners } = await import("../../web/js/game/battlemap.js");
const { WATER, YARD_WALK, yardBlocked, yardMap } = await import("../../web/js/game/yard.js");
const { cellKey } = await import("../../web/js/game/room.js");
const { farmMap } = await import("../../web/js/game/farmmap.js");
const { seasonOf } = await import("../../web/js/game/farm.js");
const read = (rel) => readFileSync(new URL(`../../${rel}`, import.meta.url), "utf8");
const day = (y, m, d, h = 12, min = 0) => new Date(y, m - 1, d, h, min);

test("winter from 1 December to the end of February, Christmas to 6 January, every year", () => {
  for (const d of [day(2026, 11, 30, 23, 59), day(2027, 3, 1, 0, 0), day(2026, 7, 4)]) assert.equal(theme.themeOn(d), null, String(d));
  assert.deepEqual(theme.themeOn(day(2026, 12, 1, 0, 0)), { id: "winter", snow: true, christmas: true });
  assert.deepEqual(theme.themeOn(day(2027, 1, 6, 23, 59)), { id: "winter", snow: true, christmas: true });
  assert.deepEqual(theme.themeOn(day(2027, 1, 7, 0, 0)), { id: "winter", snow: true, christmas: false });
  assert.ok(theme.themeOn(day(2028, 2, 29)) && theme.themeOn(day(2027, 2, 28)));
  assert.equal(theme.themeOn(day(2028, 3, 1)), null);
});

test("shown only with the feature on, in its dates, and the Settings switch on", () => {
  const xmas = day(2026, 12, 24).getTime(), was = PROTOTYPES.winter_theme.released;
  PROTOTYPES.winter_theme.released = false;
  theme.setDecorations(true);
  assert.equal(theme.themeNow(xmas), null, "the feature off");
  setPrototype(true);
  assert.equal(theme.themeNow(xmas + 5000).id, "winter");
  assert.equal(theme.themeNow(day(2026, 11, 20).getTime()), null, "out of season");
  assert.equal(theme.themeNow(xmas).id, "winter");
  theme.setDecorations(false);
  assert.equal(theme.themeNow(xmas), null, "switched off: at once");
  assert.equal(store.size, 2, "one thing is kept for it (and the prototype switch)");
  theme.setDecorations(true);
  assert.equal(theme.themeNow(xmas).christmas, true, "and back on");
  assert.equal(store.has(theme.DECOR_KEY), false, "on is the default: nothing kept");
  setPrototype(false);
  PROTOTYPES.winter_theme.released = true;
  assert.equal(theme.themeNow(xmas + 9000).id, "winter", "released: for everyone");
  PROTOTYPES.winter_theme.released = was;
});

test("Settings shows the switch only while there is a theme, and it writes only this device's own key", () => {
  const was = PROTOTYPES.winter_theme.released;
  PROTOTYPES.winter_theme.released = false;
  assert.equal(theme.themeDue(day(2026, 12, 24)), false, "the feature off: no new switch");
  PROTOTYPES.winter_theme.released = true;
  theme.setDecorations(false);
  assert.equal(theme.themeDue(day(2026, 12, 24)), true, "switched off: still there to switch back on");
  assert.equal(theme.themeDue(day(2026, 7, 1)), false);
  theme.setDecorations(true);
  PROTOTYPES.winter_theme.released = was;
  const s = read("web/js/components/gameswitch.js"), at = s.indexOf("if (themeDue())");
  assert.ok(at > 0);
  assert.doesNotMatch(s.slice(at, s.indexOf("const sound = box", at)), /saveSettings/, "never an account setting: nothing synced");
  assert.match(read("web/js/components/settingsui.js"), /id: "winterdecor".*when: \(\) => themeDue\(\)/);
});

test("the snow: never none, some hours light and some heavy, gliding, the same for everyone", () => {
  let lo = 1, hi = 0, last = null, step = 0;
  for (let m = 0; m < 90 * 1440; m += 10) {
    const s = theme.snowfall(new Date(2026, 11, 1, 0, m));
    assert.ok(s >= theme.SNOW_LIGHT && s <= 1);
    lo = Math.min(lo, s); hi = Math.max(hi, s);
    if (last != null) step = Math.max(step, Math.abs(s - last));
    last = s;
  }
  assert.ok(lo < 0.4 && hi > 0.95, `${lo} to ${hi}`);
  assert.ok(step < 0.2, `no sudden change: ${step}`);
});

test("a place under snow is the same place: same size, same feet, every picture there", () => {
  for (const m of [yardMap(), yardMap(true, true, true, true), farmMap(4, 3)]) {
    const before = JSON.stringify(m), s = theme.snowMap(m);
    assert.equal(JSON.stringify(m), before, "the map itself is never changed");
    assert.equal(theme.snowMap(m), s, "made once");
    assert.deepEqual([s.cols, s.rows, s.width, s.tiles.length, s.base], [m.cols, m.rows, m.width, m.tiles.length, "snow"]);
    assert.ok(!s.tiles.some((t) => theme.SNOWED[t]) && s.tiles.every((t) => TERRAIN[t]));
    s.props.forEach((p, i) => { assert.ok(PROPS[p.id], p.id); assert.deepEqual([p.x, p.y, p.w], [m.props[i].x, m.props[i].y, m.props[i].w]); });
    for (const d of s.decals) assert.ok(DECALS[d.id] && d.x >= 0 && d.x < m.width, d.id);
    for (let cy = 0; cy <= m.rows; cy++) for (let cx = 0; cx <= m.cols; cx++) {
      const layers = drawCorners(s, cx, cy);
      assert.equal(layers[0].terrain, "snow");
      for (const l of layers) assert.ok(SHEETS[l.terrain], l.terrain);
    }
  }
  assert.deepEqual([0, 1, 2, 3, 5, 11].map(theme.cleanSnow), [0, 0, 2, 2, 5, 11]);
});

test("the pond by the cottage freezes, the sea doesn't, and nobody walks on either", () => {
  const m = yardMap(true, true, true, true), s = theme.snowMap(m), blocked = yardBlocked((p) => cellKey(p, YARD_WALK), new Set(), true, true, true, true);
  let ice = 0, sea = 0;
  s.tiles.forEach((t, i) => {
    const x = i % s.cols, y = Math.floor(i / s.cols);
    if (t === "ice") { ice++; assert.ok(WATER.has(m.tiles[i]) && x < 20); if (y) assert.ok(blocked.has(cellKey({ x: x * 16 + 8, y: y * 16 + 8 }, YARD_WALK))); }
    if (WATER.has(t)) { sea++; assert.ok(x > 40); }
  });
  assert.ok(ice > 8 && sea > 8);
});

test("the snow creeps over the square's edges and into it, and leaves the way through clear", () => {
  const m = yardMap(true, true, true, true), s = theme.snowMap(m), square = [];
  for (let y = 2; y <= 7; y++) for (let x = 22; x <= 31; x++) if (m.tiles[y * m.cols + x] === "cobbles") square.push([x, y, s.tiles[y * s.cols + x]]);
  const under = square.filter((q) => q[2] === "snow"), heaps = s.decals.filter((d) => d.id === "snowdrift" && s.tiles[(d.y / 16) * s.cols + d.x / 16] === "cobbles");
  assert.ok(under.length >= 5 && under.length <= square.length * 0.4, `${under.length} of ${square.length} under snow`);
  assert.ok(under.some(([x, y]) => x > 22 && x < 31 && y > 2 && y < 7), "some of it in among the stones");
  assert.ok(heaps.length >= 4, `${heaps.length} heaps`);
  // the road's own rows, and every doorstep and lane beside a dirt path, stay swept
  m.tiles.forEach((t, i) => {
    if (t !== "cobbles") return;
    const x = i % m.cols, y = Math.floor(i / m.cols);
    if ([-1, 1].some((d) => m.tiles[i + d] === "dirt") || m.tiles[i + m.cols] === "dirt" || m.tiles[i - m.cols] === "dirt") assert.equal(s.tiles[i], "cobbles", `${x},${y} by the path`);
    if (x > 32) assert.equal(s.tiles[i], "cobbles", `${x},${y}: a doorstep`);
  });
  assert.ok(!under.some(([, y]) => y === 6), "the road's row through the square");
});

test("snow on things: every piece listed has its picture, the sprite's size, and every picture is listed", () => {
  const art = new URL("../../web/game-art/", import.meta.url);
  const size = (f) => { const b = readFileSync(new URL(f, art)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
  const files = readdirSync(art, { recursive: true }).map((f) => String(f).replaceAll("\\", "/")).filter((f) => f.endsWith("_snow.png"));
  const roofs = [...yardMap().roofs, ...farmMap(4, 3).roofs];
  const wanted = [];
  for (const f of theme.SNOW_ART) {
    const m = f.match(/roof_(\w+)_(\d+)x(\d+)_snow\.png$/);
    if (m) {
      assert.ok(roofs.some((r) => theme.roofSnow(r) === f), `${f}: a roof that stands somewhere`);
      assert.deepEqual(size(f), [m[2] * 16 + 6, m[3] * 16 + theme.ROOF_SNOW.top + theme.ROOF_SNOW.under], f);
      assert.equal(theme.snowOf(f), null, "a roof's snow never asks for snow of its own");
      wanted.push(f);
      continue;
    }
    const [w, h] = size(f), [sw, sh] = size(theme.snowOf(f));
    assert.equal(sh, h, `${f}: as tall`);
    assert.equal(w % sw, 0, `${f}: as wide as the strip, or one frame of it`);
    wanted.push(theme.snowOf(f));
  }
  const weather = ["burrow/view_near_snow.png", "burrow/mailbox_snow.png", "burrow/mailbox_flag_snow.png", "adventure/fx/pass_snow.png", "village/cottage_A_thatch_snow.png", "village/elder_house_snow.png", "village/fish_stall_snow.png", "village/round_house_snow.png", "village/tiny_hut_snow.png",
    "battle/props/bush_snow.png", "battle/props/stall_snow.png", "battle/props/stall_bread_snow.png", "battle/props/stall_cloth_snow.png", ...[...SNOWY_IN].map((n) => `battle/props/${n}.png`)]; // (snow that falls, in High pass; the new houses' whole winter pictures, landlook.js: no thing's snow lid)
  assert.deepEqual(files.filter((f) => !weather.includes(f)).sort(), wanted.sort());
});

test("a piece shows only once its picture is there: every one listed has its file", () => {
  for (const f of theme.PIECES) assert.ok(existsSync(new URL(`../../web/game-art/${f}`, import.meta.url)), f);
  const ui = read("web/js/game/theme-ui.js") + read("web/js/components/brandhat.js");
  assert.match(ui, /if \(!PIECES\.has\(BALL\)/, "no ball drawn: no snowball fight");
  assert.match(ui, /theme\.christmas && PIECES\.has\(HAT\(64\)\)/, "the logo's hat: in the Christmas days, once drawn");
});

test("no rule leans on it: only drawing asks which theme is on, and the farm keeps its weekly seasons", () => {
  const rules = ["farm.js", "farmuses.js", "festival.js", "rules.js", "yard.js", "fishing.js", "loot.js", "daylight.js", "game.js", "quests.js"];
  for (const f of rules) assert.doesNotMatch(read(`web/js/game/${f}`), /from "\.\/(theme(-ui)?|snowmap|snowfight)\.js"/, f);
  assert.notEqual(seasonOf(day(2026, 12, 2)), seasonOf(day(2026, 12, 9)), "a week's season goes on turning in December");
  assert.doesNotMatch(read("web/js/game/theme.js"), /battlemap|yard\.js/, "Settings and the top bar ask it: no maps with it");
  const h = read("web/js/game/habitat.js");
  assert.match(h, /const rainy = \(\) => !snowy\(\) && rainyOn\(\);/, "snow in place of the rain");
  assert.match(h, /yardBlocked\(\(p\) => cellKey\(p, YARD_WALK_NOW\(\)\)/, "walking is worked out from the plain map");
});

test("with reduce motion nothing falls; the flakes are few enough for a slow phone", async () => {
  const { SNOW_DEPTHS, snowFlakes } = await import("../../web/js/game/theme-ui.js");
  assert.ok(SNOW_DEPTHS.back.n + SNOW_DEPTHS.front.n <= 200);
  let drawn = 0, fills = 0;
  globalThis.Path2D = class { rect() { drawn++; } };
  const ctx = { save() {}, restore() {}, fill() { fills++; }, globalAlpha: 1, fillStyle: "" };
  globalThis.matchMedia = () => ({ matches: true });
  snowFlakes(ctx, 0, 0, 320, 144, 1000);
  assert.equal(drawn, 0);
  globalThis.matchMedia = () => ({ matches: false });
  snowFlakes(ctx, 0, 0, 320, 144, 1000);
  assert.ok(drawn > 50 && drawn < 700, String(drawn));
  assert.ok(fills <= 2, "one fill for each colour, not one for each flake");
  delete globalThis.matchMedia;
});

test("the snowball fight: on and off, both sides throw, some hit and some are ducked, nobody leaves the open snow", async () => {
  const { FIGHTERS, PLAY, REST, THROW, fightAt, throwOf } = await import("../../web/js/game/snowfight.js");
  const { FOLK } = await import("../../web/js/game/muffles.js");
  assert.ok(FIGHTERS.length >= 2 && FIGHTERS.length <= 4);
  for (const f of FIGHTERS) assert.ok(!FOLK.some((x) => x.id === f.id && !x.scene), `${f.id} isn't one of the village's own: never seen twice there`);
  const map = theme.snowMap(yardMap(true, true, true, true)), seen = { hit: 0, miss: 0, rest: 0 }, by = new Set();
  for (let n = 0; n < (PLAY + REST) * 8; n++) {
    const t = throwOf(n);
    if (!t) { seen.rest++; continue; }
    seen[t.hit ? "hit" : "miss"]++; by.add(t.by);
    assert.notEqual(FIGHTERS[t.by].side, FIGHTERS[t.at].side, "never at its own side");
  }
  assert.ok(seen.hit > 20 && seen.miss > 15 && seen.rest === REST * 8, JSON.stringify(seen));
  assert.equal(by.size, FIGHTERS.length, "everyone throws");
  const poses = new Set();
  let last = null;
  for (let ms = 0; ms < THROW.round * (PLAY + REST) * 2; ms += 16) {
    const s = fightAt(ms);
    s.folk.forEach((f, i) => {
      poses.add(f.squash ? "duck" : f.pose);
      const at = map.tiles[Math.floor(f.y / 16) * map.cols + Math.floor(f.x / 16)];
      assert.equal(at, "snow", `${f.id} on ${at} at ${f.x},${f.y}`);
      if (last) assert.ok(Math.abs(f.x - last[i].x) <= 3 && Math.abs(f.y - last[i].y) <= 2, `${f.id} never jumps: ${last[i].x} to ${f.x}`);
    });
    if (s.ball) assert.ok(s.ball.up >= 0 && s.ball.up < 40);
    last = s.folk;
  }
  assert.deepEqual([...poses].sort(), ["duck", "laugh", "side", "stand", "walk", "windup"]);
  const a = fightAt(5000, true), b = fightAt(99000, true);
  assert.deepEqual(a, b, "reduce motion: they stand still");
  assert.ok(!a.ball && !a.burst);
});

const { blockedCells } = await import("../../web/js/game/room.js");
const { HATTED, XMAS_TREE, treeFrame, treeUp, villagerHat } = await import("../../web/js/game/theme-ui.js");
const { FOLK } = await import("../../web/js/game/muffles.js");
const { STATIONS } = await import("../../web/js/game/yard.js");

test("the Christmas tree: up to 6 January only, its bulbs taking turns, one set lit and still with reduced motion", () => {
  assert.equal(treeUp(theme.themeOn(day(2026, 12, 1))), true);
  assert.equal(treeUp(theme.themeOn(day(2027, 1, 6))), true);
  assert.equal(treeUp(theme.themeOn(day(2027, 1, 7))), false, "gone, though it is still winter");
  assert.equal(treeUp(theme.themeOn(day(2026, 7, 4))), false);
  assert.deepEqual([...new Set(Array.from({ length: 40 }, (_, i) => treeFrame(i * 300, false)))], [1, 2]);
  assert.equal(new Set(Array.from({ length: 40 }, (_, i) => treeFrame(i * 300, true))).size, 1);
  assert.ok(Array.from({ length: 200 }, (_, i) => treeFrame(i * 50, false)).join("").match(/^(1{20,}|2{20,})/), "calm: a second or more each");
  const png = readFileSync(new URL("../../web/game-art/festival/xmas_tree.png", import.meta.url));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [XMAS_TREE.w * 3, XMAS_TREE.h]);
});

test("nobody stands in the Christmas tree or hidden behind it, and every place in the village is still reached", () => {
  const T = XMAS_TREE, half = T.stand / 2;
  const hits = (x, y) => Math.abs(x - T.x) < half + 6 && y > T.y - 18 && y <= T.y + 2;
  for (const f of FOLK.filter((x) => !x.scene)) {
    if (f.walk) { const x0 = f.id === "villager2" ? T.clear : f.walk[0]; assert.ok(f.walk[2] < T.x - half || x0 > T.x + half + 8 || f.walk[1] > T.y + 4 || f.walk[3] < T.y - 18, f.id); continue; }
    assert.ok(!hits(f.x, f.y), `${f.id} stands in it`);
    if (f.y <= T.y && f.y > T.y - T.h) assert.ok(Math.abs(f.x - T.x) >= 26, `${f.id} is hidden behind it`);
  }
  const key = (p) => cellKey(p, YARD_WALK), reach = (extra) => {
    const shut = yardBlocked(key, extra), cols = Math.floor((YARD_WALK.x1 - YARD_WALK.x0) / 6) + 1, rows = Math.floor((YARD_WALK.y1 - YARD_WALK.y0) / 6) + 1;
    const start = key({ x: 160, y: 104 }), seen = new Set([start]), next = [start];
    while (next.length) {
      const [c, r] = next.pop().split(",").map(Number);
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const k = `${c + a},${r + b}`;
        if (c + a < 0 || r + b < 0 || c + a >= cols || r + b >= rows || shut.has(k) || seen.has(k)) continue;
        seen.add(k); next.push(k);
      }
    }
    return seen;
  };
  const tree = blockedCells([T], () => T.stand, YARD_WALK), before = reach(new Set()), after = reach(tree);
  assert.ok(tree.size > 4 && before.size > 500);
  for (const k of before) assert.ok(after.has(k) || tree.has(k), `${k} is cut off by the tree`);
  for (const s of STATIONS) assert.ok(!tree.has(key(s)), `the way to ${s.id}`);
});

test("Santa hats on some of the village's Muffles, up to 6 January, frame for frame over their own", () => {
  const img = (f) => f, xmas = theme.themeOn(day(2026, 12, 25)), late = theme.themeOn(day(2027, 1, 7));
  const wide = (f) => { const b = readFileSync(new URL(`../../web/game-art/${f}`, import.meta.url)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
  const village = FOLK.filter((f) => !f.scene).map((f) => f.id);
  assert.ok(HATTED.size >= 4 && HATTED.size < village.length / 2, "some, not all");
  for (const id of HATTED) {
    assert.ok(village.includes(id), id);
    assert.equal(villagerHat(id, xmas, img), "festival/muffle_santa_hat.png");
    assert.equal(villagerHat(id, late, img), null, "off after 6 January");
    assert.equal(villagerHat(id, null, img), null);
    assert.deepEqual(wide(`muffle/${id}.png`), wide("festival/muffle_santa_hat.png"), `${id}: a hat for every frame`);
  }
  for (const id of ["baker", "grocer", "child1", "child2", "basket"]) assert.equal(villagerHat(id, xmas, img), null, id);
});

test("the fishing spots in winter: the green ones under snow, the water open, the cave and the hot spring as ever", async () => {
  const { SPOTS, spotMap } = await import("../../web/js/game/pondscenes.js");
  const { snowFalls, snowLies, snowSpot, snowSpotMap } = await import("../../web/js/game/pondsnow.js");
  assert.deepEqual(Object.keys(SPOTS).filter((id) => snowLies(SPOTS[id])).sort(), ["dusk", "grove", "spark", "tide"]);
  assert.deepEqual(Object.keys(SPOTS).filter((id) => !snowFalls(SPOTS[id])), ["stone"]);
  const wet = (m) => m.tiles.map((t) => (WATER.has(t) ? t : 0));
  for (const id of ["dusk", "grove", "spark", "tide"]) {
    const before = JSON.stringify(SPOTS[id]), map = spotMap(id), tiles = [...map.tiles], s = snowSpot(SPOTS[id]), white = snowSpotMap(id);
    assert.deepEqual(wet(white), wet(map), `${id}: not a square of its water changes`);
    assert.ok(!white.tiles.some((t) => ["grass", "flowers", "tall_grass", "forest_floor"].includes(t)), `${id}: nothing green on the ground`);
    assert.equal(s.props.length, SPOTS[id].props.length);
    s.props.forEach((q, i) => { assert.deepEqual([q.x, q.y], [SPOTS[id].props[i].x, SPOTS[id].props[i].y]); assert.ok(existsSync(new URL(`../../web/game-art/${q.art}`, import.meta.url)), q.art); });
    assert.ok(!s.flat.some((q) => /lily/.test(q.art)));
    assert.equal(JSON.stringify(SPOTS[id]), before, "the spot itself is untouched"); assert.deepEqual(map.tiles, tiles);
  }
  const ui = read("web/js/game/fishing-ui.js");
  assert.match(ui, /snowing = snowy\(\) && \(!scene \|\| snowFalls\(scene\.spot\)\), rain = !snowing && \(wx \? wx\.rain : rainyOn\(\)\)/, "snow in place of the rain, and only then");
  assert.doesNotMatch(read("web/js/game/fishing.js"), /theme|pondsnow/, "what bites doesn't know");
});

test("the window's view under snow: no green but the pine's needles, the path and the walls as they were", async () => {
  const { snowPixel } = await import("../../web/js/game/roomview.js");
  const snowyTone = ([r, g, b]) => r >= 120 && b >= r && g >= r;
  for (const id of ["view_far", "view_mid", "view_near", "view_oak", "view_apple", "view_bush"]) {
    for (const c of [[118, 160, 138], [58, 132, 67], [31, 82, 54], [134, 184, 96], [252, 220, 74], [200, 112, 228], [154, 62, 192]]) assert.ok(snowyTone(snowPixel(id, ...c)), `${id} ${c}`);
  }
  for (const c of [[164, 114, 74], [136, 88, 60], [108, 66, 50]]) assert.deepEqual(snowPixel("view_near", ...c), c, "the path");
  assert.deepEqual(snowPixel("view_pine", 20, 60, 52), [20, 60, 52]);
  assert.deepEqual(snowPixel("view_oak", 18, 12, 24), [18, 12, 24], "outlines");
  assert.deepEqual(snowPixel("view_village", 216, 202, 168, 5), [216, 202, 168], "walls");
  assert.match(read("web/js/game/habitat.js"), /drawView\(ctx, art, snowy\(\)\)/);
});

test("the fence's snow: its middle tile is the last of its sheet, so under snow it is drawn from there, with the snow", async () => {
  const { inflateSync } = await import("node:zlib");
  const pixels = (f) => { // (8-bit RGBA or palette, no interlace: compared as rows of raw samples)
    const b = readFileSync(new URL(`../../web/game-art/battle/terrain/${f}.png`, import.meta.url));
    const w = b.readUInt32BE(16), h = b.readUInt32BE(20), type = b[25], parts = [];
    let plte = null, trns = null;
    for (let p = 8; p < b.length;) { const n = b.readUInt32BE(p), id = b.toString("latin1", p + 4, p + 8), d = b.subarray(p + 8, p + 8 + n); if (id === "IDAT") parts.push(d); if (id === "PLTE") plte = d; if (id === "tRNS") trns = d; p += n + 12; }
    const bpp = { 6: 4, 2: 3, 3: 1 }[type], raw = inflateSync(Buffer.concat(parts)), line = w * bpp, out = Buffer.alloc(line * h);
    assert.ok(bpp && b[24] === 8, f);
    for (let y = 0; y < h; y++) for (let x = 0; x < line; x++) {
      const kind = raw[y * (line + 1)], v = raw[y * (line + 1) + 1 + x], a = x >= bpp ? out[y * line + x - bpp] : 0, u = y ? out[(y - 1) * line + x] : 0, c = x >= bpp && y ? out[(y - 1) * line + x - bpp] : 0;
      const g = a + u - c, pa = Math.abs(g - a), pb = Math.abs(g - u), pc = Math.abs(g - c);
      out[y * line + x] = v + [0, a, u, (a + u) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? u : c][kind];
    }
    return (x, y) => { const i = y * line + x * bpp; if (type !== 3) return out[i + 3] === 0 ? "clear" : [...out.subarray(i, i + bpp)].join(); const k = out[i]; return trns && k < trns.length && trns[k] === 0 ? "clear" : [...plte.subarray(k * 3, k * 3 + 3), trns && k < trns.length ? trns[k] : 255].join(); };
  };
  const sheet = pixels("fence"), fill = pixels("fence_fill"), snow = pixels("fence_snow");
  let lying = 0;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 64; x++) { assert.equal(fill(x, y), sheet(48 + (x % 16), 48 + y)); if (snow(48 + (x % 16), 48 + y) !== "clear") lying++; }
  assert.ok(lying > 60, "and there is snow on it");
  assert.match(read("web/js/game/habitat.js"), /const full = l\.mask === 15 && !\(l\.terrain === "fence" && snowOut\(\)\);/);
});
