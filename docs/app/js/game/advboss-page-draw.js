// BLANK PAGE drawn as the papyrus serpent (approved by the owner 2026-12-28; prototype adv_boss_art): a scroll that has
// stood up on its rod, its paper folded into two bands and its torn end grown a head. It takes the place of the `page` row
// of advboss-dress.js (his fight in adv_boss_ideas, advboss-page.js), and of his one old picture in today's fight; till a
// picture is in, or with adv_boss_art off, all is drawn as before. Only pictures: the fight, its times and where it hurts
// are the rules'.
//
//   the words    ink straight on the papyrus, on the two bands while he stands and on the three lanes once he lies down. What he
//                has rubbed out is simply not there: the weave is
//   his state    whole, then frayed, then torn with holes in him, as his health goes
//   lying down   the bands sink to a heap, and the strip uncoils over the floor in three lanes, where the rule has them (PAGE.lanes)
//   beaten       he winds back onto his rod, and the closed scroll stays
// He is never mirrored: facing right he has pictures of his own (`_r`), with the light where it always is. Straight up or
// down he has no bite and no lash: there he rears up, and the ground's own warning shows where, as always. He lies facing left.
import { calm as wantsCalm } from "./daylight-ui.js";
import { outlineOf } from "./advfloorlight.js";
import { onPage, PAGE, rightToLeft } from "./advboss-page.js";
import { artPlayer, BOSS_ART, hides, HIT_GAP, lightAt, litOf } from "./bossart.js";
import { lowOf, lowPose } from "./advstun.js";

const R = Math.round, clamp = (v) => Math.max(0, Math.min(1, v)), DIR = BOSS_ART.page.dir, TURN = Math.PI * 2;
const INK = "#2e222f", PALE = "#ffffff", BROWN = "#855341", GOLD = "#f9c22b", INK32 = 0xff2f222e;
/** One step lighter, as he is struck in the middle of an attack. */
const LIT = { d4ac6a: "fdcbb0", ab947a: "c7dcd0", "966c6c": "ab947a", "855341": "966c6c", "4c3e24": "676633" };
/** Each strip's cell, its pictures, and the pixel of it that stands on his place (lying: the middle lane). */
export const STRIPS = {
  idle: { w: 144, h: 144, at: [64, 139], n: 8 }, attack: { w: 144, h: 144, at: [64, 139], n: 8 }, cast: { w: 144, h: 144, at: [64, 139], n: 6 }, hit: { w: 144, h: 144, at: [64, 139], n: 2 },
  entrance: { w: 144, h: 144, at: [64, 139], n: 15 }, beaten: { w: 144, h: 144, at: [64, 139], n: 15 }, slap: { w: 208, h: 144, at: [128, 139], n: 9 }, 
  idle_r: { w: 144, h: 144, at: [79, 139], n: 8 }, attack_r: { w: 144, h: 144, at: [79, 139], n: 8 }, cast_r: { w: 144, h: 144, at: [79, 139], n: 6 }, hit_r: { w: 144, h: 144, at: [79, 139], n: 2 }, slap_r: { w: 208, h: 144, at: [79, 139], n: 9 },
  glide: { w: 144, h: 144, at: [64, 139], n: 8 }, glide_r: { w: 144, h: 144, at: [79, 139], n: 8 },
  lie_fall: { w: 248, h: 192, at: [150, 166], n: 12 }, lie: { w: 248, h: 152, at: [156, 90], n: 1 }, lie_rest: { w: 248, h: 152, at: [156, 90], n: 8 },
  lie_lift0: { w: 248, h: 152, at: [156, 90], n: 14 }, lie_lift1: { w: 248, h: 152, at: [156, 90], n: 14 }, lie_lift2: { w: 248, h: 152, at: [156, 90], n: 14 },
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
  glide: [[-5, -2], [-4, 0], [0, 2], [4, 3], [5, 2], [4, 0], [0, -2], [-4, -3]].map(([u, l]) => [[u, 0], [l, 0]]),
};
for (const n of ["idle", "attack", "cast", "hit", "glide"]) SHIFT[`${n}_r`] = SHIFT[n].map((at) => at.map((o) => o && [-o[0], o[1]])); // (facing right each picture is the other way round, light and all)
SHIFT.slap_r = SHIFT.slap.map((at) => at.map((o) => o && [64 - o[0], o[1]]));
const facesRight = (strip) => strip.endsWith("_r");
/** How large his words are written, px (a phone shows one for one): never smaller, never one over another. */
export const WORD = 13;
const APART = 9;
/** Written like a page, line after line, each word whole and at one size; with the last line full it goes on at the first,
 * which is rubbed bare for it. `rows`: [{x, y, w}]; `pen`: advboss-dress.js. The same word more than once running from one
 * attack is one word; its echo is one more. Gives [{w, row, x, y, wide}]. */
