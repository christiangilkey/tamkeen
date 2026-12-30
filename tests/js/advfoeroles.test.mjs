// Far attackers and close-up attackers, prototype adv_foe_roles (the owner, 2026-12-23: "most enemies have sort of the
// same attack distance ... maybe like 3 attacks for the ones that are closer, and like 1 attack for the ones that are
// farther away, generally speaking, at like the beginning of a run"): hidden for everyone; off, every foe is exactly as
// before; on, every one of the 35 kinds has a band, its distance and its health follow it, far attackers never pile up,
// and nothing about answering cards changes.
//
// Every area here starts by the rules everyone plays (tools/game_sim/real-rules.mjs reads the released switches: the
// rebalanced moves and the card fights among them), and the attacks are counted as normal taps (tap-hits.mjs). The
// first tuning was checked by the old rules, where one attack was about three times a tap: "3 attacks" took 8 to 12
// taps in the app. tests/js/advrealrules.test.mjs fails if these rules and the game's own start drift apart.
import "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import * as F from "../../web/js/game/advfoes.js";
import * as AB from "../../web/js/game/advbattle.js";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import * as LB from "../../web/js/game/livebattle.js";
import { BASE_STATS, liveMove, moveById } from "../../web/js/game/data.js";
import { realRules } from "../../tools/game_sim/real-rules.mjs";
import { tapHits, tapLine, CARDS } from "../../tools/game_sim/tap-hits.mjs";

const DT = 1 / 30;
const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
/** An area as the game starts one today, with the bands on or off whatever their switch says (`bare`: with no word
 * about them at all). */
const RULES = realRules();
const area = (seed, { roles = false, bare = false, foes = null, id = "willow", auto = true } = {}) => AB.newArea({ area: id, team: fighters(null, wildTeam(rng(seed), 3)), cards: CARDS, ask,
  rand: rng(seed + 1), seed, auto, foes, ...realRules({ roles }), ...(bare ? { roles: undefined } : {}),
  run: { v: 1, seed, level: 1, area: id, seen: [id], cleared: 0, minutes: 0, letters: 0, items: {}, relic: null, cards: 0, beaten: {}, hp: [], loop: 0 } });
/** A foe's health as an area shows it at the start of a run: the card fights take their share off (advbattle.js CARD_TUNE). */
const CARD_HP = RULES.cardMode ? AB.CARD_TUNE[AB.COUNTER.mode].hp : 1;
const shown = (hp) => Math.round(hp * CARD_HP);
const me = (a) => a.inst.mine[a.inst.me];
/** The computer plays as the sims' fighter; `right` the share of battle questions it answers right. */
function play(a, seed, secs, right = 0.9) {
  const r = rng(seed * 7 + 1), out = { events: [], hits: 0, beaten: 0, from: [] };
  for (let i = 0; i < Math.round(secs / DT) && !a.over; i++) {
    const m = me(a);
    const f = a.foes.filter((x) => !x.leave).sort((p, q) => Math.hypot(p.x - m.x, p.y - m.y) - Math.hypot(q.x - m.x, q.y - m.y))[0];
    if (f && i % 30 === 0) AB.input(a, { goTo: { x: f.x, y: f.y } });
    if (i % 20 === 0) AB.input(a, { attack: m.moves[0] });
    if (a.inst.quiz && a.inst.quiz.card) AB.cardAnswer(a, { remembered: r() < right, ms: 4000 }); // (the card fights: a real card, marked by the learner)
    else if (a.inst.quiz) AB.answer(a, r() < right ? a.inst.quiz.q.answer : (a.inst.quiz.q.answer + 1) % 4);
    if (a.inst.aiming) AB.fire(a);
    for (const e of AB.step(a, DT)) {
      out.events.push(e);
      if (e.kind === "foe-down") out.beaten++;
      else if (e.kind === "hit" && e.target === "foe") out.hits++;
      else if (e.kind === "foe-move") out.from.push(Math.hypot(e.x - me(a).x, e.y - me(a).y));
    }
  }
  return out;
}
const mean = (l) => l.reduce((s, x) => s + x, 0) / Math.max(1, l.length);

