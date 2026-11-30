// A farm that never stalls (web/js/game/farmloop.js; the owner, 2026-11-28: option 2, plot plans; when the barn is full,
// sell the common crops; seeds topped up with glow, on unless switched off). Before: in long card sessions 60-75% of the
// cards did nothing on the farm once the tray ran dry or the barn filled.
import { test } from "node:test";
import assert from "node:assert/strict";
import { BARN_RULES, canHarvest, canTopUp, keepPlan, loopOf, makeRoom, planOf, plantFor, roomPlan, seedFor, setLoop, setPlan, wanted } from "../../web/js/game/farmloop.js";
import { BARN_CAP, CROPS, barnCap, barnCount, cropById, farmOf, grow, harvest, inSeason, plant, plantState, seedPrice, spots, water } from "../../web/js/game/farm.js";
import { ordersToday, sellPrice } from "../../web/js/game/farmuses.js";
import { newGenome } from "../../web/js/game/genome.js";

const day = new Date(2026, 9, 28, 12); // (a Wednesday: summer that week)
const season = CROPS.filter((c) => !c.rare && inSeason(c, day));
const off = CROPS.find((c) => !c.rare && !inSeason(c, day));
function game() {
  const c = newGenome(777, "grove");
  c.growth = 0.5;
  const s = { review: {}, stats: {}, day: { key: "2026-11-18" }, items: {}, roster: [c], active: 0, creature: c, coins: 0, owned: [], decor: [], tags: [] };
  farmOf(s);
  return s;
}
const ripen = (s, key) => { const f = farmOf(s); const p = f.plots[key]; p.m = 99999; };

test("the defaults are the owner's: sell the Commons when the barn is full, top up seeds with glow; plans are kept per plot", () => {
  const s = game();
  const l = loopOf(s);
  assert.equal(l.barn, "sell");
  assert.equal(l.topUp, true);
  assert.deepEqual(BARN_RULES, ["sell", "wait"]);
  setLoop(s, { barn: "wait", topUp: false });
  assert.equal(loopOf(s).barn, "wait");
  assert.equal(loopOf(s).topUp, false);
  setLoop(s, { barn: "nonsense" });
  assert.equal(loopOf(s).barn, "wait", "only a real rule");
  setPlan(s, "0,0", season[0].id);
  assert.equal(planOf(s, "0,0"), season[0]);
  setPlan(s, "0,0", null);
  assert.equal(planOf(s, "0,0"), null);
  farmOf(s).loop.plans["1,1"] = "no_such_crop";
  assert.equal(planOf(s, "1,1"), null, "a plan for a crop that isn't one is dropped");
});

test("each plot remembers what grows there (the owner: \"each plot remembers what to replant\"), unless \"any seed\" was chosen", () => {
  const s = game();
  const [a, b] = season;
  farmOf(s).seeds = { [a.id]: 2, [b.id]: 2 };
  assert.equal(plant(s, "0,0", a.id, day), "", "planted by hand, before the farm loop knew it");
  assert.equal(planOf(s, "0,0"), a, "it remembers what grows there");
  ripen(s, "0,0");
  keepPlan(s, "0,0");
  assert.equal(typeof harvest(s, "0,0", () => 0.5, day), "object");
  assert.equal(planOf(s, "0,0"), a, "after the harvest too: the next card replants it");
  assert.deepEqual(seedFor(s, { glow: 0 }, "0,0", b.id, day), { crop: a, buy: false, why: "plan" });
  setPlan(s, "0,0", null); // ("Any seed", chosen)
  assert.equal(planOf(s, "0,0"), null);
  assert.equal(plant(s, "0,0", b.id, day), "");
  assert.equal(planOf(s, "0,0"), null, "a chosen \"any seed\" isn't overwritten by what grows");
  ripen(s, "0,0");
  keepPlan(s, "0,0");
  harvest(s, "0,0", () => 0.5, day);
  assert.equal(planOf(s, "0,0"), null);
});

