// Every attack's effects in its own element (prototype own_effects; web/js/game/ownfx.js, warnfill.js): no boss attack
// without a ground change or a reason, none in another element's effect, painted exactly where it hurts.
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const kept = new Map([["tamkeenPrototype", "1"]]); // (prototype mode on: the switch is on)
globalThis.localStorage = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
const { PROTOTYPES } = await import("../../web/js/prototype.js");
const O = await import("../../web/js/game/ownfx.js");
const G = await import("../../web/js/game/groundwarn.js");
const F = await import("../../web/js/game/warnfill.js");
const { FOES, GUARDIANS } = await import("../../web/js/game/advfoes.js");
const { FOE_MOVES, foeMove } = await import("../../web/js/game/advfoemoves.js");
const { bossMove } = await import("../../web/js/game/raid.js");
const { TYPES } = await import("../../web/js/game/data.js");
const { inside, HIT_UP } = await import("../../web/js/game/crowdbattle.js");
const ART = new URL("../../web/game-art/", import.meta.url), there = (f) => fs.existsSync(new URL(f, ART));
const moveOf = (id) => foeMove(id) || bossMove(id);

/** Every attack a guardian, a mini boss or a new enemy can make: {id: whose}. */
const all = {};
for (const [k, g] of Object.entries(GUARDIANS)) for (const id of [...(g.moves || []), ...(g.phases || []).flatMap((p) => [...(p.moves || []), p.open])]) if (id) all[id] = k;
for (const [k, f] of Object.entries(FOES)) if (f.fresh) for (const id of f.moves) all[id] = k;
for (const m of FOE_MOVES) if (!G.GROUND_MOVES.has(m.id) && !all[m.id] && !["moss_ring", "plant_banner"].includes(m.id)) all[m.id] = "a boss"; // (those a fight casts by itself)

test("hidden behind its switch", () => { assert.equal(ON.own_effects, true); assert.ok(O.OWN_FX); });

test("every boss's, mini boss's and new enemy's attack is in the table, and no other", () => {
  assert.ok(Object.keys(all).length > 80);
  for (const [id, who] of Object.entries(all)) assert.ok(O.attackRow(id), `${who}: ${id} has no row in ownfx.js ATTACKS`);
  for (const id of Object.keys(O.ATTACKS)) assert.ok(moveOf(id), id);
});

