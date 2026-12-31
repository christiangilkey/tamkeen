// Run with: node --test tests/js/
// Six attacks whose user travels a path of its own (prototype "battle_moves_new", game/pathmoves.js; the owner,
// 2026-12-23: "many of the moves in the battle mode are just like too static and boring. Like the player just stays
// still and shoots a thing at somebody, or maybe lunges for them directly", then: "one that launches and circles
// around the enemy then attacks it"): Blink Strike, Boomerang Dash, Zigzag, Ring Around, Slingshot, Triple Hop.
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { HEAVY_TUNE, LIVE_FORMS, LIVE_V2, MOVES, NEW_MOVE_IDS, SHOP_MOVES, fitMoves, hasHeavy, liveMove, moveById, withoutNewMoves } from "../../web/js/game/data.js";
import { generateMap } from "../../web/js/game/battlemap.js";
import { newGenome, rng } from "../../web/js/game/genome.js";
import { TILE, answer, brainOf, current, newLiveBattle, reachOf, step, useNow, view } from "../../web/js/game/livebattle.js";
import { BLINK_FADE, FLAT, PATH_AIR, PATH_FORMS, PATH_RUSH, pathPose, pathReach } from "../../web/js/game/pathmoves.js";
import { REST, motionDrawer } from "../../web/js/game/motiondraw.js";
import { GIFT_MOVES } from "../../web/js/game/gifts.js";
import { cleanTeam, isMove, withoutNew } from "../../web/js/game/remote.js";
import { rankedLink } from "../../web/js/game/rankedlive.js";
import { PROTOTYPES, feature } from "../../web/js/prototype.js";

const src = (file) => readFileSync(new URL(`../../web/js/game/${file}`, import.meta.url), "utf8");
const TAU = Math.PI * 2;
const DT = 1 / 60;
const IDS = ["blink_strike", "boomerang_dash", "zigzag_rush", "ring_around", "slingshot", "triple_hop"];
const FORM = { blink_strike: "blink", boomerang_dash: "boomerang", zigzag_rush: "zigzag", ring_around: "orbit", slingshot: "sling", triple_hop: "hops" };
const at = (c, r) => ({ x: c * TILE + 8, y: r * TILE + 8 });
const mk = (type, moves, hp = 4000) => ({ name: "", look: { species: "biped", beast: "test", type }, type, max: hp, hp, atk: 20, def: 20, spd: 20, moves, heals: 2 });
function field(gap = 6, cols = 44, rows = 23) {
  const tiles = Array.from({ length: cols * rows }, () => "grass");
  return { seed: 1, theme: "meadow", cols, rows, width: cols * TILE, height: rows * TILE, base: "grass", tiles, props: [], propTiles: tiles.map(() => null), starts: { me: at(14, 11), foe: at(14 + gap, 11) } };
}
/** `move` used at a rival standing `gap` tiles away (or walked off first: `gone`): what happened, and where the user went. */
function run(move, { gap = 6, gone = false, secs = 3, v2 = true, seed = 3 } = {}) {
  const b = newLiveBattle({ mine: [mk("ember", [move])], theirs: [mk("grove", ["tackle"])], map: field(gap), rand: rng(seed), v2 });
  b.ai.foe = null; // the rival stands still
  const me = current(b, "me"), foe = current(b, "foe");
  const start = { x: me.x, y: me.y }, stood = { x: foe.x, y: foe.y };
  const events = [...useNow(b, "me", move)];
  if (gone) { foe.x += 150; foe.y += 90; } // (it is somewhere else by the time the attack gets there)
  const path = [], views = [];
  let busy = 0, away = 0;
  for (let t = 0; t < secs; t += DT) {
    events.push(...step(b, DT));
    if (me.dash || me.air) { busy = t + DT; path.push({ x: me.x, y: me.y, t }); views.push(view(b).me); }
    if (me.air) away += DT;
  }
  const mine = events.filter((e) => e.side === "me");
  return { b, me, foe, start, stood, events: mine, hits: mine.filter((e) => e.kind === "hit"), path, views, busy, away };
}
const kinds = (r) => r.events.map((e) => e.kind);
const far = (a, c) => Math.hypot(a.x - c.x, a.y - c.y);
const protoOn = (on) => { if (on) globalThis.localStorage = { getItem: (k) => (k === "tamkeenPrototype" ? "1" : null) }; else delete globalThis.localStorage; };