test("what a card plants: the plot's plan (topped up with glow if need be), else the picked seed, else any seed that can grow there", () => {
  const s = game();
  const glow = { glow: 0 };
  const [a, b, c] = season;
  assert.equal(seedFor(s, glow, "0,0", null, day), null, "nothing to plant");
  farmOf(s).seeds = { [b.id]: 1, [c.id]: 3, [off.id]: 5 };
  assert.deepEqual(seedFor(s, glow, "0,0", b.id, day), { crop: b, buy: false, why: "picked" });
  assert.deepEqual(seedFor(s, glow, "0,0", null, day), { crop: c, buy: false, why: "tray" }, "the commonest seed that grows now (never out of season)");
  setPlan(s, "0,0", a.id);
  assert.deepEqual(seedFor(s, glow, "0,0", b.id, day), { crop: b, buy: false, why: "picked" }, "no seed of the plan and no glow: the picked one");
  glow.glow = seedPrice(a);
  assert.equal(canTopUp(s, glow, a, day), true);
  assert.deepEqual(seedFor(s, glow, "0,0", b.id, day), { crop: a, buy: true, why: "plan" }, "the plan's seed, bought");
  setLoop(s, { topUp: false });
  assert.equal(seedFor(s, glow, "0,0", b.id, day).crop, b, "topping up off: not bought");
  setLoop(s, { topUp: true });
  // planted: the seed bought with the glow, the plot remembers it
  assert.equal(plantFor(s, glow, "0,0", seedFor(s, glow, "0,0", b.id, day), day), "");
  assert.equal(glow.glow, 0);
  assert.equal(farmOf(s).plots["0,0"].crop, a.id);
  assert.equal(planOf(s, "0,0"), a);
  // a plan for a crop out of season: never bought (the seed stand doesn't sell it), the tray's seeds go in meanwhile
  setPlan(s, "1,0", off.id);
  glow.glow = 9999;
  assert.equal(canTopUp(s, glow, off, day), false);
  assert.notEqual(seedFor(s, glow, "1,0", null, day).crop, off);
});

test("the barn full: just enough Commons sold at the fruit stall's price to fit the harvest, never what the orders or the festival want", () => {
  const s = game();
  const glow = { glow: 0 };
  const f = farmOf(s);
  const cap = barnCap(s);
  assert.equal(cap, BARN_CAP[0]);
  const crop = season[0];
  const want = ordersToday(s, day).filter((o) => !o.done);
  // fill the barn: a pile of one Common crop, what today's first order wants, and a rare one
  const spare = season.find((c) => !want.some((o) => o.crop.id === c.id));
  const kept = want[0] ? want[0].crop : null;
  f.barn = { [`${spare.id}:0`]: cap - 20 - 5 };
  if (kept) f.barn[`${kept.id}:0`] = 20;
  f.barn[`${spare.id}:2`] = 5;
  assert.equal(barnCount(s), cap);
  assert.deepEqual(wanted(s, day)[kept ? kept.id : spare.id] !== undefined || !kept, true);
  const plan = roomPlan(s, crop, day);
  assert.ok(plan && plan.length, "the Commons can make room");
  assert.ok(plan.every((p) => p.key.endsWith(":0")), "only Commons");
  if (kept) assert.ok(!plan.some((p) => p.crop.id === kept.id) || f.barn[`${kept.id}:0`] - plan.find((p) => p.crop.id === kept.id).n >= wanted(s, day)[kept.id], "what the order wants stays");
  assert.equal(plan.reduce((n, p) => n + p.n, 0), crop.give[1], "just enough for its biggest harvest");
  assert.equal(canHarvest(s, crop, day), true);
  const r = makeRoom(s, glow, crop, day);
  assert.equal(r.glow, plan.reduce((g, p) => g + sellPrice(p.crop, 0) * p.n, 0));
  assert.equal(glow.glow, r.glow);
  assert.ok(barnCount(s) + crop.give[1] <= cap);
  assert.equal(f.barn[`${spare.id}:2`], 5, "the rare ones are never sold");
  // "wait": nothing is sold, the crop waits
  const s2 = game();
  farmOf(s2).barn = { [`${spare.id}:0`]: barnCap(s2) };
  setLoop(s2, { barn: "wait" });
  assert.equal(canHarvest(s2, crop, day), false);
  assert.equal(makeRoom(s2, { glow: 0 }, crop, day), null);
  // only rare ones and wanted ones in a full barn: it waits
  const s3 = game();
  farmOf(s3).barn = { [`${spare.id}:1`]: barnCap(s3) };
  assert.equal(roomPlan(s3, crop, day), null);
  assert.equal(canHarvest(s3, crop, day), false);
});

