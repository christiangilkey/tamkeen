// The knock at the door (prototype "door_knock", web/js/game/intro.js and intro-ui.js; played by habitat.js): until the
// creature has walked out of its cottage once, a Muffle knocks; opening the door plays a short scene, once per player.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BEATS, KNOCK, KNOCK_ROUND, beatAt, beenOutside, hadScene, hatched, introSpots, knockAt, knockDue, lostLine, markScene } from "../../web/js/game/intro.js";
import { YARD_DOOR_SPOT } from "../../web/js/game/yard.js";
import { knockLook } from "../../web/js/game/intro-ui.js";
import { GLYPH_COUNT } from "../../web/js/game/muffles.js";
import { combine } from "../../web/js/game/merge.js";
import { normalize } from "../../web/js/game/rules.js";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { STAGES } from "../../web/js/game/data.js";

const read = (p) => readFileSync(new URL(p, import.meta.url));
/** A PNG's width and height (from its header). */
const size = (p) => { const b = read(p); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

test("a row in PROTOTYPES (released or not: the owner switches it on for everyone in v0.80.0)", () => {
  assert.ok(PROTOTYPES.door_knock);
  assert.equal(typeof PROTOTYPES.door_knock.released, "boolean");
});

/** A new game whose creature has hatched (just past the egg stage). */
const hatchedGame = (s = {}) => { const g = normalize(s); g.creature.growth = STAGES[1].from; return g; };

test("a new player's door knocks once the creature hatches; once the scene has played it never does again", () => {
  const game = hatchedGame();
  assert.deepEqual(game.scenes, []);
  assert.equal(knockDue(game), true);
  assert.equal(markScene(game, KNOCK), true);
  assert.equal(hadScene(game, KNOCK), true);
  assert.equal(knockDue(game), false);
  assert.equal(markScene(game, KNOCK), false, "kept once");
  assert.deepEqual(game.scenes, [KNOCK]);
});

test("no knock while it is an egg (the owner, 2026-11-29): it waits for the hatching", () => {
  const egg = normalize({});
  assert.equal(hatched(egg), false, "a new game starts with an egg");
  assert.equal(knockDue(egg), false);
  egg.creature.growth = STAGES[1].from;
  assert.equal(hatched(egg), true);
  assert.equal(knockDue(egg), true, "hatched and never outside: it knocks");
  assert.equal(hatched({ roster: [{ seed: 1, growth: 0 }, { seed: 2, growth: 0.5 }], active: 1 }), true, "the active one counts");
  assert.equal(hatched({ roster: [{ seed: 1, growth: 0.5 }, { seed: 2, growth: 0 }], active: 1 }), false, "a new egg out in the habitat: no knock");
  const src = read("../../web/js/game/habitat.js").toString();
  assert.match(src, /const knocking = \(\) => knockOn\(\) && !isEgg\(\)/, "not even the prototype's knock-again for an egg");
  assert.match(src, /from === "room" && to === "yard" && knockOn\(\) && isEgg\(\) && markScene\(game, KNOCK\)/, "an egg carried outside keeps it as had");
});

test("the owner's three conditions: a creature has hatched, the one out is no egg, never out of the door", () => {
  const game = normalize({ roster: [{ seed: 1, growth: 0.5 }, { seed: 2, growth: 0 }], active: 0 });
  assert.equal(knockDue(game), true, "first creature hatched and out, never outside: it knocks");
  game.active = 1;
  assert.equal(knockDue(game), false, "switched to an egg: the knock pauses");
  game.active = 0;
  assert.equal(knockDue(game), true, "switched back: it knocks again");
  markScene(game, KNOCK);
  assert.equal(knockDue(game), false, "out of the door once (the scene, or as an egg): never again");
});

test("a player who has been outside before the knock existed never sees it", () => {
  assert.equal(beenOutside(normalize({})), false);
  assert.equal(beenOutside({ farm: { fence: 0, plots: {} } }), false, "a farm not yet touched is no sign");
  assert.equal(beenOutside({ farm: { fence: 0, plots: { "0,0": { crop: "basil" } } } }), true, "planted on the farm");
  assert.equal(beenOutside({ farm: { fence: 2, plots: {} } }), true, "fenced the field");
  assert.equal(beenOutside({ quests: { done: {}, on: { "pip-loaf": { s: 0 } } } }), true, "took a Muffle's quest");
  assert.equal(beenOutside({ home: { spots: { "decor/bed": { x: 1, y: 2 } } } }), false, "moved a bed indoors");
  assert.equal(beenOutside({ home: { spots: { "decor/flower_red": { x: 1, y: 2 } } } }), true, "set a flower down outside");
  assert.equal(knockDue({ farm: { fence: 1, plots: {} }, scenes: [], roster: [{ seed: 1, growth: 0.5 }] }), false);
});

test("the scene's beats come in the owner's order, and it hands control back", () => {
  const order = ["step", "turn", "talk", "ask", "askFade", "startle", "run", "end"];
  assert.deepEqual(Object.keys(BEATS), order);
  for (let i = 1; i < order.length; i++) assert.ok(BEATS[order[i]] > BEATS[order[i - 1]], order[i]);
  assert.equal(beatAt(0), "step");
  assert.equal(beatAt(BEATS.talk + 10), "talk");
  assert.equal(beatAt(BEATS.ask), "ask");
  assert.equal(beatAt(BEATS.run + 1), "run");
  assert.ok(BEATS.end <= 12000, "short: control back within 12 s");
  assert.ok(BEATS.ask - BEATS.talk >= 2500, "time to see the glyphs");
});

test("the Muffle says nothing but glyphs", () => {
  const line = lostLine();
  assert.ok(line.length >= 3);
  for (const word of line) {
    assert.ok(word.length >= 2);
    for (const g of word) assert.ok(Number.isInteger(g) && g >= 0 && g < GLYPH_COUNT);
  }
  assert.deepEqual(lostLine(), line, "the same every time");
});

test("the door knocks three times a round, then rests", () => {
  const knocks = new Set();
  for (let ms = 0; ms < KNOCK_ROUND; ms += 10) { const k = knockAt(ms); if (k.knock >= 0) knocks.add(k.knock); }
  assert.deepEqual([...knocks].sort(), [0, 1, 2]);
  assert.equal(knockAt(KNOCK_ROUND - 50).knock, -1, "quiet at the end of the round");
  assert.equal(knockAt(KNOCK_ROUND).round, 1);
  const hit = knockLook(5);
  assert.equal(hit.dx, 1, "the leaf nudges as it is hit");
  assert.ok(hit.mark && hit.start);
  assert.equal(knockLook(KNOCK_ROUND - 50).mark, null);
});

test("a scene had on one device is never played on the other (merge)", () => {
  const roster = [{ seed: 1, growth: 0.5 }];
  const a = normalize({ xp: 50, roster, scenes: [KNOCK] });
  const b = normalize({ xp: 10, roster });
  assert.deepEqual(a.scenes, [KNOCK], "kept by normalize");
  assert.deepEqual(combine(a, b).scenes, [KNOCK]);
  assert.deepEqual(combine(b, a).scenes, [KNOCK]);
});

test("the two stand face to face on the path in front of the door (the owner's circles, 2026-11-29)", () => {
  const { pet, muffle } = introSpots(YARD_DOOR_SPOT);
  assert.equal(pet.y, muffle.y, "on one line: the Muffle directly in front of the creature");
  assert.ok(pet.y > YARD_DOOR_SPOT.y + 16, "the creature further out than it used to stop");
  assert.ok(muffle.x - pet.x >= 40 && muffle.x - pet.x <= 64, "about a creature's width apart");
});

test("the hand-drawn art is there at its sizes", () => {
  assert.deepEqual(size("../../web/game-art/intro/knock.png"), [60, 21]); // (3 frames of 20 x 21: made bigger 2026-11-29)
  assert.deepEqual(size("../../web/game-art/intro/ask.png"), [45, 15]);
  assert.deepEqual(size("../../web/game-art/intro/dust.png"), [24, 6]);
  assert.deepEqual(size("../../web/game-art/muffle/villager1_run.png"), [120, 40]);
});

test("habitat.js plays it only behind the prototype, and holds taps and keys meanwhile", () => {
  const src = read("../../web/js/game/habitat.js").toString();
  assert.match(src, /feature\("door_knock"\)/);
  assert.match(src, /if \(intro\) return; \/\/ \(the knock's scene: a tap can't cut it short/);
  assert.match(src, /if \(intro\) \{ if \(keysOnScene\(\)/);
  assert.match(src, /class="habitat-name intro-skip"/);
});
