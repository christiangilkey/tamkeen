// One-line tips at the moment they're needed (prototype "first_lines"; the owner's pick "C", 2026-12-01: the three lines
// "plus two one-line tips", each shown once and never as a box). Kept on this device; Settings' "Show the guides again"
// (tour.js resetTours) shows them again.
//   - The first tapped word: how to keep it ("Save").
//   - A later tapped word, when no AI key is set: what an AI key adds (the quick first run explains it here instead of
//     in a box: prototype "quick_start").
//   - The first flashcard: how to answer.

import { feature } from "../prototype.js";
import { definerConfig, noAi } from "../define-service.js"; // (both versions of define-service.js have these)

const hasKey = () => { try { return !!definerConfig().key; } catch { return false; } };

const KEY = "tamkeenFirstTips";

function seen() { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch { return { save: 1, ai: 1, card: 1 }; } }
function mark(id) { try { localStorage.setItem(KEY, JSON.stringify({ ...seen(), [id]: 1 })); } catch { /* storage unavailable */ } }
/** Settings: show the tips again. */
export function forgetFirstTips() { try { localStorage.removeItem(KEY); } catch { /* storage unavailable */ } }

/** The tip for a word popup that is opening (asked once per popup), or null: {id, text}. It counts as shown only once
 *  the popup really shows it (tipShown), so a lookup that fails doesn't use it up. `saved`: the word is kept already. */
export function wordTip({ saved = false } = {}) {
  if (!feature("first_lines")) return null;
  const was = seen();
  if (!was.save) return saved ? null : { id: "save", text: "Tap Save to keep it for review." };
  if (!was.ai && !hasKey() && !noAi()) return { id: "ai", text: "An AI key adds what the word means in this sentence: Settings → Word definitions." };
  return null;
}
/** The popup showed this tip: not again on this device. */
export const tipShown = (tip) => { if (tip) mark(tip.id); };

/** The line under the first flashcard's front, or "". */
export function cardTip() {
  if (!feature("first_lines") || seen().card) return "";
  mark("card");
  return "Think of the word, then tap Show the word.";
}