export function flow(words, rows, pen) {
  let row = 0, out = [], used = 0, last = null;
  for (const q of words) {
    if (last && last.w === q.w && !!last.echo === !!q.echo) continue; last = q;
    const room = rows[row].w, wide = Math.min(pen.wide(q.w, WORD), room);
    if (used && used + APART + wide > room) { row = (row + 1) % rows.length; used = 0; out = out.filter((o) => o.row !== row); }
    const w = pen.fit(q.w, WORD, rows[row].w), long = Math.min(pen.wide(w, WORD), rows[row].w), at = used ? used + APART : 0;
    out.push({ w, row, at, wide: long }); used = at + long;
  }
  return out.map((o) => { const R0 = rows[o.row], first = out.find((p) => p.row === o.row); return { w: o.w, row: o.row, wide: o.wide, y: R0.y, x: rightToLeft(first.w) ? R0.x + R0.w - o.at - o.wide : R0.x + o.at }; });
}
/** The lying strip's lines, from its place: on each lane, clear of its ends and of the neck. */
export const LINES = PAGE.lanes.map((l, i) => ({ x: l.x + (i ? 7 : 14), y: l.y, w: l.w - (i ? 14 : 21) }));
/** The top of the word just written, large for a moment: over whoever wrote it; at the lying strip above all of it, clear of the words there. */
export const freshTop = (f, q, up, big) => Math.min(q.y - up - big - 12, f.show.page === "lies" && onPage(f, q.x, q.y, 80) ? f.y - 52 - big : Infinity);
/** The middle and the top of that word, `w` px long, clear of the small card over your creature (`card` {x, y, w, h, view}, or
 * null): over the card, beside it where the picture ends above it, or under it. */
