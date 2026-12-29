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
// Texts for the other bosses: the notes file boss-hints.md. A row here must be true of the fight's own code, whatever moves
// the player has; tests/js/bosshints.test.mjs plays the two fights and checks.
import { wetAt } from "./advboss-tide.js";

/** What the meter goes by. A step is due as `stuck` reaches 1. */
export const STUCK = {
  weak: 1 / 14, wrong: 0.4, health: 1.3, slow: 1 / 45,   // a blow that hardly counts; the trick gone wrong; a whole creature's health; a second without getting it right
  gap: 12, start: 2.4, quiet: 3, sure: 2,                // seconds between two steps at least; before the start line; the quiet a line buys; how often it must go right
  say: 4600,                                             // ms a line stands
};
/** What each line is kept under in the save (advlore.js FLAGS: `hint-<boss>-<key>`). */
export const KEYS = ["before", "start", "1", "2", "3", "turn", "4", "5", "6", "found", "lost"];
export const LEVELS = ["all", "fewer", "off"];
const KEY = "tamkeenBossHints"; // (on this device: all, fewer or off)
export function hintLevel(store = globalThis.localStorage) { try { const v = store.getItem(KEY); return LEVELS.includes(v) ? v : "all"; } catch { return "all"; } }
export function setHintLevel(v, store = globalThis.localStorage) { try { store.setItem(KEY, v); } catch { /* for this run only */ } }

export const HINTS = {
  tide_leviathan: {
    name: "The Tide leviathan", word: "sand", picture: "fish",
    before: "A worn picture: a great fish on dry sand. It can't move.",
    start: "The sea carries it. What is it without the water?",
    steps: ["In the water it feels less of every blow.", "It leaps at the spot where you stand. Which ground would hurt it?", "Stand on dry sand. When the circle shows, step out. Then strike!"],
    turn: "The sea is coming in. Look for dry sand!",
    steps2: ["Where it crashed, the sea takes the sand for a while.", "It still leaps at you. Find another dry patch.", "Stand on a dry patch. When the circle shows, step out. Then strike!"],
    lost: "In the water it is strong. Next time, let it leap at you on dry sand, and step out of the circle.",
    found: "Stranded on dry sand, it can't fight back.",
    part: (f) => (f.adv && f.adv.act2 ? 1 : 0),
    open: (f) => f.show.tide === "dry",
    weak: (f) => f.show.tide === "swim",
    /** Its leap came down in the water, at home: wrong. A blow while it lies on the sand: right, once each time it lies there. */
    after(f, e, was) {
      if (e.kind === "zone" && e.move === "lev_leap") return f.adv && f.adv.mode === "swim" ? -1 : 0;
      if (e.kind === "foe-hit" && e.foe === f.id && f.show.tide === "dry" && was.lay !== f.adv.at) { was.lay = f.adv.at; return 1; }
      return 0;
    },
    /** The dry ground nearest to somebody standing in the water. */
    use(a, f, m) {
      const s = f.adv, dry = (x, y) => !wetAt(a, s, x, y);
      if (!s || !s.set || !m || f.show.tide !== "swim" || dry(m.x, m.y)) return [];
      for (let r = 16; r <= 150; r += 10) for (let k = 0; k < 16; k++) {
        const x = m.x + Math.cos(k * 0.3927) * r, y = m.y + Math.sin(k * 0.3927) * r;
        if (![[0, 0], [14, 0], [-14, 0], [0, 12], [0, -12]].every(([p, q]) => dry(x + p, y + q) && a.ground.canStand(a.map, x + p, y + q, { type: m.type, species: m.species }))) continue;
        return [{ x: Math.round(x), y: Math.round(y), r: 20 }];
      }
      return [];
    },
  },
  geode_warden: {
    name: "The Geode warden", word: "light", picture: "ring",
    before: "A worn picture: someone small, safe in a ring of light. The rest is dark.",
    start: "Its shell is hard. But look what falls from it.",
    steps: ["Each crystal that falls leaves a light on the floor.", "When its shell opens, the dark comes out. It stops at the lights.", "Its shell opens: get into a light! If the dark finds nobody, the shell cracks."],
    turn: "Now it wants to put your lights out.",
    steps2: ["It curls up round a light to put it out.", "Curled up, it can be knocked off the light.", "It curls round a light: hit it twice! The light stays, and its shell cracks."],
    lost: "Its dark covers the floor. Next time, get into a light when its shell opens.",
    found: "Its dark stops at the lights. If it finds nobody, the shell cracks.",
    part: (f) => (f.adv && f.adv.act2 ? 1 : 0),
    open: (f) => f.show.geode === "curls",
    weak: (f) => !!f.adv && f.adv.off < 3 && f.show.geode !== "curls",
    after(f, e, was) { // (its shell cracks by two as the dark finds nobody, by one as it is knocked off a light)
      if (e.kind === "hit" && e.target === "me" && e.move === "geode_dark") return -1;
      const c = f.show.crack; if (c && c.at !== was.crack) { was.crack = c.at; return 1; }
      return 0;
    },
    /** The lights that lie there: as the dark comes the nearest one, as it curls up the one it is on. */
    use(a, f, m) {
      const s = f.adv, all = s ? s.lights : [];
      if (!m || !all.length) return [];
      if (f.show.geode === "curls" && s.after) return [{ x: s.after.x, y: s.after.y, r: 30 }];
      if (!a.zones.some((z) => z.foe === f.id && z.move === "geode_dark" && !z.landed)) return [];
      const l = all.filter((q) => !q.going).sort((p, q) => Math.hypot(p.x - m.x, p.y - m.y) - Math.hypot(q.x - m.x, q.y - m.y))[0];
      return l ? [{ x: l.x, y: l.y, r: 28 }] : [];
    },
  },
};
/** Every flag the save may keep of them. */
export const hintFlag = (boss, key) => `hint-${boss}-${key}`;
/** The text kept under `key`. */
export function textOf(boss, key) {
  const H = HINTS[boss]; if (!H) return "";
  return key >= "1" && key <= "3" ? H.steps[key - 1] : key >= "4" && key <= "6" ? H.steps2[key - 4] : typeof H[key] === "string" ? H[key] : "";
}

