// The Wellspring Glyph's chapter rewards (the owner, 2026-11-28: "The Glyph Cave's chapter rewards, get those built", and
// his picks through the Main Chat): Songs Return (500: songbirds, the musician and dancers only from then), the Story Circle
// (1,500: the campfire, the elder, his stories), the North Road (2,000: the steps up to the Overlook) and the Glyph
// Awakens (3,000: the ring risen); the lighthouse (1,000) and the Elders' Words (2,500) still "coming soon".
// game/glyph.js keeps the chapters in the save, game/glyphrewards.js places them, game/glyphrewards-ui.js draws them.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CHAPTERS, chapterById, chapterList, hasChapter, keptChapters, markSeen, takeChapters } from "../../web/js/game/glyph.js";
import { FIRE, FIRE_FRONT, HUT, LISTENERS, LOGS, MOMENT_MS, OVERLOOK_IN, OVERLOOK_UP, OVERLOOK_WALK, OVERLOOK_WAYSTONE, PERCHES, RING,
  SONG_FOLK, STEPS, STEPS_FOOT, TELESCOPE, TELESCOPE_FRONT, arriving, evening, flyers, onCircle, onSteps, overlookBlocked, overlookMap,
  perchFrame, ringAt, storyFor, tapOverlook } from "../../web/js/game/glyphrewards.js";
import { STORIES } from "../../web/js/game/muffle-stories.js";
import { PROTOTYPES, feature } from "../../web/js/prototype.js";
import { FOLK, POSE, ACT_MS, readLine } from "../../web/js/game/muffles.js";
import { TRAIL_PILLARS, TRAIL_WALK, footSpot, trailMap } from "../../web/js/game/glyphcave.js";
import { cellKey, findPath, saveView, savedView } from "../../web/js/game/room.js";
import { PROPS, SHEETS, TILE } from "../../web/js/game/battlemap.js";
import { normalize } from "../../web/js/game/rules.js";
import { combine } from "../../web/js/game/merge.js";
import { FOG_PLACES } from "../../web/js/game/glyphfog.js";

