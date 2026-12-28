// BLANK PAGE drawn as the papyrus serpent (approved by the owner 2026-12-28; prototype adv_boss_art): a scroll that has
// stood up on its rod, its paper folded into two bands and its torn end grown a head. It takes the place of the `page` row
// of advboss-dress.js (his fight in adv_boss_ideas, advboss-page.js), and of his one old picture in today's fight; till a
// picture is in, or with adv_boss_art off, all is drawn as before. Only pictures: the fight, its times and where it hurts
// are the rules'.
//
//   the words    ink straight on the papyrus, on the two bands while he stands and on the sheet once he lies down. What he
//                has rubbed out is simply not there: the weave is
//   his state    whole, then frayed, then torn with holes in him, as his health goes
//   lying down   the bands sink to a heap, and the sheet shoots out over the floor, as wide as the rule's (PAGE.w by PAGE.h)
//   beaten       he winds back onto his rod, and the closed scroll stays
// He is drawn facing left and is never mirrored (the head and the rod make his sides different). So what he does to his left
// has its own strip, and to the right he rears up instead; the ground's own warning shows where, as always.
import { calm as wantsCalm } from "./daylight-ui.js";
import { outlineOf } from "./advfloorlight.js";
import { PAGE } from "./advboss-page.js";
import { artPlayer, BOSS_ART, hides, HIT_GAP, lightAt, litOf } from "./bossart.js";

const R = Math.round, clamp = (v) => Math.max(0, Math.min(1, v)), DIR = BOSS_ART.page.dir, TURN = Math.PI * 2;
const INK = "#2e222f", PALE = "#ffffff", BROWN = "#855341", GOLD = "#f9c22b", INK32 = 0xff2f222e;
/** One step lighter, as he is struck in the middle of an attack. */
const LIT = { d4ac6a: "fdcbb0", ab947a: "c7dcd0", "966c6c": "ab947a", "855341": "966c6c", "4c3e24": "676633" };
/** Each strip's cell, its pictures, and the pixel of it that stands on his place (lying: the middle of the sheet). */
export const STRIPS = {
  idle: { w: 144, h: 144, at: [64, 139], n: 8 }, attack: { w: 144, h: 144, at: [64, 139], n: 8 }, cast: { w: 144, h: 144, at: [64, 139], n: 6 }, hit: { w: 144, h: 144, at: [64, 139], n: 2 },
  entrance: { w: 144, h: 144, at: [64, 139], n: 15 }, beaten: { w: 144, h: 144, at: [64, 139], n: 15 }, slap: { w: 208, h: 144, at: [128, 139], n: 9 }, fall: { w: 212, h: 202, at: [116, 126], n: 10 },
  flat: { w: 212, h: 152, at: [116, 76], n: 2 }, flap_side: { w: 212, h: 176, at: [116, 100], n: 9 }, flap_foot: { w: 212, h: 176, at: [116, 100], n: 9 },
};
/** Where a word may stand on each band of the standing picture ([x, y, w, h] in its cell), and how far each has moved in
 * every picture ([upper, lower]; null: no room there, the word is hidden). */