export const FRESH_UP = [26, 42];
export function freshSpot(f, q, up, big, w, card) {
  const top = freshTop(f, q, up, big), spot = { x: q.x, y: top };
  if (!card) return spot;
  const all = [...FRESH_UP, up].map((u) => freshTop(f, q, u, big)), lo = Math.min(...all), hi = Math.max(...all) + big; // (all of its way up, so it never hops as it rises)
  if (q.x + w / 2 + 3 <= card.x || q.x - w / 2 - 3 >= card.x + card.w || hi + 3 <= card.y || lo - 3 >= card.y + card.h) return spot;
  const over = card.y - big - 6, V = card.view, x = Math.max(V.x + w / 2 + 2, Math.min(V.x + V.w - w / 2 - 2, card.x + card.w / 2));
  if (over >= V.y + 4) return { x, y: over };
  const sides = [card.x - w / 2 - 6, card.x + card.w + w / 2 + 6].filter((c) => c - w / 2 >= V.x && c + w / 2 <= V.x + V.w);
  return sides.length ? { x: sides.sort((a, b) => Math.abs(a - q.x) - Math.abs(b - q.x))[0], y: card.y } : { x, y: card.y + card.h + 4 };
}
/** The words that can be read on the lanes now: not on the one being lifted (`lift`), nor on the one rubbed bare. */
export const laneWords = (s, lift, pen) => flow(s.words, LINES, pen).filter((q) => q.row !== lift && !(s.clean && s.clean.lane === q.row));
/** Lying: where his head is, from the middle lane. */
export const HEAD = { x: -118, y: 12, r: 32 };
/** s each picture shows. */
const TIMES = { bite: [0.15, 0.11, 0.11, 0.13], after: [0.1, 0.24, 0.16], rear: [0.15, 0.11, 0.11, 0.13], slap: [0.15, 0.13], out: [0.09, 0.26, 0.12, 0.12, 0.13, 0.15], lay: [0.24, 0.1, 0.1, 0.11, 0.18, 0.11, 0.11, 0.11, 0.11, 0.11, 0.11], lift: [0, 0.12, 0.12, 0.12, 0.1, 0.1, 0.2], down: [0.07, 0.11, 0.13, 0.13, 0.15] };
const step = (list, t) => { let i = 0; for (; i < list.length && t >= list[i]; i++) t -= list[i]; return i; }; // (list.length: over)
/** How long each attack warns, for the pictures' own pace; with a longer or shorter warning they keep in step with it. */
const WARNS = { page_fold: 1.4, margin_lines: 1, page_rub: 1.4, erase: 1.4, blank_out: 2.4, page_half: 1.7 };
export const LAY_S = 1.5, WAKE_S = 1.6, REST_S = { page_fold: 0.5, margin_lines: 0.87, other: 0.22 };
const RISE = [0.5, 0.12, 0.12, 0.11, 0.11, 0.11, 0.11, 0.11, 0.11, 0.11, 0.13, 0.13, 0.15, 0.22, 0.5];
/** His three states, by the share of his health that is left. */
export const wornAt = (left) => (left > 2 / 3 ? 0 : left > 1 / 3 ? 1 : 2);
/** Which picture he wears standing: {strip, i}. `u`: how much of the warning is over (null: no attack); `since`: s since the
 * attack `move` landed; `aimed`: it goes straight to his left or right; `right`: he faces right; `moving`: he crosses the floor; `hit`: s since he was last seen struck; `ms`: the screen's clock. */
export function serpentPose({ u = null, move = null, since = null, aimed = true, right = false, moving = false, hit = null }, ms, calm = false) {
  const at = (strip, i) => ({ strip: strip + side, i }), t = u == null ? null : u * (WARNS[move] || 1.2), side = right ? "_r" : "", bite = move === "page_fold" && aimed, slap = move === "margin_lines" && aimed;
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
  return moving && !calm ? at("glide", Math.floor(ms / 110) % 8) : at("idle", calm ? 0 : Math.floor(ms / 180) % 8);
}
/** Going down, `t` s since he began: which picture of `lie_fall`. The rule has him lying after PAGE.layS; the last lane settles as he rests. */
export const layPose = (t, calm = false) => (calm ? (t < PAGE.layS / 2 ? 0 : 11) : Math.min(11, step(TIMES.lay, t)));
/** The pixel of `lie_fall`'s picture `i` that stands on his place: his rod as he goes down, the middle lane once he lies. */
export const layAt = (i) => { const k = clamp((i - 4) / 7); return [150 + R(6 * k), 166 - R(36 * k)]; };
/** Lifting a lane: its picture. Up within half a second, then held high till it comes down (picture 8: it lands). `since`: s since. */
export function liftPose(lane, u, since = null, calm = false) {
  if (u != null && u < 1) return { strip: `lie_lift${lane}`, i: calm ? 7 : Math.min(7, Math.max(1, step(TIMES.lift, u * WARNS.page_half))) };
  return { strip: `lie_lift${lane}`, i: since == null || calm ? 13 : 8 + step(TIMES.down, since) };
}
/** Beaten, `t` 0 to 1: from standing he winds himself up; from the floor the strip runs back into a heap first. */
export function beatenPose(t, lay, calm = false) {
  if (calm) return t < 0.5 ? (lay ? { strip: "lie_rest", i: 5 } : { strip: "beaten", i: 1 }) : { strip: "beaten", i: 14 };
  if (!lay) return { strip: "beaten", i: Math.min(14, Math.floor(t * 15)) };
  const k = Math.floor(t * 15); return k < 1 ? { strip: "lie_rest", i: 5 } : k < 8 ? { strip: "lie_fall", i: 11 - k } : { strip: "beaten", i: Math.min(14, k + 1) };
}
/** A gap in the floor: 0 to 2 it opens, 3 it stays, 4 and 5 it closes. */
export const gapPose = (age, rest, calm = false) => (calm ? 3 : age < 0.25 ? Math.max(0, Math.min(2, Math.floor(age * 12))) : rest < 0.6 ? 5 : rest < 1.2 ? 4 : 3);
/** Whether his tall body hides the player, or ground behind him where an attack is about to land. */
export const covers = (f, v) => hides({ x: f.x + 8, y: f.y }, 112, 130, v.me, (v.zones || []).filter((z) => (z.kind === "circle" && z.y < f.y - 14) || ((z.kind === "line" || z.kind === "cone") && z.dy < -0.35)));

