// The run's ending in the Archive (prototype last_ending): its parts, the words, tapping on and skipping, the save.
import fs from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import * as EN from "../../web/js/game/advending.js";
import * as A from "../../web/js/game/adventure.js";
import * as BM from "../../web/js/game/battlemap.js";
import { AREAS } from "../../web/js/game/advareas.js";
import { bestPiece, laySheet, PIECE } from "../../web/js/game/advending-land.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { furnish } from "../../web/js/game/advending-room.js";
import { rng } from "../../web/js/game/genome.js";

const { wordAt: at } = await import("../../web/js/game/advending-draw.js");
const DT = 1 / 30;
function hall({ on = true, still = false, words = 5, study = true } = {}) {
  const run = { ...A.newRun({ first: "archive" }), words: Array.from({ length: words }, (_, i) => ({ t: `w${i}`, m: `m${i}`, a: "willow" })) };
  const a = AB.newArea({ area: "archive", team: fighters(null, wildTeam(rng(6), 3)), cards: 20, seed: 5, level: 1, run, cardMode: true, bossIdeas: true, places: false });
  a.ends = on; a.stillPicture = still;
  const m = a.inst.mine[a.inst.me], w = a.things.find((t) => t.kind === "waystone"); m.x = w.x; m.y = w.y + 24;
  a.seal = { thing: w.id, kind: "waystone", letters: 0, ...A.newSeal(1, 0) }; AB.sealAnswer(a, { word: { text: "<b>bayt</b>", meaning: "house" } }); a.seal = null;
  for (let i = 0; i < 60; i++) AB.step(a, DT);
  const f = a.foes.find((o) => o.guardian); assert.equal(f.boss, "word_collector"); a.points = -1e9;
  if (on && study) { const x = Math.floor(f.x / 16) - 4, y = Math.floor(f.y / 16) - 5; a.map.props.push(...[-14, -1, 3, 7, 11].map((d) => ({ id: "study_shelf", x: x + d, y, w: 3 }))); furnish(a); assert.equal(a.study.jars.length, 14); }
  return { a, f };
}
const kill = (a, f) => { const ev = []; f.hp = 1; for (let k = 0; k < 20 && !f.leave; k++) AB.hurtFoe(a, f, 999, ev); return ev; };
const play = (a, s) => { const ev = []; for (let k = 0; k < s / DT; k++) ev.push(...AB.step(a, DT)); return ev; };

