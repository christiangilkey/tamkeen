// Run with: node --test tests/js/
// The first egg (game/firstegg.js, prototype "first_egg"): when the games wait for it, that it holds after two devices'
// games are joined, that what the box promises is what rules.js pays, and that everything that opens a game asks first.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { rng } from "../../web/js/game/genome.js";
import { ADULT_XP, checkBadges, earn, flameDay, newState, normalize } from "../../web/js/game/rules.js";
import { combine } from "../../web/js/game/merge.js";
import { CARD_LEAST, CARD_XP, HATCH_XP, OPEN, cardsFor, eggFirst, eggShare, everHatched, inUse, keepOpen, nextStep, savesFor, xpLeft } from "../../web/js/game/firstegg.js";

PROTOTYPES.one_streak.released = true;
const NOW = new Date("2026-12-29T10:00:00");
const copy = (s) => normalize(JSON.parse(JSON.stringify(s)));
const egg = (seed = 7) => newState(seed);
const withXp = (xp, seed = 7) => { const s = egg(seed); s.creature.growth = xp / ADULT_XP; s.xp = xp; return s; };

test("a new player waits for the egg; hatching it opens the games, for good", () => {
  const s = egg();
  assert.equal(eggFirst(s), true);
  s.creature.growth = 239 / ADULT_XP;
  assert.equal(eggFirst(s), true);
  s.creature.growth = 240 / ADULT_XP;
  assert.equal(eggFirst(s), false);
  assert.equal(HATCH_XP, 240);
});

test("a new egg never locks somebody who has hatched one: in the roster, released, by the badge, by a battle", () => {
  const two = egg();
  two.roster.push({ ...two.roster[0], seed: 9, growth: 0.5 });
  assert.equal(eggFirst(two), false, "another in the roster");
  const let1 = egg(); let1.idle = { released: [{ seed: 3 }], plots: [] };
  assert.equal(eggFirst(let1), false, "released");
  const badge = egg(); badge.badges.push("first_hatch");
  assert.equal(eggFirst(badge), false, "the badge");
  const fought = egg(); fought.stats.battles = 1;
  assert.equal(eggFirst(fought), false, "a battle");
});

test("somebody who uses the games already, with an egg, keeps them", () => {
  const cases = {
    bought: (s) => { s.tally = { coins: { phone: [20, 5] } }; },
    planted: (s) => { s.farm = { plots: { "0,0": { crop: "mint" } } }; },
    fenced: (s) => { s.farm = { plots: {}, fence: 1 }; },
    caught: (s) => { s.fishing = { caught: 2 }; },
    built: (s) => { s.idle = { plots: [{ open: true, id: "word_sprout", tier: 1 }] }; },
  };
  for (const [name, fn] of Object.entries(cases)) { const s = egg(); fn(s); assert.equal(inUse(s), true, name); assert.equal(eggFirst(s), false, name); }
  const fresh = copy(egg());
  fresh.coins = 12; fresh.tally = { coins: { phone: [12, 0] } };
  assert.equal(eggFirst(fresh), true, "coins earned, none spent");
});

test("two devices joined: hatched on either is hatched, whichever is the base and in whichever order", () => {
  const start = egg();
  const hatched = copy(start); hatched.creature.growth = 0.05; hatched.xp = 300; checkBadges(hatched);
  const behind = copy(start); behind.creature.growth = 0.01; behind.xp = 60;
  for (const [a, b] of [[hatched, behind], [behind, hatched]]) assert.equal(eggFirst(copy(combine(copy(a), copy(b)))), false);
  // the other device has its own egg out, and more XP; or this one let its creature go
  const other = egg(99); other.creature.growth = 0.02; other.xp = 5000;
  assert.equal(eggFirst(copy(combine(copy(hatched), copy(other)))), false);
  const gone = copy(hatched); gone.roster = [newState(5).roster[0]]; gone.active = 0; gone.idle = { released: [start.roster[0]], plots: [] };
  assert.equal(eggFirst(copy(combine(copy(gone), copy(behind)))), false);
  // two eggs: still waiting, with the further one's progress
  const both = copy(combine(copy(behind), copy(start)));
  assert.equal(eggFirst(both), true);
  assert.ok(Math.abs(eggShare(both) - 0.25) < 0.001);
});

test("once open it stays open through a save, a join and an older copy", () => {
  const s = egg();
  s.fishing = { caught: 1 };
  assert.equal(keepOpen(s), true);
  assert.equal(keepOpen(s), false);
  delete s.fishing;
  assert.ok(copy(s).scenes.includes(OPEN));
  assert.equal(eggFirst(copy(combine(copy(egg()), copy(s)))), false);
  assert.equal(everHatched(s), false);
});

