// Attack warnings, "the ground reacts" (prototype adv_ground_warn; the owner, 2026-12-27, of the picture
// decision-pictures/attack-warnings-2: "the ground reacting is cool"). Where an attack will land, the ground itself stirs
// in the attack's element: cracks, sparks, puddles, coals, roots, fog.
//
//   1. The whole area changes tone at once, inside a thin quiet edge of the element's colour.
//   2. A thin white line runs through it from where the attack starts and reaches the far side at the moment of the hit:
//      how much is left is how much time is left. Behind it the ground itself has turned: the element's picture, whole.
//   3. In the last fifth the edge goes white, once, and stays white.
//   4. The hit: the element bursts out of the ground, and a mark is left that thins out in 1.7 s.
// An attack in several parts (a row of spikes, a line of bombs) is ONE warning: one ground, one edge round the joined
// shape. Parts that land one after another turn in that order: the line reaches the end of each as it lands.
// In the dark a warning lights its own ground (lights: the screen adds them to its light), so the picture is seen.
//
// Fair (skill boss-design): a dot is painted only if a creature standing there would be hurt, by asking the rule that
// strikes (crowdbattle.js inside), so the picture and the hurt can't drift apart. The edge and the front lie on the ground
// too, and once more, fainter, over everything, creatures and effects. The time is told by a shape that moves, not by a colour or a sound.
// Safe for eyes: nothing blinks. The only brightening is ONE soft swell as a small attack lands: never over more than
// BRIGHT_SHARE of what is on screen (attacks landing together count as one), never twice within SWELL_GAP. With less
// movement asked for: the front in four still steps, no swell, no rising burst.
//
// For the bosses: list a move in BOSS_GROUND with its element (or null: the move's own) and it is drawn this way, whatever
// its shape. Pure sums up to groundWarner; tests/js/groundwarn.test.mjs reads the dots.
import { HIT_R, HIT_UP, inside } from "./crowdbattle.js";
import { RING_EXTRA } from "./hurtshape.js";
import { FOES } from "./advfoes.js";
import { HURT_PAD, inShape, TILE } from "./advhazards.js";
import { foeMove } from "./advfoemoves.js";
import { drawsOwn, warnsOwn } from "./advfoefx.js";
import { ATTACKS, FOG_TILE, LOOKS as OWN_LOOKS, OWN_FX, attackRow, groundOf, lookNameOf } from "./ownfx.js";
import { bossMove } from "./raid.js";
import { WAY_OF, motes, step as fillStep, washOnly } from "./warnfill.js";

export const BRIGHT_SHARE = 0.25, SWELL_GAP = 1000, SWELL_S = 0.32, MARK_S = 1.7, BURST_S = 0.7, EDGE_OVER = 0.5;
const LAST = 0.8; // (the last fifth)
const rgb = (hex) => (0xff000000 | (parseInt(hex.slice(4, 6), 16) << 16) | (parseInt(hex.slice(2, 4), 16) << 8) | parseInt(hex.slice(0, 2), 16)) >>> 0; // (as a canvas keeps a dot: red first)
/** Colours changed for others on a canvas's own dots (one number each); `map`: {hex: hex}. */
export function dyeDots(px, map) {
  const to = new Map(Object.entries(map).map(([a, b]) => [rgb(a), rgb(b)]));
  for (let i = 0, last = 0, put = 0; i < px.length; i++) { const p = px[i]; if (!p) continue; if (p !== last) { last = p; put = to.get(p) ?? p; } px[i] = put; }
  return px;
}
const INK = rgb("2e222f"), WHITE = rgb("ffffff");
/** Each element's colours: the area's tone, and on dark ground a lighter one; its edge; its hottest; the mark it leaves. */
const LOOKS = {
  stone: ["3e3546", "7f708a", "f79617", "fbff86", "3e3546"], spark: ["323353", "4d65b4", "8fd3ff", "fbff86", "3e3546"],
  tide: ["0b5e65", "0b8a8f", "30e1b9", "8ff8e2", "0b5e65"], ember: ["6e2727", "b33831", "fb6b1d", "f9c22b", "6e2727"],
  grove: ["2e222f", "676633", "91db69", "cddf6c", "4c3e24"], dusk: ["45293f", "905ea9", "a884f3", "eaaded", "6b3e75"],
};
const lookFrom = (id, [tone, lite, edge, hot, mark, glow = hot]) => ({ glow: rgb(glow), id, tone: rgb(tone), lite: rgb(lite), edge: rgb(edge), hot: rgb(hot), mark: rgb(mark), toneHex: `#${tone}`, edgeHex: `#${edge}`, hotHex: `#${hot}` });
export const ELEMENTS = Object.fromEntries(Object.entries(LOOKS).map(([id, c]) => [id, lookFrom(id, c)]));
/** An element's pictures in other colours (a raid boss's version): `dye` {hex: hex} for the pictures, `colours` as in LOOKS. */
export const dyedLook = (id, key, colours, dye) => ({ ...lookFrom(id, colours), key: `${id}/${key}`, dye });
/** An element's look (one with no art of its own, wind or plain: stone's). */
export const elementLook = (el) => ELEMENTS[el] || ELEMENTS.stone;
export const groundFile = (el, part) => `adventure/warn/${el}_${part}.png`;
const SMALL_TOO = new Set(["spark", "tide", "ember", "grove"]); // (these have a small burst; the others' big one serves)

