// A full barn beside the cards (the owner, 2026-12-09: "farming is doing nothing here when I answer"). Every plot was
// ripe and the barn held 82 of 80 with no Common crops to sell, so the ripe crops had to wait (farm.js harvest), nothing
// was thirsty and no plot was free: nextJob found no job, the creature stood still and the bar said "Everything is
// tended for now". Now the waiting crops are the job: the creature goes to one and the bar says the barn is full and how
// to make room.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { canHarvest } from "../../web/js/game/farmloop.js";
import { CROPS, barnCap, barnCount, farmOf, harvest, needOf, plantState, spots } from "../../web/js/game/farm.js";
import { newGenome } from "../../web/js/game/genome.js";

const read = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
function fullFarm() {
  const c = newGenome(777, "grove");
  const s = { review: {}, stats: {}, day: { key: "2026-12-09" }, items: {}, roster: [c], active: 0, creature: c, coins: 0, owned: [], decor: [], tags: [] };
  const f = farmOf(s);
  const carrot = CROPS.find((x) => x.id === "carrot");
  for (const sp of spots(s)) { const k = sp.key || sp; f.plots[k] = { crop: carrot.id, m: needOf(carrot), last: 0, lastWater: 0 }; }
  f.barn = { "radish:1": 82 }; // (Uncommon: nothing the "sell the Commons" rule may sell)
  return s;
}

test("the owner's farm: every plot ripe, the barn full and nothing it may sell, so every crop waits", () => {
  const s = fullFarm();
  assert.ok(barnCount(s) >= barnCap(s), "the barn is full");
  const keys = Object.keys(farmOf(s).plots);
  assert.ok(keys.length > 0 && keys.every((k) => plantState(s, k).ripe), "every plot is ripe");
  assert.equal(canHarvest(s, CROPS.find((x) => x.id === "carrot")), false, "no room can be made");
  assert.match(String(harvest(s, keys[0])), /barn is full/, "the crop waits");
  assert.ok(keys.every((k) => !plantState(s, k).thirsty), "nothing to water: a ripe crop is never thirsty");
});

test("beside the cards a crop waiting for the barn is still a job: the creature goes to it and the bar says why", () => {
  const src = read("web/js/game/farmpage.js");
  const job = src.slice(src.indexOf("  function nextJob() {"), src.indexOf("\n  }\n", src.indexOf("  function nextJob() {")));
  assert.match(job, /kind: "wait"/, "nextJob falls back to a waiting ripe crop before giving up");
  assert.ok(job.indexOf('kind: "wait"') > job.indexOf("waterNext()"), "only when there is nothing else to do");
  const walk = src.slice(src.indexOf("  function reviewWalk() {"), src.indexOf("  async function reviewTend("));
  assert.match(walk, /job\.kind === "wait"\) return barnFull\(\)/, "turning a card says the barn is full");
  const tend = src.slice(src.indexOf("  async function reviewTend("), src.indexOf("  async function againLook("));
  assert.match(tend, /if \(job\.kind === "wait"\) \{[^}]*walkTo|walkTo\(job\.key\);\s*\n\s*if \(job\.kind === "wait"\)/, "an answer walks the creature there");
  assert.match(tend, /job\.kind === "wait"\) \{[^\n]*return \{ text: barnFull\(\)/, "and says why, never \"Everything is tended\"");
  assert.match(src, /t\("The barn is full \(\{0\} of \{1\}\): ripe crops wait\."/, "short enough for the bar");
  assert.match(src, /toast\((?:inGame \? t\("The barn is full, so ripe crops wait\. Tap Sell at the top to make room, or build a bigger barn\."\) : )?t\("The barn is full, so ripe crops wait\. Sell or use some in the barn \(the basket at the top\), or build a bigger barn\."\)\)/, "and how to make room, once a visit (with farm_in_game, the Sell button at the top)");
});
