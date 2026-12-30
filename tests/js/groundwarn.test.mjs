// Attack warnings where the ground reacts (prototype adv_ground_warn; web/js/game/groundwarn.js): painted exactly where the
// rule strikes, readable, no blinking, hidden behind its switch.
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { pngPixels } from "./pngpixels.mjs";

const kept = new Map();
globalThis.localStorage = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
const G = await import("../../web/js/game/groundwarn.js");
const { HIT_UP, WAVE_S, inside } = await import("../../web/js/game/crowdbattle.js");
const { FOE_MOVES, foeMove } = await import("../../web/js/game/advfoemoves.js");
const { FOES } = await import("../../web/js/game/advfoes.js");
const { artSwitches, artWaits, waitingArt } = await import("../../web/js/game/artgate.js");
const { HURT_PAD, inShape } = await import("../../web/js/game/advhazards.js");
const { PROTOTYPES } = await import("../../web/js/prototype.js");

const ART = new URL("../../web/game-art/", import.meta.url);
const read = (f) => pngPixels(fs.readFileSync(new URL(f, ART)));
const tiles = Object.fromEntries(Object.keys(G.ELEMENTS).map((el) => { const { px } = read(G.groundFile(el, "ground")); return [el, new Uint32Array(px.buffer.slice(px.byteOffset, px.byteOffset + px.length))]; }));
const VIEW = { x0: 0, y0: 0, x1: 220, y1: 200 };
const unit = (a) => ({ dx: Math.cos(a), dy: Math.sin(a) });
const base = { id: 1, move: "bolt", t: 0, warn: 1 };
const ZONES = {
  circle: { ...base, kind: "circle", x: 100, y: 90, r: 30 }, small: { ...base, kind: "circle", x: 100, y: 90, r: 14 },
  line: { ...base, kind: "line", x: 60, y: 60, ...unit(0.6), len: 110, w: 20 }, cone: { ...base, kind: "cone", x: 60, y: 90, ...unit(-0.2), r: 90, half: 0.5 },
  ring: { ...base, kind: "ring", x: 100, y: 100, r0: 20, r1: 80, gap: 0, gapAt: 0 }, gap: { ...base, kind: "ring", x: 100, y: 100, r0: 24, r1: 80, gap: 44, gapAt: 1 },
  safe: { ...base, kind: "safe", x: 110, y: 100, r: 36 }, spots: { ...base, kind: "safe", x: 110, y: 100, r: 30, spots: [{ x: 60, y: 60, r: 30 }, { x: 160, y: 140, r: 34 }] },
  cut: { ...base, kind: "circle", x: 4, y: 100, r: 30 }, // (partly out of the window)
};
/** The rule itself, for a creature whose body's middle is at x, y: a wave at any moment of its run. */
function struck(z, x, y) {
  const f = { x, y: y + HIT_UP };
  if (z.kind !== "ring") return inside({ ...z, t: z.warn }, f, null);
  for (let k = 0; k <= 120; k++) if (inside({ ...z, t: z.warn + (WAVE_S * k) / 120 }, f, null)) return true;
  return false;
}
const row = (n, step, r = 15, gap = 16) => Array.from({ length: n }, (_, i) => ({ ...base, id: i + 1, move: "inkline", kind: "circle", x: 50 + gap * i, y: 90 + (i % 2) * 5, r, warn: 1 + i * step }));
/** One attack each: a single part, a row landing one after another, one landing at once, and parts apart from each other. */
const ATTACKS = { ...Object.fromEntries(Object.entries(ZONES).map(([k, z]) => [k, [z]])), row: row(7, 0.09), bombs: row(4, 0, 18, 22), apart: row(2, 0, 20, 90) };
const hits = (zs, x, y, t = 0) => zs.some((z) => z.warn > t && struck(z, x, y));
const paint = (s, el, o) => { const body = new Uint32Array(s.w * s.h), top = new Uint32Array(s.w * s.h); G.paintWarning(s, G.ELEMENTS[el], tiles[el], o, body, top); return { body, top }; };