test("released (the owner, 2026-12-23): a row in PROTOTYPES, quoting the owner and the day", () => {
  const p = PROTOTYPES.adv_foe_roles;
  assert.ok(p && p.released === true && p.since === "2026-12-23");
  assert.match(p.name, /the owner, 2026-12-23/);
  assert.match(p.name, /3 attacks for the ones that are closer/);
});

test("off (as it was before the release): the foes' table is untouched, and an area plays moment for moment as with no switch at all", () => {
  // the table the game reads is the same rows as ever: nothing in it knows of bands
  for (const k of F.FOE_IDS) { if (F.FOES[k].fresh) continue; /* (the second set, prototype adv_foes_new: advfoes2.test.mjs) */ assert.equal(F.FOES[k].band, undefined, k); assert.equal(F.FOES[k].hits, undefined, k); assert.equal(F.FOES[k].zones, undefined, k); }
  assert.equal(F.FOES.inkling.hp, 48); assert.equal(F.FOES.thornhog.reach, 170); assert.equal(F.FOES.page_wisp.keep, 110);
  const a = area(21, { bare: true }), b = area(21, { roles: false });
  assert.equal(a.roles, false);
  assert.equal(a.inst.v2, RULES.v2); assert.equal(a.cardMode, RULES.cardMode); // (the rules everyone plays)
  for (const f of a.foes) { assert.equal(f.row, undefined); assert.equal(f.max, shown(F.FOES[f.kind].hp)); }
  const ea = play(a, 21, 40), eb = play(b, 21, 40);
  assert.deepEqual(ea.events, eb.events);
  assert.ok(ea.events.length > 50);
});

