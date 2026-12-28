// Adventure mode: what the real cards are going to, and how far along it is (prototype "adv_progress"; the owner,
// 2026-12-23: "If I am doing something, an adventure that requires multiple cards to be answered, then it should show
// me what is currently being done and what the progress is in a little pop-up screen ... saying like this many till
// chest is open, etc. ... So that way the user knows it's not just glitched out").
//
// No screen code here: the task read from the engine (advbattle.js: a.seal, the one thing the cards open, and
// a.things), its words, and what the pop-up does as the task changes between two looks. advprogress-ui.js draws it
// over the arena; adventure-ui.js asks it every frame.
//
// Every thing in a run that takes real cards goes through the one seal (advbattle.js openSeal), so this covers them
// all: a satchel, a cloaked chest, a big chest and a Muffle cart, a sealed vault, a word shrine, the Waystone and the
// sealed door (each its own count: advchests.js priceOf, adventure.js), and the one-card things (a word stone, a lantern, a letter capsule,
// the Fog altar, a cracked jar, a secret's prize). The count is of cards answered, never of cards remembered: the
// seal fills the same for either answer (adventure.js sealAnswer; the owner's rule, 2026-12-18). So does a finishing move
// of several cards (a guardian's opening, a mini boss; advcombat.js), which has no seal: its count is on its card.
import { t } from "../i18n.js";

/** How long the pop-up stays after the last card (its "done" line), ms; the cards close 700 ms after it (adventure-ui.js). */
export const DONE_MS = 1500;
/** Up to this many cards each one is a pip; more, and one bar fills instead. */
export const PIPS_MAX = 20;
/** Up to this many pips are drawn large (the battle screen's own pip, twice its size); more are drawn at its own size. */
export const PIPS_BIG = 10;

/**
 * The task the cards are going to now, or null when no cards are open for a thing.
 *   id     the thing's id          kind   "satchel", "waystone", "sealed" (the sealed door), "shrine", ...
 *   got, need, left                the cards counted, the cards it takes, the cards still to answer
 *   done   this visit's last card is answered (the thing opens; the cards close a moment later)
 *   group  a puzzle's stones or lanterns: got and need count the ones lit, one card each
 * The Waystone and the sealed door keep the cards answered on an earlier visit (advbattle.js closeSeal), so theirs is
 * the whole count, not this visit's. So does a chest (the owner, 2026-12-23: "Should a chest remember the cards you've
 * already answered if you walk away from it early? ... Yes"): its seal opens with the cards already in it, so the
 * pop-up comes up with those pips filled and the rest to go. That memory is the area's: it lasts while this visit to
 * the area does, and a run carried on later starts its area afresh, chests and all (a run is saved between areas).
 */
export function taskOf(a) {
  const s = a && a.seal, q = a && !s && a.inst ? a.inst.quiz : null;
  if (q && q.finish != null && q.need > 1) return { id: `finish-${q.finish}`, kind: "finish", got: q.got, need: q.need, left: q.need - q.got, done: false, group: false };
  if (!s) return null;
  const things = a.things || [];
  const th = things.find((x) => x.id === s.thing) || null;
  const kind = th && th.way ? "way" : s.kind === "sealed_door" ? "sealed" : String(s.kind || "satchel"); // ("way": a boss's own way in, prototype adv_boss_places)
  let got = Math.max(0, Math.floor(s.got) || 0), need = Math.max(1, Math.floor(s.need) || 1), group = false;
  const done = got >= need;
  if (th && (th.kind === "waystone" || th.kind === "sealed_door") && th.need > 0) {
    need = Math.max(1, Math.floor(th.need));
    got = Math.max(0, Math.floor(th.got) || 0);
  } else if (th && (th.kind === "stone" || th.kind === "lantern") && th.group != null) {
    const all = things.filter((x) => x.group === th.group && x.kind === th.kind);
    if (all.length > 1) { group = true; need = all.length; got = all.filter((x) => x.lit).length; }
  }
  got = Math.min(need, got);
  return { id: s.thing, kind, got, need, left: need - got, done, group, ...(kind === "way" && a.place ? { words: a.place.row.way } : {}) };
}

