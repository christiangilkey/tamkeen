// Hints for the bosses (prototype boss_hints; the owner, 2026-12-29: "I also want there to be like clues and hints as what
// to do to defeat the bosses, so that way you're not just totally lost").
//
// One system for every boss, in steps, each only when it is needed:
//   before    a worn picture in the ground on the way to it shows its trick, with one word of the language being learned
//   start     one line on its nature, a question more than an answer
//   steps     1 to 3, plainer each time, only when somebody is stuck: `stuck` counts blows that hardly count, the trick
//             going wrong, health lost and time gone by. Getting it right sets it back to nothing, and twice is "found out"
//   turn      as its second half changes the rule, one line; that half has steps of its own
//   lost      after a defeat, on the end card
// A line comes only at a calm moment (`calmFor`), and buys a moment's quiet: the boss doesn't attack while it is read.
// Pure: no screen code (bosshints-ui.js), no clock of its own (the run's). The texts are English, for t().
// The rows, one for each boss: bosshints-rows.js and bosshints-minis.js.
import { nearStair } from "./advhillstairs.js";
import { arrowTimes } from "./bosshints-arrow.js";
import { PACE, asksOf } from "./advtrick.js";
import { MINI_HINTS } from "./bosshints-minis.js";
import { GUARDIAN_HINTS } from "./bosshints-rows.js";

/** What the meter goes by. A step is due as `stuck` reaches 1. (The hub, 2026-12-29: slower. Step 1 after about 25 s of
 * doing it wrong, the plain answer not before about 90 s; sooner after a defeat.) */
export const STUCK = {
  weak: 1 / 45, wrong: 0.25, health: 0.6, slow: 1 / 75,  // a blow that hardly counts; the trick gone wrong; a whole creature's health; a second without getting it right
  start: 2.4, quiet: 3, sure: 2,                         // before the start line; the quiet a line buys; how often it must go right
  say: 4600,                                             // ms a line stands
};
/** Said in place of the start line from the third try on. */
export const OFFER = "Want the plain answer? Pause, and press Hint.";
/** What each line is kept under in the save (advlore.js FLAGS: `hint-<boss>-<key>`). */
export const KEYS = ["before", "start", "1", "2", "3", "turn", "4", "5", "6", "found", "lost", "lost2", "won"]; // (lost2: beaten by it twice; won: it was beaten, for those the save keeps no other flag of)
export const LEVELS = ["all", "fewer", "off"];
const KEY = "tamkeenBossHints"; // (on this device: all, fewer or off)
export function hintLevel(store = globalThis.localStorage) { try { const v = store.getItem(KEY); return LEVELS.includes(v) ? v : "all"; } catch { return "all"; } }
export function setHintLevel(v, store = globalThis.localStorage) { try { store.setItem(KEY, v); } catch { /* for this run only */ } }

/** A row for each boss: the guardians' and the mini bosses'. */
export const HINTS = { ...GUARDIAN_HINTS, ...MINI_HINTS };
/** Every flag the save may keep of them. */
export const hintFlag = (boss, key) => `hint-${boss}-${key}`;
/** The text kept under `key`. */
export function textOf(boss, key) {
  if (key === "offer") return OFFER;
  if (key === "bounce" || key === "now" || key === "mark") return (asksOf(boss) || {})[key] || "";
  const H = HINTS[boss]; if (!H) return "";
  return (key >= "1" && key <= "3" ? H.steps[key - 1] : key >= "4" && key <= "6" ? H.steps2 && H.steps2[key - 4] : typeof H[key] === "string" ? H[key] : "") || "";
}

/** Nothing of the fight asks for the eyes now: no warning on its way, no card, no shield, not in the air. */
export function calmFor(a, now = a.inst.time) {
  if (a.over || a.seal || a.picking || a.jump || a.finishing || a.inst.quiz || a.inst.aiming) return false;
  if (a.place && a.place.state === "enter") return false;
  return !a.zones.some((z) => !z.landed) && !(now - (a.lastHurt ?? -9) < 0.8);
}

/** One run's hints. `level`: "all", "fewer" (no steps by themselves) or "off"; `has(key)`, `keep(key)`: the save's flags;
 * `beaten`: it has been beaten before (then nothing is said unless somebody is stuck). `say(text, key)`: puts a line up; `tr(text, name)`:
 * in the app's language.
 * While they are on, `a.bossHints` tells the fights to keep their own answers to themselves (advmini-kit.js answer). */
