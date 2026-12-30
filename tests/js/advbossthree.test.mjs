// Three guardians with one idea each (prototype adv_boss_ideas): the Tide leviathan left stranded, Blank Page written on,
// the Ifrit put out at the steam vents.
import "./fixtures/boss-alone.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { ROUND } from "./roundcanvas.mjs";
import * as AB from "../../web/js/game/advbattle.js";
import { FOE_MOVES } from "../../web/js/game/advfoemoves.js";
import { GUARDIANS, IDEA_ROWS } from "../../web/js/game/advfoes.js";
import { TIDE, wetAt } from "../../web/js/game/advboss-tide.js";
import { PAGE, gapAt, inkOf, onClean, onPage, rightToLeft } from "../../web/js/game/advboss-page.js";
import { FIRE, readyVents } from "../../web/js/game/advboss-ifrit.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { realRules } from "../../tools/game_sim/real-rules.mjs";
import { bossDress, dressOf } from "../../web/js/game/advboss-dress.js";
import { DT, guardian, tried } from "../../tools/game_sim/walkout.mjs";
import { joined } from "../../web/js/game/advreach.js";
import { over, propBox } from "../../web/js/game/advsight.js";

const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const areaOf = (area, s, o = {}) => { const rand = rng(s); return AB.newArea({ area, team: fighters(null, wildTeam(rand, 3)), cards: 400, ask, rand, seed: s, auto: false, ...realRules({ jump: false, bossIdeas: true, ...o }), met: o.met || [] }); };
const me = (a) => a.inst.mine[a.inst.me];
const put = (a, x, y) => { AB.input(a, { move: null }); Object.assign(me(a), { x, y, vx: 0, vy: 0 }); if (a.inst.ctl.me) Object.assign(a.inst.ctl.me, { dest: null, path: null }); };
const run = (a, secs, each = () => {}) => { const ev = []; for (let i = 0; i < secs / DT; i++) { for (const c of a.inst.mine) { c.hp = c.max; c.slow = 0; c.stun = 0; } ev.push(...AB.step(a, DT)); if (each(i * DT) === true) break; } return ev; };
const strike = (a, f, dmg = 10) => { const hp = f.hp; AB.hurtFoe(a, f, dmg, []); return hp - f.hp; };
const near = (x, y) => Math.abs(x - y) < 1e-6;
const open = (area, seed, o) => { const a = areaOf(area, seed, o), f = guardian(a); a.foes = [f]; return { a, f }; };
/** A word written on Blank Page: the card answered, then its attack landing. */
const write = (a, f, word, move = "tackle", dmg = 10) => { a.myWord = { text: inkOf(word), n: ((a.myWord && a.myWord.n) || 0) + 1 }; a.myLast = { id: move, n: a.myWord.n }; return strike(a, f, dmg); };

test("each takes its area's place only while the switch is on; health within the owner's twelve hits", () => {
  for (const [area, row] of Object.entries(IDEA_ROWS)) {
    assert.ok(GUARDIANS[area] && GUARDIANS[row], area); assert.equal(GUARDIANS[row].boss, GUARDIANS[area].boss); assert.ok(GUARDIANS[row].fair && GUARDIANS[row].hp <= 650);
    const off = areaOf(area, 3, { bossIdeas: false }); assert.equal(guardian(off).guardian, area); assert.equal(open(area, 3).f.guardian, row);
  }
});

test("every attack of theirs can be walked out of, with no jump, the area's own dangers on", () => {
  for (const area of ["shore", "mines", "ember"]) {
    const out = {};
    for (let s = 1; s <= 3; s++) { const { a, f } = open(area, s); tried(a, f, 60, out, { start: s, reach: 142, cues: true }); }
    if (process.env.SHOW) console.log(area, out);
    for (const [id, t] of Object.entries(out)) { assert.ok(FOE_MOVES.concat([]).some((m) => m.id === id) || t.n, id); assert.ok(t.shut <= Math.max(1, t.n * 0.1), `${area} ${id}: no way out, ${t.shut} of ${t.n}`); assert.ok(t.hit <= Math.max(2, t.n * 0.2), `${area} ${id}: struck ${t.hit} of ${t.n}`); }
  }
});

