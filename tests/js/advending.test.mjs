// The run's ending in the Archive (prototype last_ending): its parts, the words, tapping on and skipping, the save.
import test from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import * as EN from "../../web/js/game/advending.js";
import * as A from "../../web/js/game/adventure.js";
import * as BM from "../../web/js/game/battlemap.js";
import { AREAS } from "../../web/js/game/advareas.js";
import { bestPiece, laySheet, PIECE } from "../../web/js/game/advending-land.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";

const DT = 1 / 30;
function hall({ on = true, still = false, words = 5 } = {}) {
  const run = { ...A.newRun({ first: "archive" }), words: Array.from({ length: words }, (_, i) => ({ t: `w${i}`, m: `m${i}`, a: "willow" })) };
  const a = AB.newArea({ area: "archive", team: fighters(null, wildTeam(rng(6), 3)), cards: 20, seed: 5, level: 1, run, cardMode: true, bossIdeas: true, places: false });
  a.ends = on; a.stillPicture = still;
  const m = a.inst.mine[a.inst.me], w = a.things.find((t) => t.kind === "waystone"); m.x = w.x; m.y = w.y + 24;
  a.seal = { thing: w.id, kind: "waystone", letters: 0, ...A.newSeal(1, 0) }; AB.sealAnswer(a, { word: { text: "<b>bayt</b>", meaning: "house" } }); a.seal = null;
  for (let i = 0; i < 60; i++) AB.step(a, DT);
  const f = a.foes.find((o) => o.guardian); assert.equal(f.boss, "word_collector"); a.points = -1e9;
  return { a, f };
}
const kill = (a, f) => { const ev = []; f.hp = 1; for (let k = 0; k < 20 && !f.leave; k++) AB.hurtFoe(a, f, 999, ev); return ev; };
const play = (a, s) => { const ev = []; for (let k = 0; k < s / DT; k++) ev.push(...AB.step(a, DT)); return ev; };