export function newHints(a, boss, { level = "all", has = () => false, keep = () => {}, beaten = false, say = () => {}, tr = (text, name) => text.replace("{0}", name) } = {}) {
  const H = HINTS[boss];
  if (!H) return null;
  const asks = asksOf(boss);
  const quiet = !!asks && (beaten || has("won") || has("found")); // (they know it already: only once they are stuck)
  const P = asks && !quiet ? { ...STUCK, ...PACE } : STUCK; // (whoever is new to it is told sooner: advtrick.js)
  const s = { plain: [0, 0, 0], stuck: 0, step: [0, 0, 0], good: [0, 0, 0], part: 0, at: null, partAt: null, last: null, busy: 0, was: {}, hurtBy: {}, told: new Set(), use: [], shown: [], usedAt: -1, time: a.inst.time };
  a.bossHints = level !== "off";
  beaten = beaten || has("won");
  /** How often it has beaten them, up to twice. */
  const tries = beaten ? 0 : has("lost2") ? 2 : has("lost") ? 1 : 0, rate = tries ? 2 : 1; // (then the meter goes twice as fast)
  const arrow = arrowTimes({ known: beaten });
  /** A card or the shield's card over the fight: nobody is looking at the ground. */
  const covered = () => !!(a.seal || a.picking || a.inst.quiz || a.inst.aiming);
  const awake = () => a.ending ? null : a.foes.find((f) => (H.mini ? f.kind === boss && f.adv && f.adv.mode && f.adv.mode !== "rest" : f.guardian && f.adv) && !f.leave && f.show) || null; // (`adv`: its own memory, there from its own first step on; before that there is nothing to hint at)
  const me = () => a.inst.mine[a.inst.me];
  /** Is `id` this boss, or a part of it (the Nasnas's other half, the Si'lat's bush)? */
  const its = (id, f) => id === f.id || a.foes.some((o) => o.id === id && o.of === f.id);
  const known = () => s.good[s.part] >= (H.sure || STUCK.sure);
  /** The step on now, in this half: 0 (none) to 3. */
  const step = () => s.step[s.part];
  /** Does this half have steps of its own? (The Word Collector's three acts ask for the same ones, about another trick.) */
  const second = () => !!(s.part && H.steps2);
  const words = (key, f) => { const w = (H.text && f && H.text(key, a, f)) || textOf(boss, key); return Array.isArray(w) ? tr(...w) : tr(w); };
  /** It begins nothing new for so many seconds. */
  function wait(f, secs) {
    const T = a.inst.time + secs;
    for (const o of a.foes) if (its(o.id, f)) o.nextAt = Math.max(o.nextAt || 0, T);
    if (f.adv && f.adv.turnAt != null) f.adv.turnAt = Math.max(f.adv.turnAt, T);
  }
  function line(key, f) {
    const T = a.inst.time;
    s.told.add(key); keep(key); s.last = T; s.key = key; s.again = null; s.busy = T + STUCK.say / 1000;
    if (f) { // (nobody has to read and dodge at once)
      wait(f, STUCK.quiet);
      if (H.mini && !(a.popUntil > T)) a.quietUntil = a.popUntil = T + STUCK.quiet; // (they go by clocks of their own: nothing can hurt meanwhile, till the player strikes; advbattle.js endQuiet)
    }
    say(words(key, f), key);
    return key;
  }
  /** The plain line, early in each half (sooner once a blow has bounced off), and again while the trick isn't done. */
  const bounceDue = (T = a.inst.time) => {
    const stuck = s.shutAt != null && T - s.shutAt > 5; // (somebody who knows it, and doesn't get on all the same)
    if (!asks || (known() && !stuck) || T - s.at < 1 || level === "off" || (level !== "all" && !asks.need) || s.at == null) return false;
    const n = s.plain[s.part], shut = s.shutAt != null;
    if (shut && asks.mark && !(T - (s.markAt ?? -99) < PACE.gap)) return true;
    if (n >= PACE.times && !shut) return false;
    if (n) return T - s.last >= PACE.gap && (s.stuck >= 1 || shut);
    return quiet ? s.stuck >= 1 && T - s.partAt >= 25 : (!!s.bounced && !s.part) || T - s.partAt >= PACE.first;
  };
  /** Said once with the boss's own first words, where it has any; then as its third step. */
  function bounce(f) { if (s.shutAt != null && asks.mark) { s.markAt = a.inst.time; s.plain[s.part]++; s.stuck = 0; return line("mark", f); } const n = s.plain[s.part]++; s.stuck = 0; return line(!n && !s.part && asks.bounce ? "bounce" : second() ? "6" : "3", f); }
  /** Is there any line to say, as soon as there is a calm moment? */
  const due = (T, part) => bounceDue() || (!beaten && ((!s.told.has("start") && T - s.at > 0.3 && !part) || (s.turned && H.turn && !s.told.has("turn"))));
  /** One step on: its key, or the last one again. */
  function plainer() { s.stuck = 0; s.step[s.part] = Math.min(3, step() + 1); return String(step() + (second() ? 3 : 0)); }
  return {
    boss, state: s, step, tries, beaten,
    set level(v) { level = v; a.bossHints = v !== "off"; }, get level() { return level; },
    /** Is it awake: is this the fight the hints are for now? */
    get on() { return !!awake(); },
    /** What the run says of itself (the engine's events). */
    hear(events) {
      if (s.foe && s.foe.leave && !s.won) { s.won = true; keep("won"); }
      const f = awake(), T = a.inst.time; if (f) s.foe = f;
      for (const e of events || []) {
        const ms = { "place-tell": 4.4, guardian: STUCK.start, say: 2.6, "place-enter": 1.4, "place-sea": 2.4, wayfarer: 3.6 }[e.kind];
        if (ms) s.busy = Math.max(s.busy, T + ms);
        if (e.kind === "say" && s.key && s.last != null && s.last >= (s.partAt || 0) && T - s.last < 3) s.again = s.key; // (the fight's own line took its place before it was read: once more, after it)
        if (!f) continue;
        if (e.kind === "hit" && e.target === "me" && its(e.foe, f)) {
          const m = me();
          s.hurtBy[e.move] = (s.hurtBy[e.move] || 0) + e.dmg; s.stuck += rate * (e.dmg / Math.max(1, m ? m.max : 100)) * STUCK.health;
        }
        if (e.kind === "foe-weak" && e.foe === f.id) { s.bounced = true; if (e.mark) { s.shutAt ??= T; s.wasShut = true; } }
        if (e.kind === "say") s.ownAt = T;
        if (e.kind === "foe-hit" && its(e.foe, f) && !e.burn && H.weak(f, me(), a)) s.stuck += rate * P.weak;
      }
      if (!f || (a.place && a.place.state === "enter")) return; // (while he still comes in he has nothing to look at yet, and the picture failed)
      let q = 0;
      for (const e of [...(events || []), { kind: "" }]) q += H.after(f, e, s.was, a);
      if (q > 0 || H.open(f, me(), a)) s.again = null; // (it has just worked: what to do isn't said once more)
      if (q > 0) arrow.worked(); else if (q < 0) arrow.wrong();
      if (q > 0) { s.stuck = 0; s.good[s.part]++; if (known() && !s.told.has("found")) { s.told.add("found"); keep("found"); } }
      else if (q < 0) s.stuck += rate * STUCK.wrong;
    },
    /** Each step of the run: is there something to say, and what is to be lit? */
    tick() {
      const T = a.inst.time, h = Math.max(0, Math.min(0.2, T - s.time)); s.time = T;
      const f = awake(); if (!f || a.over) { s.use = s.shown = []; return null; }
      if (s.at == null) s.at = s.partAt = T;
      const part = H.part ? H.part(f) : 0;
      if (part !== s.part) { s.part = part; s.stuck = 0; s.partAt = T; s.turned = true; }
      if (!f.worn && !a.seal && !a.inst.quiz && !(a.place && a.place.state === "enter")) s.stuck += known() ? 0 : rate * h * P.slow;
      // (what is lit and pointed at, and how long: bosshints-arrow.js)
      if (T - s.usedAt > 0.25) { s.usedAt = T; if (asks && (f.worn || H.open(f, me(), a))) s.shutAt = null; s.use = level !== "off" && !f.worn && !f.hidden && me() ? H.use(a, f, me()) : []; }
      const things = H.open(f, me(), a) ? [] : s.use.filter((u) => u.thing), was = arrow.see; arrow.step(h, things.some((u) => !u.still) || (things.length > 0 && was > 0), covered());
      if (!arrow.see) s.shown = []; else if (!was || !(things[0] && things[0].thing === "dry sand")) s.shown = things; // (the nearest dry sand would go along with the player: it stays where it first pointed)
      if (asks && level !== "off") { // (open to attack: said at once, while it is still new)
        const is = !f.worn && (asks.deeds ? s.wasShut && asks.deeds(f) > (f.adv.deeds0 || 0) : H.open(f, me(), a)), was = s.isOpen; if (is && asks.deeds) s.shutAt = null; s.isOpen = is;
        if (is && !was && asks.now && (asks.soft || s.wasShut) && s.good[0] + s.good[1] + s.good[2] < 3 && !(T - (s.ownAt ?? -9) < 1.5)) { s.wasShut = false; s.busy = T + 1.6; say(tr(asks.now), "now"); return "now"; }
      }
      if (level === "off" || (T < s.busy && !(asks && asks.need && bounceDue() && s.last != null && T - s.last > 2.2)) || f.worn || (H.hold ? H.hold(f) : H.open(f, me(), a))) return null;
      const calm = calmFor(a, T); if (!calm && !due(T, part)) return null;
      if (!calm) { if (!a.zones.some((z) => !z.landed)) wait(f, 1); return null; } // (one that attacks again at once leaves no moment for a line: it waits for this one)
      if (s.again) { const k = s.again; s.again = null; if (k === "offer" || k === "turn" || (k === "start" && !part) || (k >= "1" && k <= "6" && !known() && (k > "3") === second())) return line(k, f); }
      if (!beaten && !s.told.has("start") && T - s.at > 0.3 && !part) {
        if (tries && level === "all") { s.told.add("start"); return bounce(f); } // (beaten by it before: what to do, at once)
        if (tries > 1) { s.told.add("start"); s.step = [2, 2, 2]; return line("offer", f); } // (the third try: the next one asked for, or due, is the plain answer)
        
        return line("start", f);
      }
      if (s.turned && H.turn && !s.told.has("turn")) { if (!beaten) return line("turn", f); s.told.add("turn"); }
      return bounceDue() ? bounce(f) : null;
    },
    /** Asked for: one step on. Before the fight, what is told on the way there. */
    ask() {
      const f = awake();
      if (!f) { const key = H.mini || has("before") || s.told.has("before") ? "start" : "before"; s.told.add(key); keep(key); return tr(textOf(boss, key)); }
      if (f.worn) return "";
      const key = plainer(); s.last = a.inst.time; s.told.add(key); keep(key);
      return words(key, f);
    },
    /** Nothing plainer is left to ask for. */
    get plainest() { return step() >= 3; },
    before: () => line("before", null),
    calm: () => a.inst.time >= s.busy && calmFor(a),
    /** A Muffle on the way: the one resting by the road (advworld.js), or one just freed (advcrew.js), has said its own line; then
     * it whispers what it has heard of the boss. True when it is time: once a run, at a calm moment, till the boss has been beaten. */
    rumour(events) {
      const T = a.inst.time;
      if (s.heard == null && !beaten && level !== "off") for (const e of events || []) if (e.kind === "wayfarer" || e.kind === "crew-joined" || e.kind === "crew-home") s.heard = T + (e.kind === "wayfarer" && e.seen ? 0.2 : 3.8);
      if (!s.heard || T < s.heard || T < s.busy || !calmFor(a)) return false;
      s.heard = 0; s.busy = T + 5.2; return true;
    },
    /** For the picture: whether it is open to attack now (the same sign for every boss), and what to light. */
    view() { const f = awake(); return { open: f && !f.hidden && !f.worn && !(a.place && a.place.state === "enter") && level !== "off" && me() && H.open(f, me(), a) ? f.id : null, use: s.shown, see: arrow.see, again: arrow.again, point: asks && s.shown.length && !s.shown[0].still ? { ...s.shown[0], ...(s.shown[0].at || {}) } : null }; },
    /** After a defeat by it: {move: what hurt most, text} or null. */
    lost() {
      const f = awake(); if (!f || level === "off") return null;
      const top = Object.entries(s.hurtBy).sort((p, q) => q[1] - p[1])[0];
      if (!s.lost) { s.lost = true; keep(has("lost") ? "lost2" : "lost"); }
      return { move: top ? top[0] : null, text: words("lost", f) };
    },
  };
}
/** The carved slabs (game-art/adventure/things/slab_<file>.png), its size in art px. A slab's middle lies where clueSpot says. */
export const SLABS = {
  tide_leviathan: ["leviathan", 70, 43], silat: ["silat", 70, 43], ifrit: ["ifrit", 70, 43], marid: ["marid", 70, 43], geode_warden: ["geode", 70, 43], nasnas: ["nasnas", 70, 43],
  mumbler: ["mumbler", 70, 43], static: ["static", 70, 43], blank_page: ["blank_page", 70, 43], stone_witness: ["testigo", 70, 43], word_collector: ["collector", 70, 43],
};
/** Where a map is too tight for a slab, this much room will do: its edge then lies under what stands there. */
const TIGHT = [56, 34];
/** How far below its edge a picture may stand and still reach up over it (a net on its post, a chest). */
const FRONT = 48;
/** Where the worn picture lies: open, dry ground near the way in (`w`), rather on the side `from` comes from, and with as
 * little as can be standing or lying on it. Null where there is no room at all. */
