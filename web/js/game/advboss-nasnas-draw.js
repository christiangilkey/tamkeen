// The Nasnas in its drawn pictures (prototypes adv_boss_ideas, its fight, advboss-nasnas.js, and adv_boss_art, these
// pictures; a half of reeds and a half of fog, approved by the owner 2026-12-27). It takes the place of the `halves` row of
// advboss-dress2.js; till a picture is in, or with adv_boss_art off, that row draws it as before.
//
// Its one idea, two halves that want to be one, is seen (no words needed for it):
//   alone       each half wears half of one mask, and its open side is a ragged edge that keeps fraying, turned away from you
//   its leap    footprints hop along the line to the other half. If that would bring them together, both open sides glow
//               gold from the start, and at the last moment the one that waits turns its open side to the one that comes
//   stood right while you stand where its next leap would end in the other half, both open sides glow gold, softly
//   whole       they lock, the gold in the seam between them; then ropes of mist stretch and tear, and they are two again
//   half beaten the fog half goes off and sits in a pool of mist, reaching up for its drops
import { calm as wantsCalm } from "./daylight-ui.js";
import { HIT_R, HIT_UP } from "./crowdbattle.js";
import { HALVES } from "./advboss-nasnas.js";
import { outlineOf } from "./advfloorlight.js";
import { RIM, rimWatch } from "./darkrim.js";
import { lowPose } from "./advstun.js";
import { artPlayer, BOSS_ART, GREY_LIGHTER, hides, HIT_GAP, lightAt, litOf, SCENES, sceneFrame } from "./bossart.js";

const R = Math.round, clamp = (v) => Math.max(0, Math.min(1, v)), DIR = BOSS_ART.nasnas.dir, TURN = Math.PI * 2, smooth = (u) => u * u * (3 - 2 * u);
const INK = "#2e222f", PALE = "#c7dcd0", WHITE = "#ffffff", TAN = "#fdcbb0";
/** Its kinds of picture: a cell's size, where its seam meets the ground in it, how tall it stands. */
export const CELLS = { reed: { w: 100, h: 128, at: [60, 125], tall: 119 }, fog: { w: 90, h: 128, at: [14, 124], tall: 100 }, whole: { w: 146, h: 128, at: [73, 125], tall: 119 }, join: { w: 146, h: 128, at: [73, 125], tall: 119 }, stuck: { w: 128, h: 128, at: [67, 125], tall: 119 }, rise: { w: 128, h: 128, at: [68, 125], tall: 119 } };
const cellOf = (strip) => CELLS[strip.split("_")[0]];
/** Its own colours one step up (a hit): the greys, and the reeds' greens. */
const LIT = { ...GREY_LIGHTER, "374e4a": "547e64", "547e64": "92a984", "676633": "a2a947", "0b8a8f": "0eaf9b" };
/** From which row its open side is open in each picture, and how many rows: there the edge of mist hangs. (Below the mask: its own edge is a break, and stays bare.) */
const OPEN = {
  reed_idle: [[26, 78], [27, 78], [27, 78], [27, 78], [27, 78], [26, 76], [26, 78], [26, 78]], reed_hop: [[31, 77], [37, 70], [17, 92], [12, 89], [9, 93], [28, 76], [30, 78], [26, 78]],
  reed_warn: [[8, 94], [11, 90], [11, 90], [11, 90], [11, 90]], reed_swipe: [[11, 90], [32, 75], [32, 75], [32, 75], [32, 75], [32, 75], [9, 94], [26, 78]],
  fog_idle: Array(8).fill([26, 78]), fog_hop: [[22, 78], [11, 79], [11, 78], [14, 78], [23, 78], [26, 78], [22, 78], [11, 79]], fog_warn: [[33, 78], [37, 78], [38, 78], [38, 78]],
  fog_leap: [[38, 78], [20, 79], [20, 79], [11, 78]], fog_reach: [[26, 78], [25, 78], [25, 78], [25, 78], [25, 78], [26, 78], [26, 78], [26, 78]], fog_hurt: [[0, 0], [0, 0], [0, 0], [99, 5], [98, 6], [26, 78], [26, 78]],
};
const WARN = 1.4;
/** s: how long before it lands a leap sets off and how long it is in the air (the rule brings the two together 0.1 s after it lands); how long it then stands where it came down; a move to another place; from meeting to locked; locking or unlocking; the ropes; a half's way home, beaten. */
export const FLY = { before: 0.2, s: 0.3, hold: 0.36, back: 0.12 }, GO_S = 0.45, BUMP_S = 0.1, LOCK_S = 0.07, HOME = 0.25, APART = 10; // (APART: px between the halves in the first picture of `join` and of `whole`)
const OFF = 14; // (px from a half's seam to the middle of its body: alone, that stands on its place)
/** Whether this leap ends in the other half (as the rule asks it). `o`: where the other stands. */
export function meets(z, o) { const u = o.x - z.x, v = o.y - HIT_UP - z.y, along = u * z.dx + v * z.dy; return along > 24 && along < z.len + 20 && Math.abs(u * z.dy - v * z.dx) <= HALVES.meet; }
/** Whether you stand where the next leap brings the two together (Chris's hub, 2026-12-30: it is told by the halves themselves, no arrow). While
 * another attack is on its way it is not said: then you should be gone from there. `me`: your feet. */