/** A boss's moves drawn this way: {move id: element or null}. Each boss joins with its own pictures. */
export const BOSS_GROUND = { witness_stamp: null, witness_crack: null, witness_sweep: null, witness_disc: null, witness_disc_back: null, witness_rocks: null, // (El Testigo)
  marid_bolt: null, marid_call: null, marid_throw: null, // (the Marid)
  mumbler_slam: null, mumbler_rush: null, mumbler_ring: null, // (the Mumbler)
  nas_leap: null, nas_claw: null, nas_drops: null, // (the Nasnas)
  junk_door: null, junk_barrel: null, junk_shove: null, junk_horn: null, spark_spits: null, spark_pop: null, // (Static)
  page_fold: null, margin_lines: null, page_rub: null, page_half: null, erase: null }; // (Blank Page; not his Blank Out, all of the floor but one spot)
/** Those whose landing has a picture of its own (bossart.js, or its stand-in), so nothing else bursts out of the ground there. */
const OWN_LANDING = new Set(Object.keys(BOSS_GROUND));
/** The normal enemies' attacks that hurt: not a mini boss's or a guardian's, not a healing ring or a planted banner. */
export const GROUND_MOVES = new Set([...Object.values(FOES).filter((f) => !f.fresh).flatMap((f) => f.moves), "spark_chain"] // (the last: the Spark-crowned elites')
  .filter((id) => { const m = foeMove(id); return m && m.power !== 0 && m.after !== "heal" && !drawsOwn(id) && !warnsOwn(id); }));
/** Whether this zone's warning is drawn here. */
export const takesMove = (id) => GROUND_MOVES.has(id) || id in BOSS_GROUND || OWN_MOVES.has(id);
/** (prototype own_effects: every boss's, mini boss's and new enemy's that lands on the ground, ownfx.js) */
const OWN_MOVES = new Set(OWN_FX ? Object.keys(ATTACKS).filter((id) => groundOf(id, ((foeMove(id) || bossMove(id) || {}).zone || {}).kind) === "dots") : []);
export const takesZone = (z) => !!z.rule || !z.heal && z.kind !== "chain" && takesMove(z.move);
/** One that hurts nobody (a banner being planted): only a thin line shows how far it reaches, no danger's red, no wash. */
export const harmless = (z) => !z.heal && (foeMove(z.move) || {}).power === 0;
/** The look of a move's warning. */
export const lookOfMove = (id, element) => (OWN_FX && ownLook(lookNameOf(id))) || elementLook(BOSS_GROUND[id] || element || (foeMove(id) || {}).element);
const ownMade = new Map();
/** A look of ownfx.js by its name, or an element's; null for neither. */
export function ownLook(name) {
  const o = OWN_LOOKS[name]; if (!o) return ELEMENTS[name] || null;
  if (!ownMade.has(name)) ownMade.set(name, { ...dyedLook(o.el, name, o.colours, o.dye), tile: o.tile, puff: o.puff });
  return ownMade.get(name);
}
/** Whether something else than the element's burst shows where this one lands. */
const landsOwn = (id) => { const row = OWN_FX && attackRow(id); return row ? row.burst !== "ground" : OWN_LANDING.has(id); };

// ---------- an area's own dangers (advhazards.js) ----------
/** Each one's element. The tide isn't here: its own foam runs up the sand (advhazards-draw.js). */
const DANGER = { vents: "tide", lightning: "spark", gates: "tide", slits: "stone", carts: "stone", rock: "stone", ink: "dusk", shelves: "dusk" };
/** The dangers of an area that are being told, as warnings: [zone]. `cues`: hazardView's. Each asks the area's own rule who
 * is struck (inShape; a cart: anywhere along its rails), at a creature's feet. `quiet`: its landing has a picture of its
 * own (a bolt, steam, arrows), so nothing bursts here and nothing swells. */
export function dangerZones(cues) {
  return (cues || []).filter((c) => DANGER[c.part] && c.what !== "gate-open").map((c) => {
    const s = c.shape, z = { id: `area${c.id}`, foe: "area", move: `area_${c.part}`, element: DANGER[c.part], t: c.t, warn: c.warn, landed: c.acted, quiet: true, x: s.x, y: s.y, rule: (x, y) => inShape(s, x, y) };
    if (s.kind === "circle" && s.line) { // (the line is told; the cart rolls it once it has set off)
      const l = s.line, far = s.r + HURT_PAD, along = (x, y) => Math.max(0, Math.min(l.len, (x - l.x) * l.dx + (y - l.y) * l.dy));
      return { ...z, kind: "line", x: l.x, y: l.y, dx: l.dx, dy: l.dy, len: l.len, w: 2 * s.r, runs: true, rule: (x, y) => { const u = along(x, y); return Math.hypot(x - l.x - l.dx * u, y - l.y - l.dy * u) <= far; } };
    }
    if (s.kind === "circle") return { ...z, kind: "circle", r: s.r };
    if (s.kind === "line") return { ...z, kind: "line", dx: s.dx, dy: s.dy, len: s.len, w: s.w };
    if (s.kind === "band") return { ...z, kind: "band", axis: s.axis, at: s.at, w: s.w, dir: s.dir, runs: true };
    const at = [...s.set].map((i) => [(i % s.cols) * TILE, Math.floor(i / s.cols) * TILE]); // (whole tiles: a gate's)
    return { ...z, kind: "tiles", r: Math.max(...at.flatMap(([x, y]) => [[x, y], [x + TILE, y], [x, y + TILE], [x + TILE, y + TILE]].map(([a, b]) => Math.hypot(a - s.x, b - s.y)))) };
  });
}