test("his fall plays in its three parts, every jar bursts, and the area ends won, once", () => {
  const { a, f } = hall(), ev = kill(a, f);
  assert.ok(a.ending && !a.over); assert.deepEqual(ev.filter((e) => /^(foe-down|ending)$/.test(e.kind)).map((e) => e.kind), ["foe-down", "ending"], "the win is told before the ending begins");
  const jars = a.ending.jars.length, total = a.ending.lens.reduce((s, p) => s + p, 0); assert.ok(jars >= 2, `${jars} jars`);
  ev.push(...play(a, total - 0.5)); assert.ok(!a.over); assert.ok(AB.view(a).adv.ending); ev.push(...play(a, 1));
  assert.ok(a.over && a.won); assert.equal(ev.filter((e) => e.kind === "ending-jar").length, jars); assert.equal(ev.filter((e) => e.kind === "end").length, 1); assert.equal(ev.filter((e) => e.kind === "foe-down" && e.guardian).length, 1);
  assert.equal(ev.filter((e) => e.kind === "say" && e.flee).length, 1, "his line, once"); assert.equal(AB.result(a).won, true);
});
test("a tap goes on one part, a held press ends it; no attack or step of the creature gets through", () => {
  const { a, f } = hall({ study: false }); kill(a, f); const m = a.inst.mine[a.inst.me], x = m.x; AB.input(a, { goTo: { x: x + 80, y: m.y } }); play(a, 0.5); assert.equal(m.x, x);
  AB.endingOn(a); assert.equal(EN.PARTS[a.ending.part][0], "bursts"); AB.endingOn(a); assert.ok(a.ending.jars.every((j) => j.burst)); AB.endingOn(a); AB.step(a, DT); assert.ok(a.over && a.won);
  const b = hall(); kill(b.a, b.f); AB.endingOn(b.a, true); assert.ok(b.a.over && b.a.won);
});
test("off, he falls as today", () => { const { a, f } = hall({ on: false }); kill(a, f); assert.ok(!a.ending && a.over && a.won); assert.equal(AB.result(a).words, undefined); });
test("with less movement it is the same ending, its jars open at once", () => { const { a, f } = hall({ still: true }); kill(a, f); play(a, a.ending.lens[0] + 0.3); assert.ok(a.ending.jars.every((j) => j.burst)); play(a, 20); assert.ok(a.over && a.won); });
test("the words answered on the run are kept, clean and once each, and go on to the save", () => {
  const { a } = hall({ words: 2 }); assert.deepEqual(a.run.words.at(-1), { t: "bayt", m: "house", a: "archive" });
  AB.sealAnswer; EN.learned(a, { text: "w0", meaning: "again" }); assert.equal(a.run.words.length, 3); assert.equal(a.run.words.at(-1).m, "again");
  for (let i = 0; i < 90; i++) EN.learned(a, { text: `x${i}`, meaning: "" }); assert.equal(a.run.words.length, EN.RUN_WORDS); assert.equal(EN.flyers(a.run.words).length, EN.MOST_WORDS);
  const run = A.newRun({ first: "willow" }), seed = A.areaSeed(run); A.areaDone(run, { ...AB.result(a), won: true, minutes: 4 }); assert.deepEqual(run.walked, [{ a: "willow", s: seed, m: 4, b: 1 }]);
  const back = A.cleanRun(JSON.parse(JSON.stringify(run))); assert.deepEqual(back.words, run.words); assert.deepEqual(back.walked, run.walked);
});
test("two words never lie over each other; each comes from its own jar, and the jars go quicker and quicker", () => {
  for (const still of [false, true]) {
    const { a, f } = hall({ still, words: 30 }); kill(a, f); const e = a.ending, mid = { x: e.x, y: e.y - 69 }; assert.equal(e.words.length, 12);
    for (let t = 0; t < e.lens[1]; t += 0.05) { const l = e.words.map((w, i) => at(w, i, t, mid, still)).filter((p) => p && p.out >= 1); for (const [i, p] of l.entries()) for (const q of l.slice(i + 1)) assert.ok(Math.abs(p.x - q.x) > 90 || Math.abs(p.y - q.y) >= 33, `${still} ${t.toFixed(2)}: ${JSON.stringify([p, q])}`); }
    for (const w of e.words) assert.ok(e.jars.some((q) => q.x === w.x && q.y === w.y && w.at >= q.at)); const g = e.jars.slice(1).map((q, i) => q.at - e.jars[i].at); assert.ok(g[0] > g.at(-1) * 2); assert.ok(e.jars.at(-1).at < e.tears);
  }
});
test("the blow throws him to the window in one move of the view, wherever he was; your creature comes to stand beside him; light follows the last jar", () => {
  const { a, f } = hall(); f.x += 150; f.y += 120; kill(a, f); const e = a.ending, seen = []; let was = EN.eyeOf(e);
  for (let k = 0; k < (e.lens[0] - 0.1) / DT; k++) { AB.step(a, DT); const q = EN.eyeOf(e); assert.ok(Math.hypot(q.x - was.x, q.y - was.y) < 26, "no jump"); was = q; seen.push(f.x); }
  assert.equal(seen[1], e.from.x, "the blow holds a moment"); assert.ok(seen.some((x) => x < e.from.x - 20 && x > e.x + 20), "he is seen flying"); assert.deepEqual([f.x, f.y], [e.x, e.y]);
  const m = a.inst.mine[a.inst.me]; assert.ok(Math.abs(Math.abs(m.x - e.x) - 54) < 10 && Math.abs(m.y - e.y) < 12, `${m.x - e.x} ${m.y - e.y}`);
  play(a, e.lens[1] - 0.3); assert.equal(e.part, 1); assert.ok(e.sun > 0.9 && e.torn === 1 && e.jars.every((j) => j.burst)); assert.equal(AB.view(a).adv.study.jars.length, 14);
});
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
  assert.deepEqual(stormPose({ left: 900, since: 700 }), { strip: "body_hold", i: 2 }); assert.notEqual(stormPose({ left: 900, since: 500 }).i, stormPose({ left: 700, since: 700 }).i, "never frozen"); assert.deepEqual(stormPose({ past: 0 }), { strip: "body_strike", i: 0 }); assert.equal(stormPose({ past: 900, now: 330 }).strip, "body_idle"); assert.equal(stormPose({ opens: 0 }).i, 0); assert.equal(stormPose({ opens: 0 }, true).i, 7);
});

test("no road, sealed ones included, goes on from the Archive: the ending is always the run's end", async () => {
  const AR = await import("../../web/js/game/advareas.js"); let k = 0; const rand = () => (k = (k + 0.37) % 1);
  for (let i = 0; i < 300; i++) for (const loop of [0, 2]) { const d = AR.doorsFor({ ...A.newRun({ first: "archive" }), tier: 5, loop, cleared: 4, portal: i % 2 ? "market" : null }, rand, {}); assert.deepEqual([d.doors.length, d.sealed], [0, null]); }
});

