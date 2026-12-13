// Gym leaders (web/js/game/gyms.js): ten, in order, each harder than the last, unlocked one at a time,
// saved in the game state; and the live battle engine's brain and answer time they use.
import { test } from "node:test";
import assert from "node:assert/strict";
import { MOVES, BEASTS, ITEMS, TYPES, VARIANTS, canWear } from "../../web/js/game/data.js";
import { THEMES } from "../../web/js/game/battlemap.js";
import { UNCOMMON, itemTier } from "../../web/js/game/rarity.js";
import { fighters } from "../../web/js/game/battle.js";
import { describe as describeGenome } from "../../web/js/game/genome.js";
import { GYM_COUNT, LEADERS, gymSetup, gymStatus, leaderGenome, leaderTeam } from "../../web/js/game/gyms.js";
import { COLOURING_RANK, colouringRank, itemRank, lookRank } from "../../web/js/game/gymlooks.js";
import { brainOf, newLiveBattle, step, current } from "../../web/js/game/livebattle.js";
import { beatGym, finishBattle, newState, normalize } from "../../web/js/game/rules.js";
import { gymBattle, gymTrials, wildTrials } from "../../tools/game_sim/gym-trials.mjs";

test("ten leaders, each with a real team, arena and reward", () => {
  assert.equal(GYM_COUNT, 10);
  assert.equal(new Set(LEADERS.map((l) => l.id)).size, 10);
  for (const l of LEADERS) {
    assert.ok(l.name && l.title && l.blurb, l.id);
    assert.ok(l.element === null || TYPES[l.element], l.id);
    assert.ok(l.theme === null || THEMES[l.theme], `${l.id} arena ${l.theme}`);
    assert.ok(l.team.length >= 1 && l.team.length <= 3, l.id);
    const team = leaderTeam(l);
    l.team.forEach((m, i) => {
      assert.ok(BEASTS.some((b) => b.id === m.beast), m.beast);
      assert.equal(describeGenome(team[i]).beast, m.beast, `${l.id}: the genome draws as a ${m.beast}`);
      for (const id of m.moves) assert.ok(MOVES.some((x) => x.id === id), `${l.id}: move ${id}`);
      assert.ok(m.moves.length <= 4);
    });
    assert.deepEqual(leaderTeam(l).map((g) => g.seed), team.map((g) => g.seed), "the same team every time");
    assert.ok(l.reward.coins > 0 && l.reward.xp > 0);
  }
});

test("each leader plays better than the one before, not only with bigger numbers", () => {
  const up = ["form", "eager", "dodge", "pick", "types", "ground", "lead", "interrupt"];
  for (let i = 1; i < LEADERS.length; i++) {
    const a = LEADERS[i - 1], b = LEADERS[i];
    for (const k of up) {
      const x = k === "form" ? a.form : a.brain[k], y = k === "form" ? b.form : b.brain[k];
      assert.ok(y >= x, `${b.id} ${k} ${y} >= ${a.id}'s ${x}`);
    }
    assert.ok(b.brain.react <= a.brain.react, `${b.id} reacts at least as fast`);
    assert.ok(b.quiz <= a.quiz, `${b.id} gives no more time a question`);
    assert.ok(b.team.length >= a.team.length);
    assert.ok(b.reward.coins > a.reward.coins);
  }
  assert.ok(LEADERS[0].quiz > 5 && LEADERS[9].quiz < 5, "the first gym gives more than the usual 5 s, the last less");
});

