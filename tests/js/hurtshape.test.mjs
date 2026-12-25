// A warning in Adventure covers the ground that hurts, no more and no less (hurtshape.js): the outline the screen puts
// down is compared with the rule that strikes, dot by dot, for every shape a boss or a foe uses and every danger of an area.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as HZ from "../../web/js/game/advhazards.js";
import { hazardDrawer } from "../../web/js/game/advhazards-draw.js";
import { HIT_UP, WAVE_S, inside } from "../../web/js/game/crowdbattle.js";
import { FOE_MOVES } from "../../web/js/game/advfoemoves.js";
import { attackPath, innerArrows } from "../../web/js/game/hurtshape.js";
import { BOSS_MOVES } from "../../web/js/game/raid.js";

/** A canvas that keeps its paths as polygons, and says whether a dot lies in the last one (the "nonzero" rule). */
function paper() {
  let subs = [], cur = null; const kept = [];
  const c = {
    beginPath() { subs = []; cur = null; }, closePath() {},
    moveTo(x, y) { cur = [[x, y]]; subs.push(cur); }, lineTo(x, y) { if (cur) cur.push([x, y]); else c.moveTo(x, y); },
    arc(x, y, r, a0, a1, ccw = false) {
      let d = a1 - a0; const full = Math.PI * 2;
      if (!ccw && d >= full) d = full; else if (ccw && -d >= full) d = -full; else { d = ((d % full) + full) % full; if (ccw && d > 0) d -= full; }
      if (ccw && a0 === 0 && a1 === full) d = -full;
      const n = 96; for (let i = 0; i <= n; i++) c.lineTo(x + Math.cos(a0 + (d * i) / n) * r, y + Math.sin(a0 + (d * i) / n) * r);
    },
    rect(x, y, w, h) { c.moveTo(x, y); c.lineTo(x + w, y); c.lineTo(x + w, y + h); c.lineTo(x, y + h); },
    stroke() { kept.push(subs.map((s) => s.slice())); }, fill() {}, kept,
    has(x, y, path = subs) { let w = 0; for (const s of path) for (let i = 0; i < s.length; i++) { const [x0, y0] = s[i], [x1, y1] = s[(i + 1) % s.length]; const side = (x1 - x0) * (y - y0) - (x - x0) * (y1 - y0); if (y0 <= y && y1 > y && side > 0) w++; else if (y0 > y && y1 <= y && side < 0) w--; } return w !== 0; },
    canvas: { width: 800, height: 800 }, getTransform: () => null,
  };
  return new Proxy(c, { get: (o, k) => (k in o ? o[k] : () => {}), set: () => true });
}
const near = (rule, x, y, e = 1.2) => [[e, 0], [-e, 0], [0, e], [0, -e], [e, e], [-e, -e], [e, -e], [-e, e]].some(([u, v]) => rule(x + u, y + v) !== rule(x, y)); // (on the very line: a pixel either way is not judged)

test("a boss's and a foe's attack: drawn where it strikes", () => {
  const at = { x: 200, y: 200 }, d = { dx: 0.8, dy: 0.6 }, seen = new Set();
  const make = (z) => z.kind === "circle" || z.kind === "circles" || z.kind === "row" ? { kind: "circle", ...at, r: z.r } : z.kind === "line" ? { kind: "line", ...at, ...d, w: z.w, len: Math.min(150, z.len) }
    : z.kind === "cone" ? { kind: "cone", ...at, ...d, half: ((z.deg || 50) * Math.PI) / 360, r: z.r } : z.kind === "ring" ? { kind: "ring", ...at, r0: z.r0, r1: z.r1, gap: z.gap, gapAt: 0.7 } : z.kind === "safe" ? { kind: "safe", ...at, r: z.r } : null;
  for (const m of FOE_MOVES) {
    const z = make(m.zone); if (!z) continue; // (a ball that follows has its own ring: adventure-draw.js)
    const key = JSON.stringify(z); if (seen.has(key)) continue; seen.add(key);
    const c = paper(); c.beginPath(); assert.ok(attackPath(c, z, { x0: 0, y0: 0, x1: 400, y1: 400 }), m.id);
    const times = z.kind === "ring" ? Array.from({ length: 41 }, (_, i) => 1 + (WAVE_S * i) / 40) : [1.01];
    const rule = (x, y) => times.some((t) => inside({ ...z, warn: 1, t }, { x, y: y + HIT_UP }, null));
    let wrong = 0, n = 0;
    for (let x = 1.5; x < 400; x += 5) for (let y = 1.5; y < 400; y += 5) { if (near(rule, x, y, z.kind === "ring" ? 2.5 : 1.2)) continue; n++; if (rule(x, y) !== c.has(x, y)) wrong++; }
    assert.ok(wrong <= n * 0.001, `${m.id} (${z.kind}): ${wrong} of ${n} dots drawn wrong`); // (a ring's way through is drawn in straight pieces)
  }
  assert.ok(new Set([...seen].map((s) => JSON.parse(s).kind)).size >= 5);
});