export function stoodRight(v) {
  const foes = (v && v.adv && v.adv.foes) || [], of = (k) => foes.find((f) => f.show && f.show.halves === k && !f.leaving && !f.hidden), reed = of("flesh"), fog = of("fog"), me = v && v.me; if (!reed || !fog || !me) return false;
  if ((v.zones || []).some((z) => (z.foe === reed.id || z.foe === fog.id) && !z.landed)) return false;
  const from = (f, o) => { const dx = me.x - f.x, dy = me.y - f.y, n = Math.hypot(dx, dy); return n > 1 && n < HALVES.len && meets({ x: f.x, y: f.y - HIT_UP, dx: dx / n, dy: dy / n, len: HALVES.len }, o); };
  return from(reed, fog) || (!fog.show.sits && from(fog, reed)); // (sitting in its pool, the fog half leaps no more)
}
/** Its open side in gold: the seam's own three, and one darker. */
const GOLD = { "2e222f": "f79617", "374e4a": "f9c22b", "547e64": "f9c22b", "9babb2": "fbff86", "c7dcd0": "ffffff" }, GLOW = { up: 220, down: 160, swell: 1100 }; // (ms: to come up, to go, one soft pulse)
/** Which picture a half alone wears: {strip, i}. `u`: how much of the warning is over (null: no attack); `since`: s since its
 * attack (`move`) landed; `ms`: the screen's clock, for its loops. */
export function halfPose({ fog, u = null, move = null, since = null, moving = false }, ms, calm = false) {
  const at = (strip, i, n) => ({ strip, i: Math.max(0, Math.min(n - 1, Math.floor(i))) }), t = u == null ? null : u * WARN, loop = (n) => (calm ? 0 : Math.floor(ms / 125) % n), who = fog ? "fog" : "reed";
  if (t != null && u < 1) {
    if (move === "nas_leap") { const q = (t - WARN + FLY.before) / FLY.s; if (q >= 0) return fog ? at("fog_leap", q < 0.5 ? 1 : 2, 4) : at("reed_hop", q < 0.5 ? 2 : 5, 8); return fog ? at("fog_warn", t * 3, 4) : t > 1 ? at("reed_hop", 3, 8) : at("reed_warn", t * 4, 5); }
    if (move === "nas_claw" && !fog) return at("reed_warn", t * 5, 5);
    return at("fog_reach", move === "nas_claw" ? Math.min(4, t * 5) : t * 5, 8);
  }
  if (since != null) {
    if (move === "nas_leap" && since < FLY.s - FLY.before) return fog ? at("fog_leap", 2, 4) : at("reed_hop", 5, 8);
    if (move === "nas_claw" && since < 0.8) return fog ? at("fog_reach", since < 0.45 ? 5 : since < 0.6 ? 6 : 7, 8) : at("reed_swipe", 1 + since * 9, 8);
  }
  return at(moving ? `${who}_hop` : `${who}_idle`, loop(8), 8);
}
/** The two as one: which picture, {strip, i}: `t` s after they met, `left` s before they come apart. `join`: the two halves of the mask close, and the crack lights up once; `stuck`: one, and reeling; `whole`: 2 to 0 parting (3: still). */
export function wholePose(t, left, calm = false) {
  if (left < 0.2) return { strip: "whole", i: Math.max(0, Math.min(3, Math.floor(left / 0.05))) };
  const k = Math.floor((t - BUMP_S) / LOCK_S); if (k < 4) return { strip: "join", i: Math.max(0, k) };
  return calm ? { strip: "whole", i: 3 } : { strip: "stuck", i: Math.floor((t - BUMP_S - 4 * LOCK_S) * 7 + 1e-6) % 8 };
}
/** Whether something at (x, y) this wide hides the player, or ground behind it where an attack is about to land. */
export const covers = (x, y, w, v) => hides({ x, y }, w, 96, v.me, (v.zones || []).filter((z) => (z.kind === "circle" && z.y < y - 14) || (z.kind === "line" && z.dy < -0.35) || (z.kind === "cone" && z.dy < -0.35)));

