// Adventure mode, phase 1 (prototype "adventure"; game/ADVENTURE-PLAN.md): the run's rules (adventure.js), its foes
// (advfoes.js), the area engine (advbattle.js) and how it is wired to the Battle screen.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as A from "../../web/js/game/adventure.js";
import { FOES, FOE_MOVES, GUARDIANS, AREA_FOES, foeMove } from "../../web/js/game/advfoes.js";
import * as AB from "../../web/js/game/advbattle.js";
import * as battlemap from "../../web/js/game/battlemap.js";
import { MOVES } from "../../web/js/game/data.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { HIT_UP } from "../../web/js/game/crowdbattle.js";

const src = (p) => readFileSync(new URL(`../../web/js/${p}`, import.meta.url), "utf8");
const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const area = (seed = 7) => { const rand = rng(seed); return AB.newArea({ team: fighters(null, wildTeam(rand, 3)), cards: 400, ask, rand, seed, auto: true }); };

test("the fog thickens with time and with each area cleared; costs and letters grow with it", () => {
  assert.equal(A.fogOf(0, 1, 0), 1);
  assert.ok(A.fogOf(10, 1, 0) > A.fogOf(5, 1, 0));
  assert.ok(A.fogOf(10, 3, 0) > A.fogOf(10, 1, 0), "Storm thickens faster than Breeze");
  assert.ok(A.fogOf(0, 1, 2) > A.fogOf(0, 1, 1));
  assert.ok(A.satchelCost(2) > A.satchelCost(1));
  assert.ok(A.lettersFor(8, 2) > A.lettersFor(8, 1));
});

test("adventure.js still gives the items by name (advitems.js has them: tests/js/adventure-items.test.mjs)", () => {
  assert.equal(A.ITEM_IDS.filter((id) => A.itemById(id).tier === "common" && !A.itemById(id).proto).length, 13); // (three more wait behind prototype adv_jump) (16 until the Capsule pouch, the Muffle scarf and the Bright button went, 2026-12-13)
  const r = rng(3);
  for (let i = 0; i < 200; i++) assert.equal(A.itemById(A.rollItem(r)).tier, "common");
  assert.ok(A.amount({ lucky_feather: 9 }, "lucky_feather") < 1, "a 'less' item never reaches 100%");
  assert.ok(A.amount({ pebble_charm: 2 }, "pebble_charm") > A.amount({ pebble_charm: 1 }, "pebble_charm"));
});

test("a seal counts answered real cards, but not redos nor answers quicker than a second apart", () => {
  const s = A.newSeal(3, 0);
  assert.equal(A.sealAnswer(s, { remembered: true }, 500), false); // (too quick after opening)
  assert.equal(s.got, 0);
  A.sealAnswer(s, { remembered: false }, 2000);
  A.sealAnswer(s, { remembered: true, redo: true }, 4000);
  assert.equal(s.got, 1, "a wrong answer counts (the cards are the price, not a test); a redo doesn't");
  A.sealAnswer(s, { remembered: true }, 6000);
  assert.equal(A.sealAnswer(s, { remembered: true }, 8000), true);
});

test("foe moves are kept out of the creatures' moves, as raid boss moves are", () => {
  for (const id of Object.keys(FOE_MOVES)) assert.ok(!MOVES.some((m) => m.id === id), `${id} is a creature move`);
  for (const [id, f] of Object.entries(FOES)) for (const m of f.moves) assert.ok(foeMove(m), `${id}: ${m}`);
  for (const k of [...AREA_FOES.willow.locals, ...AREA_FOES.willow.makings]) assert.ok(FOES[k], k);
  assert.equal(GUARDIANS.willow.boss, "silat");
});

