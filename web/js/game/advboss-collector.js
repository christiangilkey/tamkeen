// THE WORD COLLECTOR, who has collected all the others (prototype "adv_boss_ideas"; the hub's idea, 2026-12-24). He ends a
// run, so he tests the run: three jars stand round his hall, and in each act he opens one. Out of it comes a guardian you
// have ALREADY beaten on this run, and he borrows its one trick, in ink. So:
//   remember it    what beat that guardian beats him: put the pen between you and his bolt, step away from where he listens,
//                  hit him with another attack than the one he wrote down. Nothing new is asked of you
//   a word home    each time you do, a word gets out of his jar and flies home. That word is a piece of his strength, gone
//                  for good, and the first time counts for more. There is no moment to wait for: he goes on fighting
//   the jar bursts at the end of an act, and the words you have answered in this fight come streaming out of it
//   fewer than three beaten: the early acts are his own tricks (a jar to break, his pen to take, the one clear spot)
// It takes the place of calling up his makings: no crowd. No card, no jump. He doesn't fall: he flees, as before (game/
// WORLD-BIBLE.md 4.10). No screen code, and nothing taken from the others' files: a trick here is a short one of its own.
// Drawing: advboss-dress3.js, advboss-dress4.js. Today's fight: advfoes.js `archive`.
import { POOL, inPool } from "./collectorart.js";
import { HIT_UP, away, floorBy, offAxe, once, pending, row } from "./advmini-kit.js";

/** Every number of the fight that may still move (tools/game_sim/ideas-sim.mjs measures them). */
export const TALE = {
  hp: 640, atk: 22, def: 22, every: 1.9,
  plain: 0.55, same: 0.85,                       // what a blow counts for; the same attack twice running
  word: 0.09, first: 0.13,                    // what a word that gets home takes from him (a share of his health); the first of each jar
  acts: [1, 0.66, 0.33], openS: 1.5, again: 2.8, tries: 7, // where each act begins; how long opening a jar takes; how long after a trick the next one; how long one lasts at most
  changeS: 2.7, circle: 66, turn: 0.62, storm: 44, stormEvery: 8.5, // (prototype collector_forms) how long a change of shape takes; how far from the hall's middle the storm goes round, how fast (radians a second), its calm middle, how often it closes in
  claw: { r: 34, min: 62, max: 104 }, // (the final form's two claws: how wide each strikes, how near and how far from its middle)
  ring: 88, pool: 29, off: 40, well: 17, catch: 13, gap: 30, lit: 42, // where the jars stand; the sizes of what the tricks put on the floor
};
export const TALE_MOVES = [
  row("coll_leap", "Borrowed Leap", "tide", 46, { kind: "circle", r: 34, at: "target" }, { warn: 1.45, after: "coll_trick", text: "He comes down in a splash of ink where you stand. Leave the circle, and think who did this before." }),
  row("coll_bolt", "Borrowed Bolt", "spark", 46, { kind: "line", w: 24, len: 210 }, { warn: 1.45, after: "coll_trick", text: "Ink flies down a line at you. Step off it, or remember what stops a bolt." }),
  row("coll_storm", "The Storm Closes", "dusk", 56, { kind: "safe", r: 44 }, { warn: 2.6, text: "Paper, ink and glass fly through the whole hall, but not in the middle of the storm. Get close to him." }),
  row("coll_claws", "Glass Claws", "dusk", 58, { kind: "circle", r: 34, at: "self" }, { warn: 1.6, text: "Two claws of glass rise, one on each side of the storm, and strike the two marked places. Stand between them." }),
  row("coll_dark", "Lights Out", "dusk", 52, { kind: "safe", r: TALE.lit }, { warn: 2.6, after: "coll_trick", text: "The ink rises over the whole hall, but not where a jar still glows. Get into its light." }),
];
export const TALE_ROW = {
  boss: "word_collector", name: "The Word Collector", element: "dusk", hp: TALE.hp, atk: TALE.atk, def: TALE.def, spd: 16, speed: 0.6, size: 128, reach: 180, every: TALE.every, letters: 120, art: "new", collector: true,
  flee: "Words always find their way home... but I collect faster.",
  moves: ["jar_toss", "quill_storm", "ink_tide"], choose: "guardian",
  phases: [
    { at: 1, moves: ["jar_toss", "quill_storm", "ink_tide"], say: "Every word that's lost comes to me in the end." },
    { at: 0.66, moves: ["jar_toss", "quill_storm", "ink_tide"], say: "You'd scatter them again? Then I'll gather faster." },
    { at: 0.33, moves: ["jar_toss", "quill_storm", "ink_tide"], say: "Stay, then. Be one more word on my shelves." },
  ],
  role: "tale", tick: "tale", hurt: "tale", fair: true,
};
const mem = (f) => f.adv || (f.adv = { mode: null, act: -1, at: 0, tricks: [], jars: [], trick: null, words: [], n: 0 });
const show = (f) => f.show || (f.show = { tale: "stands", act: 0, jars: [], trick: null, home: [] });
const angle = (p, q) => Math.atan2(q.y - p.y, q.x - p.x);
const at = ({ a, api }, p, g, r) => floorBy(api, p.x + Math.cos(g) * r, p.y + Math.sin(g) * r, 0, offAxe(a)) || { x: p.x, y: p.y };
/** The zone he has just put down with `id`. */
const fresh = (a, f, id) => a.zones.filter((z) => z.foe === f.id && z.move === id && !z.landed).pop();
/** Starts attack `id` for the trick, once he can. */
const cast = (ctx, t, id) => { const { a, f, api } = ctx; if (t.cast || !api.canAttack() || pending(a, f)) return null; api.attack(id); const z = fresh(a, f, id); if (z) t.cast = z.id; return z || null; };
const same = (a, s) => !!a.myLast && a.myLast.id === s.wrote;

