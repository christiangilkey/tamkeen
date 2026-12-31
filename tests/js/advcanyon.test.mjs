// Cíbola, the canyon a run can start in (prototype "adv_starts"; the owner, 2026-12-23: "canyons with like red rocks,
// valleys, like caves that you can go into ... sand pits that you can like walk close to and they'll try to like suck
// you in"). The map is laid out by hand in advcanyon.js, the pits' rule is advpits.js, and the engine's part is
// advbattle.js (layCanyon, openDoor, pitsTick). No screen code is read here.
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import assert from "node:assert/strict";
import * as CN from "../../web/js/game/advcanyon.js";
import * as CD from "../../web/js/game/advcanyon-draw.js";
import * as PT from "../../web/js/game/advpits.js";
import * as AR from "../../web/js/game/advareas.js";
import * as AB from "../../web/js/game/advbattle.js";
import * as HG from "../../web/js/game/advheight.js";
import * as battlemap from "../../web/js/game/battlemap.js";
import * as LT from "../../web/js/game/advlight.js";
import * as FL from "../../web/js/game/advfloors.js";
import * as FO from "../../web/js/game/advfoes.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { HIT_UP } from "../../web/js/game/crowdbattle.js";

const T = 16, W = { type: "grove", species: null };
const SEEDS = Array.from({ length: 30 }, (_, k) => k + 1);
const canyon = (seed, keys = false) => CN.makeCanyon(seed, battlemap, null, { keys });
const tileOf = (p) => [Math.floor(p.x / T), Math.floor(p.y / T)];
/** Every tile a creature can walk to from `from` (tile centres, four ways), never through one `shut(tx, ty)` says no to. */
function reach(m, from, shut = null) {
  const seen = new Uint8Array(m.cols * m.rows), [sx, sy] = tileOf(from), q = [[sx, sy]];
  const ok = (x, y) => x >= 0 && y >= 0 && x < m.cols && y < m.rows && !seen[y * m.cols + x] && battlemap.canStand(m, (x + 0.5) * T, (y + 0.5) * T, W) && !(shut && shut(x, y));
  if (!ok(sx, sy)) return seen;
  seen[sy * m.cols + sx] = 1;
  while (q.length) {
    const [x, y] = q.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (ok(x + dx, y + dy)) { seen[(y + dy) * m.cols + x + dx] = 1; q.push([x + dx, y + dy]); }
  }
  return seen;
}
/** Whether `p` (world px), or a tile next to it, was reached. */
const got = (m, seen, p) => { const [x, y] = tileOf(p); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (seen[(y + dy) * m.cols + x + dx]) return true; return false; };
const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const area = (seed, more = {}) => { const rand = rng(seed); return AB.newArea({ area: "wells", team: fighters(null, wildTeam(rand, 3)), cards: 400, ask, rand, seed, auto: true, v2: true, cardMode: true, roles: true, ...more }); };
/** The area with nothing else going on, its creature in hand, and a way to let time pass. */
function quiet(seed, more = {}) {
  const a = area(seed, more);
  a.foes = []; a.popUntil = 1e9; a.points = -1e12; a.nextLog = 1e9; a.inst.ai.me = null;
  const m = a.inst.mine[a.inst.me], ev = [];
  return { a, m, ev, run: (n) => { for (let i = 0; i < n; i++) ev.push(...AB.step(a, 1 / 30)); }, stand: (p) => Object.assign(m, { x: p.x, y: p.y + HIT_UP, vx: 0, vy: 0 }) };
}

test("the row: Cíbola, laid out by hand, hidden behind the starting areas' switch", () => {
  const a = AR.AREAS.wells;
  assert.equal(a.name, "C\u00edbola");
  assert.deepEqual([a.tier, a.flag, a.built, a.layout, a.cols, a.rows], [1, "adv_starts", true, "canyon", CN.COLS, CN.ROWS]);
  assert.equal(CN.AREA, "wells");
  assert.deepEqual(AR.lockOf("wells", { feature: (id) => id !== "adv_starts" }), { flag: "adv_starts" });
  // every ground and prop it lays is a row of the areas table, with a stand-in the game draws today
  for (const seed of [1, 2, 4]) {
    const m = canyon(seed, true);
    assert.equal(m.area, "wells");
    assert.deepEqual([m.cols, m.rows, m.floors.length], [CN.COLS, CN.ROWS + 28 + CN.IN_ROWS, 2]);
    for (const g of new Set(m.tiles)) assert.ok(battlemap.TERRAIN[g], `ground ${g}`);
    for (const g of new Set(m.advTiles)) assert.ok(g === CN.WALL || battlemap.TERRAIN[g] || AR.GROUND[g], `its own ground ${g}`);
    for (const p of m.props) { assert.ok(battlemap.PROPS[p.id], `prop ${p.id}`); if (p.adv) assert.ok(AR.AREA_PROPS[p.adv], `its own prop ${p.adv}`); }
  }
});

test("the valley's six grounds are drawn as themselves: paler patches over the earth for the eye only, rock in whole slabs, nothing washed over them", () => {
  // (the owner's pick, 2026-12-24: deep rust with paler patches; the art chat's pictures, c857ea18e and e3bd85d8a)
  const TR = battlemap.TERRAIN;
  const DRAWN = ["red_earth", "red_earth_pale", "slickrock", "river_bed", "red_sand", "thin_stream"];
  for (const seed of [1, 2, 4, 8, 16]) {
    const m = canyon(seed), g = (x, y) => m.tiles[y * CN.COLS + x];
    assert.equal(m.base, "red_earth");
    let red = 0, pale = 0, rock = 0, heldPale = 0, heldRock = 0;
    for (let y = 1; y < CN.ROWS - 1; y++) for (let x = 1; x < CN.COLS - 1; x++) {
      const i = y * CN.COLS + x, t = m.tiles[i], sides = (id) => [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => g(x + dx, y + dy) === id).length;
      // every tile shows the ground it is (a ramp's tile is drawn as the ground beside it, advheight: the one place a
      // picture and its ground may differ); the paler earth is red earth to the game
      if (DRAWN.includes(t) && !m.high.ramp[i]) assert.ok(t === m.advTiles[i] || (t === "red_earth_pale" && m.advTiles[i] === "red_earth"), `seed ${seed}: ${m.advTiles[i]} shows as ${t}`);
      if (t === "red_earth") red++;
      if (t === "red_earth_pale") { pale++; if (sides(t) >= 2) heldPale++; if (!m.high.ramp[i]) assert.equal(m.advTiles[i], "red_earth", `seed ${seed}: the paler earth is red earth to the game`); }
      if (t === "slickrock") { rock++; if (sides(t) >= 2) heldRock++; }
    }
    assert.ok(!m.advTiles.includes("red_earth_pale"), "never a ground of its own");
    for (const id of ["dirt", "cobbles", "sand", "shallows"]) assert.ok(!m.tiles.slice(0, CN.COLS * CN.ROWS).includes(id), `seed ${seed}: no stand-in ${id} left in the valley`);
    assert.ok(pale / (pale + red) > 0.12 && pale / (pale + red) < 0.45, `seed ${seed}: the rust leads, the pale lies in patches (${pale} of ${pale + red})`);
    assert.ok(heldPale / pale > 0.7, `seed ${seed}: ${heldPale} of ${pale} pale tiles lie inside a patch`);
    assert.ok(rock / (rock + pale + red) > 0.04 && rock / (rock + pale + red) < 0.36, `seed ${seed}: some bare rock, never most of the floor (${rock})`);
    assert.ok(heldRock / rock > 0.9, `seed ${seed}: the rock lies in slabs, ${heldRock} of ${rock} tiles with rock on two sides or more`);
  }
  // walked as the brief's table says (b1): the earth and the river bed plain, bare rock a little faster as cobbles, the
  // sand a little slower, the stream as shallow water, and water to every check that asks
  const same = (id, as) => { for (const k of ["walk", "speed", "grip", "atk", "def", "heal", "burn", "status", "shots", "favours", "bonus"]) assert.deepEqual(TR[id][k], TR[as][k], `${id}: ${k} as ${as}`); };
  for (const [id, as] of [["red_earth", "dirt"], ["red_earth_pale", "dirt"], ["river_bed", "dirt"], ["slickrock", "cobbles"], ["red_sand", "sand"], ["thin_stream", "shallows"]]) same(id, as);
  assert.ok(TR.slickrock.speed > 1 && TR.red_sand.speed < 1 && TR.thin_stream.speed < TR.red_sand.speed);
  assert.ok(battlemap.WATERY.has("thin_stream") && TR.thin_stream.anim === true);
  for (const id of ["red_earth", "red_earth_pale"]) assert.equal(AR.GROUND[id].name, "Red earth");
  assert.equal(AR.GROUND.red_earth_pale.of, "red_earth");
  assert.deepEqual(DRAWN.map((id) => TR[id].fills), [3, 1, 3, 2, 3, 1], "the fills' texture groups, as the pictures hold them");
  for (const id of DRAWN) assert.ok(AR.GROUND[id].drawn && battlemap.TERRAIN[TR[id].stands], `${id}: drawn, and a colour for the mini-map (${TR[id].stands})`);
  // (and with the starting areas' switch on the mini-map paints an area's own ground in that colour, not grey)
  assert.match(readFileSync(new URL("../../web/js/game/livebattle-ui.js", import.meta.url), "utf8"), /PLACEHOLDER\[id\] \|\| \(feature\("adv_starts"\) && PLACEHOLDER\[TERRAIN\[id\] && TERRAIN\[id\]\.stands\]\) \|\| "#777"/); // (behind the switch: the public shore's mini-map stays as it is)
  // without the pictures' terrain (a ground module that knows none of them) the stand-ins show and no pale is laid
  const bare = CN.makeCanyon(3, { TERRAIN: Object.fromEntries(Object.entries(TR).filter(([id]) => !AR.GROUND[id])) });
  assert.ok(bare.tiles.includes("dirt") && bare.tiles.includes("cobbles") && !DRAWN.some((id) => bare.tiles.includes(id)));
  // the drawer lays nothing over the six: a wash only on the three grounds that were the last to get their picture,
  // and only where a ground module does not know them (they are drawn now too: the court, the temple's and the caves' floors)
  const draw = readFileSync(new URL("../../web/js/game/advcanyon-draw.js", import.meta.url), "utf8");
  const wash = draw.slice(draw.indexOf("const WASH"), draw.indexOf("const hash"));
  for (const id of DRAWN) assert.doesNotMatch(wash, new RegExp(`${id}:`), `no wash over ${id}`);
  for (const id of ["court_flags", "temple_floor", "red_cave_floor"]) {
    assert.match(wash, new RegExp(`${id}:`), `${id} keeps its wash for a game without its picture`);
    assert.ok(AR.GROUND[id].drawn && TR[id], `${id}: drawn`);
    assert.match(draw, /WASH\[g0\] && !\(known && known\(g0\)\)/, "no wash once the ground has its own picture");
  }
  // the seep pool in the searcher's cave: water like the stream, waded through; the insides' walls their own pictures
  same("seep_pool", "shallows");
  assert.ok(battlemap.WATERY.has("seep_pool") && TR.seep_pool.anim === true && AR.GROUND.seep_pool.watery);
  for (const id of ["temple_wall", "red_cave_wall"]) { assert.ok(AR.GROUND[id].drawn && TR[id] && !TR[id].walk, `${id}: a wall`); assert.equal(AR.GROUND[id].of, "dungeon_wall"); }
  assert.doesNotMatch(draw, /function patch\(|g0 === "slickrock"|g0 === "red_earth"/, "no code-drawn patches on the earth or the rock");
});

/** A PNG's alpha at a pixel (8-bit RGBA, RGB, or a palette with its see-through entries: the art chat saves both
 *  kinds; the reader in room.test.mjs, with the palette added). */
function pngAlpha(url) {
  const buf = readFileSync(url);
  let pos = 8, w = 0, h = 0, type = 0, clear = null;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos), kind = buf.toString("ascii", pos + 4, pos + 8), data = buf.subarray(pos + 8, pos + 8 + len);
    if (kind === "IHDR") { w = data.readUInt32BE(0); h = data.readUInt32BE(4); type = data[9]; assert.equal(data[8], 8, "8 bits a channel"); }
    else if (kind === "tRNS") clear = data; // (a palette's alpha, entry by entry; entries past its end are solid)
    else if (kind === "IDAT") idat.push(data);
    pos += 12 + len;
  }
  const ch = type === 6 ? 4 : type === 3 ? 1 : 3, raw = inflateSync(Buffer.concat(idat)), stride = w * ch, rows = [], prev = new Uint8Array(stride);
  for (let y = 0; y < h; y++) {
    const row = new Uint8Array(stride), f = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const v = raw[y * (stride + 1) + 1 + x], a = x >= ch ? row[x - ch] : 0, b = prev[x], c = x >= ch ? prev[x - ch] : 0;
      const q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c);
      row[x] = (v + [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][f]) & 255;
    }
    rows.push(row); prev.set(row);
  }
  return { width: w, height: h, alpha: (x, y) => (ch === 4 ? rows[y][x * 4 + 3] : ch === 1 && clear && rows[y][x] < clear.length ? clear[rows[y][x]] : 255) };
}