/** `base`: today's `page` row, for while a picture is missing; `ink`: its pen. Two rows come back: `page` (his fight) and
 * `scroll` (today's fight, which has no words). */
export function serpentDress({ ctx, want, base, ink, pen }) {
  const file = (n) => `${DIR}${n}.png`, ART = artPlayer({ ctx, want }), live = new Map(), worn = new Map(); let asked = false, ok = false, view = null;
  const ask = () => { if (!asked) { asked = true; for (const n of BOSS_ART.page.files) want(file(n)); } };
  const ready = () => { ask(); return ok || (ok = BOSS_ART.page.files.every((n) => want(file(n)))); };
  const lies = (f) => !!f.show && f.show.page === "lies", falls = (f) => !!f.show && f.show.page === "falls" && f.show.now > 0;
  const memo = (f) => { let m = live.get(f.id); if (!m) { live.set(f.id, (m = { move: null, left: true, landed: null, hitAt: -1e9, hurt: false, wake: null, see: 1, seeAt: null, half: null, down: false, right: false, at: null, movedAt: -1e9, fell: null })); if (live.size > 8) live.delete(live.keys().next().value); } return m; };

  // ----- his wear, laid over each strip once -----
  const dots = (img) => { const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const g = c.getContext("2d"); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height); return { c, g, d, px: new Uint32Array(d.data.buffer), w: c.width, h: c.height }; };
  /** The strip as worn as he is: what is torn away is gone, floor and all behind it shows; the marks move with the bands. */
  function tattered(strip, state) {
    const img = want(file(strip)), key = `${strip}${state}`; if (!state || !img) return img; if (worn.has(key)) return worn.get(key);
    let out = img;
    try {
      const S = STRIPS[strip], a = dots(img), right = facesRight(strip), over = dots(want(file(`wear_${state === 1 ? "frayed" : "torn"}`))), cut = state === 2 ? dots(want(file("wear_torn_cut"))) : null;
      for (let i = 0; i < S.n; i++) for (const [q, y0, y1] of [[0, 0, 83], [1, 83, 144]]) {
        const to = SHIFT[strip][i][q] || (strip === "attack" ? [9, 3] : strip === "attack_r" ? [-9, 3] : null); if (!to) continue;
        for (const wear of [cut, over]) if (wear) for (let y = y0; y < y1; y++) for (let x = 0; x < over.w; x++) {
          const p = wear.px[y * wear.w + x]; if (!p) continue;
          const X = (right ? over.w - 1 - x : x) + to[0], Y = y + to[1]; if (X < 0 || Y < 0 || X >= S.w || Y >= S.h) continue;
          const k = Y * a.w + i * S.w + X; if (wear === cut) a.px[k] = 0; else if (a.px[k] || p === INK32) a.px[k] = p;
        }
      }
      a.g.putImageData(a.d, 0, 0); out = a.c;
    } catch { /* (no reading a canvas here: he stays whole) */ }
    worn.set(key, out); return out;
  }
  let shade = null;
  const shadeOf = (img) => { if (shade) return shade; const S = STRIPS.lie, c = document.createElement("canvas"); c.width = S.w; c.height = S.h; const g = c.getContext("2d"); g.drawImage(img, 0, 0, S.w, S.h, 0, 0, S.w, S.h); g.globalCompositeOperation = "source-in"; g.fillStyle = "rgba(20, 10, 38, .4)"; g.fillRect(0, 0, S.w, S.h); return (shade = c); };
  const state = (f) => wornAt(clamp(f.hp / Math.max(1, f.max)));
  const cell = (img, strip, i, x, y) => { const S = STRIPS[strip], at = strip === "lie_fall" ? layAt(i) : S.at; ctx.drawImage(img, i * S.w, 0, S.w, S.h, R(x) - at[0], R(y) - at[1], S.w, S.h); };

  /** What he is doing now. Asked once a picture, by whoever draws first. */
  function doing(f, now) {
    const m = memo(f), a = f.act, u = a ? a.t / Math.max(0.01, a.warnEnd) : null, calm = wantsCalm();
    if (a && u < 1) {
      if (m.move !== a.move || m.landed != null || m.u > u) { m.aimed = null; m.half = null; }
      if (m.aimed == null) { const z = ((view && view.zones) || []).filter((q) => q.foe === f.id && !q.landed), far = z.sort((p, q) => Math.hypot(q.x - f.x, q.y - f.y) - Math.hypot(p.x - f.x, p.y - f.y))[0], me = view && view.me; const dx = far && far.dx != null ? far.dx : far ? far.x - f.x : me ? me.x - f.x : -1, dy = far && far.dx != null ? far.dy : far ? far.y - f.y : 0; const to = dx / (Math.hypot(dx, dy) || 1); m.aimed = Math.abs(to) > (a.move === "margin_lines" ? 0.8 : 0.45); if (Math.abs(to) > 0.2) m.right = to > 0; } // (the band lies along the floor, the bite falls beside him: only when the attack does)
      if (a.move === "page_half" && f.show && f.show.half) m.half = f.show.half.lane;
      m.move = a.move; m.landed = null; m.u = u;
    } else if (m.move && m.landed == null) m.landed = now;
    const resting = !a && (m.landed == null || now - m.landed > 900), me = view && view.me; if (resting && me && Math.abs(me.x - f.x) > 14) m.right = me.x > f.x; // (he turns to you between attacks, never in one)
    if (m.at && Math.hypot(f.x - m.at.x, f.y - m.at.y) > 0.05) m.movedAt = now; m.at = { x: f.x, y: f.y };
    if (f.hurt && !m.hurt && now - m.hitAt >= HIT_GAP) m.hitAt = now;
    m.hurt = f.hurt;
    return { u: a && u < 1 ? u : null, move: m.move, aimed: m.aimed !== false, right: m.right, moving: now - m.movedAt < 160, since: m.landed == null ? null : (now - m.landed) / 1000, hit: calm ? null : (now - m.hitAt) / 1000 };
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
    if (f.leaving && m.low) return own("beaten", calm ? 14 : Math.min(14, 7 + Math.floor((f.leaveT || 0) * 10)), { going: true }); // (struck as it lay crumpled there: what is left of it rolls up)
    if (f.leaving) return own(...Object.values(beatenPose(f.leaveT || 0, m.down, calm)), { going: true });
    m.down = lies(f); if (!m.down && !falls(f)) m.fell = null; else if (m.fell == null) m.fell = falls(f) ? now : -1e9;
    const lay = layPose((now - m.fell) / 1000, calm); if (falls(f) || (m.down && lay < 11 && !f.act)) return own("lie_fall", lay);
    if (m.down) return own("lie_rest", 0, { lying: true, mid: HEAD.x });
    const low = f.fin && lowOf(f) ? lowPose("blank_page", f.fin, now, calm) : null; m.low = !!(low && f.fin.worn != null); if (low) return own(low.strip, low.i, { low: true });
    const w = waking(f, now); if (w != null) return own("entrance", w);
    const d = doing(f, now), p = serpentPose(d, now, calm); return own(p.strip, p.i, { lit: p.strip !== "hit" && !calm && lightAt((d.hit || 9) * 1000) });
  }
  /** The words on the two bands, moving with them. */
  function bandWords(words, strip, i, x, y) {
    const S = STRIPS[strip], at = SHIFT[strip] && SHIFT[strip][i], right = facesRight(strip); if (!at) return;
    for (const q of flow(words, BANDS.map(([bx, by, w, h]) => ({ x: right ? 144 - bx - w : bx, y: by + h / 2, w })), pen)) if (at[q.row]) pen.write(q.w, R(x) - S.at[0] + q.x + at[q.row][0], R(y) - S.at[1] + q.y + at[q.row][1], WORD);
  }
  const onFloor = (fr) => fr.strip === "lie_rest" || (fr.strip === "lie_fall" && fr.i > 8);
  function picture(f, now, fr, x, y, old) {
    if (!fr.own) return old ? old(f, now, fr, x, y) : null;
    const m = memo(f), flat = onFloor(fr); if (flat) return fr.lying ? 48 : 60; // (on the floor, under whoever walks on it: ground)
    const st = f.leaving ? 0 : state(f), img = SHIFT[fr.strip] && fr.strip !== "entrance" && fr.strip !== "beaten" ? tattered(fr.strip, st) : fr.img, S = STRIPS[fr.strip];
    ctx.fillStyle = "rgba(20, 10, 38, .45)"; ctx.beginPath(); ctx.ellipse(R(x), R(y) - 1, 46, 7, 0, 0, TURN); ctx.fill();
    const thin = m.over ? 0.7 : 1, dt = now - (m.seeAt ?? now); m.see = wantsCalm() ? thin : m.see + Math.max(-dt / 500, Math.min(dt / 500, thin - m.see)); m.seeAt = now;
    ctx.save(); ctx.globalAlpha *= m.see;
    const at = fr.strip === "lie_fall" ? layAt(fr.i) : S.at; ctx.save(); ctx.globalAlpha *= 0.45; ctx.drawImage(outlineOf(img, S.n), fr.i * (S.w + 2), 0, S.w + 2, S.h + 2, R(x) - at[0] - 1, R(y) - at[1] - 1, S.w + 2, S.h + 2); ctx.restore();
    cell(fr.lit ? litOf(img, LIT) : img, fr.strip, fr.i, x, y);
    if (f.show && f.show.words) bandWords(f.show.words, fr.strip, fr.i, x, y);
    ctx.restore();
    return fr.strip === "entrance" ? (fr.i > 8 ? 134 : 40) : fr.strip === "beaten" ? 40 : fr.strip === "lie_fall" ? [134, 120, 104, 90, 60, 60, 110, 134, 134][fr.i] : 134;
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
  /** The strip on the floor, the lane it lifts, its words, and the lane it rubbed bare. */
  function lanes(f, now) { // (the arch of a lifted lane hides the word on the one behind it)
    const s = f.show, x = R(f.x), y = R(f.y), d = doing(f, now), m = memo(f), calm = wantsCalm(), c = s.clean, up = m.half != null && m.move === "page_half" && (d.u != null || (d.since != null && d.since < 0.59)) ? liftPose(m.half, d.u, d.since, calm) : null;
    ctx.drawImage(shadeOf(want(file("lie"))), x - STRIPS.lie.at[0] + 2, y - STRIPS.lie.at[1] + 3); // (its shadow on the floor)
    if (up) cell(want(file(up.strip)), up.strip, up.i, x, y); else cell(want(file("lie_rest")), "lie_rest", d.hit != null && d.hit < 0.18 ? 5 : calm ? 0 : Math.floor(now / 190) % 8, x, y);
    for (const q of laneWords(s, up && up.i > 0 && up.i < 11 ? m.half : -1, pen)) if (!(up && up.i > 3 && up.i < 10 && q.row === m.half - 1)) pen.write(q.w, x + q.x, y + q.y, WORD);
    if (!c || (up && up.i < 11 && c.lane === m.half)) return;
    const l = PAGE.lanes[c.lane]; // bare weave, a broken line round it as round a gap, and a stroke for each word it still takes
    dashes(() => ctx.rect(x + l.x + 1, y + l.y - PAGE.deep / 2 + 0.5, l.w - 2, PAGE.deep - 1), now);
    ctx.fillStyle = BROWN; for (let q = 0; q < c.left; q++) ctx.fillRect(R(x + l.x + l.w / 2) - 12 * c.left + q * 24 + 3, R(y + l.y) - 1, 18, 2);
  }
  /** The words left on the floor: the newest of those that would lie over each other. */
  const floorWords = (list) => list.reduceRight((out, q) => { const w = pen.fit(q.w, WORD, 96), wide = pen.wide(w, WORD), x = q.x - wide / 2; if (out.every((o) => Math.abs(o.y - q.y) >= WORD + 2 || x >= o.x + o.wide + 4 || o.x >= x + wide + 4)) out.push({ w, x, y: q.y, wide }); return out; }, []);
  const page = {
    ...base, early: ask, keeps: true, stays: (f) => !ready() && !!base.stays && base.stays(f),
    frame: (f, now) => frame(f, now, null), picture: (f, now, fr, x, y) => picture(f, now, fr, x, y, base.picture),
    wet: (f) => (ready() ? true : base.wet(f)),
    ground(f, now, v) {
      view = v || view; const s = f.show;
      if (!ready()) { if (!f.leaving || base.stays(f)) base.ground(f, now, v); return; }
      memo(f).over = !f.leaving && !lies(f) && !!v && covers(f, v);
      if (!f.leaving) { const T = s.now; for (const q of floorWords(s.floor)) for (const [d, colour] of [[1, INK], [0, "#c7dcd0"]]) pen.write(q.w, q.x, q.y + d, WORD, colour); // (with a dark edge: his own floor is as pale as the chalk)
        for (const g of s.gaps) gap(g, now, T); if (lies(f) && (frame(f, now, null) || {}).lying) { lanes(f, now); return; } }
      const fr = frame(f, now, null), at = (f.leaving && s.fell) || f; if (fr && onFloor(fr)) cell(fr.img, fr.strip, fr.i, at.x, at.y);
    },
    over(f, now, v) {
      if (!ready()) { base.over(f, now, v); return; }
      const s = f.show, q = s.fresh;
      if (s.fold && s.fold.t < 0.3 && !wantsCalm()) { // the slap: scraps of papyrus thrown up along its edge
        const t = s.fold.t / 0.3, c = s.fold, img = want(file("scraps"));
const l = PAGE.lanes[c.lane]; for (let i = 0; i < 10; i++) { const side = i % 2 ? 1 : -1, ex = f.x + l.x + (l.w * (i + 0.5)) / 10, ey = f.y + l.y + side * 11; ctx.save(); ctx.translate(R(ex + ((i * 7) % 5) * 3 - 6), R(ey + side * 12 * t - (14 + (i % 3) * 7) * Math.sin(Math.PI * t))); if (i % 2) ctx.scale(-1, 1); if (i % 3 === 0) ctx.scale(1, -1); ctx.drawImage(img, (i % 4) * 16, 0, 16, 16, -8, -8, 16, 16); ctx.restore(); }
      }
      if (!q || !q.w) return; // the word itself, for a moment, large enough to read: letters with a dark edge, over whoever wrote it
      const t = clamp((s.now - q.at) / 0.9), big = q.echo ? 22 : 15, up = wantsCalm() ? 34 : 26 + 16 * t, w = 118, at = freshSpot(f, q, up, big, w, v && v.adv && v.adv.cardBox), bx = R(at.x - w / 2), by = R(at.y);
      ctx.save(); ctx.globalAlpha = t < 0.75 ? 1 : 1 - (t - 0.75) / 0.25;
      for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) ink(q.w, bx + ox, by + oy, w, big, { mid: true });
      ink(q.w, bx, by, w, big, { mid: true, colour: q.echo ? GOLD : PALE }); ctx.restore();
    },
    aim: (f) => (lies(f) && ready() ? HEAD : null), // (round his head: over the lanes it would cross the words)
    bar: false,
  };
  /** Today's fight: the same body, no words and no lying down, and his health on a bar as ever. */
  const scroll = { early: ask, keeps: true, frame: (f, now) => frame(f, now, null), picture: (f, now, fr, x, y) => picture(f, now, fr, x, y, null), wet: () => ready(), marks(f, now, v) { if (ready() && !f.leaving) for (const z of v.zones || []) if (z.foe === f.id && z.landed) ART.landed(z, wantsCalm()); }, ground(f, now, v) { view = v || view; ask(); memo(f).over = !f.leaving && !!v && covers(f, v); } };
  return { page, scroll };
}