test("a run: foes roam and fight, letters drop, a satchel opens with letters and a card, the Waystone wakes the guardian", () => {
  const a = area();
  assert.ok(a.foes.length >= 5 && a.foes.length <= AB.MAX_FOES);
  assert.equal(a.things.filter((t) => t.kind === "waystone").length, 1);
  const kinds = {};
  for (let i = 0; i < 60 * 60 && !a.over; i++) {
    const m = a.inst.mine[a.inst.me];
    const f = a.foes.filter((x) => !x.leave).sort((p, q) => Math.hypot(p.x - m.x, p.y - m.y) - Math.hypot(q.x - m.x, q.y - m.y))[0];
    if (f && i % 30 === 0) AB.input(a, { goTo: { x: f.x, y: f.y } });
    if (i % 20 === 0) AB.input(a, { attack: m.moves[0] });
    if (a.inst.quiz) AB.answer(a, a.inst.quiz.q.answer);
    if (a.inst.aiming) AB.fire(a);
    for (const e of AB.step(a, 1 / 60)) kinds[e.kind] = (kinds[e.kind] || 0) + 1;
  }
  assert.ok(kinds["foe-move"] > 0, "foes attack");
  assert.ok(kinds["foe-down"] > 0, "foes are beaten");
  assert.ok(a.run.letters > 0, "letters are picked up");
  for (const f of a.foes) assert.ok(f.hp <= f.max && f.hp >= 0);

  a.run.letters = 999;
  const sat = a.things.find((t) => t.kind === "satchel");
  const m = a.inst.mine[a.inst.me];
  Object.assign(m, { x: sat.x, y: sat.y });
  assert.equal(AB.openSeal(a, sat.id).ok, true);
  assert.equal(AB.view(a).adv.shield, true, "the shield is up while the cards are open");
  let ev = []; // (SATCHEL_CARDS cards: 10 since the owner's 2026-12-13 "chest should take 10 cards to open")
  for (let k = 1; k <= A.SATCHEL_CARDS; k++) ev = AB.sealAnswer(a, { remembered: true }, Date.now() + 5000 + 3000 * k);
  assert.ok(ev.some((e) => e.kind === "satchel") && ev.some((e) => e.kind === "item"));
  assert.ok(a.run.letters < 999);
  AB.closeSeal(a);
  assert.equal(AB.view(a).adv.shield, false);

  const way = a.things.find((t) => t.kind === "waystone");
  Object.assign(m, { x: way.x, y: way.y });
  AB.openSeal(a, way.id);
  let woke = [];
  for (let k = 1; k <= A.WAYSTONE_CARDS; k++) woke = AB.sealAnswer(a, { remembered: true }, Date.now() + 10000 + 3000 * k);
  assert.ok(woke.some((e) => e.kind === "guardian"));
  assert.ok(a.foes.some((f) => f.guardian));
});

test("a river current carries foes as it carries the team: Tide foes half as far, flyers not at all", () => {
  // One foe set down, dizzy, on the willow river's south current (with more of it below) as far from the player as can
  // be; one second later.
  const drift = (set = () => {}) => {
    const a = area();
    a.crossings = []; a.nextLog = 1e9; // (the current alone: no bridges, pads nor floating logs)
    const m = a.inst.mine[a.inst.me];
    let best = null;
    for (let i = 0; i < a.map.tiles.length; i++) {
      if ([0, 1, 2, 3].some((k) => a.map.tiles[i + k * a.map.cols] !== "current_s")) continue; // (river below it, to drift along)
      const x = (i % a.map.cols) * 16 + 8, y = Math.floor(i / a.map.cols) * 16 + 8, d = Math.hypot(x - m.x, y - m.y);
      if (!best || d > best.d) best = { x, y, d };
    }
    assert.ok(best, "the willow river has a south current");
    const f = a.foes[0];
    Object.assign(f, { x: best.x, y: best.y, state: "wander", act: null, dizzy: 5, fly: false }); // (dizzy: it stands still, so only the water moves it)
    set(f);
    const y0 = f.y, x0 = f.x;
    for (let i = 0; i < 60; i++) AB.step(a, 1 / 60);
    return { dx: f.x - x0, dy: f.y - y0 };
  };
  const plain = drift((f) => { f.type = "ember"; });
  assert.ok(plain.dy > 20 && Math.abs(plain.dx) < 0.5, `carried south: ${JSON.stringify(plain)}`);
  const tide = drift((f) => { f.type = "tide"; }).dy;
  assert.ok(tide > plain.dy * 0.4 && tide < plain.dy * 0.6, `a Tide foe half as far: ${tide} vs ${plain.dy}`);
  assert.ok(Math.abs(drift((f) => { f.fly = true; }).dy) < 0.5, "a flyer is not carried");
});

