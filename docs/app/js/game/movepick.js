// Choosing a creature's four battle moves (the Creatures page, movesui.js), as plain rules with no screen code.
// Like a handheld monster game's move list: four slots, and a move is only ever put in or swapped out on purpose.
// A move that doesn't fit is never dropped silently: when all four slots are full the screen asks which one to
// replace. Every creature keeps at least one attacking move.
//
// The four are kept in `g.moves` as move ids (the same list battle.js `loadout` reads and friends receive, checked
// by remote.js): slot 0 is the battle's A button, 1 B, 2 X and 3 Y (livebattle-ui.js PLACES).

import { LIVE_FORMS, LIVE_STYLE_TEXT, MOVES, MOVE_STYLES, V2_ATTACKS, liveMove } from "./data.js";
import { TERRAIN as GROUND } from "./battlemap.js";
import { reachOf } from "./livebattle.js";
import { feature } from "../prototype.js";

// The rebalanced moves (prototype "battle_moves_v2"): a move's numbers and shape as it works with them.
const V2 = () => feature("battle_moves_v2");

export const SLOTS = 4;
// How the slots are laid out on the card, row by row: the battle screen's X Y over A B, so a move sits where its
// button is in a battle.
export const SLOT_ORDER = [2, 3, 0, 1];
// How much faster a speed power-up makes a creature (livebattle.js HASTE, 1.3; a test keeps the two the same).
export const HASTE_UP = 30;

const find = (id) => MOVES.find((m) => m.id === id) || null;
const attacks = (id) => (find(id) || {}).kind === "attack";

/** The slots as they are now, cleaned: real moves only, each once, at most four. */
export function slotsOf(ids) {
  const out = [];
  for (const id of Array.isArray(ids) ? ids : []) if (find(id) && !out.includes(id) && out.length < SLOTS) out.push(id);
  return out;
}

/** True when the move in slot `at` is the only attacking move of the four (so it can only be swapped for another attack). */
export function onlyAttack(slots, at) {
  return attacks(slots[at]) && slots.filter((id, i) => i !== at && attacks(id)).length === 0;
}

/**
 * Why `id` can't go into slot `at` (or into a free slot, when `at` is null), or "" when it can:
 * "unknown" (no such move), "already" (it is one of the four), "full" (all four are taken, or with `v2` there is no room
 * for one more of its kind: ask which to replace), "attack" (it would leave no attacking move). With `v2` (the
 * rebalanced moves, prototype "battle_moves_v2": at most three attacks and one other move) also "attacks" (it would make a
 * fourth attack) and "other" (it would make a second move that isn't an attack).
 */
export function whyNot(slots, id, at = null, { v2 = false } = {}) {
  if (!find(id)) return "unknown";
  if (slots.includes(id)) return "already";
  const free = at === null || at >= slots.length;
  if (free && slots.length >= SLOTS) return "full";
  if (!free && !attacks(id) && onlyAttack(slots, at)) return "attack";
  if (v2) {
    const after = free ? [...slots, id] : slots.map((x, i) => (i === at ? id : x));
    const n = after.filter(attacks).length;
    if (n > V2_ATTACKS || after.length - n > 1) return free ? "full" : n > V2_ATTACKS ? "attacks" : "other";
  }
  return "";
}

/**
 * Put `id` among the four: into slot `at` (replacing the move there), or with `at` null into the first free slot.
 * Returns { slots, problem }: the new four (the old ones, unchanged, when there is a problem) and whyNot's answer.
 */
export function useMove(slots, id, at = null, opts = {}) {
  const now = slotsOf(slots);
  const problem = whyNot(now, id, at, opts);
  if (problem) return { slots: now, problem };
  const next = now.slice();
  if (at === null || at >= next.length) next.push(id);
  else next[at] = id;
  return { slots: next, problem: "" };
}