test("the switch: one hidden row that quotes the owner; off, the shop and gifts don't have the six", () => {
  const row = PROTOTYPES.battle_moves_new;
  assert.ok(row && ON.battle_moves_new && row.since === "2026-12-23");
  assert.match(row.name, /the owner, 2026-12-23: "many of the moves in the battle mode are just like too static and boring"/);
  assert.equal(feature("battle_moves_new"), false, "off for everyone");
  assert.deepEqual(NEW_MOVE_IDS, IDS);
  for (const id of IDS) {
    assert.ok(!SHOP_MOVES.some((m) => m.id === id), `${id} not for sale`);
    assert.ok(!GIFT_MOVES.some((m) => m.id === id), `${id} not in a gift`);
    assert.equal(isMove(id), false, `${id} not taken from another player's team`);
  }
  assert.equal(isMove("tackle"), true);
  assert.deepEqual(withoutNewMoves(["tackle", "ring_around", "guard", "triple_hop"]), ["tackle", "guard"]);
});

test("the six: shop attacks of the user's own element, each with its own shape, numbers and words", () => {
  for (const id of IDS) {
    const m = moveById(id);
    assert.equal(m.id, id);
    assert.ok(m.kind === "attack" && m.own === true && m.price >= 80 && m.price <= 110 && m.proto === "battle_moves_new", id);
    assert.ok(hasHeavy(m), `${id} can be held`);
    for (const v2 of [true, false]) {
      const lm = liveMove(m, { v2 });
      assert.equal(lm.form, FORM[id], `${id} ${v2 ? "v2" : "v1"}`);
      assert.ok(PATH_FORMS.has(lm.form) && lm.cooldown >= 3 && lm.range > 100, id);
      assert.ok(reachOf(lm, 1, 0) > 100 && reachOf(lm, 1, 0) < 260, `${id} reach ${reachOf(lm, 1, 0)}`);
    }
    const lm = liveMove(m, { v2: true }), heavy = liveMove(m, { v2: true, version: "heavy" });
    assert.ok(LIVE_V2[id].power === lm.power && HEAVY_TUNE[lm.form], id);
    assert.ok(heavy.power > lm.power * 1.5 && heavy.cooldown > lm.cooldown * 1.4, `${id} heavy`);
    assert.ok(LIVE_FORMS[lm.form].name && LIVE_FORMS[lm.form].text.length > 40, `${id} says how it moves`);
  }
  assert.equal(new Set(IDS.map((id) => moveById(id).name)).size, 6);
  assert.deepEqual([...PATH_RUSH, ...PATH_AIR].sort(), Object.values(FORM).sort());
  assert.deepEqual(fitMoves(["blink_strike", "ring_around", "triple_hop", "slingshot", "guard"]), ["blink_strike", "ring_around", "triple_hop", "guard"], "three attacks and one other, as ever");
  assert.equal(pathReach({ form: "sling", range: 200, back: 20 }, 26), 206);
});

test("Blink Strike: gone from where it stood, out behind the other creature, and a cut back through it", () => {
  const r = run("blink_strike");
  assert.deepEqual(kinds(r).filter((k) => k !== "step"), ["attack", "blink", "blink-in", "hit", "slash"]);
  const out = r.events.find((e) => e.kind === "blink"), back = r.events.find((e) => e.kind === "blink-in");
  assert.ok(out.to.x > r.stood.x + 20, "it will come out past the other creature");
  assert.ok(far(back, out.to) < 1 && back.dir.x < -0.9, "and comes out there, facing back at it");
  assert.ok(r.views[0].air.blink && r.views[0].x === r.start.x, "out of sight, it has not moved yet");
  assert.ok(r.views.some((v) => v.dash && v.dash.blink && v.dash.form === "slash"), "the cut back is a slash");
  assert.ok(r.me.x < r.stood.x - 10 && Math.abs(r.me.y - r.start.y) < 2, "it ends on the side it came from, having passed through");
  assert.equal(r.hits.length, 1);
  assert.ok(r.busy < 0.6, `over in ${r.busy.toFixed(2)} s`);
  const miss = run("blink_strike", { gone: true });
  assert.equal(miss.hits.length, 0);
  assert.ok(kinds(miss).includes("miss"), "the other creature walked off: a miss");
});