/** Nothing of the fight asks for the eyes now: no warning on its way, no card, no shield, not in the air. */
export function calmFor(a, now = a.inst.time) {
  if (a.over || a.seal || a.picking || a.jump || a.finishing || a.inst.quiz || a.inst.aiming) return false;
  if (a.place && a.place.state === "enter") return false;
  return !a.zones.some((z) => !z.landed) && !(now - (a.lastHurt ?? -9) < 0.8);
}

/** One run's hints. `level`: "all", "fewer" (no steps by themselves) or "off"; `has(key)`, `keep(key)`: the save's flags;
 * `beaten`: it has been beaten before (then nothing is said unless somebody is stuck). `say(text, key)`: puts a line up. */
export function newHints(a, boss, { level = "all", has = () => false, keep = () => {}, beaten = false, say = () => {} } = {}) {
  const H = HINTS[boss];
  if (!H) return null;
  const s = { stuck: 0, step: [0, 0], good: [0, 0], part: 0, at: null, last: null, busy: 0, was: {}, hurtBy: {}, told: new Set(), use: [], usedAt: -1, time: a.inst.time };
  const boss1 = () => a.foes.find((f) => f.guardian && !f.leave && f.show && !f.hidden) || null;
  const awake = () => a.foes.find((f) => f.guardian && !f.leave && f.show) || null;
  const known = () => s.good[s.part] >= STUCK.sure;
  /** The step on now, in this half: 0 (none) to 3. */
  const step = () => s.step[s.part];
  function line(key, f) {
    const T = a.inst.time;
    s.told.add(key); keep(key); s.last = T; s.key = key; s.again = null; s.busy = T + STUCK.say / 1000;
    if (f) f.nextAt = Math.max(f.nextAt || 0, T + STUCK.quiet); // (nobody has to read and dodge at once)
    say(textOf(boss, key), key);
    return key;
  }
  /** The next plainer step (asked for in the pause window, or due): its key, or the last one again. */
  function next(f = null) {
    s.stuck = 0;
    s.step[s.part] = Math.min(3, step() + 1);
    return line(String(step() + (s.part ? 3 : 0)), f);
  }
  return {
    boss, state: s, step,
    set level(v) { level = v; }, get level() { return level; },
    /** What the run says of itself (the engine's events). */
    hear(events) {
      const f = awake(), T = a.inst.time;
      for (const e of events || []) {
        const ms = { "place-tell": 4.4, guardian: STUCK.start, say: 2.6, "place-enter": 1.4, "place-sea": 2.4 }[e.kind];
        if (ms) s.busy = Math.max(s.busy, T + ms);
        if (e.kind === "say" && s.key && s.last != null && T - s.last < 3) s.again = s.key; // (the fight's own line took its place before it was read: once more, after it)
        if (!f) continue;
        if (e.kind === "hit" && e.target === "me" && e.foe === f.id) {
          const m = a.inst.mine[a.inst.me];
          s.hurtBy[e.move] = (s.hurtBy[e.move] || 0) + e.dmg; s.stuck += (e.dmg / Math.max(1, m ? m.max : 100)) * STUCK.health;
        }
        if (e.kind === "foe-hit" && e.foe === f.id && H.weak(f)) s.stuck += STUCK.weak;
      }
      if (!f) return;
      let q = 0;
      for (const e of [...(events || []), { kind: "" }]) q += H.after(f, e, s.was);
      if (q > 0) { s.stuck = 0; s.good[s.part]++; if (known() && !s.told.has("found")) { s.told.add("found"); keep("found"); } }
      else if (q < 0) s.stuck += STUCK.wrong;
    },
    /** Each step of the run: is there something to say, and what is to be lit? */
    tick() {
      const T = a.inst.time, h = Math.max(0, Math.min(0.2, T - s.time)); s.time = T;
      const f = awake(); if (!f || a.over) { s.use = []; return null; }
      if (s.at == null) s.at = T;
      const part = H.part(f);
      if (part !== s.part) { s.part = part; s.stuck = 0; s.turned = true; }
      if (!f.worn && !a.seal && !a.inst.quiz && !(a.place && a.place.state === "enter")) s.stuck += known() ? 0 : h * STUCK.slow;
      // (lit: only once a hint has been needed, and until it has been found out)
      if (T - s.usedAt > 0.25) { s.usedAt = T; s.use = level !== "off" && step() > 0 && !known() && !f.worn && !f.hidden ? H.use(a, f, a.inst.mine[a.inst.me]) : []; }
      if (level === "off" || T < s.busy || f.worn || H.open(f) || !calmFor(a, T)) return null;
      if (s.again) { const k = s.again; s.again = null; if (k === "turn" || (k === "start" && !part) || (k >= "1" && k <= "6" && !known() && (k > "3") === !!part)) return line(k, f); }
      if (!beaten && !s.told.has("start") && T - s.at > 0.3 && !part) return line("start", f);
      if (s.turned && !s.told.has("turn")) { if (!beaten) return line("turn", f); s.told.add("turn"); }
      if (level !== "all" || known() || step() >= 3 || s.stuck < 1 || (s.last != null && T - s.last < STUCK.gap)) return null;
      return next(f);
    },
    /** Asked for: one step on. Before the fight, what is told on the way there. */
    ask() {
      const f = awake();
      if (!f) { const key = has("before") || s.told.has("before") ? "start" : "before"; s.told.add(key); keep(key); return textOf(boss, key); }
      if (f.worn) return "";
      s.stuck = 0; s.step[s.part] = Math.min(3, step() + 1); s.last = a.inst.time;
      const key = String(step() + (s.part ? 3 : 0)); s.told.add(key); keep(key);
      return textOf(boss, key);
    },
    /** Nothing plainer is left to ask for. */
    get plainest() { return step() >= 3; },
    before: () => line("before", null),
    calm: () => a.inst.time >= s.busy && calmFor(a),
    /** For the picture: whether it is open to attack now (the same sign for every boss), and what to light. */
    view() { const f = boss1(); return { open: f && !f.worn && level !== "off" && H.open(f) ? f.id : null, use: s.use }; },
    /** After a defeat by it: {move: what hurt most, text} or null. */
    lost() {
      const f = awake(); if (!f || level === "off") return null;
      const top = Object.entries(s.hurtBy).sort((p, q) => q[1] - p[1])[0]; keep("lost");
      return { move: top ? top[0] : null, text: H.lost };
    },
  };
}
/** Where the worn picture lies: open, dry ground near the way in (`w`), rather on the side `from` comes from, and with as
 * little as can be standing or lying on it. Null where there is no room at all. */
