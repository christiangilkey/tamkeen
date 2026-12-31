// Static in his drawn pictures (prototypes adv_boss_ideas, his fight, advboss-static.js, and adv_boss_art, these pictures;
// a frame of beams round a wheel with a door, a barrel, a shield and a horn hung on it, approved by the owner 2026-12-27).
// It takes the place of the `junk` row of advboss-dress3.js; till a picture is in, or with adv_boss_art off, that row draws it.
//
// The one idea, a giant you take apart with something small and frightened inside it, is seen (no words needed for it):
//   it comes    a heap of junk, two eyes open in it, it gets up and its four things jump onto their hooks
//   whole       the things swing on their hooks; the one you struck swings furthest, then it is cracked, then it is off, and the
//               eyes in the wheel look at the empty hook. Off for good: it lies there
//   the change  with the last one off the frame falls in and the wheel rolls away; the spark runs out and hides in what lies there
//   beaten      the spark sits down and goes out, and all of it stays lying as it fell
import { isDown, lowPose } from "./advstun.js";
import { calm as wantsCalm } from "./daylight-ui.js";
import { HIT_UP } from "./crowdbattle.js";
import { JUNK, junkLeft, PIECES } from "./advboss-static.js";
import { outlineOf } from "./advfloorlight.js";
import { artPlayer, BOSS_ART, GREY_LIGHTER, hides, HIT_GAP, lightAt, litOf } from "./bossart.js";

const R = Math.round, clamp = (v) => Math.max(0, Math.min(1, v)), DIR = BOSS_ART.static.dir, TURN = Math.PI * 2, IDS = ["door", "barrel", "shield", "horn"];
const INK = "#2e222f", PALE = "#c7dcd0", WHITE = "#ffffff", YELLOW = "#f9c22b", LEMON = "#fbff86", ROPE = "#ab947a";
/** His own colours one step up (a hit). */
const LIT = { ...GREY_LIGHTER, "6e2727": "9e4539", "9e4539": "cd683d", cd683d: "e6904e", "0b5e65": "0b8a8f", "676633": "a2a947", "966c6c": "ab947a" };
/** Where each piece hangs in each picture of the bare frame (128 px cells, his place on the ground at 64, 122): x, y of the door,
 * the barrel, the shield, the horn and the wheel's hub, and how far the beam leans, in degrees. */
export const HOOKS = {
  idle: [[39, 31, 98, 48, 44, 37, 71, 24, 70, 66, 0], [38, 32, 98, 47, 43, 38, 70, 24, 69, 66, -2], [37, 34, 97, 45, 42, 39, 68, 24, 70, 66, -5], [36, 35, 96, 44, 42, 40, 67, 24, 70, 66, -7], [36, 36, 97, 44, 42, 41, 66, 24, 70, 66, -8], [37, 34, 97, 45, 42, 39, 68, 24, 71, 67, -6], [38, 32, 98, 47, 43, 38, 70, 24, 71, 67, -2], [39, 31, 98, 48, 44, 37, 71, 24, 71, 66, 0]],
  move: [[37, 31, 96, 47, 42, 37, 69, 23, 69, 65, -1], [34, 29, 94, 43, 39, 35, 66, 21, 69, 61, -3], [30, 27, 90, 41, 36, 33, 62, 18, 68, 59, -3], [31, 24, 91, 40, 36, 30, 63, 17, 67, 59, 0], [34, 26, 92, 44, 38, 32, 66, 20, 69, 61, 1], [37, 24, 94, 44, 41, 30, 69, 19, 70, 59, 3], [37, 26, 95, 46, 41, 32, 69, 21, 68, 62, 4], [36, 28, 94, 47, 40, 34, 68, 22, 66, 62, 2]],
  warn: [[45, 26, 100, 53, 49, 33, 78, 25, 71, 67, 11], [52, 21, 100, 59, 54, 29, 84, 27, 71, 67, 22], [54, 21, 102, 60, 56, 29, 86, 27, 72, 67, 23], [52, 21, 100, 59, 55, 28, 84, 27, 72, 66, 22], [52, 21, 100, 59, 55, 29, 85, 27, 72, 66, 22], [54, 21, 102, 60, 56, 29, 86, 27, 72, 67, 22], [52, 21, 100, 59, 54, 28, 84, 26, 71, 66, 22], [52, 21, 100, 59, 55, 29, 85, 27, 71, 67, 22]],
  push: [[18, 46, 79, 37, 25, 50, 44, 26, 62, 67, -25], [15, 48, 75, 36, 22, 51, 40, 28, 61, 66, -27], [18, 46, 79, 37, 26, 50, 44, 26, 62, 66, -25], [23, 41, 85, 40, 30, 45, 52, 25, 65, 66, -16], [33, 34, 93, 45, 38, 39, 64, 24, 68, 66, -5], [39, 31, 98, 48, 44, 37, 71, 24, 70, 66, 0]],
  hurt: [[54, 25, 109, 53, 58, 32, 87, 24, 79, 63, 12], [52, 26, 107, 52, 56, 33, 84, 24, 77, 64, 9], [46, 28, 103, 50, 51, 34, 79, 24, 74, 65, 5], [40, 31, 99, 48, 45, 37, 72, 24, 71, 66, 0], [39, 31, 98, 48, 44, 37, 71, 24, 70, 66, 0], [39, 31, 98, 48, 44, 37, 71, 24, 70, 66, 0]],
};
/** The pieces' own pictures: a cell's size, the hook in it, the first turn (then every 7.5 degrees), how many. Rows: whole, worn, (the horn) its bell wide. */
export const HUNG = {
  door: { w: 137, h: 97, at: [68, 28], lo: -90, n: 25 },
  shield: { w: 108, h: 60, at: [55, 4], lo: -60, n: 21 },
  horn: { w: 60, h: 80, at: [44, 44], lo: -60, n: 17 },
  barrel: { w: 102, h: 63, at: [52, 10], lo: -60, n: 21 },
};
/** How its four parts come to lie when a hiding place is smashed (game/build_game.py). */
const BITS = [[[-35, 5], [-14, 5], [13, -7], [34, 5]], [[-25, -7], [1, 5], [24, 0], [0, 0]], [[-27, 5], [-2, -7], [21, 5], [0, 0]], [[-38, -7], [-13, 5], [12, 0], [32, 0]]];
const CELL = 128, AT = [64, 122], FALL = { w: 208, at: [80, 122], n: 12 };
const FRONT = ["horn", "door", "barrel", "shield"], NAMES = { junk_door: "door", junk_barrel: "barrel", junk_shove: "shield", junk_horn: "horn" };
/** s: the frame gets up; when the first thing jumps on, one after the other, in the air; a piece that comes off; how long he looks at that hook. */
export const COME = { up: 0.55, first: 0.5, gap: 0.13, fly: 0.25 }, OFF_S = 0.35, LOOK_S = 1.3;
export const COME_S = COME.first + COME.gap * 3 + COME.fly;
/** s before (-) and after a hit: the door is thrown, lies there, is hauled back; the barrel sets off, is out, is back. */
export const THROW = { door: -0.28, lies: 0.45, home: 1 }, ROLL = { from: -0.18, out: 0.2, wait: 0.3, home: 0.8 };
const BESIDE = { door: [-58, 14], barrel: [54, 16], shield: [-14, 22], horn: [34, 24] }; // (and where they drop as he sits stunned)
const BEFORE = { door: [-66, 10], barrel: [62, 12], shield: [-24, 20], horn: [44, -22] }; // (where the four lie round the heap before he gets up)