export function clueSpot(a, w, from, wet = () => false, size = [70, 43]) {
  // (first with nothing in front of it, whole or with its edge under something; only then beside what stands before it)
  for (const [room, clear] of [[size, true], [TIGHT, true], [TIGHT, false]]) { const p = spotFor(a, w, from, wet, room, size, clear); if (p) return p; }
  return null;
}
function spotFor(a, w, from, wet, [wide, high], [full, deep], clear) {
  const to = Math.atan2(from.y - w.y, from.x - w.x), T = 16, W = wide / 2, HH = high / 2, ok = (x, y) => a.ground.canStand(a.map, x, y, { type: "stone" }) && !wet(x, y) && !(a.hillStairs && nearStair(a.hillStairs, x, y)); // (nor at a hill's stair)
  const near = (list, px) => (list || []).map((p) => ({ x0: p.x * px, x1: p.x * px + (p.w || 1) * T, y0: p.y * px, y1: p.y * px + (p.h || 1) * T })).filter((p) => Math.abs(p.x0 - w.x) < 440 && Math.abs(p.y0 - w.y) < 440);
  const props = near(a.map.props, T), decals = near(a.map.decals, 1);
  let best = null;
  for (const r of [96, 104, 112, 120, 128, 136, 144, 80, 88, 152, 160, 168, 176, 184, 192, 208, 224, 240, 256, 272, 288, 304, 320, 336, 352]) for (let k = 0; k < 48; k++) {
    const off = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.1309, x = Math.round(w.x + Math.cos(to + off) * r), y = Math.round(w.y + Math.sin(to + off) * r);
    if (x < full || y < deep || x > a.width - full || y > a.height - deep) continue; // (its own size away from the map's edges: the view stops there, and it would lie cut off)
    const before = props.filter((p) => p.x1 > x - full / 2 && p.x0 < x + full / 2 && p.y1 > y && p.y0 < y + deep / 2 + FRONT).length; // (a picture stands up from its foot: one just below hides part of the stone)
    if (clear && (before || a.things.some((t) => Math.abs(t.x - x) < full / 2 + 14 && t.y > y && t.y < y + deep / 2 + FRONT))) continue;
    if (![-1, -0.5, 0, 0.5, 1].flatMap((p) => [-1, -0.33, 0.33, 1].map((q) => [p * W, q * HH])).every(([p, q]) => ok(x + p, y + q))) continue;
    if (y < w.y + 6 && y > w.y - 150 && Math.abs(x - w.x) < 92) continue; // (behind the way in's own picture, which stands up tall and wide)
    if (a.things.some((t) => Math.hypot(t.x - x, t.y - y) < 28 + W) || props.some((p) => p.x1 > x - W && p.x0 < x + W && p.y1 > y - HH && p.y0 < y + HH)) continue;
    const cost = before * 4 + decals.filter((p) => p.x1 > x - W && p.x0 < x + W && p.y1 > y - HH && p.y0 < y + HH).length + Math.abs(off) * 0.5 + Math.abs(r - 104) / 60;
    if (!best || cost < best.cost) best = { x, y, cost };
  }
  return best && { x: best.x, y: best.y };
}