test("what whirls round him: one clock no move sets back, taking part, fewer on a slow phone, still with reduced motion", async () => {
  const W = await import("../../web/js/game/advstorm-draw.js"), st = W.begin(), run = (is, ms, each = 16) => { for (let t = 0; t < ms; t += each) { const was = st.turn; W.step(st, { is }, (st.last ?? 0) + each); assert.ok(st.turn >= was); } };
  assert.ok(W.MANY >= 14 && W.MANY <= 20); run("swirl", 1000); const wide = () => Math.max(...W.PIECES.map((p) => Math.abs(W.placeOf(p, st, { is: "swirl" }).x)));
  const far = wide(), spin = st.spin; run("rush", 900); assert.ok(st.spin > spin * 1.8); run("flung", 260); assert.ok(st.wide > 1.4 && wide() > far); run("swirl", 2500); assert.ok(st.wide < 1.05, "drawn back");
  const p = W.PIECES[0], a = W.placeOf(p, st, { is: "swirl" }); run("rush", 16); const b = W.placeOf(p, st, { is: "rush" }); assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 8, "no jump");
  run("over", 4000); for (const q of W.PIECES) { const l = W.placeOf(q, st, { is: "over" }); assert.ok(l.lies && Math.abs(l.x) >= 20 && Math.abs(l.y) < 12, `${q.i} ${l.x} ${l.y}`); }
  assert.equal(st.few, false); run("swirl", 5000, 45); assert.equal(st.few, true);
  const s2 = W.begin(); W.step(s2, { is: "rush" }, 1, true); W.step(s2, { is: "rush" }, 900, true); assert.equal(s2.turn, 0);
  assert.equal(W.moodOf({ show: { tale: "opens", t: 0.3 } }).is, "gather"); assert.equal(W.moodOf({ act: { kind: "attack", t: 0.1, warnEnd: 0.5 } }).is, "rush");
});

test("in his last form a trick is soon on offer, and again after each: he can only be stunned once a word went home", () => {
  for (const [dx, dy] of [[60, 30], [-120, 10], [20, 60]]) {
    const { a, f } = hall(); a.forms = true; for (const m of a.inst.mine) { m.max = 1e6; m.hp = 1e6; } const m = a.inst.mine[a.inst.me];
    for (const share of [0.6, 0.3]) { f.hp = f.max * share; for (let k = 0; k < 20 / DT && f.stage < (share > 0.5 ? 1 : 2); k++) AB.step(a, DT); }
    assert.equal(f.stage, 2); let since = 0, most = 0, first = null, n = 0, had = false;
    for (let k = 0; k < 60 / DT; k++) { AB.step(a, DT); m.x = f.x + dx; m.y = f.y + dy; const t = !!f.adv.trick; if (t && !had) { n++; first ??= k * DT; } had = t; since = t ? 0 : since + DT; most = Math.max(most, since); }
    console.log(`last form, you at ${dx},${dy}: first trick after ${first?.toFixed(1)} s, longest without one ${most.toFixed(1)} s, ${n} in a minute`);
    assert.ok(first != null && first < 8 && most < 8, `${first} ${most}`);
  }
});

test("every flying piece has a picture that is really in its strip, flying and lying, and all four pages are used", async () => {
  const W = await import("../../web/js/game/advstorm-draw.js"), fs = await import("node:fs"), kinds = new Set();
  const wide = (f) => fs.readFileSync(new URL(`../../web/game-art/${f}`, import.meta.url)).readUInt32BE(16);
  for (const p of [...W.PIECES, ...W.rainAt(9).map((q) => q.p), ...W.trailAt(9, { x: 0, y: 0 }, { x: 50, y: 0 }, 1).map((q) => q.p)]) for (const lies of [false, true]) for (let ms = 0; ms < 4000; ms += 50) { const [a, i] = W.pictureOf(p, ms, lies); assert.ok(Number.isInteger(i) && i >= 0 && (i + 1) * a.size <= wide(a.file), `${p.kind} ${i}`); if (p.kind === "page" && !lies) kinds.add(i < 6 ? 0 : i < 14 ? 1 : i < 22 ? 2 : 3); }
  assert.equal(kinds.size, 4);
});

test("he comes apart slowly enough to be seen: each picture has its time, the last of him well after two seconds", () => {
  const cell = (t) => Math.min(7, Math.floor((EN.fallShare(t) / 0.75) * 8)); for (let i = 0; i < 8; i++) assert.equal(cell(EN.COLLAPSE[i] + 0.01), i);
  assert.ok(EN.COLLAPSE[5] >= 2.4 && EN.BLOW.over > EN.COLLAPSE[7]); for (let i = 1; i < 8; i++) assert.ok(EN.COLLAPSE[i] - EN.COLLAPSE[i - 1] > 0.29);
});

test("the win is paid once: the way home's end card says the hall's pay, and the fight's screen never comes back", () => {
  const read = (f) => fs.readFileSync(new URL(`../../web/js/game/${f}`, import.meta.url), "utf8"), live = read("livebattle-ui.js"), ui = read("adventure-ui.js");
  assert.match(live, /const paid = NET && NET\.paid;/); assert.match(live, /const pay = paid \|\| finishBattle\(/); assert.match(live, /NET\.through && NET\.through\(pay\)/);
  assert.match(ui, /homeReady\.go = true; homeReady\.pay = pay;/); assert.match(ui, /net\.paid = ready\.pay \|\| \{ xp: 0, coins: 0/);
  assert.match(ui, /stays: \(\) => !!a\.home/); assert.match(read("advending-ui.js"), /end-on > \.lb > \.lb-end:not\(\[hidden\]\) \{ visibility: visible !important; \}/);
});
