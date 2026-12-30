// Meeting the attacks that move (web/js/game/movemeet.js, movepreview.js, movegift-ui.js; prototype "move_meet"):
// some wild creatures and one champion use them, and a player picks one for nothing after a first win against a
// champion. With the prototype off nothing changes, and the pick is never paid for by tapping or by "correct".
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MOVES, NEW_MOVE_IDS, V2_ATTACKS, fitMoves, moveById } from "../../web/js/game/data.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { beastOf, rng } from "../../web/js/game/genome.js";
import { LEADERS, leaderTeam } from "../../web/js/game/gyms.js";
import { combine } from "../../web/js/game/merge.js";
import { step, useNow, view } from "../../web/js/game/livebattle.js";
import { GIFT_SCENE, LEADER_MEET, MEET, WILD_SHARE, giftChoices, giftOwed, leaderTeamMeet, meetMoveOf, movementIds, takeGift, wildMeet, withAttack } from "../../web/js/game/movemeet.js";
import { COLS, FIELD, GAP, LOOP_S, ROWS, START_S, previewBattle, previewMap } from "../../web/js/game/movepreview.js";
import { PROTOTYPES, feature } from "../../web/js/prototype.js";
import { beatGym, newState, normalize } from "../../web/js/game/rules.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const isAttack = (id) => moveById(id).kind === "attack";

test("the prototype is hidden, and the attacks to meet are ones everybody already has in the game", () => {
  assert.equal(ON.move_meet, true);
  assert.equal(feature("move_meet"), false);
  assert.deepEqual(MEET, ["burrow", "sky_dive", "leap"]);
  for (const id of MEET) {
    const m = MOVES.find((x) => x.id === id);
    assert.ok(m && m.kind === "attack" && m.price > 0, id);
    assert.equal(PROTOTYPES[m.proto].released, true, `${id}: released already, so meeting it needs no other switch`);
  }
  assert.deepEqual(movementIds(), MEET);
  assert.deepEqual(movementIds({ fresh: true }), [...MEET, ...NEW_MOVE_IDS], "with the six new attacks' switch on, they join");
  assert.equal(new Set(movementIds({ fresh: true })).size, 9);
});

test("one more attack: added while there is room, else in place of the weakest, never a fifth move or a fourth attack", () => {
  assert.deepEqual(withAttack(["tackle", "vine"], "leap"), ["tackle", "vine", "leap"]);
  assert.deepEqual(withAttack(["tackle", "vine", "guard"], "leap"), ["tackle", "vine", "leap", "guard"], "before its other move, so each keeps its place");
  assert.deepEqual(withAttack(["charge", "wildfire", "cinder", "guard"], "burrow"), ["charge", "wildfire", "burrow", "guard"], "full: the weakest attack goes");
  assert.deepEqual(withAttack(["tackle", "burrow"], "burrow"), ["tackle", "burrow"], "it has it already");
  assert.deepEqual(withAttack(["tackle", "vine", "overgrowth", "charge"], "leap", { v2: false }), ["leap", "vine", "overgrowth", "charge"]);
  for (const ids of [["tackle"], ["tackle", "zap", "guard"], ["charge", "thunderclap", "zap", "guard"], ["splash", "riptide", "tailwind", "tackle"]]) {
    const out = withAttack(ids, "sky_dive");
    assert.ok(out.length <= 4 && out.includes("sky_dive") && new Set(out).size === out.length, ids.join());
    assert.ok(out.filter(isAttack).length <= Math.max(V2_ATTACKS, ids.filter(isAttack).length), "no more attacks than the shape allows");
  }
});