test("secrets: a bramble tunnel hides a satchel until its Thornhogs are beaten; a fairy ring heals once its Puffcap is", () => {
  for (const seed of [7, 11, 23]) {
    const a = area(seed);
    const tunnel = a.things.find((t) => t.kind === "tunnel"), fairy = a.things.find((t) => t.kind === "fairy");
    assert.ok(tunnel && fairy, `seed ${seed}: both secrets are placed`);
    assert.ok(a.foes.length <= AB.START_FOES, "the guards count among the first foes");
    const hidden = a.things.find((t) => t.in === tunnel.id);
    assert.ok(hidden && hidden.kind === "satchel" && hidden.hidden, "a satchel waits inside the tunnel");
    const hogs = a.foes.filter((f) => f.guard === tunnel.id), puff = a.foes.filter((f) => f.guard === fairy.id);
    assert.deepEqual(hogs.map((f) => f.kind), ["thornhog", "thornhog"]);
    assert.deepEqual(puff.map((f) => f.kind), ["puffcap"]);
    // nothing else about: the other foes gone, the shield's after-moment kept up (no new foes, nothing hurts)
    a.foes = [...hogs, ...puff];
    a.popUntil = 1e9;
    const m = a.inst.mine[a.inst.me];
    Object.assign(m, { x: hidden.x, y: hidden.y });
    assert.ok(!AB.nearThing(a) || AB.nearThing(a).thing !== hidden.id, "the hidden satchel can't be opened");
    const ev = [];
    AB.hurtFoe(a, hogs[0], 1e6, ev);
    assert.ok(hidden.hidden && !tunnel.open, "one Thornhog left: still closed");
    AB.hurtFoe(a, hogs[1], 1e6, ev);
    assert.ok(tunnel.open && !hidden.hidden, "both beaten: the brambles wither");
    assert.ok(ev.some((e) => e.kind === "secret" && e.what === "tunnel"));
    const near = AB.nearThing(a);
    assert.equal(near && near.thing, hidden.id, "now it can be opened...");
    assert.equal(near.cards, A.SATCHEL_CARDS, "...with real cards, as any satchel");
    // the fairy ring: nothing while its Puffcap keeps it, a steady heal once it is beaten
    Object.assign(m, { x: fairy.x, y: fairy.y + HIT_UP, hp: Math.round(m.max / 2) });
    a.inst.ai.me = null; // (the computer stops playing it: it stays there)
    const hp0 = m.hp;
    for (let i = 0; i < 60; i++) AB.step(a, 1 / 60);
    assert.ok(Math.abs(m.hp - hp0) < 1, `no heal yet: ${hp0} -> ${m.hp}`);
    AB.hurtFoe(a, puff[0], 1e6, ev);
    assert.ok(fairy.open);
    for (let i = 0; i < 60; i++) AB.step(a, 1 / 60);
    const gain = (m.hp - hp0) / m.max;
    assert.ok(gain > 0.03 && gain < 0.05, `heals about 4% a second: ${gain}`);
  }
});

test("the cave behind the great falls: walk in behind the curtain, the water parts on the cave, a satchel waits at its mouth", () => {
  for (const seed of [7, 11, 23]) {
    const a = area(seed);
    const falls = a.things.find((t) => t.kind === "falls"), p = a.map.props.find((q) => q.id === "great_falls");
    assert.ok(falls && p, `seed ${seed}: the falls and its secret`);
    const satchel = a.things.find((t) => t.in === falls.id);
    assert.ok(satchel && satchel.hidden && !p.alt, "hidden, the curtain whole");
    assert.ok(battlemap.canStand(a.map, falls.x, falls.y, { type: "grove", species: "quad" }), "the way in behind the curtain is open ground");
    assert.ok(!battlemap.canStand(a.map, falls.x - 40, falls.y, { type: "grove", species: "quad" }), "the cliff beside it is not");
    a.foes = []; a.popUntil = 1e9; a.points = -1e12; a.crossings = []; a.nextLog = 1e9;
    a.inst.ai.me = null;
    const m = a.inst.mine[a.inst.me], ev = [];
    const run = (n) => { for (let i = 0; i < n; i++) { ev.push(...AB.step(a, 1 / 30)); } };
    Object.assign(m, { x: falls.x - 30, y: p.y * battlemap.TILE + 40 });
    run(5);
    assert.ok(!falls.open && ev.some((e) => e.kind === "secret-near" && e.what === "falls"), "near it: a hint, still closed");
    Object.assign(m, { x: falls.x, y: (p.y - 1) * battlemap.TILE + 8 });
    run(2);
    assert.ok(falls.open && p.alt && !satchel.hidden, "walked in: found, the curtain parted, the satchel out");
    assert.ok(ev.some((e) => e.kind === "secret" && e.what === "falls"));
    Object.assign(m, { x: satchel.x, y: satchel.y });
    const near = AB.nearThing(a);
    assert.equal(near && near.thing, satchel.id, "the satchel opens as any (real cards)");
  }
});

