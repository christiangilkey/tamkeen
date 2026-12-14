// The Wellspring Trail and the glyph cave (prototype "glyph_cave": game/glyph.js counts, game/glyphcave.js the trail and
// cave, game/glyph-ui.js and game/glyphcave-ui.js show them). The owner, 2026-11-27: the glyph counts the KNOWN words of
// the 3,000 most common; 2026-11-28: "I noticed the trail upwards and going towards the rune cave and all that stuff isn't
// in yet", built as designed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { courseCount } from "../../web/js/coursedata.js";
import { CHAPTERS, DIALECTS, GOAL, TABLET, TABLETS, WAYSTONES, chapterList, chaptersReached, courseMarks, coverage, coveragePercent,
  glyphCount, knownRule, miniGlyphs, shareOf, tabletLook, tabletShares, waystonesLit } from "../../web/js/game/glyph.js";
import { CAVE_IN, CAVE_MOUTH, CAVE_UP, CAVE_WALK, GLYPH_FRONT, GLYPH_STONE, MINI_SPOTS, MOUTH_SPOT, NORTH_PATH, NORTH_TOP, NORTH_WAYSTONE,
  NOTCHES, TABLET_COLS, TABLET_TILES, TRAIL_COLS, TRAIL_IN, TRAIL_PILLARS, TRAIL_UP, TRAIL_WALK, TRAIL_WAYSTONES, WALL_ROWS, caveBlocked,
  caveMap, footSpot, onNorthPath, tabletFront, tapCave, tapTrail, trailBlocked, trailCamera, trailMap } from "../../web/js/game/glyphcave.js";
import { PROPS, SHEETS } from "../../web/js/game/battlemap.js";
import { YARD_DOOR_SPOT, yardBlocked, yardMap, yardWalk } from "../../web/js/game/yard.js";
import { cellKey, findPath, saveView, savedView } from "../../web/js/game/room.js";
import { MATURE_BOX } from "../../web/js/game/rules.js";
import { FREQ } from "../../web/js/game/glyphfreq.js";

