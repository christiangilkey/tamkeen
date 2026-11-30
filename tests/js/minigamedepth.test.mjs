// Deeper mini-games, optional decisions (the owner's picks, 2026-11-30): ring cues on the thing itself for clear gains,
// two at a time (cue.js, prototype "decision_cues"); where to cast and which bait (fishspots.js, prototype
// "fish_spots"); planting with friends and a few clashes (companionrule.js + companions.js, prototype
// "farm_companions"). The rule over all of it: the game plays itself as before, and with nobody choosing (or the
// prototypes off) everything is exactly as it was. Choices change which kind of fish or how fast a plant grows, never
// the word asked, its order, or a roll's rarity.
import { test } from "node:test";
import assert from "node:assert/strict";
import { CROPS, cropById, farmOf, fieldSize, grow, inSeason, plant } from "../../web/js/game/farm.js";
import { seedFor, setPlan } from "../../web/js/game/farmloop.js";
import { makeBait } from "../../web/js/game/farmuses.js";
import { COMPANION_MAX, COMPANION_MIN, companionAt, friendFor, friendOffers, neighbours, pairEffect, patchGain, pctLabel } from "../../web/js/game/companions.js";
import { BAITS, SPOTS, ZONE, addBait, baitOffer, baitsOf, spendBait, spotOffer, tiltOf, unzoned } from "../../web/js/game/fishspots.js";
import { FISH, KIND_WEIGHT, PONDS, fishOf } from "../../web/js/game/fishdata.js";
import { cleanFishing, fishingOf, kindOdds, land, pondShadows } from "../../web/js/game/fishing.js";
import { MAX_CUES, resetCues, settle, shownCues } from "../../web/js/game/cue.js";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { newGenome } from "../../web/js/game/genome.js";

const day = new Date(2026, 9, 28, 12); // (a Wednesday: summer that week)
// on: as on the owner's devices; off: as before these features, released or not (so the "as before" checks still check
// something once they are released)
const IDS = ["decision_cues", "fish_spots", "farm_companions"];
const RELEASED = Object.fromEntries(IDS.map((id) => [id, PROTOTYPES[id].released]));
const prototypes = (on) => {
  if (on) globalThis.localStorage = { getItem: (k) => (k === "tamkeenPrototype" ? "1" : null), setItem() {}, removeItem() {} };
  else delete globalThis.localStorage;
  for (const id of IDS) PROTOTYPES[id].released = on ? RELEASED[id] : false;
};
function game() {
  const c = newGenome(777, "grove");
  c.growth = 0.5;
  const s = { review: {}, stats: {}, day: { key: "2026-10-28" }, items: {}, roster: [c], active: 0, creature: c, coins: 0, owned: [], decor: [], tags: [] };
  farmOf(s);
  return s;
}
const near = (a, b) => Math.abs(a - b) < 1e-9;

test("the three prototypes are waiting for the owner (released: false)", () => {
  for (const id of ["decision_cues", "fish_spots", "farm_companions"]) assert.equal(PROTOTYPES[id] && PROTOTYPES[id].released, false, id);
});

// ---------- planting with friends ----------

test("friends and clashes: the owner's table, both ways round", () => {
  assert.equal(pairEffect("root", "leafy"), 0.25);
  assert.equal(pairEffect("leafy", "root"), 0.25);
  assert.equal(pairEffect("vine", "stalk"), 0.25, "beans by the corn");
  assert.equal(pairEffect("leafy", "tree"), 0.25, "a tree shades leafy greens");
  assert.equal(pairEffect("bush", "herb"), 0.15, "an herb helps anything");
  assert.equal(pairEffect("root", "flower"), 0.15, "so does a flower");
  assert.equal(pairEffect("gourd", "gourd"), -0.2, "two gourds sprawl over each other");
  assert.equal(pairEffect("root", "bulb"), -0.2);
  assert.equal(pairEffect("bush", "grain"), 0, "most pairs do nothing");
  assert.deepEqual(neighbours("0,0", [3, 3]).sort(), ["0,1", "1,0"], "only the plots touching it, inside the field");
  assert.equal(neighbours("1,1", [3, 3]).length, 4);
  assert.equal(pctLabel(0.25), "+25%");
  assert.equal(pctLabel(-0.2), "−20%");
});

