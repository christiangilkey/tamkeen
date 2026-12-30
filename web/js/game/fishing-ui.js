// The pond: fishing as it is played (the rules are fishing.js; the Fishing screens of the game sheet, with the
// basket, the aquarium, the rods and the Fishdex, are fishscreen.js).
//
// A full-screen scene like a live battle's: the creature out in the habitat stands on a little dock with a rod, and
// each word due for review is a fish shadow in the water (a bigger shadow is a luckier fish). Tap the water (or
// press Cast) and it casts; the nearest shadow comes over, nibbles and bites, and that word's card comes up: its
// meaning, four words to choose from, the same card as in a battle. Right: the fish is hooked and rolled on the ten
// tiers (loot.js); a Legendary or better fights back with one or two more cards. Wrong, or too slow: it gets away.
// Every answer is recorded as a review, exactly as battles record theirs (fishing.record). A landed fish's tier is
// shown by the shared reveal (reveal.js, the same one the flashcards play), with the fish on its tile; until it has
// landed nothing on screen gives the tier away (a fighting fish glows the same pale gold whatever it is).
//
// The creature's own fishing frames (cast, wait, reel, catch, cheer) aren't drawn yet: it plays whichever of those
// actions its drawing has (render.animAt falls back to its idle), and the rod, the line and the little hop of a
// cheer are drawn here, so the scene already reads as fishing.

import { api, h, state as appState, toast } from "../app.js";
import { t } from "../i18n.js";
import { detectLanguage, setLang } from "../languages.js";
import { icon as lineIcon } from "../icons.js";
import { openModal } from "../components/modal.js";
import { plan, states } from "../review/deck.js";
import { startWords } from "../review/startwords.js";
import { snippetPlayer } from "../snippetplayer.js";
import { cardSayer, stopDevice } from "../voiceplay.js";
import { dayNumber as reviewDay } from "../review/fsrs.js";
import { HABITAT, TYPES } from "./data.js";
import { describe } from "./genome.js";
import { dayNumber, markDue, pickQuestion } from "./rules.js";
import { FRAME, actionPose, artReady, beastHeight, beastOrigin, composeCreature, drawLiving, drawingOf, dressEgg, eggFile, icon, loadImage, sceneGate } from "./render.js";
import { getGame, saveGame, sfx, trackStudy } from "./game.js";
import { answerPart } from "./answersay.js";
import { battleDictionary } from "./battle-ui.js";
import { DUE_LUCK, EPIC, GOLDEN_LUCK, TIERS, golden, isBoss } from "./loot.js";
import { reveal } from "./reveal.js";
import { RODS, SHADOWS, isGuardian } from "./fishdata.js";
import { feature } from "../prototype.js";
import { hatchFirst } from "./firstegg-ui.js";
import {
  canFish, classify, upgradeReady, escape, escapedIn, fightLength, fishById, fishingOf, hook, kindOdds, land, luckOf, nextShadows, pickKind, pondById, pondNeed, pondShadows, pondWords,
  questionFor, record, roundOf, tierOfRoll, turnTaken, PONDS,
  REEL_LEN, UNTIL_TAPPED, catchHold, catchShow, reelLuck, reelPull, reelsFor,
} from "./fishing.js";
import { SPRITE, fishPicture, fishSprite, fishTile } from "./fishart.js";
import { calmFinds } from "./calmfinds.js";
import { BAITS, SPOTS, baitOffer, baitsOf, spotById, spotOffer, spotsOn } from "./fishspots.js";
import { shownCues } from "./cue.js";
import { listOf, markCue, openCueBox, ringsFor } from "./cue-ui.js";
import { rollTier } from "./farm.js";
import { dockReview } from "./reviewplay.js";
import { PRACTICE_TOP_TIER, practiceTurn } from "./spotcheck.js";
import { BOAT_ART, BOAT_DECK, BOAT_LINE, boatBob, boatOn, byBoat, tripAt, tripKind } from "./boat.js";
import { boatLightsAt, drawBoat } from "./boat-ui.js";
import { NIGHT_DARK, SCENE_LIGHTS, darkAt, hourOf, lookMix, nightShare, paintedAs, rainyOn, relightHex } from "./daylight.js";
import { GROUND_LUM, nightLum, rimWatch } from "./darkrim.js";
import { calm, drawBackdrop, glows, nightShade, rainDrops, rainShade } from "./daylight-ui.js";
import { spotOf, spotWeather } from "./pondscenes.js";
import { makeScene } from "./pondscene-ui.js";
import { snowFalls, snowLies } from "./pondsnow.js";
import { snowfall, themeNow } from "./theme.js";
import { snowFlakes } from "./theme-ui.js";
import { fitQuestion, steady } from "../components/steady.js";
import { FRAME_MIN_MS, frameWatch, gradeAt, lightingLevel, stepDown } from "./lighting.js";
import { drew } from "./away.js";
import { finish as lightFinish, halos, lightMap } from "./lighting-ui.js";

const W = 320;
const H = 180;
const LIFT = HABITAT.ground - 100;   // the habitat's backdrop is drawn this much higher: its ground becomes the bank
const WATER_Y = 104;                 // where the water starts
const CX = 50;                       // the creature stands here, on the dock...
const FEET_Y = 111;                  // ...with its feet on this line
// The dock is the village pier's end (fish/dock.png, 78 x 52: its planks, posts, lamp post and chair; the owner,
// 2026-11-28: "this dock doesn't really represent the dock in the overworld"), coming in from the left edge.
const DOCK = [0, 76];                // where the dock's picture goes (its top-left)
const DOCK_END = 78;                 // its end over the water
const DOCK_LAMP = [7, 10];           // its lamp's flame, in the picture
const SWIM = { x0: 104, x1: 306, y0: 124, y1: 170 }; // where shadows swim
// (prototype "boat", boat.js: at a pond reached by boat the creature fishes from the steam boat's foredeck. The boat rests
// with its left edge here and its waterline on BOAT_WATER, and the fish swim clear of its bow.)
const BOAT_REST = 8;
const BOAT_WATER = 150;
const SWIM_BOAT = { ...SWIM, x0: 118 };
const ROD_LEN = 36;
const QUIZ_S = 12;                   // seconds to answer a bite before the fish gets away
const KEYS = ["1", "2", "3", "4"];
const FIGHT_GLOW = "#fff2a8";        // the glow of a fish that fights back (the same for every tier: no giving it away)
const rand = Math.random;
const lerp = (a, b, p) => a + (b - a) * p;
const ease = (p) => p * p * (3 - 2 * p);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const uidOf = (v) => String(v.uid || v.id);

/** The words the pond asks: the game's word choice, the same one battles use (fishing.pondWords: the newest 100,
 * all-time, the words due for review or the folders picked, a folder of any size; the owner: "if you set the current
 * vocab list, that it sets the vocab for all games"), and which of the saved words the flashcards have due now.
 * `all`: every saved word, with the due ones marked (markDue), for the word choice itself. */
async function loadWords(game = getGame()) {
  let vocab = [];
  let log = {};
  try { vocab = await api("/vocab"); } catch { /* shown as an empty pond */ }
  try { log = (await api("/reviews")).reviews || {}; } catch { /* the game's own record decides alone */ }
  let flashDue = new Set();
  try { flashDue = new Set(plan(vocab, states(log), reviewDay(), 0).due.map(uidOf)); } catch { /* as above */ }
  markDue(vocab, flashDue);
  return { vocab: pondWords(vocab, game), all: vocab, flashDue };
}

/** How many fish are waiting: the words due for review (what the Home tile shows). Resolves to a number. */
export async function fishWaiting(game = getGame()) {
  const { vocab, flashDue } = await loadWords(game);
  if (!canFish(game, vocab)) return 0;
  return pondShadows(game, vocab, { pond: fishingOf(game).pond, flashDue, boss: (uid) => isBoss(game, uid) }).due;
}

/** The water of a pond, painted once for each look (daylight.js: "day", "dusk", or "night", its colours as they are):
 * bands from the far light water to the near deep water, dithered between. */
function waterArt(pond, look = "night") {
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H - WATER_Y;
  const g = c.getContext("2d");
  const [deep, mid, light] = pond.water.map((col) => relightHex(col, look));
  const bands = [[0, light], [7, mid], [30, deep]];
  for (let y = 0; y < c.height; y++) {
    let colour = deep;
    for (const [from, col] of bands) if (y >= from) colour = col;
    g.fillStyle = colour;
    g.fillRect(0, y, W, 1);
  }
  // (a checker row or two where one band meets the next, so the change isn't a hard line)
  for (const [from, col] of bands.slice(1)) {
    g.fillStyle = col;
    for (const dy of [-2, -1]) for (let x = (dy + from) & 1; x < W; x += dy === -2 ? 4 : 2) g.fillRect(x, from + dy, 1, 1);
  }
  return c;
}

/**
 * Open the pond. `opts.pond`: which one (default: the one last fished, if it is still open). `opts.changed()` runs
 * when something was earned; `opts.sheet(section)` opens a section of the game sheet (the pond closes first).
 * Returns close().
 */
