// What the games say once a word question is answered: the right answer's word on its own, or (the switch "Hear
// answers in a sentence" in the Game words box, prototype "answer_sentence") its example sentence. The owner,
// 2026-12-12: "play the audio of a selected word in a sentence instead of just the word ... during battles when an
// answer is selected and in all mini games, maybe make it a toggle in the words section in games".
//
// Every game says its answer through voiceplay.cardSayer (battles of every kind in livebattle-ui.js, the pond in
// fishing-ui.js, the farm in farm-ui.js, the practice round and spot checks in reviewplay.js); each asks answerPart
// which part to say. Nothing waits for a sentence: it plays on by itself, as the word does, and the next answer
// takes over from it (the snippet player and the device voice both stop what they are saying for a new one).
//
// The switch is kept in the game save (`state.say` {part, at}), so it travels between devices with the game; the
// one chosen later wins (merge.js, app/sync/gamemerge.py), as the Auto aim / Manual aim switch does. Off unless
// switched on: a battle asks a word every second or two, and a short word keeps that pace.

import { feature } from "../prototype.js";
import { hasOwnAudio, voiceText, voiceTimes } from "../cardvoice.js";
import { t } from "../i18n.js";

/** Is the switch on in game save `state` (and the prototype on)? */
export function sentencesOn(state) {
  return feature("answer_sentence") && !!(state && state.say && state.say.part === "sentence");
}

/** Switch it on or off in `state` (saving is the caller's). */
export function setSentences(state, on, at = Date.now()) {
  state.say = { part: on ? "sentence" : "word", at };
}

/** Can card `v`'s sentence be said without making anything new? Its own recording with the sentence's place in it;
 * else its kept voice (a course word's clip, a voice made with Azure or on the computer: word, pause, sentence)
 * with the sentence in it; else, for a card with no recording of its own, the sentence text (the voice made for it
 * is made with the sentence, as it is for the word today; or the device's own voice reads it). A card with a
 * recording of its own but no place for the sentence in it says its word: its sentence would need a new voice made
 * (with Azure, something that costs the learner), and the word is there already. */
export function hasSentence(v) {
  if (!v) return false;
  if (hasOwnAudio(v)) return v.sent_start != null; // (as sayCard finds it)
  const kept = voiceTimes(v);
  if (kept) return kept.sent_start != null;
  return !!voiceText(v).sentence;
}

/** The sentence after a wrong answer only (prototype "miss_sentence"; the owner, 2026-12-13, from an Adventure battle:
 * "after you get the wrong answer, it should play the correct one, but as a full sentence. If you get the right answer,
 * it just plays the word"). No switch: the prototype alone. The battles ask with `{ wrong }` (livebattle-ui.js). */
export function missSentencesOn() {
  return feature("miss_sentence");
}

/** The part of card `v` to say after its question is answered: "sentence" when the switch is on, or (prototype
 * miss_sentence) when the learner's own choice was wrong (`opts.wrong`), and the card has one to say; else "word". */
export function answerPart(v, state, opts = {}) {
  const want = sentencesOn(state) || (!!(opts && opts.wrong) && missSentencesOn());
  return want && hasSentence(v) ? "sentence" : "word";
}

/** The switch, for the Game words box (battle-ui.js openWordChoice). `save()` keeps the game. Nothing (an empty
 * fragment) while the prototype is off. */
export function answerSwitch(state, save = () => {}) {
  if (!feature("answer_sentence")) return document.createDocumentFragment();
  const box = document.createElement("div");
  box.className = "ans-say";
  // (the app's own switch, the word popup's: a pill whose knob slides across, teal when on; the whole row is its label)
  box.innerHTML = `<label class="ans-say-row"><span class="ans-say-text"><span class="ans-say-title"></span><span class="small muted"></span></span>
    <input type="checkbox" role="switch" class="ans-say-on"><span class="ans-say-track" aria-hidden="true"></span></label>`;
  const input = box.querySelector("input");
  input.checked = sentencesOn(state);
  box.querySelector(".ans-say-title").textContent = t("Hear answers in a sentence");
  box.querySelector(".muted").textContent = t("After you answer, the word is said in its example sentence, in battles and every mini-game. Words without one are said on their own.");
  input.onchange = () => { setSentences(state, input.checked); save(); };
  return box;
}