test("the paler earth, the rock and the sand are laid through their corner sheets: an edge is an edge tile, never a whole square", () => {
  // (the owner saw square, blurry-edged paler patches, 2026-12-24: that picture came from a branch cut before the
  // floor's pictures were wired, where the patches were still 4 px blocks of colour drawn in code over the dirt
  // stand-in. This pins what the wired floor does, so the squares cannot come back.)
  // What the battle screen draws in a cell of the half-tile grid is drawCorners' layer: mask 15 is a middle tile, any
  // other mask that tile of the ground's corner sheet.
  for (const id of ["red_earth_pale", "slickrock", "red_sand"]) {
    for (const seed of [1, 2, 4, 8]) {
      const m = canyon(seed), t = (x, y) => m.tiles[y * CN.COLS + x];
      let edges = 0;
      for (let cy = 1; cy < CN.ROWS; cy++) for (let cx = 1; cx < CN.COLS; cx++) {
        const four = [t(cx - 1, cy - 1), t(cx, cy - 1), t(cx - 1, cy), t(cx, cy)];
        const own = four.reduce((bits, g, k) => bits | (g === id ? 1 << k : 0), 0);
        if (!own) continue;
        const L = battlemap.drawCorners(m, cx, cy).find((l) => l.terrain === id);
        assert.ok(L, `seed ${seed}: ${id} at ${cx},${cy} is drawn`);
        assert.equal(L.mask & own, own, `seed ${seed}: ${id} at ${cx},${cy} covers its own corners`);
        // where it meets only the red earth, the mask is its own corners exactly: the sheet's edge gives the shape
        if (four.every((g) => g === id || g === "red_earth")) {
          assert.equal(L.mask, own, `seed ${seed}: ${id} at ${cx},${cy} drawn with mask ${L.mask}, its corners are ${own}`);
          if (own !== 15) edges++;
        }
      }
      assert.ok(edges >= (id === "red_sand" ? 8 : 20), `seed ${seed}: ${id} has edges of its own against the earth (${edges})`); // (sand lies in a few small pockets)
    }
    // its corner sheet: 64 x 64, tile `mask` at column mask % 4, row mask / 4 (the rule the battle screen draws by),
    // each covering the quarters its mask names (NW 1, NE 2, SW 4, SE 8) and broken, not straight, where it ends
    const png = pngAlpha(new URL(`../../web/game-art/battle/terrain/${id}.png`, import.meta.url));
    assert.deepEqual([png.width, png.height], [64, 64], `${id}: its corner sheet`);
    for (let mask = 0; mask < 16; mask++) {
      const x0 = (mask % 4) * 16, y0 = Math.floor(mask / 4) * 16;
      const cover = [[0, 0], [8, 0], [0, 8], [8, 8]].map(([qx, qy]) => { let n = 0; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (png.alpha(x0 + qx + x, y0 + qy + y) > 0) n++; return n / 64; });
      const on = cover.filter((_, k) => mask & (1 << k)), off = cover.filter((_, k) => !(mask & (1 << k)));
      if (mask === 0) assert.equal(Math.max(...cover), 0, `${id}: tile 0 is empty`);
      else if (mask === 15) assert.equal(Math.min(...cover), 1, `${id}: tile 15 is whole`);
      else {
        assert.ok(Math.min(...on) > Math.max(...off), `${id}: tile ${mask} covers the quarters of its mask (${cover})`);
        assert.ok(cover.reduce((a, b) => a + b, 0) / 4 < 0.9 && Math.max(...on) > 0.4, `${id}: tile ${mask} is an edge, part ground and part clear`);
      }
    }
  }
  const ui = readFileSync(new URL("../../web/js/game/livebattle-ui.js", import.meta.url), "utf8");
  assert.match(ui, /const sx = full \? i \* TILE : \(i % 4\) \* TILE;\s+const sy = full \? 0 : Math\.floor\(i \/ 4\) \* TILE;/, "the battle screen takes tile `mask` from column mask % 4, row mask / 4");
});

test("on Cíbola's red ground attacks, letters and red foes stay readable: white edges, pale rims, less of the dusk's glow", () => {
  // the area's row says its ground is red, and only this area's; the view carries it, with rims by day and dusk only
  assert.equal(AR.AREAS.wells.redGround, true);
  for (const [id, a] of Object.entries(AR.AREAS)) if (id !== "wells") assert.equal(a.redGround, undefined, `${id}: no red ground`);
  const { a } = quiet(3);
  a.map.light = "warm"; assert.deepEqual(AB.view(a).adv.redGround, { rims: true });
  a.map.light = "night"; assert.deepEqual(AB.view(a).adv.redGround, { rims: false }, "at night each has its own small light: no rim");
  const rand = rng(5), shore = AB.newArea({ area: "shore", team: fighters(null, wildTeam(rand, 3)), cards: 400, ask, rand, seed: 5, auto: true, v2: true, cardMode: true, roles: true });
  assert.equal(AB.view(shore).adv.redGround, undefined, "another area: as ever");
  // the dusk look: about a third of a warm look's orange glow, here only; the look and the map both carry it
  const golden = AR.AREAS.wells.variants.find((v) => v.id === "golden");
  assert.ok(golden.light === "warm" && golden.glow > 0.1 && golden.glow < 0.6, `glow ${golden.glow}`);
  for (const [id, row] of Object.entries(AR.AREAS)) for (const v of row.variants || []) if (!(id === "wells" && v.id === "golden")) assert.equal(v.glow, undefined, `${id}/${v.id}: the usual glow`);
  assert.equal(CN.makeCanyon(3, battlemap, golden).glow, golden.glow);
  assert.equal(CN.makeCanyon(3, battlemap, AR.AREAS.wells.variants[0]).glow, undefined);
  assert.deepEqual(LT.lookOf("wells", 1, 0), { id: "golden", light: "warm", weather: "dust", glow: golden.glow });
  assert.deepEqual(LT.lookOf("wells", 1, 0, { first: true }), { id: "golden", light: "day", weather: "dust" }, "a first run's first area is by day: no glow to scale");
  assert.equal(LT.lookOf("ember", 0, 0).glow, undefined, "the volcano keeps all of its glow");
  // the battle screen: the glow by the look's share (else the map's, else all of it), and the marks' thin edge white
  // on red ground, red everywhere else (the owner's decision 84 A stands)
  const ui = readFileSync(new URL("../../web/js/game/livebattle-ui.js", import.meta.url), "utf8");
  assert.match(ui, /const warmAt = \(share\) => \(share >= 0 && share < 1 \? `rgba\(255, 110, 40, \$\{\(0\.08 \* share\)\.toFixed\(3\)\}\)` : LIGHT\.warm\);/);
  assert.match(ui, /const warmGlow = \(\) => warmAt\(LOOK \? LOOK\.glow : map && map\.glow\);/);
  assert.equal(ui.split("ctx.fillStyle = warmGlow();").length - 1 + (ui.split('LOOK.light === "warm" ? warmGlow()').length - 1), 2, "both the lit and the plain way of drawing use it");
  assert.match(ui, /ctx\.strokeStyle = `rgba\(\$\{v\.adv && v\.adv\.redGround \? "255, 255, 255" : "229, 72, 77"\}, \$\{Math\.min\(1, a \* 2\.4\)\}\)`;/);
  assert.match(ui, /ctx\.strokeStyle = `rgba\(143, 211, 255, /, "the low marks' blue dashes stay");
  // Adventure's own drawing: an orb's arming ring white on red ground; a pale rim on loose letters and on red and
  // orange foes, by the view's `rims`
  const dr = readFileSync(new URL("../../web/js/game/adventure-draw.js", import.meta.url), "utf8");
  assert.match(dr, /const arming = adv\.redGround \? "rgba\(255, 255, 255, 0\.9\)" : rgba\(R64\.red, 0\.8\);/);
  assert.equal(dr.split("armLine();").length - 1, 4, "the drawn shots (shot_looks) wear the same ring while they gather"); assert.match(dr, /ctx\.strokeStyle = arming; ctx\.stroke\(\); \};/); // (every ring in it, over a thin dark rim with the new grounds)
  assert.match(dr, /rimsOn = !!\(adv\.redGround && adv\.redGround\.rims\);/);
  assert.match(dr, /const rim = rimsOn && !f\.leaving && warm\(f\.kind\) \? rimmed\(art\) : null;/);
  assert.match(dr, /const rim = art && rimsOn \? rimmed\(art\) : null;/);
  // which foes count as red or orange: by their row's own colour (the wax family and the lampshell; never the thornhog)
  const hue = (hex) => { const r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255, mx = Math.max(r, g, b), d = mx - Math.min(r, g, b);
    const h = !d ? -1 : (mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60; return h >= 0 && (h <= 30 || h >= 340) && d / mx >= 0.5 && mx >= 0.5; };
  const here = Object.keys(FO.FOES).filter((k) => FO.FOES[k].family === "making" || FO.BORROWED.wells.includes(k));
  assert.deepEqual(here.filter((k) => FO.FOES[k].look && hue(FO.FOES[k].look.fill)).sort(), ["lampshell", "wax_drip", "wax_seal", "wax_seal_small"]);
});

test("red rock and valleys: more than a field with props, mirrored on some runs, never the same scenery twice", () => {
  let flips = 0;
  for (const seed of SEEDS) {
    const m = canyon(seed), n = CN.COLS * CN.ROWS;
    let open = 0, face = 0;
    for (let i = 0; i < n; i++) { if (m.canyon.kind[i] === CN.KIND.open) open++; if (m.canyon.kind[i] === CN.KIND.face) face++; }
    assert.ok(open / n > 0.3 && open / n < 0.6, `seed ${seed}: ${(open / n * 100).toFixed(0)}% of it is ground to walk`);
    assert.ok(face > 150, `seed ${seed}: cliff faces along the valleys (${face} tiles)`);
    if (m.canyon.flip) flips++;
  }
  assert.ok(flips > 5 && flips < SEEDS.length - 5, `${flips} of ${SEEDS.length} mirrored`);
  assert.notDeepEqual(canyon(1).props.map((p) => [p.id, p.x, p.y]), canyon(2).props.map((p) => [p.id, p.x, p.y]));
  assert.deepEqual(canyon(9).tiles, canyon(9).tiles, "the same run: the same place");
});

test("every place can be walked to from the way in: the Waystone, the court, the terraces, the caves and their insides", () => {
  for (const seed of SEEDS) {
    const m = canyon(seed, true), C = m.canyon, out = reach(m, m.starts.me);
    const need = { waystone: C.waystone, "the boss's spot": m.bossSpot, bowl: { x: C.bowl.x, y: C.bowl.y + 5 * T }, arch: C.arch };
    for (const l of m.links) need[`the way into ${l.name}`] = l.up;
    for (const h of m.high.hills) need[`the high ground ${h.name}`] = { x: h.x, y: h.y };
    for (const [k, r] of m.rockDoors.entries()) need[`rock door ${k + 1}`] = { x: r.x, y: r.y + 8 };
    for (const [name, p] of Object.entries(need)) assert.ok(got(m, out, p), `seed ${seed}: ${name} can't be reached`);
    assert.deepEqual(m.links.map((l) => l.name).sort(), ["roost", "temple", "west"]);
    assert.ok(m.links.every((l) => l.kind === "stairs" && l.look && l.up.y < CN.ROWS * T && l.down.y > C.inside * T));
    // inside the temple: the hall, the seal room and the plate room at once; the vault and the locked room only by their doors
    const R = C.rooms, link = (name) => m.links.find((l) => l.name === name);
    const temple = reach(m, link("temple").down);
    for (const [name, p] of Object.entries({ hall: R.hall, slab: R.slab, plate: R.plate, block: R.block, ...Object.fromEntries(R.stones.map((s, k) => [`seal stone ${k + 1}`, s])) })) assert.ok(got(m, temple, p), `seed ${seed}: ${name}`);
    assert.ok(!got(m, temple, R.plinth), `seed ${seed}: the vault is shut`);
    assert.ok(!got(m, temple, R.keyPrize), `seed ${seed}: the locked room is shut`);
    assert.ok(got(m, reach(m, link("west").down), R.camp), `seed ${seed}: the searcher's camp`);
    assert.ok(got(m, reach(m, link("roost").down), m.minibossSpot), `seed ${seed}: the Alicanto's roost`);
    // the three insides are apart: no walking from one into another
    assert.ok(!got(m, temple, R.camp) && !got(m, temple, R.nest));
  }
});

