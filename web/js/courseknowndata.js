// The rules of "Known" in Basics (prototype "course_known"; the screens: components/courseknown.js), with no page code,
// so the tests run them without a browser: the check before a whole unit is marked known.

export const QUIZ_SIZE = 20;      // the most words a unit's check asks
export const PASS_SHARE = 0.8;    // the share it needs right to mark the whole unit known
export const QUIZ_SECONDS = 8;    // to pick each meaning, as a spot check (game/spotcheck.js CHECK_SECONDS)

/** Shuffled copy (`rand`: for the tests). */
function shuffled(list, rand) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
const same = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();

/**
 * A unit's check: up to QUIZ_SIZE of its words not known yet (`known`: their numbers), in a random order, each with its
 * meaning and three others from the course (`pool`: its words), all different. [{w, options, answer}]; words without
 * a meaning, or without three other meanings to set beside it, are left out.
 */
export function quizFor(unitWords, known, pool, rand = Math.random) {
  const meanings = [];
  for (const w of pool || []) { const m = String(w.meaning || "").trim(); if (m && !meanings.some((x) => same(x, m))) meanings.push(m); }
  const out = [];
  for (const w of shuffled((unitWords || []).filter((x) => !known.has(x.n)), rand)) {
    if (out.length >= QUIZ_SIZE) break;
    const own = String(w.meaning || "").trim();
    if (!own) continue;
    const others = shuffled(meanings.filter((m) => !same(m, own)), rand).slice(0, 3);
    if (others.length < 3) continue;
    const answer = Math.floor(rand() * 4);
    const options = [...others];
    options.splice(answer, 0, own);
    out.push({ w, options, answer });
  }
  return out;
}

/** Enough right to mark the unit known: PASS_SHARE of the questions at least. */
export const passed = (right, total) => total > 0 && right / total >= PASS_SHARE - 1e-9;
/** How many right PASS_SHARE of `total` is. */
export const needed = (total) => Math.ceil(total * PASS_SHARE - 1e-9);