/** Which picture the frame wears: {strip, i}. `u`: how much of the warning is over (null: no attack); `since`: s since that attack
 * landed; `struck`: s since a blow shook him; `off`: how many pieces he has lost (the lighter, the quicker his step). */
export function junkPose({ u = null, since = null, struck = null, moving = false, off = 0 }, ms, calm = false) {
  const at = (strip, i) => ({ strip, i: Math.max(0, Math.min(HOOKS[strip].length - 1, Math.floor(i))) });
  if (u != null && u < 1) return at("warn", calm ? 3 : Math.min(3, u * 4));
  if (since != null && since < 0.9) return at("push", calm ? 1 : (since / 0.9) * 6);
  if (struck != null && struck < 0.5 && !calm) return at("hurt", struck * 12);
  if (moving) return at("move", calm ? 0 : (ms / (118 - off * 12)) % 8);
  return at("idle", calm ? 0 : (ms / 125) % 8);
}
/** Which picture the spark wears (strip `spark`). `out`: s since it ran out of the heap or of a smashed thing. */
export function sparkPose({ u = null, move = null, since = null, moving = false, out = 9, left = 1, leaveT = null }, ms, calm = false) {
  if (leaveT != null) return calm ? (leaveT < 0.4 ? 12 : 22) : leaveT < 0.35 ? 12 + Math.min(5, Math.floor((leaveT / 0.35) * 6)) : 18 + Math.min(4, Math.floor(((leaveT - 0.35) / 0.5) * 5));
  if (u != null && u < 1) return u < 0.2 ? 8 : 9;
  if (move === "spark_pop" && since != null && since < 0.4) return calm ? 10 : since < 0.2 ? 10 : 11;
  if (calm) return 8;
  if (out < 0.5) return out < 0.17 ? 9 : out < 0.34 ? 10 : 11;
  if (moving) return Math.floor(ms / 90) % 8;
  return left ? 8 : 12 + (Math.floor(ms / 200) % 6);
}
/** Where a swinging piece wants to hang, degrees (clockwise): its attack pulls it back, then lets it go. */
export function swingTo(id, move, u, since) {
  if (NAMES[move] !== id) return 0;
  if (id === "door") return u != null && u < 1 ? -75 * Math.min(1, u / 0.6) : 0;
  if (id === "barrel") return u != null && u < 1 ? (u < 0.85 ? 70 * Math.min(1, u / 0.7) : -40) : 0;
  if (id === "shield") return u != null && u < 1 ? -25 * u : since < 0.4 ? 80 : 0;
  return 14 * (u != null && u < 1 ? u : since < 0.8 ? 1 : 0);
}
/** How a piece hangs that has come loose (his showing, bossshows.js), degrees: it swings, wide and slow; still, it hangs askew. */
export const looseAt = (id, T, calm = false) => (id === "horn" ? 12 : 30) * (calm ? 0.7 : Math.sin(T * 5.2));
/** Broken Alarm's noise laid into its cone: which dot of the 64 px picture belongs at (x, y) from the cone's tip, or -1. */
const NOISE_L = 63.95, NOISE_A = 0.727;
export function noiseDot(z, x, y) {
  const d = Math.hypot(x, y); if (d > z.r || d < 1) return -1;
  let a = Math.atan2(y, x) - Math.atan2(z.dy, z.dx); a = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(a) > z.half) return -1;
  const rho = (d / z.r) * NOISE_L, b = (a / z.half) * NOISE_A, sx = R(1 + rho * Math.cos(b)), sy = R(32 + rho * Math.sin(b));
  return sx >= 0 && sy >= 0 && sx < 64 && sy < 64 ? sy * 64 + sx : -1;
}
const covers = (x, y, v) => hides({ x, y }, 72, 104, v.me, (v.zones || []).filter((z) => (z.kind === "circle" && z.y < y - 14) || (z.kind === "line" && z.dy < -0.35) || (z.kind === "cone" && z.dy < -0.35)));