test("his fall plays in its three parts, every jar bursts, and the area ends won, once", () => {
  const { a, f } = hall(), ev = kill(a, f);
  assert.ok(a.ending && !a.over); assert.deepEqual(ev.filter((e) => /^(foe-down|ending)$/.test(e.kind)).map((e) => e.kind), ["foe-down", "ending"], "the win is told before the ending begins");
  const jars = a.ending.jars.length, total = EN.PARTS.reduce((s, p) => s + p[1], 0); assert.ok(jars >= 2, `${jars} jars`);
  ev.push(...play(a, total - 0.5)); assert.ok(!a.over); assert.ok(AB.view(a).adv.ending); ev.push(...play(a, 1));
  assert.ok(a.over && a.won); assert.equal(ev.filter((e) => e.kind === "ending-jar").length, jars); assert.equal(ev.filter((e) => e.kind === "end").length, 1); assert.equal(ev.filter((e) => e.kind === "foe-down" && e.guardian).length, 1);
  assert.equal(ev.filter((e) => e.kind === "say" && e.flee).length, 1, "his line, once"); assert.equal(AB.result(a).won, true);
});
test("a tap goes on one part, a held press ends it; no attack or step of the creature gets through", () => {
  const { a, f } = hall(); kill(a, f); const m = a.inst.mine[a.inst.me], x = m.x; AB.input(a, { goTo: { x: x + 80, y: m.y } }); play(a, 0.5); assert.equal(m.x, x);
  AB.endingOn(a); assert.equal(EN.PARTS[a.ending.part][0], "bursts"); AB.endingOn(a); assert.ok(a.ending.jars.every((j) => j.burst)); AB.endingOn(a); AB.step(a, DT); assert.ok(a.over && a.won);
  const b = hall(); kill(b.a, b.f); AB.endingOn(b.a, true); assert.ok(b.a.over && b.a.won);
});
test("off, he falls as today", () => { const { a, f } = hall({ on: false }); kill(a, f); assert.ok(!a.ending && a.over && a.won); assert.equal(AB.result(a).words, undefined); });
test("with less movement it is the same ending, its jars open at once", () => { const { a, f } = hall({ still: true }); kill(a, f); play(a, EN.PARTS[0][1] + 0.3); assert.ok(a.ending.jars.every((j) => j.burst)); play(a, 13); assert.ok(a.over && a.won); });
test("the words answered on the run are kept, clean and once each, and go on to the save", () => {
  const { a } = hall({ words: 2 }); assert.deepEqual(a.run.words.at(-1), { t: "bayt", m: "house", a: "archive" });
  AB.sealAnswer; EN.learned(a, { text: "w0", meaning: "again" }); assert.equal(a.run.words.length, 3); assert.equal(a.run.words.at(-1).m, "again");
  for (let i = 0; i < 90; i++) EN.learned(a, { text: `x${i}`, meaning: "" }); assert.equal(a.run.words.length, EN.RUN_WORDS); assert.equal(EN.flyers(a.run.words).length, EN.MOST_WORDS);
  const run = A.newRun({ first: "willow" }), seed = A.areaSeed(run); A.areaDone(run, { ...AB.result(a), won: true, minutes: 4 }); assert.deepEqual(run.walked, [{ a: "willow", s: seed, m: 4, b: 1 }]);
  const back = A.cleanRun(JSON.parse(JSON.stringify(run))); assert.deepEqual(back.words, run.words); assert.deepEqual(back.walked, run.walked);
});
test("two words never lie over each other", () => {
  for (const still of [false, true]) for (let t = 0; t < 8; t += 0.05) { const l = Array.from({ length: 12 }, (_, i) => at(i, t, still)).filter(Boolean); for (const [i, p] of l.entries()) for (const q of l.slice(i + 1)) assert.ok(Math.abs(p.x - q.x) > 90 || Math.abs(p.y - q.y) >= 33, `${still} ${t.toFixed(2)}: ${JSON.stringify([p, q])}`); }
});
const { wordAt: at } = await import("../../web/js/game/advending-draw.js");
test("a piece of every area can be cut out and laid by day, its middle clear", () => {
  const P = Object.keys(AREAS).map((area) => { const map = AB.newArea({ area, team: fighters(null, wildTeam(rng(6), 3)), cards: 20, seed: 7, run: A.newRun({ first: area }), levelArt: true, high: true, jump: true, floors: true }).map; return { map, at: bestPiece(map, BM) }; });
  const s = laySheet(P, P[0].map, BM); assert.equal(s.tiles.length, PIECE.cols * PIECE.rows * P.length); assert.equal(s.light, "day"); assert.ok(s.tiles.every(Boolean));
  for (const [i, v] of s.views.entries()) assert.ok(BM.canStand(s, v.stand.x, v.stand.y, { type: "stone" }), `${Object.keys(AREAS)[i]}: the middle`);
});

test("the Word Collector changes shape at two thirds and at one third, with a pause; in the last act he goes round and his middle is the safe place", () => {
  const { a, f } = hall(); a.forms = true; for (const m of a.inst.mine) { m.max = 1e6; m.hp = 1e6; } const forms = [], seen = new Set(), m = a.inst.mine[a.inst.me]; let far = 0, calm = 0;
  for (const share of [0.6, 0.3]) {
    f.hp = f.max * share; let at = null;
    for (let k = 0; k < 12 / DT; k++) { const ev = AB.step(a, DT); for (const e of ev) if (e.kind === "boss-form") { forms.push(e.form); at = a.inst.time; } if (at != null && a.inst.time - at < 2.4) assert.ok(!a.zones.some((z) => z.foe === f.id && !z.landed), "nothing is on the way while he changes"); }
  }
  assert.deepEqual(forms, [1, 2]); assert.equal(f.stage, 2);
  for (let k = 0; k < 60 / DT; k++) { AB.step(a, DT); m.x = f.x + 60; m.y = f.y + 30; seen.add(`${Math.round(f.x / 24)},${Math.round(f.y / 24)}`); for (const z of a.zones) if (z.move === "coll_storm" && !z.landed) { calm++; assert.ok(Math.hypot(z.x - f.x, z.y - f.y) < 12, "its middle is on him"); assert.equal(z.r, 44); } far = Math.max(far, Math.hypot(f.x - f.home.x, f.y - f.home.y)); }
  assert.ok(calm > 0, "the storm closes in"); assert.ok(seen.size >= 5, `${seen.size} places`); assert.ok(far > 30 && far < 150, `${far}`);
});