// ---------- the shape, dot by dot ----------
const WIDE = new Set(["safe", "half", "stripes", "grid", "checker", "petals", "spiral", "cross", "bands", "word", "band"]); // (as far as the screen shows)
const ORDER = {
  line: (z, x, y) => ((x - z.x) * z.dx + (y - z.y) * z.dy + HIT_R) / (z.len + 2 * HIT_R),
  tiles: (z, x, y) => Math.hypot(x - z.x, y - z.y) / z.r,
  band: (z, x, y) => 0.5 + ((z.axis === "x" ? x : y) - z.at) * (z.dir || 1) / (z.w + 2 * HURT_PAD),
  ring: (z, x, y, R) => { const r0 = Math.max(0, Math.min(z.r0, z.r1) - RING_EXTRA); return (Math.hypot(x - z.x, y - z.y) - r0) / (R - r0); },
};
const reach = (z) => (z.kind === "line" || z.kind === "sweep" ? z.len + HIT_R : z.kind === "ring" ? Math.max(z.r0, z.r1) + RING_EXTRA : (z.r || 16) + (z.kind === "orb" ? ORB_R : HIT_R));
const ORB_R = 8; // (a ball touches a creature from this far off: advbattle.js)
/** Would a creature with its body's middle on this dot be struck? (A rolling wave: at any moment of its run.) */
export function strikes(z) {
  if (z.rule) return z.rule;
  if (z.kind === "ring") return (x, y) => {
    const dx = x - z.x, dy = y - z.y, d = Math.hypot(dx, dy);
    if (d < Math.min(z.r0, z.r1) - RING_EXTRA || d > Math.max(z.r0, z.r1) + RING_EXTRA) return false;
    return !z.gap || Math.abs(((Math.atan2(dy, dx) - z.gapAt + 3 * Math.PI) % (2 * Math.PI)) - Math.PI) * Math.max(d, 1) > z.gap / 2;
  };
  if (z.kind === "sweep") return (x, y) => {
    const d = Math.hypot(x - z.x, y - z.y), a0 = Math.min(z.a0, z.a0 + z.turn), off = (((Math.atan2(y - z.y, x - z.x) - a0) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    return d <= z.len + HIT_R && off <= Math.abs(z.turn);
  };
  if (z.kind === "orb") return (x, y) => Math.hypot(x - z.x, y - z.y) < z.r + ORB_R;
  const at = { ...z, t: z.warn }, p = { x: 0, y: 0 };
  return (x, y) => { p.x = x; p.y = y + HIT_UP; return inside(at, p, null); };
}
/** The dots of a zone: {x, y, w, h: its box in the world, whole px; n: how many; at: each one's place in the box; order: 0
 * where the attack starts to 1 where it ends; rim: 1 the outer line, 2 the edge's colour, 3 the next dot in, 0 within;
 * long: px from start to end}. `view`: the part of the world to stay within. `rims` false: no `rim` (joined works out its own). */
export function shapeOf(z, view, rims = true) {
  const wide = WIDE.has(z.kind), R = reach(z);
  let x0, y0, x1, y1;
  if (wide) ({ x0, y0, x1, y1 } = view);
  else if (z.kind === "line") {
    const ex = z.x + z.dx * z.len, ey = z.y + z.dy * z.len, m = z.w / 2 + 2 * HIT_R;
    x0 = Math.min(z.x, ex) - m; x1 = Math.max(z.x, ex) + m; y0 = Math.min(z.y, ey) - m; y1 = Math.max(z.y, ey) + m;
  } else { x0 = z.x - R; x1 = z.x + R; y0 = z.y - R; y1 = z.y + R; }
  x0 = Math.floor(Math.max(x0, view.x0)) - 1; y0 = Math.floor(Math.max(y0, view.y0)) - 1; x1 = Math.ceil(Math.min(x1, view.x1)) + 1; y1 = Math.ceil(Math.min(y1, view.y1)) + 1;
  const w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0), hit = strikes(z), on = new Uint8Array(w * h);
  const has = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? hit(x0 + x + 0.5, y0 + y + 0.5) : !!on[y * w + x]); // (past the box the rule itself is asked: a shape cut by the box gets no edge along the cut)
  let n = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (hit(x0 + x + 0.5, y0 + y + 0.5)) { on[y * w + x] = 1; n++; }
  const at = new Int32Array(n), order = new Float32Array(n), rim = new Uint8Array(rims ? n : 0), layer = rims ? new Uint8Array(w * h) : null;
  if (rims) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on[y * w + x] && !(has(x - 1, y) && has(x + 1, y) && has(x, y - 1) && has(x, y + 1))) layer[y * w + x] = 1;
  if (rims) for (const k of [1, 2]) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (on[i] && !layer[i] && ((x && layer[i - 1] === k) || (x < w - 1 && layer[i + 1] === k) || (y && layer[i - w] === k) || (y < h - 1 && layer[i + w] === k))) layer[i] = k + 1;
  }
  const far = wide ? Math.max(1, ...[[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => Math.hypot(x - z.x, y - z.y))) : R;
  const spots = z.kind === "safe" ? z.spots || [z] : null; // (everywhere but a clear spot: it closes in on the spot, so it shows where to go)
  const ord = ORDER[z.kind] || (spots ? (_, x, y) => 1 - Math.min(...spots.map((q) => Math.max(0, Math.hypot(x - q.x, y - q.y) - q.r + HIT_R))) / far : (_, x, y) => Math.hypot(x - z.x, y - z.y) / far);
  let i = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on[y * w + x]) { at[i] = y * w + x; order[i] = Math.max(0, Math.min(1, ord(z, x0 + x + 0.5, y0 + y + 0.5, far))); if (rims) rim[i] = layer[y * w + x]; i++; }
  return { x: x0, y: y0, w, h, n, at, order, rim, wide, long: z.kind === "line" ? z.len + 2 * HIT_R : z.kind === "ring" ? far - Math.max(0, Math.min(z.r0, z.r1) - RING_EXTRA) : far };
}