export function clueSpot(a, w, from, wet = () => false) {
  const to = Math.atan2(from.y - w.y, from.x - w.x), T = 16, ok = (x, y) => a.ground.canStand(a.map, x, y, { type: "stone" }) && !wet(x, y);
  const near = (list, px) => (list || []).map((p) => ({ x0: p.x * px, x1: p.x * px + (p.w || 1) * T, y0: p.y * px, y1: p.y * px + (p.h || 1) * T })).filter((p) => Math.abs(p.x0 - w.x) < 320 && Math.abs(p.y0 - w.y) < 320);
  const props = near(a.map.props, T), decals = near(a.map.decals, 1);
  let best = null;
  for (const r of [96, 112, 128, 144, 80, 160, 176, 192]) for (let k = 0; k < 24; k++) {
    const off = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.2618, x = Math.round(w.x + Math.cos(to + off) * r), y = Math.round(w.y + Math.sin(to + off) * r);
    if (![[0, 0], [20, 0], [-20, 0], [0, 12], [0, -12], [20, 12], [-20, -12], [20, -12], [-20, 12]].every(([p, q]) => ok(x + p, y + q))) continue;
    if (y < w.y + 6 && y > w.y - 150 && Math.abs(x - w.x) < 92) continue; // (behind the way in's own picture, which stands up tall and wide)
    if (a.things.some((t) => Math.hypot(t.x - x, t.y - y) < 48) || props.some((p) => p.x1 > x - 20 && p.x0 < x + 20 && p.y1 > y - 12 && p.y0 < y + 12)) continue;
    // (a picture stands up from its foot: one just below would hide part of the stone)
    const cost = props.filter((p) => p.x1 > x - 20 && p.x0 < x + 20 && p.y1 > y && p.y0 < y + 48).length * 4 + decals.filter((p) => p.x1 > x - 18 && p.x0 < x + 18 && p.y1 > y - 10 && p.y0 < y + 10).length + Math.abs(off) * 0.5 + Math.abs(r - 104) / 60;
    if (!best || cost < best.cost) best = { x, y, cost };
  }
  return best && { x: best.x, y: best.y };
}