/** The tricks. `boss`: whose (none: his own). `begin(ctx, t, s)` puts things on the floor; `tick(ctx, t, s, T)` each moment,
 * `land(ctx, t, s, z)` as its attack comes down (z.hit: it hit you) and `blow(ctx, t, s)` as you strike him say how it
 * went: "home" (you knew it: a word gets out), "no" (over, nothing), or nothing yet. `works`: he goes on attacking meanwhile. */
export const TRICKS = {
  /** He leaps from ink to ink: stand on dry boards, and he comes down with none under him. */
  tide_leviathan: {
    begin(ctx, t) { // (the drawn pools, `a.roomArt`, are smaller than the painted ones, so there are more: the ink counts where it is seen)
      const { a, me, api } = ctx, g = api.rand() * 6.28, l = [me, ...(a.roomArt ? [[0, 48], [2.1, 48], [4.2, 48], [1, 84], [3.1, 84], [5.2, 84]] : [[0, 74], [2.1, 74], [4.2, 74]]).map(([k, r]) => at(ctx, me, g + k, r))];
      t.pools = l.map((p) => ({ x: p.x, y: p.y, r: a.roomArt ? POOL.rx : TALE.pool, ...(a.roomArt ? POOL : {}) }));
    },
    tick(ctx, t, s, T) { if (T > t.at + 1.3) cast(ctx, t, "coll_leap"); },
    land({ api }, t, s, z) { const y = z.y + HIT_UP; if (api.canStand(z.x, y)) api.moveTo(z.x, y); return t.pools.some((p) => inPool(p, z.x, y)) || z.hit ? "no" : "home"; },
  },
  /** He writes down the attack you used last: with that one you only get it back. Use another. */
  silat: {
    works: true,
    begin({ a }, t, s) { s.wrote = t.wrote = a.myLast ? a.myLast.id : null; t.n = a.myLast ? a.myLast.n : 0; },
    blow({ a }, t, s) { if (!a.myLast || a.myLast.n === t.n) return null; t.n = a.myLast.n; if (!same(a, s)) return "home"; t.back = true; return null; },
    tick(ctx, t) { if (t.back && cast(ctx, t, "coll_bolt")) { t.back = false; t.cast = null; } },
  },
  /** All alight, he walks after you: lead him over a well of cold ink. */
  ifrit: {
    works: true, walks: 1.25,
    begin(ctx, t) { const { f, me } = ctx, g = angle(f, me); t.wells = [0.9, -0.9, 3.1].map((k) => at(ctx, f, g + k, 52)).map((p) => ({ x: p.x, y: p.y })); },
    tick({ f }, t, s, T) { if (T > t.at + 0.7 && t.wells.some((w) => Math.hypot(w.x - f.x, w.y - f.y) < TALE.well)) return "home"; },
  },
  /** He throws a bolt: get one of his standing pens between you and him. */
  marid: {
    begin(ctx, t) { const { f, me } = ctx, g = angle(f, me), r = Math.min(70, Math.max(48, away(f, me) * 0.6)); t.pens = [0.75, -0.75].map((k) => at(ctx, f, g + k, r)).map((p) => ({ x: p.x, y: p.y })); },
    tick(ctx, t, s, T) {
      const { f, me } = ctx; if (T < t.at + 2) return;
      const z = cast(ctx, t, "coll_bolt"); if (!z) return;
      z.len = Math.min(z.len, Math.max(60, away(f, me) + 14)); let best = null;
      for (const p of t.pens) { const u = p.x - z.x, v = p.y - HIT_UP - z.y, along = u * z.dx + v * z.dy; if (along > 14 && along < z.len && Math.abs(u * z.dy - v * z.dx) < TALE.catch && (!best || along < best.along)) best = { p, along }; }
      if (best) { z.len = Math.max(12, best.along - 4); t.caught = best.p; }
    },
    land(ctx, t) { return t.caught ? "home" : "no"; },
  },
  /** The ink rises over everything but the light of two jars. */
  geode_warden: {
    begin(ctx, t) { const { me, api } = ctx, g = api.rand() * 6.28; t.lights = [g, g + 2.6].map((k) => at(ctx, me, k, 58)).map((p) => ({ x: p.x, y: p.y, r: TALE.lit })); },
    tick(ctx, t) { const z = cast(ctx, t, "coll_dark"); if (z) { z.x = t.lights[0].x; z.y = t.lights[0].y - HIT_UP; z.spots = t.lights.map((l) => ({ x: l.x, y: l.y - HIT_UP, r: l.r })); } },
    land({ me }, t, s, z) { return !z.hit && t.lights.some((l) => away(l, me) <= l.r + 4) ? "home" : "no"; },
  },
  /** He keeps the Nasnas's half in a jar, and he sets it down behind you: he comes at it straight through you. Step out from
   * between, and he runs into his own jar. */
  nasnas: {
    begin(ctx, t) { const { f, me } = ctx; t.jarBehind = at(ctx, me, angle(f, me), 58); },
    tick(ctx, t, s, T) {
      const { f, me } = ctx; if (!t.cast) { if (T < t.at + 1) { t.jarBehind = at(ctx, me, angle(f, me), 58); return; } }
      const z = cast(ctx, t, "coll_bolt"); if (!z) return;
      const u = t.jarBehind.x - z.x, v = t.jarBehind.y - HIT_UP - z.y, n = Math.hypot(u, v) || 1; z.dx = u / n; z.dy = v / n; z.len = n;
    },
    land({ api }, t, s, z) { if (z.hit) return "no"; api.moveTo(t.jarBehind.x, t.jarBehind.y); return "home"; },
  },
  /** He rubs out the floor where you stand: step out, then back into the gap, and strike from there. */
  blank_page: {
    works: true,
    begin() {}, tick(ctx, t) { if (!t.gap) cast(ctx, t, "coll_leap"); },
    land(ctx, t, s, z) { t.gap = { x: z.x, y: z.y + HIT_UP, r: TALE.gap }; t.at = ctx.api.time; return null; },
    blow({ me }, t) { return t.gap && me && away(me, t.gap) <= t.gap.r + 3 ? "home" : null; },
  },
  /** He shuts his eyes and listens: strike from anywhere but the place where he last heard you. */
  mumbler: {
    works: true, blind: true,
    begin({ a, me }, t) { t.ear = { x: me.x, y: me.y }; t.n = a.myLast ? a.myLast.n : 0; },
    blow({ a, me }, t) { if (!me || !a.myLast || a.myLast.n === t.n) return null; t.n = a.myLast.n; const ok = away(me, t.ear) > TALE.off; t.ear = { x: me.x, y: me.y }; return ok ? "home" : null; },
  },
  /** His coat is all junk, and it is loose on one side: strike him from there. */
  static: {
    works: true,
    begin({ f, me }, t) { t.side = Math.round((angle(f, me) + Math.PI) / (Math.PI / 2)) * (Math.PI / 2); },
    blow({ f, me, from }, t) { const p = from || me; if (!p) return null; const g = angle(f, p) - t.side; return Math.abs(Math.atan2(Math.sin(g), Math.cos(g))) <= Math.PI / 4 + 0.08 ? "home" : null; },
  },
  // ---- his own, for a run that has beaten fewer than three ----
  /** A full jar set down beside him: break it. */
  own_jar: {
    works: true,
    begin(ctx, t) { const { f, me, api } = ctx, p = at(ctx, f, angle(f, me) + 1, 46), j = api.spawn("collector_jar", p)[0]; if (j) { Object.assign(j, { x: p.x, y: p.y, hp: j.max * 0.4, jarOf: f.id }); t.jar = j.id; } },
    tick({ a }, t) { if (!t.jar) return "no"; const j = a.foes.find((o) => o.id === t.jar); if (!j || j.leave || j.worn) return "home"; },
  },
  /** He throws his pen: it sticks in the floor. Take it. */
  own_pen: {
    tick(ctx, t, s, T) { const { me } = ctx; if (!t.pen) { if (T > t.at + 0.6) cast(ctx, t, "coll_bolt"); return; } if (t.taken || (me && away(me, t.pen) < 17)) return "home"; },
    begin() {},
    land({ api }, t, s, z) { const k = Math.max(40, z.len - 40); t.pen = floorBy(api, z.x + z.dx * k, z.y + HIT_UP + z.dy * k) || { x: z.x + z.dx * 40, y: z.y + z.dy * 40 }; t.at = api.time; t.works = true; return null; },
  },
  /** Every jar opens at once, but for one clear spot. */
  own_flood: {
    begin() {}, tick(ctx, t) { const z = cast(ctx, t, "coll_dark"); if (z) t.lights = [{ x: z.x, y: z.y + HIT_UP, r: z.r }]; },
    land(ctx, t, s, z) { return z.hit ? "no" : "home"; },
  },
};
export const OWN = ["own_jar", "own_pen", "own_flood"];
/** The three tricks of a fight: guardians beaten on this run, picked and ordered by `rand`; his own first where there are
 * too few. */