/** One warning from all the parts of an attack: {x, y, w, h, n, at, rim} as shapeOf, and for each dot `turn`: the time (s
 * from the start) the line gets there; `pace`: s the line needs for one px there; `first`, `until`: when it is struck
 * first and last. The hurt is the parts' own, dot for dot. */
export function joined(parts, view) {
  const list = parts.map((z) => ({ z, s: shapeOf(z, view, false) })).sort((a, b) => a.z.warn - b.z.warn);
  if (list.length === 1) { // (one part alone, as a boss's across the whole view: straight over, it has to be ready within a frame or two)
    const { z, s } = list[0], T = z.warn, size = s.w * s.h, turn = new Float32Array(size), until = new Float32Array(size);
    for (let i = 0; i < s.n; i++) { const p = s.at[i]; turn[p] = s.order[i] * T; until[p] = T; }
    const all = { x: s.x, y: s.y, w: s.w, h: s.h, n: s.n, at: s.at, turn, pace: new Float32Array(size).fill(T / s.long), first: until, until, wide: s.wide, end: T, zones: [z], hits: [strikes(z)], rim: null };
    edge(all, 0); return all;
  }
  const x = Math.min(...list.map((p) => p.s.x)), y = Math.min(...list.map((p) => p.s.y)), w = Math.max(...list.map((p) => p.s.x + p.s.w)) - x, h = Math.max(...list.map((p) => p.s.y + p.s.h)) - y;
  const whose = new Int16Array(w * h).fill(-1), turn = new Float32Array(w * h), pace = new Float32Array(w * h), first = new Float32Array(w * h), until = new Float32Array(w * h);
  const place = (s, p) => (s.y - y + ((p / s.w) | 0)) * w + s.x - x + (p % s.w);
  const wide = list.some((p) => p.s.wide);
  let before = 0, last = []; // (when the parts before these landed, and which they were)
  for (let a = 0; a < list.length;) {
    let b = a; while (b < list.length && list[b].z.warn === list[a].z.warn) b++;
    const T = list[a].z.warn, set = Array.from({ length: b - a }, (_, k) => k), top = (k) => (set[k] === k ? k : (set[k] = top(set[k])));
    for (let k = a; k < b; k++) for (const p of list[k].s.at) { const q = place(list[k].s, p), o = whose[q]; if (o >= a) set[top(k - a)] = top(o - a); }
    for (let k = a; k < b; k++) for (const p of list[k].s.at) { const q = place(list[k].s, p); until[q] = T; if (whose[q] < 0) { whose[q] = k; first[q] = T; } }
    for (const root of new Set(set.map((_, k) => top(k)))) {
      const mine = set.map((_, k) => k).filter((k) => top(k) === root).map((k) => list[a + k]);
      if (!last.length && mine.length === 1) { // (one part alone: its own way across)
        const { s } = mine[0]; s.at.forEach((p, i) => { const q = place(s, p); turn[q] = s.order[i] * T; pace[q] = T / s.long; }); continue;
      }
      const from = last.length ? last.reduce((m, p) => (Math.hypot(p.z.x - mine[0].z.x, p.z.y - mine[0].z.y) < Math.hypot(m.z.x - mine[0].z.x, m.z.y - mine[0].z.y) ? p : m)).z : mine[0].z;
      let lo = Infinity, hi = 0; const dots = [];
      for (const m of mine) for (const p of m.s.at) { const q = place(m.s, p); if (list[whose[q]] !== m) continue; const d = Math.hypot(x + (q % w) + 0.5 - from.x, y + ((q / w) | 0) + 0.5 - from.y); dots.push(q, d); lo = Math.min(lo, d); hi = Math.max(hi, d); }
      const k = (T - before) / Math.max(1, hi - lo);
      for (let i = 0; i < dots.length; i += 2) { turn[dots[i]] = before + (dots[i + 1] - lo) * k; pace[dots[i]] = k; }
    }
    before = T; last = list.slice(a, b); a = b;
  }
  const at = Int32Array.from(whose.keys()).filter((q) => whose[q] >= 0), all = { x, y, w, h, n: at.length, at, turn, pace, first, until, wide, end: before, zones: list.map((p) => p.z), rim: null };
  all.hits = list.map((p) => strikes(p.z));
  edge(all, 0);
  return all;
}
/** The joined shape's edge at `t`, round what is still to be struck: rim 1 the outermost dot, 2 the next one in. */
export function edge(all, t) {
  const { w, h, at, until } = all, rim = new Uint8Array(w * h), on = (q) => until[q] > t;
  const far = (X, Y) => all.zones.some((z, i) => z.warn > t && all.hits[i](all.x + X + 0.5, all.y + Y + 0.5)); // (past the box the rule is asked, as in shapeOf)
  const has = (X, Y) => (X < 0 || Y < 0 || X >= w || Y >= h ? far(X, Y) : on(Y * w + X));
  for (const q of at) if (on(q)) { const X = q % w, Y = (q / w) | 0; if (!(has(X - 1, Y) && has(X + 1, Y) && has(X, Y - 1) && has(X, Y + 1))) rim[q] = 1; }
  for (const q of at) if (on(q) && !rim[q]) { const X = q % w; if ((X && rim[q - 1] === 1) || (X < w - 1 && rim[q + 1] === 1) || (q >= w && rim[q - w] === 1) || (q < w * (h - 1) && rim[q + w] === 1)) rim[q] = 2; }
  all.rim = rim; all.next = Math.min(...all.zones.map((z) => z.warn).filter((T) => T > t)); // (when it changes next)
}

