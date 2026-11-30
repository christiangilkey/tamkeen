// Where to cast and which bait (prototype "fish_spots"; the owner's pick 4B, 2026-11-30: "spots plus which bait").
// Pure: no screen code (fishing.js picks the fish by it, fishing-ui.js shows the two chips, cue.js offers them).
//
// Both only change WHICH KIND of fish bites, for the Fishdex or the week's biggest catch. Never the word asked or its
// order (the pond's round decides), never the rarity (loot.js rolls the answer), never coins or pearls (by rarity).
// Nobody has to choose: open water and any bait is the pond's usual mix and bait used as before.
//
//   Where to cast (within the pond):
//     Open water  the pond's usual mix (the default)
//     Shallows    mostly small fish
//     Deep water  mostly big ones (trophy size), the rarer kinds a little less often
//     Reeds       the rarer kinds of each size, but smaller fish
//   Which bait (made from the farm's crops, farmuses.js makeBait: the crop's kind decides the bait):
//     Root bait   (roots, bulbs, mushrooms) the bottom feeders
//     Berry bait  (berries, fruit, vines, gourds, flowers) the fish that feed at the surface
//     Grain bait  (grain, stalks, leaves, herbs) the ones in between
//   Any bait still gives the pond's x1.25 luck as before, one bait a fish landed.

import { FISH, fishById, fishOf } from "./fishdata.js";
import { feature } from "../prototype.js";

export const spotsOn = () => feature("fish_spots");

export const SPOTS = [
  { id: "", name: "Open water", text: "The pond's usual mix." },
  { id: "shallows", name: "Shallows", text: "Mostly small fish.", sizes: [2.2, 1, 0.35] },
  { id: "deep", name: "Deep water", text: "Mostly big fish, the rarer kinds a little less often.", sizes: [0.35, 1, 2.2], rare: [1, 0.8, 0.7] },
  { id: "reeds", name: "Reeds", text: "The rarer kinds of each size, but smaller fish.", sizes: [1.4, 1, 0.6], rare: [1, 1.7, 2.6] },
];
export const spotById = (id) => SPOTS.find((s) => s.id === id) || SPOTS[0];

export const BAITS = [
  { id: "root", name: "Root bait", zone: "bottom", from: ["root", "bulb", "mushroom"], text: "Bottom feeders bite more." },
  { id: "berry", name: "Berry bait", zone: "surface", from: ["bush", "tree", "vine", "gourd", "flower"], text: "Fish that feed at the surface bite more." },
  { id: "grain", name: "Grain bait", zone: "middle", from: ["grain", "stalk", "leafy", "herb"], text: "Fish that swim in between bite more." },
];
export const baitById = (id) => BAITS.find((b) => b.id === id) || null;
/** The bait a crop of kind `kind` makes. */
export const baitForKind = (kind) => BAITS.find((b) => b.from.includes(kind)) || BAITS[2];
/** A bait's pull on the fish of its zone (their weight among the fish of their size). */
export const BAIT_PULL = 3;

/** Where each fish feeds (the guardians: anywhere, untouched by bait). */
export const ZONE = {
  guppy: "surface", clownfish: "middle", ray: "bottom", seahorse: "middle", goby: "bottom", tang: "surface", lionfish: "middle", marlin: "surface",
  minnow: "surface", koi: "middle", pike: "middle", betta: "surface", tadpole: "surface", perch: "middle", catfish: "bottom", sturgeon: "bottom",
  tetra: "surface", puffer: "middle", gar: "middle", cinder_goby: "bottom", flame_betta: "surface", snapper: "middle", smoke_catfish: "bottom", arowana: "surface",
  danio: "surface", angelfish: "middle", eel: "bottom", static_shrimp: "bottom", killifish: "surface", thunder_perch: "middle", plasma_lionfish: "middle", swordfish: "surface",
  loach: "bottom", trout: "surface", coelacanth: "bottom", quartz_crab: "bottom", opal_tetra: "surface", slate_catfish: "bottom", cichlid: "middle", iron_sturgeon: "middle",
  moonfish: "surface", angler: "bottom", ghost_koi: "middle", twilight_tetra: "surface", wisp_jelly: "surface", shadow_betta: "middle", discus: "middle", nebula_shark: "bottom",
};
export const zoneOf = (id) => ZONE[id] || "";

// ---------- the bait in the farm: state.farm.bait (all of it, as before) and state.farm.baits (how much of each) ----------

/**
 * The bait in hand by kind: {root, berry, grain, plain}. `farm.bait` stays the whole count (older copies of the app read
 * and spend it); `farm.baits` says how much of it is which kind, and the rest is plain bait (made before kinds, or
 * spent by an older copy: then the kinds are trimmed to fit, the biggest first).
 */
