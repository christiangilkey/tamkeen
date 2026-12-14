// "Then say the sentence, and start the time bar after both" (prototype "flip_audio_sequence", the owner 2026-12-14:
// "there should be an option to have the card play the audio of the word then the audio of the sentence automatically
// once the card is flipped, and the time bar on top of the card should only start once the audio has finished").
//
// When a card turns: its word, a short gap, then its sentence. A part the card has no audio for is skipped. The
// reviewer holds the card's clocks and its time bar while this runs (review.js: `listening`, speedstreak.js
// shouldHold), so time spent listening never counts against the learner. Nothing here can keep the bar waiting for
// good: a clip that fails or never says it has ended is given up after its own length plus some room, and the whole
// run has a cap of its own.

/** How much longer than its own length a clip may take (loading on a slow phone) before it is given up. */
export const CLIP_ROOM_MS = 6000;
/** The whole run's cap, on top of every clip's length. */
export const RUN_ROOM_MS = 10000;
/** The gap between the word and the sentence. */
export const GAP_MS = 300;

/**
 * Start the run. Returns {cancel(stopAudio), done: Promise<"finished" | "cancelled">, live()}.
 *   parts    [{part: "word" | "sentence", seconds}] the clips to play, in order (missing ones already left out)
 *   say      (part) => Promise<{ended: Promise} | void>: starts a clip; `ended` settles when it has played
 *   stop     () => void: stops whatever this run is playing (cancel(true) only)
 *   onDone   (how) => void: called once, when the run has finished or been cancelled
 *   wait     (ms) => {promise, clear()}: a timer (tests hand in their own clock)
 * cancel(true): the card was answered, skipped or left: the audio stops too. cancel(false): the learner pressed a
 * speaker button, whose own clip takes over the player, so this run only stops going on.
 */
export function flipAudioSequence({ parts, say, stop = () => {}, onDone = () => {}, gap = GAP_MS, wait = realWait }) {
  let state = "live";      // "live", then "finished" or "cancelled"
  let stopOnCancel = false;
  const timers = new Set();
  const later = (ms) => { const w = wait(ms); timers.add(w); return w.promise.finally(() => timers.delete(w)); };
  let settle;
  const done = new Promise((res) => { settle = res; });
  const end = (how) => {
    if (state !== "live") return;
    state = how;
    for (const w of timers) w.clear();
    timers.clear();
    try { onDone(how); } catch { /* the reviewer goes on */ }
    settle(how);
  };
  const total = parts.reduce((s, p) => s + Math.max(0, Number(p.seconds) || 0) * 1000 + CLIP_ROOM_MS, 0) + RUN_ROOM_MS;
  later(total).then(() => end("finished"));  // the fail-safe: the bar starts whatever happened

  (async () => {
    for (let i = 0; i < parts.length; i++) {
      if (state !== "live") return;
      if (i > 0) await later(gap);
      if (state !== "live") return;
      const { part, seconds } = parts[i];
      const cap = later(Math.max(0, Number(seconds) || 0) * 1000 + CLIP_ROOM_MS);
      try {
        const playing = await Promise.race([Promise.resolve().then(() => say(part)), cap.then(() => null)]);
        // (cancelled while the clip was loading: it may start just now, so it is stopped again)
        if (state === "cancelled") { if (stopOnCancel) stop(); return; }
        if (playing && playing.ended) await Promise.race([playing.ended, cap]);
      } catch { /* a clip that fails: the next part, or the bar */ }
    }
    end("finished");
  })();

  return {
    done,
    live: () => state === "live",
    cancel(stopAudio = false) {
      if (state !== "live") return;
      stopOnCancel = Boolean(stopAudio);
      end("cancelled");
      if (stopAudio) { try { stop(); } catch { /* nothing playing */ } }
    },
  };
}

function realWait(ms) {
  let id;
  const promise = new Promise((res) => { id = setTimeout(res, ms); });
  return { promise, clear: () => clearTimeout(id) };
}