/** What is being done, in the run's own words (as the buttons name it: advchests-ui.js buttonText). */
export function titleOf(task) {
  switch (task.kind) {
    case "waystone": return t("Waking the Waystone");
    case "way": return t(task.words.title);
    case "sealed": return t("Breaking the seals");
    case "big": return t("Opening the big chest");
    case "vault": return t("Breaking the vault's word seal");
    case "cart": return t("Uncovering the Muffle cart");
    case "cloaked": return t("Opening the cloaked chest");
    case "shrine": return t("Answering at the word shrine");
    case "stone": return task.group ? t("Lighting the word stones") : t("Lighting the word stone");
    case "lantern": return task.group ? t("Lighting the lanterns") : t("Lighting the lantern");
    case "capsule": return t("Opening the letter capsule");
    case "altar": return t("Answering at the Fog altar");
    case "cracked_jar": return t("Opening the cracked jar");
    case "finish": return t("Worn down: finish it!");
    case "stall": return t("Paying at the stall");
    case "crew_cage": case "crew_buried": return t("Giving a Muffle its words back"); // (prototype adv_crew)
    default: return t("Opening the satchel");
  }
}
/** How far along: the cards still to answer ("3 more cards"); a puzzle's stones or lanterns, how many are lit. */
export function countOf(task) {
  if (task.group) return t("{0} of {1} lit", task.got, task.need);
  return task.left === 1 ? t("1 more card") : t("{0} more cards", task.left);
}
/** The line as the last card is answered. */
export function doneOf(task) {
  switch (task.kind) {
    case "waystone": return t("The Waystone is awake.");
    case "way": return t(task.words.open);
    case "sealed": return t("The seals break.");
    case "big": return t("The big chest opens.");
    case "vault": return t("The vault's word seal breaks.");
    case "cart": return t("The cart's cloths come off.");
    case "cloaked": return t("The cloaked chest opens.");
    case "shrine": return t("The shrine lights up.");
    case "stone": return t("The word stone lights up.");
    case "lantern": return t("The lantern is lit.");
    case "capsule": return t("The capsule pops open.");
    case "stall": return t("Sold!");
    case "altar": return t("The Fog altar answers.");
    case "cracked_jar": return t("The cracked jar opens.");
    case "crew_cage": case "crew_buried": return t("The words are back.");
    default: return t("The satchel opens.");
  }
}
/** The count's words with its number apart ("3" in "3 more cards", wherever the language puts it), so the number can
 * be shown large: [before, number, after]; no number in it: [the words, "", ""]. */
export function numberIn(text) {
  const m = /\d+/.exec(String(text));
  return m ? [text.slice(0, m.index), m[0], text.slice(m.index + m[0].length)] : [String(text), "", ""];
}
/** All of it in one line, for a screen reader. */
export const spoken = (task) => (task.done ? doneOf(task) : `${titleOf(task)}: ${countOf(task)}`);

/**
 * What the pop-up does as the task goes from `prev` (the last one shown, or null) to `task` (now, or null):
 *   "open"    a task begins (or another thing's takes its place): it comes up, with what is already counted
 *   "tick"    an answer counted: the number steps down and a pip fills
 *   "done"    the last card: every pip lit and the "done" line, for DONE_MS
 *   "close"   the cards closed after that last card: nothing more, the "done" line stays its moment
 *   "cancel"  the cards closed early, or the run stopped: gone at once
 *   null      nothing new (an answer too quick to count, a frame with no change)
 */
export function change(prev, task) {
  if (!task) return !prev ? null : prev.done ? "close" : "cancel";
  if (!prev || prev.id !== task.id) return "open";
  if (task.done && !prev.done) return "done";
  if (task.got > prev.got) return "tick";
  return null;
}

/**
 * Where the pop-up sits over the arena's picture: along its foot (nearest the cards, where the eyes are), or along its
 * top when the creature or the thing being opened would be under it there. Told where those are in the picture
 * (`points`: [{y, soft}], px from the picture's top, the creature's feet or a thing's foot; `soft`: the foe fought,
 * which only decides when the creature and the thing leave both sides free), the picture's height, the pop-up's and
 * where its top place begins (`top`: under the mini-map on a phone), it returns "foot" or "top". It keeps `now` while
 * that side is still clear, so it never flips back and forth. A creature with its shield stands about `tall` px over
 * its feet and `under` px below them.
 */
export function sideFor(points, { height, pop, top = 6, now = "foot", gap = 8, tall = 40, under = 12 } = {}) {
  const pts = (points || []).filter((p) => p && Number.isFinite(p.y));
  const footTop = height - pop - gap, topEnd = top + pop + gap;
  const inFoot = (p) => p.y + under > footTop && p.y - tall < height;
  const inTop = (p) => p.y - tall < topEnd && p.y + under > top - gap;
  const other = now === "top" ? "foot" : "top";
  const bad = (side, list) => list.some(side === "foot" ? inFoot : inTop);
  for (const list of [pts.filter((p) => !p.soft), pts.filter((p) => p.soft)]) { // (the creature and the thing, then the foe)
    const here = bad(now, list), there = bad(other, list);
    if (here && !there) return other;
    if (there && !here) return now;
  }
  return now;
}
