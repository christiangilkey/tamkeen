// What a move asks, in words (prototype card_words; the owner, 2026-12-29: "I don't really see a way for it to tell me like how
// many flashcards it will take me to use each card, and like what the frequency it shows me flashcards is, or like why I'm
// shown flashcards. Like that's not clear anywhere").
//
//   on the card        a strip along the foot of its picture: "Free", "1 flashcard"; gold for the finishing move (cardmarks.js)
//   on the flashcard   its head line says what it is for (headOf)
//   under Jump         a calm line while a player is new to it, then only the vine (newLines)
//   on a foe           what lies on it is a small round sign at the end of its bar, and the same line says what to do with it
//
// The rules are the battle's own (cardrules.js cardsFor, advcombat.js, advcombo.js): this only says them. No page here but the
// line, which `say` shows, and what was said before, which `store` keeps.

import { t } from "../i18n.js";
import { COATS, chainOf, coatOf } from "./advcombo.js";

/** What a press asks, for the strip on the card. */
export const costWords = (n) => (n ? t("1 flashcard") : t("Free"));

/** The head line of an attack's flashcard: why it is asked. `q` the engine's open question (advcombat.js open: `finish`, `got` of
 *  `need`; `version` a held attack's), `adv` in Adventure, `name` its move's. {text, side: said at its end instead of "Review"}. */
export function headOf(q, { adv = false, name = "" } = {}) {
  if (!q) return { text: name };
  if (q.finish != null) return { text: q.need > 1 ? t("Finishing move · blow {0} of {1}", Math.min(q.need, q.got + 1), q.need) : t("Finishing move") };
  return adv && q.version ? { text: t("Heavy attack: {0}", name), side: t("twice as hard") } : { text: name };
}
/** The border its flashcard wears (cardstrong.js): "" none, "gold" a finishing move, else a held attack's element. */
export const borderOf = (q, { adv = false, element = "" } = {}) => (!q || !adv ? "" : q.finish != null ? "gold" : q.version ? element || "plain" : "");

/** What an attack of `element` ("" or "plain": an ordinary one) sets off on a foe that wears `coat`: a chain's id, or "". */
export const setsOff = (coat, element) => (!COATS[coat] ? "" : coatOf(element) ? chainOf(coat, coatOf(element)) || "" : "splash");

/** What lies on a foe, and which card of the hand does something with it. `move` that card's name. */
export function coatLine(coat, chain, move) {
  if (chain === "splash") {
    switch (coat) {
      case "fire": return t("On fire! {0} spreads it to the foes close by.", move);
      case "wet": return t("Soaked! {0} splashes the foes close by.", move);
      case "roots": return t("Covered in roots! {0} spreads them to the foes close by.", move);
      case "charge": return t("Covered in sparks! {0} spreads them to the foes close by.", move);
      case "dust": return t("Covered in dust! {0} spreads it to the foes close by.", move);
      case "oil": return t("Covered in oil! {0} spreads it to the foes close by.", move);
      default: return "";
    }
  }
  if (chain === "blaze") return t("Oil and fire: {0} makes it burst into flames.", move);
  if (chain === "shock") return t("Water and sparks: {0} stuns it.", move);
  if (chain === "steam") return t("Water and fire: {0} makes steam, and foes in it miss.", move);
  return "";
}

export const KEY = "tamkeenCardWords";
/** How often each is said: the free attacks at the first foes, worn down, and each coat. */
export const TIMES = { free: 5, each: 3, coat: 2 };
const LONG = 5500, STAYS = 600000; // (ms; the second: till it is taken away)
/** What a stunned foe still needs: `n` blows of `need`; `more`: a boss that fights on after this one. */
export const stunLine = (n, need = n, more = false) => (more && need < 2 ? t("Stunned! 1 finishing blow, 1 flashcard.") : n > 1 ? t("Stunned! {0} finishing blows left, 1 flashcard each.", n) : need > 1 ? t("Stunned! 1 finishing blow left, 1 flashcard.") : t("Stunned! 1 flashcard finishes it."));

/**
 * The calm line. tick(v, facts) as often as the hand is painted.
 *   say(text, ms)   the slot's (stonesay.js); hush(text) takes that one away; holds(text): is it still said?
 *   store           localStorage, or anything like it
 */