export function openPond(opts = {}) {
  if (hatchFirst()) return () => {}; // (prototype first_egg: the games wait for the first creature)
  const game = getGame();
  const F = fishingOf(game);
  const changed = opts.changed || (() => {});
  let pondId = opts.pond && pondNeed(game, opts.pond).open ? opts.pond : pondNeed(game, F.pond).open ? F.pond : "tide";
  let pond = pondById(pondId);
  F.pond = pondId;
  // The steam boat (prototype "boat"): at a pond reached by boat the creature stands on its foredeck, and changing pond
  // is a trip (it steams off to the right, and in again from the left). The creature is drawn at the village's size
  // (the owner: "a bit smaller on it"), two thirds, so the canvas has 3 pixels for each of the scene's to keep it crisp.
  const boat = boatOn();
  const S = boat ? 3 : 1;           // canvas pixels per scene pixel
  const K = boat ? 2 / 3 : 1;       // the creature's size
  const stand = { x: CX, y: FEET_Y }; // where its feet are now: on the dock, or on the boat's foredeck
  let trip = null;                  // a trip between ponds: {phase: "out" | "in", t0, to}
  let tripDone = null;              // {p, resolve}: the cards beside the pond wait for the trip to end
  const aboard = () => boat && byBoat(pondId);
  const swim = () => (aboard() ? SWIM_BOAT : SWIM);
  const rodLen = boat ? Math.round(ROD_LEN * 0.85) : ROD_LEN;

  document.querySelector(".fish-wrap")?.remove();
  const wrap = h(`<div class="live-wrap fish-wrap" role="dialog" aria-label="Fishing"><div class="fish">
    <div class="fish-top">
      <button type="button" class="fish-pond" title="Change pond"><i class="fish-swatch"></i><span class="fish-pond-name"></span>${lineIcon("chevron", 16)}</button>
      <span class="fish-chips">
        <button type="button" class="fish-chip fish-due" title="Words due for review: each one is a fish">${icon("fish_shadow")}<b></b></button>
        <button type="button" class="fish-chip fish-luck" title="How lucky a cast is here">${icon("luck")}<b translate="no"></b></button>
        <button type="button" class="fish-chip fish-pearls" data-cur="pearls" data-cur-own title="Pearls: tap to see how to get them">${icon("pearl")}<b translate="no"></b></button>
        <span class="fish-chip fish-golden" hidden title="Luck charm: triple luck">${icon("star")}<b translate="no"></b></span>
        <button type="button" class="fish-chip fish-where" hidden title="Where to cast">${icon("fishing")}<b></b></button>
        <button type="button" class="fish-chip fish-bait" hidden title="Bait">${icon("food_berry")}<b translate="no"></b></button>
      </span>
      <button type="button" class="fish-basket">${icon("basket")}<b translate="no"></b><span class="fish-basket-word">Upgrades</span><i class="fish-basket-dot" hidden></i></button>
      <button type="button" class="ghost icon fish-close" title="Close" aria-label="Close">${icon("close")}</button>
    </div>
    <div class="fish-stage"><canvas width="${W * S}" height="${H * S}" role="button" tabindex="-1" aria-label="The pond: tap the water to cast"></canvas>
      <div class="fish-say" hidden></div>
      <div class="fish-gate" hidden></div>
    </div>
    <div class="fish-foot">
      <div class="fish-act" hidden>
        <button type="button" class="primary fish-cast">Cast</button>
        <p class="fish-hint"></p>
      </div>
      <div class="fish-card" hidden></div>
    </div>
  </div></div>`);
  const $ = (q) => wrap.querySelector(q);
  const canvas = $("canvas");
  const main = canvas.getContext("2d");
  main.imageSmoothingEnabled = false;
  // (a frame is shown only once the spot, the dock and the creature are all in: render.js sceneGate; the owner's creature
  // stood on the water at Lantern Bay, the dock not loaded yet)
  const frameGate = sceneGate(canvas);
  const rim = rimWatch(); // (a dark creature after dark or in the grotto: darkrim.js)
  let ctx = main; // (what is drawn on: the canvas, or `front` while the dock, boat and creature are drawn after dark)
  // After dark and on a rainy day the dock, the boat and the creature are drawn here first and shaded as the village
  // shades them, then laid on the scene (the fish shadows, the line, the bobber and a fish caught stay clear).
  const front = document.createElement("canvas");
  front.width = canvas.width;
  front.height = canvas.height;
  const fctx = front.getContext("2d");
  fctx.imageSmoothingEnabled = false;
  document.body.append(wrap);

  // ----- what the scene holds -----
  let vocab = [];
  let saved = 0; // how many words are saved at all, ready to swim or not (none: a new learner, gate)
  let flashDue = new Set();
  let dict = null;
  let info = { due: 0, practice: false, shadows: [] };
  // (which words have had their turn, and which missed ones wait to come back, is in the saved game: fishing.roundOf.
  // Leaving the pond and coming back carries on where it was.)
  let closed = false;
  const guardShow = feature("fish_guardians"); // (a pond guardian's own moment: prototype)
  let busy = false;            // a bite is being played out (cards, the fight, the catch)
  let lastAnswer = 0;          // (time fishing counts as study time while answers keep coming)
  const sc = { mode: "idle", t0: performance.now(), bob: null, cast: null, shadows: [], target: null, drops: [], rings: [], fish: null, emote: null, aura: null };
  const setMode = (m) => { sc.mode = m; sc.t0 = performance.now(); if (!closed && wrap.isConnected) hint(); };
  const art = {};
  // A catch that is my biggest this week is sent at once (the owner, 2026-11-30: "It doesn't look like the weekly fish
  // got added, and I've caught many fish today, but nothing's showing there"): it used to wait for the village to be
  // opened again, and the trophy post at the pier had already asked by then. A few seconds after the last one, so a
  // run of ever bigger fish is one send.
  let shareTimer = 0;
  const shareCatch = (got) => {
    if (!got || !got.weekBest) return;
    clearTimeout(shareTimer);
    shareTimer = setTimeout(() => { import("./friends-game.js").then((m) => m.publishNow(true)).catch(() => {}); }, 2500);
  };
  let waters = {}; // the pond's water in each look (waterArt), painted when first needed
  const waterLook = (look) => waters[look] || (waters[look] = waterArt(pond, look));
  const look = describe(game.creature);
  const isEgg = look.stage === "egg";
  let eggPic = null;
  let frames = {};
  let shownFrame = null; // the creature's picture last drawn (creatureFrame)

  const OWN_ART = [["dock", "fish/dock.png"], ["bobber", "fish/bobber.png"], ["exclaim", "fx/emote_exclaim.png"], ["sweat", "fx/emote_sweat.png"],
    ["love", "fx/emote_love.png"], ["shadow", "fx/shadow_m.png"], ["rain", "habitat/rain.png"], ...(boat ? [["boat", BOAT_ART]] : [])];
  for (const [key, file] of OWN_ART) loadImage(file).then((img) => { art[key] = img; });
  const ownFiles = OWN_ART.map(([, f]) => f);
  // The spot as a place in the village's style (prototype "pond_rework", pondscenes.js): its ground, props and weather
  // drawn by pondscene-ui.js, lit by the lighting (lighting-ui.js) as the village is. null: the old backdrop (the
  // prototype off, or a spot not built yet).
  let scene = null;
  const snowy = () => { const th = themeNow(); return !!th && th.snow; }; // (prototype "winter_theme": the village's snow)
  let lightLv = "off", lightLvAt = -1e9;
  // (a device too slow for the lit scene steps the lighting down a level, as in the village: lighting.js frameWatch;
  // the level is the device's, so the village is lighter for it too)
  const lightWatch = frameWatch();
  let litNow = false, framePrev = 0;
  const lightLevelNow = (now) => {
    if (now - lightLvAt > 1000) { lightLvAt = now; lightLv = feature("hd_lighting") ? lightingLevel() : "off"; }
    return lightLv;
  };
  /** The lit scene: the time of day's colour and every lamp's light over all that is drawn so far (the bank, the water,
   * the fish, the dock, the creature), then the spot's own coloured lights, the rain's grey, and the lamps' halos. In
   * the grotto it is always night. `lamps`: [x, y, r, strength, ground line?] */
  function lightScene(lamps, hour, gloom, rain, now, still, lv) {
    const spot = scene ? scene.spot : {}, cave = !!spot.dark, k = Math.min(1, gloom / NIGHT_DARK);
    // (the spot's coloured lights, crystals and the blue caps, are lights like any lamp, in their own colour: they
    // light the ground and whoever stands near, lighting-ui.js)
    const all = [...lamps, ...(spot.glows || []).map(([x, y, r, a, rgb]) => [x, y, r, a, undefined, rgb])];
    // (an old backdrop, not reworked yet, is painted dark for the night already: its night light is lifted halfway to
    // plain, so the night isn't darkened twice)
    const old = scene ? null : gradeAt(hour).amb.map((v) => Math.round(v + (255 - v) * 0.5 * nightShare(hour)));
    lightMap(ctx, { w: W, h: H, cam: 0, hour: cave ? 22.5 : hour, lights: all.map(([x, y, r, a, gy, rgb]) => [x, y, r, a * k, gy, rgb]), share: cave ? 1 : nightShare(hour),
      rain, now, calm: still, lv, ...(spot.ambient ? { ambient: spot.ambient } : old ? { ambient: old } : {}) });
    if (rain) rainShade(ctx, 0, 0, W, H);
    halos(ctx, all, k);
  }
  function loadScene() {
    const spot = spotOf(pondId), at = pondId;
    scene = spot ? makeScene(at, spot, () => closed || pondId !== at, snowy() && snowLies(spot)) : null;
    if (scene) return;
    for (const layer of HABITAT.layers) { art[layer] = null; loadImage(`habitat/${pond.scene}/${layer}.png`).then((img) => { if (!closed) art[layer] = img; }); }
  }
  loadScene();
  if (isEgg) loadImage(eggFile(look)).then((img) => (img ? dressEgg(img, look.equipped) : null)).then((pic) => { eggPic = pic; });

  // The right answer's word is said the moment a choice is made, as in battles (its own recording, else the card
  // voice). It plays on by itself: nothing waits for it, and the card closes as quickly as it always did. A new
  // answer takes over from a word still playing. Game sound off: not said.
  const player = snippetPlayer();
  const sayCard = cardSayer(player.playSnippet, { popup: false }); // (never a popup over the play: voiceplay.js)
  const sayAnswer = (q) => {
    const s = appState.status && appState.status.settings;
    if (s && s.game_sound === false) return;
    const v = vocab.find((w) => uidOf(w) === q.uid);
    if (v) sayCard(v, answerPart(v, getGame())).catch(() => {}); // (the word, or its sentence: answersay.js)
  };
  const stopStudy = trackStudy("read", () => !closed && Date.now() - lastAnswer < 60000, null, null);

  // ----- the bar on top -----
  function paintHud() {
    $(".fish-pond-name").textContent = pond.name;
    $(".fish-swatch").style.background = pond.water[2];
    const due = $(".fish-due b");
    due.textContent = info.practice ? t("Practice") : info.due > 99 ? "99+" : String(info.due);
    $(".fish-due").classList.toggle("practice", info.practice);
    $(".fish-luck b").textContent = `×${luckOf(game, pondId)}`;
    $(".fish-pearls b").textContent = F.pearls.toLocaleString();
    $(".fish-basket b").textContent = String(F.bag.length);
    // (the basket is also where the upgrades are; a dot says the pearls in hand can pay for one: the owner, 2026-11-27)
    const ready = upgradeReady(game);
    $(".fish-basket-dot").hidden = !ready;
    $(".fish-basket").title = [t("Basket"), t("Upgrades")].join(" · ");
    $(".fish-basket").setAttribute("aria-label", $(".fish-basket").title);
    const left = golden(game);
    $(".fish-golden").hidden = !left;
    if (left) $(".fish-golden b").textContent = `${Math.floor(left / 60000)}:${String(Math.floor((left % 60000) / 1000)).padStart(2, "0")}`;
    paintChoices();
  }
  // ----- where to cast and which bait (prototype "fish_spots", fishspots.js), and their rings (prototype "decision_cues") -----
  // Both only change which kind of fish bites. Nobody has to choose: the pond plays as before, and a ring shows only when
  // a choice would clearly help (a kind of fish never caught here becomes likelier).
  let offers = { spot: null, bait: null };
  function paintChoices() {
    const on = spotsOn();
    const where = $(".fish-where"), bait = $(".fish-bait");
    where.hidden = !on;
    const b = on ? baitsOf(game) : null;
    const total = b ? b.plain + BAITS.reduce((n, k) => n + b[k.id], 0) : 0;
    bait.hidden = !on || !total;
    if (!on) { ringsFor($(".fish"), []); return; }
    const s = spotById(F.spot);
    where.querySelector("b").textContent = s.id ? t(s.name) : "";
    where.title = `${t("Where to cast")}: ${t(s.name)}`;
    const picked = BAITS.find((k) => k.id === F.bait && b[k.id] > 0);
    bait.querySelector("b").textContent = `×${picked ? b[picked.id] : total}`;
    bait.title = picked ? `${t("Bait")}: ${t(picked.name)}` : `${t("Bait")}: ${t("Any bait")}`;
    const shown = shownCues([spotOffer(game, pondId, kindOdds), total ? baitOffer(game, pondId, kindOdds) : null]);
    offers = { spot: shown.find((o) => o.kind === "spot") || null, bait: shown.find((o) => o.kind === "bait") || null };
    markCue(where, offers.spot);
    markCue(bait, offers.bait);
    ringsFor($(".fish"), [offers.spot && { key: offers.spot.key, open: () => where.click() }, offers.bait && { key: offers.bait.key, open: () => bait.click() }].filter(Boolean)); // (a controller's Y)
  }
  /** What a suggestion is for: the fish never caught here that it makes likelier. */
  const missingLine = (o) => t("More of the fish you haven't caught here yet: {0}", listOf(o.missing.slice(0, 3).map((f) => t(f.name))));
  function setChoice(field, id) {
    F[field] = id;
    saveGame();
    sfx("tick");
    refresh(); // (the shadows swimming now are picked again by the new odds)
  }
  $(".fish-where").onclick = () => {
    const o = offers.spot;
    openCueBox({ host: $(".fish"), key: o ? o.key : "", title: t("Where to cast"), text: t("Only which kind of fish bites changes."),
      options: SPOTS.map((s) => ({ label: t(s.name), sub: o && o.pick === s.id ? missingLine(o) : t(s.text), on: spotById(F.spot).id === s.id, run: () => setChoice("spot", s.id) })) });
  };
  $(".fish-bait").onclick = () => {
    const o = offers.bait;
    const b = baitsOf(game);
    const opts = BAITS.filter((k) => b[k.id] > 0).map((k) => ({ label: `${t(k.name)} ×${b[k.id]}`, sub: o && o.pick === k.id ? missingLine(o) : t(k.text), on: F.bait === k.id,
      run: () => setChoice("bait", k.id) }));
    opts.push({ label: t("Any bait"), sub: t("The pond's usual mix."), on: !BAITS.some((k) => k.id === F.bait && b[k.id] > 0), run: () => setChoice("bait", "") });
    openCueBox({ host: $(".fish"), key: o ? o.key : "", title: t("Bait"), text: t("Any bait brings a little more luck. Each kind pulls toward its own fish."), options: opts });
  };
  function hint() {
    const el = $(".fish-hint");
    const cast = $(".fish-cast");
    cast.hidden = busy;
    if (busy) {
      el.textContent = sc.mode === "fight" ? t("It's fighting back! Get ready…") : sc.mode === "reel" || sc.mode === "leap" || sc.mode === "cheer" ? t("Got it!")
        : sc.mode === "away" ? t("It got away…") : "";
      return;
    }
    if (sc.mode === "wait" || sc.mode === "cast") { cast.textContent = t("Reel in"); el.textContent = t("Wait for a bite…"); cast.disabled = sc.mode === "cast"; return; }
    cast.textContent = t("Cast");
    cast.disabled = busy || !info.shadows.length;
    el.textContent = !info.shadows.length ? t("No more fish for now. Come back when more words are due.")
      : info.practice ? t("Nothing is due: these are practice fish, with less luck.")
        : t("Tap the water to cast. A bigger shadow is a luckier fish.");
  }
  let sayTimer = 0;
  /** A few words over the scene for a moment. */
  function say(text, ms = 1800) {
    const el = $(".fish-say");
    el.textContent = text;
    el.hidden = false;
    el.classList.remove("show");
    void el.offsetWidth;
    el.classList.add("show");
    clearTimeout(sayTimer);
    sayTimer = setTimeout(() => { el.hidden = true; }, ms);
  }

  // ----- the shadows -----
  /** A shadow's length: beside the cards, by the reels its fish takes (fishing.reelsFor: a bigger shadow is a longer
   * fight); otherwise by what its word is (SHADOWS). */
  const lenOf = (s) => (rp && s.sp ? REEL_LEN[reelsFor(s.sp) - 1] : SHADOWS[s.cls].len);
  const spot = () => { const sw = swim(); return { x: lerp(sw.x0, sw.x1, rand()), y: lerp(sw.y0, sw.y1, rand()) }; };
  function spawn(s, inside) {
    const p = spot();
    const to = spot();
    return { ...s, x: inside ? p.x : W + 20 + rand() * 30, y: p.y, tx: to.x, ty: to.y, dir: -1, mode: "swim", speed: 7 + rand() * 9, phase: rand() * 6, alpha: inside ? 1 : 0, rest: rand() * 2 };
  }
  /** Put in the water what the rules say swims now (fishing.pondShadows), keeping the ones already there. */
  function refresh(first = false) {
    info = nextShadows(game, vocab, { pond: pondId, flashDue, boss: (uid) => isBoss(game, uid) });
    if (info.newLap) saveGame(); // (every word has had its turn: the round starts again)
    const have = new Map(sc.shadows.map((s) => [s.uid, s]));
    const next = info.shadows.map((s) => (have.has(s.uid) ? Object.assign(have.get(s.uid), s) : spawn(s, first)));
    for (const s of sc.shadows) if (!next.includes(s) && s.mode !== "gone") { if (s.mode === "swim") { s.mode = "leave"; } next.push(s); }
    sc.shadows = next;
    paintHud();
    hint();
  }
  function moveShadow(s, dt, now) {
    if (s.alpha < 1 && s.mode !== "leave" && s.mode !== "flee") s.alpha = Math.min(1, s.alpha + dt * 2);
    let tx = s.tx, ty = s.ty, speed = s.speed;
    if (s.mode === "leave" || s.mode === "flee") { tx = W + 60; ty = s.y; speed = s.mode === "flee" ? 150 : 40; s.alpha = Math.max(0, s.alpha - dt * (s.mode === "flee" ? 1.6 : 0.8)); }
    else if (s.mode === "approach" && sc.bob) { tx = sc.bob.x + s.side * (lenOf(s) / 2 + 2); ty = sc.bob.y + 1; speed = s.rush || 40; }
    else if (s.mode === "nibble" || s.mode === "hooked") {
      if (sc.bob) { // on the line: it tugs about the bobber
        const pull = s.mode === "hooked" ? 4 : 1;
        s.x = sc.bob.x + s.side * (lenOf(s) / 2 + 1) + Math.sin(now / 90 + s.phase) * pull;
        s.y = sc.bob.y + 1 + Math.cos(now / 130 + s.phase) * pull * 0.5;
      }
      return;
    } else if (s.rest > 0) { s.rest -= dt; return; }
    const dx = tx - s.x, dy = ty - s.y;
    const d = Math.hypot(dx, dy);
    if (d < 1.5) {
      if (s.mode === "approach") { s.mode = "nibble"; s.dir = -s.side; s.nibbles = Math.floor(rand() * 3); s.at = now; s.beat = -1; return; }
      if (s.mode === "leave" || s.mode === "flee") { s.mode = "gone"; return; }
      const to = spot();
      s.tx = to.x; s.ty = to.y; s.rest = rand() < 0.4 ? 0.5 + rand() * 1.5 : 0;
      return;
    }
    const step = Math.min(d, speed * dt);
    s.x += (dx / d) * step;
    s.y += (dy / d) * step;
    if (Math.abs(dx) > 1) s.dir = dx > 0 ? 1 : -1;
    // (however it got there, a fish that has been coming for the bobber for a while has arrived: never a cast with no bite)
    if (s.mode === "approach" && now - s.since > 2600) { s.x = tx; s.y = ty; }
  }
  function drawShadow(s, now) {
    const big = s === sc.target && sc.aura ? 1.15 : 1;
    const len = Math.round(lenOf(s) * big);
    const hgt = Math.max(3, Math.round(len * 0.42));
    const body = Math.round(len * 0.74);
    const tail = len - body;
    const fast = s.mode === "swim" || s.mode === "leave" ? 190 : 70;
    const wag = Math.sin(now / fast + s.phase);
    const head = Math.round(s.x + (s.dir * len) / 2);
    const cy = Math.round(s.y);
    const NEW = scene && scene.look, bars = []; // (prototype "fish_new_look": a thin light rim round the shadows, pondwater.js)
    const bar = (x, y, h) => { ctx.fillRect(x, y, 1, h); bars.push([x, y, h]); };
    const shape = (grow, colour) => {
      ctx.fillStyle = colour;
      bars.length = 0;
      for (let i = 0; i < body; i++) {
        const u = (i + 0.5) / body;
        const half = Math.max(1, Math.round(((hgt + grow * 2) / 2) * Math.sqrt(Math.max(0, 1 - (2 * u - 0.9) ** 2 * 0.9))));
        bar(head - s.dir * i - (s.dir > 0 ? 1 : 0), cy - half, half * 2);
      }
      for (let j = 0; j < tail; j++) {
        const half = Math.max(1, Math.round(((j + 1) / tail) * (hgt * 0.45 + grow)));
        const off = Math.round(wag * ((j + 1) / tail) * 1.6);
        bar(head - s.dir * (body + j) - (s.dir > 0 ? 1 : 0), cy - half + off, half * 2);
      }
    };
    const guard = guardShow && isGuardian(s.sp);
    const aura = s === sc.target && sc.aura ? sc.aura : s.cls === "boss" || guard ? pond.water[3] : null;
    if (aura) {
      ctx.globalAlpha = s.alpha * (0.3 + 0.2 * Math.sin(now / 160));
      shape(2, aura);
    }
    ctx.globalAlpha = s.alpha * 0.72;
    shape(0, "#02040f");
    if (NEW) NEW.seen(bars, s.alpha);
    if (guard) { // (little lights over a guardian's shadow)
      ctx.fillStyle = pond.water[3];
      for (let i = 0; i < 4; i++) {
        ctx.globalAlpha = s.alpha * (0.5 + 0.5 * Math.sin(now / 140 + i * 1.7 + s.phase));
        ctx.fillRect(Math.round(s.x + Math.sin(now / 500 + i * 2.1) * len * 0.5), Math.round(s.y - hgt * 0.5 - 2 + Math.cos(now / 430 + i * 1.3) * 3), 1, 1);
      }
    }
    ctx.globalAlpha = 1;
  }

  // ----- the creature, its rod and the line -----
  function creatureFrame(pose) {
    const key = `${pose.anim}|${pose.frame}|${pose.eyes}`;
    if (!(key in frames)) {
      frames[key] = null;
      const made = frames;
      composeCreature({ ...look, equipped: { ...(look.equipped || {}), held: null } }, pose).then((c) => { if (made === frames) frames[key] = c; },
        () => setTimeout(() => { if (made === frames && frames[key] === null) delete frames[key]; }, 2000));
    }
    // (one not made yet: the picture it had a moment ago stays, never some other frame for an instant)
    if (frames[key]) shownFrame = frames[key];
    return shownFrame || Object.values(frames).find(Boolean) || null;
  }
  /** Where it holds the rod, in the scene: at the height of its "held" socket in this frame (so the rod breathes
   * with it), and never further back than its front edge, so the rod is clear of its body whatever its shape (a
   * wide golem's hand is on its far side). An egg's rod stands beside it. */
  function handOf(pose) {
    if (isEgg) return [stand.x + 11 * K, stand.y - 12 * K];
    const b = drawingOf(look);
    const a = b.anims[pose.anim];
    const at = (a && a.at && a.at.held && a.at.held[pose.frame]) || [0, 0];
    const [ox, oy] = beastOrigin(b);
    const [sx, sy] = (b.sockets && b.sockets.held) || [FRAME / 2 - ox + 8, FRAME - oy - 14];
    const front = -FRAME / 2 + ox + b.box[2] - 7; // (its drawing's right edge, a little way in)
    // (from its feet, at its own size; then at the size it is drawn: the village's on the boat prototype)
    return [stand.x + Math.max(-FRAME / 2 + ox + sx + at[0], front) * K, stand.y + (-FRAME + oy + sy + at[1]) * K];
  }
  /** The rod's angle now, in degrees (0 points right, -90 straight up), by what is happening. */
  function rodAngle(now) {
    const p = (now - sc.t0) / 1000;
    const sway = Math.sin(now / 800) * 1.5;
    if (sc.mode === "cast") return p < 0.22 ? lerp(-52, -128, ease(p / 0.22)) : lerp(-128, -14, ease(clamp((p - 0.22) / 0.2, 0, 1)));
    if (sc.mode === "wait") return -30 + sway + (sc.target && sc.target.mode === "nibble" && (now - sc.target.at) % 600 < 120 ? 4 : 0);
    if (sc.mode === "card") return -24 + Math.sin(now / 70) * 2;
    if (sc.mode === "fight") return -46 + Math.sin(now / 55) * 9;
    if (sc.mode === "reel") return lerp(-30, -78, ease(clamp(p / 0.9, 0, 1))) + Math.sin(now / 50) * 3;
    if (sc.mode === "cheer" || sc.mode === "leap") return -84;
    if (sc.mode === "away") return -40 + sway;
    return -52 + sway;
  }
  const rodColours = () => ({ twig: ["#3a2418", "#8a5a34", "#c9a070"], bamboo: ["#2d3a14", "#8fa83c", "#dfe88a"], neon: ["#0c2a44", "#22a6d8", "#9af4ff"], star: ["#4a2c08", "#e0a020", "#fff0a0"] })[RODS[F.rod].id];
  /** Pixels on the straight line between two whole-pixel points: one a step along its longer side, so the same two
   * ends always give the same pixels. */
  function linePixels(x0, y0, x1, y1) {
    const out = [];
    const n = Math.max(1, Math.abs(x1 - x0), Math.abs(y1 - y0));
    let lx = null, ly = null;
    for (let i = 0; i <= n; i++) {
      const x = Math.round(lerp(x0, x1, i / n)), y = Math.round(lerp(y0, y1, i / n));
      if (x !== lx || y !== ly) out.push([x, y]);
      lx = x; ly = y;
    }
    return out;
  }
  function drawRod(hand, deg) {
    const a = (deg * Math.PI) / 180;
    // Both ends on whole pixels (the owner, 2026-12-13: the creature "flickers a lot" at the pond). The rod sways all
    // the time, and drawn from ends between pixels its steps were worked out afresh every frame, jumping back and forth
    // (two pixels more, then two fewer, 60 times a second) over the creature it is held in front of. Now it changes
    // only when its tip has moved a whole pixel.
    const tip = [Math.round(hand[0] + Math.cos(a) * rodLen), Math.round(hand[1] + Math.sin(a) * rodLen)];
    const butt = [Math.round(hand[0] - Math.cos(a) * 4), Math.round(hand[1] - Math.sin(a) * 4)];
    const [dark, wood, light] = rodColours();
    const px = linePixels(butt[0], butt[1], tip[0], tip[1]);
    // a dark edge all along it first (so it shows against sky, water and creature alike), then the wood on top
    ctx.fillStyle = dark;
    px.forEach(([x, y], i) => { const thick = i < px.length * 0.6 ? 3 : 2; ctx.fillRect(x - 1, y - 1, thick, thick); });
    px.forEach(([x, y], i) => {
      const grip = i < 8;
      ctx.fillStyle = i > px.length - 6 ? light : grip ? dark : wood;
      ctx.fillRect(x, y, 1, 1);
      if (!grip && i < px.length * 0.6) { ctx.fillStyle = i % 7 === 3 ? light : wood; ctx.fillRect(x, y - 1, 1, 1); }
    });
    // the reel, by the hand
    ctx.fillStyle = dark;
    ctx.fillRect(Math.round(hand[0] + Math.cos(a) * 5) - 1, Math.round(hand[1] + Math.sin(a) * 5) + 1, 3, 3);
    ctx.fillStyle = light;
    ctx.fillRect(Math.round(hand[0] + Math.cos(a) * 5), Math.round(hand[1] + Math.sin(a) * 5) + 2, 1, 1);
    return tip.map(Math.round);
  }
  function drawLine(tip, to, slack) {
    ctx.fillStyle = RODS[F.rod].line;
    const n = Math.max(2, Math.ceil(Math.hypot(to[0] - tip[0], to[1] - tip[1]) / 1.2));
    let lx = null, ly = null;
    for (let i = 0; i <= n; i++) {
      const p = i / n;
      const x = Math.round(lerp(tip[0], to[0], p));
      const y = Math.round(lerp(tip[1], to[1], p) + Math.sin(Math.PI * p) * slack);
      if (x !== lx || y !== ly) { ctx.globalAlpha = 0.85; ctx.fillRect(x, y, 1, 1); }
      lx = x; ly = y;
    }
    ctx.globalAlpha = 1;
  }
  function drawBobber(x, y, dip) {
    const bx = Math.round(x) - 3, by = Math.round(y) - 5 + dip;
    if (art.bobber) { ctx.drawImage(art.bobber, 0, 0, 8, 8 - Math.max(0, dip), bx - 1, by - 1, 8, 8 - Math.max(0, dip)); return; }
    ctx.fillStyle = "#1b1420"; ctx.fillRect(bx, by, 6, 6 - Math.max(0, dip - 1));
    ctx.fillStyle = "#ffffff"; ctx.fillRect(bx + 1, by + 1, 4, 2);
    if (dip < 3) { ctx.fillStyle = "#ff4f6d"; ctx.fillRect(bx + 1, by + 3, 4, 2 - Math.max(0, dip - 1)); }
  }
  /** A burst of little lights in `colour` (a guardian is out of the water). */
  const sparkle = (x, y, n, colour) => {
    for (let i = 0; i < n; i++) {
      const a = rand() * Math.PI * 2, v = 20 + rand() * 70;
      sc.drops.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, life: 0.7 + rand() * 0.8, c: rand() < 0.3 ? "#ffffff" : colour });
    }
  };
  const splash = (x, y, n = 6, force = 1) => {
    for (let i = 0; i < n; i++) sc.drops.push({ x, y, vx: (rand() - 0.5) * 46 * force, vy: -(20 + rand() * 46) * force, life: 0.5 + rand() * 0.3 });
    sc.rings.push({ x, y, r: 2, life: 0.9 });
  };

  // ----- one frame -----
  function tick(dt, now) {
    if (trip && tripAt(trip, now, BOAT_REST, W).done) { // (a trip between ponds: out of sight, the scene changes; in, it rests)
      const done = trip;
      trip = null;
      if (done.phase === "out") { arrivePond(done.to); if (byBoat(done.to)) trip = { phase: "in", t0: now, to: done.to }; }
      if (!trip && tripDone) { tripDone.resolve(); tripDone = null; hint(); }
    }
    for (const s of sc.shadows) moveShadow(s, dt, now);
    sc.shadows = sc.shadows.filter((s) => s.mode !== "gone");
    for (const d of sc.drops) { d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 160 * dt; d.life -= dt; }
    sc.drops = sc.drops.filter((d) => d.life > 0);
    for (const r of sc.rings) { r.r += 14 * dt; r.life -= dt; }
    sc.rings = sc.rings.filter((r) => r.life > 0);

    // The fish coming for the bobber: it nibbles a time or two, then bites.
    const tg = sc.target;
    if (sc.mode === "wait" && tg && tg.mode === "nibble") {
      const since = now - tg.at;
      const beat = Math.floor(since / 600);
      if (beat !== tg.beat) { tg.beat = beat; if (beat < tg.nibbles) { sfx("tick"); sc.rings.push({ x: sc.bob.x, y: sc.bob.y, r: 2, life: 0.5 }); } }
      if (since >= tg.nibbles * 600 + 250 && !busy && !rp) bite(tg); // (beside the cards, it bites at their answer: reviewCatch)
    }
    if (sc.mode === "wait" && !tg && now - sc.t0 > 300) attract();
    if (sc.mode === "cast" && now - sc.t0 >= 860) { // the bobber lands
      setMode("wait");
      splash(sc.bob.x, sc.bob.y, 5, 0.7);
      sfx("tick");
      hint();
    }
    const t0 = performance.now();
    draw(now);
    if (litNow && framePrev && lightWatch.add(now - framePrev, performance.now() - t0)) { stepDown(); lightLvAt = -1e9; }
    framePrev = now;
  }

  function draw(now) {
    ctx = main;
    frameGate.begin(pondId, now);
    // (the spot's ground and pieces, the old backdrop's layers, the dock and the pond's own pictures)
    if (scene ? !scene.ready() : HABITAT.layers.some((l) => art[l] === null)) frameGate.miss();
    if (!artReady(ownFiles)) frameGate.miss();
    try { drawFrame(now); } finally { frameGate.end(now); }
  }
  function drawFrame(now) {
    ctx.setTransform(S, 0, 0, S, 0, 0);
    ctx.clearRect(0, 0, W, H);
    // The village's day and night (daylight.js, the same clock): the backdrops are drawn by night, so by day they are
    // relit with the village's blue sky, at dusk the sky goes warm and the lights come on, at night they are as drawn,
    // their lamps glowing; the water follows. On a rainy day, the village's grey sky (not over the fish).
    const hour = hourOf(), dark = darkAt(hour), mix = lookMix(nightShare(hour));
    const wx = scene ? spotWeather(scene.spot, new Date(), dark) : null, snowing = snowy() && (!scene || snowFalls(scene.spot)), rain = !snowing && (wx ? wx.rain : rainyOn()), still = calm();
    const gloom = scene && scene.spot.dark ? NIGHT_DARK : dark; // (the grotto: always dark)
    const lv = lightLevelNow(now), lit = lv !== "off"; // (the old backdrops lit too: the owner, 2026-11-30, "all the lighting effects should be present during the mini games")
    litNow = lit;
    if (scene) { // (prototype "pond_rework": the spot's own ground and water; unlit devices get the village's flat shade)
      scene.draw(ctx, now, { night: gloom > 0, calm: still, rain });
      if (!lit && gloom > 0) nightShade(ctx, 0, 0, W, H, gloom);
      if (!lit && rain) rainShade(ctx, 0, 0, W, H);
      if (!lit) glows(ctx, scene.spot.lights.map(([x, y, r, a]) => [x, y, r, a]), gloom); // (lighting off: the spot's lamps, windows and lighthouse as the village's plain warm glow, as the old backdrops' were)
      if (!lit) scene.glow(ctx, Math.min(1, gloom / NIGHT_DARK)); // (lighting off: the crystals and blue caps as a plain glow)
      const hit = scene.drop(now, wx, still);
      if (hit) sc.rings.push({ x: hit.x, y: hit.y, r: 1, life: 0.7 });
    } else {
    if (!drawBackdrop(ctx, HABITAT.layers.map((l) => art[l]), mix, 0, -LIFT, HABITAT.layers.slice(1).map((l) => paintedAs(pond.scene, l)))) for (const layer of HABITAT.layers) if (art[layer]) ctx.drawImage(art[layer], 0, -LIFT);
    if (!lit) glows(ctx, (SCENE_LIGHTS[pond.scene] || []).map(([x, y, r, a]) => [x, y - LIFT, r, a]), dark); // (lit: they are lights in the light map, with halos)
    if (mix.t < 1) ctx.drawImage(waterLook(mix.from), 0, WATER_Y);
    if (mix.t > 0) { ctx.globalAlpha = mix.t < 1 ? mix.t : 1; ctx.drawImage(waterLook(mix.to), 0, WATER_Y); ctx.globalAlpha = 1; }
    if (rain && !lit) rainShade(ctx, 0, 0, W, H); // (lit: over the whole lit scene, lightScene)
    }
    // glints: short light dashes drifting on the water, fewer far away
    const gold = golden(game) > 0;
    ctx.fillStyle = gold ? "#ffd75c" : scene ? pond.water[3] : relightHex(pond.water[3], mix.t < 0.5 ? mix.from : mix.to);
    for (let i = 0; i < (gold ? 52 : scene && scene.look ? 0 : 34); i++) { // (the new water has its own glints; the golden hour's stay)
      const y = WATER_Y + 3 + ((i * 37) % (H - WATER_Y - 5));
      const drift = (now / (60 + (i % 5) * 22) + i * 53) % (W + 40);
      const on = Math.sin(now / 420 + i * 1.7) > 0.1;
      if (!on) continue;
      ctx.globalAlpha = (gold ? 0.3 : 0.16) + (i % 3) * 0.07;
      ctx.fillRect(Math.round(W + 20 - drift), y, 3 + (i % 4) * 2, 1);
    }
    ctx.globalAlpha = 1;
    for (const s of sc.shadows) drawShadow(s, now);
    if (scene && scene.look) scene.look.rims(ctx);
    // rings on the water
    for (const r of sc.rings) {
      ctx.globalAlpha = clamp(r.life, 0, 1) * 0.6;
      ctx.fillStyle = "#ffffff";
      const rx = Math.round(r.r), ry = Math.max(1, Math.round(r.r * 0.4));
      for (let a = 0; a < 20; a++) { const k = (a / 20) * Math.PI * 2; ctx.fillRect(Math.round(r.x + Math.cos(k) * rx), Math.round(r.y + Math.sin(k) * ry), 1, 1); }
    }
    ctx.globalAlpha = 1;

    // the dock, or at a pond reached by boat the steam boat (prototype "boat"), the creature on its foredeck
    const shaded = !lit && (gloom > 0 || rain); // (drawn on `front`, then shaded and laid on the scene: below; with the lighting, the light map does it)
    if (shaded) { fctx.setTransform(1, 0, 0, 1, 0, 0); fctx.clearRect(0, 0, front.width, front.height); fctx.setTransform(S, 0, 0, S, 0, 0); ctx = fctx; }
    const lights = [];
    stand.x = CX;
    stand.y = FEET_Y;
    if (aboard()) {
      const going = !!trip;
      const bx = going ? tripAt(trip, now, BOAT_REST, W).x : BOAT_REST;
      const top = BOAT_WATER - BOAT_LINE + (going ? 0 : boatBob(now));
      if (art.boat) drawBoat(ctx, art.boat, bx, top, now, going);
      else { // (its picture not here yet, or lost: a plain hull, so the creature never stands on bare water)
        ctx.fillStyle = "#7a4e2c"; ctx.fillRect(bx + 6, top + BOAT_DECK.y, BOAT_DECK.x + 12, 4);
        ctx.fillStyle = "#46291a"; ctx.fillRect(bx + 10, top + BOAT_DECK.y + 4, BOAT_DECK.x + 4, BOAT_LINE - BOAT_DECK.y - 4);
      }
      stand.x = bx + BOAT_DECK.x;
      stand.y = top + BOAT_DECK.y;
      lights.push(...boatLightsAt(bx, top).slice(0, 2)); // (its cabin's windows, as in the village; the bow lantern is behind the creature here)
    } else if (art.dock) ctx.drawImage(art.dock, DOCK[0], DOCK[1]);
    else { ctx.fillStyle = "#5a3d2e"; ctx.fillRect(DOCK_END - 64, FEET_Y - 3, 62, 6); ctx.fillStyle = "#2c1c18"; ctx.fillRect(DOCK_END - 64, FEET_Y + 3, 62, 2); ctx.fillRect(DOCK_END - 58, FEET_Y + 5, 3, 9); ctx.fillRect(DOCK_END - 11, FEET_Y + 5, 3, 9); }

    // the creature (or the egg), with what it is doing
    const p = (now - sc.t0) / 1000;
    const action = { cast: "cast", wait: "wait", card: "wait", fight: "reel", reel: "reel", leap: "catch", cheer: "cheer" }[sc.mode] || "idle";
    // (an action with no drawing of its own keeps breathing on the one clock, whatever it goes on to do: render.actionPose)
    const pose = isEgg ? { anim: "idle", frame: 0, eyes: "open" } : actionPose(look, action, now, sc.t0);
    if (sc.mode === "cheer") pose.eyes = "happy";
    const hop = sc.mode === "cheer" ? Math.round(Math.abs(Math.sin(now / 110)) * 6 * K) : 0;
    const lean = sc.mode === "cast" && p > 0.22 && p < 0.5 ? Math.round(3 * Math.sin(Math.PI * ((p - 0.22) / 0.28))) : sc.mode === "fight" ? Math.round(Math.sin(now / 55)) : 0;
    if (art.shadow && !boat) ctx.drawImage(art.shadow, Math.round(CX - 3 - art.shadow.width / 2), FEET_Y - Math.floor(art.shadow.height / 2));
    else if (art.shadow && !aboard()) { // (on the dock at its smaller size; on the boat it stands on the deck)
      ctx.save(); ctx.translate(stand.x - 3 * K, stand.y); ctx.scale(K, K);
      ctx.drawImage(art.shadow, -Math.round(art.shadow.width / 2), -Math.floor(art.shadow.height / 2));
      ctx.restore();
    }
    const hand = handOf(pose);
    hand[0] += lean; hand[1] -= hop;
    if (isEgg) {
      const wobble = sc.mode === "fight" || sc.mode === "card" ? Math.sin(now / 60) : 0;
      if (!eggPic) frameGate.miss();
      if (eggPic && !boat) ctx.drawImage(eggPic, Math.round(CX - eggPic.width / 2 + wobble), FEET_Y - eggPic.height - hop);
      else if (eggPic) { ctx.save(); ctx.translate(stand.x + wobble, stand.y - hop); ctx.scale(K, K); ctx.drawImage(eggPic, -Math.round(eggPic.width / 2), -eggPic.height); ctx.restore(); }
    } else {
      const frame = creatureFrame(pose);
      if (!frame) frameGate.miss();
      if (frame) {
        ctx.save();
        ctx.translate(stand.x + lean, stand.y - hop);
        if (boat) ctx.scale(K, K);
        drawLiving(ctx, frame, look, now, rim(nightLum(GROUND_LUM.grass, gloom / NIGHT_DARK), now));
        ctx.restore();
      }
    }
    const tip = drawRod(hand, rodAngle(now));
    if (shaded) { // the village's night shade and rainy grey on just what was drawn, then onto the scene, the lights over it
      fctx.setTransform(1, 0, 0, 1, 0, 0);
      fctx.globalCompositeOperation = "source-atop";
      nightShade(fctx, 0, 0, front.width, front.height, gloom);
      if (rain) rainShade(fctx, 0, 0, front.width, front.height);
      fctx.globalCompositeOperation = "source-over";
      ctx = main;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(front, 0, 0);
      ctx.setTransform(S, 0, 0, S, 0, 0);
    }
    if (lit) lightScene([...(scene ? scene.spot.lights : (SCENE_LIGHTS[pond.scene] || []).map(([x, y, r, a]) => [x, y - LIFT, r, a])), ...lights, ...(aboard() ? [] : [[DOCK[0] + DOCK_LAMP[0], DOCK[1] + DOCK_LAMP[1], 24, 0.55, FEET_Y]])], hour, gloom, rain, now, still, lv);
    else glows(ctx, lights, gloom);
    if (!lit && !aboard()) glows(ctx, [[DOCK[0] + DOCK_LAMP[0], DOCK[1] + DOCK_LAMP[1], 24, 0.55]], gloom); // (the dock's lamp post, warm as the village's)
    if (scene && scene.look && !trip) scene.moon(ctx, nightShare(hour), (g) => { if (art.dock) g.drawImage(art.dock, DOCK[0], DOCK[1]); return !!art.dock; }); // (the new water after dark)
    // the line and the bobber
    if (sc.mode === "cast" && sc.bob) {
      const q = clamp((p - 0.36) / 0.5, 0, 1);
      if (q > 0) {
        const x = lerp(tip[0], sc.bob.x, q), y = lerp(tip[1], sc.bob.y, q) - Math.sin(Math.PI * q) * 34;
        drawLine(tip, [x, y], -3);
        drawBobber(x, y + 4, 0);
      }
    } else if (sc.bob && ["wait", "card", "fight", "reel"].includes(sc.mode)) {
      const tg = sc.target;
      const nib = tg && tg.mode === "nibble" && (now - tg.at) % 600 < 130 && Math.floor((now - tg.at) / 600) < tg.nibbles;
      const taut = sc.mode !== "wait";
      const dip = taut ? 5 : nib ? 2 : Math.round(Math.sin(now / 500) * 0.6);
      const bx = sc.bob.x + (taut && tg ? Math.sin(now / 90 + tg.phase) * 3 : 0);
      if (scene && scene.look) scene.look.float(ctx, bx, sc.bob.y, now, { still, taut });
      drawLine(tip, [bx, sc.bob.y - 3 + Math.max(0, dip)], taut ? 0 : 5);
      drawBobber(bx, sc.bob.y, dip);
      // a fish that takes more than one reel: its reels over the bobber, gold for each one done (no words needed)
      if (hooked && hooked.need > 1) {
        const n = hooked.need, x0 = Math.round(bx) - Math.floor((n * 4 - 1) / 2), y0 = Math.round(sc.bob.y) - 13;
        for (let i = 0; i < n; i++) {
          ctx.fillStyle = "#1b1420"; ctx.fillRect(x0 + i * 4 - 1, y0 - 1, 5, 5);
          ctx.fillStyle = i < hooked.done ? "#ffd75c" : "#5a6a8a"; ctx.fillRect(x0 + i * 4, y0, 3, 3);
        }
      }
    }
    // a fish out of the water: leaping to the creature, then held up
    if (sc.fish) {
      const f = sc.fish;
      const top = stand.y - hop + ((isEgg ? -34 : -beastHeight(look)) - SPRITE[1] + 3) * K; // (held up, just over its head)
      let x = stand.x + (-SPRITE[0] / 2 + 4) * K, y = top;
      if (sc.mode === "leap") {
        const q = ease(clamp(p / 0.55, 0, 1));
        x = lerp(f.from[0], x, q);
        y = lerp(f.from[1], top, q) - Math.sin(Math.PI * q) * 30;
      }
      if (f.sprite) {
        ctx.save();
        ctx.translate(Math.round(x + (SPRITE[0] * K) / 2), Math.round(y + (SPRITE[1] * K) / 2));
        if (sc.mode === "leap") ctx.rotate(-0.5 + clamp(p / 0.55, 0, 1) * 0.5);
        if (boat) ctx.scale(K, K);
        ctx.drawImage(f.sprite, -SPRITE[0] / 2, -SPRITE[1] / 2);
        ctx.restore();
        if (f.guard) {
          ctx.fillStyle = pond.water[3];
          for (let i = 0; i < 6; i++) {
            const a = now / 380 + (i * Math.PI) / 3;
            ctx.globalAlpha = 0.5 + 0.5 * Math.sin(now / 120 + i);
            ctx.fillRect(Math.round(x + (SPRITE[0] * K) / 2 + Math.cos(a) * 17 * K), Math.round(y + (SPRITE[1] * K) / 2 + Math.sin(a) * 11 * K), 1, 1);
          }
          ctx.globalAlpha = 1;
        }
      }
    }
    for (const d of sc.drops) { ctx.globalAlpha = clamp(d.life * 2.5, 0, 1); ctx.fillStyle = d.c || "#e8f6ff"; ctx.fillRect(Math.round(d.x), Math.round(d.y), 1, 1); }
    ctx.globalAlpha = 1;
    // how it feels: "!" at a bite, a sweat drop when one gets away
    if (sc.emote && now < sc.emote.until && art[sc.emote.id]) {
      const ex = stand.x + 8 * K, ey = stand.y - ((isEgg ? 34 : beastHeight(look)) + 12) * K - hop;
      if (!boat) ctx.drawImage(art[sc.emote.id], ex, ey);
      else { ctx.save(); ctx.translate(Math.round(ex), Math.round(ey)); ctx.scale(K, K); ctx.drawImage(art[sc.emote.id], 0, 0); ctx.restore(); }
    }
    if (rain) { // the village's rain, over it all (still with "reduce motion"): rings on the water, nothing on the far backdrop, the drops
      // near a lit lamp (the scene's, the dock's) warm after dark
      const far = nightShare(hour), src = scene ? scene.spot.lights : (SCENE_LIGHTS[pond.scene] || []).map(([x, y, r, a]) => [x, y - LIFT, r, a]);
      const lamps = [...src.map(([x, y, r, a]) => [x, y, r, a * far]), ...(aboard() ? [] : [[DOCK[0] + DOCK_LAMP[0], DOCK[1] + DOCK_LAMP[1], 24, 0.55 * far]])];
      rainDrops(ctx, art.rain, 0, 0, W, H, now, { surface: (x, y) => (y >= WATER_Y ? "water" : null), lights: lamps, dark: far });
    }
    if (snowing) { // the village's snow in its place (nothing falls with "reduce motion"), near a lit lamp in its warm light
      const far = nightShare(hour);
      snowFlakes(ctx, 0, 0, W, H, now, { amount: snowfall() * (lv === "full" ? 1 : 0.6), dark: far, lights: (scene ? scene.spot.lights : []).map(([x, y, r, a]) => [x, y, r, a * far]) });
    }
    if (scene) scene.weather(ctx, now, wx, still); // the spot's own weather (mist, fog, lightning, drips)
    { // then the lighting's finish over the whole view (the old backdrops too)
      const cave = !!(scene && scene.spot.dark);
      if (lit) lightFinish(ctx, { hour: cave ? 22.5 : hour, share: cave ? 1 : nightShare(hour), cam: 0, now, calm: still, rain, lv, ...(cave ? { particles: false } : {}) }); // (no dust or fireflies in a cave)
    }
  }

  // ----- casting -----
  /** Scene pixel under a pointer event. */
  function scenePoint(e) {
    const r = canvas.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
  }
  function cast(x, y) {
    if (busy || closed || trip || sc.mode !== "idle" || !info.shadows.length) return;
    const sw = swim();
    sc.bob = { x: clamp(x, sw.x0 - 6, sw.x1 + 4), y: clamp(y, sw.y0 - 6, sw.y1 + 4) };
    sc.target = null;
    setMode("cast");
    sfx("pet");
    hint();
  }
  /** Cast without aiming: at the luckiest fish in the water. */
  function castAtBest() {
    const s = sc.shadows.filter((x) => x.mode === "swim" && x.alpha > 0.5)
      .sort((a, b) => SHADOWS[b.cls].len - SHADOWS[a.cls].len)[0] || sc.shadows.find((x) => x.mode === "swim");
    const sw = swim();
    if (s) cast(clamp(s.x + 12 * s.dir, sw.x0, sw.x1), s.y);
    else cast(lerp(sw.x0, sw.x1, 0.4), lerp(sw.y0, sw.y1, 0.5));
  }
  function reelIn() {
    if (busy || (sc.mode !== "wait" && sc.mode !== "cast")) return;
    if (sc.target) { sc.target.mode = "swim"; sc.target.rest = 0; sc.target = null; }
    sc.bob = null;
    setMode("idle");
    hint();
  }
  /** The nearest free fish notices the bobber and comes over. */
  function attract() {
    const free = sc.shadows.filter((s) => s.mode === "swim");
    if (!free.length || !sc.bob) return;
    free.sort((a, b) => Math.hypot(a.x - sc.bob.x, a.y - sc.bob.y) - Math.hypot(b.x - sc.bob.x, b.y - sc.bob.y));
    const s = free[0];
    const d = Math.hypot(s.x - sc.bob.x, s.y - sc.bob.y);
    s.mode = "approach";
    s.side = s.x <= sc.bob.x ? -1 : 1; // the side of the bobber it comes to, and stays on
    s.since = performance.now();
    s.dir = sc.bob.x >= s.x ? 1 : -1;
    s.rush = Math.max(36, d / 1.3); // (never a long wait: it is there within about a second)
    s.rest = 0;
    sc.target = s;
  }

  // ----- a card: one word asked -----
  let card = null; // the card on screen: {q, buttons, shownAt, left, done}
  function askCard(q, head) {
    return new Promise((resolve) => {
      const box = $(".fish-card");
      const panel = h(`<div class="lbq fishq">
        <div class="lbq-head"><span class="lbq-move"></span><span class="lbq-left" translate="no"></span></div>
        <div class="lbq-bar"><i></i></div>
        <div class="lbq-ask">Which of your words means this?</div>
        <div class="lbq-prompt"></div>
        <div class="lbq-options"></div>
        <div class="lbq-foot"><span class="lbq-verdict" hidden></span></div>
      </div>`);
      // (the verdict's place is kept from the start, as tall as its longest line: nothing moves when it shows)
      steady(panel.querySelector(".lbq-verdict"), [["ok", t("Right!")], ["no", t("Too slow: it got away")],
        ["no", t("Wrong answer: it got away")]]);
      panel.querySelector(".lbq-move").textContent = head;
      const prompt = panel.querySelector(".lbq-prompt");
      prompt.textContent = q.prompt;
      setLang(prompt, detectLanguage(q.prompt));
      const buttons = q.options.map((text, i) => {
        const b = h(`<button type="button" class="lbq-opt"><span class="fishq-key" translate="no">${i + 1}</span><span class="lbq-text" dir="auto" translate="no"></span></button>`);
        const el = b.querySelector(".lbq-text");
        el.textContent = text;
        setLang(el, detectLanguage(text));
        b.addEventListener("click", () => choose(i));
        panel.querySelector(".lbq-options").append(b);
        return b;
      });
      box.replaceChildren(panel);
      box.hidden = false;
      fitQuestion(prompt, buttons.map((b) => b.querySelector(".lbq-text"))); // (one layout for every question: app.css)
      $(".fish-act").hidden = true;
      card = { q, buttons, panel, shownAt: performance.now(), left: QUIZ_S, done: false, resolve };
      panel.tabIndex = -1;
      panel.focus({ preventScroll: true });
    });
  }
  /** An answer (`i`), or none in time (null): show how it went for a moment, then carry on. */
  function choose(i) {
    const c = card;
    if (!c || c.done || (i !== null && !c.buttons[i])) return;
    c.done = true;
    const correct = i !== null && i === c.q.answer;
    const ms = performance.now() - c.shownAt;
    for (const b of c.buttons) b.disabled = true;
    c.buttons[c.q.answer].classList.add("right");
    if (i !== null && !correct) c.buttons[i].classList.add("wrong");
    const verdict = c.panel.querySelector(".lbq-verdict");
    verdict.hidden = false;
    verdict.className = `lbq-verdict ${correct ? "ok" : "no"}`;
    verdict.textContent = correct ? t("Right!") : i === null ? t("Too slow: it got away") : t("Wrong answer: it got away");
    if (!correct) c.panel.querySelector(".lbq-bar i").style.width = "0%";
    sfx(correct ? "common" : "surprise");
    if (i !== null) sayAnswer(c.q); // (a choice was made: not when the time ran out)
    lastAnswer = Date.now();
    setTimeout(() => {
      if (card === c) card = null;
      if (!closed) { $(".fish-card").hidden = true; $(".fish-act").hidden = false; }
      c.resolve({ correct, ms });
    }, correct ? 500 : 1400);
  }
  function paintCardTimer() {
    const c = card;
    if (!c || c.done) return;
    c.left = QUIZ_S - (performance.now() - c.shownAt) / 1000; // (by the clock, not by frames drawn)
    const share = Math.max(0, c.left / QUIZ_S);
    const bar = c.panel.querySelector(".lbq-bar i");
    bar.style.width = `${share * 100}%`;
    bar.className = share < 0.2 ? "late" : share < 0.4 ? "soon" : "";
    c.panel.querySelector(".lbq-left").textContent = String(Math.max(0, Math.ceil(c.left)));
    if (c.left <= 0) choose(null);
  }
  /** What an answer earned besides the fish (as battles say it). */
  function tell(review) {
    if (review.graduated) toast(t("That word is now well known.")).prepend(h(icon("star")), " ");
    if (review.retentionBonus) toast(t("Accurate all week: +60 XP and 5 coins")).prepend(h(icon("goal")), " ");
  }
  /** A word has had its turn (kept in the saved game: fishing.turnTaken): right, it is out of the water until every
   * word has had one; wrong, it comes back after a few more fish. */
  function answered(uid, correct) {
    turnTaken(game, uid, correct);
    saveGame();
  }
  /** Has this word had its turn already this round (answered right, or missed and waiting)? */
  const hadTurn = (uid) => { const r = roundOf(game); return r.done.includes(uid) || r.miss.some((m) => m.u === uid); };

  // ----- a bite, played out -----
  async function bite(sh) {
    if (busy || closed) return;
    busy = true;
    sh.mode = "hooked";
    setMode("card");
    sc.emote = { id: "exclaim", until: performance.now() + 900 };
    splash(sc.bob.x, sc.bob.y, 8);
    sfx("surprise");
    hint();
    try {
      const q = questionFor(game, vocab, sh.uid, { dict });
      if (!q) { answered(sh.uid, true); await away(sh, ""); return; } // (a word that can't be asked after all: it has had its turn)
      const a = await askCard(q, t("A bite!"));
      if (closed) return;
      const r = record(game, { uid: q.uid, correct: a.correct, ms: a.ms, due: sh.due, extra: sh.extra, luck: sh.luck });
      saveGame();
      tell(r.review);
      answered(q.uid, a.correct);
      if (!a.correct) { await away(sh, t("It got away…")); return; }
      const hk = hook(game, { pond: pondId, sp: sh.sp, tier: tierOfRoll(r.roll) });
      let best = hk.tier;
      let roll = r.roll;
      const need = fightLength(hk.tier);
      const asked = [q.uid];
      if (need) {
        // A Legendary or better fights back: more right answers in a row, on other words.
        setMode("fight");
        sc.aura = FIGHT_GLOW;
        fighting = { sp: hk.sp, tier: best };
        say(hk.back ? t("It's the one that got away!") : t("It's fighting back!"), 1500);
        sfx("lucky");
        for (let i = 0; i < need; i++) {
          splash(sc.bob.x, sc.bob.y, 10, 1.2);
          await wait(1100);
          if (closed) return;
          const next = fightWord(asked);
          if (!next) break; // (no other word to ask: it tires)
          asked.push(next.q.uid);
          setMode("card");
          const na = await askCard(next.q, need - i === 1 ? t("Hold on! One more") : t("Hold on! {0} more", need - i));
          if (closed) return;
          const nr = record(game, { uid: next.q.uid, correct: na.correct, ms: na.ms, due: next.due, extra: next.extra, luck: next.luck });
          saveGame();
          tell(nr.review);
          answered(next.q.uid, na.correct);
          if (!na.correct) {
            fighting = null;
            escape(game, { pond: pondId, sp: hk.sp, tier: best });
            saveGame();
            await away(sh, t("It broke free! It is still out there…"));
            return;
          }
          if (tierOfRoll(nr.roll) > best) { best = tierOfRoll(nr.roll); roll = nr.roll; }
          fighting = { sp: hk.sp, tier: best };
          setMode("fight");
        }
      }
      // It is landed and saved first; reeling it in and the reveal are the show (closing the pond meanwhile loses nothing).
      fighting = null;
      const got = land(game, { pond: pondId, sp: hk.sp, tier: best, back: hk.back });
      saveGame();
      changed();
      shareCatch(got);
      await reel(sh, hk.sp);
      if (closed) return;
      // Its tier, told by the shared reveal: a chip over the scene for the common ones, the whole scene for Epic and up.
      const fish = fishById(got.fish.sp);
      // A pond guardian has its own moment whatever its tier: lights burst from it, and it gets the big reveal.
      const guard = guardShow && isGuardian(got.fish.sp);
      if (guard && sc.fish) {
        sc.fish.guard = true;
        sparkle(stand.x + 4 * K, stand.y - 40 * K, 70, pond.water[3]);
        sfx("lucky");
        await wait(700);
        if (closed) return;
      }
      const whole = guard || got.fish.t >= EPIC, told = feature("calm_finds"); // (calm_finds: the card under the pond says the catch, showCatch; nothing lies over it)
      // (a big one takes the whole pond, bar and all: on a phone the scene alone is too small for it)
      const shown = told ? null : reveal($(whole ? ".fish" : ".fish-stage"), { ...(roll && roll.rolled ? roll : {}), rolled: true, tier: got.fish.t, reward: null },
        { art: fishTile(got.fish.sp, got.fish.t), title: guard ? t("Pond guardian: {0}", t(fish.name)) : t(fish.name), text: [got.fish.cm.toLocaleString(), "cm"].join(" "), top: 10,
          ...(guard ? { mode: "show" } : {}) });
      lootOpen = shown;
      if (shown) await shown.landed;
      fishSprite(got.fish.sp, got.fish.t).then((s) => { if (sc.fish) sc.fish.sprite = s; }); // (now in its tier's colours)
      if (whole) await shown; // (a big one holds the scene until it is tapped away)
      lootOpen = null;
      if (closed) return;
      paintHud();
      await showCatch(got, roll, hk.back);
    } finally {
      fighting = null;
      sc.fish = null;
      sc.aura = null;
      sc.bob = null;
      sc.target = null;
      busy = false;
      if (!closed) { setMode("idle"); refresh(); }
    }
  }
  /** Another word for a fight: a shadow still in the water (a due one first), else any word that can be asked. */
  function fightWord(asked) {
    const now = new Date();
    for (const s of info.shadows.filter((x) => !asked.includes(x.uid) && !hadTurn(x.uid))) {
      const q = questionFor(game, vocab, s.uid, { dict, now });
      if (q) return { q, due: s.due, extra: s.extra, luck: s.luck };
    }
    const q = pickQuestion(game, vocab, rand, now, asked, dict);
    if (!q || asked.includes(q.uid)) return null;
    const v = vocab.find((w) => uidOf(w) === q.uid);
    const c = v ? classify(game, v, { today: dayNumber(now), flashDue, boss: (uid) => isBoss(game, uid) }) : { due: false, extra: true };
    return { q, due: c.due, extra: c.extra, luck: luckOf(game, pondId) };
  }
  /** The fish is off: the shadow darts away, the creature is sorry about it. */
  async function away(sh, words) {
    sh.mode = "flee";
    sh.dir = 1;
    sc.aura = null;
    if (sc.bob) splash(sc.bob.x, sc.bob.y, 6);
    sc.bob = null;
    setMode("away");
    if (words) { say(words, 1700); sc.emote = { id: "sweat", until: performance.now() + 1500 }; }
    await wait(words ? 1200 : 300);
  }
  /** Reel it in: the shadow is pulled to the dock, then the fish leaps out and is held up. `k`: how much of the usual
   * time it takes (beside the cards, a little less for a catch that is shown over the pond only). */
  async function reel(sh, sp, k = 1) {
    setMode("reel");
    const from = { ...sc.bob };
    const to = aboard() ? { x: stand.x + 22, y: BOAT_WATER - 2 } : { x: DOCK_END + 2, y: FEET_Y + 8 }; // (to the bow, or the dock's end)
    const t0 = performance.now();
    while (!closed && performance.now() - t0 < 900 * k) {
      const q = ease((performance.now() - t0) / (900 * k));
      sc.bob.x = lerp(from.x, to.x, q) + Math.sin(q * 16) * 4 * (1 - q);
      sc.bob.y = lerp(from.y, to.y, q);
      if (rand() < 0.3) splash(sc.bob.x, sc.bob.y, 1, 0.6);
      await wait(30);
    }
    if (closed) return;
    splash(to.x, to.y, 12, 1.3);
    if (sh) sh.mode = "gone";
    sc.fish = { sprite: null, from: [to.x - SPRITE[0] / 2, to.y - SPRITE[1]] };
    fishSprite(sp, 0).then((s) => { if (sc.fish && !sc.fish.sprite) sc.fish.sprite = s; }); // (plain until its tier is revealed)
    sc.bob = null;
    setMode("leap");
    sfx("common");
    await wait(560 * k);
    setMode("cheer");
    sc.emote = { id: "love", until: performance.now() + 1200 * k };
    await wait(500 * k);
  }

  // ----- the catch, shown -----
  /** What was landed: its tier, the fish, its length, what is new about it, and the pearls in it. Resolves when tapped away. */
  function showCatch(got, roll, back) {
    return new Promise((resolve) => {
      const fish = fishById(got.fish.sp);
      const tier = TIERS[got.fish.t];
      const box = h(`<div class="fish-catch">
        <div class="fish-catch-row">
          <span class="fish-catch-pic"></span>
          <span class="fish-catch-text"><span class="fish-tier"></span><strong class="fish-catch-name"></strong>
            <span class="fish-catch-cm" translate="no"></span></span>
        </div>
        <span class="fish-catch-tags"></span>
        <span class="fish-catch-gains"></span>
        <button type="button" class="primary fish-cast">Keep fishing</button>
      </div>`);
      box.style.setProperty("--tier", tier.colour);
      box.querySelector(".fish-tier").textContent = tier.name;
      box.querySelector(".fish-catch-pic").append(fishPicture(got.fish.sp, got.fish.t, 4));
      box.querySelector(".fish-catch-name").textContent = fish.name;
      box.querySelector(".fish-catch-cm").textContent = [got.fish.cm.toLocaleString(), "cm"].join(" "); // (a unit's symbol)
      const tags = box.querySelector(".fish-catch-tags");
      const tag = (text) => { const el = h(`<span class="fish-tag"></span>`); el.textContent = text; tags.append(el); };
      if (guardShow && isGuardian(got.fish.sp)) tag(t("Pond guardian"));
      if (back) tag(t("The one that got away"));
      if (got.newKind) tag(t("New fish!"));
      else if (got.newTier) tag(t("New in your Fishdex"));
      if (got.longest && !got.newKind) tag(t("Your longest yet"));
      if (roll && roll.boss) tag(t("Boss word beaten"));
      const gains = box.querySelector(".fish-catch-gains");
      gains.innerHTML = `<span class="gs-amount cur-coin" title="What it sells for">${icon("coin")}${got.fish.w}</span>`
        + (got.pearls ? `<span class="gs-amount fish-pearl-gain" title="Pearls found in it">${icon("pearl")}+${got.pearls}</span>` : "")
        + (roll && roll.rolled && roll.luck ? `<span class="gs-amount fish-luck-was" title="How lucky this cast was">${icon("luck")}×${Math.round(roll.luck * 100) / 100}</span>` : "");
      let done = false;
      const finish = () => { if (done) return; done = true; catchOpen = null; box.remove(); if (!closed) $(".fish-act").hidden = false; resolve(); };
      box.querySelector("button").onclick = finish;
      catchOpen = finish;
      $(".fish-act").hidden = true;
      $(".fish-foot").append(box);
      box.querySelector("button").focus({ preventScroll: true });
      if (roll && roll.golden) say(t("Luck charm! Triple luck for 10 minutes."), 2600);
    });
  }
  let catchOpen = null;
  let fighting = null; // the fish being fought ({sp, tier}): walking away from the fight lets it go, as a wrong answer does
  let lootOpen = null; // the reveal playing (reveal.js), so it can be taken away if the pond is closed under it
  let hooked = null; // beside the cards: the fish on the line between answers, {sh, sp, need, done, from} (fishing.js reels)

  // ----- review while you play (prototype "review_play": game/reviewplay.js) -----
  // With cards waiting, the vocab reviewer comes up over the pond (beside it on a computer). Turning a card casts; each
  // answer is one reel on the fish on the line, the same whichever answer, and its last reel lands it (a small fish
  // takes one, a big one three: fishing.js reelsFor). It is the only way to fish: the pond's own casts and
  // questions are never offered (the owner, 2026-11-28: "There shouldn't be a Quick play
  // button to bring it back to how it was", and "That entire option shouldn't be available"). Done at the end of the cards (or on "All caught up")
  // closes the pond.
  const PENDING = { close() {}, reviewing: () => false };
  let rp = PENDING; // the docked reviewer; until it has come up, PENDING holds its place (nothing casts meanwhile)
  async function startReview() {
    if (rp !== PENDING || closed) return;
    const r = await dockReview({ wrap, foot: $(".fish-foot"), kind: "fish", turn: () => reviewCast(), act: (a, luck) => reviewCatch(luck, a.practice ? PRACTICE_TOP_TIER : Infinity, !!a.last),
      practiceAct: ({ right, late }) => practiceStep(right, late), again: () => againCast(), ended: () => { rp = null; close(); } });
    if (!r) return; // (the words couldn't be loaded: the pond shows, with nothing to cast)
    if (closed) { r.close(); return; }
    rp = r;
  }
  /** A card turned beside the pond: the line goes out to one of the fish swimming, any of them (or the middle of the
   * water), so easy fish and hard ones come as they swim. With a fish already on the line it stays out: this card's
   * answer is its next reel. */
  function reviewCast() {
    if (hooked && !closed) return t("Answer this card to reel it in.");
    if (closed || busy || trip || sc.mode !== "idle") return "";
    const swimming = sc.shadows.filter((x) => x.mode === "swim" && x.alpha > 0.5);
    const s = swimming[Math.floor(rand() * swimming.length)];
    const sw = swim();
    sc.bob = s ? { x: clamp(s.x + 12 * s.dir, sw.x0, sw.x1), y: clamp(s.y, sw.y0, sw.y1) } : { x: lerp(sw.x0, sw.x1, 0.4), y: lerp(sw.y0, sw.y1, 0.5) };
    sc.target = null;
    setMode("cast");
    sfx("pet");
    return t("The line flies out…");
  }
  /** A card answered beside the pond: one reel on the fish on the line, whatever the answer (the owner: the same in the
   * game for "Remembered" and "Not remembered"; of the reels, "It reels like any answer"). A fish takes as many reels
   * as it is big (fishing.reelsFor: 1 to 3, a guardian 4). Until its last one each reel is a tug (below): the line
   * pulls tight, the fish fights and comes a step closer to the dock, and it stays on the line for the next card. Its
   * last reel lands it: its rarity is rolled then, at the pond's luck (a due card's, the rod, the creature's home
   * water, a Golden hour) times `luck` (the memory calls meter, a spot check passed, kept for the landing) times its
   * reels (reelLuck: "every reel adds luck"), Legendary at most, and not counted in the flashcards' own luck record
   * (farm.rollTier). `last`: the deck's last card lands the fish whatever reels it still had. Nothing gets away.
   * It is pulled up and shown big (fishing.catchShow): over the pond for a moment, or, the best ones, over the whole
   * screen until tapped, the cards and their clocks waiting under it (reviewplay's cover) and never over a spot check
   * that is being answered (its quiet). */
  // (`topTier`: practice's smaller catches, spotcheck.js PRACTICE_TOP_TIER)
  async function reviewCatch(luck, topTier = Infinity, last = false) {
    if (trip && tripDone) await tripDone.p; // (the boat under way: the catch waits for it to come in)
    if (closed || busy) return null;
    if (!hooked && !sc.bob) reviewCast();
    if (!sc.bob) { hooked = null; return null; }
    busy = true;
    let landed = false;
    try {
      if (!hooked) { // the bite: this answer's reel is its first
        const free = sc.shadows.filter((x) => x.mode === "swim" || x.mode === "approach" || x.mode === "nibble")
          .sort((a, b) => Math.hypot(a.x - sc.bob.x, a.y - sc.bob.y) - Math.hypot(b.x - sc.bob.x, b.y - sc.bob.y));
        const bit = sc.target || free[0] || null;
        const kind = bit && bit.sp ? bit.sp : pickKind(pondId, bit ? bit.cls : "m", rand);
        // (a practice catch, "Keep playing": one reel, as it was)
        hooked = { sh: bit, sp: kind, need: topTier !== Infinity ? 1 : reelsFor(kind), done: 0, from: { ...sc.bob } };
        if (bit) {
          if (bit.side !== 1 && bit.side !== -1) bit.side = bit.x <= sc.bob.x ? -1 : 1; // (one that hadn't come over yet)
          bit.mode = "hooked";
          sc.target = bit;
        }
        sc.emote = { id: "exclaim", until: performance.now() + 600 };
        splash(sc.bob.x, sc.bob.y, 8);
        sfx("surprise");
      }
      const hk = hooked;
      hk.done++;
      if (hk.done < hk.need && !last) { // not its last reel: a tug, and it stays on the line for the next card
        await tug(hk);
        if (closed) return null;
        const left = hk.need - hk.done;
        return { text: hk.done === 1 ? t("Hooked! Reels left: {0}", left) : t("It's fighting! Reels left: {0}", left), lucky: false };
      }
      hooked = null;
      landed = true;
      const sh = hk.sh, sp = hk.sp, reels = hk.done;
      const tier = Math.min(topTier, rollTier(DUE_LUCK * luckOf(game, pondId) * (golden(game) > 0 ? GOLDEN_LUCK : 1) * luck * reelLuck(reels)));
      const got = land(game, { pond: pondId, sp, tier, reels });
      saveGame();
      changed();
      shareCatch(got);
      const guard = guardShow && isGuardian(sp);
      const show = catchShow({ tier, newKind: got.newKind, guardian: guard, practice: topTier !== Infinity, reels });
      if (lootOpen) { lootOpen.close(); lootOpen = null; } // (the catch before, if it is still up: this one is on its way)
      await reel(sh, sp, show === "whole" ? 1 : 0.75);
      if (closed) return null;
      const fish = fishById(sp);
      fishSprite(sp, tier).then((pic) => { if (sc.fish) sc.fish.sprite = pic; });
      paintHud();
      const what = got.newKind ? t("New fish!") : got.longest ? t("Your longest yet") : got.newTier ? t("New in your Fishdex") : "";
      const told = { art: fishTile(sp, tier), title: guard ? t("Pond guardian: {0}", t(fish.name)) : t(fish.name),
        text: [[got.fish.cm.toLocaleString(), "cm"].join(" "), what].filter(Boolean).join(" · "), top: 10, mode: "show" };
      if (feature("calm_finds")) { // (said small beside the cards, never over the pond, and nothing waits for it: calmfinds.js; again in the list at the end)
        calmFinds($(".fish-stage")).got({ tier, name: told.title, sub: told.text, news: what, make: () => fishTile(sp, tier) });
      } else if (show === "whole") {
        if (rp.quiet) await rp.quiet(); // (a spot check being answered is finished first: the fish is held up meanwhile)
        if (closed) return null;
        const shown = reveal(wrap, { rolled: true, tier, reward: null }, { ...told, hold: UNTIL_TAPPED });
        lootOpen = shown;
        if (rp.cover) rp.cover(shown);
        await shown;
        if (lootOpen === shown) lootOpen = null;
      } else {
        const shown = reveal($(".fish-stage"), { rolled: true, tier, reward: null }, { ...told, hold: catchHold(tier), keys: false, hint: false });
        lootOpen = shown;
        shown.then(() => { if (lootOpen === shown) lootOpen = null; });
        await shown.landed; // (it goes by itself, or at a tap on it, or when the next fish is on its way)
      }
      return { text: t("Landed: {0} {1}", t(TIERS[tier].name), t(fish.name)), lucky: true };
    } finally {
      busy = false;
      if (landed || closed || !hooked) { // (the line comes in; between reels it stays out, the fish on it)
        sc.fish = null;
        sc.aura = null;
        sc.bob = null;
        sc.target = null;
        if (!closed) { setMode("idle"); refresh(); }
      }
    }
  }
  /** One reel that isn't the last: the fish runs out a little, then is hauled in to its next place, `done` of `need`
   * of the way from where it bit to the dock (fishing.reelPull), thrashing and splashing as it comes; the rod stays
   * bent and the line tight after it (the "fight" pose) until the next card's answer. */
  async function tug(hk) {
    setMode("fight");
    const from = { ...sc.bob };
    const end = aboard() ? { x: stand.x + 22, y: BOAT_WATER - 2 } : { x: DOCK_END + 2, y: FEET_Y + 8 }; // (as reel's)
    const k = reelPull(hk.done, hk.need);
    const to = { x: lerp(hk.from.x, end.x, k), y: lerp(hk.from.y, end.y, k) };
    const t0 = performance.now(), ms = 950;
    while (!closed && sc.bob && performance.now() - t0 < ms) {
      const q = (performance.now() - t0) / ms;
      const e = q < 0.22 ? -0.2 * Math.sin((q / 0.22) * (Math.PI / 2)) : lerp(-0.2, 1, ease((q - 0.22) / 0.78));
      sc.bob.x = lerp(from.x, to.x, e) + Math.sin(q * 20) * 3 * (1 - q);
      sc.bob.y = lerp(from.y, to.y, e) + Math.cos(q * 14) * 1.5 * (1 - q);
      if (rand() < 0.35) splash(sc.bob.x, sc.bob.y, 1, 0.7);
      await wait(30);
    }
    if (closed || !sc.bob) return;
    sc.bob.x = to.x;
    sc.bob.y = to.y;
    splash(to.x, to.y, 6, 0.9);
    sfx("tick");
  }
  /** The fish on the line is let go (the pond changed under it): nothing had been rolled or kept, so nothing is lost. */
  function letGo() {
    if (!hooked) return;
    if (hooked.sh && hooked.sh.mode === "hooked") { hooked.sh.mode = "swim"; hooked.sh.rest = 0; }
    hooked = null;
    sc.bob = null;
    sc.target = null;
    if (!closed) setMode("idle");
  }

  /** "Keep playing" at the pond (the owner, 2026-11-28: one answer should not do both the cast and the catch): the
   * answers take turns, cast, reel in, cast, reel in. With the line in, an answer casts it, right or wrong; with it out,
   * a right answer reels the fish in (Common or Uncommon at most: PRACTICE_TOP_TIER) and a wrong one, or none in time,
   * lets it get away: the line comes back empty and the next answer casts again. Nothing is recorded either way. */
  async function practiceStep(right, late) {
    if (hooked) return reviewCatch(1); // (a fish from the cards still on the line: this answer is its next reel, as theirs)
    const step = practiceTurn(!!sc.bob, right);
    if (step === "cast") return { text: reviewCast() };
    if (step === "land") return reviewCatch(1, PRACTICE_TOP_TIER);
    if (closed || busy) return null;
    splash(sc.bob.x, sc.bob.y, 4);
    reelIn();
    if (sc.bob) { sc.bob = null; sc.target = null; setMode("idle"); } // (whatever it was doing, the line is in)
    return { text: late ? t("Too slow: it got away") : t("Wrong answer: it got away") };
  }

  /** A "Practise again" answer beside the pond (prototype "practice_again", reviewplay.js): the line comes back in with a
   * splash and nothing on it. Nothing is landed, kept, rolled or paid, and the pond's luck is untouched. */
  async function againCast() {
    if (closed || busy) return null;
    letGo();
    if (!sc.bob) reviewCast();
    if (!sc.bob) return null;
    splash(sc.bob.x, sc.bob.y, 4);
    reelIn();
    if (sc.bob) { sc.bob = null; sc.target = null; setMode("idle"); }
    return { text: t("Practice: the line comes back in. Nothing is caught.") };
  }

  // ----- changing pond, the luck explained -----
  function pondBox() {
    if (busy || trip) return;
    const m = openModal({ title: t("Ponds"), cls: "gs-detail-back" });
    const list = h(`<div class="fish-ponds"></div>`);
    for (const p of PONDS) {
      const need = pondNeed(game, p.id);
      const home = game.creature.type === p.id;
      const b = h(`<button type="button" class="fish-pond-row${p.id === pondId ? " on" : ""}"><i class="fish-swatch"></i>
        <span class="fish-pond-text"><strong></strong><span class="fish-pond-sub"></span></span><span class="fish-pond-end"></span></button>`);
      b.querySelector(".fish-swatch").style.background = p.water[2];
      b.querySelector("strong").textContent = p.name;
      const sub = b.querySelector(".fish-pond-sub");
      sub.textContent = !need.open ? t("Beat {0} champions or catch {1} fish to open it.", need.gyms, need.caught)
        : home ? t("{0} water. Your creature's home: luck ×{1}", t(TYPES[p.id].name), luckOf(game, p.id)) : t("{0} water", t(TYPES[p.id].name));
      b.querySelector(".fish-pond-end").innerHTML = need.open ? (p.id === pondId ? icon("check") : "") : icon("lock");
      b.disabled = !need.open;
      b.onclick = () => { m.close(); if (p.id !== pondId) changePond(p.id); };
      list.append(b);
    }
    m.body.append(list);
  }
  /** Off to another pond: by boat (prototype "boat") a trip, steaming off to the right and in again from the left;
   * from the pier's dock to a pond reached by boat it only comes in, and back to the dock it only steams off. */
  function changePond(id) {
    letGo(); // (a fish on the line stays in the pond that is left)
    const kind = boat ? tripKind(pondId, id) : "";
    if (!kind) { arrivePond(id); return; }
    if (sc.mode === "wait" || sc.mode === "cast") reelIn();
    if (!tripDone) { let resolve; const p = new Promise((r) => { resolve = r; }); tripDone = { p, resolve }; }
    sfx("tick");
    if (kind === "arrive") { arrivePond(id); trip = { phase: "in", t0: performance.now(), to: id }; }
    else trip = { phase: "out", t0: performance.now(), to: id };
    hint();
  }
  function arrivePond(id) {
    pondId = id;
    pond = pondById(id);
    F.pond = id;
    saveGame();
    waters = {};
    loadScene();
    sc.shadows = [];
    refresh(true);
    const e = escapedIn(game, id);
    if (e) say(t("Something big got away here today. It is still out there…"), 2600);
  }
  /** The fish count, tapped (the owner, 2026-11-30: "The fish icon doesn't seem to do anything here": it was the one
   * chip of the three that wasn't a button): what the number is, in a box like the luck's. */
  function dueBox() {
    const m = openModal({ title: t("Fish in the water"), cls: "gs-detail-back" });
    const box = h(`<div class="fish-luck-list"><div class="fish-luck-row"><span></span><b translate="no"></b></div></div>`);
    box.querySelector("span").textContent = t("Words due for review");
    box.querySelector("b").textContent = (info.practice ? 0 : info.due).toLocaleString(); // (the whole number: the chip stops at 99+)
    const p = h(`<p class="gs-detail-text"></p>`);
    p.textContent = info.practice
      ? t("Nothing is due right now, so these are practice fish: words that aren't due yet. They carry less luck. New fish swim in as your words come due.")
      : t("Each word that is due for review is a fish. Cast, answer its word, and you land it. When none are left you can keep playing with practice fish, which carry less luck.");
    m.body.append(box, p);
  }
  function luckBox() {
    const m = openModal({ title: t("Luck"), cls: "gs-detail-back" });
    const home = game.creature.type === pondId;
    const rows = [
      [t("Your rod: {0}", t(RODS[F.rod].name)), `×${RODS[F.rod].luck}`],
      [home ? t("Your creature's home water") : t("Not your creature's home water"), home ? "×1.25" : "×1"],
      [t("A word due for review"), "×2"],
      [t("A word you often miss (a big shadow)"), "×1.25"],
      [t("A practice fish (a word that isn't due)"), "×0.25"],
      [t("A bigger fish: 2, 3 or 4 cards to reel in"), "×2, ×3, ×4"],
    ];
    const box = h(`<div class="fish-luck-list"></div>`);
    for (const [k, v] of rows) {
      const r = h(`<div class="fish-luck-row"><span></span><b translate="no"></b></div>`);
      r.querySelector("span").textContent = k;
      r.querySelector("b").textContent = v;
      box.append(r);
    }
    const p = h(`<p class="gs-detail-text"></p>`);
    p.textContent = t("Luck makes the rarer tiers likelier. Right answers in a row add more, and so does a Luck charm. Better rods are bought with pearls, found inside rarer fish.");
    m.body.append(box, p);
  }

  // ----- the gate: nothing to ask yet -----
  function gate() {
    const g = $(".fish-gate");
    g.hidden = false;
    $(".fish-act").hidden = true;
    if (!saved) { // (no words at all, a new learner: the ready-made list, whose words then swim here)
      const card = h(`<div class="fish-gate-card"><strong>The pond is empty</strong><p></p></div>`);
      card.querySelector("p").textContent = t("Fish are your saved words. Add a ready-made list and they will be swimming here.");
      card.append(startWords({ cls: "btn primary", leave: (hash) => { close(); location.hash = hash; }, onStart: () => { if (!closed) stock(); } }));
      g.replaceChildren(card);
      return;
    }
    g.replaceChildren(h(`<div class="fish-gate-card"><strong>The pond is empty</strong>
      <p>Fish are your saved words. Save at least four words with their meanings, and they will be swimming here.</p>
      <a class="btn primary" href="#/vocab">Open Vocab</a></div>`));
    g.querySelector("a").addEventListener("click", () => close());
  }

  // ----- input -----
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button || rp) return; // (beside the cards, the cards cast)
    const [x, y] = scenePoint(e);
    if (sc.mode === "idle" && y >= WATER_Y) cast(x, y);
    else if (sc.mode === "idle") castAtBest();
  });
  $(".fish-cast").onclick = () => (sc.mode === "idle" ? castAtBest() : reelIn());
  $(".fish-pond").onclick = pondBox;
  $(".fish-luck").onclick = luckBox;
  $(".fish-due").onclick = dueBox;
  // (the pearls' box is the currencies' own, opened from here: the game-wide tap for counters (info.js currencyTaps) is
  // only listening once the Games screen has been shown, and the pond can be opened without it)
  $(".fish-pearls").onclick = () => import("./info.js").then((m) => m.openCurrency("pearls", game, opts.sheet && !busy ? (tab) => { close(); opts.sheet(tab); } : null)).catch(() => {});
  $(".fish-basket").onclick = () => { if (busy) return; close(); if (opts.sheet) opts.sheet("basket"); };
  $(".fish-close").onclick = () => close();
  const onKey = (e) => {
    if (closed || document.querySelector(".modal-back")) return;
    if (e.key === "Escape") { if (!lootOpen) { e.preventDefault(); close(); } return; } // (a reveal on screen is put away first)
    if (rp) return; // (the cards beside the pond have the keys)
    if (card && !card.done) {
      const i = KEYS.indexOf(e.key);
      if (i >= 0) { e.preventDefault(); choose(i); }
      return;
    }
    if (e.key === " " || e.key === "Enter") {
      if (lootOpen) return; // (a reveal on screen takes these itself)
      if (e.target && e.target.closest && e.target.closest("button, a")) return; // (the button's own press)
      e.preventDefault();
      if (catchOpen) catchOpen();
      else if (sc.mode === "idle") castAtBest();
      else reelIn();
    }
  };
  document.addEventListener("keydown", onKey);
  // Leaving the app with a card open counts as too slow (else the word could be looked up meanwhile).
  const onHide = () => { if (document.hidden && card && !card.done) choose(null); };
  document.addEventListener("visibilitychange", onHide);

  // ----- the loop -----
  let raf = 0;
  let last = performance.now();
  let hudAt = 0;
  let stood = 0; // since when the pond waits (0: it doesn't)
  let lastTs = -1e9;
  function loop(ts) {
    if (closed) return;
    raf = requestAnimationFrame(loop);
    if (ts != null) { if (ts - lastTs < FRAME_MIN_MS) return; lastTs = ts; } // (60 a second at most: a 120 Hz screen draws every other frame, lighting.js)
    drew();
    const now = performance.now();
    const at = rp && rp.time ? rp.time(now, busy || !!trip || sc.mode === "cast" || !frameGate.settled) : now; // (it waits under the end screen of the cards, once its pictures are there: reviewplay.js)
    if (stood && at === now && sc.t0 <= stood) sc.t0 += now - stood; // (the line goes on where it was)
    const dt = at < now ? 0 : Math.min(0.1, (now - last) / 1000);
    stood = at < now ? at : 0;
    last = now;
    try { paintCardTimer(); tick(dt, at); if (stood) framePrev = 0; } catch (err) { if (!loop.failed) { loop.failed = true; console.error("Pond frame failed:", err); } }
    if (now - hudAt > 1000) { hudAt = now; if (golden(game) || !$(".fish-golden").hidden) paintHud(); }
  }

  function close() {
    if (closed) return;
    // A card left open is a fish let go: it counts as a miss, as running out of time does.
    if (card && !card.done) {
      const c = card;
      c.done = true;
      record(game, { uid: c.q.uid, correct: false, ms: performance.now() - c.shownAt, due: true, extra: false, luck: 1 });
      turnTaken(game, c.q.uid, false);
      saveGame();
    }
    if (fighting) { escape(game, { pond: pondId, sp: fighting.sp, tier: fighting.tier }); fighting = null; saveGame(); }
    hooked = null; // (a fish between reels beside the cards: nothing was rolled or kept yet)
    closed = true;
    if (tripDone) { tripDone.resolve(); tripDone = null; } // (a catch waiting for the boat: let go, as the pond closes)
    if (rp) { const r = rp; rp = null; r.close(); }
    cancelAnimationFrame(raf);
    clearTimeout(sayTimer);
    stopStudy();
    document.removeEventListener("keydown", onKey);
    document.removeEventListener("visibilitychange", onHide);
    try { if (lootOpen) lootOpen.close(); } catch { /* already gone */ }
    try { player.stop(); stopDevice(); } catch { /* nothing was playing */ }
    wrap.remove();
    changed();
    if (opts.closed) opts.closed();
  }

  paintHud();
  hint();
  // (aboard from the village, prototype "boat": the boat comes in with the creature on its foredeck)
  if (opts.arrive && aboard()) { let resolve; const p = new Promise((r) => { resolve = r; }); tripDone = { p, resolve }; trip = { phase: "in", t0: performance.now(), to: pondId }; }
  loop();
  // (again after a new learner's first words are added: gate)
  const stock = () => Promise.all([loadWords(game), battleDictionary().catch(() => null)]).then(([w, d]) => {
    if (closed) return;
    vocab = w.vocab;
    saved = w.all.length;
    flashDue = w.flashDue;
    dict = d;
    if (!canFish(game, vocab) && !feature("practice_cards")) { gate(); return; } // (practice_cards: the cards' own end screen says how to go on, with any number of words)
    $(".fish-gate").hidden = true;
    refresh(true);
    const e = escapedIn(game, pondId);
    if (e) say(t("Something big got away here today. It is still out there…"), 2600);
    startReview(); // (with cards waiting, the reviewer comes up beside the pond: review_play)
  });
  stock();
  return close;
}
