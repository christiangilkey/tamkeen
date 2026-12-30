// When the arrow and the light on a boss's thing are seen, and at what (prototype boss_hints; bosshints-arrow.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { ARROW, arrowTimes } from "../../web/js/game/bosshints-arrow.js";
import { HINTS } from "../../web/js/game/bosshints.js";
import { AREA, blows, open, play } from "./bosshints-kit.mjs";

const H = 1 / 30, run = (A, s, can = true, stopped = false) => { let seen = 0; for (let t = 0; t < s - 1e-9; t += H) { A.step(H, can, stopped); if (A.see > 0) seen += H; } return seen; };
const brief = (s) => assert.ok(s > ARROW.show - 0.1 && s < ARROW.show + ARROW.fade + 0.1, `${s}`);

test("1: the first time the thing can be used it is there about three seconds, fades out, and isn't there before", () => {
  const A = arrowTimes(); assert.equal(run(A, 20, false), 0); brief(run(A, 20)); assert.equal(A.see, 0);
  const B = arrowTimes(); B.step(H, true); assert.equal(B.see, 1); run(B, 3.2); assert.ok(B.see > 0 && B.see < 1, "fading");
});

test("2: it comes back for two chances missed, or 25 s without the trick while it was possible; never sooner than 25 s after the last", () => {
  const A = arrowTimes(); run(A, 4); A.wrong(); A.wrong(); assert.equal(run(A, 24), 0, "not so soon"); brief(run(A, 6));
  const B = arrowTimes(); run(B, 4); B.wrong(); assert.equal(run(B, 60, false), 0, "one chance missed, and it can't be used now"); assert.equal(run(B, 20), 0); brief(run(B, 9));
  const C = arrowTimes(); let n = 0, was = false, at = []; for (let t = 0; t < 180; t += H) { C.step(H, true); if (C.see > 0 && !was) { n++; at.push(t); } was = C.see > 0; } assert.ok(n >= 5 && n <= 7); for (let i = 1; i < at.length; i++) assert.ok(at[i] - at[i - 1] >= ARROW.gap);
});

test("3: the trick done once, it is gone for the rest of the fight; a trick from before there was a thing doesn't count", () => {
  const A = arrowTimes(); run(A, 1); A.worked(); assert.equal(A.see, 0); for (let i = 0; i < 9; i++) A.wrong(); assert.equal(run(A, 300), 0);
  const B = arrowTimes(); run(B, 9, false); B.worked(); brief(run(B, 9));
});

test("4: who has beaten the boss before sees none at first, only once stuck", () => {
  const A = arrowTimes({ known: true }); assert.equal(run(A, 24), 0); brief(run(A, 6));
  const B = arrowTimes({ known: true }); run(B, 1); B.wrong(); B.wrong(); brief(run(B, 5));
});

test("5: the clock stands still while a card or a window is open", () => {
  const A = arrowTimes(); run(A, 1); run(A, 60, true, true); brief(1 + run(A, 10));
  const B = arrowTimes({ known: true }); run(B, 20); run(B, 60, true, true); assert.equal(run(B, 4), 0); brief(run(B, 6));
});

/** What each fight may point at. Everything else: no arrow and no light, only the line. */
const THINGS = {
  tide_leviathan: ["dry sand"], ifrit: ["steam vent"], marid: ["lightning rod"], geode_warden: ["fallen light"], mumbler: ["chain"], static: ["piece it hides in"], word_collector: ["ink well", "pen", "light"], stone_witness: ["writing stone"],
  nasnas: [], silat: [], blank_page: [], alicanto: ["lump of gold"], dokkaebi: ["his hat"], karkadann: ["standing stone"], bluecap: ["blue lamp"], berberoka: ["bait fish"], kui: [], dahu: [], amphisbaena: [],
};
test("the arrow and the light go only to real things; three bosses and three mini bosses have none, and one lump is only lit", () => {
  assert.deepEqual(Object.keys(THINGS).sort(), Object.keys(HINTS).sort()); let seen = 0;
  for (const boss of Object.keys(THINGS)) {
    const G = open(boss, 3), hit = blows(G, 1.2, 0.3); let lit = 0, points = 0, n = 0;
    play(G, 60, (t, ev) => { hit(t, ev); n++; const v = G.H.view(); if (v.use.length) lit++; if (v.point) points++; for (const u of v.use) assert.ok(THINGS[boss].includes(u.thing), `${boss}: ${u.thing}`); assert.ok(!v.point || v.see > 0); });
    if (!THINGS[boss].length) assert.equal(lit + points, 0, boss); if (boss === "alicanto") assert.equal(points, 0); if (points) seen++; assert.ok(points / n < 0.2, `${boss}: brief, ${points / n}`);
  }
  assert.ok(seen >= 5, `${seen}`);
});