test("footbridges and lily pads: the current carries nobody on them; a leaper landing rocks a bridge, and a tipping pad lets the current back", () => {
  for (const seed of [7, 11, 23]) {
    const a = area(seed);
    const kinds = a.crossings.map((c) => c.kind);
    assert.ok(kinds.filter((k) => k === "bridge").length >= 1 && kinds.includes("pad") && kinds.includes("bridge_v"), `seed ${seed}: ${kinds}`);
    for (const c of a.crossings) assert.ok(a.map.tiles[Math.floor(c.y / 16) * a.map.cols + Math.floor(c.x / 16)].startsWith("current_"), "each crosses the current");
    a.foes = [];
    a.popUntil = 1e9; // (nothing else about: no new foes, nothing hurts)
    a.inst.ai.me = null;
    const m = a.inst.mine[a.inst.me];
    const bridge = a.crossings.find((c) => c.kind === "bridge"), pad = a.crossings.find((c) => c.kind === "pad");
    const second = () => { for (let i = 0; i < 60; i++) AB.step(a, 1 / 60); };
    // the player's creature: steady on the bridge
    Object.assign(m, { x: bridge.x, y: bridge.y });
    second();
    assert.ok(Math.abs(m.y - bridge.y) < 1, `on the bridge: ${m.y - bridge.y}`);
    // a foe: steady on a pad, carried off it while it tips
    a.foes = [{ id: 999, kind: "thornhog", type: "grove", x: pad.x, y: pad.y, home: { x: pad.x, y: pad.y }, hp: 50, max: 50, atk: 1, def: 1,
      state: "wander", path: null, replan: 0, nextAt: 99, act: null, face: -1, hurt: 0, dizzy: 30, leave: 0, burn: null, level: 1, fly: false }];
    const foe = a.foes[0];
    second();
    assert.ok(Math.abs(foe.y - pad.y) < 1, `on a still pad: ${foe.y - pad.y}`);
    pad.tipUntil = a.inst.time + 0.5; pad.tip = 1;
    second();
    assert.ok(foe.y - pad.y > 5, `a tipping pad: carried ${foe.y - pad.y}`);
  }
  // a Lily leaper landing by a footbridge rocks it
  const a = area(7);
  const bridge = a.crossings.find((c) => c.kind === "bridge");
  const m = a.inst.mine[a.inst.me];
  a.inst.ai.me = null;
  a.foes = a.foes.filter((f) => f.kind === "lily_leaper").slice(0, 1);
  assert.equal(a.foes.length, 1, "seed 7 has a Lily leaper");
  const leaper = a.foes[0];
  Object.assign(leaper, { x: bridge.x - 70, y: bridge.y, home: { x: bridge.x - 70, y: bridge.y }, state: "chase", dizzy: 0, guard: null });
  let rocked = false;
  for (let i = 0; i < 60 * 20 && !rocked; i++) {
    Object.assign(m, { x: bridge.x + 10, y: bridge.y, hp: m.max }); // (it leaps at the creature standing on the bridge)
    AB.step(a, 1 / 60);
    rocked = AB.view(a).adv.crossings.some((c) => c.rock);
  }
  assert.ok(rocked, "the bridge rocked under a landing");
});

test("the foes' marks: an ink trail to a satchel, paper nests that shake down letters, logs that knock (not through the shield)", () => {
  for (const seed of [7, 11, 23]) {
    const a = area(seed);
    assert.ok(a.crossings.some((c) => c.kind === "log"), `seed ${seed}: a log bridge`);
    const end = a.trails[a.trails.length - 1];
    assert.ok(a.trails.length >= 10 && end.v === 4, `seed ${seed}: a long trail ending in a blot (${a.trails.length})`);
    const s = a.things.find((t) => t.id === end.end);
    assert.ok(s && s.kind === "satchel" && Math.hypot(s.x - end.x, s.y - end.y) < 4, "...under a satchel");
    assert.equal(a.nests.length, 3);
    // a nest: stand still under it and it shakes, then falls with letters
    a.foes = []; a.points = -1e9; a.inst.ai.me = null; a.nextLog = 1e9;
    const m = a.inst.mine[a.inst.me];
    const n = a.nests[0];
    Object.assign(m, { x: n.x, y: n.y + 6 });
    AB.step(a, 0); // (where its feet fit, as a creature that walked there would stand: advbattle.js freeMe)
    const letters = a.run.letters, ev = [];
    for (let i = 0; i < 60 * 1.6; i++) ev.push(...AB.step(a, 1 / 60));
    assert.equal(n.state, "fallen", "the nest fell");
    const fell = ev.filter((e) => e.kind === "nest");
    assert.equal(fell.length, 1, "once");
    assert.ok(fell[0].letters > 0 && a.run.letters + a.drops.filter((d) => d.kind === "letters").reduce((t, d) => t + d.n, 0) > letters, "it dropped letters");
  }
  // a log floating down the current knocks the creature once; through the shield, nothing
  for (const shield of [false, true]) {
    const a = area(7);
    a.foes = []; a.points = -1e9; a.inst.ai.me = null; a.nextLog = 1e9;
    if (shield) a.popUntil = 1e9;
    const m = a.inst.mine[a.inst.me];
    const i = a.map.tiles.findIndex((t, j) => t === "current_s" && !a.crossings.some((c) => Math.hypot(c.x - ((j % a.map.cols) + 0.5) * 16, c.y - (Math.floor(j / a.map.cols) + 0.5) * 16) < 60)
      && a.map.tiles[j + a.map.cols * 3] === "current_s");
    const x = (i % a.map.cols + 0.5) * 16, y = (Math.floor(i / a.map.cols) + 0.5) * 16;
    a.logs.push({ id: 9999, x, y, hit: [] });
    Object.assign(m, { x, y: y + 8, hp: m.max });
    for (let k = 0; k < 60; k++) AB.step(a, 1 / 60);
    const lost = (m.max - m.hp) / m.max;
    if (shield) assert.equal(m.hp, m.max, "nothing through the shield");
    else assert.ok(lost > 0.03 && lost < 0.05, `knocked once, about 4% (MARKS.logHit): ${lost}`);
  }
});

