// An episode transcribed again (2026-12-27: its first transcript was written from a copy with other adverts, soundcopy.js)
// has its words at new times. The cards saved from it get them too, found by their sentence, so their sound is cut out in
// the right place. A card whose sentence isn't written word for word the same any more keeps the times it had.

const bare = (s) => String(s ?? "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}\p{M}]+/gu, "");
const tokens = (s) => String(s ?? "").split(/\s+/).map(bare).filter(Boolean);

/** Where `list` is in `all` from place `from` up to `to`: the first word's places. */
function places(all, list, from = 0, to = all.length) {
  const out = [];
  if (!list.length) return out;
  for (let i = from; i + list.length <= to; i++) {
    let k = 0;
    while (k < list.length && all[i + k] === list[k]) k++;
    if (k === list.length) out.push(i);
  }
  return out;
}

/** The new times of card `v`, {start, end, sent_start, sent_end}, or null. `words`: the new transcript's {text, start, end}. */
export function cardTimes(v, words) {
  if (!v || v.start == null || v.sent_start == null || !words || !words.text) return null;
  const all = words.text.map(bare), sentence = tokens(v.sentence), word = tokens(v.text);
  if (sentence.length < 3 || !word.length) return null; // (too short to be sure of)
  const nearest = (list, at) => list.sort((a, b) => Math.abs(words.start[a] - at) - Math.abs(words.start[b] - at))[0];
  const s = nearest(places(all, sentence), v.sent_start);
  if (s === undefined) return null;
  const moved = words.start[s] - v.sent_start;
  const w = nearest(places(all, word, s, s + sentence.length), v.start + moved);
  if (w === undefined) return null;
  return { start: words.start[w], end: words.end[w + word.length - 1], sent_start: words.start[s], sent_end: words.end[s + sentence.length - 1] };
}