export function tricksFor(beaten, rand = Math.random) {
  const l = Object.keys(TRICKS).filter((k) => !k.startsWith("own_") && beaten && beaten[k] > 0);
  for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  const got = l.slice(0, 3);
  return [...OWN.slice(0, 3 - got.length), ...got];
}
/** Three jars round the hall. */
function setJars(ctx, s) {
  const { f, a, api } = ctx, from = api.rand() * 6.28, way = a.things.find((t) => t.kind === "waystone");
  for (let k = 0; k < 3; k++) for (let q = 0; q < 24; q++) {
    const g = from + k * 2.094 + ((q % 6) - 2.5) * 0.2, r = TALE.ring * (1 - ((q / 6) | 0) * 0.14), p = floorBy(api, f.home.x + Math.cos(g) * r, f.home.y + Math.sin(g) * r * 0.85, 0, offAxe(a));
    if (!p || s.jars.some((o) => away(o, p) < 50) || (way && Math.hypot(way.x - p.x, way.y - p.y) < 34)) continue;
    s.jars.push({ x: p.x, y: p.y, trick: s.tricks[k], state: "shut", at: api.time }); break;
  }
  while (s.jars.length < 3) s.jars.push({ x: f.home.x + (s.jars.length - 1) * 40, y: f.home.y + 20, trick: s.tricks[s.jars.length], state: "shut", at: api.time });
}
/** A word gets out: it is gone from him, for good. */
function home(ctx, s, t) {
  const { a, f, api } = ctx, v = show(f), T = api.time, j = s.jars[s.act], first = !j.out;
  j.out = (j.out || 0) + 1; s.won = (s.won || 0) + 1;
  v.home.push({ w: s.words[(s.n++) % Math.max(1, s.words.length)] || null, x: j.x, y: j.y - 18, at: T, big: true }); v.got = { at: T, first };
  api.pass(f, Math.min(f.max * (first ? TALE.first : TALE.word), Math.max(0, f.hp - 1))); // (it is you who beats him, not the last word)
  once(s, "told", () => { if (!a.met.has("word_collector")) api.event({ kind: "say", text: "You knew that one. A word flies home!", taught: "word_collector" }); });
}
function finish(ctx, s, how) {
  const { a, f, api } = ctx, t = s.trick; if (!t) return;
  for (const o of a.foes) if (o.id === t.jar && !o.leave) o.leave = 1e-6;
  s.trick = null; s.nextTrick = api.time + TALE.again; show(f).over = { id: t.id, how, at: api.time }; (s.log ||= []).push(`${t.id}:${how}`);
  if (how === "home") home(ctx, s, t);
}