/** The cards' job, as the farm page picks it (farmpage.js nextJob, nearest aside): harvest (room made if the rule
 * allows), else water a thirsty plant, else plant an empty plot, else water the plant nearest ripe. */
function cardJob(s, glow, picked, now, loop = true) {
  const keys = spots(s).map((p) => p.key);
  const all = keys.map((k) => [k, plantState(s, k, now)]);
  const ripe = all.filter(([, st]) => st && st.ripe);
  for (const [k, st] of ripe) {
    if (loop ? canHarvest(s, st.crop, now) : barnCount(s) < barnCap(s)) {
      if (loop) { makeRoom(s, glow, st.crop, now); keepPlan(s, k); }
      return typeof harvest(s, k, () => 0.5, now) === "object";
    }
  }
  const dry = all.filter(([, st]) => st && st.thirsty);
  if (dry.length) return typeof water(s, dry[0][0], true, now) === "object";
  for (const [k, st] of all) {
    if (st) continue;
    const choice = loop ? seedFor(s, glow, k, picked, now) : (farmOf(s).seeds[picked] > 0 ? { crop: cropById(picked), buy: false } : null);
    if (choice) return (loop ? plantFor(s, glow, k, choice, now) : plant(s, k, choice.crop.id, now)) === "";
  }
  const growing = all.filter(([, st]) => st && st.growing);
  if (growing.length) return typeof water(s, growing[0][0], true, now) === "object";
  return false;
}

test("long card sessions: before, most cards did nothing once the tray ran dry or the barn filled; now every card has a job", () => {
  const tomato = cropById("tomato");
  assert.ok(inSeason(tomato, day));
  const run = (loop, glow0, seeds, cards) => {
    const s = game();
    const glow = { glow: glow0 };
    farmOf(s).seeds = { tomato: seeds };
    let idle = 0;
    for (let i = 0; i < cards; i++) {
      const now = new Date(day.getTime() + i * 60000);
      grow(s, 1, now);
      if (!cardJob(s, glow, "tomato", now, loop)) idle++;
    }
    return { idle, s, glow };
  };
  // (the design notes' measurements: a 3 x 3 field with 9 tomato seeds, 300 cards; with 40 seeds and the barn of 80, 600)
  const dry = [run(false, 1000, 9, 300), run(true, 1000, 9, 300)];
  assert.ok(dry[0].idle > 200, `the tray ran dry: ${dry[0].idle} of 300 cards did nothing before`);
  assert.equal(dry[1].idle, 0, `now: ${dry[1].idle} of 300`);
  assert.equal(Object.keys(farmOf(dry[1].s).plots).length, 9, "every plot growing at the end");
  assert.ok(dry[1].glow.glow > 0, "topping up spent glow, never below nothing");
  const full = [run(false, 0, 40, 600), run(true, 0, 40, 600)];
  assert.ok(full[0].idle > 300, `the barn filled: ${full[0].idle} of 600 cards did nothing before`);
  assert.equal(full[1].idle, 0, `now: ${full[1].idle} of 600 (the Commons sold make room, and their glow buys the seeds)`);
  assert.ok(full[1].glow.glow > 0);
});

