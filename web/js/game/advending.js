// The run's ending in the Archive (prototype last_ending; Chris, 2026-12-30: "I feel like the ending of fighting the final boss
// is not satisfying enough", "it should be like a cutscene, an animation"; and of its first version: "it has to match what it
// already was. You can't just fade in a whole new scene"). All of its first part plays in the room of the fight, in one move of the view:
//   falls   the last blow throws him across the room to the window; a moment of quiet; he comes apart, pages rain down
//   bursts  the jars on the shelves crack and burst, one after the other, quicker and quicker, and out of each flies a word the
//           player answered on this run, with what it means; with the last one the fog behind the window tears, and daylight
//           spreads over the floor
//   flees   a small old man kneels where the storm was, takes the one jar that is left, looks back, and goes
// Then the area ends. The win is written down before it begins (adventure-ui.js), so closing the app loses nothing. A tap goes on
// to the next part, holding skips it all (advending-ui.js). No screen code here; the room: advending-room.js; the drawing: advending-draw.js.

/** The parts, and how long each lasts at most, s (the ending's own `lens` say how long it is this time). */
export const PARTS = [["falls", 5.5], ["bursts", 9], ["flees", 7.8]];
export const MOST_WORDS = 12;
/** In `falls`: the blow holds; he flies (px a second, s at least and at most); then quiet; then he comes apart over so long. */
export const BLOW = { holds: 0.14, speed: 420, least: 0.5, most: 1.1, quiet: 0.6, over: 3.4 };
/** When each of the eight pictures of his collapse comes, s: whole a while longer, the pages lose hold, the claws sink, the book falls open and goes dark, and the ink runs off. */
export const COLLAPSE = [0, 0.4, 0.95, 1.5, 2.05, 2.5, 2.85, 3.15];
/** The share of his fall at `t` s of it (his strips go by it, 0.75 at the end). */
export const fallShare = (t) => { let i = 0; while (i < 7 && t >= COLLAPSE[i + 1]) i++; return t <= 0 ? 0 : t >= COLLAPSE[7] + 0.2 ? 0.76 : (0.75 * (i + 0.05)) / 8; };
/** In `bursts`: the first jar, the times between them (from the first to the last); how far apart two words come at least, how
 * long one is there, how long it takes from its jar to where it can be read. After the last jar: how long the fog tears, how long the light spreads. */
export const JARS = { from: 0.3, gaps: [0.62, 0.2], words: 0.4, lasts: 2.5, out: 0.6, tears: 0.7, light: 1.9 };
/** In `flees`: when he takes the jar, looks back, goes, how fast; when the creature is glad. */
export const FLEE = { takes: 1.2, looks: 1.9, says: 2, goes: 3.7, speed: 40, glad: 6.1 };
const clamp01 = (v) => Math.max(0, Math.min(1, v));