test("Boomerang Dash: out through the other creature and back through it in a loop, ending where it began", () => {
  const r = run("boomerang_dash");
  assert.equal(r.hits.length, 2, "one hit each way");
  assert.ok(kinds(r).includes("turn"));
  assert.ok(far(r.me, r.start) < 2, "back where it started");
  const farthest = Math.max(...r.path.map((p) => p.x));
  assert.ok(farthest > r.stood.x + 20, "it went past the other creature");
  const ys = r.path.map((p) => p.y - r.start.y);
  assert.ok(Math.max(...ys) > 8 && Math.min(...ys) < -8, "out on one side of the line, back on the other");
  const turn = r.path.findIndex((p) => p.x === farthest);
  assert.ok(Math.sign(ys[Math.floor(turn / 2)]) === -Math.sign(ys[Math.floor((turn + r.path.length) / 2)]), "the two legs are on opposite sides");
  assert.ok(r.views.some((v) => v.dash.path.phase === "out") && r.views.some((v) => v.dash.path.phase === "back"));
  assert.ok(r.busy < 0.85, `over in ${r.busy.toFixed(2)} s`);
  const miss = run("boomerang_dash", { gone: true });
  assert.equal(miss.hits.length, 0);
  assert.equal(kinds(miss).filter((k) => k === "miss").length, 1, "one miss for the whole loop");
  assert.ok(far(miss.me, miss.start) < 2);
});

test("Zigzag: in with two sharp turns, leaning one way then the other, and a knock back", () => {
  const r = run("zigzag_rush", { gap: 8 });
  assert.equal(kinds(r).filter((k) => k === "turn").length, 2);
  assert.deepEqual(kinds(r).filter((k) => k === "hit" || k === "slam"), ["hit", "slam"]);
  const ys = r.path.map((p) => p.y - r.start.y);
  assert.ok(Math.max(...ys) > 6 && Math.min(...ys) < -6, "off the straight line on both sides");
  assert.ok(r.foe.x > r.stood.x + 2, "the other creature is knocked back");
  assert.ok(r.busy < 0.6, `over in ${r.busy.toFixed(2)} s`);
  // it follows: the other creature steps aside after the first leg, and the rush still finds it
  const b = newLiveBattle({ mine: [mk("ember", ["zigzag_rush"])], theirs: [mk("grove", ["tackle"])], map: field(8), rand: rng(3), v2: true });
  b.ai.foe = null;
  const ev = [...useNow(b, "me", "zigzag_rush")];
  for (let t = 0; t < 2; t += DT) { if (Math.abs(t - 0.1) < DT / 2) current(b, "foe").y += 30; ev.push(...step(b, DT)); }
  assert.equal(ev.filter((e) => e.kind === "hit" && e.side === "me").length, 1, "re-aimed at each corner");
  assert.equal(run("zigzag_rush", { gone: true }).hits.length, 0);
});