test("the walls tower: faces up to three tiles high, rock above every one, and never over ground anyone stands on", () => {
  assert.equal(CN.FACE_ROWS, 3);
  for (const seed of SEEDS) {
    const m = canyon(seed), K = m.canyon.kind, cols = m.cols, out = m.canyon.inside;
    const heights = [0, 0, 0, 0];
    for (let y = 1; y < out - 1; y++) for (let x = 0; x < cols; x++) {
      if (K[y * cols + x] !== CN.KIND.face) continue;
      assert.ok(!battlemap.canStand(m, (x + 0.5) * T, (y + 0.5) * T, W), `seed ${seed}: a face is rock (${x},${y})`);
      if (K[(y + 1) * cols + x] !== CN.KIND.open) continue; // (count each face once, from its foot)
      let h = 1;
      while (K[(y - h) * cols + x] === CN.KIND.face) h++;
      assert.ok(h <= CN.FACE_ROWS, `seed ${seed}: a face ${h} tiles high at ${x},${y}`);
      heights[h]++;
      // (rock, not ground, above its top row, unless the rock is a rib one tile thick: so it reads as a wall seen from above)
      if (h > 1) assert.notEqual(K[(y - h) * cols + x], CN.KIND.open, `seed ${seed}: rock above the face at ${x},${y}`);
    }
    assert.ok(heights[3] > heights[1] + heights[2], `seed ${seed}: most of the walls stand three tiles high (${heights.slice(1)})`);
    assert.ok(heights[3] >= 100, `seed ${seed}: ${heights[3]} columns of tall wall`);
  }
});

test("the floor is broken up: scenery along the walls and the stream, and a few hundred flat details the game already has", () => {
  let fewest = 1e9;
  for (const seed of SEEDS) {
    const m = canyon(seed), cols = m.cols, C = m.canyon;
    assert.ok(m.decals.length >= 300, `seed ${seed}: ${m.decals.length} flat details`);
    const kinds = new Set(m.decals.map((d) => d.id));
    assert.ok(kinds.size >= 5, `seed ${seed}: ${[...kinds]}`);
    for (const d of m.decals) {
      assert.ok(battlemap.DECALS[d.id], `seed ${seed}: ${d.id} is a picture the game has`);
      const i = (d.y / T) * cols + d.x / T;
      assert.ok(!m.propTiles[i], `seed ${seed}: nothing flat under a prop`);
      // (none in the stream; on a pit's sand only the wind's ripples, two tiles each way and clear of the funnel)
      if (d.id === "sand_ripples") { assert.deepEqual(battlemap.DECALS[d.id].size, [32, 32]); assert.ok(C.pits.every((p) => Math.hypot(p.x - d.x - 16, p.y - d.y - 16) > p.r + 16), `seed ${seed}: ripples in a funnel`); }
      else assert.ok(!["thin_stream", "red_sand"].includes(m.advTiles[i]), `seed ${seed}: ${d.id} in the stream or on a pit's sand`);
      if (d.id === "scree") assert.equal(m.advTiles[i - cols], CN.WALL, `seed ${seed}: scree lies directly below a wall`);
      assert.ok(battlemap.canStand(m, d.x + 8, d.y + 8, W), `seed ${seed}: on ground one can walk`);
    }
    // the court: not an empty yard (its paving is cracked and littered, its sides lined), its middle still clear
    const inCourt = (x, y) => x >= C.court.x0 * T && x < (C.court.x0 + C.court.w) * T && y >= C.court.y0 * T && y < (C.court.y0 + C.court.h) * T;
    assert.ok(m.decals.filter((d) => inCourt(d.x, d.y)).length >= 15, `seed ${seed}: the court's paving`);
    assert.ok(m.props.filter((p) => inCourt(p.x * T, p.y * T)).length >= 10, `seed ${seed}: what lines the court`);
    fewest = Math.min(fewest, m.advProps.length);
  }
  assert.ok(fewest >= 75, `at least ${fewest} things stand in the canyon`);
  // the monument in the court's middle is a picture only, and stands until the guardian wakes
  const draw = readFileSync(new URL("../../web/js/game/advcanyon-draw.js", import.meta.url), "utf8");
  assert.match(draw, /adv\.phase === "explore" && seen\(b\.x - 32/);
});

test("the canyon's own pace: its foe director earns its points slower, every other area at the usual speed", () => {
  // (narrow ways bring every foe to the creature sooner: at the usual speed a visit paid and hurt more than a first
  // area may, measured by the rules everyone plays; the number is tuned there, tools/game_sim --real --starts --first wells)
  assert.ok(AR.AREAS.wells.pace >= 0.3 && AR.AREAS.wells.pace < 1, `pace ${AR.AREAS.wells.pace}`);
  for (const [id, a] of Object.entries(AR.AREAS)) if (id !== "wells") assert.equal(a.pace, undefined, `${id} has no pace of its own`);
  assert.equal(area(3).pace, AR.AREAS.wells.pace);
  assert.equal(area(3, { area: "willow" }).pace, 1);
  const eng = readFileSync(new URL("../../web/js/game/advbattle.js", import.meta.url), "utf8");
  assert.match(eng, /a\.points \+= h \* 0\.9 \* \(1 \+ 0\.4 \* fog\(a\)\) \* \(awake < 4 \? 2 : 1\) \* a\.pace;/);
  // the director earns points at that share of the usual speed: same area, same seed, same time
  const earned = (pace) => { const a = area(5); a.pace = pace; a.popUntil = 0; a.foes.length = 0; a.points = 0; for (let k = 0; k < 30; k++) AB.step(a, 1 / 30); return a.points; };
  const full = earned(1), slow = earned(0.5);
  assert.ok(full > 0 && Math.abs(slow / full - 0.5) < 0.02, `${slow} of ${full}`);
});

test("for the other builders: the boss's open court, the mini boss's cave, the locked door and the rock-door spots", () => {
  for (const seed of SEEDS) {
    const m = canyon(seed, true), C = m.canyon;
    // map.bossSpot: in front of the temple's stair, in the court's paving, with wide open ground round it
    const [bx, by] = tileOf(m.bossSpot);
    assert.ok(by > C.temple.y0 + C.temple.h && by < C.court.y0 + C.court.h, `seed ${seed}: in the court, below the stair`);
    for (let dy = -6; dy <= 6; dy++) for (let dx = -7; dx <= 7; dx++) { // (about 220 x 220 px, as the foes builder asked)
      const x = (bx + dx + 0.5) * T, y = (by + dy + 0.5) * T;
      assert.ok(battlemap.canStand(m, x, y, W), `seed ${seed}: open ground ${dx},${dy} from the boss's spot`);
      assert.ok(!PT.inPit(PT.newPits(C.pits), x, y), `seed ${seed}: no pit in the middle of the court (${dx},${dy})`);
    }
    assert.ok(Math.hypot(C.waystone.x - m.bossSpot.x, C.waystone.y - m.bossSpot.y) >= 6 * T, "the Waystone stands clear of the monument");
    // map.minibossSpot: a cave of its own with about 12 x 9 tiles of open ground
    const [nx, ny] = tileOf(m.minibossSpot);
    let openN = 0;
    for (let dy = -4; dy <= 4; dy++) for (let dx = -6; dx <= 5; dx++) if (battlemap.canStand(m, (nx + dx + 0.5) * T, (ny + dy + 0.5) * T, W)) openN++;
    assert.ok(openN >= 84, `seed ${seed}: ${openN} of 108 tiles open round the roost`);
    assert.ok(ny >= C.inside, "on the insides' sheet");
    // map.keyDoor: {x, y, keyId} as adventure-contracts.md has it, in the temple
    assert.deepEqual([m.keyDoor.keyId, m.keyDoor.from, m.keyDoor.shown, m.keyDoor.open], ["gold_feather", "alicanto", true, false]);
    assert.equal(m.keyDoor.tiles.length, 3, "three tiles across the way");
    assert.ok(m.keyDoor.tiles.every((t) => t.ty === m.keyDoor.tiles[0].ty && m.propTiles[t.ty * m.cols + t.tx] === CN.DOOR_PROP), "side by side in a north wall, shut");
    // map.rockDoors: at least four spots at the foot of a cliff, apart from each other, with rock behind for a chamber
    assert.equal(m.rockDoors.length, 5, `seed ${seed}: ${m.rockDoors.length} rock-door spots`);
    assert.deepEqual(m.rockDoors.map((r) => [C.flip ? CN.COLS - r.tx - 2 : r.tx, r.ty]), CN.PLAN.doors, `seed ${seed}: where the plan cut the cliff for them`);
    for (const r of m.rockDoors) {
      assert.deepEqual([r.x, r.y], [(r.tx + 1) * T, r.ty * T], "x: the door's middle; y: the foot of the rock face");
      for (const [dx, dy] of [[-8, 8], [8, 8], [-8, 24], [8, 24]]) assert.ok(battlemap.canStand(m, r.x + dx, r.y + dy, W), `seed ${seed}: 32 x 32 px to stand on before the door at ${r.tx},${r.ty}`);
      for (let k = 1; k <= 6; k++) assert.equal(m.advTiles[(r.ty - k) * m.cols + r.tx], CN.WALL, `seed ${seed}: rock ${k} rows behind the door at ${r.tx},${r.ty}`);
      assert.ok(r.depth >= 6);
      assert.ok(!PT.inPit(PT.newPits(C.pits), r.x, r.y + 8, -PT.PIT.reach), `seed ${seed}: no funnel on the doorstep`);
      for (const q of m.rockDoors) if (q !== r) assert.ok(Math.hypot(q.x - r.x, q.y - r.y) >= 8 * T, `seed ${seed}: two rock doors side by side`);
    }
  }
});

test("without the mini bosses' keys the locked room shows no door at all: plain wall", () => {
  for (const seed of [1, 2, 4, 5]) {
    const m = canyon(seed, false);
    assert.equal(m.keyDoor.shown, false);
    assert.deepEqual(m.keyDoor.tiles, []);
    // nothing is cut for it: wall where the door, its passage, the room and the way to it would be
    const I = CN.INSIDE.temple, Y2 = m.canyon.inside;
    for (const [x0, y0, w, h] of [I.keyway, I.keypass, I.keyroom]) for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
      assert.equal(m.advTiles[(Y2 + y) * m.cols + (m.canyon.flip ? CN.COLS - 1 - x : x)], CN.WALL, `seed ${seed}: wall at ${x},${y} of the insides`);
    }
    assert.ok(!got(m, reach(m, m.links.find((l) => l.name === "temple").down), m.canyon.rooms.keyPrize));
    const a = area(seed);
    assert.ok(!a.things.some((t) => t.kind === "feather_door"), "and nothing to walk up to");
  }
});