const root = (f) => new URL(`../../${f}`, import.meta.url);
const read = (f) => readFileSync(root(f), "utf8");
const HAB = read("web/js/game/habitat.js");
const pngSize = (f) => { const b = readFileSync(root(f)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

// a little Spanish course and an Arabic one with vowelled words (as docs/course/<lang>/course.json)
const ES = { lang: "es", words: ["el", "ser", "casa", "perro", "agua"].map((word, i) => ({ n: i + 1, word, meaning: "m" })) };
const AR = { lang: "ar", words: [{ n: 1, word: "عَمَل" }, { n: 2, word: "عَمِلَ" }, { n: 3, word: "بَيْت" }] };
const card = (text, uid) => ({ text, uid, meaning: "x" });

test("its prototype row, released for everyone (the owner, 2026-11-28: \"I want everything to go out\")", () => {
  assert.equal(PROTOTYPES.glyph_cave.released, true);
  assert.match(HAB, /const trailOn = \(\) => roomOn\(\) && feature\("glyph_cave"\);/, "the trail and cave only with the feature on");
  assert.match(HAB, /yardMap\(trophyOn\(\), boatOn\(\), trailOn\(\)(, coveOn\(\))?\)/, "the village's path north only with it");
  saveView("trail"); assert.equal(savedView(), "trail");
  saveView("cave"); assert.equal(savedView(), "cave");
  saveView("room");
});

test("known = remembered in the flashcards or well known from battles; looked-up or only added words don't count", () => {
  const isKnown = knownRule(new Set(["a"]), { b: [MATURE_BOX, 0], c: [MATURE_BOX - 1, 0] });
  assert.equal(isKnown(card("x", "a")), true, "remembered once in the flashcards");
  assert.equal(isKnown(card("x", "b")), true, "well known from battles");
  assert.equal(isKnown(card("x", "c")), false, "not well known yet");
  assert.equal(isKnown(card("x", "d")), false, "only in the cards");
});

test("the glyph counts word by word exactly as Basics does (coursedata.js courseCount), Arabic vowels and all", () => {
  const cards = [card("el", "1"), card("Casa", "2"), card("perro", "3"), card("gato", "4"), { ...card("agua", "5"), deleted: true }];
  const isKnown = knownRule(new Set(["1"]), { 3: [MATURE_BOX, 0] });
  const m = courseMarks(ES, cards, isKnown);
  assert.deepEqual(m.inCards, [true, false, true, true, false]);
  assert.deepEqual(m.known, [true, false, false, true, false]);
  const c = glyphCount(ES, cards, isKnown);
  assert.deepEqual({ total: c.total, inCards: c.inCards, known: c.known }, courseCount(ES, cards, isKnown));
  // a vowelled card is the word it is spelled as (the noun, not the verb)
  const ar = [card("عَمَل", "n"), card("بيت", "p")];
  const arKnown = knownRule(new Set(["n", "p"]), {});
  assert.deepEqual(courseMarks(AR, ar, arKnown).known, [true, false, true]);
  const g = glyphCount(AR, ar, arKnown);
  assert.deepEqual({ total: g.total, inCards: g.inCards, known: g.known }, courseCount(AR, ar, arKnown));
});

test("six chapters, his choice: they show only; the notches and the four waystones light with them", () => {
  assert.equal(GOAL, 3000);
  assert.deepEqual(CHAPTERS.map((c) => c.at), [500, 1000, 1500, 2000, 2500, 3000]);
  assert.equal(CHAPTERS[1].name, "The North Road"); // (swapped with the Lantern Tower, 2026-12-13)
  const list = chapterList(1240);
  assert.deepEqual(list.map((c) => c.reached), [true, true, false, false, false, false]);
  assert.equal(list[2].next, true);
  assert.equal(list[2].toGo, 260);
  assert.equal(list.filter((c) => c.next).length, 1, "one next chapter");
  assert.equal(chaptersReached(0), 0);
  assert.equal(chaptersReached(1240), 2);
  assert.equal(chaptersReached(3000), 6);
  assert.equal(WAYSTONES, TRAIL_WAYSTONES.length);
  assert.equal(waystonesLit(499), 0);
  assert.equal(waystonesLit(2000), 4);
  assert.equal(waystonesLit(3000), 4, "never more than there are");
  assert.equal(NOTCHES.length, CHAPTERS.length);
});

test("the wall's twelve tablets: 250 words each, dark, part lit or lit; unwritten ones dark", () => {
  assert.equal(TABLETS * TABLET, GOAL);
  const known = Array(1000).fill(false);
  for (let i = 0; i < 250; i++) known[i] = true;
  known[300] = true;
  const shares = tabletShares(known);
  assert.equal(shares.length, 12);
  assert.equal(shares[0], 1);
  assert.equal(shares[1], 1 / 250);
  assert.equal(shares[2], 0);
  assert.equal(shares[4], null, "Basics hasn't written words 1,001-1,250 yet");
  assert.deepEqual(shares.slice(0, 5).map(tabletLook), ["lit", "part", "dark", "dark", "none"]);
  assert.equal(TABLET_COLS.length, TABLETS, "twelve tablets on the wall");
  for (const c of TABLET_COLS) assert.ok(TABLET_TILES[WALL_ROWS[2][c]], "a tablet tile");
  for (const row of WALL_ROWS) { assert.equal(row.length, 20); for (const t of row) assert.ok(t >= 0 && t < 11, "a tile the wall sheet has"); }
  for (const kinds of Object.values(TABLET_TILES)) for (const t of Object.values(kinds)) assert.ok(t >= 5 && t < 11);
});

test("the coverage line: the known words' share of everyday text, never claimed above what it is", () => {
  const freq = String.fromCharCode(48 + 75, 48 + 70, 48 + 60); // Zipf 7.5, 7.0, 6.0
  assert.ok(Math.abs(shareOf(freq[0]) - 10 ** 7.5 / 1e9) < 1e-12);
  const c = coverage([true, false, true], freq);
  assert.ok(Math.abs(c - (10 ** 7.5 + 10 ** 6) / 1e9) < 1e-12);
  assert.equal(coverage([true], null), null);
  assert.equal(coveragePercent(0.6399), 63, "rounded down");
  assert.equal(coveragePercent(null), null);
  // every language's Frequency words have their table, one character a word, in the course's order
  const index = JSON.parse(read("docs/course/index.json")).courses;
  for (const id of Object.keys(index).filter((k) => !k.includes("-"))) {
    if (!existsSync(root(`docs/course/${id}/course.json`))) continue;
    const words = JSON.parse(read(`docs/course/${id}/course.json`)).words;
    assert.ok(FREQ[id], `${id}'s table`);
    assert.equal(FREQ[id].length, words.length, `${id}: one value per word (run tools/glyph/make_freq.mjs after the course grows)`);
    const all = coverage(words.map(() => true), FREQ[id]);
    assert.ok(all > 0.5 && all < 0.95, `${id}: all its words cover ${all}`);
  }
});

test("the Arabic dialects' mini glyphs: only a published course whose words the learner has started; lit when every word is known", () => {
  assert.deepEqual(DIALECTS.map((d) => d.id), ["ar-lev", "ar-egy", "ar-glf", "ar-mor", "ar-irq"]);
  assert.equal(MINI_SPOTS.length, DIALECTS.length, "a place in the circle for each");
  const index = { courses: { ar: {}, "ar-lev": {}, "ar-egy": {}, "ar-irq": {} } };
  const out = miniGlyphs(index, { "ar-lev": { total: 147, known: 120, inCards: 130 }, "ar-egy": { total: 150, known: 0, inCards: 0 },
    "ar-irq": { total: 79, known: 79, inCards: 79 }, "ar-glf": { total: 80, known: 80, inCards: 80 } });
  assert.deepEqual(out.map((m) => [m.id, m.done, m.slot]), [["ar-lev", false, 0], ["ar-irq", true, 4]], "Gulf isn't published here; Egyptian not started");
});

test("the trail: two windows of the battle terrain, a path from the village to the cave mouth", () => {
  const m = trailMap();
  assert.equal(m.cols, TRAIL_COLS);
  assert.equal(m.rows, 9);
  for (const t of new Set(m.tiles)) assert.ok(SHEETS[t], `terrain ${t}`);
  for (const p of m.props) assert.ok(PROPS[p.id], `prop ${p.id}`);
  assert.equal(trailCamera(0), 0);
  assert.equal(trailCamera(10000), TRAIL_COLS * 16 - 320);
  const key = (p) => cellKey(p, TRAIL_WALK);
  const blocked = trailBlocked(key);
  for (const p of [...TRAIL_WAYSTONES, ...TRAIL_PILLARS]) assert.ok(blocked.has(key({ x: p.x * 16 + 8, y: p.y * 16 + 8 })), "its pieces stand in the way");
  const route = findPath(TRAIL_UP, MOUTH_SPOT, blocked, TRAIL_WALK);
  const end = route[route.length - 1];
  assert.ok(Math.hypot(end.x - MOUTH_SPOT.x, end.y - MOUTH_SPOT.y) < 6, "up the trail to the cave mouth");
  assert.ok(m.tiles[6 * TRAIL_COLS + 22] === "bridge" && m.tiles[5 * TRAIL_COLS + 22] === "deep_water", "the stream is crossed by its bridge");
  assert.ok(TRAIL_IN.y > TRAIL_WALK.y1 - 4 && TRAIL_IN.x === 4 * 16 + 8, "in at the bottom of the path");
  assert.equal(tapTrail(TRAIL_IN.x, 140).kind, "down");
  const mouth = footSpot(CAVE_MOUTH);
  assert.equal(tapTrail(mouth.x, mouth.y - 20).kind, "mouth");
  const w = footSpot(TRAIL_WAYSTONES[2]);
  assert.deepEqual(tapTrail(w.x, w.y - 10), { kind: "waystone", k: 2 });
  assert.equal(tapTrail(200, 110).kind, "ground");
});

test("the cave: its back wall, the glyph between its pillars, a way out, and every tablet and the glyph within reach", () => {
  const m = caveMap();
  assert.equal(m.cols, 20);
  for (const t of new Set(m.tiles)) assert.ok(SHEETS[t], `terrain ${t}`);
  for (const p of m.props) assert.ok(PROPS[p.id], `prop ${p.id}`);
  const key = (p) => cellKey(p, CAVE_WALK);
  const blocked = caveBlocked(key, [0, 1, 2, 3, 4]);
  const reach = (to) => { const r = findPath(CAVE_UP, to, blocked, CAVE_WALK); const e = r[r.length - 1]; return Math.hypot(e.x - to.x, e.y - to.y); };
  assert.ok(reach(GLYPH_FRONT) < 6, "to the glyph");
  assert.ok(reach(CAVE_IN) < 6, "back to the way out");
  // (it walks as near as it can, and the wall opens when it gets there: the last two are behind the crystal corner)
  for (let k = 0; k < TABLET_COLS.length; k++) assert.ok(reach(tabletFront(k)) < 40, `near tablet ${k + 1}`);
  assert.equal(tapCave(CAVE_IN.x, 140).kind, "out");
  assert.equal(tapCave(GLYPH_STONE.x, 60).kind, "glyph");
  assert.deepEqual(tapCave(TABLET_COLS[3] * 16 + 8, 40), { kind: "tablet", k: 3 });
  assert.deepEqual(tapCave(MINI_SPOTS[1].x, MINI_SPOTS[1].y - 8, [1]), { kind: "mini", slot: 1 });
  assert.notEqual(tapCave(MINI_SPOTS[1].x, MINI_SPOTS[1].y - 8, []).kind, "mini", "a stone not shown isn't there");
  for (const [x, y] of NOTCHES) assert.ok(x + 1 < GLYPH_STONE.w && y < GLYPH_STONE.h, "a notch on the stone");
});

test("the village's path north: dirt up column 13 with its waystone, only with the trail; the cottage's door leads to it", () => {
  const plain = yardMap(), trail = yardMap(false, false, true);
  const at = (m, x, y) => m.tiles[y * m.cols + x];
  for (let y = NORTH_PATH.y0; y <= NORTH_PATH.y1; y++) assert.equal(at(trail, NORTH_PATH.x, y), "dirt");
  assert.equal(at(plain, NORTH_PATH.x, 0), "tall_grass", "the village as it was without the trail");
  const walk = yardWalk(false);
  const key = (p) => cellKey(p, walk);
  const blocked = yardBlocked(key, new Set(), false, false, true);
  assert.ok(blocked.has(key({ x: NORTH_WAYSTONE.x * 16 + 8, y: NORTH_WAYSTONE.y * 16 + 8 })), "the waystone's foot");
  assert.ok(!yardBlocked(key).has(key({ x: NORTH_WAYSTONE.x * 16 + 8, y: NORTH_WAYSTONE.y * 16 + 8 })), "nothing there without it");
  const route = findPath(YARD_DOOR_SPOT, NORTH_TOP, blocked, walk);
  const end = route[route.length - 1];
  assert.ok(Math.hypot(end.x - NORTH_TOP.x, end.y - NORTH_TOP.y) < 6, "from the cottage up the path");
  assert.ok(onNorthPath(NORTH_TOP.x, 20) && onNorthPath(NORTH_WAYSTONE.x * 16 + 8, NORTH_WAYSTONE.y * 16 + 4));
  assert.ok(!onNorthPath(100, 100));
});

test("the art is the hand-drawn set, at its sizes, with its Aseprite sources and plans", () => {
  // (the pillars, the cave mouth, the waystones and the rocks above the mouth redrawn 2026-11-28 in the village props'
  // style, the owner: "they don't really fit the style, and they're not quite detailed enough": plans/trail_redraw.py;
  // the mouth and the rocks again in the hill's own granite: "The smoothness of the rocks just doesn't fit the style":
  // plans/cave_granite.py)
  // the glyph stone remade 2026-11-29 (the owner: "the new glyph looks good too"): a rough menhir, its letters cut in
  // the stone, 6 frames (its pulse asleep, then awake): plans/wellspring_v2.py
  const sizes = { cave_wall: [176, 16], wellspring: [288, 64], waystone: [32, 32], pillar: [20, 52], cave_mouth: [64, 56], hill_rocks: [32, 24], pool: [96, 24], mini_glyph: [28, 20] };
  for (const [id, size] of Object.entries(sizes)) assert.deepEqual(pngSize(`web/game-art/cave/${id}.png`), size, id);
  for (const src of ["cave_wall", "wellspring_v2", "waystone", "pillar", "cave_mouth", "hill_rocks", "pool", "mini_glyph"]) assert.ok(existsSync(root(`game/art-src/cave/${src}.aseprite`)), src);
  for (const plan of ["cave_wall.txt", "waystone.txt", "waystone_unlit.txt", "wellspring_v2.txt", "mini_glyph_f2.txt", "trail_props.py", "trail_redraw.py", "cave_granite.py", "hill_rocks.txt", "wellspring_v2.py"]) assert.ok(existsSync(root(`game/art-src/cave/plans/${plan}`)), plan);
  // the stone's notches are drawn carved (its darkest warm stone) in every frame of its plan: the game lights them
  const lines = read("game/art-src/cave/plans/wellspring_v2.txt").split("\n").filter((l) => l && !l.startsWith("#") && !l.startsWith("SIZE"));
  const pal = Object.fromEntries(lines.filter((l) => l[1] === "=" && l[2] === "#").map((l) => [l[0], l.slice(2)]));
  const rows = lines.filter((l) => !(l[1] === "=" && l[2] === "#"));
  assert.equal(rows.length, 64);
  for (let f = 0; f < 6; f++) for (const [x, y] of NOTCHES) for (const dx of [0, 1]) assert.equal(pal[rows[y][f * 48 + x + dx]], "#1e1a24", `notch ${x},${y} carved, frame ${f + 1}`);
});