test("a plant's share from its neighbours is capped at +50% and -30%", () => {
  prototypes(true);
  const s = game();
  const f = farmOf(s);
  const at = (key, id) => { f.plots[key] = { crop: id, m: 0, days: 0, last: 0, planted: 0 }; };
  at("1,1", "carrot");
  for (const k of ["0,1", "2,1", "1,0", "1,2"]) at(k, "lettuce"); // four friends: +100% before the cap
  assert.equal(companionAt(s, "1,1").pct, COMPANION_MAX);
  assert.equal(companionAt(s, "1,1").friends.length, 4);
  for (const k of ["0,1", "2,1", "1,0", "1,2"]) at(k, "onion"); // four clashes: -80% before the cap
  assert.equal(companionAt(s, "1,1").pct, COMPANION_MIN);
  assert.equal(companionAt(s, "1,1").clashes.length, 4);
  prototypes(false);
});

test("growth: with the prototype off every word grows every plant exactly as before; on, friends grow faster and clashes slower", () => {
  for (const on of [false, true]) {
    prototypes(on);
    const s = game();
    const f = farmOf(s);
    f.seeds = { corn: 1, beans: 1, tomato: 1, cucumber: 2 };
    for (const [k, id] of [["0,0", "corn"], ["1,0", "beans"], ["0,2", "tomato"], ["1,2", "cucumber"], ["2,2", "cucumber"]]) assert.equal(plant(s, k, id, day), "");
    const got = grow(s, 1, day);
    if (!on) {
      const amounts = Object.values(got);
      assert.ok(amounts.every((x) => near(x, amounts[0])), "every plant the same, as before");
    } else {
      assert.ok(near(got["1,0"], got["0,2"] * 1.25), "beans by the corn: +25%");
      assert.ok(near(got["0,0"], got["0,2"] * 1.25), "and the corn by the beans");
      assert.ok(near(got["1,2"], got["0,2"] * 0.8), "two cucumbers side by side: -20%");
    }
  }
  prototypes(false);
});

test("a friend for an empty plot is suggested only when it clearly beats what the next card would plant", () => {
  prototypes(true);
  const s = game();
  const f = farmOf(s);
  const glow = { glow: 0 }; // (no glow: only seeds in the tray count)
  f.seeds = { corn: 1, beans: 1, tomato: 5 };
  assert.equal(plant(s, "0,0", "corn", day), "");
  assert.equal(seedFor(s, glow, "1,0", null, day).crop.id, "tomato", "left alone, the tray's commonest seed goes in, as before");
  const o = friendFor(s, glow, "1,0", null, day);
  assert.ok(o, "beans by the corn is worth a ring");
  assert.equal(o.crop.id, "beans");
  assert.equal(o.plot, "1,0");
  assert.equal(o.pct, 0.5, "the beans +25%, and the corn beside them +25%");
  assert.equal(o.was.crop.id, "tomato");
  assert.equal(patchGain(s, "1,0", cropById("basil")), 0.15, "an herb gets nothing from the corn, but helps it: still worth counting");
  assert.equal(friendFor(s, glow, "2,2", null, day), null, "nothing next to it: no ring");
  setPlan(s, "1,0", "beans"); // (taken: the plot's plan, the next card plants it)
  assert.equal(seedFor(s, glow, "1,0", null, day).crop.id, "beans");
  assert.equal(friendFor(s, glow, "1,0", null, day), null, "once chosen, the ring goes");
  prototypes(false);
  assert.deepEqual(friendOffers(s, glow, null, day), [], "prototype off: never a suggestion");
});

// ---------- where to cast and which bait ----------

test("every fish has a place it feeds (the bait's pull), the guardians left out", () => {
  assert.deepEqual(unzoned(), []);
  for (const id of Object.keys(ZONE)) assert.ok(FISH.some((f) => f.id === id), `${id} is a fish`);
  for (const p of PONDS) for (const b of BAITS) assert.ok(fishOf(p.id).some((f) => ZONE[f.id] === b.zone), `${p.id} has ${b.zone} fish`);
});

test("the odds: no tilt is the pond's usual mix; a tilt changes only which kind, never the guardian's chance", () => {
  for (const p of PONDS) for (const cls of ["s", "m", "l", "boss"]) {
    const base = kindOdds(p.id, cls);
    assert.deepEqual(kindOdds(p.id, cls, null), base);
    assert.deepEqual(kindOdds(p.id, cls, { spot: "", bait: "" }), base, "open water, any bait: as before");
    for (const spot of SPOTS.map((x) => x.id)) for (const bait of ["", ...BAITS.map((b) => b.id)]) {
      const o = kindOdds(p.id, cls, { spot, bait });
      assert.ok(near(Object.values(o).reduce((a, b) => a + b, 0), 1), "still adds up to 1");
      const g = fishOf(p.id).find((f) => f.guardian);
      if (g) assert.ok(near(o[g.id], base[g.id]), "the guardian as rare as ever");
    }
  }
  // what each choice is for
  const sum = (o, pick) => fishOf("grove").filter(pick).reduce((n, f) => n + o[f.id], 0);
  const base = kindOdds("grove", "m");
  assert.ok(sum(kindOdds("grove", "m", { spot: "shallows" }), (f) => f.size === 1) > sum(base, (f) => f.size === 1) * 1.5, "Shallows: small fish");
  assert.ok(sum(kindOdds("grove", "m", { spot: "deep" }), (f) => f.size === 3) > sum(base, (f) => f.size === 3) * 1.5, "Deep water: big fish");
  assert.ok(sum(kindOdds("grove", "m", { spot: "reeds" }), (f) => f.rare === 2) > sum(base, (f) => f.rare === 2) * 1.8, "Reeds: the rarer kinds");
  assert.ok(sum(kindOdds("grove", "m", { bait: "root" }), (f) => ZONE[f.id] === "bottom") > sum(base, (f) => ZONE[f.id] === "bottom") * 1.5, "root bait: bottom feeders");
  assert.equal(KIND_WEIGHT.length, 3);
});