test("painted on every dot that hurts and on no other, all through the warning and after the hit; one whole shape however many parts", () => {
  for (const [name, zs] of Object.entries(ATTACKS)) {
    const s = G.joined(zs, VIEW), end = Math.max(...zs.map((z) => z.warn));
    for (const t of [0, 0.3, 0.85, 1, 1.2, end + 1]) for (const [calm, night] of [[false, false], [true, true]]) {
      const { body, top } = paint(s, "stone", { t, calm, night }); let out = 0, bare = 0, dots = 0;
      for (let i = 0; i < body.length; i++) {
        const h = hits(zs, s.x + (i % s.w) + 0.5, s.y + ((i / s.w) | 0) + 0.5, t), on = !!(body[i] || top[i]);
        if (on && !h) out++; if (h) { dots++; if (!on && s.rim[i] === 1) bare++; }
      }
      assert.ok(out <= (zs[0].kind === "ring" ? 0.01 * s.n : 0), `${name} at ${t}: ${out} dots where it does not hurt`); // (a wave is looked at in 120 steps)
      assert.equal(bare, 0, `${name}: an unbroken edge`);
    }
  }
  const z = ZONES.circle, s = G.shapeOf(z, VIEW), on = new Set(s.at);
  for (const h of [0, 0.16, 1]) { const b = new Uint32Array(s.w * s.h); G.paintMark(s, G.ELEMENTS.ember, { h, swell: true }, b); b.forEach((c, i) => c && assert.ok(on.has(i))); }
});
test("a ball that follows: as far from its middle as it touches", () => {
  const z = { ...base, kind: "orb", x: 100, y: 100, r: 12 }, s = G.shapeOf(z, VIEW);
  for (const i of s.at) assert.ok(Math.hypot(s.x + (i % s.w) + 0.5 - 100, s.y + ((i / s.w) | 0) + 0.5 - 100) < 20);
  assert.ok(Math.abs(s.n - Math.PI * 400) < 40);
});
test("one edge, one dot thin, round the joined shape: none where the parts meet, none where the window cuts it, and it closes in as parts land", () => {
  for (const [name, zs] of Object.entries(ATTACKS)) {
    const s = G.joined(zs, VIEW);
    for (const t of [0, 1.05, 1.3]) {
      if (t >= s.end) continue; if (t >= s.next) G.edge(s, t);
      if (zs[0].kind !== "ring") for (const q of s.at) if (s.until[q] > t) {
        const X = s.x + (q % s.w) + 0.5, Y = s.y + ((q / s.w) | 0) + 0.5, out = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !hits(zs, X + a, Y + b, t));
        assert.equal(s.rim[q] === 1, out, `${name} at ${t}`);
      }
      const { top } = paint(s, "tide", { t }); let thin = 0; for (const q of s.at) if (top[q] && s.rim[q] !== 1) thin++;
      assert.ok(thin < 0.2 * s.n, `${name}: ${thin} of ${s.n} dots over the creatures besides the edge`);
    }
  }
  const s = G.joined(ATTACKS.row, VIEW); // (the middle of a part, on another's outline: no line there)
  const alone = ATTACKS.row.reduce((n, z) => { const o = G.shapeOf(z, VIEW); return n + [...o.rim].filter((k) => k === 1).length; }, 0);
  assert.ok([...s.rim].filter((k) => k === 1).length < 0.6 * alone);
});
test("parts that land one after another turn in that order: the line reaches the end of each as it lands, never late", () => {
  const zs = ATTACKS.row, s = G.joined(zs, VIEW);
  let before = 0;
  for (const z of zs) { const mine = [...s.at].filter((q) => s.first[q] === Math.fround(z.warn)).map((q) => s.turn[q]); assert.ok(Math.min(...mine) >= before - 1e-5 && Math.max(...mine) <= z.warn + 1e-5 && Math.max(...mine) > z.warn - 0.02); before = z.warn; }
  const b = G.joined(ATTACKS.bombs, VIEW), turns = [...b.at].map((q) => b.turn[q]);
  assert.ok(Math.min(...turns) < 0.04 && Math.max(...turns) > 0.99); // (all at once: one line across them all)
  const a = G.joined(ATTACKS.apart, VIEW); for (const z of ATTACKS.apart) { const q = Math.round(z.y - 0.5 - a.y) * a.w + Math.round(z.x - 0.5 - a.x); assert.ok(a.turn[q] < 0.1, "apart: each from its own middle"); }
});
test("the front runs from where the attack starts to its far side, and gets there as it hits", () => {
  for (const [name, z] of Object.entries(ZONES)) {
    const s = G.shapeOf(z, VIEW), one = G.joined([z], VIEW);
    assert.ok(Math.max(...s.order) <= 1 && Math.min(...s.order) >= 0, name);
    if (name !== "cut" && !s.wide) assert.ok(Math.max(...s.order) > 0.97 && Math.min(...s.order) < 0.05, name);
    const share = (t) => { const { body } = paint(one, "stone", { t }); let n = 0; for (let i = 0; i < body.length; i++) if (body[i] && body[i] !== G.ELEMENTS.stone.tone) n++; return n; };
    assert.ok(share(0.3) < share(0.6) && share(0.6) < share(0.99), name);
    const full = paint(one, "stone", { t: 0.99 }).body; let solid = 0; for (const q of one.at) if (full[q]) solid++;
    assert.ok(solid > 0.75 * one.n || one.n < 1200, `${name}: the ground itself has turned, ${solid} of ${one.n}`);
  }
});