test("Ring Around: in to the ring, one whole circle round the other creature, then a cut straight in", () => {
  const r = run("ring_around");
  assert.deepEqual(kinds(r).filter((k) => k !== "step"), ["attack", "dash", "circle", "dash", "hit", "slam"]);
  const round = r.path.filter((p, i) => r.views[i].dash && r.views[i].dash.path.phase === "round");
  let swept = 0;
  for (let i = 1; i < round.length; i++) {
    const a0 = Math.atan2((round[i - 1].y - r.stood.y) / FLAT, round[i - 1].x - r.stood.x), a1 = Math.atan2((round[i].y - r.stood.y) / FLAT, round[i].x - r.stood.x);
    let d = a1 - a0; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU;
    swept += d;
  }
  assert.ok(Math.abs(swept) > TAU * 0.97 && Math.abs(swept) < TAU * 1.05, `it went ${(Math.abs(swept) / TAU).toFixed(2)} times round`);
  const radii = round.map((p) => Math.hypot(p.x - r.stood.x, (p.y - r.stood.y) / FLAT));
  assert.ok(Math.min(...radii) > 36 && Math.max(...radii) < 56, "at the ring's distance all the way");
  assert.ok(r.hits.length === 1 && r.hits[0].dmg > 0);
  assert.ok(r.foe.stun > 0 || r.events.some((e) => e.kind === "slam"), "the cut lands as a slam");
  assert.ok(r.busy < 1.0, `over in ${r.busy.toFixed(2)} s`);
  // no hit while it circles: only the cut can land
  const circle = r.events.findIndex((e) => e.kind === "circle"), cut = r.events.findIndex((e) => e.kind === "dash" && e.path === "cut");
  assert.ok(r.events.findIndex((e) => e.kind === "hit") > cut && cut > circle);
  const miss = run("ring_around", { gone: true });
  assert.equal(miss.hits.length, 0);
  assert.ok(kinds(miss).includes("miss"));
});

test("Slingshot: a hop back, then straight through the other creature and far past it", () => {
  const r = run("slingshot");
  assert.deepEqual(kinds(r).filter((k) => k !== "step"), ["attack", "dash", "dash", "hit", "slash"]);
  assert.ok(Math.min(...r.path.map((p) => p.x)) < r.start.x - 20, "back first");
  assert.ok(r.me.x > r.stood.x + 60, "and out the far side");
  assert.equal(r.hits.length, 1);
  const back = r.views.filter((v) => v.dash.path.phase === "back");
  assert.ok(back.length > 8 && back[back.length - 1].dash.path.t > 0.9, "the screen is told how far back it has pulled");
  assert.ok(r.busy < 0.75, `over in ${r.busy.toFixed(2)} s`);
  assert.equal(run("slingshot", { gone: true }).hits.length, 0);
});

test("Triple Hop: three hops at the other creature, out of reach while up, each landing a hit under it", () => {
  const r = run("triple_hop", { gap: 3 });
  assert.equal(kinds(r).filter((k) => k === "hop-land").length, 3);
  assert.equal(r.hits.length, 3, "right on top of it: all three land");
  assert.ok(r.events.filter((e) => e.kind === "hop-land").at(-1).last);
  const farOff = run("triple_hop", { gap: 9 });
  assert.equal(kinds(farOff).filter((k) => k === "hop-land").length, 3);
  assert.ok(farOff.hits.length >= 1 && farOff.hits.length <= 2, "from far away the first hops are the way there");
  assert.ok(farOff.me.x > farOff.start.x + 100);
  assert.ok(r.views.every((v) => !v.air || (v.air.h > 0 && v.air.h < 40 && v.air.hops != null)), "low hops, not a sky dive");
  assert.ok(r.away > 0.9 && r.busy < 1.15, `in the air ${r.away.toFixed(2)} s`);
  const miss = run("triple_hop", { gone: true });
  assert.equal(miss.hits.length, 0);
  assert.equal(kinds(miss).filter((k) => k === "miss").length, 1, "one miss for the three");
  // a shot can't touch it while it is up
  const b = newLiveBattle({ mine: [mk("ember", ["triple_hop"])], theirs: [mk("grove", ["tackle"])], map: field(9), rand: rng(3), v2: true });
  b.ai.foe = null;
  const ev = [...useNow(b, "foe", "tackle")];
  ev.push(...useNow(b, "me", "triple_hop"));
  for (let t = 0; t < 1.5; t += DT) ev.push(...step(b, DT));
  assert.ok(!ev.some((e) => e.kind === "hit" && e.side === "foe"), "the bolt passes under it");
});