/** Is this foe's fall the run's ending? */
export const ends = (a, f) => !!a.ends && a.area === "archive" && !!f && f.boss === "word_collector";
/** Remembers a word the player answered on this run (never whether it was right): {t, m, a}, its text, its meaning, where. */
export function learned(a, word) {
  if (!a.ends || !word || typeof word !== "object") return;
  const line = (s, n) => Array.from(String(s ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim()).slice(0, n).join(""), t = line(word.text, 28), m = line(word.meaning, 32); if (!t) return;
  a.run.words = [...(a.run.words || []).filter((w) => w.t !== t), { t, m, a: a.area }].slice(-RUN_WORDS);
}
export const RUN_WORDS = 40;
/** The run's saved words, checked. */
export const cleanWords = (l) => (Array.isArray(l) ? l.filter((w) => w && typeof w.t === "string" && w.t).slice(-RUN_WORDS).map((w) => ({ t: w.t.slice(0, 40), m: typeof w.m === "string" ? w.m.slice(0, 48) : "", a: /^[a-z_]{2,24}$/.test(w.a) ? w.a : "" })) : []);
/** The ones that fly: as many as fit, short ones first where there are too many, in the order they were answered. */
export function flyers(words, most = MOST_WORDS) {
  const l = (words || []).map((w, i) => ({ ...w, i })); if (l.length <= most) return l;
  return [...l].sort((p, q) => (p.t.length > 14) - (q.t.length > 14) || q.i - p.i).slice(0, most).sort((p, q) => p.i - q.i);
}

/** Begins it as he falls. In the study (`a.study`, advending-room.js) he is thrown to its window; elsewhere he falls where he
 * is, and `spots` are the jars that burst. `stand(x, y)`: can one stand there. */
export function begin(a, f, events, { spots = [], still = false, stand = () => true } = {}) {
  const T = a.inst.time, S = a.study || null, m = a.inst.mine[a.inst.me], own = ((f.show && f.show.jars) || []), at = S ? { x: S.win.x, y: S.win.y + 58 } : { x: f.x, y: f.y };
  const mid = S ? S.win.x : f.x, list = (S ? S.jars : spots.slice(0, 14)).map((p) => ({ x: p.x, y: p.y })).sort((p, q) => Math.abs(q.x - mid) - Math.abs(p.x - mid) || p.y - q.y), n = list.length, [g0, g1] = JARS.gaps;
  let t = JARS.from; const jars = list.map((p, i) => { const j = { ...p, at: t, burst: false }; t += g0 + (g1 - g0) * (n > 1 ? i / (n - 1) : 0); return j; }), last = n ? jars[n - 1].at : JARS.from;
  let w = 0; const words = flyers(a.run.words).map((q, i) => { const j = jars[i % Math.max(1, n)], from = j || { x: at.x, y: at.y - 20, at: 0 }; w = Math.max(w + (i ? JARS.words : 0), from.at); return { ...q, at: w, x: from.x, y: from.y }; });
  const fly = still ? 0 : S ? Math.min(BLOW.most, Math.max(BLOW.least, Math.hypot(at.x - f.x, at.y - f.y) / BLOW.speed)) : 0, apart = still ? 0.2 : BLOW.holds + fly + BLOW.quiet;
  const side = [-62, 62, -46].map((dx) => ({ x: at.x + dx, y: at.y + 8 })).find((p) => stand(p.x, p.y)) || { x: m.x, y: m.y };
  a.ending = { foe: f.id, part: 0, t: 0, at: T, still, x: at.x, y: at.y, from: { x: f.x, y: f.y }, fly, apart, words, jars, torn: 0, sun: 0, tears: last + 0.35, room: !!S,
    lens: [apart + BLOW.over + 0.1, Math.max(last + 0.35 + JARS.tears + JARS.light, (words.length ? words[words.length - 1].at : 0) + JARS.lasts), 7.8], me: { from: { x: m.x, y: m.y }, to: S ? side : { x: m.x, y: m.y } }, eye0: { x: m.x, y: m.y }, dark: a.hazard && a.hazard.bright ? { ...a.hazard.bright } : null };
  if (S) for (const j of own) if (Math.abs(j.x - at.x) < 84 && Math.abs(j.y - at.y) < 34) j.pushed = { x: at.x + (j.x < at.x ? -1 : 1) * 98, y: j.y }; // (what is left of the great jars there is swept aside as he lands)
  for (const j of own) if (j.state !== "burst") { j.state = "burst"; j.at = T; }
  if (f.show) { f.show.home = []; f.show.got = null; f.show.trick = null; }
  for (const o of a.foes) if (o !== f && !o.leave) { o.leave = 1e-6; o.act = null; }
  a.zones = []; f.leave = 1e-6; f.act = null;
  events.push({ kind: "ending", part: "falls", x: f.x, y: f.y });
  return a.ending;
}
const ease = (k) => k * k * (3 - 2 * k);
/** One step of it. true once it is over. `leaveS`: how long his fall lasts elsewhere (his strip goes by its share of it).
 * `brighten`: sets how dark the room is. */
export function tick(a, h, events, { leaveS = 1.2, line = "", brighten = null } = {}) {
  const e = a.ending, f = a.foes.find((o) => o.id === e.foe), name = PARTS[e.part][0], m = a.inst.mine[a.inst.me], was = e.t;
  e.t += h; const at = (t) => was < t && e.t >= t;
  if (f) {
    const k = name !== "falls" || !e.fly ? 1 : clamp01((e.t - BLOW.holds) / e.fly), u = 1 - (1 - k) ** 2; f.x = e.from.x + (e.x - e.from.x) * u; f.y = e.from.y + (e.y - e.from.y) * u;
    if (f.show) { f.show.now = a.inst.time; if (k >= 1) for (const j of f.show.jars || []) if (j.pushed) { Object.assign(j, j.pushed); j.pushed = null; } }
    if (k >= 1 && !e.landed) { e.landed = true; if (e.fly) events.push({ kind: "ending-lands", x: e.x, y: e.y }); }
    f.leave = leaveS * (name === "falls" && !e.still ? Math.max(1e-6, fallShare(e.t - e.apart)) : 0.76); // (0.76: his strip has come to its last picture, and he lies there)
  }
  if (name === "falls" && at(e.apart)) events.push({ kind: "ending-apart", x: e.x, y: e.y });
  { const { from, to } = e.me, walk = Math.max(0.6, Math.hypot(to.x - from.x, to.y - from.y) / 110), k = name !== "falls" || e.still ? 1 : clamp01((e.t - BLOW.holds - 0.35) / Math.min(walk, e.lens[0] - 1)), x = from.x + (to.x - from.x) * k, y = from.y + (to.y - from.y) * k; Object.assign(m, { x, y, vx: 0, vy: 0, speed: k > 0 && k < 1 ? 80 : 0, face: k >= 1 ? (to.x > e.x ? -1 : 1) : to.x >= from.x ? 1 : -1 }); } // (your creature comes up to him)
  if (name === "bursts") {
    for (const j of e.jars) if (!j.burst && (e.still || e.t >= j.at)) { j.burst = true; events.push({ kind: "ending-jar", x: j.x, y: j.y }); if (e.still) { for (const o of e.jars) { o.burst = true; o.at = 0; } break; } }
    if (at(e.tears)) events.push({ kind: "ending-light", x: e.x, y: e.y });
    e.torn = Math.max(e.torn, e.still ? 1 : clamp01((e.t - e.tears) / JARS.tears)); e.sun = Math.max(e.sun, e.still ? clamp01(e.t / 1.5) : ease(clamp01((e.t - e.tears - 0.25) / JARS.light)));
  }
  if (name === "flees") { e.torn = 1; e.sun = 1; if (at(FLEE.says) && line) events.push({ kind: "say", text: line, x: e.x, y: e.y, flee: true }); if (at(FLEE.glad)) events.push({ kind: "home-glad" }); }
  if (brighten && e.dark && e.sun !== e.lit) { e.lit = e.sun; brighten({ see: e.dark.see + 420 * e.sun, veil: Math.max(0.02, e.dark.veil * (1 - e.sun)) }); }
  if (e.t < e.lens[e.part]) return false;
  return next(a, events);
}
/** On to the next part (its time is up, or a tap). true: that was the last one. */
export function next(a, events) {
  const e = a.ending; if (!e) return false;
  if (PARTS[e.part][0] === "bursts") for (const j of e.jars) if (!j.burst) { j.burst = true; j.at = -9; } // (tapped on: they are all open)
  if (e.part >= PARTS.length - 1) return true;
  e.part++; e.t = 0; events.push({ kind: "ending", part: PARTS[e.part][0], x: e.x, y: e.y });
  return false;
}
/** How high the creature jumps for gladness now, px. */
export const gladAt = (e) => { const t = e.t - FLEE.glad; return PARTS[e.part][0] !== "flees" || e.still || t < 0 || t > 1.6 ? 0 : Math.abs(Math.sin((t / 0.4) * Math.PI)) * 7; };
/** The small old man, `t` s into `flees`: `x` from where the storm was, and what he does. */
export const manAt = (t) => ({ x: Math.max(0, t - FLEE.goes) * FLEE.speed, does: t < FLEE.takes ? "kneels" : t < FLEE.looks ? "takes" : t < FLEE.goes ? "looks" : "goes" });
/** The middle of the picture: from the creature to the window in one move, as he flies (with less movement: at once). */
export function eyeOf(e) {
  // (livebattle-ui.js moveCamera puts the middle of the picture 24 px above the spot it is given)
  const to = e.room ? { x: e.x, y: e.y - 45 } : { x: e.x, y: e.y - 28 }; if (e.part > 0 || e.still) return to;
  const k = ease(clamp01((e.t - BLOW.holds) / Math.max(0.9, e.fly * 1.15))); return { x: e.eye0.x + (to.x - e.eye0.x) * k, y: e.eye0.y + (to.y - e.eye0.y) * k };
}
/** What the screen draws. */
export const view = (a) => {
  const e = a.ending, part = PARTS[e.part][0], done = part === "flees", since = (j) => (j.burst ? (done ? 9 : e.t - j.at) : null);
  return { part, t: e.t, of: e.lens[e.part], still: e.still, x: e.x, y: e.y, from: e.from, fly: e.fly, apart: e.apart, torn: e.torn, sun: e.sun, tears: e.tears, room: e.room, jars: e.jars.map((j) => ({ x: j.x, y: j.y, since: since(j), left: part === "bursts" && !j.burst && !e.still ? j.at - e.t : null })), words: e.words,
    last: e.room && (part === "bursts" || (done && e.t < FLEE.takes + 0.3)) ? { x: e.x + 13, y: e.y + 4 } : null, eye: eyeOf(e) };
};
