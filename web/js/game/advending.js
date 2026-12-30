// The run's ending in the Archive (prototype last_ending; Chris, 2026-12-30: "I feel like the ending of fighting the final boss
// is not satisfying enough", "it should be like a cutscene, an animation"). The rules of its first part, which plays in the hall:
//   falls   the last blow, slow: he sinks into his cloak and his book
//   bursts  every jar of the hall bursts, one after the other, and the words stream out: among them the player's own, answered
//           on this run, with what they mean
//   flees   a small old man creeps out of the cloak, the hall stands in the light, he goes
// Then the area ends as it always did, or the way out opens for a run that still has a road. The win is written down before it
// begins (adventure-ui.js), so closing the app loses nothing. A tap goes on to the next part, holding skips it all
// (advending-ui.js). No screen code here; the drawing: advending-draw.js.

/** How long each part lasts, s. `still`: with less movement asked for. */
export const PARTS = [["falls", 3.6], ["bursts", 7], ["flees", 5.4]];
export const MOST_WORDS = 12;
/** In `bursts`: when the first word comes, how far apart they come, and how long one is there; in `flees`: he shows in the hall
 * this long before the light has come, walks this fast (px a second) and from here to there in the lit picture. */
export const WORDS = { from: 0.7, gap: 0.46, lasts: 2.5 };
export const FLEE = { wakes: 1.3, light: 0.7, from: 78, to: 250, speed: 46 };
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

/** Begins it as he falls. `spots`: where jars stand in the hall besides his own three, px. */
export function begin(a, f, events, { spots = [], still = false } = {}) {
  const T = a.inst.time, own = (f.show && f.show.jars) || [], left = own.filter((j) => j.state !== "burst");
  const l = [...left.map((j) => ({ x: j.x, y: j.y, own: j })), ...spots.map((p) => ({ x: p.x, y: p.y }))].sort((p, q) => Math.hypot(p.x - f.x, p.y - f.y) - Math.hypot(q.x - f.x, q.y - f.y)), step = Math.min(0.55, 5.4 / Math.max(1, l.length));
  a.ending = { foe: f.id, part: 0, t: 0, at: T, still, x: f.x, y: f.y, words: flyers(a.run.words), jars: l.map((j, i) => ({ ...j, at: 0.35 + i * step, burst: false })) };
  if (f.show) { f.show.home = []; f.show.got = null; f.show.trick = null; }
  for (const o of a.foes) if (o !== f && !o.leave) { o.leave = 1e-6; o.act = null; }
  a.zones = []; f.leave = 1e-6; f.act = null;
  events.push({ kind: "ending", part: "falls", x: f.x, y: f.y });
  return a.ending;
}
/** One step of it. true once it is over. `leaveS`: how long his fall lasts elsewhere (his strip goes by its share of it). */
export function tick(a, h, events, { leaveS = 1.2, line = "" } = {}) {
  const e = a.ending, f = a.foes.find((o) => o.id === e.foe), name = PARTS[e.part][0];
  e.t += h;
  if (f && f.show) f.show.now = a.inst.time;
  if (f) f.leave = leaveS * (name === "falls" && !e.still ? Math.max(1e-6, 0.76 * clamp01((e.t - 0.5) / 2.4)) : 0.76); // (0.76: his strip has come to its last picture, and he lies there)
  if (name === "bursts") for (const j of e.jars) if (!j.burst && (e.still || e.t >= j.at)) { j.burst = true; if (j.own) { j.own.state = "burst"; j.own.at = a.inst.time; } events.push({ kind: "ending-jar", x: j.x, y: j.y }); if (e.still && e.jars.length > 1) { for (const o of e.jars) { o.burst = true; o.at = 0; if (o.own) { o.own.state = "burst"; o.own.at = a.inst.time - 1; } } break; } }
  if (name === "flees" && !e.said && e.t >= FLEE.wakes + FLEE.light * 0.5) { e.said = true; if (line) events.push({ kind: "say", text: line, x: e.x, y: e.y, flee: true }); }
  if (e.t < PARTS[e.part][1]) return false;
  return next(a, events);
}
/** On to the next part (its time is up, or a tap). true: that was the last one. */
export function next(a, events) {
  const e = a.ending; if (!e) return false;
  if (PARTS[e.part][0] === "bursts") for (const j of e.jars) if (!j.burst) { j.burst = true; j.at = -9; if (j.own) { j.own.state = "burst"; j.own.at = a.inst.time - 1; } } // (tapped on: they are all open)
  if (e.part >= PARTS.length - 1) return true;
  e.part++; e.t = 0; events.push({ kind: "ending", part: PARTS[e.part][0], x: e.x, y: e.y });
  return false;
}
/** What the screen draws. */
export const view = (a) => { const e = a.ending; return { part: PARTS[e.part][0], t: e.t, of: PARTS[e.part][1], still: e.still, x: e.x, y: e.y, jars: e.jars.map((j) => ({ x: j.x, y: j.y, own: !!j.own, since: j.burst ? e.t - j.at : null })), words: e.words, eye: { x: e.x, y: e.y - 28 } }; };
