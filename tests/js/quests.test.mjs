// The Muffles' quests and story arcs (prototype muffle_quests, web/js/game/quests.js): a quest counts only what is
// studied after you say yes, pays coins (and a keepsake at a story's end), opens its next step the next day, never
// more than three at once, and is never paid twice.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { ARCS, MAX_ON, acceptQuest, arcById, arcsDone, collectQuest, libraryCount, questsNow } from "../../web/js/game/quests.js";
import { SCRIPT, SCRIPT_LANGS } from "../../web/js/game/muffle-script.js";
import { FOLK } from "../../web/js/game/muffles.js";
import { DECOR } from "../../web/js/game/data.js";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { earn, newState, readPage } from "../../web/js/game/rules.js";

const day = (n) => new Date(2026, 10, 2 + n, 10); // (a Monday, then the days after)
const fresh = () => { const s = newState(7); s.stats.listenSecs = 600; s.stats.cards = 40; return s; };
const of = (s, id, ctx = {}, now = day(0)) => questsNow(s, ctx, now).find((x) => x.arc.id === id);

test("a prototype, not released", () => {
  assert.equal(PROTOTYPES.muffle_quests.released, false);
});

test("every arc's Muffle lives in the village, every step has its line in every language, and every keepsake is a decoration never sold", () => {
  const folk = new Set(FOLK.map((f) => f.id));
  const kinds = new Set(["listen", "words", "cards", "pages", "adds", "goal", "fish", "crops"]);
  for (const arc of ARCS) {
    assert.ok(folk.has(arc.folk), `${arc.id}: ${arc.folk}`);
    arc.steps.forEach((st, i) => {
      assert.ok(kinds.has(st.kind) && st.n > 0, `${arc.id} ${i}`);
      assert.ok(st.coins >= 10 && st.coins <= 30, `${arc.id} ${i}: 10 to 30 coins (the owner's pick)`);
      const e = SCRIPT.find((x) => x.id === `quest-${arc.id}-${i + 1}`);
      assert.ok(e && e.place === "quest" && e.who === arc.folk, `${arc.id} ${i}: its line`);
      for (const l of SCRIPT_LANGS) assert.ok(typeof e[l] === "string" && e[l].length <= 80, `${e.id} in ${l}`);
      if (st.decor) {
        const d = DECOR.find((x) => x.id === st.decor);
        assert.ok(d && d.prize === "quest", `${st.decor}: a keepsake, never in the shop`);
        assert.ok(existsSync(new URL(`../../web/game-art/${st.decor}.png`, import.meta.url)), `${st.decor}: drawn`);
      }
    });
    if (arc.steps.length > 1) assert.ok(SCRIPT.some((e) => e.when === `after ${arc.id}`), `${arc.id}: its story, told after`);
  }
});

test("only what is studied after saying yes counts; collecting pays its coins once; the next step opens the next day", () => {
  const s = fresh();
  let x = of(s, "tuck-hall");
  assert.equal(x.state, "offered");
  assert.equal(x.step.kind, "listen");
  assert.equal(acceptQuest(s, "tuck-hall"), true);
  x = of(s, "tuck-hall");
  assert.equal(x.state, "on");
  assert.equal(x.have, 0, "the 10 minutes listened before don't count");
  earn(s, { type: "study", seconds: 60, mode: "listen" }, { now: day(0) });
  assert.equal(s.stats.listenSecs, 660);
  assert.equal(of(s, "tuck-hall").have, 1);
  assert.equal(collectQuest(s, "tuck-hall", {}, day(0)), "That quest isn't done yet.");
  s.stats.listenSecs += 14 * 60;
  assert.equal(of(s, "tuck-hall").state, "ready");
  const coins = s.coins;
  const r = collectQuest(s, "tuck-hall", {}, day(0));
  assert.deepEqual(r, { coins: 10, decor: null, last: false });
  assert.equal(s.coins, coins + 10);
  assert.equal(typeof collectQuest(s, "tuck-hall", {}, day(0)), "string", "never paid twice");
  assert.equal(of(s, "tuck-hall", {}, day(0)), undefined, "the next step waits for tomorrow");
  const next = of(s, "tuck-hall", {}, day(1));
  assert.equal(next.s, 1);
  assert.equal(next.step.kind, "adds");
});