test("a turn stays as quick as today: none of the six keeps its user busy longer than a sky dive or a burrow does", () => {
  const busyOf = (id, gap) => run(id, { gap }).busy;
  const today = Math.max(busyOf("sky_dive", 9), busyOf("burrow", 12));
  for (const id of IDS) for (const gap of [3, 6, 9]) assert.ok(busyOf(id, gap) <= today + 0.05, `${id} at ${gap} tiles: ${busyOf(id, gap).toFixed(2)} s against ${today.toFixed(2)} s`);
});

test("on real arenas, with walls, water and a rival that fights back: no creature is left stuck, lost or inside a wall", () => {
  const QUESTION = { uid: "w", prompt: "?", options: ["a", "b", "c", "d"], answer: 0 };
  let used = 0, landed = 0;
  for (let k = 0; k < 12; k++) {
    const rand = rng(900 + k);
    const mine = [mk("ember", [IDS[k % 6], IDS[(k + 1) % 6], IDS[(k + 2) % 6], "guard"], 180)], theirs = [mk("tide", [IDS[(k + 3) % 6], IDS[(k + 4) % 6], IDS[(k + 5) % 6], "guard"], 180)];
    const map = generateMap(900 + k, { cols: 60, rows: 40 });
    const b = newLiveBattle({ mine, theirs, map, rand, auto: true, autoSkill: 0.7, foeForm: 0.95, brain: brainOf(0.7), ask: () => QUESTION, v2: true });
    for (let i = 0; i < 30 * 240 && !b.over; i++) {
      const ev = b.quiz ? (b.quiz.timeLeft = b.quiz.total - 1, answer(b, 0)) : step(b, 1 / 30);
      for (const e of ev) { if (e.kind === "attack" && IDS.includes(e.move)) used++; if (e.kind === "hit" && IDS.includes(e.move)) landed++; }
      for (const side of ["me", "foe"]) { const f = current(b, side); assert.ok(Number.isFinite(f.x + f.y) && f.x >= 0 && f.y >= 0 && f.x <= map.width && f.y <= map.height, `battle ${k}: ${side} at ${f.x}, ${f.y}`); }
    }
    assert.ok(b.over, `battle ${k} ends`);
    for (const side of ["me", "foe"]) { const f = current(b, side); assert.ok(!f.dash && !f.air || f.fainted || b.over, side); }
  }
  assert.ok(used > 60 && landed > 30, `${used} uses, ${landed} hits`);
});

test("how the body is held: read off the battle's own picture, nothing at all for today's attacks", () => {
  const blink = run("blink_strike").views;
  const first = pathPose(blink[1]), gone = pathPose(blink.find((v) => v.air && v.air.t > BLINK_FADE + 0.05));
  assert.ok(first.own && first.alpha > 0.6 && first.alpha < 1 && !first.hide);
  assert.ok(gone.hide && gone.alpha === 0 && gone.shade === 0, "out of sight");
  const coming = pathPose(blink.filter((v) => v.air).at(-1));
  assert.ok(coming.mark && coming.mark.k > 0.5 && coming.mark.x > blink[0].x + 80, "a faint copy grows where it will come out");
  assert.equal(pathPose(blink[1], { calm: true }).sx, 1, "less movement asked for: it only fades");
  for (const id of ["boomerang_dash", "zigzag_rush", "ring_around", "slingshot"]) {
    const poses = run(id).views.map((v) => pathPose(v));
    assert.ok(poses.every((p) => p && Number.isFinite((p.turn || 0) + (p.sx || 1))), id);
    assert.ok(poses.some((p) => p.trail >= 2), `${id} leaves afterimages`);
    assert.ok(run(id).views.every((v) => pathPose(v, { calm: true }) === null), `${id}: nothing with less movement asked for`);
  }
  const round = run("ring_around").views.filter((v) => v.dash.path.phase === "round").map((v) => pathPose(v));
  assert.ok(round.some((p) => p.face === 1) && round.some((p) => p.face === -1), "it looks where it is running, all the way round");
  const sling = run("slingshot").views.filter((v) => v.dash.path.phase === "back").map((v) => pathPose(v));
  assert.ok(sling.at(-1).sy < 0.8 && sling.at(-1).sx > 1.15 && sling[0].sy > sling.at(-1).sy, "squashed down as it pulls back");
  const hops = run("triple_hop").views.filter((v) => v.air).map((v) => pathPose(v, { winged: false }));
  assert.ok(hops.every((p) => p.own && p.lift >= 0 && p.lift <= 26.01) && Math.max(...hops.map((p) => p.lift)) > 24);
  assert.ok(Math.max(...hops.map((p) => p.turn || 0)) > TAU * 0.95, "the last hop turns a forward roll");
  assert.ok(run("triple_hop").views.filter((v) => v.air).every((v) => !(pathPose(v, { winged: true }).turn > 0.2)), "a winged creature keeps level");
  for (const id of ["tackle", "body_slam", "slash_through", "sky_dive", "burrow", "leap"]) assert.ok(run(id, { gap: 5 }).views.every((v) => pathPose(v) === null), `${id} is drawn as ever`);
});