// ---------- the Tide leviathan ----------
/** Run till it has leapt at a spot that is dry (or wet), the player standing there and stepping off in time. */
function leapt(a, f, dry) {
  let from = null;
  run(a, 60, () => {
    const s = f.adv; if (!s || !s.set) return false;
    if (["dry", "back"].includes(s.mode) && dry) return true;
    const z = a.zones.find((q) => q.move === "lev_leap" && !q.landed);
    if (z) { from = z; if (z.t > 1) put(a, f.x + 6, f.y + 60); if (z.t < 0.1 && wetAt(a, s, z.x, z.y + 4) === dry) z.t = 0; return false; }
    if (from && !dry && s.mode === "swim") return true;
    from = null;
    for (let r = 30; r < 170; r += 8) for (let q = 0; q < 24; q++) { const x = f.x + Math.cos(q * 0.2618) * r, y = f.y + Math.sin(q * 0.2618) * r; if (wetAt(a, s, x, y) !== dry && wetAt(a, s, x, y + 4) !== dry && a.ground.canStand(a.map, x, y, { type: me(a).type, species: me(a).species })) { put(a, x, y); return false; } }
    return false;
  });
}
test("the leviathan comes with the tide, foam first, and swims only where there is water", () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const { a, f } = open("shore", seed); let foam = false, off = 0, n = 0;
    run(a, 2.5, () => { foam ||= a.hazard.cues.some((c) => c.part === "tide" && !c.acted && c.shape.set.size > 40); assert.ok(!f.adv.set || !f.adv.set.size, "no water yet"); });
    assert.ok(foam && f.hidden, "warned, and not here yet");
    run(a, 25, () => { if (f.adv.mode !== "swim") return; n++; if (!wetAt(a, f.adv, f.x, f.y)) off++; });
    assert.ok(n > 100 && off <= n * 0.02, `seed ${seed}: out of the water ${off} of ${n}`); assert.equal(a.hazard.parts.tide.state, "flood");
  }
});
test("in its new pictures it slides off the sand as it lay, and turns to the sea only as it comes upright", () => {
  let turned = 0;
  for (const seed of [2, 3, 4, 5, 6]) {
    const { a, f } = open("shore", seed, { drawn: true }); run(a, 4); if (!a.drawn) assert.fail("not drawn"); leapt(a, f, true);
    let lay = 0, was = 0, bad = 0; run(a, 9, () => { const v = f.show; if (v.tide === "dry") lay = f.face; if (v.tide === "back") { if (v.t < 5 / 8 && f.face !== lay) bad++; if (was && was !== f.face) turned++; was = f.face; } return f.adv.mode === "swim"; });
    assert.equal(bad, 0);
  }
  assert.ok(turned > 0, "some of them had to turn");
});
test("on sand it strands itself and every hit counts for more; in the water a hit still does some damage", () => {
  const { a, f } = open("shore", 2); run(a, 4);
  assert.ok(near(strike(a, f), 10 * TIDE.wet));
  leapt(a, f, true); assert.equal(f.adv.mode, "dry"); assert.ok(!wetAt(a, f.adv, f.x, f.y));
  const got = [strike(a, f), strike(a, f), strike(a, f)]; assert.ok(near(got[0], 10 * TIDE.dry) && got[1] > got[0] && got[2] > got[1], got.join());
  let on = 0; run(a, 9, () => { if (f.adv.mode === "dry") on += DT; else if (f.adv.mode === "swim") return true; }); assert.ok(on > TIDE.strandS - 0.4 && on <= TIDE.strandS + 0.1, `${on}`); assert.equal(f.adv.mode, "swim"); assert.ok(wetAt(a, f.adv, f.x, f.y), "back in the water");
});
test("half beaten the water is all round but for sandbars, and the sand it crashes on is washed away for a while", () => {
  let bars = 0;
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const { a, f } = open("shore", seed); run(a, 4); const before = f.adv.set.size; f.hp = f.max * 0.45;
    run(a, TIDE.comes + 4, () => f.adv.act2 && !f.adv.next && f.adv.set.size > before); assert.ok(f.adv.set.size > before * 1.4, `seed ${seed}`);
    for (const b of f.adv.bars) { assert.ok(!wetAt(a, f.adv, b.x, b.y), "a bar is dry"); assert.ok(a.ground.canStand(a.map, b.x, b.y, { type: "tide", species: null })); } bars += f.adv.bars.length;
    if (seed > 3) continue;
    leapt(a, f, true); const at = { x: f.x, y: f.y }; assert.ok(!wetAt(a, f.adv, at.x, at.y), "it lies on dry sand"); run(a, TIDE.strandS + TIDE.backS + 1.4); assert.ok(wetAt(a, f.adv, at.x, at.y), "that sand is under water"); run(a, TIDE.washS + 2, () => !f.adv.set.has(Math.floor(at.y / 16) * a.map.cols + Math.floor(at.x / 16))); assert.ok(!wetAt(a, f.adv, at.x, at.y), "and comes back");
  }
  assert.ok(bars / 8 >= 2.5, `${bars / 8} bars a fight`);
});
test("beaten, its water goes out and the bay's own tide goes on", () => {
  const { a, f } = open("shore", 1), low = a.hazard.parts.tide.low; run(a, 4); assert.notEqual(a.hazard.parts.tide.low, low);
  strike(a, f, 1e6); assert.ok(f.leave || f.worn || f.hp <= 0);
  a.over = false; // (as in a journey, where the roads on rise and the level goes on)
  run(a, 0.9); assert.equal(a.hazard.parts.tide.state, "flood", "it goes under in its own water first");
  run(a, 0.5); assert.equal(a.hazard.parts.tide.low, low); assert.equal(a.hazard.parts.tide.state, "ebb");
});