const HM = await import("../../web/js/game/advending-home.js");
test("the way home: the areas where a boss fell and the longest was spent, each with a word answered there, then the village; it ends by itself", () => {
  const run = { ...A.newRun({ first: "willow" }), walked: [{ a: "willow", s: 1, m: 3, b: 1 }, { a: "market", s: 2, m: 9, b: 0 }, { a: "ember", s: 3, m: 5, b: 1 }, { a: "storm", s: 4, m: 8, b: 1 }, { a: "archive", s: 5, m: 9, b: 1 }],
    words: [{ t: "a", m: "1", a: "willow" }, { t: "b", m: "2", a: "storm" }, { t: "c", m: "3", a: "archive" }] };
  const z = HM.zonesOf(run); assert.deepEqual(z.map((q) => [q.area, q.seed, q.word.t]), [["willow", 1, "a"], ["ember", 3, "c"], ["storm", 4, "b"]]); assert.deepEqual(HM.zonesOf({}), []);
  for (const still of [false, true]) for (const zones of [z, []]) {
    const cut = zones.map((q) => { const map = AB.newArea({ area: q.area, team: fighters(null, wildTeam(rng(6), 3)), cards: 1, seed: q.seed, run: A.newRun({ first: q.area }) }).map; return { map, at: bestPiece(map, BM) }; }), village = BM.generateMap(9, { theme: "village" });
    const map = laySheet([...cut, { map: village, at: bestPiece(village, BM) }], village, BM), a = AB.newArea({ area: "willow", team: fighters(null, wildTeam(rng(6), 3)), cards: 1, seed: 5, run: A.newRun({ first: "willow" }), map, cardMode: true, home: { zones, still } });
    assert.ok(a.home.folk.length >= 3, `${a.home.folk.length} Muffles`); const ev = play(a, zones.length * HM.HOME_S.zone + HM.HOME_S.home - 0.3); assert.ok(!a.over); assert.equal(ev.filter((e) => e.kind === "home-word").length, zones.length);
    const m = a.inst.mine[a.inst.me]; assert.ok(Math.hypot(m.x - a.home.to.x, m.y - a.home.to.y) < 6, "home"); ev.push(...play(a, 0.6)); assert.ok(a.over && a.won); assert.equal(ev.filter((e) => e.kind === "home-glad").length, 1);
  }
});

test("the final form's strips are in, and each moment has its picture", async () => {
  const { STRIPS, stormPose } = await import("../../web/js/game/bossstrips.js"), fs = await import("node:fs"), S = STRIPS.collector_storm;
  for (const [n, [k]] of Object.entries(S.s)) { const b = fs.readFileSync(new URL(`../../web/game-art/${S.dir}${n}.png`, import.meta.url)); assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20)], [k * S.w, S.h], n); }
  assert.deepEqual(stormPose({ left: 900, since: 700 }), { strip: "attack", i: 3 }); assert.deepEqual(stormPose({ past: 0 }), { strip: "attack", i: 4 }); assert.equal(stormPose({ past: 900, now: 330 }).strip, "idle"); assert.equal(stormPose({ opens: 0 }).i, 0); assert.equal(stormPose({ opens: 0 }, true).i, 7);
});
