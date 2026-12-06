// "Back to the start of the sentence" (the player's and the Netflix extension's ⏮ button).
//
// Goes to the start of the line being heard. Pressed again within a moment of that start, it goes
// to the line before, like a music player's "previous" button, so repeated presses walk back.

/** Seconds after a line's start within which the button goes to the line before instead. */
export const AGAIN_WITHIN = 1;

/**
 * @param {ArrayLike<number>} starts the lines' start times, in seconds, in order
 * @param {number} t the time now, in seconds
 * @returns {number} the time to go to
 */
export function sentenceStart(starts, t) {
  let lo = 0, hi = starts.length - 1, hit = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (starts[mid] <= t + 0.05) { hit = mid; lo = mid + 1; } else hi = mid - 1;
  }
  if (hit < 0) return 0;
  if (t - starts[hit] < AGAIN_WITHIN && hit > 0) return starts[hit - 1];
  return starts[hit];
}

// The players' back and forward buttons, the arrow keys and the phone's skip buttons step by line where there are
// lines (the owner, 2026-11-30: "back one would go to the line that was shown previously, and forward one would show
// the next line"). Media with no lines keeps the 5-second skip.

/** Seconds into a line after which Back goes to its start first; sooner than that, to the line before. */
export const RESTART_AFTER = 1.5;
/** A jump may land a moment either side of a line's start (a video seeks to the nearest frame): still that line. */
const NEAR = 0.25;

/** The line being heard at `t`: the last one starting by then (-1 before the first). */
function lineHeard(starts, t) {
  let lo = 0, hi = starts.length - 1, hit = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (starts[mid] <= t + NEAR) { hit = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return hit;
}

/**
 * Back a line: more than RESTART_AFTER into the line being heard, its start; pressed again (or near its start), the
 * line before. The first line goes to its own start, and before any line to the very start.
 * @param {ArrayLike<number>} starts the lines' start times, in seconds, in order
 * @param {number} t the time now, in seconds
 * @returns {number} the time to go to
 */
export function lineBack(starts, t) {
  const k = lineHeard(starts, t);
  if (k < 0) return 0;
  if (t - starts[k] > RESTART_AFTER || k === 0) return starts[k];
  let j = k - 1;
  while (j > 0 && starts[j] >= starts[k]) j--; // (two lines starting together count as one)
  return starts[j];
}

/**
 * Forward a line: the start of the next line, or null when this is the last one (nothing happens).
 * @param {ArrayLike<number>} starts the lines' start times, in seconds, in order
 * @param {number} t the time now, in seconds
 * @returns {number|null}
 */
export function lineNext(starts, t) {
  const k = lineHeard(starts, t) + 1;
  return k < starts.length ? starts[k] : null;
}