test("the first moment it can be seen, it is already swimming", () => {
  const { a, f } = open("shore", 1); let first = null;
  run(a, TIDE.comes + 1, () => { if (f.show && !f.hidden) { first = f.show.tide; return true; } return false; });
  assert.equal(first, "swim");
});

test("it keeps to water long enough for it, not to puddles and straits", () => {
  let swims = 0, tight = 0;
  for (let seed = 1; seed <= 24; seed++) {
    const { a, f } = open("shore", seed), rand = rng(seed * 7); let next = 0; f.hp = f.max * (seed % 2 ? 1 : 0.45);
    run(a, 30, (t) => {
      if (t >= next) { next = t + 2; const q = rand() * 6.28, r = 40 + rand() * 100, x = f.x + Math.cos(q) * r, y = f.y + Math.sin(q) * r; if (a.ground.canStand(a.map, x, y, { type: me(a).type, species: me(a).species })) put(a, x, y); }
      if (!f.show || f.show.tide !== "swim" || f.show.fly) return;
      let n = 0; for (let dx = -56; dx <= 56; dx += 16) if (wetAt(a, f.adv, f.x + dx, f.y)) n++;
      swims++; if (n < 4) tight++;
    });
  }
  assert.ok(swims > 9000 && tight / swims < 0.04, `${tight} of ${swims}`); // (it was one in five)
});

test("only worn down (adv_finishers), it keeps its water until the finishing blow", () => {
  const { a, f } = open("shore", 1, { finish: true }), low = a.hazard.parts.tide.low; run(a, 4);
  a.paid = { foe: f.id, till: 1e9 }; for (let k = 0; k < 400 && !f.worn; k++) strike(a, f, 1e6); // (a paid blow, begun while it lay on the sand: advtrick.js)
  assert.ok(f.worn && !f.leave); run(a, 3); assert.equal(a.hazard.parts.tide.state, "flood"); assert.notEqual(a.hazard.parts.tide.low, low);
  f.worn = null; f.leave = 1e-6; run(a, 1.5); assert.equal(a.hazard.parts.tide.low, low);
});