export const BANDS = [[57, 56, 66, 18], [26, 90, 94, 18]];
const O = [0, 0], still = [O, O];
export const SHIFT = {
  idle: [still, still, [[0, -1], O], [[0, -2], O], [[0, -2], O], [[0, -2], O], [[0, -1], O], still],
  attack: [still, [[5, 1], [2, 0]], [[10, 0], [5, 1]], [[13, 0], [7, 1]], [[13, 0], [7, 1]], [null, [4, 1]], [[9, 3], [2, 2]], [[4, 0], [1, 0]]],
  cast: [still, still, [[0, -1], O], [[0, -2], O], [[0, -2], O], [[0, -2], O]], hit: [still, [[-1, 0], O]],
  slap: [still, [O, null], [O, null], [O, null], [O, null], [O, null], [O, null], [O, null], still].map(([u, l]) => [[u[0] + 64, u[1]], l && [l[0] + 64, l[1]]]),
  entrance: Array.from({ length: 15 }, (_, i) => (i < 13 ? [null, null] : i < 14 ? [[0, -1], O] : still)), beaten: Array.from({ length: 15 }, (_, i) => (i < 1 ? still : i < 4 ? [[6, 0], [6, 0]] : [null, null])),
};
/** Lying: the sheet's writing area, and how far of it is still flat in each picture of a half being lifted (right of `side`, below `foot`: rolled up). */
export const SHEET = { x: 72, y: 32, w: 110, h: 90, side: [187, 180, 157, 106, 83, 72, 73, 91, 187], foot: [128, 119, 111, 86, 77, 81, 80, 111, 128] };
/** Lying: where his head is, from the middle of the sheet. */
export const HEAD = { x: -84, y: 14, r: 32 };
/** s each picture shows. */
const TIMES = { bite: [0.15, 0.11, 0.11, 0.13], after: [0.1, 0.24, 0.16], rear: [0.15, 0.11, 0.11, 0.13], slap: [0.15, 0.13], out: [0.09, 0.26, 0.12, 0.12, 0.13, 0.15], lay: [0.2, 0.12, 0.12, 0.13, 0.26, 0.09, 0.11, 0.12, 0.14], lift: [0.12, 0.25, 0.25, 0.28, 0.33, 0.35] };
const step = (list, t) => { let i = 0; for (; i < list.length && t >= list[i]; i++) t -= list[i]; return i; }; // (list.length: over)
/** How long each attack warns, for the pictures' own pace; with a longer or shorter warning they keep in step with it. */
const WARNS = { page_fold: 1.4, margin_lines: 1, page_rub: 1.4, erase: 1.4, blank_out: 2.4, page_half: 1.7 };
export const WAKE_S = 1.6, REST_S = { page_fold: 0.5, margin_lines: 0.87, other: 0.22 };
const RISE = [0.5, 0.12, 0.12, 0.11, 0.11, 0.11, 0.11, 0.11, 0.11, 0.11, 0.13, 0.13, 0.15, 0.22, 0.5];
/** His three states, by the share of his health that is left. */
export const wornAt = (left) => (left > 2 / 3 ? 0 : left > 1 / 3 ? 1 : 2);
/** Which picture he wears standing: {strip, i}. `u`: how much of the warning is over (null: no attack); `since`: s since the
 * attack `move` landed; `left`: it goes to his left; `hit`: s since he was last seen struck; `ms`: the screen's clock. */
export function serpentPose({ u = null, move = null, since = null, left = true, hit = null }, ms, calm = false) {
  const at = (strip, i) => ({ strip, i }), t = u == null ? null : u * (WARNS[move] || 1.2), bite = move === "page_fold" && left, slap = move === "margin_lines" && left;
  if (t != null && u < 1) {
    if (bite) return at("attack", Math.min(4, 1 + step(TIMES.bite, t)));
    if (slap) return at("slap", Math.min(2, 1 + step(TIMES.slap, t)));
    const i = step(TIMES.rear, t); return at("cast", i < 4 ? i : calm ? 4 : 4 + (Math.floor((t - 0.5) / 0.22) % 2));
  }
  if (since != null && move) {
    if (bite && since < REST_S.page_fold) return at("attack", Math.min(7, 5 + step(TIMES.after, since)));
    if (slap && since < REST_S.margin_lines) return at("slap", Math.min(8, 3 + step(TIMES.out, since)));
    if (!bite && !slap && since < REST_S.other) return at("cast", since < 0.11 ? 2 : 1);
  }
  if (hit != null && hit < 0.33) return at("hit", hit < 0.13 ? 0 : 1);
  return at("idle", calm ? 0 : Math.floor(ms / 180) % 8);
}
/** Going down, `k` 0 to 1: which picture of `fall`. */
export const layPose = (k, calm = false) => (calm ? (k < 0.5 ? 0 : 9) : Math.min(9, step(TIMES.lay, k * 1.3)));
/** Lifting a half (`d`: {dx, dy}): which strip, and its picture. His head's own side has no strip of its own: there he
 * raises head and neck, as when he shot out over the floor. `top`: the foot's strip, the other way up. `since`: s since it came down. */