/** `base`: today's `halves` row, for while a picture is missing. */
export function nasnasDress({ ctx, want, base }) {
  const ART = artPlayer({ ctx, want }), live = new Map(), file = (n) => `${DIR}${n}.png`;
  let asked = false, two = { split: null, fog: null, reed: null }; // (where they came apart; where each was last drawn)
  const askAll = () => { if (!asked) { asked = true; for (const n of BOSS_ART.nasnas.files) want(file(n)); } };
  let ok = false; const ready = () => { askAll(); return ok || (ok = BOSS_ART.nasnas.files.every((n) => want(file(n)))); };
  const isFog = (f) => f.show.halves === "fog";
  const memo = (f) => { let m = live.get(f.id); if (!m) { const from = isFog(f) && two.split; live.set(f.id, (m = { x: from ? from.x : f.x, y: from ? from.y : f.y, seen: null, go: from ? { x: from.x, y: from.y, at: null } : null, act: null, fly: null, off: from ? 0 : null, at: null, hitAt: -1e9, hurt: false, see: 1 })); if (live.size > 8) live.delete(live.keys().next().value); } return m; };
  const side = (f) => (f.show.side || (f.face > 0 ? 1 : -1)); // (1: its half of reeds is on the right, both pictures the other way round)

  /** Where a half alone is drawn, and in which picture. Its leap carries it over the ground; the rule moves it only once it is over. */
  function alone(f, now, v) {
    const m = memo(f), fog = isFog(f), calm = wantsCalm(), a = f.act, u = a ? a.t / Math.max(0.01, a.warnEnd) : null;
    if (a && u < 1) { if (!m.act || m.act.landed != null) m.act = { move: a.move, landed: null }; m.act.u = u; } else if (m.act && m.act.landed == null) m.act.landed = now;
    const since = m.act && m.act.landed != null ? (now - m.act.landed) / 1000 : null, busy = a && u < 1;
    if (f.hurt && !m.hurt && !calm && now - m.hitAt >= HIT_GAP) m.hitAt = now;
    m.hurt = f.hurt;
    // its leap: from where it stands to the other half, or as far as the rule takes it (short of you if it strikes you)
    const z = v && busy && a.move === "nas_leap" ? (v.zones || []).find((q) => q.foe === f.id && q.move === "nas_leap" && !q.landed) : null, q0 = busy && a.move === "nas_leap" ? (u * WARN - WARN + FLY.before) / FLY.s : null;
    if (z) { const o = two[fog ? "reed" : "fog"], on = o && meets(z, { x: o.x, y: o.y }), me = v.me, w = me ? (me.x - z.x) * z.dx + (me.y - HIT_UP - z.y) * z.dy : -1, near = me && w > 24 && w < z.len && Math.abs((me.x - z.x) * z.dy - (me.y - HIT_UP - z.y) * z.dx) <= z.w / 2 + HIT_R, d = near && u > 0.95 ? w - 24 : on ? 0 : Math.min(z.len, HALVES.out * 2);
      m.fly = { x0: f.x, y0: f.y, x1: on && !(near && u > 0.95) ? o.x : z.x + z.dx * d, y1: on && !(near && u > 0.95) ? o.y : z.y + HIT_UP + z.dy * d, on, dx: z.dx, dy: z.dy }; }
    if (m.fly && !busy && (since == null || since > FLY.hold + FLY.back)) { m.fly = null; m.go = null; m.seen = null; }
    let x = f.x, y = f.y, lift = 0, trail = null, q = m.fly ? (q0 != null ? q0 : since != null && m.act.move === "nas_leap" ? (FLY.before + since) / FLY.s : null) : null;
    if (m.seen && !m.fly && Math.hypot(f.x - m.seen.x, f.y - m.seen.y) > 9 && !m.go) m.go = { x: m.seen.x, y: m.seen.y, at: now }; // (put down somewhere else: it goes there)
    m.seen = { x: f.x, y: f.y };
    if (q != null && q >= 0) {
      const k = clamp(q), F = m.fly, back = since == null ? 0 : clamp((since - FLY.hold) / FLY.back); x = F.x0 + (F.x1 - F.x0) * k; y = F.y0 + (F.y1 - F.y0) * k; x += (f.x - x) * back; y += (f.y - y) * back;
      if (k < 1) { lift = 10 + Math.sin(k * Math.PI) * 10; trail = Math.atan2(-F.dy, -F.dx); }
      if (calm) { lift = 0; trail = null; }
    } else if (m.go) {
      if (m.go.at == null) m.go.at = now;
      const k = (now - m.go.at) / (GO_S * 1000), e = smooth(clamp(k)); if (k >= 1) m.go = null; else if (!calm) { x = m.go.x + (f.x - m.go.x) * e; y = m.go.y + (f.y - m.go.y) * e; lift = Math.sin(clamp(k) * Math.PI) * 32; }
    }
    let p = halfPose({ fog, u: busy ? u : null, move: m.act && m.act.move, since, moving: f.moving }, now, calm);
    if (m.go && m.go.at != null && !calm) p = fog ? { strip: "fog_leap", i: Math.min(3, Math.floor(((now - m.go.at) / (GO_S * 1000)) * 4)) } : { strip: "reed_hop", i: 3 };
    else if (f.moving && !calm && !busy) lift = Math.abs(Math.sin(now / 145 + (fog ? 1.5 : 0))) * 3;
    // which way: to you; the one that waits turns its open side to a leap that will reach it; the one that leaps, after a third of its way
    let ext = f.face > 0 ? 1 : -1; const other = live.get(two[fog ? "reedId" : "fogId"]), come = other && other !== m && other.fly && other.fly.on && other.act && other.act.landed == null ? other.fly : null;
    if (come && (other.act.u || 0) * WARN > WARN - FLY.before && Math.abs(come.x1 - come.x0) > 8) ext = come.x1 > come.x0 ? 1 : -1;
    if (q != null && q >= 0.34 && m.fly.on && Math.abs(m.fly.x1 - m.fly.x0) > 8) ext = m.fly.x1 > m.fly.x0 ? -1 : 1;
    const to = (m.fly && m.fly.on && q >= 0) || come ? 0 : OFF, dt = m.at == null ? 0 : (now - m.at) / 1000; m.at = now;
    m.off = m.off == null || calm ? to : m.off + Math.max(-140 * dt, Math.min(140 * dt, to - m.off));
    const glow = (m.fly && m.fly.on && (busy || since < 0.1)) || !!come;
    const want1 = glow || stoodRight(v) ? 1 : 0; m.gold = calm ? want1 : Math.max(0, Math.min(1, (m.gold || 0) + (want1 ? dt * 1000 / GLOW.up : -dt * 1000 / GLOW.down)));
    m.x = x; m.y = y; two[fog ? "fog" : "reed"] = { x, y, off: m.off, ext }; two[fog ? "fogId" : "reedId"] = f.id;
    return { x, y, lift, trail, ext, ...p, off: m.off, glow, gold: m.gold, lit: lightAt(now - m.hitAt) };
  }

  /** On dark ground its half of reeds, legs and all, wears the dark creatures' light rim (darkrim.js). Where the two are one picture, that side of it only. */
  const watch = rimWatch(), blue = new WeakMap(); let reedDark = false;
  const look = (x, y, now) => { const at = two.v && two.v.adv && two.v.adv.darkBoss; reedDark = !!at && watch(at(x, y) ? 0 : 255, now); };
  function blueRim(img, n) {
    let c = blue.get(img); if (c) return c;
    const line = outlineOf(img, n); c = document.createElement("canvas"); c.width = line.width; c.height = line.height;
    const g = c.getContext("2d"); g.drawImage(line, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = `rgb(${RIM})`; g.fillRect(0, 0, c.width, c.height); blue.set(img, c); return c;
  }
  /** One cell, its seam at (x, y); `flip`: the other way round. */
  function cell(strip, i, x, y, flip, { lit = false, rim = 0.45, i1 = null } = {}) {
    const img = want(file(strip)), C = cellOf(strip), [ax, ay] = C.at; if (!img) return;
    ctx.save(); ctx.translate(R(x), R(y)); if (flip) ctx.scale(-1, 1);
    if (rim) { ctx.save(); ctx.globalAlpha *= rim; ctx.drawImage(outlineOf(img, R(img.width / C.w)), i * (C.w + 2), 0, C.w + 2, C.h + 2, -ax - 1, -ay - 1, C.w + 2, C.h + 2); ctx.restore(); }
    if (reedDark && strip[0] !== "f") { const w = strip.startsWith("reed") ? C.w + 2 : ax + 1; ctx.drawImage(blueRim(img, R(img.width / C.w)), i * (C.w + 2), 0, w, C.h + 2, -ax - 1, -ay - 1, w, C.h + 2); }
    ctx.drawImage(lit ? litOf(img, LIT) : img, i * C.w, 0, C.w, C.h, -ax, -ay, C.w, C.h);
    const open = i1 && OPEN[strip] && OPEN[strip][i];
    if (open && open[1] > 8) { // its open side: a ragged edge that keeps moving, the reeds' hanging down, the fog's streaming up
      const fog = strip[0] === "f", edge = want(file(fog ? "edge_fog" : "edge_reed")), w = fog ? 18 : 12, [top, tall] = open; let pic = edge; const T = i1.still ? 0 : i1.now / 1000, y0 = top - ay;
      const col = (sx, n, dx, r) => { r = ((r % 104) + 104) % 104; const a = Math.min(tall, r); if (a) ctx.drawImage(pic, sx, 104 - r, n, a, dx, y0, n, a); if (tall > r) ctx.drawImage(pic, sx, 0, n, tall - r, dx, y0 + r, n, tall - r); };
      const hang = () => { if (edge && fog) { ctx.save(); ctx.scale(-1, 1); col(0, w, -3, -Math.floor(T * 20)); ctx.restore(); } else if (edge) for (let j = 0; j < w; j++) col(j, 1, j - 2, Math.floor(T * 6) + (i1.still ? 0 : R(Math.sin(T * 2 + j * 0.5)))); };
      hang();
      if (i1.gold > 0.02 && edge) { // the way to stand is right: all of it gold, and a soft light round it
        const a = i1.gold * (i1.still ? 1 : 0.8 + 0.2 * Math.sin((i1.now / GLOW.swell) * TURN)), was = ctx.globalAlpha, mid = fog ? -5 : 4;
        ctx.fillStyle = "#f9c22b"; for (const [grow, k] of [[12, 0.1], [8, 0.13], [4, 0.17]]) { ctx.globalAlpha = was * a * k; ctx.beginPath(); ctx.ellipse(mid, y0 + tall / 2, 7 + grow, tall / 2 + grow, 0, 0, TURN); ctx.fill(); }
        ctx.globalAlpha = was * a; pic = litOf(edge, GOLD); hang(); ctx.globalAlpha = was;
      }
    }
    ctx.restore();
  }
  const spark = (x, y, big, now) => { const g = want(file("glow")); if (g) ctx.drawImage(g, (wantsCalm() ? 1 : Math.floor(now / 125) % 4) * 17, big ? 17 : 0, 17, 17, R(x) - 8, R(y) - 61, 17, 17); }; // (the gold where they join)
  const burst = (t, x, y, calm) => { const img = want(file("burst")), i = calm ? 2 : t < BUMP_S ? 0 : 1 + Math.floor((t - BUMP_S) / 0.1); if (img && i < 5) ctx.drawImage(img, i * 92, 0, 92, 92, R(x) - 46, R(y) - 94, 92, 92); }; // (they ran into each other: it shrinks away, once)
  const shadow = (x, y, w) => { ctx.fillStyle = "rgba(20, 10, 38, .4)"; ctx.beginPath(); ctx.ellipse(R(x), R(y) - 1, w, w / 5, 0, 0, TURN); ctx.fill(); };
  const lamp = (v, x, y) => { if (v.adv && v.adv.shine) v.adv.shine.push({ x, y: y - 62, r: 88, k: 0.6 }); };
  const see = (a, draw) => { if (a > 0.02) { ctx.save(); ctx.globalAlpha *= Math.min(1, a); draw(); ctx.restore(); } };
  function drawHalf(fog, p, now) {
    const seam = p.x - p.ext * p.off, still = wantsCalm();
    shadow(p.x, p.y, p.lift ? 14 : 20);
    if (p.trail != null) { const t = want(file(fog ? "trail_fog" : "trail_reed")), d = ((R(p.trail / (Math.PI / 8)) % 16) + 16) % 16; if (t) ctx.drawImage(t, d * 244, 0, 244, 244, R(p.x) - 122, R(p.y - p.lift) - 56 - 122, 244, 244); }
    cell(p.strip, p.i, seam, p.y - p.lift, fog ? p.ext < 0 : p.ext > 0, { lit: p.lit, i1: { now, still, gold: p.gold } });
    if (p.glow) spark(seam, p.y - p.lift, p.trail != null, now);
  }
  function ring(x, y, r, col, size = 1) { const n = Math.max(8, Math.ceil(r * 6.4)); ctx.fillStyle = col; for (let q = 0; q < n; q++) { const a = (q / n) * TURN; ctx.fillRect(R(x + Math.cos(a) * r - size / 2), R(y + Math.sin(a) * r * 0.8 - size / 2), size, size); } }
  const line = (pts, col, size) => { ctx.fillStyle = col; for (let k = 1; k < pts.length; k++) { const [x0, y0] = pts[k - 1], [x1, y1] = pts[k], n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let q = 0; q <= n; q++) ctx.fillRect(R(x0 + ((x1 - x0) * q) / n - size / 2), R(y0 + ((y1 - y0) * q) / n - size / 2), size, size); } };

  /** Beaten: `h` 0 to 1, how far its other half has come home (from where it stood, if they were apart); `k`: the scene's picture. */
  function going(f, now) {
    const m = memo(f); if (m.from === undefined) m.from = f.show.halves === "flesh" && two.fog && !wantsCalm() ? { ...two.fog, own: two.reed ? two.reed.off : 0 } : null;
    const t = f.leaveT || 0, h = m.from ? clamp(t / HOME) : 1;
    return { h, from: m.from, k: sceneFrame(SCENES.nasnas, { leaveT: m.from ? Math.max(0, (t - HOME) / (1 - HOME)) : t }, wantsCalm()) };
  }
  const SIGN = { nas_leap: footprints, nas_claw: furrows, nas_drops: pools };
  return {
    ...base,
    early: askAll,
    stays: null, keeps: false,
    frame(f, now) {
      if (!ready()) return base.frame(f, now);
      const s = f.show, T = s.now || 0, calm = wantsCalm(), out = (kind, o = {}) => ({ own: true, name: "nasnas", kind, img: want(file("whole")), size: 128, row: 0, mid: 0, ...o });
      if (f.leaving) { const g = going(f, now); return g.h < 1 && !memo(f).low ? out("home", g) : out("scene", { i: memo(f).low ? Math.min(2, g.k) : g.k }); } // (beaten as it crouched there: it only goes on sinking)
      const low = lowPose("nasnas", f.fin, now, calm); if (f.fin) memo(f).low = f.fin.worn != null;
      if (low) return s.halves === "whole" || s.halves === "splits" ? out("scene", { i: low.i }) : out("sunk", { i: low.i });
      const k = isFog(f) ? null : sceneFrame(SCENES.nasnas, { came: s.came, now: T }, calm);
      if (k != null) return out("scene", { i: k });
      if (s.halves === "whole" || s.halves === "splits") {
        const m = memo(f); if (f.hurt && !m.hurt && !calm && now - m.hitAt >= HIT_GAP) m.hitAt = now; m.hurt = f.hurt; m.fly = null; m.act = null; m.go = null; m.seen = null; m.off = 0; m.at = now;
        const d = side(f), gap = s.halves === "splits" ? APART + 44 * s.t : 0; two.split = { x: f.x - d * gap, y: f.y }; two.fog = null; if (s.halves === "whole") live.delete(two.fogId);
        return out(s.halves, { gap, lit: lightAt(now - m.hitAt), t: s.met ? T - s.met.at : 9 });
      }
      const p = alone(f, now, two.v); return out("half", { p, mid: R(p.x - f.x), lift: p.lift });
    },
    picture(f, now, fr, x, y) {
      if (!fr.own) return base.picture(f, now, fr, x, y);
      if (!isFog(f)) look(f.x, f.y, now);
      const s = f.show, d = side(f), flip = d > 0, calm = wantsCalm(), m = memo(f), cx = fr.kind === "half" ? fr.p.x : x, cy = fr.kind === "half" ? fr.p.y : y;
      const thin = two.v && !f.leaving && covers(cx, cy, fr.kind === "half" ? 44 : 84, two.v) ? 0.7 : 1, dt = now - (m.seeAt ?? now); m.see = calm ? thin : m.see + Math.max(-dt / 500, Math.min(dt / 500, thin - m.see)); m.seeAt = now;
      let tall = CELLS.whole.tall; if (f.leaving && two.v) lamp(two.v, x, y);
      see(m.see, () => {
        if (fr.kind === "sunk") { // one half alone, out of the picture of the two
          const fog = isFog(f), by = fog ? 29 : -28; shadow(x, y, 20); ctx.save(); ctx.beginPath(); const X = x - d * by * -1; ctx.rect(d > 0 ? (fog ? X - 80 : X) : (fog ? X : X - 80), y - 140, 80, 160); ctx.clip(); cell("rise", fr.i, X, y, flip); ctx.restore(); tall = 84; return;
        }
        if (fr.kind === "scene") { shadow(x, y, 34); cell("rise", fr.i, x, y, flip); return; }
        if (fr.kind === "home") { // (they were apart: its other half comes to it, and they go down side by side)
          const e = smooth(fr.h), F = fr.from; shadow(x, y, 24); cell("reed_idle", 0, x - d * F.own * (1 - e), y, flip, { i1: { now, still: calm } });
          drawHalf(true, { x: F.x + (x - F.x) * e, y: F.y + (y - F.y) * e, lift: Math.sin(fr.h * Math.PI) * 24, ext: -d, off: F.off * (1 - e), strip: "fog_leap", i: fr.h < 0.5 ? 1 : 2, trail: null }, now); return;
        }
        if (fr.kind === "half") { drawHalf(isFog(f), fr.p, now); tall = (isFog(f) ? CELLS.fog.tall : CELLS.reed.tall) + R(fr.p.lift) + R(y - fr.p.y); return; }
        shadow(x, y, 34);
        if (fr.kind === "splits") { // coming apart: the fog half is drawn away, ropes of mist between them till they tear
          const g = R(fr.gap), ropes = want(file("ropes")); cell("fog_hurt", 3, x - d * g, y, flip, { i1: { now, still: calm }, lit: fr.lit }); cell("reed_idle", calm ? 0 : Math.floor(now / 125) % 8, x, y, flip, { i1: { now, still: calm }, lit: fr.lit });
          if (ropes) { ctx.save(); ctx.translate(x, y); if (flip) ctx.scale(-1, 1); ctx.drawImage(ropes, Math.min(7, Math.floor(s.t * 8)) * 60, 0, 60, 104, -2, -92, 60, 104); ctx.restore(); }
          return;
        }
        if (s.met) burst(s.now - s.met.at, x, y, calm); // (behind them, so that the two halves of the mask are seen to close)
        if (fr.t < BUMP_S && !calm) { cell("reed_hurt", 0, x + (d * APART) / 2, y, flip); cell("fog_hurt", 0, x - (d * APART) / 2, y, flip); return; }
        const left = (1 - s.t) * Math.max(0.01, s.t > 0 ? (s.now - s.metAt) / s.t : 9); // (s till they come apart)
        const now2 = wholePose(s.now - s.metAt, left, calm); cell(now2.strip, now2.i, x, y, flip, { lit: fr.lit, rim: s.now - s.metAt < 0.4 ? 0.9 : 0.45 }); spark(x, y, s.now - s.metAt < 0.4, now);
      });
      return tall;
    },
    lies: (adv) => (adv.foes || []).filter((f) => f.leaving && f.show && f.show.halves).map((f) => f.show.fell || f)[0] || (adv.things || []).find((t) => t.kind === "boss_rest" && t.rig === "nasnas") || null,
    wet: () => ready(),
    /** On the ground, over the warning's own ground and under whoever stands there: what tells its three attacks apart. */
    marks(f, now, v) {
      two.v = v;
      if (f.leaving || !ready()) return;
      for (const z of v.zones || []) {
        if (z.foe !== f.id || z.waiting || !(z.move in SIGN)) continue;
        if (z.landed) { if (z.move === "nas_drops") ART.landed(z, wantsCalm()); continue; }
        SIGN[z.move](z, z.t / z.warn, isFog(f) ? PALE : TAN);
      }
    },
    ground(f, now, v) {
      two.v = v;
      if (!ready()) { if (base.ground) base.ground(f, now, v); return; }
      if (f.leaving || !isFog(f) || !f.show.sits) return; // half beaten: it sits in a pool of its own mist, and can be gone to
      const calm = wantsCalm(), m = memo(f); if (m.go) return;
      for (let q = 0; q < 2; q++) { const k = calm ? 0.35 + q * 0.4 : (now / 2600 + q / 2) % 1; see(0.8 * (1 - k), () => ring(f.x, f.y, 12 + k * 26, PALE, k < 0.4 ? 2 : 1)); }
    },
    over(f, now, v) {
      two.v = v;
      if (!ready()) { base.over(f, now, v); return; }
      const calm = wantsCalm(), s = f.show;
      for (const z of (v.zones || []).filter((q) => q.foe === f.id)) {
        const t = z.t - z.warn;
        if (z.move === "nas_claw" && t >= 0 && t < 0.5) { // its long arm swung round: from one side of what it hurts to the other
          const img = want(file(isFog(f) ? "sweep_fog" : "sweep_reed")), d = ((R(Math.atan2(z.dy, z.dx) / (Math.PI / 8)) % 16) + 16) % 16;
          ctx.drawImage(img, (calm ? 2 : t < 0.1 ? 0 : t < 0.2 ? 1 : t < 0.3 ? 2 : t < 0.4 ? 3 : 4) * 192, d * 192, 192, 192, R(z.x) - 96, R(z.y) - 96, 192, 192);
        }
        if (z.move === "nas_drops" && !z.waiting && t < 0 && t > -0.5 && !calm) { const q = 1 + t / 0.5, img = want(file("drop")); ctx.drawImage(img, R(z.x) - 10, R(z.y) + 4 - 46 - R((1 - q * q) * 170)); }
      }
      lamp(v, f.x, f.y); // (in the dark both halves are always seen)
    },
  };
  /** What is drawn into each warning, step by step from where the attack starts; the newest step white. All of it inside what hurts. */
  function footprints(z, u, col) {
    const n = Math.floor((z.len - 6) / 22), last = Math.min(n, Math.floor((u * z.len - 12) / 22)), g = Math.atan2(z.dy, z.dx);
    for (let i = 0; i <= last; i++) {
      const al = 12 + i * 22, s = i % 2 ? 4 : -4, x = z.x + z.dx * al - z.dy * s, y = z.y + z.dy * al + z.dx * s, toes = [-0.6, 0, 0.6].map((k) => [[x, y], [x + Math.cos(g + k) * 7, y + Math.sin(g + k) * 7]]).concat([[[x, y], [x - z.dx * 4, y - z.dy * 4]]]);
      for (const [c, size] of [[INK, 4], [i === last ? WHITE : col, 2]]) for (const t of toes) line(t, c, size);
    }
  }
  function furrows(z, u, col) {
    const g = Math.atan2(z.dy, z.dx);
    [26, 40, 54, 68, 80].forEach((r, j) => { if (r / z.r > u) return; const pts = Array.from({ length: 16 }, (_, q) => { const a = ((-31 + q * 4.13) * Math.PI) / 180, rr = r + Math.sin(a * 9 + j) * 1.5; return [z.x + Math.cos(g + a) * rr, z.y + Math.sin(g + a) * rr]; }); line(pts, INK, 4); line(pts, u - r / z.r < 0.12 ? WHITE : col, 2); });
  }
  function pools(z, u) {
    for (const r of [7, 13, 19]) if (r / z.r <= u) { ring(z.x, z.y + 1, r, INK); ring(z.x, z.y, r, u - r / z.r < 0.12 ? WHITE : PALE); }
    const r = 2 + u * 7; ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(R(z.x), R(z.y), r, r * 0.6, 0, 0, TURN); ctx.fill(); // (the drop's shadow, growing)
  }
}