export function baitsOf(state) {
  const f = state.farm && typeof state.farm === "object" ? state.farm : null;
  const total = Math.max(0, Math.floor(Number(f && f.bait) || 0));
  const raw = f && f.baits && typeof f.baits === "object" && !Array.isArray(f.baits) ? f.baits : {};
  const out = { plain: 0 };
  for (const b of BAITS) out[b.id] = Math.max(0, Math.floor(Number(raw[b.id]) || 0));
  let over = BAITS.reduce((n, b) => n + out[b.id], 0) - total;
  while (over > 0) { const big = BAITS.reduce((a, b) => (out[b.id] > out[a.id] ? b : a)); out[big.id]--; over--; }
  out.plain = total - BAITS.reduce((n, b) => n + out[b.id], 0);
  return out;
}
/** Save the kinds back (only those with some left). */
function keepBaits(state, b) {
  const out = {};
  for (const k of BAITS) if (b[k.id] > 0) out[k.id] = b[k.id];
  state.farm.baits = out;
}
/** A crop of kind `kind` made into `n` bait (farmuses.makeBait has added them to `farm.bait` already). */
export function addBait(state, kind, n) {
  if (!state.farm) return;
  const b = baitsOf(state);
  const k = baitForKind(kind);
  b[k.id] += Math.max(0, Math.min(n, b.plain)); // (no more than the bait just made: at the most bait one can hold, fewer)
  keepBaits(state, b);
}
/**
 * The bait a fish landed uses: the picked kind if there is some, else plain bait, else the kind there is most of. Takes
 * it from `farm.baits` (the caller takes one from `farm.bait`, as before). Returns the kind used ("" plain), or null
 * when there is no bait at all.
 */
export function spendBait(state, pick = "") {
  const b = baitsOf(state);
  const total = b.plain + BAITS.reduce((n, k) => n + b[k.id], 0);
  if (total <= 0) return null;
  let used = "";
  if (pick && b[pick] > 0) used = pick;
  else if (b.plain <= 0) used = BAITS.reduce((a, k) => (b[k.id] > b[a.id] ? k : a)).id;
  if (used) { b[used]--; keepBaits(state, b); }
  return used;
}

// ---------- the choice, kept in state.fishing (fishing.js cleanFishing keeps `spot` and `bait`) ----------

/** The tilt a pond's odds take: {spot, bait} (bait only while some of that kind is in hand); empty with the rule off. */
export function tiltOf(state) {
  if (!spotsOn()) return null;
  const f = state.fishing || {};
  const spot = spotById(f.spot).id;
  const bait = baitById(f.bait) && baitsOf(state)[f.bait] > 0 ? f.bait : "";
  return spot || bait ? { spot, bait } : null;
}

/** Multipliers for one fish, by where it is cast and the bait: [size factor, kind factor]. */
export function tiltFor(fish, tilt) {
  if (!tilt || !fish || fish.guardian) return [1, 1];
  const s = spotById(tilt.spot);
  const size = s.sizes ? s.sizes[fish.size - 1] : 1;
  let kind = s.rare ? s.rare[fish.rare || 0] : 1;
  const b = baitById(tilt.bait);
  if (b && zoneOf(fish.id) === b.zone) kind *= BAIT_PULL;
  return [size, kind];
}

// ---------- what a choice would do, for the chips and the rings (cue.js) ----------

/** The pond's kinds never caught yet (no tier of them in the Fishdex), the guardian left out. */
export function missingKinds(state, pond) {
  const dex = (state.fishing && state.fishing.dex) || {};
  return fishOf(pond).filter((f) => !f.guardian && !dex[f.id]);
}

/**
 * The chance that a due word's fish (class "m") is one of `ids`, with `tilt` ({spot, bait} or null), using `odds`
 * (fishing.kindOdds: (pond, cls, tilt) -> {id: p}).
 */
export const chanceOf = (odds, pond, ids, tilt) => { const o = odds(pond, "m", tilt); return ids.reduce((n, id) => n + (o[id] || 0), 0); };

/**
 * Is there a clear gain in choosing where to cast? The spot that most raises the chance of a kind never caught, when it
 * is at least 1.4 times the chance where the line goes now. {kind: "spot", key, pick: spot id, gain, missing: [fish]},
 * or null.
 */
export function spotOffer(state, pond, odds) {
  if (!spotsOn()) return null;
  const miss = missingKinds(state, pond).map((f) => f.id);
  if (!miss.length) return null;
  const now = tiltOf(state);
  const base = chanceOf(odds, pond, miss, now);
  const bait = now ? now.bait : "";
  let best = null;
  for (const s of SPOTS) {
    if (s.id === (now ? now.spot : "")) continue;
    const p = chanceOf(odds, pond, miss, { spot: s.id, bait });
    if (!best || p > best.p) best = { s, p };
  }
  if (!best || best.p < base * 1.4) return null;
  return { kind: "spot", key: `spot:${pond}:${miss.join(",")}:${now ? now.spot : ""}`, pick: best.s.id, gain: best.p / Math.max(base, 0.001), missing: miss.map(fishById) };
}

/** The same for the bait: a kind of bait in hand that pulls toward a kind never caught. */
export function baitOffer(state, pond, odds) {
  if (!spotsOn()) return null;
  const miss = missingKinds(state, pond).map((f) => f.id);
  if (!miss.length) return null;
  const have = baitsOf(state);
  const now = tiltOf(state);
  const base = chanceOf(odds, pond, miss, now);
  const spot = now ? now.spot : "";
  let best = null;
  for (const b of BAITS) {
    if (!(have[b.id] > 0) || (now && now.bait === b.id)) continue;
    const p = chanceOf(odds, pond, miss, { spot, bait: b.id });
    if (!best || p > best.p) best = { b, p };
  }
  if (!best || best.p < base * 1.4) return null;
  return { kind: "bait", key: `bait:${pond}:${miss.join(",")}:${now ? now.bait : ""}`, pick: best.b.id, gain: best.p / Math.max(base, 0.001), missing: miss.map(fishById) };
}

/** Every fish has a zone (a test checks it). */
export const unzoned = () => FISH.filter((f) => !f.guardian && !ZONE[f.id]).map((f) => f.id);