test("the shadows: the same words in the same order, whatever is chosen; with the prototype off a saved choice does nothing", () => {
  const vocab = Array.from({ length: 30 }, (_, i) => ({ uid: `w${i}`, text: `palabra${i}`, meaning: `meaning number ${i}`, lang: "es" }));
  const s = game();
  farmOf(s).bait = 5; // (bait in hand: x1.25 luck, as before)
  const plain = pondShadows(s, vocab, { pond: "grove", now: day });
  fishingOf(s).spot = "reeds";
  fishingOf(s).bait = "root";
  farmOf(s).baits = { root: 5 };
  prototypes(false);
  assert.equal(tiltOf(s), null);
  assert.deepEqual(pondShadows(s, vocab, { pond: "grove", now: day }), plain, "off: exactly as before");
  prototypes(true);
  assert.deepEqual(tiltOf(s), { spot: "reeds", bait: "root" });
  const tilted = pondShadows(s, vocab, { pond: "grove", now: day });
  assert.deepEqual(tilted.shadows.map((x) => [x.uid, x.cls, x.luck]), plain.shadows.map((x) => [x.uid, x.cls, x.luck]), "the words, their order and luck never change");
  farmOf(s).baits = {}; // (no root bait left: its pull stops)
  assert.deepEqual(tiltOf(s), { spot: "reeds", bait: "" });
  prototypes(false);
});

test("bait by kind: made from a crop's kind, the picked kind spent first, plain bait before the rest, older copies trimmed", () => {
  prototypes(true);
  const s = game();
  const f = farmOf(s);
  f.barn = { carrot: 2, "carrot:0": 2, "strawberry:0": 1 };
  assert.equal(makeBait(s, "carrot:0", day), "");
  assert.equal(makeBait(s, "strawberry:0", day), "");
  assert.equal(f.bait, 6);
  assert.deepEqual(baitsOf(s), { plain: 0, root: 3, berry: 3, grain: 0 });
  assert.equal(spendBait(s, "berry"), "berry");
  f.bait--;
  assert.deepEqual(baitsOf(s), { plain: 0, root: 3, berry: 2, grain: 0 });
  assert.equal(spendBait(s, ""), "root", "nothing picked and no plain bait: the kind there is most of");
  f.bait--;
  // an older copy of the app spent two without knowing kinds: the kinds are trimmed to fit, the biggest first
  f.bait -= 2;
  const b = baitsOf(s);
  assert.equal(b.root + b.berry + b.grain + b.plain, f.bait);
  // bait made before kinds is plain bait, used before any kind when none is picked
  const t = game();
  farmOf(t).bait = 4;
  addBait(t, "root", 2); // (as if two of the four were root bait)
  assert.deepEqual(baitsOf(t), { plain: 2, root: 2, berry: 0, grain: 0 });
  assert.equal(spendBait(t, ""), "", "plain first");
  prototypes(false);
});

test("landing a fish spends one bait as before, of the picked kind; the luck from bait is unchanged", () => {
  prototypes(true);
  const s = game();
  farmOf(s).bait = 4;
  farmOf(s).baits = { root: 2, grain: 2 };
  fishingOf(s).bait = "grain";
  land(s, { pond: "grove", sp: "minnow", tier: 0 }, () => 0.5, day);
  assert.equal(farmOf(s).bait, 3);
  assert.deepEqual(farmOf(s).baits, { root: 2, grain: 1 });
  prototypes(false);
  land(s, { pond: "grove", sp: "minnow", tier: 0 }, () => 0.5, day);
  assert.equal(farmOf(s).bait, 2, "off: one bait a fish, as before");
});

