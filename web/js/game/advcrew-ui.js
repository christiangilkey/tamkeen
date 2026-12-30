// The words of the Muffles who walk a run with you (prototype "adv_crew"; advcrew.js has the rules): the button by one,
// the line as the shield goes up, the cards' count, and what is said as one is found, freed or goes home. The same four
// names as advchests-ui.js, which hands over to these for a Muffle. No Muffle is called he or she: only by name.
import { t } from "../i18n.js";
import { KINDS } from "./advcrew.js";
import { WAYS_ON } from "./advcrewways.js";

export const nameOf = (who) => (KINDS[who] ? KINDS[who].name : "");

/** Beside a cage that is still watched, where the button will be. */
export const guardedText = () => t("Beat its guards first");
export const buttonText = (near) => (near.cards === 1 ? t("Help {0} remember · 1 card", nameOf(near.who)) : t("Help {0} remember · {1} cards", nameOf(near.who), near.cards));
export const shieldLine = (near) => t("The shield is up: each flashcard you answer gives {0} a word back.", nameOf(near.who));
export const progress = (kind, got, need) => (got === null ? (need === 1 ? t("Answer a flashcard to give the words back.") : t("Answer {0} flashcards to give the words back.", need)) : t("{0} of {1} words are back", got, need));

/** What walking with this one means, in a line. */
export const joinLine = (who) => (WAYS_ON ? ({
  till: t("{0} hits what you fight, and has bread for you after a fight.", nameOf(who)),
  biel: t("{0} slings stones at what you fight, and knocks finds over to you.", nameOf(who)),
  siraj: t("{0} makes foes miss, lights the dark and shows hidden things.", nameOf(who)),
}[who] || "") : ({
  till: t("{0} fights beside you and hits whatever you are fighting.", nameOf(who)),
  biel: t("{0} slings stones at whatever you are fighting.", nameOf(who)),
  siraj: t("{0} makes foes miss with a bright lantern, and shows hidden things.", nameOf(who)),
}[who] || ""));
/** ...and at a boss (prototype muffle_ways). */
export const bossLine = (who) => (WAYS_ON ? ({
  till: t("At a boss: knocks something useful your way."),
  biel: t("At a boss: marks what to use when you are stuck."),
  siraj: t("At a boss: one small attack in each half misses."),
}[who] || "") : "");

/** The line for one of advcrew.js's events and how long it shows (ms), or null. */
export function eventLine(e) {
  switch (e.kind) {
    case "crew-near": return [e.how === "buried" ? t("Something taps under the ground. Stand still on it to dig.") : e.ready ? t("A Muffle in a cage.") : t("A Muffle in a cage. Beat the guards."), 2800];
    case "crew-ready": return [e.how === "buried" ? t("It's {0}, but the words are gone.", nameOf(e.who)) : t("The guards are gone. {0} has forgotten the word that opens the cage.", nameOf(e.who)), 2800];
    case "crew-joined": return [joinLine(e.who), 3600];
    case "crew-home": return [t("{0} remembers the way home, and leaves you {1} loose letters.", nameOf(e.who), e.letters), 3200];
    default: return null;
  }
}
