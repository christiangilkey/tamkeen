// What is different from one kind of battle to the next (prototype battle_same). The owner, 2026-12-27: "all of our combat
// games are different. They should all be running the same, like, look, style, button layout ... The only thing that should
// be different is that PvP specifically matches should be multiple choice, not the card thing ... The most currently updated
// one is the adventure one, so we'll use that as the template."
//
// One screen draws them all (livebattle-ui.js); this is the short list of settings each kind has. No page and no saved game
// is read here, so the tests can.
//   question  how a move is asked: "card", one of the player's own flashcards (self-marked, as in Adventure); "choice", four
//             answers in the card's place; "walk", a group raid's own question under the arena while everybody moves (until it
//             gets the card, step 6 of the plan; a practice raid has it: `net.ownCards`, everything waits)
//   pause     whether the battle can be held still: never while other people are in it
//   line      its name on the line under the picture (a catalog string), "" for none (Adventure writes its own)

/** Battles against another person's team, or the practice for them: four answers. A friend's team and the practice rival
 * are played by the computer, so this one line decides them: take a name out of it and that battle asks cards. */
export const CHOICE = new Set(["ranked", "class", "friend", "practice"]);

const LINES = { wild: "Wild encounter", gym: "Champion", rental: "Rental duel", practice: "Practice rival", friend: "Battle", ranked: "Ranked", class: "Class battles", raid: "Raid" };

/** How the fights of cards are kept as hard and as long as the same fights with questions are (livebattle.js cardPower,
 *  foePower): measured, not guessed: tools/game_sim/gym-trials.mjs, with and without --cards. */
export const CARD_TUNE = { wild: 1, rental: 1.15, gym: 1, rowan: 1.15, hale: 1.3, mirage: 1.25, zenith: 1.4 };
/** A practice raid of cards (crowdbattle.js cardMode): stronger attacks for fewer cards, stronger hits from the
 * boss for about as many wins as with questions (its warnings are the same, and none takes a creature out at once); measured with tools/game_sim/raid-cards.mjs. */
export const RAID_TUNE = { cardPower: 3, zoneHit: 2, cardHp: 0.8 };
/** ...and a group raid's (prototype raid_cards, crowdbattle.js cardLive): the boss's health times `cardHp` makes about 25 cards
 * a player in 3 to 4 minutes (the owner's choice A, 2026-12-28) for 2, 3 and 8 players alike, at 7 s a card
 * (tools/game_sim/raid-cards.mjs --group). Its attacks stay as they are, so people who read slower than the shield lasts still win. */
export const GROUP_TUNE = { cardPower: 3, zoneHit: 1, cardHp: 2.4 };
/** The strengths of a fight of cards of this kind (`leader`: the champion's id). */
export const tuneOf = (kind, leader = null) => ({ cardPower: 1, foePower: (kind === "gym" && CARD_TUNE[leader]) || CARD_TUNE[kind] || 1 });

/** The kind of battle a setup is: its mode, but for the practice rival (a rental battle by its mode). */
export const kindOf = (setup = {}) => (setup.net && setup.net.adventure ? "adventure" : setup.net && setup.net.raid ? "raid" : setup.practice ? "practice" : setup.mode || "wild");

/** The settings of the battle `setup` opens (runLiveBattle's setup). */
export function formOf(setup = {}) {
  const kind = kindOf(setup), net = setup.net || null;
  return {
    kind,
    question: kind === "raid" ? (net.ownCards ? "card" : "walk") : CHOICE.has(kind) ? "choice" : "card",
    pause: !net || kind === "adventure" || (kind === "raid" && !!net.practice),
    line: LINES[kind] || "",
    tune: tuneOf(kind, setup.rival && setup.rival.gym),
  };
}