// ---------- the colours ----------
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const spread = (x, y, k) => BAYER[(y & 3) * 4 + (x & 3)] < k * 16; // (a share `k` of the dots, evenly)
/** How far along the edge's one change is, at `u` of the warning: its own colour, then in the last fifth hotter, then white. */
export const heatAt = (u) => (u < LAST + 0.05 ? 0 : u < LAST + 0.12 ? 1 : 2);
/** How far the line has come. Less movement: four still steps. */
export const frontAt = (u, calm) => (calm ? Math.min(0.77, Math.floor(u * 4) / 4 + 0.02) : u);

/** The warning at `t` s: `body` (on the ground, under whoever stands there) and `top` (over everything), one dot each per
 * place in the box of `s` (joined). `tile`: the element's dots (64 or 128 square), or null until they are in; its middle lies on the
 * first part's. `night`: on dark ground, or the scene is darkened after the ground is drawn. */
export function paintWarning(s, L, tile, { t, calm = false, night = false, hot = null, rim = false }, body, top) { // (`hot(X, Y)`: lava or coals lie there: the dark line inside the edge stays all the while)
  body.fill(0); top.fill(0); const wrap = tile && tile.length > 4096 ? 127 : 63;
  if (t >= s.next) edge(s, t);
  const now = calm ? frontAt(Math.min(1, t / s.end), true) * s.end : t, wipe = calm ? 9 : t / 0.2 + 0.15, tone = night ? L.lite : L.tone, colours = [L.edge, L.hot, WHITE], mx = 32 - Math.round(s.zones[0].x), my = 32 - Math.round(s.zones[0].y);
  for (const p of s.at) {
    if (s.until[p] <= t) continue; // (struck, and not struck again: the mark is there)
    const X = s.x + (p % s.w), Y = s.y + ((p / s.w) | 0), r = s.rim[p], since = now - s.turn[p];
    if (r === 1) {
      top[p] = colours[heatAt(t / s.first[p])];
      if (rim) { const x = p % s.w, dark = (q) => { if (s.until[q] <= t) body[q] = INK; }; if (x) dark(p - 1); if (x < s.w - 1) dark(p + 1); if (p >= s.w) dark(p - s.w); if (p < s.w * (s.h - 1)) dark(p + s.w); } // (one dark dot outside the line, on the ground: the line stands out on sand and red rock, and the coloured shape stays exactly what is struck)
      continue;
    }
    if (r === 2 && hot && hot(X, Y)) { body[p] = INK; continue; }
    if (since >= 0) { body[p] = (tile && tile[((Y + my) & wrap) * (wrap + 1) + ((X + mx) & wrap)]) || L.tone; if (since < 1.2 * s.pace[p]) top[p] = WHITE; }
    else if (r === 2) body[p] = INK;
    else if (s.turn[p] <= wipe * s.end && (s.wide ? spread(X, Y, 0.125) : (X + Y) & 1)) body[p] = tone;
  }
}
/** How strong the mark is, `h` s after the hit (a share of its dots): for a big area it comes up softly too. */
export const markShare = (h, soft) => (h >= MARK_S ? 0 : (soft ? 0.5 * Math.min(1, h / 0.35) : 0.75) * (h < 0.45 ? 1 : 1 - (h - 0.45) / (MARK_S - 0.45)));
/** How bright the one swell is (a share of the dots): up and down once, eased. */
export const swellShare = (h) => (h <= 0 || h >= SWELL_S ? 0 : 0.6 * Math.sin((Math.PI * h) / SWELL_S) ** 2);
/** What the hit leaves on the ground, `h` s after it. */
export function paintMark(s, L, { h, swell = false, soft = false, gentle = false }, body) { // (`gentle`: own_effects' attacks: a thin glow, a lighter mark)
  body.fill(0);
  const m = markShare(h, soft) * (gentle ? 0.7 : 1), b = swell ? swellShare(h) * (gentle ? 0.3 : 1) : 0;
  for (let i = 0; i < s.n; i++) {
    if (s.rim[i] === 1 || s.rim[i] === 2) continue;
    const p = s.at[i], X = s.x + (p % s.w), Y = s.y + ((p / s.w) | 0);
    if (b && spread(X + 1, Y + 2, b)) body[p] = gentle ? L.glow : L.hot; else if (spread(X, Y, m)) body[p] = L.mark;
  }
}
/** Whether the attacks that land now may swell: not if together, with those still bright, they cover more than BRIGHT_SHARE
 * of the view, nor if one swelled less than SWELL_GAP ms ago. */