test("wild creatures: one in three carries one, always the same creature the same way, and the rest are untouched", () => {
  const wild = wildTeam(rng(11), 600);
  const before = JSON.stringify(wild);
  const met = wildMeet(wild);
  assert.equal(JSON.stringify(wild), before, "the given genomes are not changed");
  assert.deepEqual(wildMeet(wild), met, "the same again");
  const carry = met.filter((g) => Array.isArray(g.loadout));
  assert.ok(Math.abs(carry.length / met.length - WILD_SHARE) < 0.06, `about a third (${carry.length} of ${met.length})`);
  for (let i = 0; i < met.length; i++) {
    if (!met[i].loadout) { assert.equal(met[i], wild[i], "the very same creature"); continue; }
    const own = met[i].loadout.filter((id) => MEET.includes(id));
    assert.deepEqual(own, [meetMoveOf(wild[i])], "one, the one that suits it");
    assert.deepEqual(fitMoves(met[i].loadout), met[i].loadout, "still three attacks and one other at most");
    assert.ok(met[i].loadout.length <= 4 && met[i].loadout.every((id) => MOVES.some((m) => m.id === id)));
    assert.deepEqual(fighters(null, [met[i]])[0].moves, met[i].loadout, "and that is what it fights with");
  }
  // which attack: fliers dive, hoppers leap, the rest dig; all three are met
  const kinds = new Map(carry.map((g) => [beastOf(g).id, meetMoveOf(g)]));
  assert.equal(kinds.get("griffin") || "sky_dive", "sky_dive");
  assert.equal(kinds.get("bunny") || "leap", "leap");
  assert.equal(kinds.get("rock_golem") || "burrow", "burrow");
  assert.deepEqual([...new Set(kinds.values())].sort(), ["burrow", "leap", "sky_dive"]);
  assert.equal(wildMeet(wild, { share: 0 }).filter((g) => g.loadout).length, 0);
  // the wild teams everything else is built from (Adventure's and the trials' players) are as they were
  assert.equal(wildTeam(rng(11), 600).filter((g) => g.loadout).length, 0);
});

test("one champion: Volta's griffin dives and her cat-ferret digs; every other team, and hers with the switch off, is as it was", () => {
  assert.deepEqual(Object.keys(LEADER_MEET), ["volta"]);
  for (const leader of LEADERS) {
    const plain = leaderTeam(leader), met = leaderTeamMeet(leader), off = leaderTeamMeet(leader, false);
    assert.deepEqual(off, plain, `${leader.id}: off`);
    if (leader.id !== "volta") { assert.deepEqual(met, plain, leader.id); continue; }
    const changed = met.map((g, i) => (JSON.stringify(g.loadout) === JSON.stringify(plain[i].loadout) ? null : i)).filter((i) => i != null);
    assert.deepEqual(changed, [1, 2]);
    assert.deepEqual(met.map((g) => beastOf(g).id), ["firefly", "cat_ferret", "griffin"]);
    assert.deepEqual(met[1].loadout, ["zap", "thunderclap", "burrow", "haste"]);
    assert.deepEqual(met[2].loadout, ["zap", "thunderclap", "sky_dive", "guard"]);
    for (let i = 0; i < met.length; i++) {
      assert.deepEqual({ ...met[i], loadout: null }, { ...plain[i], loadout: null }, "the same creature, dressed the same");
      assert.equal(met[i].loadout.length, plain[i].loadout.length);
      assert.ok(met[i].loadout.some(isAttack));
    }
    for (const [i, s] of Object.entries(LEADER_MEET.volta)) assert.ok(plain[i].loadout.includes(s.out) && MEET.includes(s.in), "each swap takes out a move it has");
  }
});

const won = (state, id) => beatGym(state, { won: true, rival: { gym: id } });

test("the free pick: after a first win against a champion, once, for nothing", () => {
  const s = normalize(newState(5));
  assert.equal(giftOwed(s), false, "nothing before a win");
  assert.equal(takeGift(s, "burrow"), false);
  won(s, "pip");
  assert.equal(giftOwed(s), true);
  assert.deepEqual(giftChoices(s), MEET);
  const before = { coins: s.coins, xp: s.xp, gems: s.gems };
  assert.equal(takeGift(s, "tackle"), false, "only one of the choices");
  assert.equal(takeGift(s, "blink_strike"), false, "the six new ones only with their own switch");
  assert.equal(takeGift(s, "sky_dive"), true);
  assert.ok(s.attacks.includes("sky_dive") && s.scenes.includes(GIFT_SCENE));
  assert.deepEqual({ coins: s.coins, xp: s.xp, gems: s.gems }, before, "it costs nothing and pays nothing");
  assert.equal(giftOwed(s), false, "spent");
  assert.equal(takeGift(s, "burrow"), false, "once");
  won(s, "marin");
  assert.equal(giftOwed(s), false, "a later win brings no other");
  const again = normalize(JSON.parse(JSON.stringify(s)));
  assert.ok(again.scenes.includes(GIFT_SCENE) && again.attacks.includes("sky_dive") && !giftOwed(again), "kept through saving and loading");
});

