// Where spoken words go in a notes box (components/notesmic.js): at the cursor, with a space where one is needed, and
// nothing that was there is ever taken away. The words stay exactly as they were heard: no capitals are made up.
// No screen code (tests/js/notesmic.test.mjs). Shared by every version.

// Scripts written without spaces between words.
const NO_SPACES = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u;
const JOINS_NEXT = /[\s([{«“‘¿¡/]$/u;                     // after these the next word follows straight on
const JOINS_LAST = /^[\s,.;:!?،؛؟、。，．！？…)\]}»”’]/u; // and these follow straight on from the last word

/** The space between `left` and `right`, "" when none is needed. */
function gap(left, right) {
  if (!left || !right || JOINS_NEXT.test(left) || JOINS_LAST.test(right)) return "";
  const a = Array.from(left.slice(-2)).pop(), b = Array.from(right.slice(0, 2))[0];
  return NO_SPACES.test(a) && NO_SPACES.test(b) ? "" : " ";
}

/** The place in `value` where words will go: after what is selected (which stays), or at the end (`at` null). */
export function placeIn(value, at = null) {
  const text = String(value || "");
  const cut = at === null || at === undefined ? text.length : Math.max(0, Math.min(text.length, at));
  return { before: text.slice(0, cut), after: text.slice(cut) };
}

/** The box with `words` put in at `place`: {value, caret} (the caret right after them). `max`: the most letters the box
 * takes (0: no limit); it is the spoken words that are cut short then, never what was there. */
export function putIn(place, words, max = 0) {
  const { before, after } = place;
  const said = String(words || "").replace(/\s+/g, " ").trim();
  if (!said) return { value: before + after, caret: before.length };
  const lead = gap(before, said), tail = gap(said, after);
  let put = said;
  if (max > 0) {
    const room = max - before.length - after.length - lead.length - tail.length;
    if (room <= 0) return { value: before + after, caret: before.length };
    if (put.length > room) put = put.slice(0, room).replace(/[\uD800-\uDBFF]$/, "");
  }
  return { value: before + lead + put + tail + after, caret: before.length + lead.length + put.length };
}

/** Words that arrive when the text may have changed since (the card was answered, the learner typed on). `shown`: the
 * words that were already in it. They are finished where they stand; with none there yet, they go to their place, or
 * to the end when the text is another by now. */
export function putLate(current, place, shown, words, max = 0) {
  const now = String(current || "");
  const said = String(words || "").replace(/\s+/g, " ").trim();
  if (!said || said === shown) return now;
  if (now === putIn(place, shown, max).value) return putIn(place, said, max).value;
  if (!shown) return putIn(placeIn(now), said, max).value;
  const at = now.indexOf(shown, now.startsWith(place.before) ? place.before.length : 0);
  if (at < 0) return now;
  const value = now.slice(0, at) + said + now.slice(at + shown.length);
  return max > 0 && value.length > max ? now : value;
}
