// One microphone at a time. Voice typing in the notes boxes (components/notesmic.js) and everything else that records
// (Say it, a word's own recording, Ask by voice) take turns here: whichever starts last has the microphone.
//   - Voice typing starts: any other recording is stopped first.
//   - Anything else starts, or a card is read out: voice typing stops, and keeps the words it has.
// The other recorders never stop each other here: between them everything is as it was. No screen code; shared by
// every version.

let typing = null;           // voice typing that is listening now: its stop()
const others = new Set();    // the stop() of every other recording that is on
const unwritten = new Set(); // voice typing whose words aren't all in their box yet: promises

/** Voice typing starts, and `stop` ends it. Returns what to call once it has let go of the microphone. */
export function takeMic(stop) {
  for (const end of [...others]) end();
  if (typing) typing();
  typing = stop;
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