export function liftPose(d, u, since = null) {
  const i = u != null && u < 1 ? Math.min(6, step(TIMES.lift, u * WARNS.page_half)) : since != null && since < 0.2 ? 7 : since != null ? 8 : 0;
  if (d.dx < 0) return { strip: "fall", i: [9, 8, 7, 6, 6, 5, 5, 6, 9][i], n: i, side: "head" };
  return { strip: d.dx > 0 ? "flap_side" : "flap_foot", i, n: i, side: d.dx > 0 ? "rod" : d.dy > 0 ? "foot" : "top" };
}
/** Beaten, `t` 0 to 1: from standing he winds himself up; from the floor the sheet runs back into a heap first. */
export function beatenPose(t, lay, calm = false) {
  if (calm) return t < 0.5 ? (lay ? { strip: "flat", i: 1 } : { strip: "beaten", i: 1 }) : { strip: "beaten", i: 14 };
  if (!lay) return { strip: "beaten", i: Math.min(14, Math.floor(t * 15)) };
  const k = Math.floor(t * 13); return k < 1 ? { strip: "flat", i: 1 } : k < 7 ? { strip: "fall", i: 10 - k } : { strip: "beaten", i: Math.min(14, k + 2) };
}
/** A gap in the floor: 0 to 2 it opens, 3 it stays, 4 and 5 it closes. */
export const gapPose = (age, rest, calm = false) => (calm ? 3 : age < 0.25 ? Math.max(0, Math.min(2, Math.floor(age * 12))) : rest < 0.6 ? 5 : rest < 1.2 ? 4 : 3);
/** The places on the sheet that can be read now: [index, x, y, w, h] for `n` words, two to a line. `clean`: the half rubbed
 * bare; `lift`: a liftPose. */
export function sheetPlaces(n, { clean = null, lift = null, slots = PAGE.slots } = {}) {
  const row = SHEET.h / (slots / 2), w = SHEET.w / 2, out = [], c = STRIPS.flat.at;
  for (let i = 0; i < Math.min(n, slots); i++) {
    const x = SHEET.x + (i % 2) * w, y = SHEET.y + Math.floor(i / 2) * row, mx = x + w / 2, my = y + row / 2;
    if (clean && (clean.dx ? (mx - c[0]) * clean.dx > 0 : (my - c[1]) * clean.dy > 0)) continue;
    if (lift && lift.n > 0 && lift.n < 8) { if (lift.side === "rod" ? x + w > SHEET.side[lift.n] : lift.side === "foot" ? y + row > SHEET.foot[lift.n] : lift.side === "top" ? y < 2 * c[1] - SHEET.foot[lift.n] : mx < c[0]) continue; }
    out.push([i, x, y, w, row]);
  }
  return out;
}
/** Whether his tall body hides the player, or ground behind him where an attack is about to land. */
export const covers = (f, v) => hides({ x: f.x + 8, y: f.y }, 112, 130, v.me, (v.zones || []).filter((z) => (z.kind === "circle" && z.y < f.y - 14) || ((z.kind === "line" || z.kind === "cone") && z.dy < -0.35)));

/** `base`: today's `page` row, for while a picture is missing; `ink`: its pen. Two rows come back: `page` (his fight) and
 * `scroll` (today's fight, which has no words). */