const root = (f) => new URL(`../../${f}`, import.meta.url);
const read = (f) => readFileSync(root(f), "utf8");
const pngSize = (f) => { const b = readFileSync(root(f)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
// The lighthouse (1,000) is built with Lantern Cove: "coming soon" while that is a prototype, a reward once released
// (these tests pass either way: the owner releases it with a flip of lantern_cove).
const COVE = feature("lantern_cove");
const LANGS = ["ar", "es", "fr", "it", "pt", "ca", "de", "ru", "tl", "ceb", "fa", "hi", "ko", "ja", "zh", "th", "la", "en"];

test("its prototype row, released for everyone (the owner: \"Released to everyone when done\")", () => {
  assert.equal(PROTOTYPES.glyph_rewards.released, true);
  assert.match(read("web/js/game/habitat.js"), /const rewardsOn = \(\) => feature\("glyph_rewards"\);/);
});

test("each chapter says what it brings; those not built yet say so, and a reward is never coins or battle strength", () => {
  assert.deepEqual(CHAPTERS.map((c) => c.id), ["songs", "north", "stories", "lighthouse", "elders", "awaken"]);
  assert.deepEqual(CHAPTERS.filter((c) => c.soon).map((c) => c.id), COVE ? ["elders"] : ["lighthouse", "elders"]);
  for (const c of CHAPTERS.filter((x) => !x.soon)) {
    assert.ok(c.reward.length > 20, c.id);
    assert.doesNotMatch(c.reward, /coin|gem|stronger|attack|battle|XP/i, c.id);
  }
  assert.equal(chapterById("north").at, 1000);
  assert.equal(chapterById("lighthouse").at, 2000);
});

test("a chapter once reached is kept in the save, even if a word is forgotten later; one being built is never 'had'", () => {
  const g = normalize(null);
  assert.equal(keptChapters(g), 0);
  assert.deepEqual(takeChapters(g, 499), []);
  assert.deepEqual(takeChapters(g, 1600).map((c) => c.id), ["songs", "north", "stories"]);
  assert.equal(g.glyphReached, 3);
  assert.equal(hasChapter(g, "songs"), true);
  assert.equal(hasChapter(g, "north"), true);
  assert.equal(hasChapter(g, "elders"), false);
  assert.equal(hasChapter(g, "stories"), true);
  assert.equal(hasChapter(g, "lighthouse"), false);
  assert.deepEqual(takeChapters(g, 2100).map((c) => c.id), COVE ? ["songs", "north", "stories", "lighthouse"] : ["songs", "north", "stories"], "a lighthouse still being built: no card for it");
  assert.equal(hasChapter(g, "lighthouse"), COVE, "reached; while it is being built its reward is coming soon");
  g.glyphReached = 3;
  takeChapters(g, 10); // (words forgotten: the count falls)
  assert.equal(keptChapters(g), 3, "reached chapters stay reached");
  assert.equal(chapterList(10, keptChapters(g))[2].reached, true);
  assert.equal(chapterList(10, keptChapters(g))[3].next, true);
});

test("each celebration plays once per game, whichever device sees it first, and the save keeps both copies' chapters", () => {
  const g = normalize(null);
  for (const c of takeChapters(g, 2100)) markSeen(g, c.id);
  assert.deepEqual(g.glyphSeen, COVE ? ["songs", "north", "stories", "lighthouse"] : ["songs", "north", "stories"]);
  assert.deepEqual(takeChapters(g, 2100), [], "nothing left to celebrate");
  // another device that had seen the 500 one only, with a bigger count: it keeps the most reached and every one seen
  const a = { ...normalize(null), xp: 50, glyphReached: 4, glyphSeen: ["songs", "stories", "north"], clock: { a: 3 } };
  const b = { ...normalize(null), xp: 10, glyphReached: 6, glyphSeen: ["songs", "awaken"], clock: { b: 2 } };
  const m = combine(a, b);
  assert.equal(m.glyphReached, 6);
  assert.deepEqual(m.glyphSeen, ["songs", "stories", "north", "awaken"]);
  // a hand-edited or broken save is made safe
  const bad = normalize({ ...normalize(null), glyphReached: 99, glyphSeen: ["songs", 3, "x".repeat(40), "songs"] });
  assert.equal(bad.glyphReached, 6);
  assert.deepEqual(bad.glyphSeen, ["songs"]);
});

test("Songs Return: the musician and the dancers only from that chapter, birds on the village's roofs, the musician's tune", () => {
  assert.deepEqual([...SONG_FOLK].sort(), ["dancer1", "dancer2", "musician"]);
  for (const id of SONG_FOLK) assert.ok(FOLK.some((f) => f.id === id), id);
  const hab = read("web/js/game/habitat.js");
  assert.match(hab, /!SONG_FOLK\.has\(f\.id\) \|\| !rewardsOn\(\) \|\| songsOn\(\)/, "folkHere hides them until then (as before without the prototype)");
  assert.match(hab, /mf\.id === "musician"\) \{ sfx\("lute"\)/, "a tap on the musician plays his tune");
  assert.match(read("web/js/game/game.js"), /kind === "lute"/);
  assert.equal(PERCHES.length, 10);
  for (const p of PERCHES) assert.ok(p.x > 0 && p.x < 56 * TILE && p.y > 0 && p.y < 144, JSON.stringify(p));
  // each bird sings now and then, not all at once; a pair crosses now and then; on the first visit they fly in and land
  const singing = PERCHES.map((p, k) => perchFrame(k, 500)).filter((f) => f === 1).length;
  assert.ok(singing < PERCHES.length);
  assert.equal(flyers(1000, 896).length, 2);
  assert.equal(flyers(10000, 896).length, 0);
  const p = PERCHES[0];
  assert.equal(arriving(p, 0, 1).landed, true);
  assert.ok(Math.abs(arriving(p, 0, 1).x - p.x) < 0.01 && Math.abs(arriving(p, 0, 1).y - p.y) < 0.01, "lands on its perch");
  assert.ok(arriving(p, 0, 0).x < p.x - 100, "starts far off to the west");
});

test("the Story Circle: the fire and logs walked round, lit in the evening, the elder only from that chapter", () => {
  const elder = FOLK.find((f) => f.id === "elder");
  assert.deepEqual([elder.x, elder.y, elder.glyph], [248, 111, "stories"]);
  assert.deepEqual(POSE.tell, [1, 2]);
  assert.ok(ACT_MS.tell > 0);
  assert.deepEqual(pngSize("web/game-art/muffle/elder.png"), [120, 40], "his own strip: standing, then two of telling");
  assert.equal(evening(19), true); assert.equal(evening(3), true); assert.equal(evening(12), false);
  assert.equal(onCircle(FIRE.x, FIRE.y - 4), true);
  assert.equal(onCircle(FIRE.x + 60, FIRE.y), false);
  for (const l of LOGS) assert.ok(Math.abs(l.x - FIRE.x) <= 24);
  for (const [id, at] of Object.entries(LISTENERS)) {
    assert.ok(FOLK.some((f) => f.id === id), id);
    assert.ok(Math.abs(at.x - FIRE.x) < 32 && Math.abs(at.y - FIRE.y) < 12, id);
  }
  assert.ok(FIRE_FRONT.y > FIRE.y && FIRE_FRONT.y <= 144 - 2);
  const hab = read("web/js/game/habitat.js");
  assert.match(hab, /!f\.glyph \|\| \(rewardsOn\(\) && hasChapter\(game, f\.glyph\)\)/, "the elder only once his chapter is reached");
  assert.match(hab, /circlePieces\(\)/, "the fire and logs are walked round");
});

test("the elder's stories: three of six lines in every language Tamkeen teaches, each a line Muffle speech can read", () => {
  for (const lang of LANGS) {
    assert.equal(STORIES[lang]?.length, 3, lang);
    for (const s of STORIES[lang]) {
      assert.equal(s.length, 6, lang);
      for (const line of s) assert.ok(typeof line === "string" && line.length > 4 && line.length < 140, `${lang}: ${line}`);
    }
  }
  assert.deepEqual(storyFor("es", 0), STORIES.es[0]);
  assert.deepEqual(storyFor("es", 4), STORIES.es[1], "they take turns");
  assert.equal(storyFor("xx", 0), null);
  // words known show, the rest in the forgotten script (muffles.js readLine)
  const r = readLine(STORIES.en[0][0], new Set(["village"]), "en");
  assert.ok(r.total >= 5 && r.known >= 1);
  assert.match(read("tools/i18n/extract.mjs"), /muffle-stories/, "never translated into the app's language");
});

test("the North Road: the steps between the trail's pillars, on its grass, up to a one-window Overlook and back", () => {
  const [p1, p2] = TRAIL_PILLARS.map(footSpot);
  assert.ok(STEPS.x - 16 > p1.x + 10 && STEPS.x + 16 < p2.x - 10, "between the two pillars, clear of both");
  assert.deepEqual(pngSize("web/game-art/glyph/steps.png"), [32, 32]);
  assert.equal(onSteps(STEPS.x, STEPS.y - 10), true);
  assert.equal(onSteps(STEPS.x + 40, STEPS.y), false);
  const m = trailMap();
  assert.equal(m.tiles[Math.floor(STEPS_FOOT.y / TILE) * m.cols + Math.floor(STEPS_FOOT.x / TILE)], "grass", "its foot is on the trail's grass");
  assert.ok(STEPS_FOOT.y >= TRAIL_WALK.y0);
  saveView("overlook"); assert.equal(savedView(), "overlook"); saveView("room");
  // the Overlook: walkable from its way in to the telescope and round
  const o = overlookMap();
  for (const t of o.tiles) assert.ok(SHEETS[t], `art for ${t}`);
  for (const p of o.props) assert.ok(PROPS[p.id], `a prop ${p.id}`);
  const blocked = overlookBlocked((q) => cellKey(q, OVERLOOK_WALK));
  const path = findPath(OVERLOOK_IN, TELESCOPE_FRONT, blocked, OVERLOOK_WALK);
  assert.ok(path.length > 0, "its way in reaches the telescope");
  assert.ok(!blocked.has(cellKey(OVERLOOK_UP, OVERLOOK_WALK)));
  assert.equal(tapOverlook(OVERLOOK_IN.x, 140).kind, "down");
  assert.equal(tapOverlook(TELESCOPE.x, TELESCOPE.y - 10).kind, "telescope");
  assert.equal(tapOverlook(HUT.x, HUT.y - 20).kind, "hut");
  assert.equal(tapOverlook(OVERLOOK_WAYSTONE.x, OVERLOOK_WAYSTONE.y - 10).kind, "waystone");
  assert.deepEqual(pngSize("web/game-art/glyph/hut.png"), [48, 48]);
  assert.deepEqual(pngSize("web/game-art/glyph/telescope.png"), [16, 24]);
  const hab = read("web/js/game/habitat.js");
  assert.match(hab, /const inOverlook = \(\) => northOn\(\) && view === "overlook";/);
  assert.match(hab, /if \(view === "overlook" && !northOn\(\)\)/, "never left on a place not reached");
});

test("the Glyph Awakens: the ring rises from the stone's carved ring and turns above it", () => {
  assert.deepEqual(pngSize("web/game-art/glyph/ring.png"), [96, 24], "4 frames of 24");
  assert.deepEqual(ringAt(0, 0), RING.from);
  const up = ringAt(0, 1);
  assert.equal(up.x, RING.x); assert.equal(up.y, RING.y);
  assert.ok(MOMENT_MS.awaken > 0);
});

test("every new picture is hand-drawn, its source and plan beside it", () => {
  for (const n of ["songbird", "notes", "campfire", "log", "elder", "steps", "telescope", "hut", "ring"]) {
    assert.ok(readFileSync(root(`game/art-src/glyph/${n}.aseprite`)).length > 100, `${n}.aseprite`);
    assert.match(read(`game/art-src/glyph/plans/${n}.txt`), /planned by hand/, `${n}.txt`);
  }
  assert.deepEqual(pngSize("web/game-art/glyph/songbird.png"), [32, 8]);
  assert.deepEqual(pngSize("web/game-art/glyph/campfire.png"), [64, 16]);
});

test("the North Road and the Lantern Tower swapped (2026-12-13): a save past 1,000 gets the North Road and keeps a lighthouse it had seen lit", () => {
  // a save from before the swap that had passed 1,000 (and 1,500): its count kept, its lighthouse celebration played
  const before = { ...normalize(null), glyphReached: 2, glyphSeen: ["songs", "lighthouse"] };
  assert.equal(hasChapter(before, "north"), true, "the North Road right away");
  assert.equal(hasChapter(before, "lighthouse"), COVE, "the lighthouse stays lit: nothing is taken away");
  assert.deepEqual(takeChapters(before, 1200).map((c) => c.id), ["north"], "and the North Road's card, once");
  const list = chapterList(1200, keptChapters(before), before);
  assert.deepEqual(list.map((c) => c.reached), [true, true, false, COVE, false, false], "the card lists the lighthouse as reached too");
  const past1500 = { ...normalize(null), glyphReached: 3, glyphSeen: ["songs", "lighthouse", "stories"] };
  for (const id of ["songs", "north", "stories"]) assert.equal(hasChapter(past1500, id), true, id);
  assert.equal(hasChapter(past1500, "lighthouse"), COVE);
  // a new learner at 1,200: the North Road, not the lighthouse
  const fresh = normalize(null);
  takeChapters(fresh, 1200);
  assert.equal(hasChapter(fresh, "north"), true);
  assert.equal(hasChapter(fresh, "lighthouse"), false);
  // the wisps follow the chapters' own counts
  for (const p of FOG_PLACES) assert.equal(p.at, chapterById(p.chapter).at, p.view);
  // the stone's and the lighthouse's lines say each chapter's own count
  const HAB = read("web/js/game/habitat.js");
  assert.match(HAB, /const c = chapterById\("north"\); toast\(t\("This stone lit when you knew \{0\} of the 3,000 words: \{1\}\.", c\.at\.toLocaleString\(\), t\(c\.name\)\)\)/);
  assert.match(HAB, /const at = chapterById\("lighthouse"\)\.at\.toLocaleString\(\); toast\(lighthouseOn\(\) \? t\("The lighthouse lit when you knew \{0\} of the 3,000 words: The Lantern Tower\.", at\) : t\("The lighthouse lights when you know \{0\} of the 3,000 words\.", at\)\)/);
});
