// When to offer a language's dictionaries (the box itself is offerDictionaries in seen.js).
//
// It used to come as soon as the language was chosen, so a new learner's first card or first battle had a download box
// over it. Now it is held until they have answered something in that language (a card, a battle, the pond, the farm) and
// are back on an ordinary screen; never in the middle of a game, a battle or a review (components/ordinary.js). Somebody
// who needs the dictionaries sooner, by tapping a word that can't be looked up without them, is offered them then.

// The game's record is handed over by the game itself (game.js), not imported: the browser extension uses seen.js too,
// and must not take the whole game with it (extension/scripts/build.mjs follows every import).
let record = null;
export const gameRecord = (read) => { record = read; };
export const gameAnswers = () => (record ? record() : null);

/**
 * Has the learner answered anything in `lang` yet? `words`: the saved words; `log`: their review log ({uid: answers});
 * `game`: the game's own record of answered questions (rules.js answerQuestion: battles, the pond and the farm, which
 * are not in the log); `langOf(word)`: a word's language.
 */
export function answeredIn(lang, { words = [], log = {}, game = {}, langOf = (w) => w.language } = {}) {
  return words.some((w) => {
    const uid = String(w.uid || w.id); // (as review/deck.js uidOf)
    const answers = log[uid], asked = game[uid];
    const answered = (answers && answers.length > 0) || (asked && (asked[2] || 0) + (asked[3] || 0) > 0);
    return !!answered && langOf(w) === lang;
  });
}

const EVERY = 1200; // ms between looks at the screen while an offer is held
const CALM = 2;     // looks in a row that must find an ordinary screen (a game closing into the next one isn't one)

/**
 * The offers being held. Everything it touches is passed in (so it can be tested):
 *   ordinary(needed)  may a question be put now? `needed`: they tapped a word that needs the dictionaries
 *   answered(lang)    resolves to whether they have answered something in it
 *   offer(lang, ok)   shows the box, asking ok() once more just before; resolves to false if it was not the moment
 */
export function offerHold({ ordinary, answered, offer, every = EVERY, start = setInterval, stop = clearInterval }) {
  const held = new Map(); // language -> needed
  let timer = 0, calm = 0, look = true, working = false;

  const rest = () => { if (!held.size && timer) { stop(timer); timer = 0; } };
  async function tick() {
    if (working) return;
    const needed = [...held].find(([, n]) => n);
    const may = needed ? ordinary(true) : ordinary(false);
    if (!may) { calm = 0; look = true; return; } // (something was on the screen: look at the answers again after it)
    if (++calm < CALM) return;
    if (!needed && !look) return; // (nothing can have been answered since the last look)
    working = true;
    try {
      for (const [lang, need] of needed ? [needed] : [...held]) {
        if (!need && !(await answered(lang))) continue;
        if (await offer(lang, () => held.has(lang) && ordinary(need)) === false) { calm = 0; look = true; return; }
        held.delete(lang);
        return;
      }
      look = false;
    } catch { /* the words can't be read now: after the next screen */ look = false; } finally { working = false; rest(); }
  }
  const keep = (lang, needed) => {
    held.set(lang, needed || held.get(lang) === true);
    look = true;
    if (!timer) timer = start(tick, every);
  };
  return {
    /** Offer it after their first round. */
    hold: (lang) => keep(lang, false),
    /** They need it now: offer it as soon as what is open (the word's popup) has gone. */
    need: (lang) => keep(lang, true),
    /** Another language is being learned, or the dictionaries came another way. */
    drop(lang) { if (lang) held.delete(lang); else for (const [l, n] of [...held]) if (!n) held.delete(l); rest(); },
    waiting: () => [...held.keys()],
    tick,
  };
}