test("a raid boss's attacks, patterns and all: drawn where they strike, both parts of each", async () => {
  const CB = await import("../../web/js/game/crowdbattle.js"), LB = await import("../../web/js/game/livebattle.js");
  const { fighters, wildTeam } = await import("../../web/js/game/battle.js"), { rng } = await import("../../web/js/game/genome.js");
  const kinds = new Set();
  for (const fair of [false, true]) for (const m of BOSS_MOVES) {
    const rand = rng(9), b = CB.newCrowdBattle({ players: ["me", "pal"].map((id) => ({ id, username: id, team: fighters(null, wildTeam(rand, 3)), cards: 100 })), seed: 5, me: "me", ask: () => null, rand, fair });
    b.boss.x = 300; b.boss.y = 300; for (const [i, p] of b.players.entries()) Object.assign(LB.current(p.inst, "me"), { x: 340 + i * 30, y: 330 });
    CB.openZones(b, m.id);
    for (const z0 of b.zones) {
      if (z0.kind === "chain") continue; // (a ring round every creature: drawChain)
      const z = { ...z0, warn: 1 }, view = { x0: z.x - 180, y0: z.y - 180, x1: z.x + 180, y1: z.y + 180 }; kinds.add(z.kind);
      const c = paper(); c.beginPath(); assert.ok(attackPath(c, z, view), `${m.id}: ${z.kind}`);
      const times = z.kind === "ring" ? Array.from({ length: 41 }, (_, i) => 1 + (WAVE_S * i) / 40) : [1.01];
      const rule = (x, y) => times.some((t) => inside({ ...z, t }, { x, y: y + HIT_UP }, b));
      let wrong = 0, n = 0;
      for (let x = view.x0 + 1.5; x < view.x1; x += 6) for (let y = view.y0 + 1.5; y < view.y1; y += 6) { if (near(rule, x, y, z.kind === "ring" ? 2.5 : 1.6)) continue; n++; if (rule(x, y) !== c.has(x, y)) wrong++; }
      assert.ok(wrong <= n * 0.002, `${m.id} (${z.kind}${z.step ? ` part ${z.step}` : ""}): ${wrong} of ${n} dots drawn wrong`);
    }
  }
  assert.ok(kinds.size >= 13, [...kinds].join());
});