test("a flashcard gives what the box counts with: at least 1, about 6.8", () => {
  const s = egg(), rand = rng(5); let sum = 0, least = 99; const n = 20000;
  for (let i = 0; i < n; i++) { s.day.key = "2026-12-29"; s.day.cards = 0; const r = earn(s, { type: "review" }, { rand, now: NOW }); sum += r.xp; least = Math.min(least, r.xp); }
  assert.ok(Math.abs(sum / n - CARD_XP) < 0.4, `${sum / n}`);
  assert.equal(least, CARD_LEAST);
  assert.equal(cardsFor(68), 10);
  assert.equal(cardsFor(0), 0);
  assert.equal(cardsFor(1e6), Infinity);
});

test("the first 50 ready-made words hatch it, on every ready-made list", () => {
  const s = egg();
  earn(s, { type: "basics", keys: Array.from({ length: 50 }, (_, i) => `ar:${i}`) }, { now: NOW });
  assert.equal(eggFirst(s), false);
  const courses = JSON.parse(readFileSync(new URL("../../docs/course/index.json", import.meta.url), "utf8")).courses;
  for (const id of Object.keys(courses)) {
    const c = JSON.parse(readFileSync(new URL(`../../docs/course/${id}/course.json`, import.meta.url), "utf8"));
    const u = c.units[0], words = Array.isArray(u.ns) ? u.ns : c.words.filter((w) => w.n >= u.from && w.n <= u.to);
    assert.ok(words.length * 5 >= HATCH_XP, `${id}: ${words.length} words`);
  }
});

test("the saved words it asks for are enough, exactly", () => {
  for (const xp of [0, 100, 139, 200, 239]) for (const before of [0, 3]) {
    const s = withXp(xp); s.day = { ...s.day, key: "2026-12-29", saves: before };
    const n = savesFor(xpLeft(s), before);
    for (let i = 0; i < n - 1; i++) earn(s, { type: "save" }, { now: NOW });
    assert.equal(eggFirst(s), true, `${xp}: not with one fewer`);
    earn(s, { type: "save" }, { now: NOW });
    assert.equal(eggFirst(s), false, `${xp}: with ${n}`);
  }
});

test("what to do next: every state has an honest step", () => {
  const at = (xp, o) => nextStep(withXp(xp), o);
  assert.equal(at(0, { words: 0 }).id, "words");
  assert.deepEqual([at(0, { words: 60, cards: 40 }).id, at(0, { words: 60, cards: 40 }).n], ["cards", 36]);
  assert.equal(at(0, { words: 60, cards: 20 }).id, "part");
  assert.equal(at(60, { words: 60, cards: 20 }).id, "likely");
  assert.equal(at(110, { words: 60, cards: 12 }).id, "finish");
  assert.equal(at(110, { words: 60, cards: 12, pays: false }).id, "part");
  assert.deepEqual([at(236, { words: 60, cards: 12 }).id, at(236, { words: 60, cards: 12 }).n, at(236, { words: 60, cards: 12 }).near], ["cards", 1, true]);
  assert.deepEqual([at(160, { words: 60, cards: 0 }).id, at(160, { words: 60, cards: 0 }).n], ["save", 4]);
  const spent = withXp(200); spent.day.saves = 60;
  assert.equal(nextStep(spent, { words: 60 }).id, "later");
});

test("a promise kept: 'finish today' always hatches it, even with the poorest cards", () => {
  for (const [xp, cards] of [[110, 12], [118, 3], [106, 15]]) {
    const s = withXp(xp);
    assert.equal(nextStep(s, { words: 60, cards }).id, "finish");
    for (let i = 0; i < cards; i++) earn(s, { type: "review" }, { rand: () => 0, now: NOW });
    flameDay(s, { days: 1, met: true }, NOW);
    assert.equal(eggFirst(s), false, `${xp} XP, ${cards} cards`);
  }
});

test("everything that opens one of the six places asks first, and nothing on the study side does", () => {
  const read = (f) => readFileSync(new URL(`../../web/js/${f}`, import.meta.url), "utf8");
  const asks = { "game/shop.js": ["openShop"], "game/fishing-ui.js": ["openPond"], "game/farmpage.js": ["openFarm"], "game/battle-ui.js": ["openWordChoice", "startFriendBattle"], "game/habitat.js": ["goThrough"] };
  for (const [f, names] of Object.entries(asks)) for (const name of names) {
    const s = read(f), at = s.search(new RegExp(`function ${name}\\(`));
    assert.ok(at >= 0, name);
    assert.match(s.slice(at, at + 420), /hatchFirst\(\)/, `${f} ${name}`);
  }
  for (const f of ["pages/vocab.js", "pages/library.js", "pages/friends.js", "pages/settings.js", "pages/review.js"]) assert.doesNotMatch(read(f), /hatchFirst|eggLocked/, f);
  assert.equal(PROTOTYPES.first_egg.released, false);
});