test("every one of the 35 kinds has a band, and its numbers follow it", () => {
  for (const k of F.COMMON_FOES) {
    const t = F.ROLE_TUNE[k], base = F.FOES[k], row = F.roleRow(k);
    assert.ok(t && (t.band === "far" || t.band === "close"), `${k} has a band`);
    assert.equal(row.band, t.band);
    assert.deepEqual(row.moves, base.moves, `${k}: its own moves, unchanged`);
    assert.equal(row.def, base.def); assert.equal(row.speed, base.speed); assert.equal(row.every, base.every); assert.equal(row.role, base.role);
    if (t.band === "far") {
      assert.ok(row.reach >= 150 && row.reach <= 190, `${k}: it shoots from far off (${row.reach})`);
      if (!base.rooted) { assert.ok(row.reach <= F.FAR.reach + 20, `${k}: on the screen of an upright phone when it aims`); assert.ok(row.keep >= 100 && row.keep < row.reach, `${k}: it keeps its distance (${row.keep})`); }
      assert.ok(row.hp <= base.hp, `${k}: a far attacker's health is never raised`);
      assert.equal(row.hp, Math.min(base.hp, F.hpFor(t.hits, base.def)), `${k}: its health from its attacks to fall`);
      assert.ok(t.hits <= 3);
    } else {
      assert.ok(row.reach >= 40 && row.reach <= 90, `${k}: it comes right up (${row.reach})`);
      assert.equal(row.keep, 0, `${k}: it never backs off`);
      assert.ok(t.hits >= 1 && t.hits <= 4);
      if (t.hits >= 2 && k !== "shield_guard") assert.equal(row.hp, F.hpFor(t.hits, base.def), `${k}: its health from its attacks to fall`);
      else assert.ok(row.hp <= base.hp, `${k}: one of a pack, a seal that splits, the shield guard: no more health than without the bands`);
    }
    // its blows are its own, as hard as ever (the first tuning halved a close-up foe's: the real rules do not need it)
    assert.equal(row.atk, base.atk, `${k}: its blows are unchanged`);
    // what the director pays for it and the letters it leaves follow its health, by the director's own rule
    const k6 = (hp) => 6 + hp / 6, want = k === "shield_guard" ? 1 : k6(row.hp) / k6(base.hp);
    assert.ok(Math.abs(row.costK - want) < 1e-9, `${k}: its price follows its health`);
    assert.equal(row.letters, Math.max(1, Math.round(base.letters * want)), `${k}: its letters follow its price`);
    assert.ok(Math.abs(F.foeCost(k) * row.costK - Math.round(k6(base.hp) * (base.traits.pack ? (base.traits.pack[0] + base.traits.pack[1]) / 2 : 1)) * want) < 1e-9);
    if (row.hp < base.hp) assert.ok(row.costK < 1 && row.letters <= base.letters, `${k}: less health, so more of them come and each leaves fewer letters`);
    if (row.hp > base.hp) assert.ok(row.costK > 1 && row.letters >= base.letters, `${k}: more health, so fewer come and each leaves more`);
    // a shape made shorter is still that move's own shape, only smaller
    for (const [mv, z] of Object.entries(t.zones || {})) {
      assert.ok(base.moves.includes(mv), `${k}: ${mv} is its own move`);
      const own = F.foeMove(mv).zone;
      for (const [key, v] of Object.entries(z)) assert.ok(typeof own[key] === "number" && v < own[key], `${k}: ${mv}.${key} is smaller`);
    }
  }
  // close-up attackers have more health than far attackers, as the owner asked: the ordinary ones (3 and 1) four times
  const ordinary = (band, hits) => F.COMMON_FOES.filter((k) => F.ROLE_TUNE[k].band === band && F.ROLE_TUNE[k].hits === hits && k !== "shield_guard");
  const tough = (k) => F.roleRow(k).hp * F.roleRow(k).def;
  assert.ok(ordinary("close", 3).length >= 5 && ordinary("far", 1).length >= 10);
  assert.ok(Math.min(...ordinary("close", 3).map(tough)) > 4 * Math.max(...ordinary("far", 1).map(tough)));
  // and a big one of either band has one attack's worth more
  assert.ok(Math.min(...ordinary("far", 2).map(tough)) > 2 * Math.max(...ordinary("far", 1).map(tough)));
  assert.ok(Math.min(...ordinary("close", 4).map(tough)) > 1.3 * Math.max(...ordinary("close", 3).map(tough)));
  // parts are as they were
  for (const k of F.FOE_IDS.filter((x) => F.FOES[x].part)) assert.equal(F.roleRow(k), F.FOES[k], k);
  // the guardians are not foes of a band
  for (const g of Object.values(F.GUARDIANS)) assert.equal(g.band, undefined);
});

test("on: a foe comes onto the map with its band's health; a split seal's halves and elites keep their own rules", () => {
  const a = area(22, { roles: true, foes: ["thornhog", "page_wisp"] });
  assert.equal(a.roles, true);
  assert.ok(a.foes.length >= 4);
  for (const f of a.foes) {
    assert.equal(f.row, F.roleRow(f.kind));
    assert.equal(f.max, shown(F.roleRow(f.kind).hp), `${f.kind} at the start of a run (no fog yet)`);
  }
  const hog = a.foes.find((f) => f.kind === "thornhog"), wisp = a.foes.find((f) => f.kind === "page_wisp");
  assert.ok(hog.max * hog.def > 4 * wisp.max * wisp.def, "a Thornhog is more than four times as tough as a Page wisp");
  assert.ok(wisp.max < shown(F.FOES.page_wisp.hp), "a Page wisp has less health than without the bands");
});