test("an area's own dangers: every one that hurts is outlined where it hurts, and its picture never replaces the outline", () => {
  const line = { x: 80, y: 200, dx: 1, dy: 0, len: 200 }, N = HZ.HAZARD;
  const cues = [
    ["vents", "burst", { kind: "circle", x: 200, y: 200, r: N.vents.r }], ["lightning", "strike", { kind: "circle", x: 200, y: 200, r: N.lightning.r }],
    ["rock", "rock", { kind: "circle", x: 200, y: 200, r: N.rock.r }], ["slits", "bolts", { kind: "line", x: 100, y: 200, dx: 1, dy: 0, len: N.slits.len, w: N.slits.w }],
    ["shelves", "topple", { kind: "line", x: 200, y: 100, dx: 0, dy: 1, len: N.shelves.len, w: N.shelves.w }], ["carts", "cart", { kind: "circle", x: 80, y: 200, r: N.carts.r, line }],
  ];
  const parts = new Set(Object.values(HZ.AREA_HAZARDS).flat().filter((p) => N[p] && N[p].hurt > 0));
  assert.deepEqual([...parts].sort(), cues.map((c) => c[0]).sort(), "a new danger that hurts belongs in this list");
  for (const drawn of [false, true]) for (const [part, what, shape] of cues) {
    const c = paper(), hz = hazardDrawer({ ctx: c, want: () => (drawn ? { width: 128, height: 32 } : null) });
    hz.warnings({ cues: [{ id: 1, part, what, shape, warn: 1.5, lasts: 0, t: 1, k: 0.6, acted: false, run: 0 }] }, 0);
    assert.ok(c.kept.length, `${part}: an outline${drawn ? " with its picture in" : ""}`);
    const hurts = shape.line ? (x, y) => { for (let u = 0; u <= line.len; u += 2) if (HZ.inShape({ kind: "circle", x: line.x + u, y: line.y, r: shape.r }, x, y)) return true; return false; } : (x, y) => HZ.inShape(shape, x, y);
    let wrong = 0;
    for (let x = 1.5; x < 400; x += 3) for (let y = 1.5; y < 400; y += 3) { if (near(hurts, x, y)) continue; if (hurts(x, y) !== c.has(x, y, c.kept[0])) wrong++; }
    assert.equal(wrong, 0, `${part}: ${wrong} dots drawn wrong`);
  }
});

test("a danger's picture is drawn whole and in the middle, the old small ones and the redrawn larger ones alike", () => {
  const line = { x: 80, y: 200, dx: 1, dy: 0, len: 32 };
  const rows = [["lightning", "strike", "strike_mark", 4, [[32, 32], [56, 56]]], ["rock", "rock", "rockfall", 4, [[32, 32], [48, 48]]], ["carts", "cart", "rail_spark", 3, [[16, 16], [16, 40]]]];
  for (const [part, what, file, n, sizes] of rows) for (const [w, h] of sizes) for (const k of [0, 0.3, 0.6, 0.99]) {
    const drawn = [], ctx = new Proxy({ drawImage: (...a) => drawn.push(a), canvas: { width: 800, height: 800 } }, { get: (o, q) => (q in o ? o[q] : () => {}), set: () => true });
    const hz = hazardDrawer({ ctx, want: (p) => (p.endsWith(`/${file}.png`) ? { width: w * n, height: h } : null) });
    const shape = part === "carts" ? { kind: "circle", x: 80, y: 200, r: 14, line } : { kind: "circle", x: 200, y: 200, r: 20 };
    hz.warnings({ cues: [{ id: 1, part, what, shape, warn: 1.5, lasts: 0, t: 1, k, acted: false, run: 0 }] }, 1000);
    if (part === "rock") hz.over({ cues: [{ id: 1, part, what, shape, warn: 1.5, lasts: 0.4, t: 2, k: 1, acted: true, run: k }] }, 1000);
    assert.ok(drawn.length >= 1, `${file} ${w}x${h}`);
    for (const [, sx, sy, sw, sh, dx, dy, dw, dh] of drawn) {
      assert.deepEqual([sw, sh, dw, dh, sy], [w, h, w, h, 0], `${file} ${w}x${h}: one whole frame`);
      assert.ok(sx % w === 0 && sx >= 0 && sx + w <= w * n, `${file}: frame at ${sx}`);
      if (part !== "carts") assert.deepEqual([dx + w / 2, dy + h / 2], [200, 200]);
      else assert.equal(dy + h / 2, 200);
    }
  }
});