const lin = (v) => (v <= 10.31475 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4);
const light = new Map();
const lum = (c) => { if (!light.has(c)) light.set(c, 0.2126 * lin(c & 255) + 0.7152 * lin((c >> 8) & 255) + 0.0722 * lin((c >> 16) & 255)); return light.get(c); };
/** When a dot turns by a tenth of full brightness or more, up after down or down after up. A flash is two of them: there and
 * back (the usual measure, in the web's own safety rules: fewer than three in any second). */
function turnsOf(series) {
  const turns = []; let ref = series[0], dir = 0;
  series.forEach((v, k) => {
    if (dir >= 0 && v > ref) { if (dir) ref = v; } else if (dir <= 0 && v < ref) { if (dir) ref = v; }
    if (v - ref >= 0.1 && dir <= 0) { turns.push(k); dir = 1; ref = v; } else if (ref - v >= 0.1 && dir >= 0) { turns.push(k); dir = -1; ref = v; }
  });
  return turns;
}
test("no blinking: no dot goes bright and dark more than once in a second, in a warning or in a hit; the two together stay under three", () => {
  const ground = 0xff4e8923 >>> 0, FPS = 60;
  for (const el of Object.keys(G.ELEMENTS)) for (const [name, warn] of [["circle", 0.6], ["cone", 1.4], ["line", 1], ["safe", 2.4], ["row", 1.54], ["bombs", 1]]) for (const calm of [false, true]) {
    const zs = ATTACKS[name].map((z) => (ATTACKS[name].length > 1 ? z : { ...z, warn })), s = G.joined(zs, VIEW), L = G.ELEMENTS[el], body = new Uint32Array(s.w * s.h), top = new Uint32Array(s.w * s.h);
    const parts = zs.map((z) => { const o = G.shapeOf(z, VIEW); return { o, warn: z.warn, px: new Uint32Array(o.w * o.h) }; });
    const pick = [...s.at].filter((_, i) => i % 41 === 0), rows = pick.map(() => []), all = Math.round(warn * FPS);
    for (let k = 0; k < all + 2 * FPS; k++) { // (as the screen puts it together: the marks of what has landed, the warning over them)
      const t = k / FPS;
      if (t < s.end) G.paintWarning(s, L, tiles[el], { t, calm }, body, top); else { body.fill(0); top.fill(0); }
      const down = parts.filter((p) => t >= p.warn);
      for (const p of down) G.paintMark(p.o, L, { h: t - p.warn, swell: !calm && !p.o.wide && p.warn === zs[0].warn, soft: p.o.wide }, p.px);
      const marked = (q) => { let c = 0; const X = s.x + (q % s.w), Y = s.y + ((q / s.w) | 0); for (const { o, px } of down) { const x = X - o.x, y = Y - o.y; if (x >= 0 && y >= 0 && x < o.w && y < o.h && px[y * o.w + x]) c = px[y * o.w + x]; } return c; };
      pick.forEach((p, i) => rows[i].push(lum(top[p] || body[p] || marked(p) || ground)));
    }
    const most = (at) => at.reduce((m, a) => Math.max(m, at.filter((b) => b >= a && b < a + FPS).length), 0) >> 1;
    rows.forEach((row, i) => {
      const hit = Math.ceil(s.first[pick[i]] * FPS - 0.01); // (when this dot is first struck)
      if (process.env.SHOW) { const k = `${el} ${name} ${calm}`; (globalThis.T ||= {})[k] = Math.max(globalThis.T[k] || 0, most(turnsOf(row.slice(0, hit))) * 100 + most(turnsOf(row.slice(hit))) * 10 + most(turnsOf(row))); return; }
      const w = most(turnsOf(row.slice(0, hit))), h = most(turnsOf(row.slice(hit)));
      assert.ok(w <= 1 && h <= 1, `${el} ${name}: ${w} in the warning, ${h} in the hit`);
      assert.ok(most(turnsOf(row)) < 3, `${el} ${name}`);
    });
  }
  if (process.env.SHOW) console.log(JSON.stringify(globalThis.T));
});
test("the one swell: small areas only, attacks together count as one, a second apart, eased, none with less movement asked for", () => {
  const view = 40000, s = (n) => ({ n });
  assert.ok(G.maySwell([s(9000)], [], view, 5000));
  assert.ok(!G.maySwell([s(10001)], [], view, 5000));
  assert.ok(!G.maySwell([s(6000), s(6000)], [], view, 5000));
  assert.ok(!G.maySwell([s(6000)], [s(6000)], view, 5000));
  assert.ok(!G.maySwell([s(100)], [], view, 999));
  let up = 0, last = 0; for (let h = 0; h <= G.SWELL_S; h += 1 / 60) { const k = G.swellShare(h); assert.ok(Math.abs(k - last) < 0.12); if (k < last && !up) up = 1; if (up) assert.ok(k <= last + 1e-9); last = k; }
  assert.deepEqual([...new Set(Array.from({ length: 100 }, (_, i) => G.frontAt(i / 100, true)))].length, 4, "calm: four still steps");
});