test("ROLE_HIT is one normal tap by the rules everyone plays, worked out from the engine's own numbers", () => {
  // (a line move's tap, an ordinary creature's attack, the sims' 400 cards, the card fights' share of a foe's health:
  // change any of them, or release a switch that changes a tap, and the bands must be tuned again:
  // node tools/game_sim/adventure-roles-sim.mjs taps --real)
  const tap = liveMove(moveById("tackle"), { v2: RULES.v2 });
  for (const id of ["cinder", "splash", "vine", "zap", "pebble", "shade"]) assert.equal(liveMove(moveById(id), { v2: RULES.v2 }).power, tap.power, `${id} taps as hard as Tackle`);
  const atk = Math.min(...Object.values(BASE_STATS).map((b) => b.atk));
  const one = (tap.power * LB.DAMAGE * (RULES.v2 ? LB.V2_DAMAGE : 1) * atk * LB.cardScale(CARDS)) / CARD_HP;
  assert.ok(Math.abs(F.ROLE_HIT - one) / one < 0.03, `ROLE_HIT ${F.ROLE_HIT} is one tap, ${one.toFixed(0)} by the engine's numbers today`);
  assert.equal(CARDS, 400);
});

test("on: at the start of a run a close-up attacker takes about 3 normal taps and a far attacker 1, by the real rules", () => {
  const taps = (kind, how, more = {}) => tapHits(kind, how, { roles: true, each: 1, seeds: 1, secs: 45, ...more });
  // close-up: a neutral move 3 (hardly ever 2 or 4), a strong one 2, a resisted one 4 at most
  for (const k of ["inkling", "thornhog", "tide_jelly", "lily_leaper"]) {
    const n = taps(k, "neutral"), st = taps(k, "strong"), re = taps(k, "resisted");
    assert.ok(n.n >= 15, `${k}: enough of them fell to count (${n.n})`);
    assert.ok(n.mean >= 2.7 && n.mean <= 3.3 && n.share[3] >= 0.8 && n.share[1] === 0 && n.share[5] === 0, `${k}, neutral: ${tapLine(n)}`);
    assert.ok(st.mean >= 1.7 && st.mean <= 2.3 && st.most <= 3, `${k}, strong: ${tapLine(st)}`);
    assert.ok(re.mean >= 3 && re.mean <= 4.3 && re.share[5] <= 0.2, `${k}, resisted: ${tapLine(re)}`);
  }
  // far: 1 with a neutral or a strong move, every time; never more than 2 when the move is resisted
  for (const k of ["page_wisp", "fog_gull", "lampshell", "puffcap", "hush_moth"]) {
    const n = taps(k, "neutral"), st = taps(k, "strong"), re = taps(k, "resisted");
    assert.ok(n.n >= 30, `${k}: enough of them fell to count (${n.n})`);
    assert.ok(n.share[1] >= 0.97 && n.most <= 2, `${k}, neutral: ${tapLine(n)}`);
    assert.ok(st.share[1] >= 0.97, `${k}, strong: ${tapLine(st)}`);
    assert.ok(re.most <= 2, `${k}, resisted: ${tapLine(re)}`);
  }
  // the big ones take one more: a Jar keeper (far) 2, a Quill knight (close-up) 4
  const jar = taps("jar_keeper", "neutral"), knight = taps("quill_knight", "neutral");
  assert.ok(jar.mean >= 1.7 && jar.mean <= 2.3 && jar.most <= 3, `jar_keeper: ${tapLine(jar)}`);
  assert.ok(knight.mean >= 3.5 && knight.mean <= 4.5, `quill_knight: ${tapLine(knight)}`);
  // without the bands a far one and a close-up one take much the same, the far Lampshell even more
  const off = (kind) => tapHits(kind, "neutral", { roles: false, each: 1, seeds: 1, secs: 45 });
  assert.ok(off("lampshell").mean > off("tide_jelly").mean + 0.5, "today a Lampshell outlasts a Tide jelly");
});

