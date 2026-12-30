// Run with: node --test tests/js/
// The first egg (game/firstegg.js, prototype "first_egg"): when the games wait for it, that it holds after two devices'
// games are joined, that what the box promises is what rules.js pays, and that everything that opens a game asks first.
import "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { rng } from "../../web/js/game/genome.js";
import { ADULT_XP, checkBadges, earn, flameDay, levelOf, newState, normalize } from "../../web/js/game/rules.js";
import { combine } from "../../web/js/game/merge.js";
import { STAGES } from "../../web/js/game/data.js";
import { eggCards } from "../../web/js/review/deck.js";
import { CARD_FILLS, HATCH_XP, LIST_CARDS, LIST_FILLS, OPEN, SAVE_XP, cardsLeft, eggFirst, eggShare, everHatched, inUse, keepOpen, nextStep, savesFor, xpLeft } from "../../web/js/game/firstegg.js";

PROTOTYPES.one_streak.released = true;
const first = (on) => { PROTOTYPES.first_egg.released = on; };
first(true);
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
  assert.equal(HATCH_XP, Math.round(STAGES.find((x) => x.id === "hatchling").from * ADULT_XP));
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

const LIST = { type: "basics", keys: Array.from({ length: 50 }, (_, i) => `ar:${i}`) };
const rolls = { least: () => 0, most: () => 0.999999, mixed: rng(5) };
const xpOf = (s) => s.creature.growth * ADULT_XP;

test("after the ready-made list it is 10 flashcards, exactly, whatever they roll and whatever is answered", () => {
  for (const [name, rand] of Object.entries(rolls)) {
    const s = egg();
    assert.equal(nextStep(s, { words: 0 }).n, 10, "the number shown before the list");
    earn(s, LIST, { now: NOW });
    assert.equal(eggFirst(s), true, "the list doesn't hatch it");
    for (let left = 10; left > 0; left--) {
      assert.equal(cardsLeft(s), left, `${name}: ${left} to go`);
      assert.deepEqual([nextStep(s, { words: 50, cards: 50 }).id, nextStep(s, { words: 50, cards: 50 }).n], ["cards", left]);
      earn(s, { type: "study", seconds: 5, mode: "read", cards: true }, { now: NOW }); // (the time on the cards moves nothing)
      earn(s, { type: "review", fresh: true }, { rand, now: NOW });
    }
    assert.equal(cardsLeft(s), 0);
    assert.equal(eggFirst(s), false, `${name}: the tenth hatches it`);
    assert.ok(s.badges.includes("first_hatch"));
  }
});

test("never more than 10 after the list, whatever the egg had; and the list never takes growth away", () => {
  for (const had of [0, 3, 20, 39, 40, 41, 110, 199, 239]) {
    const s = withXp(had), before = nextStep(s, { words: 0 }).n;
    earn(s, LIST, { now: NOW });
    assert.ok(xpOf(s) >= had - 1e-6, `${had}: kept`);
    assert.ok(cardsLeft(s) <= LIST_CARDS && cardsLeft(s) === before, `${had}: ${before} shown, ${cardsLeft(s)} left`);
    let n = 0;
    while (eggFirst(s)) { earn(s, { type: "review" }, { rand: () => 0, now: NOW }); n++; }
    assert.equal(n, before);
  }
  const twice = egg();
  earn(twice, LIST, { now: NOW });
  earn(twice, { type: "basics", keys: ["es:1", "es:2"] }, { now: new Date("2026-12-30T10:00:00") });
  assert.equal(Math.round(xpOf(twice)), LIST_FILLS, "a second list: no further");
});

test("cards long past the day's fading still count", () => {
  const s = withXp(LIST_FILLS);
  s.day = { ...s.day, key: "2026-12-29", cards: 400 };
  for (let i = 0; i < 10; i++) earn(s, { type: "review" }, { rand: () => 0, now: NOW });
  assert.equal(eggFirst(s), false);
});

test("the player's own XP, level and coins are what they are with the switch off", () => {
  const run = (on) => {
    first(on);
    const s = egg(), rand = rng(9);
    earn(s, LIST, { now: NOW });
    for (let i = 0; i < 9; i++) earn(s, { type: "review", fresh: true }, { rand, now: NOW });
    earn(s, { type: "save" }, { now: NOW });
    earn(s, { type: "study", seconds: 60, mode: "read", cards: true }, { now: NOW });
    first(true);
    return [s.xp, levelOf(s.xp), s.coins, s.gems, s.day.xp, s.stats.cards];
  };
  assert.deepEqual(run(true), run(false));
});

test("only the first egg: a later egg, and any creature, grow by their XP; and with the switch off, all do", () => {
  const later = egg(); later.badges.push("first_hatch");
  earn(later, LIST, { now: NOW });
  assert.equal(Math.round(xpOf(later)), 250);
  first(false);
  const off = egg();
  const r = earn(off, { type: "review" }, { rand: rng(3), now: NOW });
  assert.ok(Math.abs(xpOf(off) - r.xp) < 1e-6);
  first(true);
});