test("which attacks: every one of a normal enemy's that hurts; none of a guardian's, a mini boss's, a healing or a planted one", () => {
  for (const [kind, f] of Object.entries(FOES)) if (!f.fresh) for (const id of f.moves) {
    const m = foeMove(id); if (m.power === 0 || m.after === "heal") assert.ok(!G.takesMove(id), id); else assert.ok(G.takesMove(id), `${kind}: ${id}`);
  }
  for (const id of ["golem_fist", "kui_ring", "tidal_slam", "blank_out", "moss_ring", "plant_banner"]) assert.ok(!G.takesMove(id), id);
  assert.ok(!G.takesZone({ kind: "circle", move: "bolt", heal: true }));
  assert.ok(G.harmless({ move: "plant_banner" }) && !G.harmless({ move: "bolt" }) && !G.harmless({ move: "moss_ring", heal: true }));
  for (const id of G.GROUND_MOVES) assert.ok(FOE_MOVES.some((m) => m.id === id) && G.lookOfMove(id), id);
});
test("a boss joins by listing its move", () => {
  assert.deepEqual(Object.keys(G.BOSS_GROUND).filter((id) => !/^(witness|marid|mumbler|nas|junk|spark)_/.test(id)), ["page_fold", "margin_lines", "page_rub", "page_half", "erase"], "El Testigo, the Marid, the Mumbler, the Nasnas, Static and Blank Page are the only ones so far");
  G.BOSS_GROUND.tidal_slam = "ember";
  assert.ok(G.takesMove("tidal_slam")); assert.equal(G.lookOfMove("tidal_slam", "tide").id, "ember");
  delete G.BOSS_GROUND.tidal_slam;
});