test("on: creatures grow with the cards saved, so a new player needs a tap more and one with 3000 cards a tap less", () => {
  const taps = (kind, how, cards) => tapHits(kind, how, { roles: true, each: 1, seeds: 1, secs: 45, cards });
  for (const k of ["thornhog", "tide_jelly"]) {
    const fresh = taps(k, "neutral", 24), many = taps(k, "neutral", 3000);
    assert.ok(fresh.mean >= 3 && fresh.mean <= 4.2 && fresh.share[5] <= 0.1, `${k}, 24 cards: ${tapLine(fresh)}`);
    assert.ok(many.mean >= 1.8 && many.mean <= 2.5 && many.share[1] <= 0.05, `${k}, 3000 cards: ${tapLine(many)}`);
  }
  for (const k of ["puffcap", "lampshell", "page_wisp"]) {
    const fresh = taps(k, "neutral", 24), res = taps(k, "resisted", 24);
    assert.ok(fresh.share[1] >= 0.97, `${k}, 24 cards: ${tapLine(fresh)}`);
    assert.ok(res.most <= 2, `${k}, 24 cards, resisted: ${tapLine(res)}`);
  }
});

test("on: a close-up attacker begins its attacks close by, a far attacker from far off; today both begin from the middle", () => {
  const fromFor = (kind, roles) => mean([1, 2, 3].flatMap((s) => play(area(400 + s, { roles, foes: [kind] }), 400 + s, 45).from));
  const hogOff = fromFor("thornhog", false), hogOn = fromFor("thornhog", true), wispOn = fromFor("page_wisp", true), wispOff = fromFor("page_wisp", false);
  assert.ok(hogOff > 100 && wispOff > 100, `today a hog (${hogOff.toFixed(0)}) and a wisp (${wispOff.toFixed(0)}) attack from much the same distance`);
  assert.ok(hogOn < 70, `a Thornhog comes right up (${hogOn.toFixed(0)} px)`);
  // (the fighter runs at every foe, and by the real rules fells a wisp in one tap, so it is already on its way to the
  // next one when that one aims: nearer than the wisp would choose, and still twice a hog's distance)
  assert.ok(wispOn > 85 && wispOn <= F.FAR.reach + 1, `a Page wisp shoots from far off, on the screen (${wispOn.toFixed(0)} px)`);
  assert.ok(wispOn - hogOn > 40);
});

test("on: a close-up foe's long shape is a short one (a Thornhog's roll is a short charge), still warned first", () => {
  const a = area(23, { roles: true, foes: ["thornhog"], auto: false });
  const lens = [], warns = [];
  for (let i = 0; i < 30 * 60; i++) {
    const m = me(a), f = a.foes.filter((x) => !x.leave)[0];
    if (f && i % 30 === 0) AB.input(a, { goTo: { x: f.x, y: f.y } });
    AB.step(a, DT);
    for (const z of a.zones) if (z.move === "thorn_roll" && !z.seen) { z.seen = true; lens.push(z.len); warns.push(z.warn); }
    if (m.hp < m.max * 0.4) m.hp = m.max; // (the watcher only watches)
  }
  assert.ok(lens.length > 0, "it rolled");
  assert.ok(Math.max(...lens) <= 96 + 1e-6, `its roll is short (${Math.max(...lens)})`);
  assert.ok(Math.min(...warns) >= F.foeMove("thorn_roll").warn - 1e-9, "its warning is as long as ever");
  assert.equal(F.foeMove("thorn_roll").zone.len, 190, "the move's own table is untouched");
});