test("released (the owner: \"I want everything to go out\"), behind its own switch; the farm page's cards and cards use it", async () => {
  const { PROTOTYPES } = await import("../../web/js/prototype.js");
  assert.equal(PROTOTYPES.farm_loop.released, true);
  const { readFileSync } = await import("node:fs");
  const src = (f) => readFileSync(new URL(`../../web/js/game/${f}`, import.meta.url), "utf8");
  const page = src("farmpage.js");
  assert.match(page, /const loopOn = \(\) => feature\("farm_loop"\);/);
  assert.match(page, /loopOn\(\) \? canHarvest\(game, s\.crop\) : barnCount\(game\) < barnCap\(game\)/, "a full barn makes room only with the loop");
  assert.match(page, /if \(loopOn\(\)\) keepPlan\(game, job\.key\);/);
  assert.match(page, /plantFor\(game, garden\(game\), job\.key, job\.choice\)/);
  const ui = src("farm-ui.js");
  assert.match(ui, /export function openPlotPlan\(key/);
  assert.match(ui, /block\("When the barn is full"\)/);
  assert.match(ui, /feature\("farm_loop"\) \? block\("Top up seeds with glow"\) : null/);
});

test("the season turns (v0.83.1): every harvested plot's plan out of season and no seeds, a card still plants this season's seed", () => {
  // The owner, 2026-11-30, the Monday autumn came: "Farming is totally broken, it doesn't do anything while I answer
  // cards". All nine plots harvested, each plan a summer crop the stand no longer sells, an empty tray, 34,209 glow:
  // every card said "Everything is tended for now". An old save (from before v0.83) with all four new choices on.
  globalThis.localStorage = { getItem: (k) => (k === "tamkeenPrototype" ? "1" : null), setItem() {}, removeItem() {} };
  try {
    const autumn = new Date(2026, 10, 30, 12);
    const s = game();
    s.farm = { fence: 0, plots: {}, seeds: {}, barn: {}, at: 1, loop: { barn: "sell", topUp: true, plans: {} } }; // (no newer fields)
    const summer = CROPS.filter((c) => c.season === "summer" && !c.rare);
    spots(s).forEach((p, i) => { s.farm.loop.plans[p.key] = summer[i % summer.length].id; });
    const glow = { glow: 34209 };
    for (const p of spots(s)) {
      const ch = seedFor(s, glow, p.key, null, autumn);
      assert.ok(ch && ch.buy && inSeason(ch.crop, autumn) && !ch.crop.rare, `${p.key}: a seed of this season, bought`);
      assert.equal(ch.crop.kind === planOf(s, p.key).kind || !CROPS.some((c) => c.kind === planOf(s, p.key).kind && inSeason(c, autumn) && !c.rare), true, "one of the plan's kind when there is one");
    }
    const ch = seedFor(s, glow, "0,0", null, autumn);
    assert.equal(plantFor(s, glow, "0,0", ch, autumn), "");
    assert.equal(farmOf(s).plots["0,0"].crop, ch.crop.id, "planted");
    assert.equal(glow.glow, 34209 - seedPrice(ch.crop));
    assert.equal(planOf(s, "1,0").season, "summer", "the plan stays for its season");
    // seeds in the tray (his tray after the seed stand: beet x2, mushroom x2, squash): they go in first, nothing bought
    farmOf(s).seeds = { beet: 2, mushroom: 2, squash: 1 };
    assert.deepEqual(seedFor(s, glow, "1,0", "beet", autumn), { crop: cropById("beet"), buy: false, why: "picked" });
    assert.equal(seedFor(s, glow, "2,0", null, autumn).buy, false, "the tray's seeds before buying");
    // topping up switched off: nothing bought, as before
    farmOf(s).seeds = {};
    setLoop(s, { topUp: false });
    assert.equal(seedFor(s, glow, "1,0", null, autumn), null);
    // watering and harvesting still happen
    setLoop(s, { topUp: true });
    assert.equal(plantState(s, "0,0", autumn).thirsty, true);
    assert.equal(typeof water(s, "0,0", true, autumn), "object");
    ripen(s, "0,0");
    assert.equal(plantState(s, "0,0", autumn).ripe, true);
    assert.equal(typeof harvest(s, "0,0", () => 0.5, autumn), "object");
    assert.equal(farmOf(s).plots["0,0"], undefined);
  } finally { delete globalThis.localStorage; }
});
