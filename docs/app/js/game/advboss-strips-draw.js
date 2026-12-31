// The Ifrit, the Si'lat, the Word Collector and the Tide leviathan in Adventure, in the pictures the owner chose on
// 2026-12-28 (prototype adv_boss_art; what each strip holds: bossstrips.js). Rows for advboss-dress.js's table, each over
// today's (`base`), which goes on drawing what stands round them: vents and steam, jars, pens, ink, borrowed tricks. Only
// pictures: the fights are advboss-ifrit.js, -silat.js, -collector.js, -tide.js, and with those off today's in advfoes.js.
import { calm as wantsCalm } from "./daylight-ui.js";
import { GROUND, LEAP, LIFT, STRIPS, WATER_FX, cellAt, fxFile, lasts, leapAt, pose, stormPose } from "./bossstrips.js";
import { LOW, STUN, goesOn, lowPose } from "./advstun.js";
import { stripPlayer } from "./stripart.js";
import { LEAP_BURST, OWN_FX } from "./ownfx.js";
import { stormDraw } from "./advstorm-draw.js";
import { feature } from "../prototype.js";

const R = Math.round, clamp = (v) => Math.max(0, Math.min(1, v)), LEV = "tide_leviathan", STORM = "collector_storm";
/** The strips of the body as it fights on land: only today's fight needs them. */
const LAND = /\/(idle|warn|attack_\w+|hit)\.png$/;