export function newLines({ say, hush = () => {}, holds = () => true, store = null, clock = () => performance.now() }) {
  let kept = {};
  try { kept = JSON.parse((store && store.getItem(KEY)) || "{}") || {}; } catch { kept = {}; }
  const count = (k) => Number(kept[k]) || 0;
  const more = (k) => { kept[k] = count(k) + 1; try { if (store) store.setItem(KEY, JSON.stringify(kept)); } catch { /* not kept: said again next time */ } };
  let until = 0, met = null, wornAt = "", down = "", coatAt = "", told = false;
  const tell = (text) => { say(text, LONG); until = clock() + LONG; };
  return {
    /** `own` this battle asks flashcards; `free` its attacks are free; `hand` [{name, element}] the attacks in it. */
    tick(v, { own, free, hand = [] }) {
      if (!own || v.time < 2) return;
      if (!free) { if (!told) { told = true; if (count("each") < TIMES.each) { more("each"); tell(t("Each move asks 1 flashcard.")); } } return; }
      const foe = v.adv.foes.find((f) => f.id === v.adv.engaged && !f.leaving && !f.hidden), fin = foe && (v.adv.blows || v.adv.finish);
      if (fin) { // as long as it is stunned (Chris, 2026-12-29: "not really clear that the boss is stunned and not glitched")
        const key = `${foe.id}/${fin.got}`; // (and anew after each blow)
        if (key === wornAt && (holds(down) || !v.adv.finish)) return;
        const text = stunLine(fin.need - fin.got, fin.need, !!fin.more); if (down && down !== text) hush(down);
        wornAt = key; down = text; until = 0; say(text, STAYS);
        return;
      }
      if (down) { hush(down); down = ""; wornAt = ""; }
      if (!foe) return;
      if (clock() < until) return;
      if (met !== foe.id && count("free") < TIMES.free) { met = foe.id; more("free"); tell(t("Attacks are free. Wear it down to the mark, then 1 flashcard finishes it.")); return; }
      const coat = foe.coat ? `${foe.id}/${foe.coat}` : "";
      if (coat === coatAt) return;
      coatAt = coat;
      if (!coat || count(foe.coat) >= TIMES.coat) return;
      const card = hand.map((m) => ({ ...m, chain: setsOff(foe.coat, m.element) })).filter((m) => m.chain).sort((a, b) => (a.chain === "splash") - (b.chain === "splash"))[0];
      const text = card ? coatLine(foe.coat, card.chain, card.name) : "";
      if (text) { more(foe.coat); tell(text); }
    },
  };
}

const CHESTS = new Set(["satchel", "big", "cloaked", "cart", "vault", "capsule", "cracked_jar"]);
/** What a button at a thing says, `said` "Follow the voice · 5 cards", with what it asks said as everywhere: "· 5 flashcards". */
export function asksWords(said, near) {
  const cut = said.indexOf(" · ");
  return cut > 0 && near.cards > 0 && !near.letters ? `${said.slice(0, cut)} · ${near.cards === 1 ? t("1 flashcard") : t("{0} flashcards", near.cards)}` : said;
}
/** The button at something found that asks 1 flashcard, or "" (its own words then: advchests-ui.js). `near` advbattle.js nearThing, `who` a caged Muffle's name. */
export function findWords(near, who = "") {
  if (!near.can || near.cards !== 1) return "";
  if (near.kind === "crew") return t("Help {0} remember · 1 flashcard", who);
  if (!CHESTS.has(near.kind)) return "";
  return near.letters ? t("Open · {0} letters + 1 flashcard", near.letters) : t("Open · 1 flashcard");
}
/** The head line of the flashcard at something found that asks just one, or "" (with a count, as it always was). */
export function findHead(kind, who = "") {
  if (CHESTS.has(kind)) return t("Opening the chest");
  return kind === "crew" ? t("Helping {0} remember", who) : kind === "shrine" ? t("Word shrine") : kind === "sealed" ? t("Sealed door") : kind === "stall" ? t("At the stall") : "";
}

/** The sentences on the help page, their numbers from the rules. `free` as above; `wake` what opens a boss fight asks, `blows` a boss worn down needs. */
export const helpLines = (free, { wake = 0, blows = 0 } = {}) => (free
  ? [t("Tapping an attack is free. Holding it asks 1 flashcard and hits twice as hard."), t("Guard, healing, power-ups, chests and finds ask 1 flashcard each. Waking the boss or opening a sealed door asks {0}.", wake), t("A foe worn down to the mark on its health bar needs a finishing move: 1 flashcard. A boss needs one at each mark, and {0} at the last, 1 flashcard each.", blows)]
  : [t("Each move asks 1 flashcard."), t("Remembered or not, the move goes off just the same.")]);
