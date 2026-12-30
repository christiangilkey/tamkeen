// BLANK PAGE, the boss you beat by writing on it (prototype "adv_boss_ideas"; the hub's idea, 2026-12-24). It is the Echo
// mines' own mine book (game/WORLD-BIBLE.md 4.9): a map that drew the tunnels, and now rubs them out. The mines once
// echoed the miners' words back to them. So:
//   you write      every card you answer writes that word on it, whatever the answer was marked. The page filling up is its
//                  health bar: SLOTS places, filled as its health goes. At the end it is covered in the player's own words
//   the gaps       where it rubs out, the floor is left blank for a while. Stand in a gap as you write and the mine says
//                  your word back: it is written once more, larger. That fills the gap, and the floor has the word on it.
//                  So: step out of the circle, then back into the gap it left
//   half beaten    it lies down, one strip folded into three lanes, and you walk about on it. It lifts the lane you are on
//                  and slaps it down, and that lane is rubbed clean: a gap like the others, so step off it, then back
//   the same attack twice running writes over the word before it, so it fills the page only half as fast (never not at all)
// Few cards: the same word may be written again and again, and counts the same. No card (a free attack, a burn): a pen
// stroke. No screen code. Drawing: advboss-dress.js. Today's fight stays in advfoes.js (`mines`).
import { HIT_UP, once, pending, row } from "./advmini-kit.js";
import { SHOW, showing, toShow } from "./bossshows.js";

const HIT_R = 5; // (crowdbattle.js HIT_R: how far round a creature's middle it is hit)
/** Every number of the fight that may still move (tools/game_sim/ideas-sim.mjs measures them). */
export const PAGE = {
  hp: 480, atk: 24, def: 22, every: 2,
  slots: 16,                                       // the places for words on it (8 lines of two)
  gapR: 34, gapS: 12, gaps: 3, holds: 2, over: 0.5, // a gap: its size; how long it stays; how many at once; the words it takes; what the same attack twice running counts for
  echo: 2, echoAt: 0.7, plain: 0.6,               // the echo writes this share again, this much later; what a word counts for otherwise
  half: 0.5, layS: 1.1,                            // lying down: from this share of its health; how long it takes
  lanes: [{ x: -78, w: 126, y: -31 }, { x: -54, w: 108, y: 0 }, { x: -66, w: 128, y: 31 }], deep: 25, // the three lanes of the strip, from its place: left end, length, middle; how deep each is
  foldWarn: 1.7, foldS: 1.2, clean: 4, edge: 3,    // it slaps one lane down: its warning; how long it rests after; the words the clean lane takes; how far beside it still counts as on it
};
export const PAGE_MOVES = [
  row("page_rub", "Rub Out", "dusk", 46, { kind: "circle", r: 38, at: "target" }, { warn: 1.4, after: "page_rub", text: "It rubs out the floor where you stand. Step out, then back into the gap: what you write there echoes." }),
  row("page_half", "Slap Down", "dusk", 44, { kind: "line", w: PAGE.deep - 2 * HIT_R, len: PAGE.lanes[1].w - 2 * HIT_R }, { warn: PAGE.foldWarn, after: "page_half", text: "It lifts the fold you stand on and slaps it down. Step onto another fold, then write on the one it rubbed clean." }),
];
export const PAGE_ROW = {
  boss: "blank_page", name: "Blank Page", element: "dusk", hp: PAGE.hp, atk: PAGE.atk, def: PAGE.def, spd: 16, speed: 0.6, size: 96, reach: 190, every: PAGE.every, letters: 60,
  moves: ["page_rub", "margin_lines", "page_fold"], choose: "guardian", phases: [{ at: 1, moves: ["page_rub", "margin_lines", "page_fold"] }],
  role: "page", tick: "page", hurt: "page", fair: true,
};

/** A word as it can be written on a page: one line, no tags or line breaks, and no longer than a line can hold. `word`: its
 * text, or the word itself as the cards hand it over (review.js onAnswer: {text, ...}). */