/** `base`: today's `junk` row, for while a picture is missing. */
export function staticDress({ ctx, want, base }) {
  const ART = artPlayer({ ctx, want }), live = new Map(), file = (n) => `${DIR}${n}.png`, tints = new Map(), noises = new Map();
  let asked = false, ok = false, V = null, comp = null, line2 = null, edge = null, core = null;
  const askAll = () => { if (!asked) { asked = true; for (const n of BOSS_ART.static.files) want(file(n)); } };
  const ready = () => { askAll(); return ok || (ok = BOSS_ART.static.files.every((n) => want(file(n)))); };
  const memo = (f) => {
    let m = live.get(f.id);
    if (!m) { live.set(f.id, (m = { act: null, zone: null, hitAt: -1e9, struckAt: null, side: null, ang: { door: 0, barrel: 0, shield: 0, horn: 0 }, vel: { door: 0, barrel: 0, shield: 0, horn: 0 }, lean: 0, leanV: 0, at: null, x: f.x, vx: 0, built: false, see: 1, seeAt: null, out: null, mode: null, trail: [], hook: {} })); if (live.size > 4) live.delete(live.keys().next().value); }
    return m;
  };
  const cut = (n, i, w, h, x, y, j = 0, g = ctx, lit = false) => { const img = want(file(n)); if (img) g.drawImage(lit ? litOf(img, LIT) : img, i * w, j * h, w, h, R(x), R(y), w, h); };
  const shadow = (x, y, w) => { ctx.fillStyle = "rgba(20, 10, 38, .4)"; ctx.beginPath(); ctx.ellipse(R(x), R(y) - 1, w, w / 4, 0, 0, TURN); ctx.fill(); };
  const lamp = (x, y, r = 88, k = 0.6) => { if (V && V.adv && V.adv.shine) V.adv.shine.push({ x, y, r, k }); };
  const strong = (a, draw) => { ctx.save(); ctx.globalAlpha = Math.min(1, ctx.globalAlpha * a); draw(); ctx.restore(); };
  const see = (a, draw) => { if (a > 0.02) { ctx.save(); ctx.globalAlpha *= Math.min(1, a); draw(); ctx.restore(); } };
  function ring(x, y, r, col, size = 1, squash = 0.8) { const n = Math.max(8, Math.ceil(r * 6.4)); ctx.fillStyle = col; for (let q = 0; q < n; q++) { const a = (q / n) * TURN; ctx.fillRect(R(x + Math.cos(a) * r - size / 2), R(y + Math.sin(a) * r * squash - size / 2), size, size); } }
  const line = (pts, col, size) => { ctx.fillStyle = col; for (let k = 1; k < pts.length; k++) { const [x0, y0] = pts[k - 1], [x1, y1] = pts[k], n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let q = 0; q <= n; q++) ctx.fillRect(R(x0 + ((x1 - x0) * q) / n - size / 2), R(y0 + ((y1 - y0) * q) / n - size / 2), size, size); } };
  const rope = (a, b) => { line([a, b], INK, 3); line([a, b], ROPE, 1); };
  /** One of the four at its hook (x, y), turned by `deg`. */
  function hang(id, x, y, deg, { g = ctx, row = 0, lit = false } = {}) {
    const H = HUNG[id], i = Math.max(0, Math.min(H.n - 1, R((deg - H.lo) / 7.5))); cut(id, i, H.w, H.h, x - H.at[0], y - H.at[1], row, g, lit);
  }
  /** One that lies on the ground, its lower edge at y + 4. */
  const lying = (id, x, y) => cut("ground", IDS.indexOf(id), 58, 32, x - 29, y + 4 - 31);
  const eyes = (x, y, i, row, g = ctx) => cut("eyes", i, 29, 29, x - 14, y - 14, row, g);

  // ---------- the giant ----------
  /** What he is doing this frame: his picture, how the four swing, where he looks. All of it for the drawing alone. */
  function whole(f, now) {
    const m = memo(f), s = f.show, T = s.now || 0, calm = wantsCalm(), a = f.act, u = a ? a.t / Math.max(0.01, a.warnEnd) : null, busy = a && u < 1;
    if (busy) { if (!m.act || m.act.landed != null || m.act.move !== a.move) { m.act = { move: a.move, landed: null }; m.zone = null; } } else if (m.act && m.act.landed == null) m.act.landed = now;
    const since = m.act && m.act.landed != null ? (now - m.act.landed) / 1000 : null, on = new Map((s.on || []).map((p) => [p.id, p]));
    if (m.act && V) m.zone = (V.zones || []).find((z) => z.foe === f.id && z.move === m.act.move) || m.zone;
    if (since != null && since > 1.1) { m.act = null; m.zone = null; }
    if (m.act && NAMES[m.act.move] && !on.has(NAMES[m.act.move])) { m.act = null; m.zone = null; } // (it came off in the middle of it)
    const dt = m.at == null ? 0 : Math.min(0.1, (now - m.at) / 1000), vx = dt > 0 ? (f.x - m.x) / dt : 0; m.at = now;
    const st = s.struck; let kick = null;
    if (st && st.at !== m.struckAt) { m.struckAt = st.at; if (now - m.hitAt >= HIT_GAP) { m.hitAt = now; m.side = st.bare ? null : st.side; } kick = st; }
    const move = m.act && m.act.move, go = move && NAMES[move] ? move : null, hung = (id) => { const p = on.get(id); return p && p.loose && !go ? looseAt(id, T, calm) : 0; };
    if (calm) { for (const id of IDS) { m.ang[id] = go ? Math.max(-30, Math.min(30, swingTo(id, go, busy ? u : null, since ?? 9))) : hung(id); m.vel[id] = 0; } m.lean = 0; } else if (dt > 0) {
      const push = -(vx - m.vx) * 0.9 - vx * 0.4, tip = Math.max(-6, Math.min(6, vx * 0.12)) + (go || move === "spark_spits" ? (busy ? -4 : since < 0.3 ? 5 : 0) : 0), h = dt / 4;
      for (const id of IDS) {
        const [K, C] = id === "horn" ? [40, 5] : [26, 2.2]; if (kick) m.vel[id] += (id === kick.side ? 150 : 45) * (id === "door" || id === "shield" ? -1 : 1);
        for (let q = 0; q < 4; q++) { m.vel[id] += (-K * (go && NAMES[go] === id ? 3 : 1) * (m.ang[id] - swingTo(id, go, busy ? u : null, since ?? 9) - hung(id)) - C * (go && NAMES[go] === id ? 3 : 1) * m.vel[id] + push * (id === "horn" ? 0.3 : 1)) * h; m.ang[id] = Math.max(-80, Math.min(80, m.ang[id] + m.vel[id] * h)); }
      }
      for (let q = 0; q < 4; q++) { m.leanV += (-60 * (m.lean - tip) - 9 * m.leanV) * h; m.lean += m.leanV * h; }
    }
    m.x = f.x; m.vx = vx;
    const last = (s.lying || []).reduce((q, p) => (!q || p.at > q.at ? p : q), null), gap = last && T - last.at >= 0 && T - last.at < LOOK_S ? last.id : null;
    const p = junkPose({ u: busy ? u : null, since, struck: kick || now - m.hitAt < 500 ? (now - m.hitAt) / 1000 : null, moving: f.moving, off: s.off || 0 }, now, calm);
    return { ...p, m, on, busy, u, since, move, gap, wide: move === "junk_horn" && (busy ? u > 0.45 : since < 0.6), lit: lightAt(now - m.hitAt) };
  }
  /** Him put together (frame, eyes, the things on their hooks), his place at (x, y). `off`: things that are on their way, not on him. */
  function giant(p, x, y, now, { off = new Set(), rim = 0.45, spits = false, thin = 1 } = {}) { // (`thin`: how see-through he is drawn just now; his outline stays whole)
    if (!comp) { comp = document.createElement("canvas"); comp.width = 256; comp.height = 176; line2 = document.createElement("canvas"); line2.width = 256; line2.height = 176; }
    const g = comp.getContext("2d"), k = HOOKS[p.strip][p.i], calm = wantsCalm(), ox = 64, oy = 48; g.clearRect(0, 0, 256, 176);
    cut(p.strip, p.i, CELL, CELL, ox, oy, 0, g, p.lit && p.m.side == null);
    const [hx, hy] = [ox + k[8], oy + k[9]], look = p.gap ? { door: 1, barrel: 2, shield: 3, horn: 4 }[p.gap] : 0, blink = !calm && now % 3400 < 130;
    // the eyes in the wheel: wide with fright once two of his things are gone; shut as he spits (the hub flares once, and stays so)
    eyes(hx, hy, spits ? 11 : blink && !p.gap ? 10 : look + (p.gap || (4 - p.on.size) >= 2 ? 5 : 0), 0, g);
    for (let q = 0; q < 3; q++) { const a = (calm ? 0 : now / 1500) + q * 2.1; g.fillStyle = q ? LEMON : WHITE; g.fillRect(R(hx + Math.cos(a) * 21), R(hy + Math.sin(a) * 21), 2, 2); } // (the noise in him: three small dots that crawl round the wheel)
    p.m.hook = {};
    FRONT.forEach((id) => {
      const j = IDS.indexOf(id) * 2, X = ox + k[j], Y = oy + k[j + 1], q = p.on.get(id), up = AT[1] - k[j + 1]; p.m.hook[id] = [x + k[j] - AT[0] + p.m.lean * (up / 100), y - up];
      if (q && !off.has(id)) hang(id, X, Y, p.m.ang[id] + (id === "horn" ? k[10] : 0), { g, row: id === "horn" && p.wide ? 2 : q.k < 0.5 ? 1 : 0, lit: p.lit && p.m.side === id });
    });
    const l = line2.getContext("2d"); l.clearRect(0, 0, 256, 176); l.globalCompositeOperation = "source-over"; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) l.drawImage(comp, a, b);
    l.globalCompositeOperation = "source-in"; l.fillStyle = PALE; l.fillRect(0, 0, 256, 176); l.globalCompositeOperation = "destination-out"; l.drawImage(comp, 0, 0); l.globalCompositeOperation = "source-over";
    // he leans: every few rows a dot further, the higher the more
    const X = R(x) - 128, Y = R(y) - oy - AT[1], step = Math.abs(p.m.lean) < 0.5 ? 176 : Math.max(4, Math.floor(100 / Math.abs(p.m.lean)));
    const parts = [[line2, thin < 1 ? Math.min(1, rim + (1 - thin)) / thin : rim], [comp, 1]];
    if (thin < 1) { // (his own dark edge once more over his body: else he melts into a brown floor)
      if (!edge) { [edge, core] = [0, 0].map(() => Object.assign(document.createElement("canvas"), { width: 256, height: 176 })); }
      const c = core.getContext("2d"), e = edge.getContext("2d"); c.globalCompositeOperation = "copy"; c.drawImage(comp, 0, 0); c.globalCompositeOperation = "destination-in"; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) c.drawImage(comp, a, b);
      e.globalCompositeOperation = "copy"; e.drawImage(comp, 0, 0); e.globalCompositeOperation = "destination-out"; e.drawImage(core, 0, 0); parts.push([edge, 1 / thin]);
    }
    for (const [img, al] of parts) strong(al, () => { for (let y0 = 0; y0 < 176; y0 += step) { const n = Math.min(step, 176 - y0), d = step === 176 ? 0 : R((p.m.lean * (oy + AT[1] - y0 - n / 2)) / 100); ctx.drawImage(img, 0, y0, 256, n, X + d, Y + y0, 256, n); } });
  }
  const heap = (x, y, i = 0) => cut("fall", i, FALL.w, CELL, x - FALL.at[0], y - FALL.at[1]);
  /** He gets up out of the heap: `t` s from when he wakes. */
  function comes(f, t, x, y, now) {
    const i = Math.min(11, Math.floor((t / COME.up) * 12)), m = memo(f), on = new Map(), air = [];
    IDS.forEach((id, q) => { const k = (t - COME.first - q * COME.gap) / COME.fly; if (k >= 1) on.set(id, { id, k: 1 }); else air.push([id, k]); });
    shadow(x, y, 20 + i); for (const [id, k] of air) if (k < 0) lying(id, x + BEFORE[id][0], y + BEFORE[id][1]);
    if (t < COME.up) { heap(x, y, i); if (t > 0.02 && t < 0.25) eyes(x - 22, y - 12, t < 0.1 ? 10 : 5, 1); } else { m.ang.door = m.ang.barrel = 0; giant({ strip: "idle", i: 0, m, on, gap: null, lit: false, wide: false }, x, y, now); }
    const k0 = HOOKS.idle[0];
    for (const [id, k] of air) if (k >= 0) { const j = IDS.indexOf(id) * 2, [bx, by] = BEFORE[id], hx = k0[j] - AT[0], hy = k0[j + 1] - AT[1]; hang(id, x + bx + (hx - bx) * k, y + by - 24 + (hy - by + 24) * k - Math.sin(k * Math.PI) * 18, 90 * (1 - k) * (id === "door" ? 1 : -0.6)); }
  }

  /** Stunned: he sits slumped over his wheel, and what still hung on him lies beside him; `k` 0 on its hook, 1 on the ground. */
  function slumps(fr, x, y) {
    const k0 = HOOKS.idle[0], k = fr.k; shadow(x, y, 40); cut("down", 0, CELL, CELL, x - AT[0], y - AT[1]);
    for (const id of fr.on) {
      const j = IDS.indexOf(id) * 2, [bx, by] = BESIDE[id], hx = k0[j] - AT[0], hy = k0[j + 1] - AT[1]; if (k >= 1) { lying(id, x + bx, y + by); continue; }
      hang(id, x + hx + (bx - hx) * k, y + hy + (by - 14 - hy) * k * k, 80 * k * (id === "door" ? 1 : -0.6));
    }
  }

  // ---------- the spark ----------
  function tint(img, n, col) { const key = `${img.width}|${col}`; let c = tints.get(key); if (!c) { const o = outlineOf(img, n); c = document.createElement("canvas"); c.width = o.width; c.height = o.height; const g = c.getContext("2d"); g.drawImage(o, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); tints.set(key, c); } return c; }
  function spark(i, x, y, flip, bright = true) {
    const img = want(file("spark")); if (!img) return; ctx.save(); ctx.translate(R(x), R(y)); if (flip) ctx.scale(-1, 1);
    if (bright) ctx.drawImage(tint(img, 23, LEMON), i * 66, 0, 66, 66, -33, -59, 66, 66);
    ctx.drawImage(img, i * 64, 0, 64, 64, -32, -58, 64, 64); ctx.restore();
  }

  // ---------- what lies there ----------
  /** A piece that came off: its rope is torn, it falls, bounces once and lies there; it shakes, two eyes in it, while the spark hides in it. */
  function piece(t, now) {
    const q = t.q, calm = wantsCalm(), T = t.now, s = T - q.at, k = calm ? 1 : clamp(s / OFF_S);
    if (k < 1) { const x = q.from.x + (q.x - q.from.x) * k, y = q.from.y + (q.y - 12 - q.from.y) * k * k; shadow(q.x, q.y, 14 * k + 4); hang(q.id, x, y - 12, k * 90 * (q.id === "horn" ? -0.3 : 1), { row: 1 }); return true; }
    const hop = calm || s > OFF_S + 0.35 ? 0 : R(7 * Math.sin(((s - OFF_S) / 0.35) * Math.PI)), jig = q.hid && !calm ? R(Math.sin(now / 90)) : 0;
    shadow(q.x, q.y + 3, 22); lying(q.id, q.x + jig, q.y - hop); if (q.hid) eyes(q.x + jig, q.y - 20, !calm && now % 1700 < 140 ? 10 : 5, 1);
    return true;
  }
  /** Still in the air, or bouncing. */
  const falling = (q, T) => !wantsCalm() && T - q.at < OFF_S + 0.35;
  /** All that lies there, flat on the ground: under every warning and whoever stands there, so it never hides either. */
  function floor(f, now) {
    const s = f.show, T = s.now || 0, all = junkLeft(f).filter((q) => (q.part === "heap" ? s.junk === "spark" : q.part === "bits" && (T - q.at > 0.4 || wantsCalm()))).concat((s.lying || []).filter((q) => !falling(q, T)).map((q) => ({ part: "piece", x: q.x, y: q.y, q, now: T })));
    for (const t of all.sort((a, b) => a.y - b.y)) if (t.part === "piece") piece(t, now); else if (t.part === "bits") cut("piles", IDS.indexOf(t.id), 96, 48, t.x - 48, t.y - 30); else { shadow(t.x - 10, t.y, 34); heap(t.x, t.y); }
  }

  // ---------- his attacks ----------
  function noise(z, step) {
    const key = `${z.id}|${step}`; if (noises.has(key)) return noises.get(key);
    const img = want(file("noise")), n = R(z.r), c = document.createElement("canvas"); c.width = c.height = n * 2 + 2;
    try {
      const s = document.createElement("canvas"); s.width = s.height = 64; const sg = s.getContext("2d"); sg.drawImage(img, 0, 0); const from = sg.getImageData(0, 0, 64, 64).data, g = c.getContext("2d"), to = g.createImageData(c.width, c.width), reach = step === 0 ? z.r * 0.6 : z.r;
      for (let y = 0; y < c.width; y++) for (let x = 0; x < c.width; x++) {
        const dx = x - n, dy = y - n, i = Math.hypot(dx, dy) <= reach ? noiseDot(z, dx, dy) : -1; if (i < 0 || !from[i * 4 + 3] || (step >= 2 && (x + y) % 2) || (step === 3 && y % 2)) continue;
        const o = (y * c.width + x) * 4; for (let q = 0; q < 3; q++) to.data[o + q] = from[i * 4 + q]; to.data[o + 3] = 255;
      }
      g.putImageData(to, 0, 0);
    } catch { /* (no reading a canvas here: the ground alone shows it) */ }
    if (noises.size > 12) noises.clear(); noises.set(key, c); return c;
  }
  const SIGN = { junk_door: planks, junk_barrel: barrels, junk_shove: bulges, junk_horn: jags, spark_spits: star, spark_pop: rays };
  const mine = (f, v) => (v.zones || []).filter((z) => z.foe === f.id && !z.waiting);
  /** A barrel on its rope: s from its hit to where it is, 0 to 1 of the line; null: it hangs on him. */
  const rolls = (m) => { if (!m || !m.act || m.act.move !== "junk_barrel" || !m.zone) return null; const s = m.zone.landed || m.act.landed != null ? (m.since ?? 0) : (m.zone.t || 0) - m.zone.warn; return s < ROLL.from || s > ROLL.home ? null : s < ROLL.out ? (s - ROLL.from) / (ROLL.out - ROLL.from) : s < ROLL.wait ? 1 : 1 - (s - ROLL.wait) / (ROLL.home - ROLL.wait); };
  const thrown = (m) => { if (!m || !m.act || m.act.move !== "junk_door" || !m.zone) return null; const s = m.act.landed != null ? (m.since ?? 0) : (m.zone.t || 0) - m.zone.warn; return s < THROW.door || s > THROW.home ? null : s; };

  return {
    ...base,
    early: askAll,
    stays: null, keeps: true,
    wet: (f) => ready() || (base.wet ? base.wet(f) : false),
    frame(f, now) {
      if (!ready()) return base.frame ? base.frame(f, now) : null;
      const s = f.show, m = memo(f), calm = wantsCalm(), out = (kind, o = {}) => ({ own: true, name: "static", kind, img: want(file("fall")), size: 128, row: 0, mid: 0, ...o });
      if (m.mode !== s.junk) { if (s.junk === "spark") m.out = now; m.mode = s.junk; }
      if (f.leaving) return out(s.junk === "spark" ? "goes" : "drops", { from: m.low ? 5 : 0 });
      if (s.junk === "falls") return out("falls", { i: 11 - Math.min(11, Math.floor((calm ? 1 : s.t) * 18)) });
      if (s.junk === "spark") {
        const a = f.act, u = a ? a.t / Math.max(0.01, a.warnEnd) : null; if (a && u < 1) m.act = { move: a.move, landed: null }; else if (m.act && m.act.landed == null) m.act.landed = now;
        if (s.smash && s.smash.at !== m.smashed) { m.smashed = s.smash.at; m.out = now; }
        return out("spark", { hid: !!s.hid, i: sparkPose({ u: a && u < 1 && !isDown(f) ? u : null, move: m.act && m.act.move, since: m.act && m.act.landed != null ? (now - m.act.landed) / 1000 : null, moving: f.moving, out: m.out == null ? 9 : (now - m.out) / 1000, left: isDown(f) ? 0 : (s.lying || []).length }, now, calm) });
      }
      const n = (s.on || []).length, low = s.junk !== "spark" ? lowPose("static", f.fin, now, calm) : null; if (f.fin) m.low = f.fin.worn != null;
      if (low) return out("slumps", { on: (s.on || []).map((q) => q.id), k: f.fin.worn != null ? (calm ? 1 : clamp((f.fin.down || 0) / 0.35)) : 1 - clamp(f.fin.up / 0.27) }); // (what hangs on him drops beside him, and jumps back on)
      if (s.came == null) { // not awake yet: the heap; or a place builds him before the fight (bossplaces.js): as far as it has got
        if (n === 4) m.built = true;
        if (!n) { const go = Math.max(0, ...(s.lying || []).map((q) => { const d = Math.hypot(f.x - q.from.x, f.y - q.from.y); return d > 1 ? Math.hypot(q.x - q.from.x, q.y - q.from.y) / d : 1; })); return out("falls", { i: Math.min(11, Math.floor(go * 12)) }); }
      } else if (!m.built && (s.now || 0) - s.came < COME_S && !calm) return out("comes", { t: (s.now || 0) - s.came });
      const p = whole(f, now); m.since = p.since; return out("whole", { p });
    },
    picture(f, now, fr, x, y) {
      if (!fr.own) return base.picture(f, now, fr, x, y);
      const s = f.show, m = memo(f), calm = wantsCalm();
      if (fr.kind === "goes" || fr.kind === "spark") {
        const goes = fr.kind === "goes"; if (fr.hid && !goes) { lamp(x, y - 14, 60, 0.5); return 46; }
        const i = goes ? sparkPose({ leaveT: f.leaveT || 0 }, now, calm) : fr.i, lit = i < 21;
        if (!goes && f.moving && !calm && (!m.trail.length || now - m.trail.at(-1).at > 90)) m.trail.push({ x, y: y - 8, at: now });
        m.trail = m.trail.filter((q) => now - q.at < 500); for (const q of m.trail) { const a = (now - q.at) / 500, r = a < 0.5 ? 2 : 1; if (a > 0.15) { ctx.fillStyle = a < 0.5 ? LEMON : YELLOW; ctx.fillRect(R(q.x), R(q.y + a * 5), r, r); } }
        shadow(x, y, 11); if (lit) lamp(x, y - 14, 70, 0.6); spark(i, x, y, f.face > 0, lit && !(goes && i >= 20)); return 44;
      }
      const to = !f.leaving && V && covers(x, y, V) ? 0.7 : 1, dt = now - (m.seeAt ?? now); m.see = calm ? to : m.see + Math.max(-dt / 500, Math.min(dt / 500, to - m.see)); m.seeAt = now; lamp(x, y - 55, 80, 0.25); // (torches light him already)
      see(m.see, () => {
        if (fr.kind === "comes") { comes(f, fr.t, x, y, now); return; }
        if (fr.kind === "slumps") { slumps(fr, x, y); return; }
        if (fr.kind === "drops" || fr.kind === "falls") { const i = fr.kind === "falls" ? fr.i : Math.max(0, 11 - (fr.from || 0) - Math.min(11, Math.floor((calm ? 1 : clamp((f.leaveT || 0) * 1.4)) * 12))); shadow(x, y, 20 + i); heap(x, y, i); if (fr.kind === "falls" && s.junk === "falls" && i < 2) eyes(x - 22, y - 12, 5, 1); return; }
        const off = new Set(); if (thrown(m) != null) off.add("door"); if (rolls(m) != null) off.add("barrel");
        shadow(x, y, 34); giant(fr.p, x, y, now, { off, thin: m.see, spits: fr.p.move === "spark_spits" && fr.p.busy && fr.p.u > 0.15 });
      });
      return fr.kind === "slumps" ? 72 : fr.kind === "whole" ? (fr.p.on.has("horn") ? 124 : 112) : fr.kind === "comes" && fr.t > COME.up ? 116 : 60;
    },
    things(f) {
      if (!ready()) return base.things(f);
      const s = f.show, T = s.now || 0, m = live.get(f.id);
      const out = s.lying.filter((q) => falling(q, T)).map((q) => ({ kind: "junk_piece", x: q.x, y: q.y, q, now: T, draw: piece }));
      // (one he stands behind is in front of him: drawn once more, sorted in; see-through where it would hide you or a warning)
      if (s.junk === "whole" && !f.leaving) for (const q of s.lying) if (!falling(q, T) && q.y > f.y && q.y - f.y < 60 && Math.abs(q.x - f.x) < 70) out.push({ kind: "junk_piece", x: q.x, y: q.y, draw: () => { see(V && hides(q, 58, 32, V.me, V.zones) ? 0.6 : 1, () => lying(q.id, q.x, q.y)); return true; } });
      if (f.leaving && s.junk !== "spark") for (const q of junkLeft(f)) if (q.part === "piece" && !s.lying.some((o) => o.id === q.id)) out.push({ kind: "junk_piece", x: q.x, y: q.y, q: { ...q, at: T - (f.leaveT || 0) * 1.2, from: { x: f.x + (q.x - f.x) * 0.4, y: f.y - 40 } }, now: T, draw: piece });
      const k = rolls(m), z = m && m.zone;
      if (k != null && !f.leaving) { const calm = wantsCalm(), d = 14 + (z.len - 26) * (calm ? 0.5 : k), x = z.x + z.dx * d, y = z.y + HIT_UP + z.dy * d; out.push({ kind: "junk_piece", x, y, draw: () => { if (m.hook.barrel) rope(m.hook.barrel, [x, y - 12]); shadow(x, y + 3, 15); cut("roll", calm ? 0 : ((R(d / 13) % 8) + 8) % 8, 46, 46, x - 23, y - 10 - 23); return true; } }); }
      return out;
    },
    /** On the ground, over the warning's own ground and under whoever stands there: what tells his attacks apart, and what has landed. */
    marks(f, now, v) {
      V = v; if (f.leaving || !ready()) return;
      const calm = wantsCalm(), m = live.get(f.id);
      for (const z of mine(f, v)) {
        if (!(z.move in SIGN)) continue;
        if (!z.landed) { SIGN[z.move](z, z.t / z.warn, z.move.startsWith("junk") && z.move !== "junk_horn" ? PALE : LEMON); continue; }
        const s = z.t - z.warn;
        if (z.move === "junk_door") ART.landed(z, calm);
        if (z.move === "junk_horn" && s < 0.8) { const c = noise(z, calm ? 1 : s < 0.08 ? 0 : s < 0.5 ? 1 : s < 0.65 ? 2 : 3); ctx.drawImage(c, R(z.x) - R(z.r), R(z.y) - R(z.r)); }
        if (z.move === "junk_shove" && s < 0.4) { const k = calm ? 0.6 : clamp(s / 0.2), d = 12 + k * (z.len - 38), g = Math.atan2(z.dy, z.dx), pts = Array.from({ length: 15 }, (_, q) => { const a = g + ((q - 7) / 7) * 1.2; return [z.x + z.dx * d + Math.cos(a) * 24, z.y + z.dy * d + Math.sin(a) * 24]; }); line(pts, INK, 5); line(pts, PALE, 3); }
        if (z.move === "spark_pop" && s < 0.4) { const r = (z.r - 3) * (calm ? 1 : 0.5 + 0.5 * clamp(s / 0.25)); ring(z.x, z.y, r, YELLOW, 3); ring(z.x, z.y, r - 4, WHITE, 1); }
      }
      const s = thrown(m); if (s != null && m.zone && s >= 0 && s < THROW.lies) { lying("door", m.zone.x, m.zone.y + 11); }
    },
    ground(f, now, v) { V = v; if (ready()) floor(f, now); else if (base.ground) base.ground(f, now, v); },
    over(f, now, v) {
      V = v; if (!ready()) { base.over(f, now, v); return; }
      const calm = wantsCalm(), s = f.show, m = live.get(f.id), T = s.now || 0, zs = mine(f, v);
      const d = thrown(m);
      if (d != null && m.hook.door && !calm) { // his door on its rope: thrown at the circle, flat on the ground, hauled back
        const [hx, hy] = m.hook.door, X = m.zone.x + 38, Y = m.zone.y + 6;
        if (d < 0) { const k = 1 - d / THROW.door, x = hx + (X - hx) * k, y = hy + (Y - hy) * k - 26 * Math.sin(k * Math.PI); rope([hx, hy], [x, y]); hang("door", x, y, -75 + 165 * k); }
        else if (d < THROW.lies) rope([hx, hy], [X - 10, Y]);
        else { const k = ((d - THROW.lies) / (THROW.home - THROW.lies)) ** 2, x = X + (hx - X) * k, y = Y + (hy - Y) * k; rope([hx, hy], [x, y]); hang("door", x, y, 90 * (1 - k)); }
      }
      if (m && m.act && m.act.move === "junk_horn" && m.act.landed != null && m.since < 0.5 && m.hook.horn && !calm) for (let q = 0; q < 2; q++) { const r = 9 + q * 7 + m.since * 14, pts = Array.from({ length: 7 }, (_, i) => { const a = Math.PI + (i - 3) * 0.3; return [m.hook.horn[0] - 26 + Math.cos(a) * (r + (i % 2 ? 1 : -1)), m.hook.horn[1] - 8 + Math.sin(a) * r]; }); line(pts, INK, 3); line(pts, YELLOW, 1); } // (the noise is seen to come out of it)
      zs.filter((z) => z.move === "spark_spits").forEach((z, i) => {
        const t = z.t - z.warn; if (t >= 0) { ART.landed({ ...z, flight: { i: i % 3 } }, calm); return; }
        const u = z.t / z.warn, from = 0.5 + i * 0.1, k = (u - from) / (1 - from); if (k < 0 || calm) return;
        const sx = f.x, sy = f.y - (s.junk === "whole" ? 58 : 16), up = 34 + i * 9, at = (q) => [sx + (z.x - sx) * q, sy + (z.y - sy) * q - up * Math.sin(Math.PI * q)], [x, y] = at(k), [x2, y2] = at(k + 0.05), g = ((R(Math.atan2(y2 - y, x2 - x) / (Math.PI / 8)) % 16) + 16) % 16;
        cut("fly", g, 32, 32, x - 16, y - 16, i % 3);
      });
      if (s.smash && !calm && T - s.smash.at < 0.4) { const t = (T - s.smash.at) / 0.4, j = IDS.indexOf(s.smash.id); BITS[j].forEach(([bx, by], i) => { if (bx || by) cut("bits", i, 40, 40, s.smash.x + bx * t - 20, s.smash.y + by * t - 26 * Math.sin(Math.PI * t) - 20, j); }); }
    },
  };
  /** What is drawn into each warning, from where the attack starts outward; the newest step white. All of it inside what hurts. */
  function planks(z, u, col) { // the door coming down: its shadow, three planks and two bars, growing
    const k = 0.35 + 0.65 * u, w = 21 * k, h = 12 * k, c = u > 0.8 ? WHITE : col, x = z.x, y = z.y, box = [[x - w, y - h], [x + w, y - h], [x + w, y + h], [x - w, y + h], [x - w, y - h]], bars = [[[x - w, y - h / 3], [x + w, y - h / 3]], [[x - w, y + h / 3], [x + w, y + h / 3]], [[x - w * 0.6, y - h], [x - w * 0.6, y + h]], [[x + w * 0.6, y - h], [x + w * 0.6, y + h]]];
    line(box, INK, 4); line(box, c, 2); for (const b of bars) line(b, c, 1);
  }
  function barrels(z, u, col) { // one barrel after the other, rolling on along the line
    const n = Math.floor((z.len - 12) / 30); for (let i = 0; i <= n; i++) {
      const al = 14 + i * 30; if (al / z.len > u || al > z.len - 8) break; const x = z.x + z.dx * al, y = z.y + z.dy * al, c = u - al / z.len < 0.16 ? WHITE : col, p = (a, b) => [x + z.dx * a - z.dy * b, y + z.dy * a + z.dx * b];
      const rim = [p(-6, -8), p(6, -8), p(8, 0), p(6, 8), p(-6, 8), p(-8, 0), p(-6, -8)]; line(rim, INK, 4); line(rim, c, 2); line([p(-6, -3), p(6, -3)], c, 1); line([p(-6, 3), p(6, 3)], c, 1);
    }
  }
  function bulges(z, u, col) { // the shield pushed out: one wide curve in front of the other
    const g = Math.atan2(z.dy, z.dx); for (let i = 0; i < 4; i++) { const d = 12 + i * 17; if (d / z.len > u) break; const pts = Array.from({ length: 13 }, (_, q) => { const b = ((q - 6) / 6) * 21, a = d - (b * b) / 55; return [z.x + Math.cos(g) * a - Math.sin(g) * b, z.y + Math.sin(g) * a + Math.cos(g) * b]; }).filter(([x, y]) => (x - z.x) * z.dx + (y - z.y) * z.dy > 3); line(pts, INK, 5); line(pts, u - d / z.len < 0.24 ? WHITE : col, i === 3 ? 3 : 2); }
  }
  function jags(z, u, col) { // the horn's noise: torn waves, further and further out
    const g = Math.atan2(z.dy, z.dx); for (let i = 0; i < 5; i++) { const r = 26 + i * 23; if (r / z.r > u || r > z.r - 6) break; const n = 4 + i * 2, w = z.half * 0.8, pts = Array.from({ length: n * 2 + 1 }, (_, q) => { const a = g - w + (q / (n * 2)) * 2 * w, rr = r + (q % 2 ? 4 : -4); return [z.x + Math.cos(a) * rr, z.y + Math.sin(a) * rr]; }); line(pts, INK, 4); line(pts, u - r / z.r < 0.2 ? WHITE : col, 2); }
  }
  function star(z, u, col) { // a spark comes down here: a star that grows
    const r = 4 + u * 9, c = u > 0.8 ? WHITE : col, arms = [0, 1, 2, 3].map((q) => { const a = (q * Math.PI) / 4, l = q % 2 ? r * 0.6 : r; return [[z.x - Math.cos(a) * l, z.y - Math.sin(a) * l], [z.x + Math.cos(a) * l, z.y + Math.sin(a) * l]]; }); for (const a of arms) line(a, INK, 4); for (const a of arms) line(a, c, 2);
  }
  function rays(z, u, col) { // it will go off: short rays all round it, pushing outward
    for (let q = 0; q < 12; q++) { const a = (q / 12) * TURN, r0 = 12 + u * 10, r1 = r0 + (q % 2 ? 6 : 11); line([[z.x + Math.cos(a) * r0, z.y + Math.sin(a) * r0], [z.x + Math.cos(a) * r1, z.y + Math.sin(a) * r1]], INK, 4); line([[z.x + Math.cos(a) * r0, z.y + Math.sin(a) * r0], [z.x + Math.cos(a) * r1, z.y + Math.sin(a) * r1]], u > 0.8 ? WHITE : col, 2); }
  }
}
