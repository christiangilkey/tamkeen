// "You could say" on a voice call's screen: which ideas may stand there, and when (the owner, 2026-12-28: "once it gave
// another response, it didn't change the suggestions at the bottom. So it left me confused on what I could say"). No page
// and no network here (the screen is components/voicecall.js), so tests/js/callideas.test.mjs can play whole calls.
//
// In plain words:
//   - The ideas on the screen always belong to the AI's newest line. The moment it begins a new one, the old ideas go and
//     "Thinking…" stands in their place. Not sooner: until then the learner may still be reading one out loud.
//   - New ones are asked for when the AI's words are all here, not when its voice has finished: Google reports the end of
//     a turn only after the sound has been played, many seconds later.
//   - A newer line outdates the request for the one before it. Its answer is dropped, and nothing waits for it.
//   - After LIMIT_MS the built-in ideas are shown, or a line that says there are none. What is shown then stays: a late
//     answer never swaps ideas somebody is reading.
//   - What the learner has said in this call is never suggested (again).

import { bare } from "./converse.js";
import { langInfo } from "./languages.js";
import { sentencesOf } from "./livehelp.js";

export const LIMIT_MS = 7000;   // how long "Thinking…" may stand once the ideas have been asked for
export const QUIET_MS = 2500;   // no more words for this long: the line is over, even if Google hasn't said so
const TRIES = 4;                // sets of built-in ideas looked through for ones not said yet

const ENDED = /[.!?。！？؟।…]/u;

/** The parts two sayings are compared by: words, or pairs of letters where words aren't spaced. */
function parts(text, lang) {
  const said = bare(text).normalize("NFD").replace(/\p{M}+/gu, "").normalize("NFC");
  if (!langInfo(lang).unspaced && lang !== "th") return said.split(" ").filter(Boolean);
  const letters = [...said.replace(/ /g, "")];
  return letters.length < 2 ? letters : letters.slice(1).map((c, i) => letters[i] + c);
}

/** Has the learner said `idea` in `line`? Word for word as a sentence of it, or nearly all of a longer idea's words. */
export function alreadySaid(idea, line, lang) {
  const mine = parts(idea, lang);
  if (!mine.length) return false;
  const key = mine.join(" ");
  if ([line, ...sentencesOf(line)].some((s) => parts(s, lang).join(" ") === key)) return true;
  if (mine.length < 4) return false; // (short ones, "¿Por qué?", stand inside many sentences)
  const left = parts(line, lang);
  const shared = mine.filter((w) => { const i = left.indexOf(w); if (i >= 0) left.splice(i, 1); return i >= 0; }).length;
  return shared / mine.length >= 0.8;
}

/**
 * Keeps the ideas in step with the call. Given: `said()`: the learner's lines; `ask()`: one request about the AI's newest
 * line, giving ideas [{text, …}] or failing; `builtIn(n)`: Tamkeen's own ideas, another
 * set for each n; `hopeless(error)`: this key won't answer any more in this call; `show(state, ideas, again)`: draw
 * "thinking", "ideas" or "none" (`again`: offer to try again). Told: what happens in the call, by the methods below.
 */
export function ideaKeeper({ lang, said = () => [], ask, builtIn, show, hopeless = () => false,
  wait = (fn, ms) => setTimeout(fn, ms), stop = (id) => clearTimeout(id) }) {
  let state = "", shown = [];     // what stands on the screen
  let before = null;              // the ideas that stood there until this line began
  let speaking = false, sound = false, complete = false, line = "", quietOnce = false;
  let early = false;              // the end of the turn came before its words
  let asked = false, run = 0;     // `run`: the request that counts; an older one's answer is dropped
  let off = false, folded = false, turns = 0;
  let limit = 0, quiet = 0;

  const still = () => { stop(limit); stop(quiet); };
  const draw = (next, ideas = [], again = false) => { state = next; shown = ideas; show(next, ideas, again); };
  const fresh = (ideas) => {
    const lines = said();
    return ideas.filter((i, at) => !lines.some((l) => alreadySaid(i.text, l, lang)) && ideas.findIndex((x) => x.text === i.text) === at);
  };

  /** The AI's ideas didn't come: Tamkeen's own, if there are any that weren't said yet. */
  function fallBack() {
    still();
    let best = [];
    for (let n = 0; line && n < TRIES && best.length < 2; n++) {
      const got = fresh(builtIn(turns + n));
      if (got.length > best.length) best = got;
    }
    if (best.length) draw("ideas", best); else draw("none", [], !!line); // (no words of the AI's: nothing to ask about)
  }
  /** Until the ideas have been asked for, every sign of the AI's starts the clock again. */
  function clock() {
    stop(limit);
    if (!folded) limit = wait(() => { if (state !== "thinking") return; if (line && !asked) send(); else fallBack(); }, LIMIT_MS);
  }
  function think() { if (state !== "thinking") draw("thinking"); }

  async function send() {
    if (asked || folded || !line) return;
    asked = true;
    still();
    const mine = ++run;
    think();
    if (off) { fallBack(); return; }
    clock();
    let got = [];
    try { got = await ask(); } catch (e) { if (hopeless(e)) off = true; }
    if (mine !== run || state === "ideas") return;
    got = fresh(got);
    if (got.length) { still(); draw("ideas", got); } else if (state === "thinking") fallBack();
  }

  /** The AI begins a line. */
  function begin() {
    before = state === "ideas" ? shown : null;
    speaking = true;
    complete = asked = quietOnce = false;
    line = "";
    run++;
    turns++;
    think();
    clock();
  }

  return {
    /** A piece of what the AI says. */
    words(text) {
      if (!speaking) { if (!String(text || "").trim()) return; begin(); }
      line += text;
      if (asked) { asked = false; run++; think(); } // (asked too soon: there is more to the line)
      stop(quiet);
      if (!quietOnce && !folded) quiet = wait(() => { quietOnce = true; if (early) { early = speaking = false; complete = true; } send(); }, QUIET_MS);
      clock();
    },
    /** A piece of its voice. */
    voice() { sound = true; },
    /** All of its words are here; its voice may go on for a while. */
    written() { if (speaking) { complete = true; send(); } },
    /** Its turn is over, the voice too. */
    turn() {
      early = !speaking && sound;
      if (early) begin(); // (it spoke, and no words came: the old ideas aren't about this)
      sound = false;
      if (!speaking) return;
      speaking = false;
      complete = true;
      send();
    },
    /** The learner spoke over it, or the line was cut off. */
    interrupted() {
      sound = early = false;
      if (!speaking) return;
      speaking = false;
      // Stopped at its first words: the question before it still stands, and the learner may be in the middle of saying
      // one of its ideas. They come back.
      if (before && !complete && !asked && !ENDED.test(line)) { still(); run++; asked = true; draw("ideas", before); return; }
      complete = true;
      send();
    },
    /** Ideas with other words in them are wanted (another folder). */
    renew() {
      if (!state || off || !line) return;
      asked = false;
      run++;
      think();
      if (complete) send(); else clock();
    },
    /** "Try again". */
    retry() { off = false; asked = false; run++; think(); send(); },
    /** Folded away, nothing is asked for; opened, the newest line's ideas are. */
    fold(yes) {
      folded = !!yes;
      if (folded) { if (!asked) still(); return; }
      if (state !== "thinking") return;
      if (complete && line && !asked) send(); else clock();
    },
    /** A new call (nothing of the last one stays), or the end of one (nothing more comes). */
    reset() { still(); run++; state = ""; shown = []; before = null; speaking = sound = early = complete = asked = off = false; line = ""; turns = 0; },
    get state() { return state; },
  };
}