test("each changes the ground, or says why not", () => {
  const none = [];
  for (const id of Object.keys(O.ATTACKS)) {
    const row = O.attackRow(id), kind = moveOf(id).zone.kind, how = O.groundOf(id, kind);
    if (row.why) { none.push(id); assert.ok(row.why.length > 20 && !how, id); continue; }
    assert.ok(how === "dots" ? G.takesMove(id) : how === "pattern" && O.PATTERNED.has(kind), id);
  }
  assert.deepEqual(none.sort(), ["call_makings", "kui_ring", "set_jars"]);
  const LIVE = fs.readFileSync(new URL("../../web/js/game/livebattle-ui.js", import.meta.url), "utf8"), KUI = fs.readFileSync(new URL("../../web/js/game/advmini-kui.js", import.meta.url), "utf8"); // (each of those has a moving sign of its own all the same)
  assert.match(LIVE, /if \(OWN_FX && ADV && warn && part !== "edge" && \(z\.heal \|\| harmless\(z\)\)\) atFeet\(z, now\);/); assert.match(KUI, /if \(OWN_FX && !calm\) runners\(/);
});

test("none wears another element: water is water, fire fire; purple is only for fog and ink", () => {
  const NOT_ITS_OWN = { dripping_words: "words that drip", ink_tide: "his ink", coll_leap: "his ink", coll_bolt: "his ink", geode_dark: "the Geode's dark" };
  const FOGGY = /^(hop_crash|half_shadow|wisp_chase|split_fog|nas_|mumble|chain_of_words|dripping_words|jar_toss|quill_storm|ink_tide|the_collection|coll_|set_jars|call_makings)/;
  for (const id of Object.keys(O.ATTACKS)) {
    const { look } = O.ATTACKS[id], el = moveOf(id).element, own = O.LOOKS[look], base = own ? own.el : look;
    assert.ok(own || TYPES[look], `${id}: ${look}`);
    assert.ok(base === el || NOT_ITS_OWN[id] || (el === "gale" && look === "wind"), `${id} is ${el}, looks ${look}`);
    assert.equal(look === "dusk" || look === "ink", FOGGY.test(id), `${id}: purple`);
    assert.equal(G.lookOfMove(id, el), G.ownLook(look), id);
  }
  for (const m of FOE_MOVES) assert.ok(O.FX_ELEMENT[m.element] && O.FX_ELEMENT[O.lookNameOf(m.id) || m.element], `${m.id}: ${m.element}`);
  for (const [name, own] of Object.entries(O.LOOKS)) assert.ok(TYPES[own.el] && TYPES[O.FX_ELEMENT[name]] && (O.FX_ELEMENT[name] === "dusk") === (name === "ink"), name);
  assert.equal(O.fxElement("plain"), "stone"); assert.equal(O.fxElement(undefined), "stone");
});

test("the screen has no other element to fall back to", () => {
  const src = fs.readFileSync(new URL("../../web/js/game/livebattle-ui.js", import.meta.url), "utf8");
  assert.match(src, /OWN_FX \? fxElement\(element\) : "spark"/);
  const own = src.indexOf("if (OWN_FX && ADV) { landOwn(ev);"), old = src.indexOf('play("burst", m.element || "dusk"');
  assert.ok(own > 0 && own < old, "asked before the old dusk burst");
});

test("the pictures are there, and every colour is one of the 68", () => {
  assert.ok(there(O.LEAP_BURST.file) && there(G.groundFile(O.FOG_TILE, "ground"))); for (const o of Object.values(O.LOOKS)) if (o.tile) assert.ok(there(G.groundFile(o.tile, "ground")), o.tile);
  const pal = new Set([...fs.readFileSync(new URL("../../game/palette-resurrect64.gpl", import.meta.url), "utf8").matchAll(/^\s*(\d+)\s+(\d+)\s+(\d+)/gm)].map((m) => m.slice(1, 4).map((n) => (+n).toString(16).padStart(2, "0")).join("")));
  for (const c of ["d4ac6a", "855341", "2a6a3c", "3a8443"]) pal.add(c);
  const SEA = new Set(["8f7c6c", "74665e"]); // (the sea's ground keeps these two: the owner, 2026-12-29, "keep them for now"; game/art-gate/kept-grounds.txt)
  for (const [name, b] of Object.entries(O.BURSTS)) for (const f of b.files) {
    assert.ok(there(f), `${name}: ${f}`);
    const head = fs.readFileSync(new URL(f, ART)); assert.ok(head.readUInt32BE(20) === b.h * b.rows && head.readUInt32BE(16) >= b.w * (1 + Math.max(...b.frames.map((q) => q[0]))), f);
  }
  for (const el of new Set(Object.values(O.FX_ELEMENT))) for (const k of ["impact", "burst", "wave"]) assert.ok(there(`battle/fx/${el}_${k}.png`));
  for (const o of Object.values(O.LOOKS)) for (const c of [...o.colours, ...Object.keys(o.dye), ...Object.values(o.dye)]) assert.ok(pal.has(c) || (o === O.LOOKS.sea && SEA.has(c)), c);
  for (const r of Object.values(O.ATTACKS)) assert.ok(O.BURSTS[r.burst] || ["ground", "drawn", "wave"].includes(r.burst), r.burst);
});

test("at the hit: a thin glow and a light mark, no dense net; the ones that were good stay as they are", () => {
  const z = { id: 1, move: "tidal_slam", kind: "circle", x: 110, y: 100, r: 44, t: 1, warn: 1 }, s = G.joined([z], { x0: 0, y0: 0, x1: 240, y1: 240 }), L = G.ownLook("sea");
  const share = (o, c) => { const px = new Uint32Array(s.w * s.h); G.paintMark(s, L, { swell: true, ...o }, px); return s.at.reduce((n, p) => n + (px[p] === c), 0) / s.n; };
  assert.ok(share({ h: 0.16, gentle: true }, L.glow) < 0.25); assert.ok(share({ h: 0.16 }, L.hot) > 0.45);
  assert.ok(share({ h: 0.5, gentle: true }, L.mark) > 0.3, "the mark tells where it was");
});

const unit = (a) => ({ dx: Math.cos(a), dy: Math.sin(a) }), VIEW = { x0: 0, y0: 0, x1: 240, y1: 240 };
const SHAPES = [{ kind: "circle", x: 110, y: 100, r: 20 }, { kind: "circle", x: 110, y: 100, r: 44 }, { kind: "line", x: 40, y: 60, len: 130, w: 24, ...unit(0.5) }, { kind: "cone", x: 50, y: 110, r: 90, half: 0.7, ...unit(0.1) }];
test("a way to fill: all of the area from the start, only what is struck, more and more, full exactly at the hit, each dot once white", () => {
  const used = (way, kind) => Object.values(F.WAY_OF).some((by) => by[kind] === way);
  for (const way of Object.keys(F.WAYS)) for (const z of SHAPES) {
    if (!used(way, z.kind)) continue;
    const zone = { id: 1, move: "tidal_slam", t: 0, warn: 1.2, ...z }, s = G.joined([zone], VIEW), w = F.weave(s, way, [zone]), body = new Uint32Array(s.w * s.h), top = new Uint32Array(s.w * s.h), L = G.ELEMENTS.tide, on = new Set(s.at), name = `${way} ${z.kind}${z.r || ""}`;
    assert.equal(new Set(w.at).size, s.n, name);
    let last = -1, share = {}; const white = new Uint8Array(s.w * s.h);
    for (let t = 0; t <= 1.2001; t += 1 / 60) {
      const was = body.slice(); F.step(w, s, L, null, { now: Math.min(t, 1.2), heat: G.heatAt(t / 1.2) }, body, top);
      assert.ok(w.a >= last, name); last = w.a; for (const q of [0.25, 0.6]) if (Math.abs(t / 1.2 - q) < 0.01) share[q] = w.a / s.n;
      for (const p of s.at) { if (body[p] === 0xffffffff && was[p] !== 0xffffffff) white[p]++; if (top[p]) assert.ok(on.has(p)); }
      if (t === 0) assert.ok(s.at.every((p) => s.rim[p] !== 1 || top[p]), `${name}: its edge is there from the first moment`);
    }
    assert.ok(share[0.25] > 0.03 && share[0.25] < 0.5 && share[0.6] > 0.25 && share[0.6] < 0.85, `${name}: ${JSON.stringify(share)}`);
    assert.equal(w.b, s.n, `${name}: full at the hit`); assert.ok(white.every((n) => n <= 1), `${name}: no dot goes white twice`);
    body.forEach((c, p) => { if (c) assert.ok(on.has(p), name); });
    for (const p of s.at) { const x = s.x + (p % s.w) + 0.5, y = s.y + ((p / s.w) | 0) + 0.5; assert.ok(inside({ ...zone, t: zone.warn }, { x, y: y + HIT_UP }, null), name); }
    for (const u of [0, 0.3, 0.9]) for (const m of F.motes(w, s, L, u, 1234)) assert.ok(on.has((m.y - s.y) * s.w + m.x - s.x), `${name}: what moves stays inside`);
  }
  for (const by of Object.values(F.WAY_OF)) for (const way of Object.values(by)) assert.ok(F.WAYS[way], way);
});

test("seen in time: Kui's ring and the Witness's crack show at least 0.8 s before they strike, their own numbers unchanged", async () => {
  const K = await import("../../web/js/game/advmini-kui.js"), { KUI } = await import("../../web/js/game/advmini2.js"), { foeMove } = await import("../../web/js/game/advfoes.js");
  assert.equal(K.RING_SLIDE, KUI.slide); assert.equal(foeMove("kui_ring").warn, KUI.warn); assert.equal(foeMove("witness_crack").warn, 0.5);
  assert.ok(K.RING_EARLY + K.RING_SLIDE + foeMove("kui_ring").warn >= 0.8 && foeMove("kui_hop").warn >= K.RING_EARLY);
  assert.ok(foeMove("witness_stamp").warn / 2 + foeMove("witness_crack").warn >= 0.8);
  const ring = foeMove("kui_ring").zone; assert.match(fs.readFileSync(new URL("../../web/js/game/advmini-kui.js", import.meta.url), "utf8"), new RegExp(`runners\\(ctx, z, ${ring.r0}, ${ring.r1}, \\(RING_EARLY`));
  assert.match(fs.readFileSync(new URL("../../web/js/game/advboss-draw.js", import.meta.url), "utf8"), /if \(OWN_FX && z\.move === "witness_stamp" && !z\.landed && !z\.waiting\) crackToCome\(v, z, calm\);/);
});