// ---------- Blank Page ----------
test("words are written however the card was marked, and fill the page exactly as its health goes", () => {
  for (const remembered of [true, false]) {
    const { a, f } = open("mines", 2); f.hp = f.max; put(a, f.x + 40, f.y); let asked = 0;
    a.inst.quiz = { side: "me", card: true, move: me(a).moves[0], uid: "x" }; AB.cardAnswer(a, { remembered, ms: 3000, word: "sea" }); asked++;
    assert.equal(a.myWord.text, "sea"); assert.equal(a.myWord.n, asked);
  }
  const a1 = open("mines", 2), a2 = open("mines", 2); assert.equal(write(a1.a, a1.f, "sea"), write(a2.a, a2.f, "sea"));
  const { a, f } = a1; run(a, 0.1); const moves = ["tackle", "cinder"]; let i = 0;
  while (f.hp > f.max * 0.55) { write(a, f, `word${i}`, moves[i++ % 2], 40); assert.equal(f.show.words.length, Math.min(PAGE.slots, Math.ceil((1 - f.hp / f.max) * PAGE.slots - 1e-6))); }
  assert.ok(f.show.words.every((w) => /^word\d/.test(w.w)));
});
test("a card answered quickly writes its word all the same", () => {
  const { a } = open("mines", 2); a.inst.quiz = { side: "me", card: true, move: me(a).moves[0], uid: "x" }; AB.cardAnswer(a, { remembered: true, ms: 30, word: "sea" }); assert.ok(a.myWord);
});
test("long words, right-to-left words, a hit with no card, and the same word again and again", () => {
  assert.equal(inkOf("  <b>the</b>\n sea "), "the sea"); assert.equal(inkOf(""), null); assert.equal(inkOf(undefined), null); assert.equal(inkOf("   "), null);
  assert.equal(inkOf({ text: "sea", uid: "u1" }), "sea"); assert.equal(inkOf({}), null); // (the real cards hand over the whole word, not its text)
  assert.ok(Array.from(inkOf("Donaudampfschifffahrtsgesellschaftskapitän")).length <= 28); assert.equal(inkOf("مدرسة"), "مدرسة");
  assert.ok(rightToLeft("مدرسة") && rightToLeft("שלום") && !rightToLeft("sea") && !rightToLeft("海") && !rightToLeft(null));
  const { a, f } = open("mines", 3); run(a, 0.1); a.myWord = undefined; const none = strike(a, f, 60); assert.ok(near(none, 60 * PAGE.plain)); assert.ok(f.show.words.length >= 1 && f.show.words.every((w) => w.w === null), "a stroke of the pen");
  const one = write(a, f, "sea", "tackle", 40), two = write(a, f, "sea", "cinder", 40); assert.equal(one, two, "few cards: the same word counts the same");
});
test("in a gap the word echoes and is written again; the same attack twice running writes over the last word", () => {
  const { a, f } = open("mines", 4); run(a, 30, () => f.adv && f.adv.gaps.length > 0); const g = f.adv.gaps[0]; assert.ok(g);
  put(a, g.x, g.y); assert.equal(gapAt(f.adv, me(a).x, me(a).y), g); const hp = f.hp, one = write(a, f, "sea", "tackle", 40); assert.ok(near(one, 40 * PAGE.plain));
  a.zones = []; f.nextAt = 1e9; const said = run(a, PAGE.echoAt + 0.2); assert.ok(near(hp - f.hp, 40 * PAGE.plain * (1 + PAGE.echo)), `${hp - f.hp}`); assert.ok(said.some((e) => e.kind === "say" && e.taught === "blank_page"));
  put(a, g.x, g.y); assert.ok(write(a, f, "fish", "cinder", 40) > 0); assert.equal(f.adv.gaps.includes(g) && g.left > 0, false, "the gap is full"); assert.ok(f.show.floor.some((q) => q.w === "fish"));
  run(a, 1); put(a, g.x + 90, g.y); const x = write(a, f, "one", "shot", 40), y = write(a, f, "two", "shot", 40); assert.ok(near(y, x * PAGE.over) && y > 0);
});
test("half full it lies down; the lane it slaps is rubbed clean, and what is written there echoes", () => {
  for (const seed of [1, 2, 3, 4]) {
    const { a, f } = open("mines", seed); run(a, 1); f.hp = f.max * 0.49; let z = null;
    run(a, 30, () => { if (f.adv.mode === "lies") put(a, f.x + 20, f.y + 34); z = a.zones.find((q) => q.move === "page_half") || z; return !!(f.adv.clean); });
    assert.equal(f.adv.mode, "lies", `seed ${seed}`); assert.ok(z && z.lane === 2 && z.warn >= 1.5, "the lane you were on"); assert.ok(onPage(f, f.x + 40, f.y) && onClean(f, f.adv, f.x + 40, f.y + 31) && !onClean(f, f.adv, f.x + 40, f.y));
    f.nextAt = 1e9; put(a, f.x + 20, f.y + 31); write(a, f, "sea", "tackle", 20); assert.equal(f.adv.echoes.length, 1); run(a, 1.2); put(a, f.x, f.y); write(a, f, "sky", "cinder", 20); assert.equal(f.adv.echoes.length, 0);
  }
});