test("nothing hurts the player's creatures while the shield is up", () => {
  const a = area(11);
  const sat = a.things.find((t) => t.kind === "satchel");
  a.run.letters = 999;
  const m = a.inst.mine[a.inst.me];
  Object.assign(m, { x: sat.x, y: sat.y });
  AB.openSeal(a, sat.id);
  for (const f of a.foes) { f.x = m.x + 30; f.y = m.y; f.state = "chase"; }
  const hp = a.inst.mine.map((f) => f.hp);
  for (let i = 0; i < 60 * 15; i++) AB.step(a, 1 / 60);
  assert.deepEqual(a.inst.mine.map((f) => f.hp), hp);
  assert.equal(a.zones.filter((z) => !z.landed).length, 0, "foes hold their attacks");
});

test("the result: mode adventure, no rating, items never leave the run; the Item book keeps counts only", () => {
  const a = area();
  AB.addItem(a, "pebble_charm");
  const r = AB.result(a);
  assert.equal(r.mode, "adventure");
  const state = {};
  A.recordRun(state, { ...r, won: true, areas: 1 });
  assert.equal(state.adventure.items.pebble_charm, 1);
  assert.equal(state.adventure.runs, 1);
  assert.ok(!("coins" in r) && !("gems" in r), "the run pays no money of its own");
  assert.match(src("game/rules.js"), /result\.mode !== "class" && result\.mode !== "adventure"\)/, "no rating change from a run");
});