test("two devices: joined, the egg keeps the further count, and no more is asked than either showed", () => {
  const start = egg(); earn(start, LIST, { now: NOW });
  const card = (s, n) => { for (let i = 0; i < n; i++) earn(s, { type: "review" }, { rand: () => 0, now: NOW }); return s; };
  const a = card(copy(start), 3), b = card(copy(start), 6);
  assert.deepEqual([cardsLeft(a), cardsLeft(b)], [7, 4]);
  for (const [x, y] of [[a, b], [b, a]]) {
    const both = copy(combine(copy(x), copy(y)));
    assert.equal(cardsLeft(both), 4);
    assert.equal(eggFirst(card(both, 3)), true);
    assert.equal(eggFirst(card(both, 1)), false);
  }
  // the list added on the second device too, after the first has gone on: nothing back, nothing hatched
  const other = egg(); earn(other, LIST, { now: NOW });
  const joined = copy(combine(copy(a), other));
  earn(joined, LIST, { now: NOW });
  assert.equal(cardsLeft(joined), 7);
});

test("every ready-made list has the ten cards it promises", () => {
  const courses = JSON.parse(readFileSync(new URL("../../docs/course/index.json", import.meta.url), "utf8")).courses;
  for (const id of Object.keys(courses)) {
    const c = JSON.parse(readFileSync(new URL(`../../docs/course/${id}/course.json`, import.meta.url), "utf8"));
    const u = c.units[0], n = (Array.isArray(u.ns) ? u.ns : c.words.filter((w) => w.n >= u.from && w.n <= u.to)).length;
    const s = egg();
    earn(s, { type: "basics", keys: Array.from({ length: n }, (_, i) => `${id}:${i}`) }, { now: NOW });
    assert.ok(n >= 10 && cardsLeft(s) === 10, `${id}: ${n} words`);
  }
});

test("the cards opened for it: as many as it needs, past the day's allowance when that is smaller", () => {
  const words = Array.from({ length: 50 }, (_, i) => ({ id: i + 1, uid: `w${i}`, text: `w${i}`, meaning: "m", created_at: 100 - i }));
  assert.deepEqual([eggCards(words, {}, 10, { today: 20000, perDay: 20 }).cards.length, eggCards(words, {}, 10, { today: 20000, perDay: 20 }).extra], [10, 0]);
  assert.deepEqual([eggCards(words, {}, 10, { today: 20000, perDay: 3 }).cards.length, eggCards(words, {}, 10, { today: 20000, perDay: 3 }).extra], [10, 7]);
  assert.deepEqual([eggCards(words, {}, 10, { today: 20000, perDay: 0 }).cards.length, eggCards(words, {}, 10, { today: 20000, perDay: 0 }).extra], [10, 10]);
  assert.equal(eggCards(words.slice(0, 4), {}, 10, { today: 20000, perDay: 20 }).cards.length, 4);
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

test("what to do next: every state has an honest step, with what is still needed", () => {
  const at = (xp, o) => { const x = nextStep(withXp(xp), o); return [x.id, x.n]; };
  assert.deepEqual(at(0, { words: 0 }), ["words", 10]);
  assert.deepEqual(at(180, { words: 0 }), ["words", 3]);
  assert.deepEqual(at(0, { words: 0, list: false }), ["words", 12], "no list to help it on");
  assert.deepEqual(at(0, { words: 5, cards: 5 }), ["cards", 12]);
  assert.deepEqual(at(200, { words: 60, cards: 40 }), ["cards", 2], "never the size of the pile");
  assert.equal(nextStep(withXp(200), { words: 60, cards: 40 }).near, true);
  assert.equal(nextStep(withXp(170), { words: 60, cards: 40 }).near, false);
  assert.deepEqual(at(160, { words: 60, cards: 0 }), ["save", 4]);
  assert.equal(SAVE_XP, CARD_FILLS);
  const spent = withXp(200); spent.day.saves = 60;
  assert.equal(nextStep(spent, { words: 60 }).id, "later");
});

test("listening, a lesson or the day's payout only ever bring the number down", () => {
  const s = withXp(LIST_FILLS); let was = cardsLeft(s);
  for (let i = 0; i < 6; i++) { earn(s, { type: "study", seconds: 60, mode: "listen" }, { now: NOW }); assert.ok(cardsLeft(s) <= was); was = cardsLeft(s); }
  assert.ok(was < 10);
  flameDay(s, { days: 1, met: true }, NOW);
  assert.ok(cardsLeft(s) < was);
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
  assert.match(read("prototype.js"), /first_egg: \{[^\n]*released: true/);
});
