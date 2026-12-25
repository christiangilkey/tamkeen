// One microphone at a time. Voice typing in the notes boxes (components/notesmic.js) and everything else that records
// (Say it, a word's own recording, Ask by voice) take turns here: whichever starts last has the microphone.
//   - Voice typing starts: any other recording is stopped first.
//   - Anything else starts, or a card is read out: voice typing stops, and keeps the words it has.
// The other recorders never stop each other here: between them everything is as it was. No screen code; shared by
// every version.

let typing = null;           // voice typing that is listening now: its stop()
let typingIn = null;         // and where it is on the page (its microphone's box)
const others = new Set();    // the stop() of every other recording that is on
const unwritten = new Set(); // voice typing whose words aren't all in their box yet: promises

/** Voice typing starts, and `stop` ends it; `where`: its place on the page. Returns what to call once it has let go of the
 * microphone. */
export function takeMic(stop, where = null) {
  for (const end of [...others]) end();
  if (typing) typing();
  typing = stop;
  typingIn = where;
  return () => { if (typing === stop) typing = null; };
}

/** Another recording starts (`stop` ends it), or, with nothing given, a sound is about to play: voice typing stops.
 * Returns what to call once the recording is over. */
export function otherSound(stop = null) {
  if (typing) typing();
  if (!stop) return () => {};
  others.add(stop);
  return () => { others.delete(stop); };
}

/** Escape or back was pressed: voice typing that is listening is the topmost thing to end, before the card, the page or the
 * popup it is in; not while another popup (`box`: the one on top) lies over it. True when that is what ended: the press is
 * used up. (Counted as over at once, so that the next press is for what is under it, though its last word is still coming.) */
export function stopTyping(box = null) {
  if (!typing || (box && typingIn && !box.contains(typingIn))) return false;
  const stop = typing;
  typing = null;
  stop();
  return true;
}

/** Is voice typing listening now? */
export const voiceTyping = () => !!typing;

/** Voice typing isn't finished until `done` settles (a recording is written down after it stops). */
export function writingUntil(done) {
  const settled = Promise.resolve(done).catch(() => {}).finally(() => unwritten.delete(settled));
  unwritten.add(settled);
}

/** Stop voice typing and wait until its last words are in their box, `ms` at most (before the box is read). */
export async function settleVoiceTyping(ms = 20000) {
  otherSound();
  if (!unwritten.size) return;
  let timer = 0;
  await Promise.race([Promise.all([...unwritten]), new Promise((done) => { timer = setTimeout(done, ms); })]);
  clearTimeout(timer);
}