test("the sand pits: marked by sand, near the edges, never across the only way, never where the player must stand", () => {
  for (const seed of SEEDS) {
    const m = canyon(seed, true), C = m.canyon, pits = PT.newPits(C.pits);
    assert.equal(pits.length, 4);
    for (const p of pits) {
      assert.equal(m.advTiles[Math.floor(p.y / T) * m.cols + Math.floor(p.x / T)], "red_sand", `seed ${seed}: a pit lies in its pocket of sand`);
      assert.ok(Math.hypot(p.x - m.starts.me.x, p.y - m.starts.me.y) > p.reach + 8 * T, `seed ${seed}: none by the way in`);
    }
    for (const p of [m.starts.me, C.waystone, m.bossSpot, ...m.links.map((l) => l.up)]) assert.ok(!PT.inPit(pits, p.x, p.y, 8), `seed ${seed}: a pit reaches a place the player must stand`);
    // walking round every pit's whole reach, everything is still there to walk to
    const dry = reach(m, m.starts.me, (x, y) => PT.inPit(pits, (x + 0.5) * T, (y + 0.5) * T, 4));
    const need = { waystone: C.waystone, "the boss's spot": m.bossSpot };
    for (const l of m.links) need[`the way into ${l.name}`] = l.up;
    for (const h of m.high.hills) need[`the high ground ${h.name}`] = { x: h.x, y: h.y };
    for (const [name, p] of Object.entries(need)) assert.ok(got(m, dry, p), `seed ${seed}: a pit lies across the only way to ${name}`);
  }
});

test("a pit's rule: a pull slower than walking, a little health after two seconds in the funnel, thrown clear, then left alone", () => {
  const P = PT.PIT;
  assert.ok(P.speed <= 30 && P.hurt <= 0.05 && P.sink >= 2 && P.rest >= 2, "gentle numbers");
  const pits = PT.newPits([{ x: 100, y: 100, r: 30 }]);
  assert.deepEqual(PT.stepPits(pits, 0.1, [{ id: "me", x: 100 + 30 + P.reach + 1, y: 100 }]), [], "out of reach: nothing");
  assert.deepEqual(PT.stepPits(pits, 0.1, [{ id: "me", x: 110, y: 100, safe: true }]), [], "in the air: nothing");
  const edge = PT.stepPits(pits, 0.1, [{ id: "me", x: 100 + 30 + P.reach / 2, y: 100 }]);
  assert.equal(edge.length, 1);
  assert.ok(edge[0].what === "pull" && edge[0].dx < 0 && Math.abs(edge[0].dx) < P.speed * 0.1 * 0.6, "half way in: about half the pull, toward the middle");
  // standing in the funnel: pulled each moment, swallowed once after `sink` seconds, thrown out the way it came in
  let swallowed = null, t = 0;
  for (; t < 5 && !swallowed; t += 0.1) swallowed = PT.stepPits(pits, 0.1, [{ id: "me", x: 120, y: 100 }]).find((e) => e.what === "swallow") || null;
  assert.ok(swallowed && Math.abs(t - P.sink) < 0.25, `swallowed after ${t.toFixed(1)} s`);
  assert.equal(swallowed.hurt, P.hurt);
  assert.ok(swallowed.to.x > 100 + pits[0].reach && Math.abs(swallowed.to.y - 100) < 1, "thrown out past its reach, on the side it walked in from");
  assert.deepEqual(PT.stepPits(pits, 0.1, [{ id: "me", x: 120, y: 100 }]), [], "and left alone for a moment");
  assert.equal(PT.pitsView(pits)[0].reach, 30 + P.reach);
  // leaving the funnel in time: it lets go
  const p2 = PT.newPits([{ x: 0, y: 0, r: 30 }]);
  for (let k = 0; k < 15; k++) PT.stepPits(p2, 0.1, [{ id: "me", x: 10, y: 0 }]);
  for (let k = 0; k < 10; k++) PT.stepPits(p2, 0.1, [{ id: "me", x: 200, y: 0 }]);
  assert.equal(PT.pitsView(p2)[0].sink, 0);
});

test("in the engine a pit pulls the creature in, costs a little, and never takes its last health", () => {
  const { a, m, ev, run, stand } = quiet(1);
  a.popUntil = 0; // (no shield: under one, as while a card is open, a pit leaves the creature alone)
  assert.equal(a.pits.length, 4);
  const p = a.pits[1], max = m.max;
  stand({ x: p.x + p.r + 10, y: p.y });
  const x0 = m.x;
  run(20);
  assert.ok(m.x < x0 - 2, "drawn toward the middle while standing still");
  stand({ x: p.x + 6, y: p.y });
  m.hp = max;
  run(Math.ceil((PT.PIT.sink + 0.5) * 30));
  const sw = ev.find((e) => e.kind === "pit" && e.what === "swallow");
  assert.ok(sw, "swallowed");
  assert.ok(m.hp < max && m.hp >= max * (1 - PT.PIT.hurt) - 1e-6, `a little health: ${m.hp} of ${max}`);
  assert.ok(Math.hypot(m.x - p.x, m.y - HIT_UP - p.y) > p.r, "thrown back out of the funnel");
  // at its last health: the pit takes nothing more, and the run goes on
  ev.length = 0;
  for (const q of a.pits) q.rest.clear();
  m.hp = 1; stand({ x: p.x + 6, y: p.y });
  run(Math.ceil((PT.PIT.sink + 0.5) * 30));
  assert.ok(ev.some((e) => e.kind === "pit"), "swallowed again");
  assert.ok(m.hp >= 1 && !m.fainted, "a pit ends no run");
});

test("the temple's seals: touched in the slab's order they open the vault; a wrong stone costs nothing", () => {
  for (const seed of [1, 4, 7]) {
    const { a, m, ev, run, stand } = quiet(seed);
    const seals = a.things.find((t) => t.kind === "seals"), prize = a.things.find((t) => t.in === seals.id);
    assert.ok(seals && prize && prize.hidden && seals.ordered && seals.marks.length === 4);
    assert.deepEqual(seals.marks.map((k) => k.n).sort(), [1, 2, 3, 4]);
    const R = a.map.canyon.rooms, down = a.map.links.find((l) => l.name === "temple").down;
    stand(R.hall); run(3);
    const by = (n) => seals.marks.find((k) => k.n === n);
    stand(by(3)); run(3);
    assert.ok(!by(3).lit && ev.some((e) => e.kind === "secret-wrong" && e.what === "seals"), `seed ${seed}: out of order: a chime, nothing lit`);
    for (const n of [1, 2, 3, 4]) { stand(by(n)); run(3); }
    assert.ok(seals.open && !prize.hidden, `seed ${seed}: all four lit, the prize out`);
    assert.ok(ev.some((e) => e.kind === "door-open" && e.door === "vault"));
    assert.ok(a.map.canyon.doors.vault.open && a.map.canyon.doors.vault.tiles.every((t) => !a.map.propTiles[t.ty * a.map.cols + t.tx]));
    assert.ok(got(a.map, reach(a.map, down), R.plinth), `seed ${seed}: the vault can be walked into`);
    assert.ok(Math.hypot(prize.x - R.plinth.x, prize.y - R.plinth.y) < 2, "its prize waits on the plinth");
  }
});

test("the feather door: shut without the gold feather, open with it, and the room behind holds its prize", () => {
  for (const held of [false, true]) {
    const { a, ev, run, stand } = quiet(2, { keys: true, hasKey: (id) => held && id === "gold_feather" });
    const door = a.things.find((t) => t.kind === "feather_door"), prize = a.things.find((t) => t.in === door.id);
    assert.ok(door && prize && prize.hidden);
    assert.deepEqual([door.keyId, door.from], ["gold_feather", "alicanto"]);
    stand({ x: door.x - 8, y: door.y }); run(4);
    assert.equal(!!door.open, held, held ? "the feather fits" : "no feather: it stays shut");
    assert.equal(ev.some((e) => e.kind === "door-open" && e.door === "key"), held);
    assert.equal(got(a.map, reach(a.map, a.map.links.find((l) => l.name === "temple").down), a.map.canyon.rooms.keyPrize), held);
    assert.equal(prize.hidden, !held);
  }
  // without the foes session's own check, the run's record of the mini boss beaten is the key
  const { a, run, stand } = quiet(2, { keys: true });
  a.run.beaten = { alicanto: 1 };
  const door = a.things.find((t) => t.kind === "feather_door");
  stand({ x: door.x - 8, y: door.y }); run(4);
  assert.ok(door.open);
});

test("the searcher's camp gives up its satchel, and every secret's prize is one free satchel", () => {
  const { a, run, stand } = quiet(4, { keys: true });
  const camp = a.things.find((t) => t.kind === "camp"), prize = a.things.find((t) => t.in === camp.id);
  assert.ok(camp && prize.hidden);
  stand(camp); run(3);
  assert.ok(camp.open && !prize.hidden);
  for (const kind of ["seals", "plates", "camp", "feather_door"]) {
    const t = a.things.find((x) => x.kind === kind), p = a.things.filter((x) => x.in === t.id);
    assert.ok(t.secret, kind);
    assert.deepEqual(p.map((x) => [x.kind, x.free]), [["satchel", true]], `${kind}: one satchel, no letters`);
  }
});