// ---------- the Ifrit ----------
test("vents crack open round the fight, and the first bursts under it: put out, it can't attack and hits count for more", () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const { a, f } = open("ember", seed); const said = run(a, 4, () => f.adv && f.adv.mode === "out");
    assert.ok(f.adv.vents.length >= 3, `seed ${seed}: ${f.adv.vents.length} vents`); assert.equal(f.adv.mode, "out", `seed ${seed}`); assert.ok(said.some((e) => e.kind === "hazard" && e.what === "warn"), "warned as any vent");
    let zones = 0, on = 0; if (seed > 2) continue;
    const got = [strike(a, f), strike(a, f), strike(a, f)]; assert.ok(near(got[0], 10 * FIRE.out) && got[1] > got[0] && got[2] > got[1]);
    run(a, 8, () => { if (f.adv.mode !== "out") return true; on += DT; zones += a.zones.filter((q) => q.foe === f.id && !q.landed).length; }); assert.equal(zones, 0); assert.ok(Math.abs(on - FIRE.out1) < 0.2, `${on}`);
    run(a, FIRE.flareS + 0.2); assert.equal(f.adv.mode, "burns"); assert.ok(near(strike(a, f), 10 * FIRE.burns));
  }
});
test("a vent only boils under it, goes dry once it has burst, and is dry for longer later on", () => {
  const { a, f } = open("ember", 1); run(a, 9, () => f.adv.mode === "burns" && f.adv.back > 0); const s = f.adv, first = s.vents[0], v = () => a.hazard.parts.vents.list.find((o) => o.id === first);
  assert.ok(v().quiet, "used"); f.nextAt = 1e9; a.zones = [];
  const next = readyVents(a, s, f.x, f.y)[0]; assert.ok(next && next.id !== first);
  put(a, f.x - 200, f.y); run(a, 1); f.x = next.x; f.y = next.y; put(a, next.x + 60, next.y); run(a, 3, () => s.mode === "out"); assert.equal(s.mode, "out");
  f.hp = f.max * 0.4; f.adv.act2 = true; assert.ok(FIRE.dry2 > FIRE.dry1 * 2);
});
test("beaten, its vents close; the springs' own stay", () => {
  const { a, f } = open("ember", 1), n = a.hazard.parts.vents.list.length; run(a, 0.2); assert.ok(a.hazard.parts.vents.list.length >= n + 3); strike(a, f, 1e6); assert.equal(a.hazard.parts.vents.list.length, n);
});
test("half beaten he walks round the vents, and leaps: onto a vent he is put out, beside one he isn't", () => {
  const stand = (a, x, y) => a.ground.canStand(a.map, x, y, { type: me(a).type, species: me(a).species });
  const readyFar = (a, f, x, y) => a.hazard.parts.vents.list.every((v) => Math.hypot(v.x - x, v.y - y) > FIRE.land + 30);
  for (const seed of [1, 2, 3]) for (const onVent of [true, false]) {
    const { a, f } = open("ember", seed); run(a, 9); f.hp = f.max * 0.45; let leaps = 0, out = 0, z0 = null;
    run(a, 60, () => {
      const z = a.zones.find((q) => q.move === "fire_leap" && !q.landed);
      if (z) { if (z !== z0) { z0 = z; leaps++; } if (z.t > 0.5 && !z.moved) { z.moved = true; put(a, z.x + 46, z.y); } return false; }
      if (f.adv.mode === "out") { if (leaps) { out++; return true; } return false; }
      if (a.zones.some((q) => !q.landed) || f.adv.mode !== "burns") return false;
      if (onVent) { const v = readyVents(a, f.adv, me(a).x, me(a).y).filter((q) => !q.telling)[0]; if (v && stand(a, v.x, v.y)) put(a, v.x, v.y); }
      else for (let q = 0; q < 24; q++) { const x = f.x + Math.cos(q) * (50 + q * 3), y = f.y + Math.sin(q) * (50 + q * 3); if (stand(a, x, y) && readyFar(a, f, x, y)) { put(a, x, y); break; } }
      return !onVent && leaps >= 3;
    });
    assert.ok(leaps > 0, `seed ${seed}: he leaps`); assert.equal(out > 0, onVent, `seed ${seed}, ${onVent ? "onto" : "beside"} a vent`);
  }
});

