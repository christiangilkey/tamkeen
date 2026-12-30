// A button at every secret (switch secret_buttons; Chris, 2026-12-30: "instead of having it just be the creature stand by
// them, there should be like a button. That way that the person knows that it's actually interactable"). What was done by
// standing, waiting or touching is done by the button under Jump, which names it. Where the walking itself is the fun (the ring of
// footprints, the statue's gaze, the crate) and where something else opens it (guards, a mini boss's key, the tide) the
// button is "Look closer" (`info`): it says in one line what to do, and never does anything else.
// No screen code: the words are advsecretbtn-ui.js's. The engine: advbattle.js nearThing (kind "secret"), pressSecret.
import { MOMENT_IDS } from "./advmoments.js";

/** What the button does at a secret one finds by walking up to it. */
const FIND = { wreck: "search", mound: "dig_up", kiln: "open_kiln", bathhouse: "open_door", ink_shaft: "look_down", half_jar: "look_inside", grate: "lift_grate", desk: "open_drawer", wash: "wash", camp: "search_camp", portal: "step_in" };
/** What it does at each marker of a chain. */
const CHAIN = { beacon: "light_cairn", ring: "touch_stone", sluice: "turn_wheel", tide_gates: "turn_wheel", bells: "ring_bell", echo: "touch_crystal", map_room: "raise_flag", chalk: "touch_arrow", seals: "touch_seal" };
const GUARDED = new Set(["tunnel", "fairy", "lava_tube", "cairn", "postern", "shaft"]);
/** What the key does at its lock (advlocks.js; feather_door is Cibola's). */
const LOCK = { lamp_door: "hang_lamp", bell_post: "hang_bell", bowl_mat: "put_hat", foul_spring: "fit_horn", drum_frame: "mend_drum", filling_pool: "plug_hole", two_lock_door: "open", feather_door: "fit_feather" };
const MOMENTS = new Set(MOMENT_IDS);
/** Every kind that has a button here. (The word stones and lanterns are chests with a button of their own.) */
export const BUTTON_KINDS = [...Object.keys(FIND), ...Object.keys(CHAIN), ...GUARDED, ...Object.keys(LOCK), ...MOMENTS, "falls", "stair", "plates", "dig_sign", "gazer", "worn_ring", "bud", "rock_door"];
/** px from the creature's feet: at a thing, at a marker or patch (they lie close together), and "Look closer"; `door`: about two tiles from the front or the sides of one 64 px wide. */
export const REACH = { thing: 28, mark: 24, look: 46, door: 66 };
/** Once offered, it stays till the creature is this many times as far: it must not blink out from under the thumb. */
export const KEEP = 1.4;

/** Whether walking still does it: only what the walking itself is about, or what is done already. */
export const byWalking = (t) => !!CHAIN[t.kind] || ["gazer", "worn_ring", "plates", "word_stones", "lantern_chain", "drum_ring", "dig_sign"].includes(t.kind) || (MOMENTS.has(t.kind) && !!t.late);

/** What secret `t` offers now: [{key, x, y, r, act, mark?, patch?, info?}]. `ready()`: whether its lock may open (`why` says no). */
export function offersOf(t, { ready = () => "", ebb = false } = {}) {
  if (!t || t.hidden) return [];
  const at = (act, o = {}) => ({ key: `${t.id}:${o.sub || act}`, thing: t.id, x: t.x, y: t.y, r: REACH.thing, act, ...o });
  const look = (say, o = {}) => at("look", { r: REACH.look, info: say, ...o });
  if (t.open) return t.kind === "fairy" && t.heal ? [look("heal", { r: Math.max(REACH.look, t.r || 0) })] : []; // (won, it heals whoever stands in it: that is said, for as long as it is there)
  if (FIND[t.kind]) return [at(FIND[t.kind])];
  if (CHAIN[t.kind]) return t.done ? [] : [...t.marks.flatMap((m, k) => (m.lit ? [] : [at(CHAIN[t.kind], { sub: `m${k}`, mark: k, x: m.x, y: m.y, r: REACH.mark })])), look("near")];
  if (MOMENTS.has(t.kind)) return t.on && !t.late ? [at("search_here", { r: 30 })] : [];
  if (GUARDED.has(t.kind)) return t.walk ? [at("look_inside")] : [look("guards")];
  if (t.kind === "two_lock_door") { const why = ready(); return [at(why ? "locked" : "open", { y: t.y + 6, r: REACH.door, ...(why ? { info: "near" } : {}) })]; }
  if (LOCK[t.kind]) { const why = ready(); return why ? [look(why, { y: t.y + 8 })] : [at(LOCK[t.kind], { y: t.y + 8, r: 34 })]; }
  switch (t.kind) {
    case "falls": return [at("behind_falls", { y: t.y + 14, r: 34 })];
    case "stair": return [ebb ? at("go_down") : look("near")];
    case "plates": return t.done ? [] : [look("near", { x: t.crate.x, y: t.crate.y, sub: "crate" }), look("near", { sub: "plate" })];
    case "dig_sign": return t.found ? [] : [at("read_sign", { info: "dig", r: 34 }), ...t.patches.flatMap((p, k) => (p.dug ? [] : [at("dig_here", { sub: `p${k}`, patch: k, x: p.x, y: p.y, r: REACH.mark })]))];
    case "gazer": return [look("gaze")];
    case "worn_ring": return [look("ring")];
    case "bud": return t.stage >= 4 ? [at("look_inside")] : [look("bud")];
    case "rock_door": return [at("push_stone", { y: t.y + 6, r: 20 })];
    default: return [];
  }
}
/** The offer the button shows: the nearest that does something, then the nearest that explains; the one shown last (`kept`, its key)
 * while it is still near. `f`: the creature's feet. */
export function nearest(offers, f, kept = null) {
  let best = null, d0 = Infinity;
  for (const info of [false, true]) {
    for (const o of offers) { const d = Math.hypot(o.x - f.x, o.y - f.y); if (!!o.info === info && d < o.r && d < d0) { best = { ...o, d }; d0 = d; } }
    if (best) return best;
  }
  const k = kept && offers.find((o) => o.key === kept), d = k ? Math.hypot(k.x - f.x, k.y - f.y) : Infinity;
  return k && d < k.r * KEEP ? { ...k, d } : null;
}