test("the engine plays it: heights and floors of its own, foes outdoors only, the Waystone where the layout says", () => {
  for (const seed of [11, 12, 4000, 4001]) {
    const a = area(seed);
    assert.equal(a.map.area, "wells");
    assert.ok(a.high && a.high.hills.length === 5, "the terraces, the rim and the ledge are high ground");
    assert.ok(a.floors && a.floors.links.length === 3);
    const way = a.things.find((t) => t.kind === "waystone");
    assert.ok(Math.hypot(way.x - a.map.canyon.waystone.x, way.y - a.map.canyon.waystone.y) < 3 * T);
    assert.ok(a.things.filter((t) => t.kind === "satchel" && !t.hidden).length >= 2);
    for (const t of a.things.filter((x) => (x.kind === "satchel" && !x.hidden && !x.in) || x.kind === "chest")) assert.ok(t.y < CN.ROWS * T && !PT.inPit(a.pits, t.x, t.y), `${t.kind}: outdoors, out of the pits`);
    for (let i = 0; i < 1800; i++) AB.step(a, 1 / 30);
    assert.ok(a.foes.length > 0);
    for (const f of a.foes) assert.ok(f.y < CN.ROWS * T + 40, `a ${f.kind} spawned inside`);
  }
});

test("heights laid by hand (advheight.js layFixed): the rects, their stairs and their cliffs", () => {
  const cols = 30, rows = 20, map = { cols, rows, tiles: new Array(cols * rows).fill("dirt"), propTiles: new Array(cols * rows).fill(null), props: [] };
  const h = HG.layFixed(map, [{ x0: 5, y0: 4, w: 10, h: 8, lv: 1, name: "hill", ramps: [{ side: "s", at: 3, wide: 2 }] }], T);
  assert.deepEqual([h.cols, h.rows, h.hills.length, h.hills[0].name, h.hills[0].lv], [cols, rows, 1, "hill", 1]);
  assert.equal(h.hills[0].ramps.length, 1, "one stair, two tiles wide");
  let top = 0, cliff = 0, ramp = 0;
  for (let i = 0; i < cols * rows; i++) { if (h.level[i] === 1) top++; if (map.tiles[i] === HG.CLIFF) cliff++; if (h.ramp[i]) ramp++; }
  assert.ok(top > 30 && cliff > 20 && ramp >= 2, `${top} tiles of top, ${cliff} of cliff, ${ramp} of stair`);
  // the top is reached by the stair, and only by it
  const m2 = { ...map, width: cols * T, height: rows * T, high: h };
  const around = reach(m2, { x: 8, y: 8 });
  assert.ok(got(m2, around, { x: h.hills[0].x, y: h.hills[0].y }), "up the stair");
  const shut = reach(m2, { x: 8, y: 8 }, (x, y) => !!h.ramp[y * cols + x]);
  assert.ok(!shut[Math.floor(h.hills[0].y / T) * cols + Math.floor(h.hills[0].x / T)], "no other way up");
});

// ---------- 2026-12-24: the map fits its finished art (the temple's rows, a taller sheet, the doors in north walls) ----------
test("the temple, row by row: walls two and three tiles tall that block every row, stairs through the whole of each, the shrine on row 10", () => {
  assert.deepEqual([CN.ROWS, CN.IN_ROWS], [67, 34], "three rows taller, and room inside for the doors' passages");
  assert.deepEqual([CN.PLAN.court.y0, CN.PLAN.court.h, CN.PLAN.yard.y0, CN.PLAN.yard.h, CN.PLAN.temple.y0, CN.PLAN.temple.h, CN.PLAN.temple.top.y0, CN.PLAN.temple.top.h], [19, 17, 1, 18, 3, 16, 5, 9]);
  for (const seed of SEEDS) {
    const m = canyon(seed, true), C = m.canyon, g = m.high, at = (x, y) => y * m.cols + x, tag = `seed ${seed}`;
    assert.equal(m.rows, CN.ROWS + 28 + CN.IN_ROWS);
    const lower = g.hills.find((h) => h.name === "temple"), upper = g.hills.find((h) => h.name === "temple_top");
    assert.deepEqual([lower.face, lower.y0, lower.h, upper.face, upper.y0, upper.h], [3, 3, 16, 2, 5, 9]);
    const stand = (x, y) => battlemap.canStand(m, (x + 0.5) * T, (y + 0.5) * T, W), stair = (x) => x >= 48 && x <= 51;
    // the walls: 16-18 the lower one, 12-13 the upper one; every row of each is rock but for the stair's four columns
    for (const [rows, h, lv] of [[[16, 17, 18], lower, 1], [[12, 13], upper, 2]]) for (const y of rows) for (let x = h.x0; x < h.x0 + h.w; x++) {
      assert.equal(g.level[at(x, y)], lv, `${tag}: ${x},${y}`);
      assert.equal(!!g.ramp[at(x, y)], stair(x), `${tag}: the stair at ${x},${y}`);
      assert.equal(m.tiles[at(x, y)] === HG.CLIFF, !stair(x), `${tag}: wall at ${x},${y}`);
      assert.equal(stand(x, y), stair(x), `${tag}: only the stair is walked at ${x},${y}`);
    }
    // the back edges (3 and 5) and the sides are rock too; the side stairs are at rows 7-8
    for (let x = lower.x0; x < lower.x0 + lower.w; x++) assert.ok(!stand(x, 3), `${tag}: the lower back edge`);
    for (let x = upper.x0; x < upper.x0 + upper.w; x++) assert.ok(!stand(x, 5), `${tag}: the upper back edge`);
    for (const x of [lower.x0, lower.x0 + lower.w - 1]) for (let y = 3; y <= 18; y++) assert.equal(!!g.ramp[at(x, y)], y === 7 || y === 8, `${tag}: side stair at ${x},${y}`);
    // the floors: 4 behind the upper terrace, 14-15 in front of it (level 1); 6-11 on top (level 2); the court from 19
    for (const [y, x, lv] of [[4, 50, 1], [14, 45, 1], [15, 55, 1], [6, 45, 2], [11, 55, 2], [19, 50, 0], [35, 50, 0]]) { assert.ok(stand(x, y), `${tag}: floor at ${x},${y}`); assert.equal(HG.levelAt(g, (x + 0.5) * T, (y + 0.5) * T), lv); }
    // the shrine: its foot on row 10, columns 47-52 (rock to the engine, with the row above); the doorway before its middle two
    assert.deepEqual([C.shrine.x0, C.shrine.y, C.shrine.w], [47, 10, 6]);
    for (let x = 47; x <= 52; x++) for (const y of [9, 10]) assert.ok(!stand(x, y), `${tag}: the shrine at ${x},${y}`);
    const door = m.links.find((l) => l.name === "temple");
    assert.deepEqual(tileOf(door.up).map((v, k) => (k ? v : v === 49 || v === 50)), [true, 11], `${tag}: the doorway on row 11, between the shrine and the stair's top`);
    // the Waystone three tiles clear of the stair's foot, the boss's spot six rows on
    const mid = C.flip ? 49 : 50; // (the map's middle line lies between columns 49 and 50: a mirrored map's spots stand one to the west)
    assert.deepEqual([tileOf(C.waystone), tileOf(m.bossSpot)], [[mid, 22], [mid, 28]]);
    // no way up but the stairs: with the lower terrace's shut nothing of the temple is reached, with the upper one's only the lower floor
    const spot = (x, y) => at(x, y);
    const none = reach(m, m.starts.me, (x, y) => !!g.ramp[at(x, y)] && g.owner[at(x, y)] === lower.id);
    assert.ok(!none[spot(50, 14)] && !none[spot(45, 8)] && !none[spot(50, 4)], `${tag}: a wall was walked through`);
    const low = reach(m, m.starts.me, (x, y) => !!g.ramp[at(x, y)] && g.owner[at(x, y)] === upper.id);
    assert.ok(low[spot(50, 14)] && low[spot(50, 4)] && !low[spot(45, 8)] && !low[spot(50, 11)], `${tag}: the upper wall was walked through`);
    const all = reach(m, m.starts.me);
    assert.ok(all[spot(45, 8)] && all[spot(50, 11)] && all[spot(41, 8)] && all[spot(59, 8)], `${tag}: every floor of the temple is reached`);
  }
});

test("the court keeps its rock: 17 rows with the boss's 13 x 13 open, a worn rim, and no way in from the valley but the neck", () => {
  for (const seed of SEEDS) {
    const m = canyon(seed, true), C = m.canyon, c = C.court, tag = `seed ${seed}`;
    const open = (x, y) => x >= 0 && y >= 0 && x < m.cols && y < CN.ROWS && m.advTiles[y * m.cols + x] !== CN.WALL;
    const [bx, by] = tileOf(m.bossSpot), bottom = c.y0 + c.h - 1;
    assert.deepEqual([c.y0, c.h, c.w], [19, 17, 32]);
    for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) { // El Testigo's yard: paving, nothing on it, inside the court
      const i = (by + dy) * m.cols + bx + dx;
      assert.ok(m.advTiles[i] === "court_flags" && !m.propTiles[i] && by + dy >= c.y0 && by + dy <= bottom, `${tag}: the boss's yard at ${dx},${dy}`);
    }
    // the neck is the only way: shut it (the rows just under the court, round its middle) and nothing of the court is reached
    const shut = reach(m, m.starts.me, (x, y) => Math.abs(x - bx) <= 5 && y > bottom && y <= bottom + 4);
    for (let x = c.x0; x < c.x0 + c.w; x++) assert.ok(!shut[(c.y0 + 5) * m.cols + x] && !shut[bottom * m.cols + x], `${tag}: into the court past the neck at column ${x}`);
    // and rock stands under its bottom row everywhere else: at least three rows of it
    for (let x = c.x0; x < c.x0 + c.w; x++) { if (Math.abs(x - bx) <= 5) continue; for (let k = 1; k <= 3; k++) assert.ok(!open(x, bottom + k), `${tag}: no rock ${k} under the court at column ${x}`); }
    // its rim is worn: the listed flags carry a broken flag or weeds, flat on whole paving (nothing is cut out of the
    // court, so its edge is a clean line); the rest of it paving or the pits' sand
    let gone = 0;
    const flat = new Map(m.decals.map((d) => [(d.y / T) * m.cols + d.x / T, d.id]));
    for (let y = c.y0; y <= bottom; y++) for (let x = c.x0; x < c.x0 + c.w; x++) {
      const g = m.advTiles[y * m.cols + x], dx = C.flip ? c.x0 + c.w - 1 - x : x - c.x0, lost = CN.COURT_LOST.has(dx + "," + (y - c.y0));
      assert.ok(battlemap.TERRAIN[m.tiles[y * m.cols + x]].walk, `${tag}: the court is open ground at ${x},${y}`);
      if (g === "red_sand") continue;
      assert.equal(g, "court_flags", `${tag}: ${x},${y}`);
      if (lost && !m.propTiles[y * m.cols + x]) { assert.ok(["court_broken_flag", "court_weeds"].includes(flat.get(y * m.cols + x)), `${tag}: a worn flag at ${x},${y}`); gone++; }
    }
    assert.ok(gone >= 12, `${tag}: ${gone} worn flags on the rim`);
  }
});