test("a rock's warning shows only its shadow growing; its sparks run a tile past each end and lie along the rails", () => {
  const seen = (cue, sizes, run = "warnings") => { const out = [], turns = []; const ctx = new Proxy({ drawImage: (...a) => out.push(a), rotate: (r) => turns.push(r), canvas: { width: 800, height: 800 } }, { get: (o, q) => (q in o ? o[q] : () => {}), set: () => true }); hazardDrawer({ ctx, want: (p) => { const f = Object.keys(sizes).find((k) => p.endsWith(`/${k}.png`)); return f ? { file: f, width: sizes[f][0], height: sizes[f][1] } : null; } })[run]({ cues: [cue] }, 1000); return { out, turns }; };
  for (const k of [0, 0.4, 0.7, 0.99]) { const { out } = seen({ id: 1, part: "rock", what: "rock", shape: { kind: "circle", x: 200, y: 200, r: 18 }, k, acted: false, run: 0 }, { rockfall: [192, 48] }); assert.ok(out[0][1] <= 48, `frame at ${out[0][1]}`); }
  const cart = (dx, dy, o) => ({ id: 1, part: "carts", what: "cart", shape: { kind: "circle", x: 80, y: 200, r: 14, line: { x: 80, y: 200, dx, dy, len: 64 } }, k: 0.5, acted: false, run: 0, ...o });
  const across = seen(cart(1, 0), { rail_spark: [48, 40] }), down = seen(cart(0, 1), { rail_spark: [48, 40] });
  assert.equal(across.out.length, 7); assert.equal(across.turns.length, 0); assert.equal(Math.min(...across.out.map((a) => a[5])) + 8, 64);
  assert.equal(down.turns.length, 7);
  const rolling = { acted: true, k: 1, run: 0.5 }, both = { runaway_cart: [128, 24], runaway_cart_v: [128, 24] };
  assert.equal(seen(cart(0, 1, rolling), both, "ground").out[0][0].file, "runaway_cart_v");
  assert.equal(seen(cart(0, 1, rolling), { runaway_cart: [128, 24] }, "ground").out[0][0].file, "runaway_cart", "until the end-on picture is in");
  assert.equal(seen(cart(-1, 0, rolling), both, "ground").out[0][0].file, "runaway_cart");
});

test("no warning lies under the dark, the fog or the area's light", () => {
  const src = readFileSync(new URL("../../web/js/game/livebattle-ui.js", import.meta.url), "utf8");
  const veil = src.indexOf("ADVDRAW.over(v, now, calm())"), light = src.indexOf("if (litNow) lightArena(now"), again = src.indexOf("if (ADVDRAW && !litNow && ADVDRAW.covered(v))"), marks = src.indexOf("if (litNow) drawMarks(now)");
  assert.ok(veil > 0 && veil < light && light < again && again < marks, "the dark and the light first, then the marks");
  assert.match(src, /drawFog\(now\); if \(ADVDRAW\) ADVDRAW\.warnings\(v, now\); drawZones\(now\)/);
  const strokes = []; const ctx = new Proxy({ stroke: () => strokes.push(1), canvas: { width: 9, height: 9 } }, { get: (o, q) => (q in o ? o[q] : () => {}), set: () => true }), hz = hazardDrawer({ ctx, want: () => null });
  const hv = { dark: { see: 76, lights: [] }, cues: [{ id: 1, part: "vents", what: "burst", shape: { kind: "circle", x: 9, y: 9, r: 9 }, k: 0.5, acted: false, run: 0 }] };
  hz.ground(hv, 0); assert.equal(strokes.length, 0, "not at the ground stage, where the dark would cover it");
  hz.warnings(hv, 0); assert.ok(strokes.length > 0);
  assert.equal(hz.covers(hv), true); assert.equal(hz.covers({ banks: [] }), false); assert.equal(hz.covers({ banks: [{}] }), true);
});

test("a ring with no way through says where it is safe: arrowheads on its inner edge, pointing in", () => {
  for (const id of ["bottled_storm", "crystal_ring", "split_fog", "white_noise"]) {
    const m = [...BOSS_MOVES, ...FOE_MOVES].find((x) => x.id === id), z = { kind: "ring", x: 0, y: 0, r0: m.zone.r0, r1: m.zone.r1, gap: m.zone.gap }, ps = innerArrows(z, 0.99);
    assert.equal(ps.length, 8, id);
    for (const p of ps) assert.ok(Math.hypot(p.x + Math.cos(p.a), p.y + Math.sin(p.a)) < Math.hypot(p.x, p.y), "inwards");
  }
  assert.deepEqual(innerArrows({ kind: "ring", x: 0, y: 0, r0: 24, r1: 160, gap: 28 }), []);
});
