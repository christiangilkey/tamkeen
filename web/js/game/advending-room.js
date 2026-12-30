// The Word Collector's study, furnished for the run's ending (prototype last_ending; Chris, 2026-12-30: "it has to match what it
// already was"): two cases of word jars and, between them, a tall window black with violet fog. They stand in the back wall from
// the start of the fight; in the ending the jars burst where they stand and the fog behind the glass tears. The room's plan:
// bossplaces.js secret_study. Violet is what is trapped, teal what is free. Rules and drawing; the light on the floor: advending-draw.js.
const DIR = "adventure/ending/";
/** PixelLab's pictures (2026-12-30). `n` pictures in a row; `at` the foot. */
export const STUDY = {
  window: { file: `${DIR}study_window.png`, w: 48, h: 96, n: 5, at: [23, 96] },  // fog, three of it tearing, daylight
  case: { file: `${DIR}study_jar_case.png`, w: 48, h: 64, n: 2, at: [24, 64] },  // before, and with bits of glass on its boards
  jar: { file: `${DIR}word_jar_small.png`, w: 16, h: 20, n: 4, at: [8, 18] },    // whole, cracked, bursting, bits: the two on the floor
  tiny: { file: `${DIR}word_jar_tiny.png`, w: 16, h: 20, n: 4, at: [8, 18] },    // the same, small enough for the boards
};
export const STUDY_ART = Object.values(STUDY).map((s) => s.file);
/** Where jars stand on a case, from its left upper corner: on its two empty boards. */
export const PLACES = [12, 24, 36].flatMap((x) => [31, 44].map((y) => [x, y]));
const T = 16, R = Math.round;

/** Puts them into the study of `a`, in place of three of its bookshelves (whose ground stays as solid as it was). */
export function furnish(a) {
  const shelves = (a.map.props || []).filter((p) => p.id === "study_shelf").sort((p, q) => p.x - q.x); if (a.study || shelves.length < 5) return a.study || null;
  const [, left, mid, right] = shelves, foot = (p) => ({ x: (p.x + (p.w || 3) / 2) * T, y: (p.y + 1) * T }), gone = [left, mid, right];
  for (const k of ["props", "advProps"]) if (a.map[k]) a.map[k] = a.map[k].filter((p) => !gone.some((q) => q === p || (q.id === p.id && q.x === p.x && q.y === p.y)));
  const win = foot(mid), cases = [foot(left), foot(right)], jars = [];
  for (const c of cases) for (const [x, y] of PLACES) jars.push({ x: c.x - 24 + x, y: c.y - 64 + y, foot: c.y + 0.2 });
  for (const side of [-1, 1]) jars.push({ x: win.x + side * 32, y: win.y + 3, foot: win.y + 3, big: true }); // (two on the floor beside the window)
  return (a.study = { win, cases, jars });
}
/** What of it stands in the picture: for the pictures that are drawn by their place. `e`: the ending playing now, or null. */
export function studyThings(study, e, put) {
  const open = (j) => (e ? e.jars.find((q) => q.x === j.x && q.y === j.y) : null), torn = e ? e.torn : 0;
  put(study.win.y, 11, { kind: "study_window", x: study.win.x, y: study.win.y, k: torn });
  for (const c of study.cases) put(c.y, 11, { kind: "study_case", x: c.x, y: c.y, empty: !!e && study.jars.every((j) => { const q = open(j); return Math.abs(j.x - c.x) > 24 || (q && q.since != null); }) });
  for (const j of study.jars) { const q = open(j); put(j.foot + 0.1, 11, { kind: "study_jar", x: j.x, y: j.y, since: q ? q.since : null, left: q ? q.left : null, big: j.big }); }
  if (e && e.last) put(e.last.y, 11, { kind: "study_jar", x: e.last.x, y: e.last.y, since: null, left: null });
}
/** Which picture a small jar wears: `left`: s until it bursts, `since`: s after. */
export const jarCell = (since, left) => (since == null ? (left != null && left < 0.45 ? 1 : 0) : since < 0.22 ? 2 : 3);
export function studyThing(g, t, want) {
  const S = t.kind === "study_window" ? STUDY.window : t.kind === "study_case" ? STUDY.case : t.kind === "study_jar" ? (t.big ? STUDY.jar : STUDY.tiny) : null; if (!S) return false;
  const img = want(S.file), i = S === STUDY.window ? Math.min(4, Math.floor(t.k * 4.99)) : S === STUDY.case ? (t.empty ? 1 : 0) : jarCell(t.since, t.left); if (!img) return true;
  const shake = t.kind === "study_jar" && i === 1 ? (Math.floor(t.left * 24) % 2 ? 1 : 0) : 0;
  g.drawImage(img, i * S.w, 0, S.w, S.h, R(t.x) - S.at[0] + shake, R(t.y) - S.at[1], S.w, S.h); return true;
}