export function stripDress({ ctx, want, base }) {
  const P = stripPlayer({ ctx, want }), live = new Map();
  const memo = (f) => { let m = live.get(f.id); if (!m) { live.set(f.id, (m = { move: null, landed: null, began: 0, hitAt: -1e9, hurt: false, was: null, at: 0 })); if (live.size > 8) live.delete(live.keys().next().value); } return m; };
  /** What it is doing, kept over the moment its attack is over; `state`: what its fight says of it now (its clock starts anew with each). */
  function doing(f, now, state = null) {
    const m = memo(f), a = f.act && f.act.kind === "attack" ? f.act : null, durS = a ? a.durS || 1.4 : 0, left = a ? (a.warnEnd - a.t) * durS * 1000 : null;
    if (a && left > 0) { if (m.move !== a.move || m.landed != null) m.landed = null; m.move = a.move; } else if (m.move && m.landed == null) m.landed = now;
    if (f.hurt && !m.hurt && now - m.hitAt > 700) m.hitAt = now; m.hurt = f.hurt;
    if (m.was !== state) { m.before = m.was; m.was = state; m.at = now; }
    return { move: m.move, left: a && left > 0 ? left : null, past: m.landed == null ? null : now - m.landed, since: a ? a.t * durS * 1000 : 0, hit: now - m.hitAt, moving: f.moving, now, m };
  }
  const shade = (x, y, rx, ry, a = 0.4) => { ctx.fillStyle = `rgba(20, 10, 38, ${a})`; ctx.beginPath(); ctx.ellipse(R(x), R(y), rx, ry, 0, 0, Math.PI * 2); ctx.fill(); };
  /** What advboss-dress.js hands back to adventure-draw.js: the picture, already chosen. */
  const as = (boss, p, tall = STRIPS[boss].tall) => { const img = P.img(boss, p.strip); return img ? { own: true, name: "strip", boss, img, ...p, sx: p.i * 128, size: 128, wide: 128, mid: 0, tall } : null; };
  /** Every one of them alike: its picture on its spot, over its shadow, a jolt as it is struck in the middle of an attack. */
  function stand(f, now, fr, x, y, face = f.face) {
    const B = STRIPS[fr.boss], jolt = f.hurt && !wantsCalm() && !/hit$/.test(fr.strip) ? (Math.floor((f.hurtT || 0) * 8) % 2 ? 1 : -1) : 0;
    if (B.shade) shade(x, y, B.shade, 9);
    P.cell(fr.boss, fr.strip, fr.i, x + jolt, y, { face: fr.boss === STORM ? -1 : face, rim: f.leaving || fr.strip.startsWith("body_") ? 0 : 0.8 });
    return fr.tall;
  }
  const fall = (boss, strip, f) => as(boss, { strip, i: goesOn(f.leaveT / 0.75, STRIPS[boss].s[strip][0], memo(f).low ? Math.max(...LOW[boss].hold.filter((q) => q < 6)) : 0) }, 60);
  const askFor = (boss) => P.ask(boss, (n) => boss !== LEV || !LAND.test(n));
  /** Stunned, or getting up from it (advstun.js). */
  const low = (boss, f, now, key = boss) => { const p = lowPose(key, f.fin, now, wantsCalm()); if (f.fin) memo(f).low = f.fin.worn != null; return p && as(boss, p, 60); };
  const wrap = (boss, row, frame, more = {}) => ({
    ...row, early: () => askFor(boss),
    ground(f, now, v, slab) { askFor(boss); if (row && row.ground && f.show) row.ground(f, now, v, slab); },
    frame, picture: (f, now, fr, x, y) => (fr.own ? stand(f, now, fr, x, y) : row && row.picture && f.show ? row.picture(f, now, fr, x, y) : null),
    over: row && row.over ? (f, now, v) => { if (f.show) row.over(f, now, v); } : undefined, things: row && row.things ? (f) => (f.show ? row.things(f) : []) : undefined,
    wet: () => !!P.img(boss, boss === LEV ? "swim" : boss === "silat" ? "closed" : "idle"), ...more,
  });

  const fire = wrap("ifrit", base.fire, (f, now) => {
    if (f.leaving) return fall("ifrit", "faint", f);
    const L = low("ifrit", f, now); if (L) return L;
    const s = f.show && f.show.fire, d = doing(f, now, s), t = now - d.m.at;
    if (s === "out") return t < lasts("ifrit", "douse") ? as("ifrit", { strip: "douse", i: cellAt("ifrit", "douse", t) }, t < 480 ? 112 : 84) : as("ifrit", { strip: "out", i: cellAt("ifrit", "out", now, wantsCalm()) }, 84);
    if (s === "flares") return as("ifrit", { strip: "flare_up", i: Math.min(7, Math.floor(f.show.t * 8)) }, f.show.t < 0.6 ? 88 : 112);
    return as("ifrit", pose("ifrit", d, wantsCalm()));
  });

  // (as herself only: in your shape, and as she turns, advboss-silat-draw.js draws her)
  const silat = wrap("silat", null, (f, now) => {
    if (f.leaving) return fall("silat", "faint", f);
    const L = low("silat", f, now); if (L) return L;
    const s = f.show && f.show.silat, d = doing(f, now, s), t = now - d.m.at;
    if (s === "slip") return t < lasts("silat", "close") && d.m.before ? as("silat", { strip: "close", i: 7 - cellAt("silat", "close", t) }) : as("silat", pose("silat", { hit: d.hit, now }, wantsCalm())); // (the curtain opens: her own face)
    return as("silat", pose("silat", d, wantsCalm()));
  });
  /** Turning into you, `u` 0 to 1: the curtain shuts, and the closed dome shakes till the leaves fly. */
  function turning(f, x, y, u, now) {
    const shut = lasts("silat", "close") / 1300, p = u < shut ? { strip: "close", i: Math.min(7, Math.floor((u / shut) * 8)) } : { strip: "closed", i: cellAt("silat", "closed", now, wantsCalm()) };
    return P.cell("silat", p.strip, p.i, x, y, { face: f.face, rim: 0.8 });
  }

  const FORMS = feature("collector_forms"); // (the jaws from the second act on, the storm in the third)
  const whirl = stormDraw({ ctx, want }), whirls = (f) => FORMS && f.stage >= 2;
  const tale = wrap("word_collector", base.tale, (f, now) => {
    const act = Number.isInteger(f.stage) ? f.stage : -1, last = act >= (FORMS ? 1 : 2), s = f.show && f.show.tale, d = doing(f, now, act), t = now - d.m.at;
    const storm = FORMS && act >= 2 && P.img(STORM, "body_idle") ? STORM : null; if (FORMS && act >= 1) askFor(STORM);
    if (f.leaving) return storm ? as(STORM, { strip: memo(f).low ? "collapse_worn" : "collapse", i: goesOn(f.leaveT / 0.75, 8) }, 60) : fall("word_collector", "last_faint", f);
    const L = low("word_collector", f, now, last ? "word_collector" : "collector_book"); if (L) return L;
    if (storm && (s !== "opens" || f.show.t > 0.5)) { // (out of the dark of the change it comes)
      const L = low(STORM, f, now); if (L) return L;
      return as(STORM, stormPose({ ...d, opens: s === "opens" ? (f.show.t - 0.5) * 2700 : null }, wantsCalm()));
    }
    if (last && d.m.before != null && t < lasts("word_collector", "change")) return as("word_collector", { strip: "change", i: wantsCalm() ? 7 : cellAt("word_collector", "change", t) });
    if (s === "opens" && !last && t < lasts("word_collector", "collect")) return as("word_collector", { strip: "collect", i: cellAt("word_collector", "collect", t) }); // (he takes the jar he opens)
    return as("word_collector", pose("word_collector", { ...d, pre: last ? "last_" : "" }, wantsCalm()));
  });
  const him = tale.picture;
  tale.picture = (f, now, fr, x, y) => { // (what whirls round him: part of it behind him, part of it before him)
    if (!whirls(f)) return him(f, now, fr, x, y);
    const body = fr.own && fr.boss === STORM && fr.strip.startsWith("body_"), i = whirl.cell(f);
    whirl.draw(f, now, x, y, "back", memo(f)); if (body) P.cell(STORM, "storm_back", i, x, y, { rim: 0.8 });
    const tall = him(f, now, fr, x, y);
    if (body) P.cell(STORM, "storm_front", i, x, y); whirl.draw(f, now, x, y, "front", memo(f)); return tall;
  };

  // ---------- the leviathan ----------
  /** One of its water pictures at (x, y), picture `i`; `side` for those drawn before and after its body. */
  function fx(name, i, x, y, { side = "", face = -1, alpha = 1, spans = null } = {}) {
    const wake = /_wake$/.test(name), A = wake ? { w: 128, h: 128, at: STRIPS[LEV].at } : WATER_FX[name], img = want(fxFile(name, side)); if (!img) return;
    ctx.save(); if (alpha < 1) ctx.globalAlpha *= alpha; ctx.translate(R(x), R(y)); if (face > 0) ctx.scale(-1, 1);
    for (const [a, b] of spans || [[0, A.w]]) ctx.drawImage(img, i * A.w + a, 0, b - a, A.h, a - A.at[0], -A.at[1], b - a, A.h);
    ctx.restore();
  }
  /** (own_effects) The water it throws up, `ms` into it, each picture `each` ms: its open middle on (x, y). */
  function gush(ms, each, x, y) {
    const i = Math.floor(ms / each), A = LEAP_BURST, img = i >= 0 && i < A.frames ? want(A.file) : null;
    if (img) ctx.drawImage(img, i * A.w, 0, A.w, A.h, R(x) - A.at[0], R(y) - A.at[1], A.w, A.h);
  }
  const TAIL = 44; // px behind its middle: where the last of it leaves the water
  let reader = null;
  /** The dots of one picture of a strip, its first `h` rows; null: no reading a canvas here. */
  function dotsOf(img, i, h) {
    reader = reader || document.createElement("canvas"); reader.width = 128; reader.height = h; const g = reader.getContext("2d", { willReadFrequently: true }); g.drawImage(img, i * 128, 0, 128, h, 0, 0, 128, h);
    try { return g.getImageData(0, 0, 128, h).data; } catch { return null; }
  }
  const pieces = new WeakMap();
  /** The parts one picture of it comes up out of the water in: the columns each takes up, and where it meets the water
   * ([from, to] columns). Read once from the picture itself: each body that stands on the waterline, whole. */
  function partsOf(img, i) {
    let all = pieces.get(img); if (!all) pieces.set(img, (all = [])); if (all[i]) return all[i];
    const d = dotsOf(img, i, 85); if (!d) return (all[i] = [{ from: 0, to: 128, feet: [[20, 118]] }]);
    const on = (x, y) => d[(y * 128 + x) * 4 + 3] > 0, seen = new Uint8Array(128 * 85), out = [];
    for (let s = 0; s < 128; s++) {
      if (seen[84 * 128 + s] || !on(s, 84)) continue;
      const stack = [84 * 128 + s], feet = []; let from = s, to = s, n = 0; seen[84 * 128 + s] = 1;
      while (stack.length) {
        const p = stack.pop(), x = p % 128, y = (p / 128) | 0; n++; from = Math.min(from, x); to = Math.max(to, x); if (y === 84) feet.push(x);
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b, q = Y * 128 + X; if (X >= 0 && X < 128 && Y >= 0 && Y < 85 && !seen[q] && on(X, Y)) { seen[q] = 1; stack.push(q); } }
      }
      if (n < 6) continue;
      const runs = []; for (const x of feet.sort((a, b) => a - b)) { const r = runs[runs.length - 1]; if (r && x - r[1] <= 3) r[1] = x; else runs.push([x, x]); }
      out.push({ from, to: to + 1, feet: runs });
    }
    return (all[i] = out.length ? out : [{ from: 0, to: 128, feet: [] }]);
  }
  const lows = new Map();
  /** The lowest row of picture `i` of a strip with anything on it. */
  function lowOf(strip, i) {
    const key = `${strip}/${i}`; if (lows.has(key)) return lows.get(key);
    const img = P.img(LEV, strip), d = img && dotsOf(img, i, 128); if (!d) return GROUND.stands;
    let low = GROUND.stands; for (let q = d.length - 1; q > 0; q -= 4) if (d[q]) { low = Math.floor(q / 512); break; }
    lows.set(key, low); return low;
  }
  const joltOf = (f, strip, by = 1) => (f.hurt && !wantsCalm() && !/hit$/.test(strip) ? (Math.floor((f.hurtT || 0) * 8) % 2 ? by : -by) : 0);
  /** Swimming, warning, striking: cut at the waterline, foam round each part; a part that would lie on dry sand is not there. */
  function afloat(f, fr, x, y) {
    const wet = f.show && f.show.wet, X = x + R((f.show && f.show.nudge) || 0), dry = (c) => !wet[Math.min(15, (c + 2) >> 3)];
    const lost = wet ? partsOf(fr.img, fr.i).filter((p, n) => n && p.feet.some(([a, b]) => dry(a) || dry(b))) : []; // (its head's part always is: it is drawn back till that stands in water)
    let spans = null; if (lost.length) { spans = []; let at = 0; for (const p of lost.sort((a, b) => a.from - b.from)) { if (p.from > at) spans.push([at, p.from]); at = Math.max(at, p.to); } if (at < 128) spans.push([at, 128]); }
    const o = { face: f.face, spans };
    fx(`${fr.strip}_wake`, fr.i, X, y, { ...o, side: "back" }); P.cell(LEV, fr.strip, fr.i, X + joltOf(f, fr.strip), y, { ...o, cut: 85 }); fx(`${fr.strip}_wake`, fr.i, X, y, { ...o, side: "front" });
    return STRIPS[LEV].tall;
  }
  /** The foam where leap_up's first three pictures meet the water beyond the burst's: [strip, picture, its columns]. */
  const FOOT = [["swim_wake", 0, [[18, 27], [97, 124]]], ["swim_wake", 1, [[18, 30], [88, 124]]], ["dive_wake", 5, [[107, 117]]]];
  /** On sand: its row `row` on the ground. `up`: px over it. */
  const onSand = (f, strip, i, x, y, row, up = 0) => P.cell(LEV, strip, i, x, y - up, { face: f.face, row });
  /** Under water on its way round the island: rings where it went, its shape and lantern, and rings going out where it will come up. */
  function goingRound(f, q, x, y, now, still) {
    const m = memo(f), tr = (m.trail = (m.trail || []).filter((p) => now - p.at < 660)), last = tr[tr.length - 1];
    if (!still && q.part === "under" && (!last || Math.hypot(last.x - x, last.y - y) > 34)) tr.push({ x, y, at: now });
    for (const p of tr) fx("rings", Math.min(5, Math.floor((now - p.at) / 110)), p.x, p.y, { alpha: 0.8 });
    if (q.part === "swell") fx("rings", still ? 2 : Math.floor(now / 110) % 6, x, y);
    fx("under", still && q.part === "under" ? 0 : q.i, x + (f.face > 0 ? -16 : 16), y, { face: f.face });
  }
  const tide = wrap(LEV, base.tide, (f, now) => {
    const s = f.show, d = doing(f, now, s ? s.tide : null), t = now - d.m.at, still = wantsCalm();
    if (!s) return f.leaving ? as(LEV, { strip: "faint", i: Math.min(3, Math.floor(f.leaveT * 5)) }, 50) : as(LEV, pose(LEV, d, still), 104); // (today's fight, on land)
    if (s.tide === "gone") return null;
    if (f.leaving) return s.tide === "swim" ? as(LEV, { strip: "dive", i: Math.min(7, Math.floor(clamp(f.leaveT / 0.7) * 8)) }) : as(LEV, { strip: "faint", i: Math.min(3, Math.floor(clamp(f.leaveT / 0.75) * 4)) }, 50);
    if (s.tide === "fell") { const k = still ? 1 : ((f.fin && f.fin.down) || 0) / STUN.fall; return k < 1 ? as(LEV, { strip: "strand", i: Math.min(7, Math.floor(k * 8)) }, 60) : low(LEV, f, now); } // (washed up on its back: advboss-tide.js)
    if (s.tide === "dry") return t < lasts(LEV, "leap_land") - 110 ? as(LEV, { strip: "leap_land", i: Math.min(7, 1 + Math.floor(t / 110)) }, 60) : as(LEV, { strip: "stranded", i: cellAt(LEV, "stranded", now, still) }, 50);
    if (s.tide === "back") return as(LEV, { strip: "strand", i: Math.max(0, 7 - Math.floor((s.t || 0) * 8)) }, 70);
    if (s.isle && s.isle.part !== "up") { const tell = s.isle.part === "tell"; return as(LEV, { strip: "dive", i: 7, q: { part: tell ? "swell" : "under", round: true, i: tell ? 4 + (still ? 3 : Math.min(3, Math.floor(s.isle.t * 5))) : Math.floor(now / 130) % 4 } }); } // (prototype adv_leviathan_island)
    if (s.leap) { const q = leapAt(s.leap.t, s.leap.warn); return q.part === "dive" ? as(LEV, { strip: "dive", i: q.i, q }) : q.part === "fly" ? as(LEV, q.i > 7 ? { strip: "leap_land", i: 0, q } : { strip: "leap_up", i: q.i, q }) : as(LEV, { strip: "dive", i: 7, q }); }
    return as(LEV, pose(LEV, { ...d, pre: "w_" }, still));
  }, {
    /** Under everybody: the wet sand it lay on, fading once it is gone. */
    ground(f, now) {
      P.ask(LEV, (n) => !!f.show !== LAND.test(n)); const s = f.show; if (!s) return;
      const m = memo(f); if (s.tide === "dry") m.wet = { x: f.x, y: f.y, at: now };
      if (m.wet) { const a = 1 - (now - m.wet.at) / 5000; if (a > 0) fx("wet", 0, m.wet.x, m.wet.y + 2, { alpha: Math.min(1, a) }); else m.wet = null; }
    },
    picture(f, now, fr, x, y) {
      if (!fr.own) return null;
      const s = f.show, still = wantsCalm();
      if (!s) { shade(x, y, 48, 8); onSand(f, fr.strip, fr.i, x + joltOf(f, fr.strip), y, f.leaving ? GROUND.lies : GROUND.stands); return fr.tall; }
      if (s.tide === "fell") { // its head on the sand, the rest in the water: rings going out round it, and there its lowest rows are under
        const j = Math.floor((f.fin && f.fin.down * 1000) / 110), o = { face: f.face }, dry = [], wet = []; (s.wet || []).forEach((w, i) => (w ? wet : dry).push([i * 8, i * 8 + 8]));
        fx("wet", 0, x, y + 2, { face: f.face, spans: dry.map(([a, b]) => [Math.max(0, a - 8), Math.min(112, b - 8)]).filter(([a, b]) => b > a) });
        if (wet.length) fx("rings", still ? 2 : Math.floor(now / 160) % 6, x - f.face * 34, y - 4, { alpha: 0.9 });
        if (!still && j < 6) fx("land", j, x, y, { side: "back", face: f.face });
        P.cell(LEV, fr.strip, fr.i, x, y, { ...o, row: GROUND.lies, spans: dry }); P.cell(LEV, fr.strip, fr.i, x, y, { ...o, row: GROUND.lies, spans: wet, cut: GROUND.lies - 3 });
        if (!still && j < 6) fx("land", j, x, y, { side: "front", face: f.face });
        return fr.tall;
      }
      if (s.tide === "dry" || (f.leaving && fr.strip === "faint")) {
        const sl = s.slide, k = sl && !still ? clamp(1 - (s.now - sl.at) / 0.55) : 0; if (k > 0 && s.tide === "dry") { x += R(sl.dx * k); y += R(sl.dy * k); }
        const j = Math.floor((now - memo(f).at) / 110), spray = !still && s.tide === "dry" && !f.leaving && j < 6;
        if (spray) fx("land", j, x, y, { side: "back", face: f.face });
        onSand(f, fr.strip, fr.i, x + joltOf(f, fr.strip, 2), y, fr.strip === "leap_land" ? lowOf(fr.strip, fr.i) : GROUND.lies);
        if (spray) fx("land", j, x, y, { side: "front", face: f.face });
        return fr.tall;
      }
      if (s.tide === "back") { if (s.sea) { const o = { face: f.face }; fx("swim_wake", 0, x, y, { ...o, side: "back" }); P.cell(LEV, fr.strip, fr.i, x, y, { ...o, cut: 85 }); fx("swim_wake", 0, x, y, { ...o, side: "front" }); } else onSand(f, fr.strip, fr.i, x, y, lowOf(fr.strip, fr.i)); return fr.tall; } // (`sea`: its middle is over water already)
      const q = fr.q; if (!q || q.part === "dive") return afloat(f, fr, x, y);
      if (q.round) { goingRound(f, q, x, y, now, still); return 0; }
      const L = s.leap;
      if (q.part !== "fly") { // gone under: rings where it went, and its shape and lantern on their way
        const gone = Math.floor((L.t - LEAP.dive) * 1000 / 110); if (gone < 6) fx("rings", Math.max(0, gone), L.x0, L.y0);
        fx("under", still && q.part === "under" ? 0 : q.i, x + (f.face > 0 ? -16 : 16), y, { face: f.face }); return 0;
      }
      const burst = Math.floor((L.t - (L.warn - LEAP.fly)) * 10);
      if (OWN_FX) { // (behind it, where its tail leaves the water; then, quicker, where its head goes in)
        const ms = (L.t - (L.warn - LEAP.fly)) * 1000; gush(ms, 100, L.x1 - (f.face > 0 ? TAIL : -TAIL), L.y1);
        if (L.wet) gush(ms - LEAP.fly * 1000 + 200, 66, L.hx, L.hy);
      } else if (burst < 6) fx("burst", burst, L.x1, L.y1, { side: "back", face: f.face });
      if (OWN_FX && q.i < 3) fx(FOOT[q.i][0], FOOT[q.i][1], x, y, { side: "back", face: f.face });
      if (q.i < 3) P.cell(LEV, fr.strip, fr.i, x, y, { face: f.face, cut: 85 }); else {
        const up = q.i > 7 ? 10 : LIFT[q.i]; if (q.i > 3) shade(x, y, 34, 5, 0.3); onSand(f, fr.strip, fr.i, x, y, lowOf(fr.strip, fr.i), up);
        if (!still) for (const [n, dx, dy] of [[0, 30, 30], [2, 2, 60]]) fx("trail", (burst + n) % 4, x + (f.face > 0 ? -dx : dx), y - up - dy, { face: f.face });
      }
      if (burst < 6 && !OWN_FX) fx("burst", burst, L.x1, L.y1, { side: "front", face: f.face });
      if (q.i < 3) { const [strip, i, spans] = FOOT[q.i]; fx(strip, i, x, y, { side: "front", face: f.face, spans: OWN_FX ? null : spans }); } // (its tail and chest reach past the burst's own foam: more of it there, or the cut at the waterline shows as a straight edge)
      return fr.tall;
    },
    /** The splash as it slides back in, comes up, or comes down in the water. */
    over(f) { const s = f.show, b = s && s.splash; if (!b || s.leap || OWN_FX) return; /* (own_effects: geysers behind it, livebattle-ui.js crests) */ const i = Math.floor(((s.now - b.at) * 1000) / 120); if (i >= 0 && i < 5) { fx("splash_small", i, b.x, b.y, { side: "back" }); fx("splash_small", i, b.x, b.y, { side: "front" }); } },
  });
  return { fire, silat, tale, tide, turning };
}