test("the temple's doors stand in north walls, three tiles across, with a passage behind: nothing is locked in or out", () => {
  for (const seed of SEEDS.slice(0, 12)) {
    const m = canyon(seed, true), C = m.canyon, R = C.rooms, tag = `seed ${seed}`;
    const wall = (x, y) => m.advTiles[y * m.cols + x] === CN.WALL, floor = (x, y) => m.advTiles[y * m.cols + x] === "temple_floor";
    for (const [id, d, behind] of [["vault", C.doors.vault, R.plinth], ["key", m.keyDoor, R.keyPrize]]) {
      const ts = d.tiles, y = ts[0].ty, x0 = Math.min(...ts.map((t) => t.tx));
      assert.deepEqual(ts.map((t) => [t.tx - x0, t.ty - y]).sort(), [[0, 0], [1, 0], [2, 0]], `${tag}: the ${id} door, three tiles side by side`);
      assert.deepEqual(d.at, { x: (x0 + 1.5) * T, y: (y + 1) * T }, "its picture: the middle of its foot");
      for (let k = 0; k < 3; k++) {
        assert.equal(m.propTiles[y * m.cols + x0 + k], CN.DOOR_PROP, "shut");
        assert.ok(floor(x0 + k, y + 1) && floor(x0 + k, y + 2), `${tag}: the room lies south of the ${id} door`);
        for (let n = 0; n <= 3; n++) assert.ok(floor(x0 + k, y - n), `${tag}: its passage runs north ${n}`);
      }
      for (let n = 0; n <= 2; n++) assert.ok(wall(x0 - 1, y - n) && wall(x0 + 3, y - n), `${tag}: wall each side of the ${id} door's passage`);
      assert.ok(behind.y < d.at.y - 3 * T, `${tag}: what it keeps lies north of it`);
    }
    // the feather door's own spot: the tile before its middle
    assert.deepEqual([m.keyDoor.x, m.keyDoor.y], [m.keyDoor.at.x, m.keyDoor.at.y + T / 2]);
    // shut: the hall, the seal room, the plate room and the way to the locked room are walked; not the vault, not the room
    const down = m.links.find((l) => l.name === "temple").down, seen = reach(m, down);
    for (const [name, p] of Object.entries({ hall: R.hall, slab: R.slab, plate: R.plate, block: R.block, "before the feather door": m.keyDoor })) assert.ok(got(m, seen, p), `${tag}: ${name}`);
    assert.ok(!got(m, seen, R.plinth) && !got(m, seen, R.keyPrize));
    // the slab stands against the seal room's north wall beside the vault's door; the stones stand clear of walls
    const [sx, sy] = tileOf(R.slab), vy = C.doors.vault.tiles[0].ty;
    assert.ok(sy === vy + 1 && wall(sx, sy - 1) && Math.abs(sx * T + 8 - C.doors.vault.at.x) >= 3 * T, `${tag}: the slab beside the door`);
    for (const s of R.stones) { const [x, y] = tileOf(s); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) assert.ok(floor(x + dx, y + dy), `${tag}: room round a seal stone`); }
  }
  // opened, each lets the creature through to what it kept; the block is still pushed onto its plate
  const { a, run, stand } = quiet(4, { keys: true });
  const R = a.map.canyon.rooms, down = a.map.links.find((l) => l.name === "temple").down;
  assert.ok(AB.openDoor(a, "vault") && AB.openDoor(a, "key"));
  const seen = reach(a.map, down);
  assert.ok(got(a.map, seen, R.plinth) && got(a.map, seen, R.keyPrize), "both rooms are walked into");
  const t = a.things.find((x) => x.kind === "plates"), c = t.crate, prize = a.things.find((x) => x.in === t.id);
  assert.equal(t.look, "temple");
  const ux = Math.sign(t.x - c.x), uy = Math.sign(t.y - c.y), far = Math.hypot(t.x - c.x, t.y - c.y);
  for (let k = -20; k <= far + 4 && !t.open; k += 3) { stand({ x: c.x0 + ux * (k - 12), y: c.y0 + uy * (k - 12) }); run(1); }
  assert.ok(t.done && t.open && !prize.hidden, "the block is pushed home and the satchel shows");
});

test("the searcher's cave has its seep pool, off the way to the camp, and the red ground's white marks hold inside it", () => {
  for (const seed of SEEDS.slice(0, 12)) {
    const m = canyon(seed, true), C = m.canyon, R = C.rooms, tag = `seed ${seed}`;
    const pool = []; for (let i = C.inside * m.cols; i < m.advTiles.length; i++) if (m.advTiles[i] === "seep_pool") pool.push(i);
    assert.ok(pool.length >= 8 && pool.length <= 30, `${tag}: ${pool.length} tiles of pool`);
    assert.ok(pool.every((i) => m.tiles[i] === "seep_pool" && battlemap.TERRAIN.seep_pool.walk && !m.propTiles[i]), "waded through, nothing standing in it");
    assert.ok(!m.decals.some((d) => m.advTiles[Math.floor(d.y / T) * m.cols + Math.floor(d.x / T)] === "seep_pool"), "nothing lying on the water");
    const west = m.links.find((l) => l.name === "west");
    // the camp is reached without wading
    assert.ok(got(m, reach(m, west.down, (x, y) => m.advTiles[y * m.cols + x] === "seep_pool"), R.camp), `${tag}: the camp is reached dry`);
    for (const p of [west.down, R.camp]) assert.notEqual(m.advTiles[tileOf(p)[1] * m.cols + tileOf(p)[0]], "seep_pool");
    // each way out: a doorway two tiles wide in a straight piece of south wall, a row below where the creature comes in
    for (const l of m.links) {
      const tx = Math.round(l.down.x / T), ty = Math.floor(l.down.y / T), wall = (x, y) => m.advTiles[y * m.cols + x] === CN.WALL;
      assert.ok(!wall(tx - 1, ty) && !wall(tx, ty) && !wall(tx - 1, ty + 1) && !wall(tx, ty + 1), `${tag}: the ${l.name}'s doorway`);
      for (const x of [tx - 3, tx - 2, tx + 1, tx + 2]) assert.ok(wall(x, ty + 1), `${tag}: wall beside the ${l.name}'s doorway`);
      for (let x = tx - 3; x <= tx + 2; x++) assert.ok(wall(x, ty + 2), `${tag}: wall under the ${l.name}'s doorway`);
    }
    // the walls inside show their own pictures; the engine's wall is unchanged under them
    assert.deepEqual(C.wallLook, { temple: "temple_wall", cave: "red_cave_wall" });
    const tw = tileOf(R.hall), cw = tileOf(R.camp);
    let t = (tw[1] - 12) * m.cols + tw[0]; while (m.advTiles[t] !== CN.WALL) t -= m.cols;
    let c = cw[1] * m.cols + cw[0]; while (m.advTiles[c] !== CN.WALL) c -= m.cols;
    assert.deepEqual([m.tiles[t], m.tiles[c]], ["temple_wall", "red_cave_wall"], `${tag}: the walls' looks`);
  }
  const { a, m, stand, run } = quiet(3);
  stand(a.map.canyon.rooms.camp); run(2);
  assert.ok(m.y > CN.ROWS * T, "in the cave");
  assert.deepEqual(AB.view(a).adv.redGround, { rims: a.map.light !== "night" }, "the red ground's marks inside the cave too");
});

test("the temple's pictures are drawn where they were made to stand: the slab's signs 10 px apart, the door by its lit sockets, the shrine from its picture", () => {
  const secrets = readFileSync(new URL("../../web/js/game/advsecrets-draw.js", import.meta.url), "utf8"), draw = readFileSync(new URL("../../web/js/game/advcanyon-draw.js", import.meta.url), "utf8");
  assert.match(secrets, /x0 \+ 5 \+ j \* 10, y0 \+ 7, 8, 8/, "the order slab: four 8 x 8 signs from 5, 7, ten pixels apart");
  assert.doesNotMatch(secrets, /j \* 16/, "not a tile apart");
  assert.match(draw, /frame: d\.open \? DOOR_OPEN : Math\.min\(4, lit\)/, "the sealed door: one look per lit seal, then open");
  assert.match(draw, /t\.frame \* 48, 0, 48, 48/, "its looks are 48 x 48, side by side");
  assert.match(draw, /want\(ART\.shrine\)/, "the shrine from prop_temple_shrine.png");
  // every kind the canyon's drawer puts among the creatures is handed back to it by the screen's drawer (else it shows as a satchel)
  const screen = readFileSync(new URL("../../web/js/game/adventure-draw.js", import.meta.url), "utf8");
  for (const kind of new Set([...draw.matchAll(/kind: "(canyon_[a-z]+)"/g)].map((m) => m[1]))) assert.ok(screen.includes(`t.kind === "${kind}"`), `${kind} is drawn by the canyon's drawer`);
  for (const f of ["battle/terrain/prop_temple_shrine.png", "adventure/things/sealed_door.png", "adventure/things/seal_stone.png", "adventure/things/order_slab.png", "adventure/things/temple_exit.png",
    "adventure/things/cave_exit.png", "adventure/things/temple_door_fog.png", "adventure/fx/temple_glint.png", "adventure/things/floor_plate.png", "adventure/things/push_block.png"]) {
    const png = readFileSync(new URL(`../../web/game-art/${f}`, import.meta.url));
    assert.ok(png.readUInt32BE(16) > 0, f);
  }
  const size = (f) => { const png = readFileSync(new URL(`../../web/game-art/${f}`, import.meta.url)); return [png.readUInt32BE(16), png.readUInt32BE(20)]; };
  assert.deepEqual([size("battle/terrain/prop_temple_shrine.png"), size("adventure/things/sealed_door.png"), size("adventure/things/order_slab.png"), size("adventure/things/seal_stone.png")], [[96, 80], [288, 48], [48, 32], [64, 64]]);
  assert.deepEqual([AR.AREA_PROPS.carved_post.size, AR.AREA_PROPS.carved_post.variants, size("battle/terrain/prop_carved_post.png")], [[16, 32], 3, [48, 32]]);
  // every piece of the temple's cliff set that the game asks for is in the folder
  for (const n of HG.CLIFF_READY.temple) assert.ok(readFileSync(new URL(`../../web/game-art/${HG.cliffFile("temple", n)}`, import.meta.url)).length > 0, n);
});

// ---------- 2026-12-24: the canyon's own scenery (art-canyon-nature) ----------
test("the arch over the neck: two feet in the first and last of five tiles, three to walk between, the wall at each foot's back", () => {
  for (const seed of SEEDS) {
    const m = canyon(seed, true), C = m.canyon, tag = `seed ${seed}`;
    assert.equal(C.archLegs.length, 2, `${tag}: two feet`);
    const [w, e] = [...C.archLegs].sort((p, q) => p.x - q.x), ty = Math.floor(C.arch.y / T), tx = Math.floor(C.arch.x / T);
    assert.deepEqual([w.east, e.east, e.x - w.x, w.y, Math.floor(w.x / T), Math.floor(e.x / T)], [false, true, 4 * T, (ty + 1) * T, tx - 2, tx + 2]);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) assert.ok(battlemap.canStand(m, (tx + dx + 0.5) * T, (ty + dy + 0.5) * T, W), `${tag}: the way under the arch at ${dx},${dy}`);
      for (const dx of [-3, 3]) assert.equal(m.advTiles[(ty + dy) * m.cols + tx + dx], CN.WALL, `${tag}: the canyon's wall beside the arch`);
    }
    for (const leg of C.archLegs) assert.ok(!battlemap.canStand(m, leg.x, leg.y - 8, W), `${tag}: a foot is rock to walk round`);
    assert.ok(got(m, reach(m, m.starts.me), m.bossSpot), `${tag}: the court is still reached, under the arch`);
  }
});