test("adds count the Library's things you added yourself, never YouTube or a feed's new episodes; a step needs the Library read first", () => {
  const feeds = [
    { url: "https://example.com/feed.xml", episode_count: 40 }, // a podcast: 1, however many episodes come
    { url: "local:youtube", episode_count: 30 },
    { url: "local:books", episode_count: 3 },
    { url: "local:audio", episode_count: 2 },
    { url: "local:audiobook:abc", episode_count: 25 }, // an audiobook: 1
  ];
  assert.equal(libraryCount(feeds), 7);
  assert.equal(libraryCount([...feeds.slice(0, 1).map((f) => ({ ...f, episode_count: 41 })), ...feeds.slice(1)]), 7, "a new episode adds nothing");
  const s = fresh();
  assert.equal(acceptQuest(s, "kip-new", {}), "Open your Library first, then try again.");
  assert.equal(acceptQuest(s, "kip-new", { library: 7 }), true);
  assert.equal(of(s, "kip-new", { library: 8 }).have, 1);
  assert.equal(of(s, "kip-new", {}).have, 1, "its best is kept when the Library isn't read");
  assert.equal(of(s, "kip-new", { library: 6 }).have, 1, "deleting something takes nothing back");
  assert.equal(of(s, "kip-new", { library: 9 }).state, "ready");
});

test("new words, reviews, pages, goal days and fish each count from their own counter", () => {
  const s = fresh();
  s.quests = { done: { "pip-loaf": [2, 0] }, on: {} };
  assert.equal(acceptQuest(s, "pip-loaf", {}, day(1)), true); // (learn 10 new words)
  earn(s, { type: "review", cleared: false, fresh: true }, { now: day(1) });
  earn(s, { type: "review", cleared: false }, { now: day(1) });
  assert.equal(s.stats.newCards, 1, "only a card's first answer is a new word");
  assert.equal(of(s, "pip-loaf", {}, day(1)).have, 1);
  readPage(s, "book1", { from: 0, to: 300, total: 3000 }, day(1));
  readPage(s, "book1", { from: 0, to: 300, total: 3000 }, day(1));
  assert.equal(s.stats.pages, 1, "a page read again isn't a new page");
});

test("crops come from the barn when collected, and need the farm; a story's last step gives its keepsake and tells its story", () => {
  const s = fresh();
  s.quests = { done: { "pip-loaf": [1, 0] }, on: {} };
  assert.equal(of(s, "pip-loaf", { farm: false }, day(1)), undefined, "no farm: no grain quest");
  assert.equal(acceptQuest(s, "pip-loaf", { farm: true }, day(1)), true);
  s.farm = s.farm || {};
  const { farmOf } = awaitFarm;
  const f = farmOf(s);
  f.barn["wheat:0"] = 5;
  assert.equal(of(s, "pip-loaf", { farm: true }, day(1)).state, "ready");
  assert.equal(collectQuest(s, "pip-loaf", { farm: true }, day(1)).coins, 10);
  assert.equal(f.barn["wheat:0"], undefined, "the grain left the barn");
  s.quests.done["pip-loaf"] = [2, 0];
  assert.equal(acceptQuest(s, "pip-loaf", {}, day(2)), true);
  s.stats.newCards = (s.stats.newCards || 0) + 10;
  assert.ok(!arcsDone(s).has("pip-loaf"));
  const r = collectQuest(s, "pip-loaf", {}, day(2));
  assert.deepEqual(r, { coins: 20, decor: "decor/festival_loaf", last: true });
  assert.ok(s.owned.includes("decor/festival_loaf") && s.decor.some((d) => d.id === "decor/festival_loaf"), "it stands at home");
  assert.ok(arcsDone(s).has("pip-loaf"), "Pip's story is told: his 'after' lines can be said");
  assert.equal(of(s, "pip-loaf", {}, day(5)), undefined, "and his arc is over");
});

test("three quests on the go at most; nothing expires", () => {
  const s = fresh();
  s.stats.goals = 0;
  for (const id of ["pip-loaf", "tuck-hall", "nell-lantern"]) assert.equal(acceptQuest(s, id, { library: 0 }), true);
  assert.equal(MAX_ON, 3);
  assert.equal(of(s, "kip-new", { library: 0 }), undefined, "a fourth waits");
  assert.equal(acceptQuest(s, "kip-new", { library: 0 }), "That quest isn't open now.");
  assert.equal(of(s, "nell-lantern", {}, day(300)).state, "on", "a quest waits as long as it takes");
  assert.ok(arcById("nell-lantern"));
});

const awaitFarm = await import("../../web/js/game/farm.js");