test("each says one short line, the first time a player ever sees its trick, and never again", () => {
  for (const [area, boss] of [["shore", "tide_leviathan"], ["mines", "blank_page"], ["ember", "ifrit"]]) for (const met of [[], [boss]]) {
    const { a, f } = open(area, 2, { met }); const says = [];
    says.push(...run(a, 40, () => { if (area === "mines" && f.adv && f.adv.gaps.length) { const g = f.adv.gaps[0]; put(a, g.x, g.y); if (!f.adv.echoes.length) write(a, f, "sea", ["tackle", "cinder"][(a.n = (a.n || 0) + 1) % 2], 2); } if (area === "shore" && f.adv && f.adv.mode === "swim") leapt(a, f, true); }));
    const said = says.filter((e) => e.kind === "say"); assert.ok(said.length <= (met.length ? 0 : 1), `${area}: ${said.map((e) => e.text)}`); if (area !== "shore" && !met.length) assert.equal(said.length, 1, area); for (const e of said) assert.ok(e.text.length <= 48);
  }
});
test("with finishing moves on (adv_finishers) each can be worn down and beaten, and nothing breaks", () => {
  for (const area of ["shore", "mines", "ember"]) {
    const { a, f } = open(area, 2, { finish: true }); run(a, 5); let n = 0;
    for (let i = 0; i < 80 && !f.leave; i++) { if (f.worn) { n++; f.worn = null; f.hp = Math.max(1, f.hp - f.max * 0.2); } a.myWord = { text: "sea", n: i + 1 }; a.myLast = { id: i % 2 ? "tackle" : "cinder", n: i + 1 }; if (area === "ember" && f.adv.mode === "burns") { f.adv.mode = "out"; f.adv.at = a.inst.time; f.show.fire = "out"; } AB.hurtFoe(a, f, f.max * 0.09, []); run(a, 0.6); } // (the Ifrit only once he is put out: advtrick.js)
    assert.ok(n > 0, `${area}: worn ${n} times`);
  }
});
test("every moment of each can be drawn, and a word is made smaller to fit, never cut off", () => {
  const texts = [], g = new Proxy({ ...ROUND, canvas: {}, scaleX: 1 }, { get: (o, k) => (k === "measureText" ? (w) => ({ width: w.length * 6 }) : k === "fillText" ? (w) => texts.push([w, o.direction, o.k]) : k === "scale" ? (x) => { o.k = x; } : k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
  const D = bossDress({ ctx: g, strip: () => ({ img: {}, n: 6, size: 96 }) }), fr = { img: {}, sx: 0, size: 96 }, seen = new Set(), long = "Donaudampfschiffahrt";
  for (const [area, key] of [["shore", "tide"], ["mines", "page"], ["ember", "fire"]]) {
    const { a, f } = open(area, 2); let i = 0;
    run(a, 45, (t) => {
      if (t > 20) f.hp = Math.min(f.hp, f.max * 0.45);
      if (area === "mines" && Math.floor(t * 30) % 40 === 0) write(a, f, [long, "مدرسة", "sea", null][i++ % 4], ["tackle", "cinder"][i % 2], 6);
      const v = AB.view(a), q = v.adv.foes.find((o) => o.id === f.id); if (!q || !q.show) return; assert.equal(dressOf(q), key);
      D.ground(v, t * 1000); D.frame(q, t * 1000); if (!q.hidden) D.picture(q, t * 1000, fr, Math.round(q.x), Math.round(q.y)); D.fx(v, t * 1000); D.noShadow(q); D.bar(q); seen.add(`${key} ${q.show[key]}`);
    });
  }
  for (const k of ["tide gone", "tide swim", "page stands", "page falls", "page lies", "fire burns", "fire out", "fire flares"]) assert.ok(seen.has(k), k);
  assert.ok(texts.some(([w, , k]) => w === long && k < 1), "the long word whole, and smaller"); assert.ok(texts.some(([w, d]) => w === "مدرسة" && d === "rtl")); assert.ok(texts.every(([w, d]) => w !== "sea" || d === "ltr"));
});

test("the Ifrit's vents on clear ground, 24 maps with the levels plain and new: nothing over or against one, open ground round it, reachable", () => {
  for (const lv of [false, true]) for (let seed = 1; seed <= 24; seed++) {
    const { a, f } = open("ember", seed, { jump: lv, high: lv, floors: lv, levelArt: lv }), from = { ...me(a) }; run(a, 0.2);
    const l = a.hazard.parts.vents.list.filter((v) => v.boss), at = `seed ${seed}${lv ? ", new levels" : ""}`;
    assert.ok(l.length >= FIRE.least && l.length <= FIRE.vents, `${at}: ${l.length} vents`);
    for (const v of l) {
      const pic = { x0: v.x - 24, y0: v.y - 44, x1: v.x + 24, y1: v.y + 4 }, on = a.map.props.filter((p) => over(propBox(p), pic));
      assert.deepEqual(on.map((p) => p.id), [], `${at}: something stands over a vent`);
      assert.ok(!a.things.some((t) => over({ x0: t.x - 12, y0: t.y - 24, x1: t.x + 12, y1: t.y + 2 }, pic)), `${at}: one of the level's things on a vent`);
      for (let y = -14; y <= 14; y += 7) for (let x = -26; x <= 26; x += 13) assert.ok(a.ground.canStand(a.map, v.x + x, v.y + y, { type: "grove" }), `${at}: no open ground beside a vent`);
      assert.ok(a.hazard.parts.vents.list.every((o) => o === v || Math.hypot(o.x - v.x, o.y - v.y) > 50), `${at}: two vents in one place`);
      assert.ok(joined(a, { x: from.x, y: from.y }, v.x, v.y, (x, y) => a.ground.canStand(a.map, x, y, { type: "grove" })) || joined(a, f.home, v.x, v.y, (x, y) => a.ground.canStand(a.map, x, y, { type: "grove" })), `${at}: a vent out of reach`);
    }
  }
});

test("the leviathan's leap: it is really on its way in the last third of a second, and lands where its circle was", () => {
  let dry = 0;
  for (const seed of [1, 2, 3, 4]) {
    const { a, f } = open("shore", seed); let z0 = null, was = null, far = 0;
    run(a, 25, () => {
      const z = a.zones.find((q) => q.move === "lev_leap" && !q.landed), s = f.show || {};
      if (z) { if (z0 !== z) { z0 = z; was = { x: f.x, y: f.y }; } if (z.warn - z.t > TIDE.flyS + DT * 2) { assert.equal(s.fly == null, true); if (z.t > DT * 2) assert.ok(s.under); } else if (s.fly != null) far = Math.max(far, s.fly); }
      else if (z0 && f.adv.mode === "dry") { assert.ok(Math.hypot(f.x - z0.x, f.y - z0.y - 4) <= TIDE.ashore + 2, "in its circle, or slid clear of the water"); assert.equal(s.fly, null); dry++; z0 = null; }
    });
    assert.ok(far > 0.8, `seed ${seed}: it flew ${far}`);
  }
  assert.ok(dry >= 4, `${dry} landings on sand`);
});