test("the Battle screen shows Adventure (released v0.92.0, still behind its switch)", () => {
  assert.match(src("prototype.js"), /\n  adventure: \{ name: "Adventure mode[^\n]*released: true/);
  const ui = src("game/battle-ui.js");
  assert.match(ui, /function adventureBlock\(vocab, close\) \{\n  if \(!feature\("adventure"\)\) return null;/);
  assert.match(src("game/adventure-ui.js"), /if \(!feature\("adventure"\)\) return;/);
});

// ---------- the hooks the other teams plug in through (adventure-engine-hooks.md) ----------
import * as FM from "../../web/js/game/advfoemoves.js";
import * as IT from "../../web/js/game/advitems.js";
import { AREAS } from "../../web/js/game/advareas.js";
import * as SX from "../../web/js/game/advsecrets.js";

test("hooks: a foe's ROLES, CHOOSE and BEATEN entries are what the engine uses", () => {
  const a = area(11);
  const f = a.foes.find((o) => o.kind === "inkling") || a.foes[0];
  const row = FOES[f.kind], before = { role: row.role, choose: row.choose, beaten: row.beaten };
  let thought = 0, chosen = 0, left = 0;
  FM.ROLES.test_role = { think(ctx) { thought++; assert.ok(ctx.api && typeof ctx.api.walkTo === "function" && ctx.d >= 0); } };
  FM.CHOOSE.test_pick = (ctx) => { chosen++; return ctx.plain; };
  FM.BEATEN.test_left = (ctx) => { left++; assert.equal(ctx.f, f); };
  try {
    Object.assign(row, { role: "test_role", choose: "test_pick", beaten: "test_left" });
    const m = a.inst.mine[a.inst.me];
    f.state = "chase"; f.x = m.x + 60; f.y = m.y; f.nextAt = 0;
    for (let i = 0; i < 10; i++) AB.step(a, 1 / 30);
    assert.ok(thought > 0, "its role thinks for it");
    row.role = before.role; // (its own way of moving again, so it attacks)
    for (let i = 0; i < 120 && !chosen; i++) { f.x = m.x + 30; f.y = m.y; AB.step(a, 1 / 30); }
    assert.ok(chosen > 0, "its CHOOSE picks the move");
    AB.hurtFoe(a, f, 1e6, []);
    assert.equal(left, 1, "its BEATEN runs once");
  } finally {
    Object.assign(row, before);
    delete FM.ROLES.test_role; delete FM.CHOOSE.test_pick; delete FM.BEATEN.test_left;
  }
});

test("hooks: secrets are placed by advsecrets.js SECRET_KINDS; every secret kind named exists", () => {
  for (const [id, list] of Object.entries({ ...Object.fromEntries(Object.entries(AREAS).map(([k, r]) => [k, r.secrets || []])), ...AB.SECRETS })) {
    for (const s of list) assert.ok(SX.SECRET_KINDS[s.kind], `${id}: ${s.kind}`);
  }
  assert.equal(AB.guardianKey("willow"), "willow");
  const a = area(5);
  const kinds = new Set(a.things.filter((t) => t.secret).map((t) => t.kind));
  assert.ok(kinds.has("tunnel") && kinds.has("fairy"), [...kinds].join());
  assert.ok(a.things.filter((t) => t.secret).every((t) => !AB.nearThing(a) || AB.nearThing(a).thing !== t.id));
});

test("hooks: items work through advitems.js: a relic heals when used, then waits; an Echo takes its partner's copies", () => {
  const a = area(9);
  const m = a.inst.mine[a.inst.me];
  AB.addItem(a, "brazier_flask");
  m.hp = Math.round(m.max * 0.3);
  const ev = AB.useRelic(a);
  assert.ok(ev.some((e) => e.kind === "relic-used"));
  assert.ok(m.hp >= Math.round(m.max * 0.59), `healed 30%: ${m.hp}/${m.max}`);
  assert.equal(AB.useRelic(a).length, 0, "then it cools down");
  const echo = IT.ITEMS.find((i) => i.partner && IT.itemById(i.partner));
  if (echo) {
    AB.addItem(a, echo.partner); AB.addItem(a, echo.partner); AB.addItem(a, echo.id);
    assert.equal(a.run.items[echo.partner] || 0, 0);
    assert.equal(a.run.items[echo.id], 3);
  }
  const hp = m.max;
  AB.addItem(a, "thick_hide");
  assert.ok(m.max > hp, "stat items apply at once");
});

// ---------- the run across areas (phase 2) ----------
test("the run: an area won goes to the doors with the fog clock, letters, items and health carried; lost ends it", () => {
  const run = A.newRun({ seed: 9, first: "willow" });
  const a = AB.newArea({ area: run.area, team: fighters(null, wildTeam(rng(1), 3)), cards: 400, ask, rand: rng(2), seed: A.areaSeed(run), run: JSON.parse(JSON.stringify(run)), auto: true });
  AB.addItem(a, "pebble_charm");
  a.run.letters = 33; a.run.minutes = 4; a.won = true;
  A.areaDone(run, AB.result(a));
  assert.equal(run.stage, "doors");
  assert.equal(run.cleared, 1);
  assert.equal(run.letters, 33);
  assert.equal(run.items.pebble_charm, 1);
  assert.ok(run.hp.every((x) => x >= A.HEAL_BETWEEN && x <= 1), "everyone stands again at a Waystone");
  const saved = A.cleanRun(JSON.parse(JSON.stringify(run)));
  assert.deepEqual(saved.items, run.items);
  A.enterArea(run, "shore");
  const b = AB.newArea({ area: run.area, team: fighters(null, wildTeam(rng(1), 3)), cards: 400, ask, rand: rng(3), seed: A.areaSeed(run), run: JSON.parse(JSON.stringify(run)), auto: true });
  assert.ok(A.fogOf(b.run.minutes, 1, b.run.cleared) > A.fogOf(0, 1, 0), "the fog carries on thickening");
  assert.equal(b.run.letters, 33);
  const lost = A.newRun({ first: "willow" });
  A.areaDone(lost, { won: false, letters: 5 });
  assert.ok(A.runOver(lost) && !lost.won);
  assert.equal(A.cleanRun({ v: 1, area: "nowhere" }), null);
  assert.equal(A.cleanRun({ v: 1, area: "willow", items: { not_an_item: 3 }, relic: "nope" }).relic, null);
  const x = A.newRun({ now: 1000 }), y = A.newRun({ now: 2000 });
  assert.equal(A.joinRuns(x, y).at, 2, "two devices: the newer run");
});

test("hooks for the foes team: row, orb, sides and safe zones; repeat, push, selfHurt; TICK, HURT, hide, foe pool", () => {
  const moves = [
    { id: "t_row", name: "Row", element: "plain", power: 30, warn: 0.5, zone: { kind: "row", n: 4, r: 12, step: 0.2, wave: 10 }, repeat: { n: 3, gap: 0.4 }, push: 30 },
    { id: "t_orb", name: "Orb", element: "plain", power: 30, warn: 0.3, zone: { kind: "orb", r: 8, speed: 80, life: 3 } },
    { id: "t_side", name: "Sides", element: "plain", power: 30, warn: 0.4, zone: { kind: "circle", at: "sides", r: 14 }, selfHurt: 0.1 },
    { id: "t_safe", name: "Safe", element: "plain", power: 30, warn: 0.4, zone: { kind: "safe", r: 40 } },
  ];
  FOE_MOVES.push(...moves);
  const a = AB.newArea({ area: "willow", team: fighters(null, wildTeam(rng(1), 3)), cards: 400, ask, rand: rng(4), seed: 77, auto: true, foes: ["inkling"] });
  assert.ok(a.foes.filter((f) => !f.guard).every((f) => f.kind === "inkling"), "the foe pool can be given (a secret's guards stay its own)");
  let ticks = 0, hurts = 0;
  FM.TICK.inkling = (ctx) => { ticks++; return ctx.f.sleepy ? true : undefined; };
  FM.HURT.inkling = (ctx) => { hurts++; assert.ok(ctx.from && typeof ctx.from.x === "number"); ctx.dmg = ctx.dmg / 2; };
  try {
    const f = a.foes.find((o) => o.kind === "inkling"), m = a.inst.mine[a.inst.me];
    f.x = m.x + 80; f.y = m.y; f.state = "chase";
    const fire = (id) => { f.act = null; f.nextAt = 0; a.zones = []; FM.CHOOSE.inkling = () => id; for (let i = 0; i < 40 && !a.zones.some((z) => z.move === id); i++) { f.x = m.x + 40; f.y = m.y; f.act = null; AB.step(a, 1 / 30); } };
    fire("t_row");
    const row = a.zones.filter((z) => z.move === "t_row");
    assert.equal(row.length, 4, "a row of 4 circles");
    assert.ok(row[3].warn > row[0].warn, "each lands a little after the one before");
    for (let i = 0; i < 40; i++) AB.step(a, 1 / 30);
    assert.ok(a.zones.filter((z) => z.move === "t_row").length > 4, "repeat lays it again");
    fire("t_orb");
    assert.ok(a.zones.some((z) => z.kind === "orb"), "an orb");
    fire("t_side");
    assert.equal(a.zones.filter((z) => z.move === "t_side").length, 2, "two circles, either side");
    assert.ok(f.hp < f.max, "selfHurt");
    fire("t_safe");
    assert.ok(a.zones.some((z) => z.kind === "safe"), "a safe spot");
    assert.ok(ticks > 0, "TICK runs");
    const hp = f.hp;
    AB.hurtFoe(a, f, 10, []);
    assert.equal(hurts, 1);
    assert.equal(Math.round(hp - f.hp), 5, "HURT can change the damage");
    const ctx = { api: null };
    f.hidden = true;
    AB.hurtFoe(a, f, 10, []);
    assert.equal(hurts, 1, "a hidden foe can't be hurt");
    assert.ok(AB.view(a).adv.foes.find((o) => o.id === f.id).hidden);
    void ctx;
  } finally {
    for (const mv of moves) FOE_MOVES.splice(FOE_MOVES.indexOf(mv), 1);
    delete FM.TICK.inkling; delete FM.HURT.inkling; delete FM.CHOOSE.inkling;
  }
});

test("a hidden place (the Quiet Market, the Lost Steps) is calm: no foes, the clock stopped, its Waystone opens the road on", () => {
  for (const id of ["market", "steps"]) {
    const a = AB.newArea({ area: id, team: fighters(null, wildTeam(rng(1), 3)), cards: 400, ask, rand: rng(6), seed: 31, auto: true, run: { minutes: 7 } });
    assert.equal(a.foes.length, 0, id);
    for (let i = 0; i < 300; i++) AB.step(a, 1 / 10);
    assert.equal(a.foes.length, 0, `${id}: none come`);
    assert.equal(a.run.minutes, 7, `${id}: the clock stands still`);
  }
});

test("an ended run leaves a mark that beats an older saved run; cleanRun reads it as no run", () => {
  const old = A.newRun({ now: 1000 }), ended = A.endedRun(2000);
  assert.equal(A.cleanRun(ended), null);
  assert.equal(A.joinRuns(old, ended), null, "the run stays ended");
  assert.equal(A.joinRuns(A.endedRun(500), old).at, 1, "a newer run beats an older end");
});

test("a push never leaves the creature's feet in a rock, and a creature found wedged is freed", () => {
  const a = area(5);
  const m = a.inst.mine[a.inst.me];
  const w = { type: m.type, species: null };
  const fits = (x, y) => [[-6, -4], [5.99, -4], [-6, 3.99], [5.99, 3.99]].every(([dx, dy]) => a.ground.canStand(a.map, x + dx, y + dy, w));
  let spot = null; // a spot whose feet fit, with something solid 14 px to its right
  for (let y = 60; y < a.height - 60 && !spot; y += 2) for (let x = 60; x < a.width - 60; x += 2) if (fits(x, y) && !a.ground.canStand(a.map, x + 14, y, w)) { spot = { x, y }; break; }
  assert.ok(spot, "a spot beside something solid");
  m.x = spot.x; m.y = spot.y;
  AB.pushMe(a, { x: 1, y: 0 }, 40);
  assert.ok(fits(m.x, m.y), "pushed toward it, the feet still fit");
  assert.ok(m.x < spot.x + 14, "and it stopped short of it");
  m.x = spot.x + 14; m.y = spot.y; // wedged by hand
  assert.ok(!fits(m.x, m.y));
  AB.step(a, 0.05);
  assert.ok(fits(m.x, m.y), "a step frees it");
});

test("a floater standing on shallows is left there (its feet are checked with its species, as its own steps are)", () => {
  for (const seed of [7, 11, 23, 5]) {
    const a = area(seed);
    a.foes = []; a.points = -1e9; a.inst.ai.me = null; a.nextLog = 1e9;
    const m = a.inst.mine[a.inst.me];
    m.species = "floater";
    const fl = { type: m.type, species: "floater" }, plain = { type: m.type, species: null };
    const fits = (x, y, c) => [[-6, -4], [5.99, -4], [-6, 3.99], [5.99, 3.99]].every(([dx, dy]) => a.ground.canStand(a.map, x + dx, y + dy, c));
    let spot = null; // feet fit for a floater, not for others: on water
    for (let y = 40; y < a.height - 40 && !spot; y += 4) for (let x = 40; x < a.width - 40; x += 4) if (fits(x, y, fl) && [0, 1, 2, 3, 4, 5, 6, 7].every((k) => !fits(x + Math.cos(k * Math.PI / 4) * 12, y + Math.sin(k * Math.PI / 4) * 12, plain) && fits(x + Math.cos(k * Math.PI / 4) * 12, y + Math.sin(k * Math.PI / 4) * 12, fl)) && !fits(x, y, plain)) { spot = { x, y }; break; }
    if (!spot) continue;
    Object.assign(m, spot);
    AB.step(a, 0.05);
    assert.ok(Math.hypot(m.x - spot.x, m.y - spot.y) < 4, `seed ${seed}: it stays on the water (moved ${Math.round(Math.hypot(m.x - spot.x, m.y - spot.y))} px)`);
    return;
  }
  assert.fail("no water a floater can stand on");
});

test("the run's line at the arena's foot never covers the hint cards, nor the buttons each other (the owner's Lantern bay picture, 2026-12-12)", async () => {
  const { readFileSync } = await import("node:fs");
  const UI = readFileSync(new URL("../../web/js/game/adventure-ui.js", import.meta.url), "utf8");
  // the hint cards' chip rides at the line's start (and goes back to the arena when the run's line is taken down)
  assert.match(UI, /const hints = arena\.querySelector\("\.lb-hints"\);[^\n]*\n\s*if \(hints\) line\.prepend\(hints\);/);
  assert.match(UI, /stop\(\) \{[^}]*if \(hints\) arena\.append\(hints\);[^}]*line\.remove\(\)/);
  assert.match(UI, /\.adv-hud \.lb-hints \{ position: static;/);
  // the line breaks between its parts (each icon with its words), never cut with "...", so the letters' count shows
  assert.doesNotMatch(UI.match(/\.adv-hud \{[^}]*\}/)[0], /nowrap|ellipsis/);
  assert.match(UI, /\.adv-hud > span \{ white-space: nowrap; \}/);
  assert.match(UI, /<span class="adv-pair adv-lettersp" role="img"><span class="adv-i adv-lettersi"[^>]*><\/span><span class="adv-letters" aria-hidden="true"><\/span><\/span>/);
  // the loose letters are their symbol and a number (the owner, 2026-12-28), the words for a screen reader and under a mouse;
  // the same symbol where a player first meets them: on a chest's button and in the line that says how many are missing
  assert.match(UI, /num\.textContent = String\(n\);\n\s+pair\.title = words;\n\s+pair\.setAttribute\("aria-label", words\);/);
  assert.match(UI, /if \(lettersHad !== null && n > lettersHad\)/, "a bump for one picked up, not for a price paid");
  assert.match(UI, /prefers-reduced-motion: reduce\) \{ \.adv-hud \.adv-letters\.up \{ animation: none; \}/);
  assert.match(UI, /if \(near\.letters\) btn\.prepend\(lettersIcon\(\)\);/);
  assert.match(UI, /near\.letters - a\.run\.letters\)\), 3000, lettersIcon\(\)\);/);
  // the button goes over the relic when both are up; placed again once the line's words and the buttons have changed
  assert.match(UI, /const over = relic\.hidden \? top : top - relic\.offsetHeight - 8;/);
  assert.match(UI, /btn\.style\.top = `\$\{Math\.max\(0, over - btn\.offsetHeight - 8\)\}px`/);
  assert.match(UI, /CHUI\.buttonText\(near, adv\.letters\)\)?;[\s\S]{0,1500}?\n    \}\n    place\(\);/);
});