test("the free pick: a player already past their first champion gets it once too; what they own is not offered", () => {
  const s = normalize(newState(6));
  for (const l of LEADERS.slice(0, 5)) won(s, l.id);
  s.attacks.push("burrow"); // (bought in the shop before)
  assert.equal(giftOwed(s), true);
  assert.deepEqual(giftChoices(s), ["sky_dive", "leap"]);
  assert.deepEqual(giftChoices(s, { fresh: true }), ["sky_dive", "leap", ...NEW_MOVE_IDS]);
  assert.equal(takeGift(s, "burrow"), false);
  assert.equal(takeGift(s, "ring_around", { fresh: true }), true);
  assert.equal(giftOwed(s, { fresh: true }), false);
  // someone who owns them all has nothing to pick, and is not marked: a later attack that moves can still be theirs
  const all = normalize(newState(7));
  won(all, "pip");
  all.attacks.push(...MEET);
  assert.equal(giftOwed(all), false);
  assert.ok(!all.scenes.includes(GIFT_SCENE));
  assert.equal(giftOwed(all, { fresh: true }), true);
});

test("the free pick: two devices' copies of a game joined: a pick made on one is made on both", () => {
  const a = normalize(newState(8));
  won(a, "pip");
  const b = normalize(JSON.parse(JSON.stringify(a)));
  assert.equal(takeGift(a, "leap"), true);
  assert.equal(giftOwed(b), true, "(the other device has not heard yet)");
  for (const joined of [combine(a, b), combine(b, a)]) {
    const g = normalize(joined);
    assert.ok(g.attacks.includes("leap") && g.scenes.includes(GIFT_SCENE));
    assert.equal(giftOwed(g), false);
  }
});

test("the pick is earned by the win only: its rules know nothing of answers, taps, coins or XP", () => {
  const src = read("web/js/game/movemeet.js");
  assert.doesNotMatch(src.replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, ""), /coins|\bxp\b|correct|right|streak|combo|taps?\b|answers?/i);
  assert.match(src, /gymProgress\(state\)\.beaten >= 1/);
  const ui = read("web/js/game/movegift-ui.js");
  assert.doesNotMatch(ui.replace(/\/\/.*$/gm, ""), /coins|\bxp\b|streak|combo/i);
  assert.match(ui, /export const giftWaiting = \(game\) => feature\("move_meet"\) && giftOwed\(/, "nothing shows with the prototype off");
  assert.match(ui, /if \(!giftWaiting\(game\)\) return null;/);
});