test("the canyon wears its own pictures: props at their art's size, its own flat details, pits the size of theirs, nothing left unnamed", () => {
  const size = (f) => { const png = readFileSync(new URL(`../../web/game-art/${f}`, import.meta.url)); return [png.readUInt32BE(16), png.readUInt32BE(20)]; };
  for (const id of ["canyon_tree", "canyon_tree_small", "twisted_tree", "sage_brush", "dry_brush", "spike_plant", "reeds_dry", "hoodoo", "hoodoo_big", "balanced_rock", "rock_arch", "red_boulder", "red_rock_big",
    "red_rock_low", "pit_stake", "old_bones", "wagon_wreck", "wagon_wheel", "trail_cairn", "red_stalagmite", "cave_rubble", "cave_roots"]) {
    const p = AR.AREA_PROPS[id];
    assert.ok(p.drawn, id);
    assert.deepEqual(size(`battle/terrain/prop_${id}.png`), [p.size[0] * p.variants * p.frames, p.size[1]], `${id}: ${p.variants} looks of ${p.size}`);
  }
  assert.deepEqual([AR.AREA_PROPS.trail_cairn.size, AR.AREA_PROPS.hoodoo.size, AR.AREA_PROPS.canyon_tree_small.size], [[16, 16], [16, 48], [32, 48]]);
  for (const [id, d] of Object.entries(AR.AREA_DECALS)) { if (!d.drawn || !d.on.some((g) => AR.GROUND[g] && AR.GROUND[g].area === "wells")) continue; const [w, h] = d.size || [16, 16]; assert.deepEqual(size(`battle/terrain/decal_${id}.png`), [w * 4, h], `decal ${id}`); }
  assert.deepEqual([size("adventure/things/sand_pit.png"), size("adventure/things/sand_pit_small.png"), size("adventure/things/sand_pit_pull.png"), size("adventure/things/arch_span.png"), size("battle/terrain/prop_arch_leg.png")],
    [[384, 64], [288, 48], [64, 16], [80, 32], [32, 48]]);
  let seen = new Set();
  for (const seed of SEEDS.slice(0, 10)) {
    const m = canyon(seed, true), C = m.canyon;
    assert.deepEqual(C.pits.map((p) => p.r), [32, 24, 24, 24], "a pit's funnel is its picture's");
    for (const p of m.props) seen.add(p.adv || p.id);
    for (const d of m.decals) seen.add("decal:" + d.id);
    assert.ok(C.wallMarks.length >= 1 && C.wallMarks.every((k) => k.y > C.inside * T), `seed ${seed}: old marks on a cave's wall`);
    assert.ok(m.ornaments.filter((o) => o.id === "temple_torch").length >= 6, `seed ${seed}: torches on the temple's walls`);
    for (const o of m.ornaments) { const tx = o.x / T, ty = o.y / T; assert.equal(m.advTiles[ty * m.cols + tx], CN.WALL); assert.equal(m.advTiles[(ty + 1) * m.cols + tx], "temple_floor", "a torch hangs on a wall over floor"); }
    for (const d of m.decals) if (d.id === "temple_dust") assert.equal(m.advTiles[(d.y / T - 1) * m.cols + d.x / T], CN.WALL, "dust lies directly below a wall");
  }
  for (const id of ["canyon_tree", "twisted_tree", "hoodoo", "hoodoo_big", "balanced_rock", "rock_arch", "old_bones", "wagon_wreck", "trail_cairn", "pit_stake", "red_stalagmite",
    "decal:pebbles_red", "decal:earth_cracks", "decal:scree", "decal:dry_tuft", "decal:canyon_grass", "decal:stream_pebbles", "decal:old_tracks", "decal:small_bones", "decal:court_weeds", "decal:court_broken_flag",
    "decal:court_carving", "decal:temple_dust", "decal:floor_dust", "decal:cave_stones", "decal:cracked_pan", "decal:sand_ripples", "decal:sand_drift"]) assert.ok(seen.has(id), `${id} is laid somewhere in ten canyons`);
  // the carved ring in the temple's floor is a find: its fill tile lies on about one tile in two hundred (one or two
  // to a screen of floor, where it lay on every fourth tile)
  let ring = 0, all = 0;
  for (const seed of SEEDS.slice(0, 8)) {
    const m = canyon(seed, true); let here = 0;
    for (let y = m.canyon.inside; y < m.rows; y++) for (let x = 0; x < m.cols; x++) if (m.tiles[y * m.cols + x] === "temple_floor") { all++; if (battlemap.fillIndex(m, x, y, "temple_floor") % 4 === 3) { ring++; here++; } }
    assert.ok(here <= 12, `seed ${seed}: ${here} rings in the whole temple`);
  }
  assert.ok(all > 3000 && ring >= 8 && ring / all < 0.012, `${ring} of ${all} floor tiles carry the ring`);
  assert.equal(battlemap.TERRAIN.stone_floor.rareFill, undefined, "no other floor is touched");
});

// ---------- 2026-12-24: the low ledges and their steps (the art chat's canyon_low set) ----------
const pngSize = (f) => { const png = readFileSync(new URL(`../../web/game-art/${f}`, import.meta.url)); return [png.readUInt32BE(16), png.readUInt32BE(20)]; };
const lowHills = (m) => m.high.hills.filter((h) => h.name && !/^temple/.test(h.name));

test("the low set's sheets are in the game at the sizes its pieces are cut at", () => {
  assert.deepEqual(Object.fromEntries(Object.entries(CD.LEDGE_ART).map(([k, f]) => [k, pngSize(f)])),
    { face: [13 * T, T], ends: [5 * T, T], ramps: [64, 48], shadowS: [16, 10], shadowE: [6, 16], top: [64, 64], under: [192, 16], soft: [64, 64] });
  for (const [sx, sy, w, h] of Object.values(CD.RAMP_AT)) assert.ok(sx + w * T <= 64 && sy + h * T <= 48);
  assert.deepEqual([CD.RAMP_AT.S, CD.RAMP_AT.N, CD.RAMP_AT.W, CD.RAMP_AT.E, CD.TINT_AT], [[0, 0, 2, 1], [32, 0, 2, 1], [0, 16, 1, 2], [16, 16, 1, 2], [32, 16]]);
});

test("the art's own test ledge (cut corners, a ramp on each side) is picked as its reference picker picks it", () => {
  const MAP = ["....................", "....................", "...XGGGGNNGGGGGGX...", "...GGGGGGGGGGGGGG...", "...GGGGGGGGGGGGGG...", "...WGGGGGGGGGGGGE...", "...WGGGGGGGGGGGGE...",
    "...GGGGGGGGGGGGGG...", "...XGGGGGSSGGGGGX...", "....................", "...................."].map((r) => r.replace(/X/g, "."));
  const cols = MAP[0].length, rows = MAP.length, level = new Uint8Array(cols * rows), kind = new Uint8Array(cols * rows), ramp = new Uint8Array(cols * rows);
  const up = (x, y) => x >= 0 && y >= 0 && x < cols && y < rows && MAP[y][x] !== ".";
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    if (!up(x, y)) continue;
    const i = y * cols + x; let ring = false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!up(x + dx, y + dy)) ring = true;
    level[i] = 1; ramp[i] = "SNWE".includes(MAP[y][x]) ? 1 : 0;
    kind[i] = ramp[i] ? 4 : !ring ? 1 : !up(x, y + 1) ? 2 : 3;
  }
  const hill = { id: 1, lv: 1, x0: 3, y0: 2, w: 14, h: 7, ramps: [{ tx: 8, ty: 2, dx: 0, dy: -1 }, { tx: 9, ty: 8, dx: 0, dy: 1 }, { tx: 3, ty: 5, dx: -1, dy: 0 }, { tx: 16, ty: 5, dx: 1, dy: 0 }] };
  const P = CD.ledgePieces({ cols, rows, level, kind, ramp }, hill), at = (x, y) => P.cells.find((c) => c.tx === x && c.ty === y);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) assert.equal(P.letter(x, y), MAP[y][x] === "G" ? ({ 1: "G", 2: "F", 3: "R" })[kind[y * cols + x]] : MAP[y][x], `${x},${y}`);
  const name = (x, y) => { const c = at(x, y); return c.k === "ramp" ? `ramp_${c.side}` : c.k === "top" ? "top" : c.name + (c.over && c.over.length ? "+" + c.over.join("+") : ""); };
  const TT = CD.TOP_TILE;
  assert.deepEqual([name(4, 2), name(15, 2), name(5, 2), name(6, 2), name(3, 3), name(16, 3), name(3, 4), name(16, 4), name(5, 4)], ["nw", "ne", "n_b", "n_a", "nw", "ne", "w_b", "e_a", "top"]);
  assert.deepEqual([name(4, 3), name(15, 3)], [`fill_b+${TT.inner_nw}`, `fill_a+${TT.inner_ne}`], "a cut corner's inner tile takes the corner overlay");
  assert.deepEqual([at(8, 2), at(9, 2), at(9, 8), at(10, 8), at(3, 5), at(3, 6), at(16, 5), at(16, 6)].map((c) => c && [c.side, c.w, c.h, c.sx, c.sy]),
    [["N", 2, 1, 32, 0], undefined, ["S", 2, 1, 0, 0], undefined, ["W", 1, 2, 0, 16], undefined, ["E", 1, 2, 16, 16], undefined], "a ramp is pasted whole at its first tile");
  assert.deepEqual([name(3, 7), name(16, 7), name(4, 8), name(15, 8), name(4, 7), name(15, 7)], ["end_w", "end_e", "end_w", "end_e", "w_b", "e_a"], "the stepped south corners: a face's end, then the ring turning");
  assert.deepEqual([at(8, 8), at(11, 8), at(6, 8)].map((c) => [c.sheet, c.col]), [["face", 8], ["face", 11], ["face", 6]], "a face beside the south ramp runs on: column x % 13");
  const sh = (x, y) => { const s = P.shadows.find((q) => q.tx === x && q.ty === y); return s ? [s.s, s.e] : null; };
  assert.deepEqual([sh(5, 9), sh(9, 9), sh(17, 4), sh(17, 5), sh(16, 8), sh(5, 1), sh(2, 4)], [[true, false], [true, false], [false, true], [false, true], [true, true], null, null]); // (16,8: in a stepped corner, under one face and east of another)
  for (const j of P.joins) { assert.ok(j.mask > 0 && j.mask < 15 && j.on && (j.on & ~j.mask) === 0, JSON.stringify(j)); }
  // the top's inner edge is softened all the way round: every tile of the top that touches the ring is in a join
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    if (P.letter(x, y) !== "G") continue;
    let byRing = false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (P.letter(x + dx, y + dy) === "R") byRing = true;
    const joined = P.joins.some((j) => [[j.cx - 1, j.cy - 1, 1], [j.cx, j.cy - 1, 2], [j.cx - 1, j.cy, 4], [j.cx, j.cy, 8]].some(([a, b, bit]) => a === x && b === y && (j.on & bit)));
    assert.equal(joined, byRing, `the top at ${x},${y}`);
  }
});