test("each leader's creatures are dressed, rarer the higher the gym, keeping the wear rules, as looks only", () => {
  // (the owner, 2026-11-29: "appropriate to the level the gym leader is at. The higher-level gym leader will have more rare stuff")
  for (const id of Object.keys(VARIANTS)) assert.ok(id in COLOURING_RANK, `colouring ${id} has a rank`);
  for (const id of Object.keys(COLOURING_RANK)) assert.ok(VARIANTS[id], `ranked colouring ${id} is real`);
  let prev = -1;
  LEADERS.forEach((l, gym) => {
    const team = leaderTeam(l);
    l.team.forEach((m, i) => {
      const look = describeGenome(team[i]);
      assert.equal(look.stage, "juvenile", `${l.id}: a juvenile, so its colouring shows`);
      assert.equal(look.variant, m.look.colouring || null, `${l.id} ${m.beast}: colouring ${m.look.colouring}`);
      assert.ok(m.look.colouring !== "twin" || Number.isFinite(m.look.hue), `${l.id} ${m.beast}: a Twin has its companion's hue`);
      for (const [slot, itemId] of Object.entries(team[i].equipped)) {
        const it = ITEMS.find((x) => x.id === itemId);
        assert.ok(it && it.slot === slot, `${l.id} ${m.beast}: ${itemId} is a real thing for the ${slot}`);
        assert.ok(canWear(m.beast, it), `${l.id} ${m.beast}: may wear ${itemId} (nothing on the back of the winged)`);
      }
      assert.equal(Object.keys(team[i].equipped).length, (m.look.wear || []).length, `${l.id} ${m.beast}: one thing a slot`);
      if (gym < 3) {
        assert.equal(colouringRank(m.look.colouring), 0, `${l.id}: an early gym keeps to Usual and Twin`);
        for (const id of m.look.wear) assert.ok(itemTier(id) <= UNCOMMON, `${l.id}: ${id} is Common or Uncommon`);
      }
    });
    assert.ok(l.team.every((m) => (m.look.wear || []).length > 0), `${l.id}: every creature wears something`);
    // only looks: the same numbers as the same creatures undressed
    const plain = l.team.map((m, i) => leaderGenome(m.beast, m.growth, m.moves, i));
    const nums = (gs) => fighters(null, gs, { scale: l.scale }).map((f) => ({ ...f, look: null }));
    assert.deepEqual(nums(team), nums(plain), `${l.id}: the looks change nothing in a battle`);
    const r = lookRank(l);
    assert.ok(r >= prev, `${l.id}'s looks (${r.toFixed(2)}) are no less rare than the gym before's (${prev.toFixed(2)})`);
    prev = r;
  });
  const champ = LEADERS[GYM_COUNT - 1];
  assert.ok(lookRank(champ) > lookRank(LEADERS[GYM_COUNT - 2]), "the champion's looks are the rarest");
  assert.ok(champ.team.some((m) => colouringRank(m.look.colouring) === 3), "the champion has one of the hardest colourings");
  const rarest = Math.max(...ITEMS.map((it) => itemTier(it)));
  assert.ok(champ.team.some((m) => m.look.wear.some((id) => itemTier(id) === rarest)), "and things of the highest rarity there is");
  // a thing's rank follows its rarity (rarity.js), the 6 tiers on the same 0-3 as the colourings
  const rank = (id) => itemRank(ITEMS.find((x) => x.id === id));
  assert.deepEqual(["hat/visor", "hat/flower", "hat/wizard", "neck/medal", "hat/crown"].map(rank), [0, 1, 1, 2, 2]);
  assert.deepEqual(["hat/visor", "hat/flower", "hat/wizard", "neck/medal", "hat/crown"].map((id) => itemTier(id)), [0, 1, 2, 3, 4]);
});

test("the engine takes a brain and an answer time; without them nothing changes", () => {
  const mk = (type) => ({ name: "", look: {}, type, max: 100, hp: 100, atk: 20, def: 20, spd: 20, moves: ["tackle"] });
  const plain = newLiveBattle({ mine: [mk("ember")], theirs: [mk("grove")], foeForm: 0.7, rand: () => 0.5 });
  assert.deepEqual(plain.brain.foe, brainOf(0.7));
  assert.equal(plain.quizS, 5);
  const leader = LEADERS[9];
  const g = newLiveBattle({ ...gymSetup(leader), mine: [mk("ember")], theirs: [mk("grove")], rand: () => 0.5 });
  assert.equal(g.quizS, leader.quiz);
  assert.equal(g.brain.foe.react, leader.brain.react);
  assert.equal(g.brain.foe.lead, 1);
  assert.equal(g.foeForm, leader.form);
  assert.equal(g.mode, "gym");
  // a question opens with the leader's time
  const q = { uid: "w", prompt: "?", options: ["a", "b", "c", "d"], answer: 0 };
  const b = newLiveBattle({ ...gymSetup(LEADERS[0]), mine: [mk("ember")], theirs: [mk("grove")], rand: () => 0.5, ask: () => q });
  current(b, "me").x = current(b, "foe").x - 40;
  b.ctl.me.attack = "tackle";
  step(b, 1 / 60);
  assert.ok(b.quiz, "a question");
  assert.equal(b.quiz.total, LEADERS[0].quiz);
});

