// Is the learner on an ordinary screen, or in the middle of something?
//
// Two things wait for an ordinary screen: the three labels of the first visit (firstlines.js) and the offer of a
// language's dictionaries (lexicon/offertime.js). Neither may show over a card, a battle, the pond, the farm or a popup.
// The games open over the Games page without changing the address, so they are told by what is on the screen.
//
// A NEW FULL-SCREEN GAME OR REVIEW: give it one of these classes, or add its own here.

/** A review, a game, a sheet of one, a popup, a guide: everything that asks for the whole of the learner's attention. */
export const BUSY = [
  ".rv", ".rp-full", ".live-wrap", ".battle-wrap", ".game-sheet-wrap", ".lore-cover", ".cue-box", // reviews and games
  ".st-reveal", ".st-join", ".og-back", ".rc-back", // the day's stamp, a gift, a reading check
  ".cv-full", ".cv2-talk-wrap", ".pad-screen", ".ct-ask-wrap", ".cb-scan-wrap", // a conversation, the writing pad, a scan
  "dialog[open]", '[role="dialog"]', '[role="alertdialog"]', ".modal-back", ".fix-back", ".sel-sheet-back", ".tour", ".lex-offer-back",
].join(", ");

const drawn = (el) => el.getClientRects().length > 0;

/** Something of BUSY is on the screen now (hidden ones don't count). */
export const busyScreen = (doc = document) => [...doc.querySelectorAll(BUSY)].some(drawn);

// Pages that are a piece of work themselves: the first questions, a chat, and what is being read, watched or heard.
const WORK = /^#\/(welcome|setup|chat)/;
const READING = /^#\/(episode|books\/|reels\/play)/;

/**
 * True when a question may be put to the learner now: an ordinary page, with nothing open over it, nothing playing and
 * nothing being typed. `reading`: a text or a player is fine too (they asked for a word there).
 */
export function ordinaryScreen({ doc = document, hash = location.hash, reading = false } = {}) {
  if (WORK.test(hash) || (!reading && (READING.test(hash) || doc.body.classList.contains("in-player")))) return false;
  if (doc.hidden || busyScreen(doc)) return false;
  if ([...doc.querySelectorAll(".first-lines, .fe.hatching")].some(drawn)) return false;
  if ([...doc.querySelectorAll("audio, video")].some((m) => !m.paused && !m.ended)) return false;
  const at = doc.activeElement;
  return !(at && at !== doc.body && at.matches("input, textarea, select, [contenteditable]"));
}