test("with the prototype off the game is as it was: every hook asks the switch first", () => {
  const gyms = read("web/js/game/gyms-ui.js"), battle = read("web/js/game/battle-ui.js");
  assert.match(gyms, /const meet = feature\("move_meet"\), key = meet \? `\$\{leader\.id\}\+` : leader\.id;\s*\n\s*if \(!teams\.has\(key\)\) teams\.set\(key, leaderTeamMeet\(leader, meet\)\);/, "the team shown");
  assert.match(gyms, /fighters\(null, leaderTeamMeet\(leader, feature\("move_meet"\)\), \{ scale: leaderScale\(/, "the team fought");
  assert.doesNotMatch(gyms, /leaderTeam\(/);
  assert.match(gyms, /const gift = giftRow\(game, \{ save: saveGame \}\);[^\n]*\n\s*if \(gift\) b\.append\(gift\);/);
  assert.match(battle, /feature\("move_meet"\) \? wildMeet\(wild, \{ v2: feature\("battle_moves_v2"\) \}\) : wild\)/);
  assert.match(battle, /giftWaiting\(game\) \? t\("A free attack is waiting"\)/);
});

test("no attack's name is written into the new code: a rename stays a change to data.js alone", () => {
  for (const file of ["web/js/game/movemeet.js", "web/js/game/movegift-ui.js", "web/js/game/movepreview.js"]) {
    const code = read(file).replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
    for (const m of MOVES) assert.ok(!code.includes(`"${m.name}"`), `${file}: "${m.name}"`);
    assert.doesNotMatch(code, /\.name === |name: "/);
  }
  assert.match(read("web/js/game/movegift-ui.js"), /t\(move\.name\)/);
});

// ---------- the moving picture ----------

test("the preview is a real battle in miniature: every attack that moves lands on the practice creature and is over in time to start again", () => {
  assert.deepEqual(FIELD, { w: 240, h: 112 });
  const map = previewMap();
  assert.equal(map.tiles.length, COLS * ROWS);
  assert.ok(map.starts.foe.x - map.starts.me.x === GAP && map.starts.me.y === map.starts.foe.y && map.starts.me.x > 40 && map.starts.foe.x < FIELD.w - 40);
  const [mine, target] = fighters(null, wildTeam(rng(3), 2).map((g) => ({ ...g, growth: 0.9 })));
  for (const id of movementIds({ fresh: true })) {
    const b = previewBattle(mine, target, id);
    assert.deepEqual(b.mine[0].moves, [id], "only the attack shown");
    let t = 0, used = false, hits = 0, freeAt = null;
    const note = (evs) => { for (const e of evs) if (e.kind === "hit" && e.target === "foe") hits++; };
    for (let i = 0; i < LOOP_S * 60; i++) {
      t += 1 / 60;
      if (!used && t >= START_S) { used = true; note(useNow(b, "me", id)); }
      note(step(b, 1 / 60));
      const v = view(b);
      assert.ok(v.foe.x === map.starts.foe.x || hits > 0, `${id}: the practice creature stands still until it is hit`);
      if (hits && freeAt == null && !v.me.air && !v.me.under && !v.me.dash) freeAt = t;
    }
    assert.ok(hits >= 1, `${id}: it lands`);
    assert.ok(freeAt != null && freeAt < LOOP_S - 0.8, `${id}: over by ${freeAt && freeAt.toFixed(2)} s, with a moment to spare`);
    assert.ok(!b.over && view(b).foe.fainted !== true, `${id}: nobody is brought down`);
  }
});

test("the preview and the sheet: the battle's own pose code, less movement honoured, shown small and plain", () => {
  const src = read("web/js/game/movepreview.js");
  assert.match(src, /import \{ motionDrawer \} from "\.\/motiondraw\.js";/);
  assert.match(src, /MD = motionDrawer\(\{ looks, play, calm,/);
  assert.match(src, /if \(calm\(\)\) \{ if \(!b\) begin\(\); draw\(0\); frame\(tick\); return; \}/, "reduce motion: the two stand there, nothing plays");
  assert.match(src, /if \(!canvas\.isConnected\) \{ stopped = true; return; \}/, "it stops with its sheet");
  const ui = read("web/js/game/movegift-ui.js");
  assert.match(ui, /playPreview\(row\.querySelector\("canvas"\), mine, target, id, \{ v2: V2\(\), looks: feature\("battle_motion"\), calm, delay: /);
  assert.match(ui, /m\.el\.querySelector\("\.modal-box"\)\.append\(foot\);/, "the button stays in sight under the list");
  assert.match(ui, /take\.disabled = false;/);
  const css = read("web/css/app.css");
  assert.match(css, /\.mg-play \{ width: 240px;[^}]*aspect-ratio: 15 \/ 7;[^}]*image-rendering: pixelated;/, "one screen dot for each of the field's, or a whole number of them");
  assert.match(css, /\.mg-choice\.on[^{]*\{ background: var\(--teal-tint\); \}/);
});