test("the screen's helper: afterimages trail the body, the view keeps to the middle of a circle, and it is only asked with a switch on", () => {
  let now = 0;
  const md = motionDrawer({ looks: false, time: () => now });
  const r = run("ring_around");
  let most = 0, eyes = [];
  r.views.forEach((v, i) => { now = r.path[i].t; const p = md.pose("me", v, { winged: false, face: v.face }); assert.ok(p); most = Math.max(most, p.ghosts.length); for (const g of p.ghosts) assert.ok(g.alpha > 0 && g.alpha < 0.45); eyes.push(md.eye(v)); });
  assert.ok(most >= 4, `${most} afterimages on the circle`);
  const mids = eyes.filter((e, i) => r.views[i].dash.path.phase === "round");
  assert.ok(mids.every((e) => Math.abs(e.x - r.stood.x) < 1 && Math.abs(e.y - r.stood.y) < 1), "the view rests on the creature being circled");
  const still = { x: 5, y: 5, face: 1, dash: null, air: null };
  assert.equal(md.pose("me", still, {}), null);
  assert.equal(md.eye(still), still);
  const blinking = { x: 100, y: 200, air: { blink: true, t: 0.2, to: { x: 260, y: 180 } } };
  assert.deepEqual(md.eye(blinking), { x: 180, y: 190 }, "a blink: half way between where it goes and where it comes out, both in sight");
  assert.deepEqual(Object.keys(REST).sort(), ["alpha", "bx", "by", "dig", "dx", "face", "flip", "fly", "hide", "landed", "lift", "mark", "own", "shade", "sink", "spot", "sx", "sy", "trail", "turn", "wx", "wy"]);
  const ui = src("livebattle-ui.js");
  assert.match(ui, /const NEWMOVES = feature\("battle_moves_new"\);/);
  assert.match(ui, /const MD = MOTION \|\| NEWMOVES \? motionDrawer\(\{ looks: MOTION, /);
  assert.match(ui, /const me = (?:\(v\.adv && v\.adv\.\w+(?: && v\.adv\.\w+\.eye)?\) \|\| )+isleEye\(\) \|\| \(MD \? MD\.eye\(v\.me\) : v\.me\);/, "the scenes that have a view of their own first (an ending, the road's fork, a boss's place), then the move's; without the switch the creature itself");
});

test("the battle itself asks no switch: a device that has them plays them, and the picture of a battle carries them", () => {
  for (const file of ["livebattle.js", "pathmoves.js", "crowdbattle.js", "advbattle.js"]) assert.ok(!/feature\(/.test(src(file).replace(/^import .*$/gm, "")) || !/feature\("battle_moves_new"\)/.test(src(file)), `${file} checks no switch`);
  assert.ok(!/^import /m.test(src("pathmoves.js")), "pathmoves.js needs nothing of the battle's insides");
  const r = run("ring_around", { secs: 0.5 });
  assert.deepEqual(JSON.parse(JSON.stringify(r.me.dash)), r.me.dash, "its state is plain numbers: it can be sent to another device");
  const h = run("triple_hop", { secs: 0.3 });
  assert.deepEqual(JSON.parse(JSON.stringify(h.me.air)), h.me.air);
});

test("between two people: used only when both devices have them on; otherwise both take them out of both teams", async () => {
  const genome = (seed, type, loadout) => ({ ...newGenome(seed, type), growth: 0.9, loadout });
  const plain = () => { const cols = 30, rows = 12; return { seed: 1, theme: "meadow", cols, rows, width: cols * TILE, height: rows * TILE, base: "grass", tiles: Array(cols * rows).fill("grass"), props: [], propTiles: Array(cols * rows).fill(null), starts: { me: at(10, 6), foe: at(18, 6) } }; };
  async function meet(nm, legacyGuest = false) {
    const queues = { host: [], guest: [] }, ear = {}, sent = { host: [], guest: [] };
    const transport = (me, them) => ({ send: (m) => { const c = JSON.parse(JSON.stringify(m)); if (legacyGuest && me === "guest") delete c.nm; sent[me].push(c); queues[them].push(c); }, onMessage: (f) => { ear[me] = f; }, joined: () => true, close: () => {} });
    const make = (me, them, team, host) => rankedLink({ host, seed: 5, team, cards: 100, rival: { name: them }, transport: transport(me, them), v2: true, newMoves: nm[me], now: () => 100, makeMap: plain, rand: () => 0.5 });
    const host = make("host", "guest", [genome(11, "ember", ["tackle", "ring_around", "blink_strike", "guard"])], true);
    const guest = make("guest", "host", [genome(22, "tide", ["triple_hop", "tackle"])], false);
    const both = Promise.all([host.connect(), guest.connect()]);
    for (let i = 0; i < 5; i++) { for (const side of ["host", "guest"]) for (const m of queues[side].splice(0)) ear[side](m); await Promise.resolve(); }
    await both;
    const hb = host.start({}), gb = guest.start({});
    host.stop(); guest.stop();
    return { sent, hb, gb };
  }
  const movesOf = (b) => ({ me: current(b, "me").moves, foe: current(b, "foe").moves });
  protoOn(true);
  try {
    assert.equal(feature("battle_moves_new"), true);
    assert.equal(isMove("ring_around"), true);
    const on = await meet({ host: true, guest: true });
    assert.ok(on.sent.host.every((m) => m.t !== "hello" || m.nm === true), "each says it has them");
    assert.deepEqual(movesOf(on.hb).me, ["tackle", "ring_around", "blink_strike", "guard"]);
    assert.deepEqual(movesOf(on.hb).foe, ["triple_hop", "tackle"]);
    assert.deepEqual(movesOf(on.gb).foe, ["tackle", "ring_around", "blink_strike", "guard"], "the guest's picture of the host's creature has them too");
    // the guest's device is on a version that has never heard of them (or has them switched off): it says nothing
    for (const legacy of [true, false]) {
      const off = await meet({ host: true, guest: false }, legacy);
      assert.deepEqual(movesOf(off.hb).me, ["tackle", "guard"], "the host's own new attacks stay behind");
      assert.deepEqual(movesOf(off.hb).foe, ["tackle"]);
      assert.deepEqual(movesOf(off.gb).foe, ["tackle", "guard"]);
      assert.deepEqual(movesOf(off.gb).me, ["tackle"]);
    }
    // a creature left with no attack at all still gets Ram, as any team checked on arrival does
    assert.deepEqual(withoutNew([{ loadout: ["ring_around", "guard"] }, null, { x: 1 }]), [{ loadout: ["guard"] }, null, { x: 1 }]);
  } finally { protoOn(false); }
  // switched off on this device: a team arriving with them loses them on the way in, as a friend's team would
  assert.deepEqual(cleanTeam([genome(11, "ember", ["tackle", "ring_around"])])[0].loadout, ["tackle"]);
});
