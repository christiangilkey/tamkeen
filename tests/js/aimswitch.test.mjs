// Run with: node --test tests/js/
// The player's Auto aim / Manual aim switch (prototype "adventure"; the owner, 2026-12-12: "a button to toggle auto aim
// and manual aim", in Adventure, battles and raids alike): livebattle.js input's `aimMoment` and `aimWait`, rules.js
// aimStyle (synced: merge.js, tests/fixtures/game_merge_adventure.json), livebattle-ui.js applyAim.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rng } from "../../web/js/game/genome.js";
import { AIM_S, AIM_WAIT_MAX, TILE, answer, input, newLiveBattle, step } from "../../web/js/game/livebattle.js";
import { aimStyle, newState, normalize, setAimStyle } from "../../web/js/game/rules.js";

const DT = 1 / 60;
const at = (c, r) => ({ x: c * TILE + 8, y: r * TILE + 8 });
const mk = (type, moves) => ({ name: "", look: { species: "biped", beast: "test", type }, type, max: 100, hp: 100, atk: 20, def: 20, spd: 20, moves, heals: 2 });
function field(cols = 30, rows = 21) {
  const tiles = Array.from({ length: cols * rows }, () => "grass");
  return { seed: 1, theme: "meadow", cols, rows, width: cols * TILE, height: rows * TILE, base: "grass", tiles, props: [], propTiles: tiles.map(() => null),
    starts: { me: at(8, 10), foe: at(20, 10) } };
}
const QUESTION = { uid: "w1", prompt: "palabra", sentence: "", options: ["word", "other", "thing", "more"], answer: 0, reverse: false };
const duel = (opts = {}) => {
  const b = newLiveBattle({ mine: [mk("ember", ["tackle"])], theirs: [mk("grove", ["tackle"])], map: field(), rand: rng(7), ask: () => QUESTION, aim: true, ...opts });
  b.ai.foe = null;
  return b;
};
function rightAnswer(b) {
  input(b, { attack: "tackle" });
  step(b, DT);
  assert.ok(b.quiz, "the question opened");
  return answer(b, 0);
}

test("as made (nobody touched the switch): the aim moment of AIM_S, as before", () => {
  const b = duel();
  rightAnswer(b);
  assert.ok(b.aiming);
  assert.equal(b.aiming.total, AIM_S);
});

test("Auto aim: no aim moment, the move goes at the rival at once", () => {
  const b = duel();
  input(b, { aimMoment: false, aim: null });
  const ev = rightAnswer(b);
  assert.equal(b.aiming, null);
  assert.equal(ev.filter((e) => e.kind === "attack").length, 1);
  const shot = b.fx.find((p) => p.kind === "projectile");
  assert.ok(shot && shot.dx > 0.99, "straight at the rival");
});

test("Manual aim: the aim moment back, and longer in a battle on one device", () => {
  const b = duel();
  input(b, { aimMoment: false });
  input(b, { aimMoment: true, aimWait: AIM_WAIT_MAX });
  rightAnswer(b);
  assert.ok(b.aiming);
  assert.equal(b.aiming.total, AIM_WAIT_MAX);
  input(b, { aimWait: 99 });
  assert.equal(b.aimS, AIM_WAIT_MAX, "never past the most");
});

test("a battle made without an aim moment (ranked) can't be given one, nor a frozen battle with a person a longer one", () => {
  const ranked = duel({ aimMoment: false, remote: true });
  input(ranked, { aimMoment: true, aimWait: AIM_WAIT_MAX });
  assert.equal(ranked.aimMoment, false);
  assert.equal(ranked.aimS, AIM_S);
  const raid = duel({ remote: true, walkQuiz: true }); // (the world keeps moving: a long aim moment stops nobody)
  input(raid, { aimWait: AIM_WAIT_MAX });
  assert.equal(raid.aimS, AIM_WAIT_MAX);
  const other = duel();
  input(other, { aimMoment: false }, "foe"); // (only the player's own side)
  assert.equal(other.aimMoment, true);
});

test("the switch in the save: auto unless chosen, kept through normalize, nonsense dropped", () => {
  const s = newState(1);
  assert.equal(aimStyle(s), "auto");
  setAimStyle(s, "manual", 5);
  assert.deepEqual(s.aim, { style: "manual", at: 5 });
  assert.equal(aimStyle(normalize(JSON.parse(JSON.stringify(s)))), "manual");
  setAimStyle(s, "sideways");
  assert.equal(s.aim.style, "manual");
  const bad = normalize({ ...JSON.parse(JSON.stringify(s)), aim: { style: "sideways" } });
  assert.equal("aim" in bad, false);
});

test("the screen: the switch only with the prototype, over the arena, and a drag from a move's button aims", () => {
  const ui = readFileSync(new URL("../../web/js/game/livebattle-ui.js", import.meta.url), "utf8");
  assert.match(ui, /const AIM_SWITCH = AIMING && feature\("adventure"\)/);
  assert.match(ui, /<div class="lb-groundrow"><div class="lb-ground"><\/div><button type="button" class="lb-aimtog" hidden>/);
  assert.match(ui, /btnAim && btnAim\.moved/);
  const css = readFileSync(new URL("../../web/css/app.css", import.meta.url), "utf8");
  assert.match(css, /\.lb-aimtog \{ flex: none;/);
});