test("on: far attackers never pile up: at most two have an attack on its way at once, begun 0.6 s apart", () => {
  const a = area(24, { roles: true, foes: ["page_wisp", "hush_moth", "fog_gull"], auto: false });
  const m = me(a);
  // the area's first far attackers (a secret's guards put aside), set all round the creature, awake and ready; the
  // creature never faints and never fights
  const farOnes = (x) => { x.foes = x.foes.filter((f) => ["page_wisp", "hush_moth", "fog_gull"].includes(f.kind)); };
  farOnes(a);
  assert.ok(a.foes.length >= 4);
  a.foes.forEach((f, k) => Object.assign(f, { x: m.x + Math.cos(k) * 130, y: m.y + Math.sin(k) * 130, state: "chase", nextAt: 0 }));
  let most = 0, starts = [];
  for (let i = 0; i < 30 * 30; i++) {
    for (const e of AB.step(a, DT)) if (e.kind === "foe-move") starts.push(a.inst.time);
    const aiming = new Set(a.zones.filter((z) => !z.landed).map((z) => z.foe));
    most = Math.max(most, aiming.size);
    me(a).hp = me(a).max;
  }
  assert.ok(starts.length >= 6, "they do attack");
  assert.ok(most <= F.FAR.atOnce, `never more than ${F.FAR.atOnce} aiming at once (saw ${most})`);
  for (let i = 1; i < starts.length; i++) assert.ok(starts[i] - starts[i - 1] >= F.FAR.gap - DT - 1e-6, "begun apart");
  // today, the same far attackers: more than two at once
  const b = area(24, { roles: false, foes: ["page_wisp", "hush_moth", "fog_gull"], auto: false });
  const mb = me(b);
  farOnes(b);
  b.foes.forEach((f, k) => Object.assign(f, { x: mb.x + Math.cos(k) * 130, y: mb.y + Math.sin(k) * 130, state: "chase", nextAt: 0 }));
  let mostB = 0;
  for (let i = 0; i < 30 * 30; i++) { AB.step(b, DT); mostB = Math.max(mostB, new Set(b.zones.filter((z) => !z.landed).map((z) => z.foe)).size); me(b).hp = me(b).max; }
  assert.ok(mostB > F.FAR.atOnce, `today they do pile up (${mostB})`);
});

test("on: as many foes are awake at once as ever (8), and the director pays for each by its health", () => {
  assert.equal(F.CROWD.awake, AB.MAX_FOES);
  const most = (roles) => { let n = 0; for (let s = 0; s < 3; s++) { const a = area(600 + s, { roles, auto: false }); const first = a.foes.length;
    for (let i = 0; i < 30 * 90; i++) { AB.step(a, DT); me(a).hp = me(a).max; n = Math.max(n, a.foes.filter((f) => !f.leave && !F.FOES[f.kind].part).length - Math.max(0, first - AB.MAX_FOES)); } } return n; };
  // (nobody fights for 90 s: the director fills the map as far as it may; the foes an area begins with are its own)
  assert.equal(most(true), AB.MAX_FOES, "with the bands the map fills to 8");
  assert.equal(most(false), AB.MAX_FOES, "and without them");
  // a far attacker with less health costs the director less; a close-up one with more health costs it more
  assert.ok(F.roleRow("puffcap").costK < 0.7 && F.roleRow("tide_jelly").costK > 1.5);
});

test("the owner's reward rule holds: on a card the learner marks, wrong brings a foe down in as many attacks as right", () => {
  // (the card fights, prototype adv_cards: the move goes off at full strength either way; the bands change no part of
  // that, so nothing here makes "correct" pay more than answering)
  const count = (right) => { let hits = 0, beaten = 0; for (let s = 0; s < 4; s++) { const r = play(area(500 + s, { roles: true, foes: ["thornhog"] }), 500 + s, 60, right); hits += r.hits; beaten += r.beaten; } return { per: hits / Math.max(1, beaten), beaten }; };
  const right = count(1), wrong = count(0);
  assert.ok(right.beaten > 3 && wrong.beaten > 3);
  assert.ok(Math.abs(right.per - wrong.per) / right.per < 0.25, `marked right ${right.per.toFixed(2)} attacks a foe, marked wrong ${wrong.per.toFixed(2)}`);
  // and what a foe leaves comes from its own row, whatever was answered
  assert.equal(F.roleRow("thornhog").letters, Math.max(1, Math.round(F.FOES.thornhog.letters * F.roleRow("thornhog").costK)));
});
