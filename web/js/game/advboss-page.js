// BLANK PAGE, the boss you beat by writing on it (prototype "adv_boss_ideas"; the hub's idea, 2026-12-24). It is the Echo
// mines' own mine book (game/WORLD-BIBLE.md 4.9): a map that drew the tunnels, and now rubs them out. The mines once
// echoed the miners' words back to them. So:
//   you write      every card you answer writes that word on it, whatever the answer was marked. The page filling up is its
//                  health bar: SLOTS places, filled as its health goes. At the end it is covered in the player's own words
//   the gaps       where it rubs out, the floor is left blank for a while. Stand in a gap as you write and the mine says
//                  your word back: it is written once more, larger. That fills the gap, and the floor has the word on it.
//                  So: step out of the circle, then back into the gap it left
//   half beaten    it lies down, as wide as a room, and you walk about on it. It lifts the half you are on and slaps it
//                  down, and that half is rubbed clean: a gap like the others, so cross over, then back
//   the same attack twice running writes over the word before it, so it fills the page only half as fast (never not at all)
// Few cards: the same word may be written again and again, and counts the same. No card (a free attack, a burn): a pen
// stroke. No screen code. Drawing: advboss-dress.js. Today's fight stays in advfoes.js (`mines`).
import { HIT_UP, once, pending, row } from "./advmini-kit.js";

/** Every number of the fight that may still move (tools/game_sim/ideas-sim.mjs measures them). */
export const PAGE = {
  hp: 480, atk: 24, def: 22, every: 2,
  slots: 16,                                       // the places for words on it (8 lines of two)
  gapR: 34, gapS: 12, gaps: 3, holds: 2, over: 0.5, // a gap: its size; how long it stays; how many at once; the words it takes; what the same attack twice running counts for
  echo: 2, echoAt: 0.7, plain: 0.6,               // the echo writes this share again, this much later; what a word counts for otherwise
  half: 0.5, layS: 1.1, w: 144, h: 100,            // lying down: from this share of its health; how long it takes; its size on the floor
  foldWarn: 1.7, foldS: 1.2, clean: 4,             // it slaps one half down: its warning; how long it rests after; the words the clean half takes
};
export const PAGE_MOVES = [
  row("page_rub", "Rub Out", "dusk", 46, { kind: "circle", r: 38, at: "target" }, { warn: 1.4, after: "page_rub", text: "It rubs out the floor where you stand. Step out, then back into the gap: what you write there echoes." }),
  row("page_half", "Slap Down", "dusk", 44, { kind: "line", w: PAGE.h, len: PAGE.w / 2 }, { warn: PAGE.foldWarn, after: "page_half", text: "It lifts the half you stand on and slaps it down. Cross to the other half, then write on the one it rubbed clean." }),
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
/** Does (x, y) lie on the page while it is on the floor? */
export const onPage = (f, x, y, pad = 0) => Math.abs(x - f.x) <= PAGE.w / 2 + pad && Math.abs(y - f.y) <= PAGE.h / 2 + pad;
/** Whether (x, y) is on the half it has just rubbed clean. */
export const onClean = (f, s, x, y) => !!(s && s.clean) && onPage(f, x, y) && (s.clean.dx ? (x - f.x) * s.clean.dx : (y - f.y) * s.clean.dy) > 0;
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
    for (let i = -4; i <= 4; i++) for (let j = -3; j <= 3; j++) if (api.canStand(x + (i * PAGE.w) / 8.6, y + (j * PAGE.h) / 6.6)) n++;
    const stone = Math.abs(x - w.x) < PAGE.w / 2 + 22 && y - w.y > -PAGE.h / 2 - 6 && y - w.y < PAGE.h / 2 + 50;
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
      if (onPage(f, me.x, me.y, 30) && s.last !== "page_half") { // the half you are on, left or right, top or foot, whichever you are further into
        const u = (me.x - f.x) / PAGE.w, w = (me.y - f.y) / PAGE.h, side = Math.abs(u) >= Math.abs(w) ? [Math.sign(u) || 1, 0] : [0, Math.sign(w) || 1];
        s.last = "page_half"; api.attack("page_half");
        const z = a.zones.filter((q) => q.foe === f.id && q.move === "page_half" && !q.landed).pop();
        if (z) Object.assign(z, { x: f.x, y: f.y, dx: side[0], dy: side[1], w: (side[0] ? PAGE.h : PAGE.w) - 8, len: (side[0] ? PAGE.w : PAGE.h) / 2 - 4, blocked: false });
        show(f).half = { dx: side[0], dy: side[1] };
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
  } },
};
export const PAGE_AFTER = {
  /** Where it rubbed, the floor is blank for a while. */
  page_rub: { landed({ f, z, api }) {
    const s = mem(f);
    s.gaps.push({ id: z.id, x: z.x, y: z.y + HIT_UP, r: PAGE.gapR, at: api.time, until: api.time + PAGE.gapS, left: PAGE.holds });
    if (s.gaps.length > PAGE.gaps) s.gaps.shift();
  } },
  page_half: { landed({ f, z, api }) {
    const s = mem(f);
    s.fold = { dx: z.dx, dy: z.dy, at: api.time }; s.clean = { dx: z.dx, dy: z.dy, left: PAGE.clean }; f.nextAt = Math.max(f.nextAt, api.time + PAGE.foldS + 0.5);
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
      api.pass(f, e.dmg);
    }
    if (s.echoes.length) s.echoes = s.echoes.filter((e) => !e.done);
    if (v.fresh && T - v.fresh.at > 1) v.fresh = null;
    if (s.fold) { const k = (T - s.fold.at) / PAGE.foldS; v.fold = k < 1 ? { dx: s.fold.dx, dy: s.fold.dy, t: k } : null; if (k >= 1) s.fold = null; }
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
    if (lies && --s.clean.left <= 0) s.clean = null;
    if (g && --g.left <= 0) { v.floor.push({ x: g.x, y: g.y, w: word, at: T }); if (v.floor.length > 8) v.floor.shift(); } // (the floor is back, with the word on it)
    once(s, "toldEcho", () => { if (!a.met.has("blank_page")) api.event({ kind: "say", text: "Your word echoes, and is written twice!", taught: "blank_page" }); });
  },
};