export const maySwell = (landing, bright, viewPx, sinceLast) => sinceLast >= SWELL_GAP && [...landing, ...bright].reduce((n, s) => n + s.n, 0) <= BRIGHT_SHARE * viewPx;

/** The spots a warning lights: a round one its middle, a long one every so often along it. */
export function glowOf(z) {
  if (z.kind === "line") { const n = Math.max(1, Math.round(z.len / 40)); return Array.from({ length: n }, (_, i) => ({ x: z.x + (z.dx * z.len * (i + 0.5)) / n, y: z.y + (z.dy * z.len * (i + 0.5)) / n, r: 24 + z.w })); }
  if (z.kind === "cone") return [{ x: z.x + z.dx * z.r * 0.55, y: z.y + z.dy * z.r * 0.55, r: z.r }];
  if (WIDE.has(z.kind)) return [];
  return [{ x: z.x, y: z.y, r: (z.kind === "ring" ? Math.min(150, reach(z)) : reach(z)) * 1.6 }];
}
/** Where the element bursts out, feet on the ground: [{x, y, small}]. */
export function burstSpots(z, el, view) {
  const out = [];
  if (z.kind === "circle") out.push({ x: z.x, y: z.y + Math.min(6, z.r * 0.3), small: z.r <= 22 });
  else if (z.kind === "cone" && z.r < 70 && OWN_FX && lookNameOf(z.move) === "wind") for (const t of [-0.6, 0, 0.6]) { const c = Math.cos(t * z.half), s = Math.sin(t * z.half); out.push({ x: z.x + (z.dx * c - z.dy * s) * z.r * 0.75, y: z.y + (z.dy * c + z.dx * s) * z.r * 0.75, small: false }); } // (whirls side by side: one behind another they would stand on each other)
  else if (z.kind === "cone") for (const k of [0.35, 0.65, 0.9]) out.push({ x: z.x + z.dx * z.r * k, y: z.y + z.dy * z.r * k, small: z.r < 80 });
  else if (z.kind === "line") { const n = Math.max(1, Math.round(z.len / 55)); for (let i = 0; i < n; i++) out.push({ x: z.x + (z.dx * z.len * (i + 0.6)) / n, y: z.y + (z.dy * z.len * (i + 0.6)) / n, small: true }); }
  else if (z.kind === "ring" || z.kind === "orb" || z.kind === "sweep") return []; // (a wave or a ball that has only just set off: it is its own picture)
  else { // a big area: a loose grid, each foot inside it with room round it
    const hit = strikes(z);
    for (let y = view.y0 + 30, row = 0; y < view.y1; y += 44, row++) for (let x = view.x0 + 24 + (row % 2) * 30; x < view.x1; x += 60) if ([[0, 0], [-14, 0], [14, 0], [0, -10], [0, 8]].every(([a, b]) => hit(x + a, y + b))) out.push({ x, y, small: false });
  }
  return out.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y), small: p.small && SMALL_TOO.has(el) }));
}

// ---------- on the screen ----------
/** Draws them all. `want(file)`: the screen's picture loader; `calm()`.
 * Each frame: under() once the ground is drawn, over() last of all. `takes(zone)`: whose warnings (a raid's: raidforget-draw.js); `quiet()`: no bursts; `as()`: a look for all of them (dyedLook), or null. */