export function inkOf(word) {
  const s = String((word && typeof word === "object" ? word.text : word) ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  if (!s) return null;
  const chars = Array.from(s);
  return chars.length > 28 ? `${chars.slice(0, 27).join("").trim()}…` : s;
}
/** Which way it is written: right to left for Arabic, Hebrew, Persian and their kin. */
export const rightToLeft = (s) => /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/.test(s || "");

const mem = (f) => f.adv || (f.adv = { mode: "stands", at: 0, gaps: [], echoes: [], last: null });
const show = (f) => f.show || (f.show = { page: "stands", t: 0, words: [], gaps: [], floor: [], fold: null, fresh: null });
const LEFT = Math.min(...PAGE.lanes.map((l) => l.x)), RIGHT = Math.max(...PAGE.lanes.map((l) => l.x + l.w)), HALF = PAGE.lanes[2].y + PAGE.deep / 2;
/** Does (x, y) lie on the strip or between its lanes while it is on the floor? */
export const onPage = (f, x, y, pad = 0) => x - f.x >= LEFT - pad && x - f.x <= RIGHT + pad && Math.abs(y - f.y) <= HALF + pad;
/** The lane (x, y) is on, or the nearest one: 0 (beside its head) to 2 (on the rod). */
export const laneAt = (f, y) => PAGE.lanes.reduce((b, l, i) => (Math.abs(y - f.y - l.y) < Math.abs(y - f.y - PAGE.lanes[b].y) ? i : b), 0);
/** Whether (x, y) is on lane `i`. */
export const onLane = (f, i, x, y, pad = 0) => { const l = PAGE.lanes[i]; return x - f.x >= l.x - pad && x - f.x <= l.x + l.w + pad && Math.abs(y - f.y - l.y) <= PAGE.deep / 2 + pad; };
/** Whether (x, y) is on the lane it has just rubbed clean. */
export const onClean = (f, s, x, y) => !!(s && s.clean) && onLane(f, s.clean.lane, x, y, PAGE.edge);
// what must be seen, round his place: him lying, head, arrow and rod; a lane with its arch. And round the player's feet
const SEEN = { body: [-156, 88, -68, 60], lane: (l) => [l.x - 8, l.x + l.w + 8, l.y - 44, l.y + 20], me: [-30, 30, -46, 26] };
/** The camera while he lies: `win` {x, y}, its top left as it follows the player, moved just far enough that all of him is in
 * the picture too. Where both don't fit, the lane with the warning comes before his head, and the player before everything;
 * from someone walking away it lets go little by little. `size` {w, h}: of the picture. Gives {x, y}. */
export function leanTo(f, me, win, size) {
  const s = f.show, on = !s || f.leaving ? 0 : s.page === "lies" ? 1 : s.page === "falls" ? s.t : 0;
  if (!on) return win;
  const ax = [[size.w, f.x, me.x], [size.h, f.y, me.y]], out = [win.x, win.y], cut = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const box = (b, at) => ax.map((q, i) => [q[at] + b[i * 2], q[at] + b[i * 2 + 1]]), who = box(SEEN.me, 2);
  const pull = (b, share) => b.forEach(([lo, hi], i) => { if (hi - lo <= ax[i][0]) out[i] += (cut(out[i], hi - ax[i][0], lo) - out[i]) * share; });
  const hold = (b) => Math.min(...b.map(([lo, hi], i) => cut(1 - (Math.max(hi, who[i][1]) - Math.min(lo, who[i][0]) - ax[i][0]) / 120, 0, 1)));
  const body = box(SEEN.body, 1); pull(body, on * hold(body));
  if (f.act && f.act.move === "page_half" && s.half) { const lane = box(SEEN.lane(PAGE.lanes[s.half.lane]), 1); pull(lane, hold(lane)); }
  pull(who, 1);
  return { x: out[0], y: out[1] };
}
/** Where lane `i` hurts as it comes down: the rule adds a creature's own width all round, so with feet on the lane one is hit, with feet beside it one is not. */
export const laneZone = (f, i) => { const l = PAGE.lanes[i]; return { x: f.x + l.x + HIT_R, y: f.y + l.y - HIT_UP, dx: 1, dy: 0, w: PAGE.deep - 2 * HIT_R, len: l.w - 2 * HIT_R, blocked: false }; };
/** The gap someone stands in. */
export const gapAt = (s, x, y) => ((s && s.gaps) || []).find((g) => Math.hypot(g.x - x, g.y - y) <= g.r) || null;
/** The words fill as many places as its health has gone: the newest word takes the new ones (an echo takes more). */
function fill(f, hpLeft, word, echo) {
  const v = show(f), want = Math.min(PAGE.slots, Math.ceil((1 - Math.max(0, hpLeft) / f.max) * PAGE.slots - 1e-6));
  while (v.words.length < want) v.words.push({ w: word, echo });
}
/** Open floor wide enough for it to lie on, near where it stands: as few rocks through it as can be, never over the Waystone. */
function roomFor({ f, me, api }) {
  let best = null; const w = f.home;
  for (let k = 0; k < 150; k++) {
    const r = 14 * Math.sqrt(k), g = k * 2.4, x = f.x + Math.cos(g) * r, y = f.y + Math.sin(g) * r; let n = 0;
    if (!api.canStand(x, y)) continue;
    for (let i = -4; i <= 4; i++) for (let j = -3; j <= 3; j++) if (api.canStand(x - 8 + i * 17, y + j * 15)) n++;
    const stone = Math.abs(x - 8 - w.x) < 94 && y - w.y > -56 && y - w.y < 100;
    const score = (n / 63) * 1.6 - r / 420 - (stone ? 0.6 : 0) - (api.blocked(me.x, me.y - HIT_UP, x, y - HIT_UP) ? 0.5 : 0);
    if (!best || score > best.score) best = { x, y, score };
  }
  return best || { x: f.x, y: f.y };
}

export const PAGE_ROLES = {
  page: { think(ctx) {
    const { a, f, me, d, api } = ctx, s = mem(f);
    if (s.mode === "lies") {
      if (!api.canAttack() || pending(a, f)) return;
      if (onPage(f, me.x, me.y, 110) && s.last !== "page_half") { // the lane you are on, or the nearest; settled now, however you move
        const lane = laneAt(f, me.y);
        s.last = "page_half"; api.attack("page_half");
        const z = a.zones.filter((q) => q.foe === f.id && q.move === "page_half" && !q.landed).pop();
        if (z) Object.assign(z, laneZone(f, lane), { lane });
        show(f).half = { lane };
        return;
      }
      s.last = "margin_lines"; api.attack("margin_lines");
      return;
    }
    if (Math.abs(me.x - f.x) > 2) f.face = me.x < f.x ? -1 : 1;
    if (d > 92) api.follow({ x: me.x, y: me.y }, 1);
    if (d > PAGE_ROW.reach || !api.canAttack() || pending(a, f)) return;
    // it rubs out the floor every other time; between, ruled lines or a fold
    const rest = ["margin_lines", "page_fold"], id = s.last !== "page_rub" ? "page_rub" : rest[(s.n = (s.n || 0) + 1) % 2];
    s.last = id; api.attack(id);
    if (id === "page_rub" && toShow(a, s)) showing(a, f, s, SHOW.rubS);
  } },
};
export const PAGE_AFTER = {
  /** Where it rubbed, the floor is blank for a while. */
  page_rub: { landed({ f, z, api }) {
    const s = mem(f);
    s.gaps.push({ id: z.id, x: z.x, y: z.y + HIT_UP, r: PAGE.gapR, at: api.time, until: api.time + (z.shows ? SHOW.gapS : PAGE.gapS), left: PAGE.holds, ...(z.shows ? { waits: true } : {}) });
    if (s.gaps.length > PAGE.gaps) s.gaps.splice(s.gaps.findIndex((g) => !g.waits), 1);
  } },
  page_half: { landed({ f, z, api }) {
    const s = mem(f);
    s.fold = { lane: z.lane, at: api.time }; s.clean = { lane: z.lane, left: PAGE.clean }; f.nextAt = Math.max(f.nextAt, api.time + PAGE.foldS + 0.5);
  } },
};
export const PAGE_TICK = {
  page(ctx) {
    const { a, f, api } = ctx, s = mem(f), fresh = !f.show, v = show(f), T = api.time;
    if (fresh) v.came = T; // (only for the drawing: he unrolls as he wakes; in his own place he has by now)
    v.now = T; v.gaps = s.gaps; v.clean = s.clean || null; v.share = 1 - f.hp / f.max;
    if (s.gaps.some((g) => T > g.until || g.left <= 0)) s.gaps = s.gaps.filter((g) => T <= g.until && g.left > 0);
    for (const e of s.echoes) if (T >= e.at) { // the mine says it back, and it is written again
      e.done = true;
      v.fresh = { w: e.w, at: T, x: e.x, y: e.y, echo: true };
      fill(f, f.hp - e.dmg, e.w, true);
      api.pass(f, e.dmg, true);
    }
    if (s.echoes.length) s.echoes = s.echoes.filter((e) => !e.done);
    if (v.fresh && T - v.fresh.at > 1) v.fresh = null;
    if (s.fold) { const k = (T - s.fold.at) / PAGE.foldS; v.fold = k < 1 ? { lane: s.fold.lane, t: k } : null; if (k >= 1) s.fold = null; }
    if (f.leave) return false;
    if (s.mode === "stands" && f.hp <= f.max * PAGE.half && !f.act && !pending(a, f) && !api.shielded()) {
      s.mode = "falls"; s.at = T; s.from = { x: f.x, y: f.y }; s.to = roomFor(ctx); s.gaps = [];
    }
    if (s.mode === "falls") { // it sways, and lies down over the floor
      const k = Math.min(1, (T - s.at) / PAGE.layS);
      v.page = "falls"; v.t = k;
      api.teleport(s.from.x + (s.to.x - s.from.x) * k, s.from.y + (s.to.y - s.from.y) * k);
      if (k < 1) return true;
      s.mode = "lies"; f.nextAt = T + 1.4;
    }
    v.page = s.mode;
    return false;
  },
};
export const PAGE_HURT = {
  page(ctx) {
    const { a, f, me, api } = ctx, s = mem(f), v = show(f), T = api.time;
    if (!(ctx.dmg > 0)) return;
    const mine = ctx.burn ? null : a.myWord, word = mine && mine.n !== s.wrote && mine.text ? mine.text : null; // (each answered card writes once; a second bolt of the same attack is a stroke of the pen)
    if (mine) s.wrote = mine.n;
    const g = !ctx.burn && me && s.mode === "stands" ? gapAt(s, me.x, me.y) : null, lies = !ctx.burn && me && s.mode === "lies" && onClean(f, s, me.x, me.y);
    const move = !ctx.burn && a.myLast ? a.myLast.id : null, over = !!move && move === s.move && !!mine && mine.n !== s.wroteOn;
    if (mine) { s.move = move; if (over || s.wroteOn !== mine.n) s.over = over; s.wroteOn = mine.n; }
    ctx.dmg *= PAGE.plain * (s.over && !ctx.burn ? PAGE.over : 1);
    if (s.over && word && v.words.length) v.words[v.words.length - 1] = { w: word, under: v.words[v.words.length - 1].w }; // (on top of the last one)
    if (!ctx.burn) v.fresh = { w: word, at: T, x: me ? me.x : f.x, y: me ? me.y : f.y, echo: false };
    fill(f, f.hp - ctx.dmg, word, false);
    if (!(g || lies) || f.hp <= ctx.dmg) return;
    s.echoes.push({ at: T + PAGE.echoAt, dmg: ctx.dmg * PAGE.echo, w: word, x: me.x, y: me.y });
    if (g && g.waits) { g.waits = false; g.until = T + PAGE.gapS; }
    if (lies && --s.clean.left <= 0) s.clean = null;
    if (g && --g.left <= 0) { v.floor.push({ x: g.x, y: g.y, w: word, at: T }); if (v.floor.length > 8) v.floor.shift(); } // (the floor is back, with the word on it)
    once(s, "toldEcho", () => { if (!a.met.has("blank_page")) api.event({ kind: "say", text: "Your word echoes, and is written twice!", taught: "blank_page" }); });
  },
};
