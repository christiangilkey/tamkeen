// Practice cards in the games (prototype "practice_cards"; the owner, 2026-12-29: "maybe we could have it to where the
// card changes into the review thing. And then reviews attack. As if you would be answering a flashcard").
//
// With nothing due under a game the cards don't stop: words already learned come as the same flashcards, turned and
// marked the same way, and the game goes on as with any other card. Nothing about them is recorded: no answer in the
// review log, no due date, no streak. The moment a word is due or a new one comes in, that one is next.
//
// No screen here: which card is next (tests/js/practicecards.test.mjs). pages/review.js lays them (option `keepGoing`),
// game/reviewplay.js makes one of these for every game.

import { reviewable, uidOf } from "./deck.js";
import { answeredOn } from "./practice.js";
import { dayNumber } from "./fsrs.js";

/** How far a word is on its way to being forgotten: the days since its last answer for each day it is good for. */
const faded = (c, today) => Math.max(0, today - (Number(c.day) || 0)) / Math.max(0.1, Number(c.s) || 0.1);

/**
 * The next practice card. `cards`: deck.js states; `log`: the review log; `asked`: uid -> times practised.
 * Every word once before any comes again; the most faded first (weak, or long unseen); today's own cards last of all.
 * `first`: a uid that goes before them (the card of an attack that was cancelled). Only words remembered at least once;
 * with none, any that were ever answered. Null when there are none of those either.
 */
export function nextCard(words, { cards, log = {}, asked = new Map(), first = "", today = dayNumber() }) {
  const seen = (words || []).filter((v) => reviewable(v) && cards.has(uidOf(v)));
  const known = seen.filter((v) => cards.get(uidOf(v)).known);
  const list = known.length ? known : seen;
  const back = first && list.find((v) => uidOf(v) === first);
  if (back) return back;
  let best = null, key = null;
  for (const v of list) {
    const uid = uidOf(v), entries = log[uid], now = answeredOn(entries, today);
    const k = [asked.get(uid) || 0, now ? 1 : 0, now ? Number(entries[entries.length - 1][0]) || 0 : -faded(cards.get(uid), today)];
    const d = key ? k[0] - key[0] || k[1] - key[1] || k[2] - key[2] : -1;
    if (d < 0) { best = v; key = k; }
  }
  return best;
}

/** What outlives one opening of the cards (a fight opens them anew for every attack): who had their turn, the new words
 *  asked for today, whether the line "All cards done" was said, and in which games the end screen was shown. */
const kept = { asked: new Map(), day: 0, picked: new Set(), said: false, shown: new Set() };
function today() {
  const d = dayNumber();
  if (kept.day !== d) { kept.day = d; kept.picked = new Set(); kept.said = false; kept.shown = new Set(); }
  return d;
}

/**
 * For one opening of the cards. `words()`: every word; `pool()`: the words the player chose for the games (null: all);
 * `began()`: told once when the last due card is done and practice starts, and not again until cards were due in between.
 * `place`: which game it is ("fish", "farm", else the fights). The end screen is asked for in each on its own (the owner,
 * 2026-12-29: it "should also show for fishing and for farming"): in the fights, which open the cards for every attack, once a
 * day; at the pond and the farm, where they stay open, on every visit.
 */
export function keepGoing({ words, pool = () => null, began = () => {}, note = "", place = "", icon = "battle" }) {
  if (place === "fish" || place === "farm") kept.shown.delete(place);
  return {
    /** What becomes of the game when the player goes to look for words (finishcard.js). */
    note,
    /** The game's picture, on "Practice same cards". */
    icon,
    /** Is the end screen to be shown now, before practice begins? Once (`place`), and once more after new words were asked for;
     *  it says what the line would, so that isn't said as well. */
    asks() { today(); if (kept.shown.has(place)) return false; kept.shown.add(place); kept.said = true; return true; },
    /** Other cards were chosen, some of them due: the end screen again when those are done. */
    again() { today(); kept.shown.delete(place); },
    /** New words asked for: they come though the day's number is reached,
     *  and are still there at the next attack. */
    picks(cards) { today(); return words().filter((v) => reviewable(v) && kept.picked.has(uidOf(v)) && !cards.has(uidOf(v))); },
    pick(uids) { today(); kept.shown.delete(place); for (const u of uids) kept.picked.add(String(u)); },
    next(cards, log, first = "") {
      const own = pool(), o = { cards, log, asked: kept.asked, first, today: today() };
      return (own && nextCard(own, o)) || nextCard(words(), o);
    },
    practised(uid) { kept.asked.set(uid, (kept.asked.get(uid) || 0) + 1); },
    started() { if (!kept.said) { kept.said = true; began(); } },
    due() { kept.said = false; },
  };
}
/** (tests) As on the first day. */
export function forget() { kept.asked = new Map(); kept.day = 0; kept.shown = new Set(); }