/** The moves it knows but doesn't use, strongest attacks first (as battle.js tops up a loadout). */
export function benched(known, slots) {
  return known.filter((m) => !slots.includes(m.id))
    .sort((a, b) => (b.kind === "attack") - (a.kind === "attack") || b.power - a.power || a.name.localeCompare(b.name));
}

/**
 * A move's numbers for its details, in English (the screen translates them): its kind, what it does in one number,
 * and how long it waits before it can be used again in a live battle.
 * { kind: "Strike", effect: { label: "Power", value: "55" }, wait: 2.2, text: what the style does }
 */
export function moveFacts(m) {
  const live = liveMove(m, { v2: V2() });
  let effect;
  if (m.kind === "attack") effect = { label: "Power", value: String(V2() ? live.power : m.power) };
  else if (m.kind === "guard") effect = { label: "Blocks", value: `${Math.min(75, m.power)}%` };
  else if (m.kind === "heal") effect = { label: "Heals", value: `${V2() ? live.power : m.power}%` };
  else if (m.kind === "boost") effect = m.buff === "spd" ? { label: "Speed", value: `+${HASTE_UP}%` } : { label: "Attack", value: `+${m.power}%` };
  else effect = { label: "Ground", value: (GROUND[live.terrain] || {}).name || "", name: true };
  return { kind: MOVE_STYLES[m.style].name, effect, wait: live.cooldown, text: LIVE_STYLE_TEXT[m.style] || MOVE_STYLES[m.style].text };
}

/** The element a move takes in battle: its own, the creature's for a move of "its own element", or null for a plain one. */
export const moveElement = (m, g) => (m.own ? g.type : m.element || null);

// ---------- a move's label (prototype "move_labels") ----------
// The owner (2026-11-28): "each move should be annotated with its range: long range, medium range, short range, and a
// description if it's a beam or whatever ... it should tell you attack or defence, and also the type of attack".
// The range comes from how far the move really lands (livebattle.js reachOf, straight across, on a rival standing
// still): ring waves reach 70-76 px, cone waves 124, rushes and the quick jab 136-196, everything else 240 or more.
export const RANGES = [
  { id: "short", upTo: 130, name: "Short range", tag: "Short" },
  { id: "medium", upTo: 210, name: "Medium range", tag: "Mid" },
  { id: "long", upTo: Infinity, name: "Long range", tag: "Long" },
];
// What a move is for: an attack, a defence (a guard or a heal), a boost (a power-up) or ground (a terrain move).
export const ROLES = {
  attack: { name: "Attack", tag: "ATK" },
  defence: { name: "Defence", tag: "DEF" },
  boost: { name: "Boost", tag: "BUFF" },
  ground: { name: "Ground", tag: "GROUND" },
};

/**
 * A move's label, in English (the screen translates each piece): what it is for, its shape and how far it reaches.
 * { role: "attack", shape: "Beam", range: RANGES[2] (null for a move on the user itself), reach: 277 (px), text: one
 *   line on how it works }
 */
export function moveTag(m) {
  const live = liveMove(m, { v2: V2() });
  const role = m.kind === "attack" ? "attack" : m.kind === "guard" || m.kind === "heal" ? "defence" : m.kind === "boost" ? "boost" : "ground";
  const shape = m.kind === "attack" ? LIVE_FORMS[live.form].name
    : m.kind === "guard" ? "Shield" : m.kind === "heal" ? "Heal"
      : m.kind === "boost" ? (m.buff === "spd" ? "Speed-up" : "Power-up")
        : (GROUND[live.terrain] || {}).name || "Ground";
  const onSelf = live.form === "self" || (live.form === "terrain" && live.where === "self");
  const reach = onSelf ? 0 : Math.round(reachOf(live, 1, 0));
  const text = m.kind === "attack" ? LIVE_FORMS[live.form].text : LIVE_STYLE_TEXT[m.style] || MOVE_STYLES[m.style].text;
  return { role, shape, range: onSelf ? null : RANGES.find((r) => reach <= r.upTo), reach, text };
}
