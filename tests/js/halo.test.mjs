// The freed letters for the creature that beat the Word Collector (web/js/game/halo.js), and the clear screen's words (clearscreen.js).
import "./fixtures/before-new-year.mjs"; // (the letters: what a creature wears with reward_skin off)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as H from "../../web/js/game/halo.js";
import { describe, newGenome, beastOf } from "../../web/js/game/genome.js";
import { BEASTS } from "../../web/js/game/beasts.js";
import { releaseRecord } from "../../web/js/game/talents.js";

const grown = (seed, more = {}) => ({ ...newGenome(seed, "ember"), growth: 0.8, equipped: {}, ...more });
const read = (f) => readFileSync(new URL(`../../web/js/game/${f}`, import.meta.url), "utf8");

test("only a creature that beat him has the letters, each its own, and the first win's time stays", () => {
  const a = grown(1), b = grown(2), egg = { ...newGenome(3, "tide"), growth: 0 };
  assert.equal(H.wearHalo(a, "ar"), false);
  assert.equal(H.haloOf({ halo: "ar" }), "");
  assert.deepEqual(H.winHalo([a, egg], 5000), [a]);
  assert.equal(a.cw, 5); assert.ok(!H.hasHalo(b) && !H.hasHalo(egg));
  assert.deepEqual(H.winHalo([a, b], 9000), [b]);
  assert.equal(a.cw, 5, "a second win changes nothing");
  assert.equal(H.haloOf(a), "", "won, not put on by itself");
  assert.ok(H.wearHalo(a, "ar")); assert.equal(H.haloOf(a), "ar");
  assert.equal(H.wearHalo(a, "<b>"), false); assert.equal(H.haloOf(a), "ar");
  assert.ok(H.wearHalo(a, "")); assert.equal(H.haloOf(a), "");
});

test("they stay as the creature grows, and its look carries them", () => {
  const c = grown(4); H.winHalo([c]); H.wearHalo(c, "ja");
  for (const growth of [0.3, 0.6, 1]) assert.equal(describe({ ...c, growth }).halo, "ja");
  assert.equal(describe(grown(5)).halo, undefined);
  assert.equal(describe({ ...grown(5), halo: "ja" }).halo, undefined, "not won: not drawn");
});

test("friends get them as one more thing it wears, and what comes back is checked", () => {
  const c = grown(6, { equipped: { hat: "hat/cap" } }); H.winHalo([c]);
  assert.deepEqual(H.sharedWear(c), { hat: "hat/cap" });
  H.wearHalo(c, "ar");
  const sent = H.sharedWear(c);
  assert.deepEqual(sent, { hat: "hat/cap", letters: "letters/ar" });
  assert.deepEqual(c.equipped, { hat: "hat/cap" }, "the save itself has no such thing");
  for (const [k, v] of Object.entries(sent)) assert.ok(/^[a-z_]{1,20}$/.test(k) && /^[a-z0-9_/-]{1,60}$/.test(v), "the server's check of a shared creature"); 
  assert.equal(H.sharedHalo(sent), "ar");
  for (const bad of [null, 3, {}, { letters: "ar" }, { letters: "letters/<b>" }, { letters: ["letters/ar"] }, Object.create({ letters: "letters/ar" })]) assert.equal(H.sharedHalo(bad), "");
});

test("the kinds that have won are counted once each, those that left too", () => {
  const a = grown(1, { cw: 5 }), twin = { ...a, growth: 0.5 }, c = grown(9, { type: "stone" });
  assert.equal(H.winners({ roster: [a, twin, c] }, BEASTS.length).won, 1);
  const gone = { seed: 9, type: "stone", ...releaseRecord({ ...c, cw: 7 }) };
  assert.equal(gone.cw, 7); assert.notEqual(beastOf(gone).id, beastOf(a).id);
  assert.deepEqual(H.winners({ roster: [a], idle: { released: [gone] } }, BEASTS.length), { won: 2, of: 18 });
  assert.deepEqual(H.winners(null, 18), { won: 0, of: 18 });
});

test("seven letters in every learned language, going round without leaving the picture", () => {
  for (const [lang, l] of Object.entries(H.LETTERS)) assert.equal(new Set(l).size, 7, lang);
  assert.equal(H.lettersOf("xx").length, 7);
  for (let now = 0; now < 12000; now += 700) {
    const at = H.haloAt([4, 6, 84, 86], 88, now);
    assert.equal(at.length, 7); assert.ok(at.some((p) => p.front) && at.some((p) => !p.front));
    for (const p of at) assert.ok(Math.abs(p.x) <= 44 && p.y <= 0 && p.y >= -88, `${p.x},${p.y}`);
  }
  assert.deepEqual(H.haloAt([4, 6, 84, 86], 88, 0, { still: true }), H.haloAt([4, 6, 84, 86], 88, 5000, { still: true }), "less movement: they stand still");
});

test("they are in the save at his last blow, before any scene or card", () => {
  const src = read("adventure-ui.js"), won = src.indexOf("winHalo(teamHere(seeds)); saveGame();");
  assert.ok(won > 0 && won < src.indexOf("if (hud) hud.events(events)"), "the battle's events save it as they come in");
  assert.ok(/if \(lines && won && run && run\.won && run\.area === "archive" && feature\("run_end"\)\) cleared\(/.test(src));
});

test("one coin is one coin", () => {
  for (const f of ["livebattle-ui.js", "clearscreen.js"]) assert.ok(!/coins\} coins/.test(read(f)), f);
  assert.ok(/n === 1 \? t\("1 coin"\)/.test(read("clearscreen.js")));
});