test("Cíbola's ledge and rim: every tile has its piece, and a ramp's picture covers exactly the tiles one can walk", () => {
  for (const seed of SEEDS) {
    const m = canyon(seed, true), g = m.high, tag = `seed ${seed}`;
    assert.deepEqual(lowHills(m).map((h) => h.name).sort(), ["ledge", "rim", "rim_top"], tag);
    for (const h of lowHills(m)) {
      const P = CD.ledgePieces(g, h), drawn = new Map();
      for (const c of P.cells) for (let dy = 0; dy < (c.h || 1); dy++) for (let dx = 0; dx < (c.w || 1); dx++) { const i = (c.ty + dy) * g.cols + c.tx + dx; assert.ok(!drawn.has(i), `${tag} ${h.name}: one piece a tile`); drawn.set(i, c); }
      let ramps = 0;
      for (let ty = h.y0; ty < h.y0 + h.h; ty++) for (let tx = h.x0; tx < h.x0 + h.w; tx++) {
        const i = ty * g.cols + tx;
        if (g.level[i] < h.lv) { assert.ok(!drawn.has(i), `${tag} ${h.name}: nothing off the ledge at ${tx},${ty}`); continue; }
        const c = drawn.get(i), walk = battlemap.TERRAIN[m.tiles[i]].walk;
        assert.ok(c, `${tag} ${h.name}: a piece at ${tx},${ty}`);
        if (g.level[i] > h.lv) { assert.equal(c.k, "top"); continue; }
        assert.equal(c.k === "ramp", g.ramp[i] === 1, `${tag} ${h.name}: a ramp's picture lies on a ramp's tiles and nowhere else (${tx},${ty})`);
        assert.equal(walk, c.k === "ramp" || c.k === "top", `${tag} ${h.name}: ${c.k} at ${tx},${ty} ${walk ? "can" : "cannot"} be walked`);
        if (c.k === "ramp") { ramps++; assert.ok(battlemap.canStand(m, (tx + 0.5) * T, (ty + 0.5) * T, W), `${tag} ${h.name}: a creature stands on the ramp at ${tx},${ty}`); }
        if (c.k === "face") assert.ok(g.level[i + g.cols] < h.lv, "a face has lower ground to its south");
      }
      assert.equal(ramps, 2 * h.ramps.length, `${tag} ${h.name}: two tiles a ramp`);
      assert.equal(P.cells.filter((c) => c.k === "ramp").length, h.ramps.length);
      // each ramp leads somewhere: the tile inside it is the top, the tile outside it lower ground one can stand on
      for (const r of h.ramps) for (const [x, y] of r.dx ? [[r.tx, r.ty], [r.tx, r.ty + 1]] : [[r.tx, r.ty], [r.tx + 1, r.ty]]) {
        assert.ok(battlemap.canStand(m, (x + r.dx + 0.5) * T, (y + r.dy + 0.5) * T, W) && g.level[(y + r.dy) * g.cols + x + r.dx] === h.lv - 1, `${tag} ${h.name}: the ramp's foot`);
        assert.ok(battlemap.canStand(m, (x - r.dx + 0.5) * T, (y - r.dy + 0.5) * T, W) && g.level[(y - r.dy) * g.cols + x - r.dx] === h.lv, `${tag} ${h.name}: the ramp's head`);
      }
      for (const s of P.shadows) assert.ok(g.level[s.ty * g.cols + s.tx] < h.lv && g.kind[s.ty * g.cols + s.tx] <= 1, "a shadow falls on lower open ground");
    }
  }
});

test("a creature on a ramp stays in sight: nothing drawn over it stands in front, but what thins when someone is behind it", () => {
  for (const id of ["canyon_tree", "hoodoo_big", "rock_arch"]) assert.ok(AR.AREA_PROPS[id].fade && AR.AREA_PROPS[id].size[1] >= 64, `${id} thins`);
  for (const seed of SEEDS) {
    const m = canyon(seed, true), g = m.high;
    assert.ok(m.props.filter((p) => AR.AREA_PROPS[p.adv] && AR.AREA_PROPS[p.adv].fade && p.id === p.adv).every((p) => p.fade), `seed ${seed}: a tall prop carries the mark the screen thins it by`);
    for (const h of lowHills(m)) for (const r of h.ramps) for (const [x, y] of r.dx ? [[r.tx, r.ty], [r.tx, r.ty + 1]] : [[r.tx, r.ty], [r.tx + 1, r.ty]]) {
      assert.ok(!m.propTiles[y * g.cols + x] && !m.decals.some((d) => d.x === x * T && d.y === y * T), `seed ${seed}: nothing lies on the ramp at ${x},${y}`);
      const cx = (x + 0.5) * T, cy = (y + 0.5) * T, box = [cx - 14, cy - 30, cx + 14, cy + 6]; // (the creature, anywhere on that tile: 32 px, its feet at the tile's middle)
      for (const p of m.props) {
        const info = battlemap.PROPS[p.id]; if (!info || p.fade) continue;
        const [w, hgt] = info.size, bottom = (p.y + 1) * T, left = (p.x + p.w / 2) * T - w / 2;
        if (bottom <= cy) continue; // (behind the creature: drawn before it)
        assert.ok(left >= box[2] || left + w <= box[0] || bottom - hgt >= box[3], `seed ${seed}: ${p.adv} at ${p.x},${p.y} would cover a creature on the ramp at ${x},${y}`);
      }
      const leg = m.canyon.archLegs.every((l) => Math.abs(l.x - cx) > 60 || Math.abs(l.y - cy) > 80);
      assert.ok(leg, `seed ${seed}: the arch is nowhere near a ramp`);
    }
  }
});

// ---------- 2026-12-24: the cave mouths (the art chat's cave_mouth set) ----------
test("a cave's mouth: its own look, two columns of the tall face with its foot on the face's foot, the way in at its dark opening", () => {
  assert.deepEqual([pngSize("adventure/things/cave_mouth.png"), pngSize("adventure/things/cave_mouth_fog.png"), pngSize("adventure/things/cave_mouth_cue.png")], [[96, 32], [128, 32], [64, 16]]);
  assert.deepEqual(CD.MOUTH_LOOK, { plain: 0, door: 1, low: 2 });
  const draw = readFileSync(new URL("../../web/js/game/advcanyon-draw.js", import.meta.url), "utf8");
  for (const f of ["adventure/things/cave_mouth.png", "adventure/things/cave_mouth_fog.png", "adventure/things/cave_mouth_cue.png"]) assert.ok(draw.includes(`"${f}"`), `${f} by its full path (cave/cave_mouth.png is another picture)`);
  for (const seed of SEEDS) {
    const m = canyon(seed, true), C = m.canyon, tag = `seed ${seed}`;
    assert.deepEqual(C.mouths.map((q) => [q.id, q.look]), [["west", "low"], ["roost", "plain"]], `${tag}: each cave its own look`);
    for (const mo of C.mouths) {
      const l = C.links.find((q) => q.name === mo.id);
      for (const dx of [0, 1]) {
        for (const dy of [1, 2, 3]) assert.equal(C.kind[(mo.ty - dy) * m.cols + mo.tx + dx], CN.KIND.face, `${tag} ${mo.id}: the tall face stands over the sill`);
        assert.equal(C.kind[mo.ty * m.cols + mo.tx + dx], CN.KIND.open, `${tag} ${mo.id}: open ground at its foot`);
      }
      // the way in: at the middle of the picture, on its sill; a creature is taken in only from the opening's own foot
      assert.deepEqual([l.up.x, l.up.y], [(mo.tx + 1) * T, mo.ty * T + CN.MOUTH_IN], `${tag} ${mo.id}`);
      assert.ok(battlemap.canStand(m, l.up.x, l.up.y, W), `${tag} ${mo.id}: one can stand there`);
      for (let dy = -12; dy <= 12; dy++) for (let dx = -12; dx <= 12; dx++) {
        const x = l.up.x + dx, y = l.up.y + dy;
        if (Math.hypot(dx, dy) > FL.STAIR_R || !battlemap.canStand(m, x, y, W)) continue;
        assert.ok(Math.abs(x - (mo.tx + 1) * T) <= 12 && y - mo.ty * T <= T, `${tag} ${mo.id}: taken in at ${dx},${dy}: under the opening, its feet within a tile of the sill`);
      }
      assert.ok(got(m, reach(m, m.starts.me), l.up), `${tag} ${mo.id}: reached from the start`);
    }
  }
});

test("the mouth's fog and its cue: the cue only while the cave can be entered, each held on one frame when less movement is asked for", () => {
  const S = CD.mouthShows;
  assert.deepEqual(S(false, 0, 0, false), { fog: null, cue: 0 }, "open: the cue, no fog");
  assert.deepEqual([0, 139, 140, 280, 420, 560].map((t) => S(false, 0, t, false).cue), [0, 0, 1, 2, 3, 0], "the cue: four frames, about 140 ms each");
  assert.deepEqual([0, 159, 160, 320, 480, 640].map((t) => S(true, 1, t, false).fog), [0, 0, 1, 2, 3, 0], "the fog: four frames, about 160 ms each");
  for (const t of [0, 200, 777, 5000]) {
    assert.equal(S(true, 1, t, false).cue, null, "the guardian is up: no cue under the fog");
    assert.equal(S(false, 0.5, t, false).cue, null, "nor while the fog is still thinning");
    assert.notEqual(S(false, 0.5, t, false).fog, null);
    assert.deepEqual(S(true, 1, t, true), { fog: 0, cue: null }, "less movement: the fog holds its first frame");
    assert.deepEqual(S(false, 0, t, true), { fog: null, cue: 1 }, "less movement: the cue holds its bright frame");
  }
  // the screen's drawer hands the device's own wish for less movement to the canyon's
  const screen = readFileSync(new URL("../../web/js/game/adventure-draw.js", import.meta.url), "utf8");
  assert.match(screen, /cn\(\)\.ground\(adv, now, calmNow\(\), v\)/);
});

test("a shut way out, inside: the drawn fog in the doorway, the door fog cut to the opening, and the mouth's wisps across a cave's", () => {
  assert.deepEqual([pngSize("adventure/things/temple_door_fog.png"), pngSize("adventure/things/cave_mouth_fog.png"), pngSize("adventure/things/temple_exit.png"), pngSize("adventure/things/cave_exit.png")], [[128, 32], [128, 32], [32, 32], [32, 32]]);
  for (const F of Object.values(CD.OUT_FOG).flat()) {
    assert.ok(F.pic === "fog" || F.pic === "mouthFog");
    assert.ok(F.sx >= 0 && F.sy >= 0 && F.sx + F.w <= 32 && F.sy + F.h <= 32, "cut from inside one 32 x 32 frame");
    assert.ok(F.dx >= 0 && F.dy >= 0 && F.dx + F.w <= 32 && F.dy + F.h === 32, "laid inside the way out's picture, down to its foot");
  }
  // the fog's body fills the opening and stays between the jambs: 20 wide in the temple's doorway, 17 in a cave's (its light is columns 9 to 25)
  const [tF] = CD.OUT_FOG.temple, [cF, wisps] = CD.OUT_FOG.cave;
  assert.deepEqual([CD.OUT_FOG.temple.length, CD.OUT_FOG.cave.length, tF.pic, cF.pic, wisps.pic], [1, 2, "fog", "fog", "mouthFog"]);
  assert.ok(tF.dx >= 6 && tF.dx + tF.w <= 26 && tF.dy >= 13, "the temple's: in the opening");
  assert.ok(cF.dx >= 8 && cF.dx + cF.w <= 26 && cF.dy >= 16, "a cave's: in its narrower opening, the wisps over it");
  assert.deepEqual([0, 179, 180, 360, 540, 720].map((t) => CD.outFogFrame("fog", t, false)), [0, 0, 1, 2, 3, 0]);
  assert.deepEqual([0, 159, 160, 320, 480, 640].map((t) => CD.outFogFrame("mouthFog", t, false)), [0, 0, 1, 2, 3, 0]);
  for (const t of [0, 333, 4000]) assert.deepEqual([CD.outFogFrame("mouthFog", t, true), CD.outFogFrame("fog", t, true)], [0, 0], "less movement: one frame held");
  const draw = readFileSync(new URL("../../web/js/game/advcanyon-draw.js", import.meta.url), "utf8");
  assert.match(draw, /want\(ART\[F\.pic\]\)/, "each layer its own fog picture");
  assert.match(draw, /wayOut\(l, fl\.shut, now, calm\)/);
});