export function serpentDress({ ctx, want, base, ink }) {
  const file = (n) => `${DIR}${n}.png`, ART = artPlayer({ ctx, want }), live = new Map(), worn = new Map(); let asked = false, ok = false, view = null;
  const ask = () => { if (!asked) { asked = true; for (const n of BOSS_ART.page.files) want(file(n)); } };
  const ready = () => { ask(); return ok || (ok = BOSS_ART.page.files.every((n) => want(file(n)))); };
  const lies = (f) => !!f.show && f.show.page === "lies", falls = (f) => !!f.show && f.show.page === "falls" && f.show.now > 0;
  const memo = (f) => { let m = live.get(f.id); if (!m) { live.set(f.id, (m = { move: null, left: true, landed: null, hitAt: -1e9, hurt: false, wake: null, see: 1, seeAt: null, half: null, down: false })); if (live.size > 8) live.delete(live.keys().next().value); } return m; };

  // ----- his wear, laid over each strip once -----
  const dots = (img) => { const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const g = c.getContext("2d"); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height); return { c, g, d, px: new Uint32Array(d.data.buffer), w: c.width, h: c.height }; };
  /** The strip as worn as he is: what is torn away is gone, floor and all behind it shows; the marks move with the bands. */
  function tattered(strip, state) {
    const img = want(file(strip)), key = `${strip}${state}`; if (!state || !img) return img; if (worn.has(key)) return worn.get(key);
    let out = img;
    try {
      const S = STRIPS[strip], a = dots(img), bands = SHIFT[strip], pre = bands ? "wear" : "flat_wear", over = dots(want(file(`${pre}_${state === 1 ? "frayed" : "torn"}`))), cut = state === 2 ? dots(want(file(`${pre}_torn_cut`))) : null, flat = bands ? null : dots(want(file("flat"))), oy = S.at[1] - STRIPS.flat.at[1];
      for (let i = 0; i < S.n; i++) for (const [q, y0, y1] of bands ? [[0, 0, 83], [1, 83, 144]] : [[0, 0, 152]]) {
        const to = bands ? bands[i][q] || (strip === "attack" ? [9, 3] : null) : O; if (!to) continue;
        const put = (x, y) => { const X = x + to[0], Y = y + to[1] + (bands ? 0 : oy); return X < 0 || Y < 0 || X >= S.w || Y >= S.h ? -1 : Y * a.w + i * S.w + X; };
        for (const wear of [cut, over]) if (wear) for (let y = y0; y < y1; y++) for (let x = 0; x < over.w; x++) {
          const p = wear.px[y * wear.w + x]; if (!p) continue;
          const k = put(x, y); if (k < 0 || (flat && a.px[k] !== flat.px[y * flat.w + x] && a.px[k] !== 0)) continue; // (on the floor: only where the sheet lies flat)
          if (wear === cut) a.px[k] = 0; else if (a.px[k] || (bands && p === INK32)) a.px[k] = p;
        }
      }
      a.g.putImageData(a.d, 0, 0); out = a.c;
    } catch { /* (no reading a canvas here: he stays whole) */ }
    worn.set(key, out); return out;
  }
  let top = null, shade = null;
  const shadeOf = (img) => { if (shade) return shade; const S = STRIPS.flat, c = document.createElement("canvas"); c.width = S.w; c.height = S.h; const g = c.getContext("2d"); g.drawImage(img, 0, 0, S.w, S.h, 0, 0, S.w, S.h); g.globalCompositeOperation = "source-in"; g.fillStyle = "rgba(20, 10, 38, .4)"; g.fillRect(0, 0, S.w, S.h); return (shade = c); };
  /** The foot's lift the other way up, right of his head: one strip more, made once. */
  function topFlap(state) {
    const foot = tattered("flap_foot", state), flat = tattered("flat", state); if (top && top.state === state) return top.c;
    const S = STRIPS.flap_foot, c = document.createElement("canvas"), X = 66, mid = S.at[1]; c.width = S.w * S.n; c.height = S.h; const g = c.getContext("2d");
    for (let i = 0; i < S.n; i++) {
      const x = i * S.w; g.drawImage(flat, 0, 0, S.w, 152, x, 24, S.w, 152); if (i % 8 === 0) continue;
      g.clearRect(x + X, 0, S.w - X, mid); g.save(); g.scale(1, -1); g.drawImage(foot, x + X, mid, S.w - X, S.h - mid, x + X, -mid, S.w - X, S.h - mid); g.restore();
      g.fillStyle = INK; const y = 2 * mid - 24 - SHEET.foot[i]; g.fillRect(x + X, 47 + 24 - 4, 1, Math.max(0, y - 67)); // (the fold's end, by his neck)
    }
    top = { state, c }; return c;
  }
  const state = (f) => wornAt(clamp(f.hp / Math.max(1, f.max)));
  const cell = (img, strip, i, x, y) => { const S = STRIPS[strip]; ctx.drawImage(img, i * S.w, 0, S.w, S.h, R(x) - S.at[0], R(y) - S.at[1], S.w, S.h); };

  /** What he is doing now. Asked once a picture, by whoever draws first. */
  function doing(f, now) {
    const m = memo(f), a = f.act, u = a ? a.t / Math.max(0.01, a.warnEnd) : null, calm = wantsCalm();
    if (a && u < 1) {
      if (m.move !== a.move || m.landed != null || m.u > u) { m.left = null; m.half = null; }
      if (m.left == null) { const z = ((view && view.zones) || []).filter((q) => q.foe === f.id && !q.landed), far = z.sort((p, q) => Math.hypot(q.x - f.x, q.y - f.y) - Math.hypot(p.x - f.x, p.y - f.y))[0], me = view && view.me; const dx = far && far.dx != null ? far.dx : far ? far.x - f.x : me ? me.x - f.x : -1, dy = far && far.dx != null ? far.dy : far ? far.y - f.y : 0; m.left = dx / (Math.hypot(dx, dy) || 1) < (a.move === "margin_lines" ? -0.8 : -0.45); } // (the band lies along the floor to his left, the bite falls there: only when the attack does)
      if (a.move === "page_half" && f.show && f.show.half) m.half = f.show.half;
      m.move = a.move; m.landed = null; m.u = u;
    } else if (m.move && m.landed == null) m.landed = now;
    if (f.hurt && !m.hurt && now - m.hitAt >= HIT_GAP) m.hitAt = now;
    m.hurt = f.hurt;
    return { u: a && u < 1 ? u : null, move: m.move, left: m.left !== false, since: m.landed == null ? null : (now - m.landed) / 1000, hit: calm ? null : (now - m.hitAt) / 1000 };
  }
  /** He unrolls as the fight begins (in his own place as the world stands still: `rise`), and is himself at the first attack. */
  function waking(f, now) {
    const m = memo(f), s = f.show, early = !!s && s.page === "falls" && !(s.now > 0);
    if (early && !(f.rise > 0)) return 0;
    if (m.wake == null) m.wake = early || !s || (s.came != null && s.now - s.came < WAKE_S) ? now : -1e9;
    const t = (now - m.wake) / 1000; if (t >= WAKE_S || (f.act && !early)) { if (!early) m.wake = -1e9; return early ? 14 : null; }
    const total = RISE.reduce((p, q) => p + q, 0), i = Math.min(14, step(RISE, (t / WAKE_S) * total)); return wantsCalm() ? (i < 7 ? 0 : 14) : i;
  }
  const own = (strip, i, more = {}) => ({ own: true, name: "page", strip, i, img: want(file(strip)), size: 144, row: 0, mid: 8, ...more });
  function frame(f, now, old) {
    if (!ready()) return old ? old(f, now) : null;
    const m = memo(f), calm = wantsCalm();
    if (f.leaving) return own(...Object.values(beatenPose(f.leaveT || 0, m.down, calm)), { going: true });
    m.down = lies(f); if (m.down) return own("flat", 0, { lying: true, mid: HEAD.x });
    if (falls(f)) return own("fall", layPose(f.show.t, calm));
    const w = waking(f, now); if (w != null) return own("entrance", w);
    const d = doing(f, now), p = serpentPose(d, now, calm); return own(p.strip, p.i, { lit: p.strip !== "hit" && !calm && lightAt((d.hit || 9) * 1000) });
  }
  /** The two bands' words: one large, two one under the other, then two to a line. */
  function bandWords(words, strip, i, x, y) {
    const S = STRIPS[strip], at = SHIFT[strip] && SHIFT[strip][i]; if (!at) return;
    BANDS.forEach(([bx, by, w, h], q) => {
      if (!at[q]) return; const mine = words.slice(0, PAGE.slots / 2).filter((_, k) => k % 2 === q), n = mine.length, two = n > 2, X = R(x) - S.at[0] + bx + at[q][0], Y = R(y) - S.at[1] + by + at[q][1], rows = n > 1 ? 2 : 1;
      mine.forEach((o, k) => put(o, X + (two ? (k % 2) * (w / 2) : 0), Y + (two ? Math.floor(k / 2) : k) * (h / rows), two ? w / 2 : w, h / rows));
    });
  }
  const put = (q, x, y, w, h) => { if (q.under) { ctx.save(); ctx.globalAlpha *= 0.4; ink(q.under, x + 1, y - 1, w, h, { mid: true }); ctx.restore(); } ink(q.w, x, y, w, h, { mid: true }); };
  function picture(f, now, fr, x, y, old) {
    if (!fr.own) return old ? old(f, now, fr, x, y) : null;
    const m = memo(f), flat = fr.strip === "flat" || (fr.strip === "fall" && fr.i > 4); if (flat) return fr.lying ? 32 : 26; // (on the floor, under whoever walks on it: ground)
    const st = f.leaving ? 0 : state(f), img = SHIFT[fr.strip] && fr.strip !== "entrance" && fr.strip !== "beaten" ? tattered(fr.strip, st) : fr.img, S = STRIPS[fr.strip];
    ctx.fillStyle = "rgba(20, 10, 38, .45)"; ctx.beginPath(); ctx.ellipse(R(x), R(y) - 1, 46, 7, 0, 0, TURN); ctx.fill();
    const thin = m.over ? 0.7 : 1, dt = now - (m.seeAt ?? now); m.see = wantsCalm() ? thin : m.see + Math.max(-dt / 500, Math.min(dt / 500, thin - m.see)); m.seeAt = now;
    ctx.save(); ctx.globalAlpha *= m.see;
    ctx.save(); ctx.globalAlpha *= 0.45; ctx.drawImage(outlineOf(img, S.n), fr.i * (S.w + 2), 0, S.w + 2, S.h + 2, R(x) - S.at[0] - 1, R(y) - S.at[1] - 1, S.w + 2, S.h + 2); ctx.restore();
    cell(fr.lit ? litOf(img, LIT) : img, fr.strip, fr.i, x, y);
    if (f.show && f.show.words) bandWords(f.show.words, fr.strip, fr.i, x, y);
    ctx.restore();
    return fr.strip === "entrance" ? (fr.i > 8 ? 134 : 40) : fr.strip === "beaten" ? 40 : fr.strip === "fall" ? [134, 120, 90, 60, 44][fr.i] : 134;
  }
  /** Dashes with a dark line round them, so they show on papyrus, stone and paper alike. */
  const dashes = (path, now) => { for (const [c, w] of [[INK, 4], [PALE, 2]]) { ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.setLineDash(w > 2 ? [] : [6, 5]); ctx.lineDashOffset = wantsCalm() ? 0 : -now / 60; ctx.beginPath(); path(); ctx.stroke(); ctx.restore(); } };
  function gap(g, now, T) {
    const img = want(file("gap")), i = gapPose(T - g.at, g.until - T, wantsCalm());
    ctx.drawImage(img, i * 80, 0, 80, 80, R(g.x) - 40, R(g.y) - 40, 80, 80);
    if (i < 2 || i > 4) return;
    dashes(() => ctx.arc(R(g.x), R(g.y), g.r - 1, 0, TURN), now); // (all of it that echoes)
    ctx.fillStyle = BROWN; for (let q = 0; q < g.left; q++) ctx.fillRect(R(g.x) - 14, R(g.y) - 3 + q * 9, 28, 2); // (a line for each word it still takes)
  }
  function sheet(f, now) {
    const s = f.show, x = R(f.x), y = R(f.y), st = state(f), d = doing(f, now), m = memo(f), c = s.clean, lift = m.half && m.move === "page_half" && (d.u != null || (d.since != null && d.since < 0.5)) ? liftPose(m.half, d.u, d.since) : null;
    if (!lift) ctx.drawImage(shadeOf(want(file("flat"))), x - STRIPS.flat.at[0] + 3, y - STRIPS.flat.at[1] + 4); // (its shadow on the floor; a half being lifted has its own)
    if (lift && lift.i !== 9 && lift.n < 8) {
      const img = lift.side === "top" ? topFlap(st) : tattered(lift.strip, st); cell(img, lift.strip, lift.i, x, y);
    } else { const lid = d.hit != null && d.hit < 0.18, blink = !wantsCalm() && now % 3600 < 140; cell(tattered("flat", st), "flat", lid || blink ? 1 : 0, x, y); }
    const X = x - STRIPS.flat.at[0], Y = y - STRIPS.flat.at[1], places = sheetPlaces(s.words.length, { clean: c, lift });
    for (const [i, px, py, w, h] of places) {
      const q = s.words[i], back = i % 2 && s.words[i - 1], same = (a, b) => a && b && b.echo && a.w === b.w;
      if (i % 2 && same(back, q) && places.some((p) => p[0] === i - 1)) continue; // (an echo beside its own word: written once, across both)
      put(q, X + px, Y + py, i % 2 === 0 && same(q, s.words[i + 1]) && places.some((p) => p[0] === i + 1) ? w * 2 : w, h);
    }
    if (c && !lift) { // the half it rubbed clean: bare weave, a broken line round it, as a gap
      const l = c.dx > 0 ? x : x - 50, r = c.dx < 0 ? x : x + 68, t = c.dy > 0 ? y : y - 48, b = c.dy < 0 ? y : y + 49;
      dashes(() => ctx.rect(R(l) + 2, R(t) + 2, R(r - l) - 4, R(b - t) - 4), now);
      ctx.fillStyle = BROWN; for (let q = 0; q < c.left; q++) ctx.fillRect(R((l + r) / 2) - 20, R((t + b) / 2) - 13 + q * 9, 40, 2);
    }
  }
  const page = {
    ...base, early: ask, keeps: true, stays: (f) => !ready() && !!base.stays && base.stays(f),
    frame: (f, now) => frame(f, now, null), picture: (f, now, fr, x, y) => picture(f, now, fr, x, y, base.picture),
    wet: (f) => (ready() ? true : base.wet(f)),
    ground(f, now, v) {
      view = v || view; const s = f.show;
      if (!ready()) { if (!f.leaving || base.stays(f)) base.ground(f, now, v); return; }
      memo(f).over = !f.leaving && !lies(f) && !!v && covers(f, v);
      if (!f.leaving) { const T = s.now; for (const q of s.floor) for (const [d, colour] of [[1, INK], [0, "#c7dcd0"]]) ink(q.w, q.x - 34, q.y - 8 + d, 68, 15, { colour, mid: true }); // (with a dark edge: his own floor is as pale as the chalk)
        for (const g of s.gaps) gap(g, now, T); if (lies(f)) { memo(f).down = true; for (const n of ["flap_side", "flap_foot", "fall"]) if (!worn.has(`${n}${state(f)}`)) { tattered(n, state(f)); break; } sheet(f, now); return; } } // (its other strips are worn one a picture, so none is waited for)
      const fr = frame(f, now, null), at = (f.leaving && s.fell) || f; if (fr && (fr.strip === "flat" || (fr.strip === "fall" && fr.i > 4))) cell(fr.img, fr.strip, fr.i, at.x, at.y);
    },
    over(f, now, v) {
      if (!ready()) { base.over(f, now, v); return; }
      const s = f.show, q = s.fresh;
      if (s.fold && s.fold.t < 0.3 && !wantsCalm()) { // the slap: scraps of papyrus thrown up along its edge
        const t = s.fold.t / 0.3, c = s.fold, img = want(file("scraps"));
        for (let i = 0; i < 14; i++) { const u = i / 13 - 0.5, ex = f.x + (c.dx ? (c.dx * PAGE.w) / 2 : u * PAGE.w), ey = f.y + (c.dy ? (c.dy * PAGE.h) / 2 : u * PAGE.h); ctx.save(); ctx.translate(R(ex + c.dx * 22 * t + ((i * 7) % 5) * 3 - 6), R(ey + c.dy * 16 * t - (14 + (i % 3) * 7) * Math.sin(Math.PI * t))); if (i % 2) ctx.scale(-1, 1); if (i % 3 === 0) ctx.scale(1, -1); ctx.drawImage(img, (i % 4) * 16, 0, 16, 16, -8, -8, 16, 16); ctx.restore(); }
      }
      if (!q || !q.w) return; // the word itself, for a moment, large enough to read: letters with a dark edge, over whoever wrote it
      const t = clamp((s.now - q.at) / 0.9), big = q.echo ? 22 : 15, up = wantsCalm() ? 34 : 26 + 16 * t, w = 118, bx = R(q.x - w / 2), by = R(q.y - up - big - 12);
      ctx.save(); ctx.globalAlpha = t < 0.75 ? 1 : 1 - (t - 0.75) / 0.25;
      for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) ink(q.w, bx + ox, by + oy, w, big, { mid: true });
      ink(q.w, bx, by, w, big, { mid: true, colour: q.echo ? GOLD : PALE }); ctx.restore();
    },
    aim: (f) => (lies(f) && ready() ? HEAD : null), // (round his head: over the sheet it would cross the words)
    bar: false,
  };
  /** Today's fight: the same body, no words and no lying down, and his health on a bar as ever. */
  const scroll = { early: ask, keeps: true, frame: (f, now) => frame(f, now, null), picture: (f, now, fr, x, y) => picture(f, now, fr, x, y, null), wet: () => ready(), marks(f, now, v) { if (ready() && !f.leaving) for (const z of v.zones || []) if (z.foe === f.id && z.landed) ART.landed(z, wantsCalm()); }, ground(f, now, v) { view = v || view; ask(); memo(f).over = !f.leaving && !!v && covers(f, v); } };
  return { page, scroll };
}