/** A screen that only writes down what is put on it. */
function screen(calm = false) {
  const puts = [], asked = [];
  const canvas = (w, h) => { const c = { width: w, height: h }; c.getContext = () => ({ drawImage: () => {}, createImageData: (a, b) => ({ data: new Uint8ClampedArray(a * b * 4) }), getImageData: (_, __, a, b) => ({ data: new Uint8ClampedArray(a * b * 4) }), putImageData: () => {} }); return c; };
  const W = G.groundWarner({ ctx: { drawImage: (...a) => puts.push(a) }, want: (f) => { asked.push(f); return { width: 48, height: 40, file: f }; }, calm: () => calm, canvas });
  return { W, puts, asked };
}
test("on the screen: warned, struck once, marked, gone; its edge comes last; a rolling wave leaves no mark", () => {
  const { W, puts, asked } = screen(), z = { ...ZONES.circle, element: "stone" };
  W.under([z], VIEW, 0); W.over(0);
  assert.equal(puts.length, 2); assert.equal(puts[1][0], [...W.live][0].top.c, "the edge is the last thing drawn");
  assert.ok(asked.length && asked.every((f) => /^adventure\/warn\//.test(f)));
  W.under([{ ...z, t: 1, landed: true }], VIEW, 1000); W.under([{ ...z, t: 1.05, landed: true }], VIEW, 1050);
  assert.equal(W.marks.length, 1); assert.ok(W.marks[0].swell);
  puts.length = 0; W.over(1100); assert.ok(puts.some((p) => p[0].file || p[0].width), "the burst");
  W.under([], VIEW, 1000 + G.MARK_S * 1000 + 1); assert.equal(W.marks.length, 0); assert.equal(W.live.size, 0);
  const r = { ...ZONES.ring, id: 2 }; W.under([r], VIEW, 5000); W.under([{ ...r, landed: true }], VIEW, 5100); assert.equal(W.marks.length, 0);
  W.under([{ ...z, id: 3, landed: true }], VIEW, 6000); assert.equal(W.marks.length, 0, "one it never saw warn");
  W.under([{ ...z, id: 4, waiting: true }], VIEW, 6100); assert.equal(W.live.size, 0);
  const many = screen(), zs = ATTACKS.row; many.W.under(zs, VIEW, 0); assert.equal(many.W.live.size, 1, "a row is one warning");
  assert.equal(many.puts.length, 1); many.W.under([{ ...zs[0], landed: true }, ...zs.slice(1)], VIEW, 1000); assert.deepEqual([many.W.live.size, many.W.marks.length], [1, 1]);
  many.W.under([...zs.slice(1), ...zs.map((o) => ({ ...o, id: o.id + 20, t: 0.4 }))], VIEW, 1010); assert.equal(many.W.live.size, 2, "the same attack again is another");
  assert.ok(many.W.lights().length && many.W.lights().every((l) => l.k >= 0 && l.k <= 1 && l.r > 0));
  const still = screen(true); still.W.under([z], VIEW, 0); still.W.under([{ ...z, landed: true }], VIEW, 1000); assert.ok(!still.W.marks[0].swell);
});
test("an area's own dangers: painted exactly where they strike, at the feet, in their own time; no blinking, no burst, no swell", () => {
  const cue = (id, part, what, shape, o = {}) => ({ id, part, what, shape, t: 0, warn: 2, k: 0, acted: false, ...o }), line = { kind: "line", x: 40, y: 40, dx: 1, dy: 0, len: 120, w: 16 };
  const cues = [cue(1, "gates", "gate-shut", { kind: "tiles", cols: 20, set: new Set([64, 65, 66]), x: 88, y: 56, across: "ew" }), cue(2, "slits", "bolts", { kind: "line", x: 30, y: 120, ...unit(0), len: 150, w: 10 }),
    cue(3, "vents", "burst", { kind: "circle", x: 100, y: 100, r: 22 }), cue(4, "ink", "wave", { kind: "band", axis: "x", at: 0, w: 56, x: 0, y: 0, dir: 1 }), cue(5, "carts", "cart", { ...line, kind: "circle", r: 14, line })];
  const cart = (x, y) => { for (let d = 0; d <= line.len; d += 0.25) if (inShape({ kind: "circle", x: line.x + d, y: line.y, r: 14 }, x, y, HURT_PAD)) return true; return false; };
  const zs = G.dangerZones([...cues, cue(6, "tide", "flood", { kind: "tiles", cols: 20, set: new Set([1]) }), cue(7, "gates", "gate-open", cues[0].shape)]);
  assert.equal(zs.length, 5, "not the tide's foam, not a gate that opens");
  zs.forEach((z, i) => {
    assert.ok(G.takesZone(z)); assert.equal(z.warn, 2);
    const s = G.joined([z], VIEW), own = i === 4 ? cart : (x, y) => inShape(cues[i].shape, x, y), on = new Set(s.at); let wrong = 0, all = 0;
    for (let y = VIEW.y0; y < VIEW.y1; y++) for (let x = VIEW.x0; x < VIEW.x1; x++) { const o = own(x + 0.5, y + 0.5), p = x >= s.x && y >= s.y && x < s.x + s.w && y < s.y + s.h && on.has((y - s.y) * s.w + x - s.x); if (o) all++; if (o !== p) wrong++; }
    assert.ok(all > 300 && wrong <= (i === 4 ? 8 : 0), `${z.move}: ${wrong} of ${all}`);
    const turns = [...s.at].map((q) => s.turn[q]); assert.ok(Math.max(...turns) <= 2 && Math.max(...turns) > 1.8, `${z.move}: the line is across as it strikes`);
  });
  const { W, puts } = screen(); W.under(zs, VIEW, 0); assert.equal(W.live.size, 5);
  W.under(zs.map((z) => ({ ...z, t: 2, landed: true })), VIEW, 2000); assert.equal(W.marks.length, 3, "no mark along rails or a wave's path: what rolls there is its own picture");
  assert.ok(W.marks.every((m) => !m.swell && !m.bursts.length)); puts.length = 0; W.over(2050); assert.equal(puts.length, 0);
});
test("every burst stands with its foot where the attack hurts", () => {
  for (const [name, z] of Object.entries(ZONES)) for (const p of G.burstSpots(z, "ember", VIEW)) assert.ok(struck(z, p.x, p.y), name);
});

test("hidden: its own switch, its pictures behind the gate, only the 64 colours; switched off, the fight screen never makes it", () => {
  assert.equal(ON.adv_ground_warn, true);
  const files = fs.readdirSync(new URL("adventure/warn/", ART)).map((f) => `adventure/warn/${f}`).sort();
  assert.deepEqual(waitingArt().filter((f) => f.startsWith("adventure/warn/")).sort(), files);
  const gpl = fs.readFileSync(new URL("../../game/palette-resurrect64.gpl", import.meta.url), "utf8").split(/\r?\n/).map((l) => l.match(/^\s*(\d+)\s+(\d+)\s+(\d+)/)).filter(Boolean).map((m) => `${+m[1]},${+m[2]},${+m[3]}`), pal = new Set([...gpl, "212,172,106", "133,83,65", "42,106,60", "58,132,67"]); // (the 64 and the 4 shared ones added to them)
  const SEA = new Set(["143,124,108", "116,102,94"]); // (sea_ground.png alone keeps these two: the owner, 2026-12-29, "keep them for now"; pinned in game/art-gate/kept-grounds.txt)
  for (const f of files) {
    assert.deepEqual(artSwitches(f), /\/(sea|gale|paper|crystal|plain|shade|ink|fog|leap)_/.test(f) ? ["own_effects"] : ["adv_ground_warn", "raid_boss_art"]); assert.ok(artWaits(f));
    const { px } = read(f); for (let i = 0; i < px.length; i += 4) if (px[i + 3]) { const c = `${px[i]},${px[i + 1]},${px[i + 2]}`; assert.ok(px[i + 3] === 255 && (pal.has(c) || (/sea_ground\.png$/.test(f) && SEA.has(c))), `${f} ${c}`); }
  }
  for (const L of Object.values(G.ELEMENTS)) for (const k of ["tone", "lite", "edge", "hot", "mark"]) assert.ok(pal.has(`${L[k] & 255},${(L[k] >> 8) & 255},${(L[k] >> 16) & 255}`), `${L.id} ${k}`);
  const src = fs.readFileSync(new URL("../../web/js/game/livebattle-ui.js", import.meta.url), "utf8");
  assert.match(src, /const GW = ADV && GROUND_WARN \? groundWarner/); assert.match(src, /const ours = \(z\) => \(FORG \? ownsZone\(z\) : !!GW && takesZone\(z\)\);/);
  assert.match(src, /if \(GW\) warnOver\(now\);[^\n]*\n    ctx\.setTransform\(/, "the edge goes on while the canvas is still in the world's own places, after every effect");
  const at = (t) => { const i = src.indexOf(t); assert.ok(i > 0, t); return i; }, stand = at("drawThings(now, ox, oy, seen);"); // every warning's shape lies on the ground, before any creature; only its edge comes again
  assert.ok(at('if (BELOW) drawZones(now, "under");') < stand && at("GW.edges();") < stand && at("if (BELOW && !litNow && !ADVDRAW.covered(v)) drawZones(now);") > stand); assert.ok(G.EDGE_OVER <= 0.5);
  assert.match(src, /const BELOW = !!LAY \|\| \(ADV && \(GROUND_WARN \|\| feature\("adv_boss_places"\)\)\);/); assert.match(src, /function drawZones\(now, part = BELOW \? "edge" : "all"\)/, "raids, and Adventure with both switches off: as it was");
  for (const m of src.matchAll(/^.*\bGW\b.*$/gm)) assert.match(m[0], /const GW =|const ours =|if \(GW|GW && share|const out = GW \? GW\.lights\(\) : \[\];|const BELOW =|^\s+GW\.over\(now\);/, m[0]);
});

test("the thin dark rim (the hub, 2026-12-29: warnings were lost on sand and red rock): one dot, outside the coloured line, on the ground only, and what is coloured stays exactly what is struck", () => {
  for (const z of [{ kind: "circle", x: 100, y: 100, r: 30 }, { kind: "cone", x: 60, y: 100, r: 70, half: 0.5, ...unit(0.3) }, { kind: "line", x: 40, y: 60, len: 120, w: 14, ...unit(0.7) }]) {
    const zone = { id: 1, move: "tusk_rush", warn: 1, t: 0.3, ...z }, s = G.joined([zone], VIEW), plain = paint(s, "stone", { t: 0.3 }), got = paint(s, "stone", { t: 0.3, rim: true }), mine = new Set(s.at);
    assert.deepEqual(got.top, plain.top, "nothing more over the creatures"); let rim = 0;
    for (let i = 0; i < got.body.length; i++) if (got.body[i] !== plain.body[i]) { rim++; assert.ok(!mine.has(i), "never inside"); const x = i % s.w; assert.ok([x && i - 1, x < s.w - 1 && i + 1, i - s.w, i + s.w].some((q) => mine.has(q)), "one dot wide"); }
    assert.ok(rim > 40, z.kind);
  }
});