test("leaders open one at a time; the first win pays the reward once; progress is saved", () => {
  const s = newState(5);
  assert.deepEqual(s.gyms, { beaten: 0, wins: {} });
  assert.equal(gymStatus(s, 0), "open");
  assert.equal(gymStatus(s, 1), "locked");
  const result = (i, won) => ({ mode: "gym", won, flawless: false, comeback: false, rival: { id: null, name: LEADERS[i].name, gym: LEADERS[i].id } });
  // a loss changes nothing
  let pay = finishBattle(s, result(0, false));
  assert.equal(s.gyms.beaten, 0);
  assert.equal(pay.gym.first, false);
  // a locked leader can't be skipped to
  assert.equal(beatGym(s, result(3, true)).first, false);
  assert.equal(s.gyms.beaten, 0);
  // the first win opens the next and pays
  const coins = s.coins;
  pay = finishBattle(s, result(0, true));
  assert.equal(s.gyms.beaten, 1);
  assert.ok(pay.gym.first && pay.gym.next === LEADERS[1].id);
  assert.equal(pay.gym.coins, LEADERS[0].reward.coins);
  assert.equal(s.coins - coins, pay.coins, "the reward is in the battle's coins");
  assert.ok(pay.coins >= LEADERS[0].reward.coins);
  assert.equal(pay.rating, 0, "gyms don't move the skill rating");
  assert.equal(gymStatus(s, 0), "beaten");
  assert.equal(gymStatus(s, 1), "open");
  // a rematch counts the win but pays no reward again
  pay = finishBattle(s, result(0, true));
  assert.equal(pay.gym.first, false);
  assert.equal(s.gyms.wins.pip, 2);
  // saved and loaded (the state syncs as a whole)
  const back = normalize(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(back.gyms, s.gyms);
  // old saves and bad values
  const old = JSON.parse(JSON.stringify(s));
  delete old.gyms;
  assert.deepEqual(normalize(old).gyms, { beaten: 0, wins: {} });
  old.gyms = { beaten: 99, wins: [] };
  assert.deepEqual(normalize(old).gyms, { beaten: 10, wins: {} });
  // the last one
  s.gyms.beaten = 9;
  pay = finishBattle(s, result(9, true));
  assert.ok(pay.gym.first);
  assert.equal(pay.gym.next, null);
  assert.equal(s.gyms.beaten, 10);
});

test("trials: the computer playing the player wins less against each leader in turn", () => {
  // 72 battles a leader at 80% right answers (tools/game_sim/gym-trials.mjs runs more); the halves and the
  // ends must be clearly apart, and every battle must end. (24 a leader was too few: a win rate from 24 battles is
  // only good to about 10 points either way, so the champion's real ~40% passed or failed by luck of the dice.)
  const rows = gymTrials(72, { right: 0.8 });
  const rate = rows.map((r) => r.rate);
  assert.ok(rows.every((r) => r.stuck === 0), "every battle ended");
  assert.ok(rate[0] >= 0.9, `the first gym is easy (${rate[0]})`);
  assert.ok(rate[9] <= 0.4, `the champion is a real challenge (${rate[9]})`);
  const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  assert.ok(avg(rate.slice(0, 5)) > avg(rate.slice(5)) + 0.3, `the first five are easier than the last five (${rate.map((r) => r.toFixed(2)).join(" ")})`);
  for (let i = 2; i < 10; i++) assert.ok(rate[i] <= rate[i - 2] + 0.05, `${rows[i].name} is no easier than two before (${rate.map((r) => r.toFixed(2)).join(" ")})`);
});

test("an ordinary player usually wins wild encounters and the first gyms (the owner: \"the AI is too hard\")", () => {
  // 75% right, answering in 1.5-3.5 s, moving and dodging less well than the engine's sharp test player (skill 0.4),
  // with the answer race on as in the live game.
  const ordinary = { right: 0.75, skill: 0.4 };
  const wild = wildTrials(30, ordinary);
  assert.ok(wild.rate >= 0.85, `wild encounters won ${Math.round(wild.rate * 100)}%`);
  for (const leader of LEADERS.slice(0, 3)) {
    let wins = 0;
    for (let i = 0; i < 12; i++) wins += gymBattle(leader, 9001 + i * 7, ordinary).won ? 1 : 0;
    assert.ok(wins >= 11, `${leader.name} beaten ${wins} times out of 12`);
  }
});

test("Zenith is the Champion until this player beats him, then the Former Champion (the owner, 2026-12-12)", async () => {
  const { LEADERS, leaderTitle } = await import("../../web/js/game/gyms.js");
  const zenith = LEADERS.find((l) => l.id === "zenith");
  assert.equal(leaderTitle({ gyms: { beaten: 9, wins: {} } }, zenith), "Champion");
  assert.equal(leaderTitle({ gyms: { beaten: 10, wins: { zenith: 1 } } }, zenith), "Former Champion");
  assert.equal(leaderTitle({ gyms: { beaten: 10, wins: {} } }, zenith), "Former Champion", "all ten beaten counts too");
  const other = LEADERS.find((l) => l.id !== "zenith");
  assert.equal(leaderTitle({ gyms: { beaten: 10, wins: { [other.id]: 3 } } }, other), other.title, "the others keep their titles");
  const ui = (await import("node:fs")).readFileSync(new URL("../../web/js/game/gyms-ui.js", import.meta.url), "utf8");
  assert.ok(ui.includes("t(leaderTitle(game, leader))"), "the Champions list shows it");
  for (const lang of ["ar", "de", "ja", "zh"]) {
    const d = JSON.parse((await import("node:fs")).readFileSync(new URL(`../../web/i18n/${lang}.json`, import.meta.url), "utf8"));
    assert.ok(d["Former Champion"] && d["Legend"], lang);
  }
});