test("the saved choice is cleaned: only real spots and baits", () => {
  assert.deepEqual([cleanFishing({}).spot, cleanFishing({}).bait], ["", ""]);
  assert.deepEqual([cleanFishing({ spot: "deep", bait: "berry" }).spot, cleanFishing({ spot: "deep", bait: "berry" }).bait], ["deep", "berry"]);
  assert.deepEqual([cleanFishing({ spot: "lava", bait: "<b>" }).spot, cleanFishing({ spot: "lava", bait: "<b>" }).bait], ["", ""]);
});

test("a ring for where to cast or the bait only when a kind never caught gets clearly likelier", () => {
  prototypes(true);
  const s = game();
  assert.equal(spotOffer(s, "grove", kindOdds), null, "nothing caught yet: every fish is new wherever the line goes, so no ring");
  for (const f of fishOf("grove")) if (!f.rare) fishingOf(s).dex[f.id] = 1; // (the usual ones caught; the rarer kinds not yet)
  const o = spotOffer(s, "grove", kindOdds);
  assert.ok(o, "the rarer kinds still to catch: the Reeds pay");
  assert.equal(o.pick, "reeds");
  assert.equal(o.kind, "spot");
  assert.ok(o.gain >= 1.4);
  assert.equal(baitOffer(s, "grove", kindOdds), null, "no bait in hand: no bait ring");
  farmOf(s).bait = 3;
  farmOf(s).baits = { root: 3 };
  for (const f of fishOf("grove")) if (f.id !== "catfish" && f.id !== "sturgeon") fishingOf(s).dex[f.id] = 1; // (only bottom feeders left)
  const b = baitOffer(s, "grove", kindOdds);
  assert.ok(b && b.pick === "root", "root bait pulls the bottom feeders still to catch");
  // every kind caught: nothing to gain, no ring
  for (const f of fishOf("grove")) fishingOf(s).dex[f.id] = 1;
  assert.equal(spotOffer(s, "grove", kindOdds), null);
  assert.equal(baitOffer(s, "grove", kindOdds), null);
  prototypes(false);
  assert.equal(spotOffer(game(), "grove", kindOdds), null, "prototype off: no ring");
});

// ---------- the cues ----------

test("cues: the two best offers, none answered already, none with the prototype off", () => {
  resetCues();
  const offers = [{ key: "a", gain: 1.5 }, { key: "b", gain: 3 }, { key: "c", gain: 2 }, null];
  prototypes(false);
  assert.deepEqual(shownCues(offers), []);
  prototypes(true);
  assert.equal(MAX_CUES, 2);
  assert.deepEqual(shownCues(offers).map((o) => o.key), ["b", "c"]);
  settle("b");
  assert.deepEqual(shownCues(offers).map((o) => o.key), ["c", "a"], "Not now: it doesn't come back as it is");
  resetCues();
  prototypes(false);
});

test("a summer field the tests use has the crops they need in season", () => {
  for (const id of ["corn", "beans", "tomato", "cucumber", "carrot", "lettuce", "onion"]) assert.ok(cropById(id), id);
  assert.ok(inSeason(cropById("corn"), day) && inSeason(cropById("beans"), day));
  assert.deepEqual(fieldSize(game()), [3, 3]);
  assert.ok(CROPS.length > 30);
});

// ---------- a controller ----------

test("a controller's Y opens the game's rings one after another (gamepad.js padChoices, cue-ui.js ringsFor)", async () => {
  const { readFileSync } = await import("node:fs");
  const src = (f) => readFileSync(new URL(`../../web/js/${f}`, import.meta.url), "utf8");
  const { ACTIONS, actionFor, fullMap } = await import("../../web/js/padmap.js");
  const full = fullMap(undefined);
  assert.equal(full.general.choice, "b3", "Y, wherever a screen doesn't use it itself");
  assert.ok(ACTIONS.general.find((a) => a.id === "choice").short.length <= 18);
  assert.equal(actionFor(full, "dialog", "b3"), "", "a box open over the game (the game itself, a ring's box) leaves Y to it");
  assert.match(src("gamepad.js"), /choice: \{ can: \(\) => !!choices && !!choices\.can\(\), run: \(\) => choices\.run\(\)/);
  const cue = src("game/cue-ui.js");
  assert.match(cue, /padChoices\(\{/);
  assert.match(cue, /if \(current && i === list\.length - 1\) \{ current\(\); return; \}/, "after the last ring, Y puts the box away");
  assert.match(cue, /if \(padInUse\(\)\) highlightOn\(box\.querySelector\("\.cue-option\.on"\)/, "the highlight starts on the choice in use");
  assert.match(src("game/farmpage.js"), /ringsFor\(wrap, cues\.map\(/);
  assert.match(src("game/fishing-ui.js"), /ringsFor\(\$\("\.fish"\), \[offers\.spot && /);
});