export function groundWarner({ ctx, want, calm = () => false, edge: over1 = EDGE_OVER, takes = takesZone, quiet = () => false, as = () => null, hot = null, rim = false, canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h }) }) {
  const live = new Set(), known = new Map(), marks = [], art = new Map(), thin = new Map();
  let asked = false, lastSwell = -1e9, fresh = null, lastNow = 0;
  const dots = (img, w, h) => { const g = canvas(w, h).getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0); return new Uint32Array(g.getImageData(0, 0, w, h).data.buffer); };
  const lookFor = (z) => as() || lookOfMove(z.move, z.element);
  const tileOf = (L) => {
    const el = L.key || L.id; if (art.has(el)) return art.get(el);
    const img = want(groundFile(L.tile || (OWN_FX && L.id === "dusk" && !L.dye ? FOG_TILE : L.id), "ground")); if (!img) return null;
    let d = null; try { d = dots(img, img.width, img.height); if (L.dye && !L.tile) dyeDots(d, L.dye); } catch { /* (no reading a canvas here: the tone, edge and front alone) */ }
    art.set(el, d); return d;
  };
  /** A burst whole, or with half or a quarter of its dots as it goes. */
  const burstOf = (L, small, step) => {
    const img = want(groundFile(L.puff || L.id, small && !L.puff ? "small" : "burst")); if (!img || (!step && !L.dye)) return img;
    const key = `${L.key || L.id}${small}${step}`;
    if (!thin.has(key)) {
      let c = img;
      try {
        c = canvas(img.width, img.height); const g = c.getContext("2d"), d = dots(img, img.width, img.height), out = g.createImageData(img.width, img.height);
        if (L.dye && !L.puff) dyeDots(d, L.dye);
        if (step) for (let i = 0; i < d.length; i++) if (!spread(i % img.width, (i / img.width) | 0, step === 1 ? 0.5 : 0.25)) d[i] = 0;
        new Uint32Array(out.data.buffer).set(d); g.putImageData(out, 0, 0);
      } catch { c = img; }
      thin.set(key, c);
    }
    return thin.get(key);
  };
  const sheet = (s) => { const c = canvas(s.w, s.h), g = c.getContext("2d"), data = g.createImageData(s.w, s.h); return { c, px: new Uint32Array(data.data.buffer), show(box) { if (box) g.putImageData(data, 0, 0, ...box); else g.putImageData(data, 0, 0); } }; };
  /** The way this one fills, or null: parts that land in turn, and shapes without a way of their own, fill as the normal enemies' do. */
  const filling = (g, parts) => { const way = (WAY_OF[lookNameOf(parts[0].move) || parts[0].element] || {})[parts[0].kind]; return way && !g.s.wide && parts.every((o) => o.warn === parts[0].warn && o.kind === parts[0].kind) ? washOnly(g.s, way, parts) : null; };
  const within = (o, v) => v.x0 >= o.x0 && v.y0 >= o.y0 && v.x1 <= o.x1 && v.y1 <= o.y1;

  /** The ground's part: every warning and mark, under whoever stands there. `night`: the scene is darkened later. */
  function under(zones, view, now, night = false) {
    if (!asked) { asked = true; for (const el of Object.keys(ELEMENTS)) for (const part of ["ground", "burst", ...(SMALL_TOO.has(el) ? ["small"] : [])]) want(groundFile(el, part)); if (OWN_FX) want(groundFile(FOG_TILE, "ground")); if (OWN_FX) for (const o of Object.values(OWN_LOOKS)) { if (o.tile) want(groundFile(o.tile, "ground")); if (o.puff) want(groundFile(o.puff, "burst")); } }
    const still = calm(), seen = new Set(), landing = [], bodies = [];
    for (const z of zones) if (!z.waiting && !z.landed && !known.has(z.id) && takes(z)) { // (the parts of one attack come down together, one after another in the list)
      const g = fresh && fresh.foe === z.foe && fresh.move === z.move && Math.abs(fresh.t - z.t) < 1e-6 ? fresh : (fresh = { foe: z.foe, move: z.move, t: z.t, parts: new Map() });
      g.parts.set(z.id, z); known.set(z.id, g); live.add(g);
    }
    fresh = null;
    for (const z of zones) {
      const g = known.get(z.id); if (!g) continue;
      seen.add(z.id);
      if (!z.landed) g.parts.set(z.id, z);
      else if (g.parts.has(z.id)) { g.parts.delete(z.id); if (z.kind !== "ring" && z.kind !== "sweep" && z.kind !== "orb" && !z.runs) landing.push({ z, g }); }
    }
    for (const id of [...known.keys()]) if (!seen.has(id)) { known.get(id).parts.delete(id); known.delete(id); }
    for (const g of [...live]) {
      if (!g.parts.size) { live.delete(g); continue; }
      const parts = [...g.parts.values()], z = parts[0], key = parts.map((o) => `${o.x}|${o.y}|${o.dx}|${o.dy}|${o.len}`).join();
      // (new; an aim still turning, or one of its parts called off; or the window has moved on past what was worked out. A part that lands stays in the shape: its time is up there)
      if (!g.s || parts.some((o) => g.keys.get(o.id) !== `${o.x}|${o.y}|${o.dx}|${o.dy}|${o.len}`) || (g.cut && !within(g.box, view))) {
        g.box = { x0: view.x0 - 64, y0: view.y0 - 64, x1: view.x1 + 64, y1: view.y1 + 64 };
        g.s = joined(parts, g.box); g.cut = g.s.wide || parts.some((o) => { const R = reach(o) + 8; return o.x - R < g.box.x0 || o.x + R > g.box.x1 || o.y - R < g.box.y0 || o.y + R > g.box.y1; });
        g.keys = new Map(parts.map((o, i) => [o.id, key.split(",")[i]])); g.L = lookFor(z); g.body = sheet(g.s); g.top = sheet(g.s); g.at = -1e9;
        g.fill = OWN_FX && !z.track && (z.foe === "area" || !takesMove(z.move) || (OWN_MOVES.has(z.move) && !(z.move in BOSS_GROUND))) ? filling(g, parts) : null; // (own_effects: a way of its own to fill, warnfill.js)
      }
      g.t = z.t;
      const px = g.s.w * g.s.h;
      if (now < g.at || now - g.at >= (px > 200000 ? 95 : px > 60000 ? 45 : px > 9000 ? 30 : 0)) { // (a very big one: fewer times a second)
        g.at = now;
        if (g.fill) {
          if (g.fill.make && g.fill.heat >= 0) g.fill = g.fill.make();
          const boxes = fillStep(g.fill, g.s, g.L, tileOf(g.L), { now: frontAt(Math.min(1, z.t / g.s.end), still) * g.s.end, heat: heatAt(z.t / g.s.end), night, hot, rim }, g.body.px, g.top.px);
          for (const box of boxes || []) { g.body.show(box); g.top.show(box); }
        } else {
        paintWarning(g.s, g.L, tileOf(g.L), { t: z.t, calm: still, night, hot, rim }, g.body.px, g.top.px);
        g.body.show(); g.top.show();
        }
      }
      bodies.push(g);
    }
    if (landing.length) {
      const viewPx = (view.x1 - view.x0) * (view.y1 - view.y0), bright = marks.filter((m) => m.swell && now - m.at < SWELL_S * 1000).map((m) => m.s);
      const hits = landing.map(({ z, g }) => ({ z, L: g.L || lookFor(z), s: shapeOf(z, { x0: view.x0 - 64, y0: view.y0 - 64, x1: view.x1 + 64, y1: view.y1 + 64 }) }));
      const loud = hits.filter((e) => !e.z.quiet), swell = !still && loud.length > 0 && maySwell(loud.map((e) => e.s), bright, viewPx, now - lastSwell);
      if (swell) lastSwell = now;
      for (const e of hits) marks.push({ s: e.s, L: e.L, body: sheet(e.s), at: now, swell: swell && !e.z.quiet, gentle: OWN_MOVES.has(e.z.move) && !(e.z.move in BOSS_GROUND), soft: e.s.n > BRIGHT_SHARE * viewPx, bursts: e.z.quiet || quiet() || landsOwn(e.z.move) ? [] : burstSpots(e.z, e.L.id, view) });
      if (marks.length > 24) marks.splice(0, marks.length - 24);
    }
    for (let i = marks.length - 1; i >= 0; i--) if (now - marks[i].at >= MARK_S * 1000 || now < marks[i].at) marks.splice(i, 1);
    for (const m of marks) { if (!(now - m.drawn < (m.s.w * m.s.h > 9000 ? 30 : 0))) { m.drawn = now; paintMark(m.s, m.L, { h: (now - m.at) / 1000, swell: m.swell, soft: m.soft, gentle: m.gentle }, m.body.px); m.body.show(); } ctx.drawImage(m.body.c, m.s.x, m.s.y); }
    for (const g of bodies) {
      ctx.drawImage(g.body.c, g.s.x, g.s.y);
      if (g.fill && !still) for (const m of motes(g.fill, g.s, g.L, Math.min(1, g.t / g.s.end), now)) { ctx.fillStyle = m.c; ctx.fillRect(m.x, m.y, m.w, m.h); }
    }
  }
  /** The light a warning throws on its own ground, for a dark scene: [{x, y, r, k: 0 to 1, up once as it starts}]. */
  function lights() {
    const out = [];
    for (const g of live) { const k = Math.min(1, g.t / 0.25); for (const z of g.parts.values()) out.push(...glowOf(z).map((l) => ({ ...l, k }))); }
    for (const m of marks) if (m.bursts.length) { const b = m.bursts[0]; out.push({ x: b.x, y: b.y - 8, r: 44, k: Math.max(0, 1 - (lastNow - m.at) / 900) }); }
    return out.slice(0, 24);
  }
  /** Over everything: the bursts, then every edge and front, so no creature, burst or effect hides one. */
  function over(now) {
    const still = calm();
    for (const m of marks) {
      const h = (now - m.at) / 1000; if (h >= BURST_S) continue;
      const rise = still ? 0 : Math.round(Math.min(1, h / 0.25) * 6), step = h < 0.42 ? 0 : h < 0.56 ? 1 : 2;
      for (const b of m.bursts) { const img = burstOf(m.L, b.small, step); if (img) ctx.drawImage(img, b.x - Math.round(img.width / 2), b.y - img.height + 6 - rise); }
    }
    const a = ctx.globalAlpha; ctx.globalAlpha = a * over1; // (faintly: whoever stands in it is seen whole; at full strength it lies on the ground, edges)
    for (const g of live) if (g.s) ctx.drawImage(g.top.c, g.s.x, g.s.y);
    ctx.globalAlpha = a;
  }
  /** Every edge and front on the ground, under the creatures. */
  function edges() { for (const g of live) if (g.s) ctx.drawImage(g.top.c, g.s.x, g.s.y); }
  /** The element's ground as a pattern, for a warning across the window (own_effects, livebattle-ui.js drawZones): {fill, L}, or null until its picture is in. */
  const laid = new Map();
  function pattern(z) {
    const L = lookFor(z), key = L.key || L.id; if (laid.has(key)) return laid.get(key);
    const tile = tileOf(L); if (!tile && !art.has(key)) return null;
    const n = tile && tile.length > 4096 ? 128 : 64, c = canvas(n, n), g = c.getContext("2d"), data = g.createImageData(n, n), px = new Uint32Array(data.data.buffer);
    for (let i = 0; i < px.length; i++) px[i] = (tile && tile[i]) || L.tone;
    g.putImageData(data, 0, 0);
    laid.set(key, { fill: ctx.createPattern(c, "repeat"), L }); return laid.get(key);
  }
  return { pattern, edges, under: (zones, view, now, night) => { lastNow = now; under(zones, view, now, night); }, over, lights, live, marks };
}