export const TALE_ROLES = {
  tale: { think(ctx) {
    const { a, f, me, d, api } = ctx, s = mem(f), t = s.trick, K = t && TRICKS[t.id];
    if (Math.abs(me.x - f.x) > 2) f.face = me.x < f.x ? -1 : 1;
    if (s.mode !== "fights") return;
    if (a.forms && s.act === 2 && !t) { // (prototype collector_forms: the storm goes round the hall, and now and then it closes in on everything but its own middle)
      if (api.time > (s.stormAt ?? s.at + TALE.changeS + 2.5) && d < 130 && api.canAttack() && !pending(a, f) && api.time < s.nextTrick - 0.4) { api.attack("coll_storm"); const z = fresh(a, f, "coll_storm"); if (z) { z.x = f.x; z.y = f.y - HIT_UP; z.r = TALE.storm; s.stormAt = api.time + TALE.stormEvery; return; } }
      if (!f.act && !pending(a, f)) { const g = angle(f.home, f) + TALE.turn; api.follow(at(ctx, f.home, g, TALE.circle), 1.35); if (d > TALE_ROW.reach || !api.canAttack() || api.time > s.nextTrick - 0.4) return; }
    }
    if (a.forms && s.act === 2 && !t && d < 150 && s.last !== "coll_claws" && api.canAttack() && !pending(a, f) && api.time < s.nextTrick - 0.4) { // (its own attack: one claw where you stand, the other as far on its other side; between them nothing)
      api.attack("coll_claws"); const z = fresh(a, f, "coll_claws");
      if (z) { const off = Math.min(TALE.claw.max, Math.max(TALE.claw.min, Math.abs(me.x - f.x))), y = Math.min(f.y + 40, Math.max(f.y - 24, me.y)) - HIT_UP; Object.assign(z, { x: f.x - off, y, r: TALE.claw.r }); a.zones.push({ ...z, id: ++a.seq, x: f.x + off }); s.last = "coll_claws"; return; }
    }
    const goal = K && K.blind ? t.ear : me, far = Math.hypot(goal.x - f.x, goal.y - f.y);
    if (K && K.walks) { if (far > 14) api.follow({ x: goal.x, y: goal.y }, K.walks); } else if (far > 78 && !(t && !K.works) && !(a.forms && s.act === 2 && !t)) api.follow({ x: goal.x, y: goal.y }, 1);
    if ((t && !(K.works || t.works)) || d > TALE_ROW.reach || !api.canAttack() || pending(a, f)) return;
    if (!t && api.time > s.nextTrick - 0.4) return; // (a trick is due: nothing else is begun)
    if (K && K.blind) { api.attack("coll_leap"); const z = fresh(a, f, "coll_leap"); if (z) { z.x = t.ear.x; z.y = t.ear.y - HIT_UP; z.plain = true; } return; }
    const l = ["jar_toss", "quill_storm", "ink_tide"].filter((m) => m !== s.last && (m !== "ink_tide" || d < 120)); s.last = l[Math.floor(api.rand() * l.length)]; api.attack(s.last);
  } },
};
export const TALE_AFTER = { coll_trick: { landed({ f, z, api }) { const s = mem(f); if (s.trick && !z.plain && s.trick.cast === z.id) s.landed = { z, at: api.time }; } } };
export const TALE_TICK = {
  tale(ctx) {
    const { a, f, me, api } = ctx, s = mem(f), v = show(f), T = api.time;
    v.now = T;
    if (!s.mode) { s.tricks = tricksFor(a.run && a.run.beaten, api.rand); setJars(ctx, s); s.mode = "opens"; s.wn = a.myWord ? a.myWord.n : 0; }
    if (a.myWord && a.myWord.n !== s.wn) { s.wn = a.myWord.n; if (a.myWord.text && !s.words.includes(a.myWord.text)) { s.words.push(a.myWord.text); if (s.words.length > 12) s.words.shift(); } }
    const act = f.hp <= f.max * TALE.acts[2] ? 2 : f.hp <= f.max * TALE.acts[1] ? 1 : 0;
    if (act > s.act && !f.leave && (s.act < 0 || (!f.act && !pending(a, f)))) { // the jar of the act before bursts, and the next is opened
      if (s.trick) finish(ctx, s, "no");
      const old = s.jars[s.act]; if (old) burst(ctx, s, old);
      s.act = s.act < 0 ? 0 : s.act + 1; f.stage = s.act; s.mode = "opens"; s.at = T; s.jars[s.act].state = "open"; s.jars[s.act].at = T; s.openS = a.forms && s.act > 0 ? TALE.changeS : TALE.openS; f.nextAt = T + s.openS + 0.6; s.nextTrick = T + s.openS + 0.2;
      if (a.forms && s.act > 0) { a.zones = a.zones.filter((z) => z.foe !== f.id || z.landed); s.stormAt = null; api.event({ kind: "boss-form", form: s.act, x: f.x, y: f.y }); }
      api.event({ kind: "say", text: TALE_ROW.phases[s.act].say });
    }
    if (s.mode === "opens" && T > s.at + (s.openS || TALE.openS)) s.mode = "fights";
    if (s.landed && T > s.landed.at + 0.1) { const z = s.landed.z, t = s.trick; s.landed = null; const r = t && TRICKS[t.id].land ? TRICKS[t.id].land(ctx, t, s, z) : null; if (r) finish(ctx, s, r); }
    if (s.mode === "fights" && me && !me.fainted && !api.shielded()) {
      if (!s.trick && T > s.nextTrick && !f.act && !pending(a, f)) { const id = s.tricks[s.act], t = (s.trick = { id, at: T, began: T, cast: null }); TRICKS[id].begin(ctx, t, s); f.nextAt = Math.min(f.nextAt, T + 0.5); }
      else if (s.trick) { const t = s.trick, r = TRICKS[t.id].tick ? TRICKS[t.id].tick(ctx, t, s, T) : null; if (r) finish(ctx, s, r); else if (T > t.at + TALE.tries && !s.landed && !pending(a, f)) finish(ctx, s, "no"); }
    }
    v.tale = s.mode; v.act = Math.max(0, s.act); v.t = Math.min(1, (T - s.at) / (s.openS || TALE.openS)); v.jars = s.jars; v.trick = s.trick;
    if (v.home.length && T - v.home[0].at > 2.6) v.home = v.home.filter((w) => T - w.at <= 2.6);
    if (v.over && T - v.over.at > 0.8) v.over = null;
    return s.mode === "opens";
  },
};
/** A jar bursts: everything in it goes home, and its light stays. */
function burst(ctx, s, j) {
  const { f, api } = ctx, v = show(f), T = api.time;
  j.state = "burst"; j.at = T;
  const l = s.words.length ? [...new Set(s.words)].slice(-6) : [null, null, null, null];
  l.forEach((w, i) => v.home.push({ w, x: j.x + ((i % 3) - 1) * 46, y: j.y - 12 - (i % 2) * 17, at: T + i * 0.3 }));
}
export const TALE_HURT = {
  tale(ctx) {
    const { a, f, api } = ctx, s = mem(f), t = s.trick;
    if (!(ctx.dmg > 0) || !s.mode) return;
    const mine = ctx.burn ? null : a.myLast, again = !!mine && (mine.n === s.moveN ? s.again : mine.id === s.move);
    if (mine) { s.move = mine.id; s.moveN = mine.n; s.again = again; }
    ctx.dmg *= TALE.plain * (again ? TALE.same : 1);
    if (t && !ctx.burn && TRICKS[t.id].blow && f.hp > ctx.dmg && TRICKS[t.id].blow(ctx, t, s) === "home") finish(ctx, s, "home");
    if (ctx.dmg >= f.hp) { const j = s.jars[s.act]; if (j && j.state !== "burst") burst(ctx, s, j); if (!a.finish && !a.ends) once(s, "fled", () => api.event({ kind: "say", text: TALE_ROW.flee, x: f.x, y: f.y, flee: true })); }
  },
};
