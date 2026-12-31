// The creature's home card at the bottom of Home: a small living scene, and under it a thin level bar,
// two currencies and the goal streak, and six big tiles: Battle, Creatures, Shop, Garden, then Fishing and Words (which
// words every game asks) side by side, each with a short line under its word.
//
// It is learnt by playing rather than by reading (the owner, 2026-11-06): the day's goal is a ring on the
// ground around the creature that fills as you study, its hearts float over its head, buildings glow when
// their glow is ready and are gathered with a tap, a friend's gift waits in the scene to be opened, and
// what you earn flies into the counter that keeps it (fly.js). A red dot on a tile says something waits
// there (homecard.js). The long explanations (info.js) stay a hold, or a "?" in each sheet, away.

import { api, h, toast } from "../app.js";
import { detectLanguage, setLang, studyLanguage } from "../languages.js";
import { FOLK, knownKeys, lineFor, lineWords, poseOf, readLine } from "./muffles.js";
import { gaitShown, gaitTick, newGait, sheetOf, steadyAt, stripFile, stroll, walkFile } from "./mufflewalk.js";
import { seenOf } from "../lexicon/seen.js";
import { COUNTER_SPOT, HALL_DOOR_SPOT, HALL_WALK, hallBlocked, hallMap, tapHall } from "./hall.js";
import { championOn, championScene, hideChampion, openChampion, placeChampion } from "./champion-ui.js";
import { DAIS_FRONT } from "./champion.js";
import { CROPS, WILTED, beesToday, buildingsOn, cropById as cropOf, cropCol, decorById, decorOn, farmJobs, farmOf, fieldSize, harvest as harvestPlant, level as upLevel, placeBuilding, placeDecor, plantState, seasonOf, spots as fieldSpots, sprinklerOn, underGlass } from "./farm.js";
import { openBuilding } from "./garden.js";
import { structureArt } from "./sections.js";
import { BARN, FARM_GATE, FARM_IN, FARM_W, FARM_WALK, SEED_STAND, UPGRADE_AT, farmBlocked, farmCamera, farmMap, inPen, plotAt, spotXY, sprinklerAt, tapFarm } from "./farmmap.js";
import { openFarm } from "./farmpage.js";
import { askToDig, askToWater, decorCard, harvestLine, openBarn, openCookbook, openFence, openFruitStall, openOrder, openSeedStand, openShrine, pickSeed, plantCard, upgradeCard, windmillCard } from "./farm-ui.js";
import { buffsOf, festivalDay, ordersToday, wokenKeys } from "./farmuses.js";
import { shrineTier } from "./idle.js";
import { states as reviewStates } from "../review/deck.js";
import { openModal } from "../components/modal.js";
import { icon as lineIcon } from "../icons.js";
import * as social from "../social.js";
import { EMOTES, FX_FRAMES, GROWN, HABITAT, SHADOW, STAGES, TYPES, itemById } from "./data.js";
import { kindNameInLine } from "./beastnames.js";
import { homeOf, isSmall, putAway, setSpot, spotOf } from "./home.js";
import { automated, collect, garden, hearts, isHungry, tick as gardenTick } from "./idle.js";
import { feedBest, hungryButton, wantedFood } from "./hunger-ui.js";
import { actionsFor, dressFeedOn, openDressUp, openFeed } from "./dressfeed-ui.js";
import { RUG_ART, RUG_H, TWO_LINES, CLOSE_MS, drawRug, openness, placeRug, rugThings, slide, tapBox, thingArt, underRug, wordEnd } from "./creaturerug.js";
import { highlightOn, padInUse } from "../gamepad.js";
import { describe, formOf, isGrown, stageOf } from "./genome.js";
import { t, uiLanguage } from "../i18n.js";
import { badgeToast, loadWords, openBattleMenu, openWordChoice } from "./battle-ui.js";
import { publishNow } from "./friends-game.js";
import { FULLY_GROWN_COINS, GOALS, checkBadges, dayKey, levelOf, receiveGift } from "./rules.js";
import { FRAME, animAt, artCache, artState, beastHeight, composeCreature, drawLiving, drawSheet, drawingOf, dressEgg, eggFile, icon, loadImage, sceneGate, strideWatch, warmArt } from "./render.js";
import { learntArt, noteArt, placesArt } from "./artahead.js";
import { checkAnki, countCourseWords, getGame, onGame, rollNumber, saveGame, sfx } from "./game.js";
import { openShop } from "./shop.js";
import { currencyTaps, openCurrency, openEarned, openEvolution } from "./info.js";
import { cleanName } from "./remote.js";
import { KINDS, SHOP_SEEN_KEY, collectables, gains, goalRing, ringPixels, tileDots, wallet } from "./homecard.js";
import { fly } from "./fly.js";
import { openPond } from "./fishing-ui.js";
import { PONDS, fishingOf, pondNeed } from "./fishing.js";
import { aquariumView, drawTinyFish } from "./aquarium.js";
import { TANK_SIZE } from "./fishdata.js";
import { TIERS } from "./loot.js";
import { feature, waiting } from "../prototype.js";
import { flagsOf } from "./advlore.js";
import { fireHtml, setFire } from "../review/fire.js";
import { lastStreak } from "../review/flame.js";
import { BEATS, KNOCK, KNOCK_ROUND, KNOCK_SOUNDS, introSpots, knockDue, markScene } from "./intro.js";
import { doorScene, drawKnock, knockLook } from "./intro-ui.js";
import { arcsDone, questsNow } from "./quests.js";
import { BURROW_ART, BURROW_FIXED, CURTAINS, DECOR as BURROW_DECOR, FLOORS, HANG_AT, TABLE as BURROW_TABLE, DOOR_ART, DOOR_MS, FILES as BURROW_FILES, FIRE as STOVE, RUG_AT, SIZE as BURROW_SIZE, SUN_AT, WATER, caseTrophies, doorStep, knockFrame, mailboxFile, onPiece, settle as freeUp } from "./burrow.js";
import { VIEW_FILES as BURROW_VIEW, burrowView } from "./burrowview.js";
import { sunColour } from "./indoorlight.js";
import { ROOM, blockedCells, cellKey, clampToFloor, depthScale, findPath, isIndoor, roomLayout, savedView, saveView, tapIn, useBurrow } from "./room.js";
import { SHELF, TROPHY, onShelf, shelfOf } from "./trophyshelf.js";
import { after as decorAfter, artWaiting as decorArtWaiting, drawPiece as drawDecorPiece, drawFlat, drawFloor, drawRoom as drawDecorRoom, hearthAt, decorLights, fixedSpot, furnitureOf, mountDecor, ownPieces, pieceHeight, pieceWidth, rugOut } from "./cottage-ui.js";
import { mountStamps } from "./stamps-ui.js";
import { SHRINE } from "./yard.js";
import { BOAT_YARD, COTTAGE, PIER_CHAIR, PIER_RIPPLES, TROPHY_POST, YARD_DOOR_SPOT, YARD_EGG, boatAt, cameraFor, decorSpot, plotSpot, stationAt, stationById, tankSpot, tapYard, thingSpot, yardBlocked, yardMap, yardWalk } from "./yard.js";
import { openTrophy, trophyAt, trophyLine, trophyOn, trophyScene } from "./trophy-ui.js";
import { HOME_POND, boatOn, boatPond } from "./boat.js";
import { boatGlows, boatScene } from "./boat-ui.js";
import { CAVE_IN, CAVE_UP, CAVE_WALK, GLYPH_FRONT, MOUTH_SPOT, NORTH_TOP, TRAIL_IN, TRAIL_UP, TRAIL_WALK, caveBlocked, caveMap, onNorthPath, tabletFront,
  tapCave, tapTrail, trailBlocked, trailCamera, trailMap } from "./glyphcave.js";
import { caveLight, caveScene, caveWall, northScene, trailLights, trailScene, trailWater } from "./glyphcave-ui.js";
import { festivalNow, festivalOrder } from "./festival.js";
import { FEST_HOST, festivalExtras, festivalLights, festivalOverlay, festivalScene, festivalSpot, festivalTap, openFestival } from "./festival-ui.js";
import { celebrate, celebrateChapters, chaptersDue, glyphNow, newlyDone, openGlyph, openMini, openWall, refreshGlyph, waystoneNote } from "./glyph-ui.js";
import { chapterById, hasChapter } from "./glyph.js";
import { FIRE, FIRE_FRONT, LISTENERS, LOGS, OVERLOOK_IN, OVERLOOK_UP, OVERLOOK_WALK, SONG_FOLK, STEPS_FOOT, TELESCOPE_FRONT, evening,
  onCircle, onSteps, overlookBlocked, overlookMap, storyFor, tapOverlook } from "./glyphrewards.js";
import { awakenLight, circleScene, fireLight, momentOf, overlookLights, overlookScene, ringScene, songScene, stepsScene } from "./glyphrewards-ui.js";
import { COVE_DOWN, COVE_IN, COVE_WALK, GATE, SOUTH_BOTTOM, stallFront, atGate, coveBlocked, coveCamera, coveMap, onSouthPath, tapCove } from "./glyphcove.js";
import { gateScene } from "./covegate-ui.js";
import { WISP, lanternsOf, newWisp, pathOn, pathScene } from "./lanternpath.js"; // (prototype lantern_path)
import { coveLights, coveScene } from "./glyphcove-ui.js";
import { fogPlace, fogStrength } from "./glyphfog.js";
import { fogScene } from "./glyphfog-ui.js";
import { GROUND_LUM, nightLum, rimWatch } from "./darkrim.js";
import { darkAt, hourOf, isNight, nightShare, rainyOn } from "./daylight.js";
import { calm, glows, lightHook, nightShade, rainDrops, rainShade } from "./daylight-ui.js";
import { FRAME_MIN_MS, frameWatch, lightingLevel, stepDown, upLevel as lightUpLevel } from "./lighting.js";
import { appAway, drew } from "./away.js";
import { ROOF_SNOW, cleanSnow, roofSnow, snowMap, snowOf } from "./snowmap.js";
import { snowfall, themeNow } from "./theme.js";
import { SNOWMAN, XMAS_TREE, fightScene, paneLights, paneScene, snowFlakes, snowScene, snowSprite, treeLights, treeScene, treeUp, villagerHat } from "./theme-ui.js";
import { finish as lightFinish, lightMap } from "./lighting-ui.js";
import { steadyEdge } from "./steadywindow.js";
import { floorLight, indoorLight } from "./indoor-ui.js";
import { markNewSeen, newBadgeHtml } from "../newbadge.js";
import { HOME, clearHome, fenceOver, landOf, newLand, smoke } from "./landlook.js"; // (prototype new_ground)
import { drawPiece, standIn } from "./newprops.js";
import { DECALS, ORNAMENTS, PROPS, ROOFS, ROOF_EXTRAS, SHEETS, TILE, drawCorners, propFrame, roofRows } from "./battlemap.js";
import { marketStall } from "./market.js";
import { eggLean } from "./creatureplaces.js";
import { eggLocked, hatchFirst, mountFirstEgg } from "./firstegg-ui.js"; // (prototype first_egg)
import { VIEW_FILES, drawView, viewLights } from "./roomview.js";

const [W, H] = HABITAT.size;
const STAGE_LABEL = { egg: "Egg", hatchling: "Hatchling", juvenile: "Juvenile" };
const RING = { rx: 34, ry: 10, dy: 1 };   // the goal ring on the ground, round the creature's feet (scene pixels)
const RING_FILL = ["#5cf2b0", "#2fbf86"]; // outer and inner pixels as it fills (one colour per thing: the goal is mint)
const RING_DONE = ["#c9ffe6", "#5cf2b0"];
const RING_TRACK = ["rgba(6, 10, 22, .62)", "rgba(6, 10, 22, .38)"];
const HOLD_MS = 550;                      // a press this long opens the explanation instead
/** The farm's "ready" twinkle (farmScene): one plays (its 4 frames at 170 ms), then quiet until TWINKLE_EVERY is up. */
const TWINKLE_MS = 4 * 170, TWINKLE_EVERY = TWINKLE_MS + 2000;
const OVERLAYS = ".game-sheet-wrap, .live-wrap, .modal-back, .battle-wrap";
const SEEN_KEY = "tamkeen.game.homeSeen";  // what the card showed last time, on this device (what came in meanwhile flies in)

const store = {
  get(key) { try { return JSON.parse(localStorage.getItem(key) || "null"); } catch { return null; } },
  set(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* private window: no memory, that's all */ } },
};

/** A button that does one thing when tapped and another (its explanation) when held or right-clicked. */
function holdable(btn, onTap, onHold) {
  let timer = 0;
  let held = false;
  btn.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    held = false;
    clearTimeout(timer);
    timer = setTimeout(() => { held = true; onHold(); }, HOLD_MS);
  });
  for (const ev of ["pointerup", "pointerleave", "pointercancel"]) btn.addEventListener(ev, () => clearTimeout(timer));
  btn.addEventListener("contextmenu", (e) => { e.preventDefault(); clearTimeout(timer); if (!held) { held = true; onHold(); } });
  btn.addEventListener("click", (e) => { if (held) { held = false; e.preventDefault(); return; } onTap(); });
}

const tile = (id, pic, word, extra = "") => `<button type="button" class="hud-tile" id="g-${id}">${icon(pic, 32)}<span class="tile-word">${word}</span>`
  + `<span class="tile-dot" hidden></span><span class="tile-plus" hidden></span>${extra}</button>`;
/** The Battle tile's "New" badge (prototype "battle_new_badge", newbadge.js): gone once Battle is opened on this device. */
const BATTLE_NEW = "battle-2026-12";


/** How much faster than at first the creature walks, and its walk plays with it so its feet don't skate (the owner:
 * "the creature moves too slow through the world"). */
export const WALK_PACE = 2;
/** The keys that walk the creature in the habitat's scenes (a key's `code`, so they work on any keyboard layout). */
const KEY_DIR = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };

/** Build the habitat section. Returns {el, dispose}. */
export function habitat() {
  const game = getGame();
  // With the room (prototype "habitat_room") the scene is drawn at 3 screen pixels per pixel, so the creature can be drawn
  // smaller outside and still crisp: 2 per pixel there, two thirds of its size (the owner: "our creatures should be a bit
  // smaller compared to the over world, it seems like they are huge compared to houses"). Without it, as before.
  const RES = feature("habitat_room") ? 3 : 1;
  // One streak (prototype "one_streak"; the owner, 2026-11-29: "the animated one should go where the other one is ... the
  // 20 minutes a day thing for game streak should be removed"): the bar's streak is the flashcard streak with its flame
  // (review/flame.js), with no minutes goal beside the level and no goal ring round the creature's feet.
  const oneStreak = feature("one_streak");
  // (the owner, 2026-11-30: "the buttons in the name are covering the screen for the cottage ... the name to the top left
  // and the buttons to the top right": a slim row above the scene, the daily stamps' and Decorate's buttons at its end)
  const el = h(`<section class="habitat">
    <div class="habitat-bar"><button type="button" class="habitat-name" title="Its name and how it grows"></button><span class="habitat-bar-end"></span></div>
    <div class="habitat-scene"><canvas width="${W * RES}" height="${H * RES}" aria-label="Your creature's habitat" role="button" tabindex="0"></canvas>
      <span class="habitat-about" hidden></span>
      <button type="button" class="habitat-name intro-skip" style="left: auto; right: 8px" hidden>${t("Skip")}</button>
      <div class="pet-word" hidden><b></b><span></span></div><div class="pet-word muffle-say" hidden><b></b><span></span></div><span class="hab-hungry" hidden></span><div class="hab-acts" role="menu" hidden></div></div>
    <div class="habitat-hud">
      <div class="hud-top"><button type="button" class="hud-lv" id="g-lv" title="Your level: tap to see how XP works"><span class="hud-lv-n">Lv <b id="g-level"></b></span>
        <span class="hud-bar thin"><i id="g-xpbar"></i></span></button>
        <button type="button" class="goal-ring" id="g-goal" title="Today's goal: tap to change it"${oneStreak ? " hidden" : ""}></button></div>
      <div class="hud-wallet">
        <button type="button" class="hud-count cur-coin" id="g-coins" title="Coins: tap to see how to get them, hold to learn more">${icon("coin")}<b></b></button>
        <button type="button" class="hud-count cur-gem" id="g-gems" title="Gems: tap to see how to get them, hold to learn more">${icon("gem")}<b></b></button>
        ${oneStreak ? `<button type="button" class="hud-count cur-streak hud-flame" id="g-streak">
          <b></b><span class="streak-pic">${fireHtml(0)}</span></button>`
    : `<button type="button" class="hud-count cur-streak" id="g-streak" title="Goal streak: days in a row you reached your daily goal">
          <span class="streak-pic">${icon("streak")}</span><b></b></button>`}
      </div>
      <div class="hud-actions hud-tiles">
        ${tile("battle", "battle", "Battle", feature("battle_new_badge") ? newBadgeHtml(BATTLE_NEW) : "")}${tile("creatures", "nav_roster", "Creatures")}
        ${feature("market") ? tile("shop", "market", "Market") : tile("shop", "nav_shop", "Shop")}${feature("farm_page") ? tile("garden", "farming", "Farming") : tile("garden", "structure/word_sprout_2", "Garden")}
        ${tile("fishing", "fishing", "Fishing")}${tile("words", "words", "Words")}
        <button type="button" class="hud-aq" id="g-aquarium" hidden>
          <span class="hud-aq-head"><span class="hud-aq-word">Aquarium</span><span class="hud-aq-n" translate="no"></span></span>
          <span class="hud-aq-tank"></span>
          <span class="hud-aq-week" hidden><span class="hud-aq-week-k">Biggest catch this week</span><span class="hud-aq-week-v"><bdi class="hud-aq-who" translate="no"></bdi><span class="hud-aq-what"></span><bdi class="hud-aq-long" dir="ltr" translate="no"></bdi></span></span>
          <span class="hud-aq-none" hidden>No catch this week yet</span>
          <span class="hud-aq-empty" hidden>Keep your best fish here. Your friends can see your aquarium.</span></button>
      </div>
    </div>
  </section>`);
  const $ = (q) => el.querySelector(q);
  const canvas = $("canvas");
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.scale(RES, RES); // (scene pixels from here on)
  // A frame is shown only when every picture it draws is in: one still missing one is taken back, the last whole frame
  // staying up, and a place that had to wait for its pictures comes in with a short fade (render.js sceneGate).
  const frameGate = sceneGate(canvas);
  const strides = strideWatch(); // (Cuelebre uncoils as it sets off: render.js)
  /** How big the creature is drawn: two thirds outside (2 screen pixels per pixel against the world's 3), else 1. */
  const creatureScale = () => (RES === 3 && outside() ? 2 / 3 : 1);

  const isEgg = () => stageOf(game.creature.growth).id === "egg";
  let firstEgg = null; // (prototype first_egg, firstegg-ui.js: the box under the scene while the first egg is still to hatch)
  let online = { gifts: [], battles: 0 };  // from the online service (friends' gifts and challenges), when signed in
  let things = [];                          // what can be tapped in the scene (homecard.collectables)

  // ----- the counters: what they show trails what the game holds until the reward has flown in -----
  const now0 = wallet(game);
  const last = store.get(SEEN_KEY);
  const shown = { ...now0 };
  // Earned somewhere else since the card was last on screen: it flies in a moment after the card opens.
  if (last && typeof last === "object") for (const k of KINDS) if (Number.isFinite(last[k]) && last[k] < now0[k]) shown[k] = Math.max(0, Math.floor(last[k]));
  const inFlight = new Set();
  let pending = false;
  let live = false; // nothing flies before the card is on screen (a moment after it opens)
  // Where each lands (and bounces): the level's "Lv", the two counters, the Garden tile's picture.
  const TARGET = { get xp() { return firstEgg && firstEgg.active() ? ".fe-bar" : "#g-lv .hud-lv-n"; }, coins: "#g-coins", gems: "#g-gems", glow: "#g-garden .px-icon" };
  const PIC = { xp: "xp", coins: "coin", gems: "gem", glow: "glow" };

  function paintCounters(animate = false) {
    const lv = levelOf(shown.xp);
    $("#g-level").textContent = lv.level;
    $("#g-xpbar").style.width = `${Math.round((lv.into / lv.need) * 100)}%`;
    for (const [k, sel] of [["coins", "#g-coins b"], ["gems", "#g-gems b"]]) {
      const b = $(sel);
      if (animate) rollNumber(b, shown[k], (n) => n.toLocaleString());
      else { b.dataset.value = String(shown[k]); b.textContent = shown[k].toLocaleString(); }
    }
  }
  const toScreen = (x, y) => { const r = canvas.getBoundingClientRect(); return { x: r.left + ((x - cam()) / W) * r.width, y: r.top + (y / H) * r.height }; };
  // Outside, the window is a camera on a field longer than it (yard.js: the yard and the village), following the creature.
  let camX = 0, camReady = false, camCut = false; // (camCut: with reduce motion it jumps back from the creature's rug)
  const cameraAt = (x) => (inHall() || inCave() || inOverlook() ? 0 : inTrail() ? trailCamera(x) : inCove() ? coveCamera(x) : inFarm() ? farmCamera(x) : cameraFor(x, boatOn()));
  const camEdge = {}; let camAt = 0; // (the window as drawn, in step with the creature: steadywindow.js)
  const cam = () => (outside() && !inHall() ? camAt : 0); // (the hall is one window wide)
  const creaturePoint = () => (isEgg() ? toScreen(W / 2, feetNow() - 18) : toScreen(pet.x, feetNow() - beastHeight(describe(game.creature)) / 2));
  /** "+12" rising from a tile that has no number of its own (glow lands on the Garden tile). */
  function plusOn(target, text) {
    const p = target && target.querySelector(".tile-plus");
    if (!p) return;
    p.textContent = text;
    p.hidden = false;
    p.classList.remove("show");
    void p.offsetWidth;
    p.classList.add("show");
    clearTimeout(p._t);
    p._t = setTimeout(() => { p.hidden = true; }, 1300);
  }
  /** Bring the counters up to what the game holds: what went up flies in from `from` (default: the creature). */
  function settle(from = null) {
    if (!live) { paintCounters(); return; }
    if (document.querySelector(OVERLAYS)) { pending = true; return; } // shown when the sheet or battle closes
    pending = false;
    const now = wallet(game);
    for (const k of KINDS) if (now[k] < shown[k]) shown[k] = now[k]; // spent: at once
    if (firstEgg && firstEgg.active()) shown.glow = now.glow; // (the farm waits for the egg: glow is counted quietly)
    for (const { kind, amount } of gains(shown, now)) {
      if (inFlight.has(kind)) continue; // the one in the air takes the newest number when it lands
      inFlight.add(kind);
      const target = $(TARGET[kind]);
      fly(PIC[kind], from || creaturePoint(), target, {
        count: amount >= 100 ? 3 : amount >= 10 ? 2 : 1,
        arrive: () => {
          inFlight.delete(kind);
          const before = shown[kind];
          shown[kind] = Math.max(shown[kind], wallet(game)[kind]);
          paintCounters(true);
          if (kind === "glow") plusOn($("#g-garden"), `+${(shown.glow - before).toLocaleString()}`);
          store.set(SEEN_KEY, { ...shown });
        },
      });
    }
    paintCounters();
    store.set(SEEN_KEY, { ...shown, ...now }); // (what will be showing once the flights land)
  }

  // ----- everything else on the card -----
  function infoLine() {
    const look = describe(game.creature);
    const stage = formOf(game.creature);
    const grown = isGrown(game.creature);
    const next = game.creature.show ? null : STAGES[STAGES.indexOf(stageOf(game.creature.growth)) + 1];
    // After juvenile there is one more step, fully grown (it stays a juvenile: no adult forms).
    const to = next ? next.from : GROWN;
    const pct = Math.min(100, Math.round(((game.creature.growth - stage.from) / (to - stage.from)) * 100));
    // Each piece goes through t() so the line reads naturally in the user's language.
    const kind = t(TYPES[look.type].name);
    const what = stage.id === "egg" ? t("{0} egg", kind) : t("{0} {1}", kind, kindNameInLine(look.beast, uiLanguage())); // (prototype "creature_names_new": a new name keeps its capital, beastnames.js)
    return `${what} · ${t(STAGE_LABEL[stage.id])}`
      + (next ? ` ${t("· {0}% to {1}", pct, t(STAGE_LABEL[next.id].toLowerCase()))}`
        : game.creature.show ? "" : grown ? ` ${t("· fully grown")}` : ` ${t("· {0}% to fully grown", pct)}`);
  }
  function paintHud() {
    // A creature that hatched in the incubator and has been brought out is no longer waiting in the scene.
    if (game.creature.hatchedAway) { delete game.creature.hatchedAway; saveGame(); }
    const ring = goalRing(game);
    const label = $("#g-goal");
    if (!oneStreak) { // (one streak: no minutes goal, its chip stays hidden)
      label.classList.toggle("done", ring.done);
      if (ring.done) { label.innerHTML = lineIcon("check", 12); label.append(` ${t("{0} min", ring.goal)}`); }
      else label.textContent = t("{0} / {1} min", ring.mins, ring.goal);
      label.setAttribute("aria-label", ring.done ? t("Daily goal reached: {0} minutes", ring.goal) : t("Daily goal: {0} of {1} minutes", ring.mins, ring.goal));
    }
    // Hungry (prototype "hunger"): a tag in the scene that says so and feeds it; the bubble over its head is drawn.
    const hungryNow = isHungry(game.creature);
    const hungryTag = $(".hab-hungry");
    if (hungryTag.hidden === hungryNow || hungryTag.dataset.seed !== String(game.creature.seed)) {
      hungryTag.hidden = !hungryNow;
      hungryTag.dataset.seed = String(game.creature.seed);
      hungryTag.replaceChildren(...(hungryNow ? [hungryButton(game, game.creature, () => paintHud(), {})] : []));
      // (prototype "dress_feed": the tag opens the Feed sheet, with every food there is and the baker's for more)
      if (hungryNow && dressFeedOn()) hungryTag.firstElementChild.onclick = (e) => { e.stopPropagation(); e.preventDefault(); feedSheet(); };
    }
    const stage = formOf(game.creature);
    const name = $(".habitat-name");
    name.hidden = roomOn() && !inRoom(); // (the owner: only in the cottage, not outside)
    const eggYet = stage.id === "egg" || !!(firstEgg && firstEgg.holding()); // (prototype first_egg: not seen to hatch yet)
    name.textContent = game.creature.name || (eggYet ? "Your egg" : "Name me ");
    if (!game.creature.name && !eggYet) name.append(h(icon("edit")));
    const streak = $("#g-streak");
    const freezes = game.items.freeze || 0; // (said in its label and its sheet, not on the flame: the owner, 2026-11-30)
    const s = (n) => (n === 1 ? "" : "s"); // (an English plural; other languages leave it out)
    if (oneStreak) paintFlame(streak, freezes, s);
    else {
      streak.querySelector("b").textContent = game.streak.toLocaleString();
      streak.classList.toggle("cold", game.streak === 0);
      streak.setAttribute("aria-label", freezes ? t("Goal streak: {0} day{1}, {2} streak freeze{3}", game.streak, s(game.streak), freezes, s(freezes))
        : t("Goal streak: {0} day{1}", game.streak, s(game.streak)));
    }
    things = collectables(game, { gifts: online.gifts });
    const dots = tileDots(game, { online: { gifts: online.gifts.length, battles: online.battles }, seen: store.get(SHOP_SEEN_KEY) });
    for (const [id, on] of Object.entries(dots)) $(`#g-${id} .tile-dot`).hidden = !on;
    paintAquarium();
    if (firstEgg) firstEgg.update(); // (prototype first_egg: the box, and its hatching)
    settle();
  }
  /** The bar's streak with one streak: the flashcard streak (its number, then its flame, as beside friends' names), the
   * flame still until today's cards are done. Worked out by review/flame.js: its last result, and again on its event. */
  function paintFlame(btn, freezes, s) {
    const r = lastStreak() && lastStreak().result;
    const n = r ? r.days || 0 : 0;
    btn.querySelector("b").textContent = n.toLocaleString();
    btn.classList.toggle("cold", n === 0);
    setFire(btn.querySelector(".streak-fire"), n, { still: !r || r.today === "open" });
    btn.title = freezes ? t("Daily streak: {0} day{1}, {2} streak freeze{3}", n, s(n), freezes, s(freezes)) : t("Daily streak: {0} day{1}", n, s(n));
    btn.setAttribute("aria-label", btn.title);
  }
  // (the streak today's work would keep: the creature frets about it in the evening)
  const streakToGuard = () => (oneStreak ? (lastStreak() && lastStreak().result.days) || 0 : game.streak);
  const onFlame = () => { if (!disposed) paintHud(); };
  if (oneStreak) window.addEventListener("tamkeen:flame", onFlame);
  // The garden keeps time: glow builds up, and what studying earned here is paid out.
  function gardenBeat() {
    const r = gardenTick(game);
    // Once collecting is automated, glow trickles in from the buildings by itself, a little every few
    // seconds: that is counted quietly (a glow icon flying in every minute would be noise). A burst, such
    // as the daily goal's, still flies.
    if (!r.burst && automated(game)) shown.glow = Math.max(shown.glow, wallet(game).glow);
    if (r.bloom) toast("Full bloom: every plot holds a fully grown building.");
    if (r.burst || r.gems) saveGame();
    if (farmOn()) { // (prototype "farm": the buildings' farm jobs)
      const j = farmJobs(game);
      if (j.seeds.length) toast(t("The Word Sprout dropped seeds: {0}", j.seeds.map((id) => t(cropOf(id).name)).join(", ")));
      if (j.watered.length) toast(j.watered.length === 1 ? t("The Echo Shell watered a plant.") : t("The Echo Shell watered {0} plants.", j.watered.length));
      if (j.honey) toast(t("The bees made honey."));
      if (j.seeds.length || j.watered.length || j.honey) saveGame();
    }
    paintHud();
  }
  const go = (tab) => openShop(tab, () => paintHud());
  let vocab = null; // the owner's saved words, once they have loaded
  const loadVocab = () => api("/vocab").then((words) => { vocab = words; return words; });
  const vocabReady = loadVocab().then((words) => {
    checkBadges(game, { words: words.length });
    countCourseWords(words); // (words added from the Frequency lists before they counted toward the Glyph colouring)
    gardenBeat();
  }).catch(() => {});

  // The level bar explains XP; coins and gems say in brief how to get them and what they're for (with a button to
  // where they're spent), and explain themselves in full when held. Any other counter marked data-cur does the same.
  $("#g-lv").onclick = () => openEarned("xp", game, go);
  holdable($("#g-coins"), () => openCurrency("coins", game, go), () => openEarned("coin", game, go));
  holdable($("#g-gems"), () => openCurrency("gems", game, go), () => openEarned("gem", game, go));
  currencyTaps(getGame, go);
  holdable($("#g-streak"), () => openEarned("streak", game, go), () => openEarned("freeze", game, go));
  // Each big tile also sends the creature to its place (prototype "habitat_room", the owner: "each of the buttons ...
  // should automatically teleport the creature to specific spots in the viewer screen ... corresponding to what part
  // they are"): Shop the tailor's stall, Garden the fruit stall, Fishing the pier, Battle the hall (the gyms),
  // Creatures home to its room. The page opens as before; closed, there it stands.
  // (prototype "market": the tile is the Market, every stall in one sheet)
  $("#g-shop").onclick = () => { teleportTo("cloth"); if (feature("market")) { marketStall(null); go("market"); } else go("shop"); };
  $("#g-creatures").onclick = () => { teleportTo("room"); go("creatures"); };
  $("#g-garden").onclick = () => { // (the farm, with its buildings: prototype "farm"; with "farm_page" the tile is Farm and opens the farm page)
    teleportTo(feature("farm") ? "farm" : "fruit");
    if (feature("farm_page")) openFarm({ changed: () => paintHud() }); else go("garden");
  };
  $("#g-battle").onclick = () => teleportTo("hall") || openBattleMenu({ changed: () => paintHud(), waiting: online.gifts.length + online.battles });
  if (feature("battle_new_badge")) $("#g-battle").addEventListener("click", () => markNewSeen(BATTLE_NEW, $("#g-battle"))); // (opened once: the badge goes for good)
  // The aquarium, under the Fishing tile once a fish has been caught: the fish kept in it, swimming. A tap opens the
  // Basket, where fish go in and out. It is drawn again only when what is in the tank has changed.
  let tankShown = null;
  function paintAquarium() {
    const F = fishingOf(game);
    const box = $("#g-aquarium");
    if (!box) return; // (an answer arriving after the screen has gone)
    box.hidden = !(F.caught > 0 || F.tank.length);
    if (box.hidden) return;
    // The week's biggest catch by anyone signed in, as at the pier's trophy post (trophy-ui.js trophyLine), in words.
    const week = trophyOn() ? trophyLine(paintAquarium) : null;
    box.querySelector(".hud-aq-week").hidden = !(week && week.who);
    box.querySelector(".hud-aq-none").hidden = !(week && week.none);
    if (week && week.who) { box.querySelector(".hud-aq-who").textContent = week.who; box.querySelector(".hud-aq-what").textContent = week.what; box.querySelector(".hud-aq-long").textContent = week.long; }
    const key = JSON.stringify(F.tank);
    if (key === tankShown) return;
    tankShown = key;
    box.querySelector(".hud-aq-n").textContent = `${F.tank.length} / ${TANK_SIZE}`;
    box.querySelector(".hud-aq-tank").replaceChildren(aquariumView(F.tank, { w: 160, h: 44, scale: 2 }));
    box.querySelector(".hud-aq-empty").hidden = F.tank.length > 0;
  }
  $("#g-aquarium").onclick = () => go("basket");
  // Fishing: straight to the pond. Words: the one choice of words for battles and fishing (the newest, all, the ones
  // due, or folders). Neither tile has a line under its word any more (the owner, 2026-11-29: "I don't think any of
  // these icons need subtext, especially because they tend to clip"); the pond and the choice say it themselves.
  $("#g-fishing").onclick = () => teleportTo("pier") || openPond({ changed: () => paintHud(), sheet: go });
  $("#g-words").onclick = () => openWordChoice();
  $("#g-goal").onclick = () => goalBox();
  $(".habitat-name").onclick = () => nameBox();

  // (no arrows to switch habitats any more: the owner, "serve no purpose". An old save's `scene` is kept, unused,
  // for the side-on scenes drawn without the room.)

  /** The day's goal: three sizes, the one in use lit. */
  function goalBox() {
    const m = openModal({ title: "Daily goal" });
    const row = h(`<div class="goal-pick"></div>`);
    for (const g of GOALS) {
      const b = h(`<button type="button" class="goal-opt${g === game.goal ? " on" : ""}"></button>`);
      b.textContent = t("{0} min", g);
      b.onclick = () => { game.goal = g; saveGame(); paintHud(); m.close(); };
      row.append(b);
    }
    m.body.append(row);
    (row.querySelector(".on") || row.firstElementChild).focus();
  }
  /** The name tag: rename it, see what it is, or open how it grows. */
  function nameBox() {
    const egg = isEgg();
    const m = openModal({ title: egg ? "Your egg" : "Your creature" });
    const form = h(`<form class="stack name-box">
      <input type="text" maxlength="20" autocomplete="off" spellcheck="false" placeholder="Name" aria-label="Name">
      <p class="small muted name-about"></p>
      <div class="confirm-buttons"><button type="button" class="ghost">How it grows</button><button type="submit" class="primary">Save</button></div></form>`);
    const input = form.querySelector("input");
    input.value = game.creature.name || "";
    form.querySelector(".name-about").textContent = infoLine();
    form.onsubmit = (e) => {
      e.preventDefault();
      game.creature.name = cleanName(input.value, 20); // (friends see it: no control characters)
      saveGame();
      paintHud();
      m.close();
    };
    form.querySelector(".ghost").onclick = () => { m.close(); openEvolution(game, go); };
    m.body.append(form);
    input.focus();
    input.select();
  }

  setTimeout(() => publishNow(), 4000); // keep what friends see of me fresh (only when connected)
  setTimeout(() => checkAnki(), 1500);  // count Anki reviews reported while this screen was closed
  // Friends' gifts and challenges, when signed in: a gift waits in the scene, both light the Battle tile.
  async function checkOnline() {
    try {
      if (!(await social.currentUser())) return;
      const [gifts, inbox] = await Promise.all([social.giftInbox(), social.battleInbox()]);
      if (disposed) return;
      // (from the online service: only the id is passed back, and the sender's name is shown as text)
      online = {
        gifts: (Array.isArray(gifts) ? gifts : []).filter((g) => g && (typeof g.id === "string" || Number.isFinite(g.id))).slice(0, 20)
          .map((g) => ({ id: g.id, kind: g.kind === "egg" ? "egg" : "item", from: cleanName(g.from, 40) || "A friend" })),
        battles: Array.isArray(inbox) ? Math.min(99, inbox.length) : 0,
      };
      paintHud();
    } catch { /* offline, or the online service isn't set up for the game: nothing waits */ }
  }
  setTimeout(checkOnline, 4500);
  const onlineTimer = setInterval(checkOnline, 5 * 60000);

  // ----- the scene -----
  const art = {};
  const files = { heart: "fx/heart.png", zzz: "fx/zzz.png", star: "fx/star.png" };
  for (const id of EMOTES) files[`emote_${id}`] = `fx/emote_${id}.png`;
  files.rain = "habitat/rain.png";
  for (const id of Object.keys(FX_FRAMES)) files[id] = `fx/${id}.png`;
  for (const size of Object.keys(SHADOW)) files[`shadow_${size}`] = `fx/shadow_${size}.png`;
  files.glowIcon = "icon/glow.png";
  files.gift = "icon/gift.png";
  files.tank = "fish/tank.png";
  files.dresser = "room/dresser.png"; files.table = "room/table.png"; // (prototype "market": My things' dresser, the aquarium's table)
  files.trophyCase = "room/trophy_case.png"; files.trophies = "room/trophies.png"; // (prototype "trophy_shelf": the cabinet, the trophies)
  files.room = "room/room.png"; files.door = "room/door.png"; files.doorOpen = "room/door_open.png"; files.fire = "room/fire.png";
  // the room's own sky, seen through its window and doorway: a plain sun and moon and white clouds (the owner: "normal
  // clouds and sun", not the old neon ones, which the other scenes keep)
  // (prototype "burrow": the room under the roots, burrow.js; its places take the old room's in room.js ROOM)
  const BUR = feature("burrow");
  useBurrow(BUR);
  if (BUR) { delete files.door; delete files.doorOpen; Object.assign(files, BURROW_FILES, BURROW_VIEW); hearthAt(201, 85); } else hearthAt(46, 74);
  for (const k of ["sun", "moon", "cloud_1", "cloud_2"]) files[`room_${k}`] = `room/sky_${k}.png`;
  if (!BUR) Object.assign(files, VIEW_FILES); // the view through the window and doorway (roomview.js; the owner, 2026-11-30)
  files.mailbox = "room/mailbox.png"; files.mailboxFlag = "room/mailbox_flag.png"; // (slice 4) // (prototype "habitat_room")
  // (each asked for again after a failed load, as render.artCache does, until it comes: a blip never leaves a hole)
  let fixedIn = false, warmed = false; // (all of `files` in; the other places' pictures asked for ahead)
  const loadArt = (k, f) => loadImage(f).then((img) => { if (img) art[k] = img; else setTimeout(() => { if (!disposed) loadArt(k, f); }, 21000); });
  for (const [k, f] of Object.entries(files)) loadArt(k, f);
  const eggArt = {};  // egg picture by its file (a spare egg in the incubator)

  const pet = { x: W / 2, dir: 1, target: W / 2, wait: 2, mood: "", moodT: 0, hop: 0, emote: "", emoteT: 0, idleT: 6,
                walkMs: 0, fly: false, air: 0, stand: 0, // (walkMs: how far its walk or wing beat has got; fly: this trip is flown; air: 0 on the ground .. 1 up; stand: 0 lying .. 1 up, for one that gets up to walk)
                y: 120, path: [], after: null, moving: false, leaving: 0 }; // (the room, prototype "habitat_room": its feet's depth, the way it is walking, what it does on arriving: "out" or "in")
  const FLY_UP = 9; // about how high its fly frames hold it (anim.py `lift`): it rises to that and sinks back from it
  // A creature that rests lying down (the forest stag) gets up before it walks and lies back down when it stops: its
  // `rise` frames, forwards then backwards. How long that takes (0: it has none).
  const riseMs = (look) => { const r = drawingOf(look).anims.rise; return r ? r.ms.reduce((s, v) => s + v, 0) : 0; };
  const rim = rimWatch(); // (a dark creature on dark ground: darkrim.js)
  const emote = (id, secs = 1.8) => { if (id) { pet.emote = id; pet.emoteT = secs; } };
  // It rains on about one day in four (daylight.js: the farm page and the pond share the village's weather).
  const rainy = () => !snowy() && rainyOn();
  // (prototype "winter_theme", theme.js: from December to February it snows outside instead, and snow lies)
  const snowy = () => { const th = themeNow(); return !!th && th.snow; };
  const snowOut = () => snowy() && outside() && !inHall() && !inCave();
  const decorArt = {}; // decoration id -> image
  // The room (prototype "habitat_room", room.js): the habitat window is the creature's room, and its door leads out to
  // the outdoor scene (the village to come). `view` is which side of the door it is on (this device only).
  const roomOn = () => feature("habitat_room");
  let view = eggLocked() ? "room" : savedView();
  const inRoom = () => roomOn() && view === "room";
  // Outside its door, with the room: the yard seen from above like the battles' arenas (yard.js; the owner, 2026-11-25:
  // "I want outside the house to look like the over head battles where they walk around a playing field").
  const outside = () => roomOn() && view !== "room";
  // Outside is the yard and the village, or (hall.js) inside the championship hall, drawn the same way from above.
  const inHall = () => roomOn() && view === "hall";
  // (prototype "farm", farm.js and farmmap.js: the fenced farm west of the cottage, through the gate at the yard's edge)
  const farmOn = () => roomOn() && feature("farm");
  // ----- the Muffles' quests (prototype muffle_quests, quests.js): who has one now, worked out once a second -----
  let questMarks = null, questMarksAt = 0;
  const questMark = (id) => {
    if (!feature("muffle_quests")) return null;
    const nowMs = performance.now();
    if (!questMarks || nowMs - questMarksAt > 1000) {
      questMarks = new Map(questsNow(game, { farm: feature("farm") }).map((x) => [x.arc.folk, x]));
      questMarksAt = nowMs;
    }
    return questMarks.get(id) || null;
  };
  if (feature("muffle_quests")) import("./quests-ui.js").then((m) => m.readLibrary()).catch(() => {}); // (the "add things" quests' count)
  const inFarm = () => farmOn() && view === "farm";
  if (view === "farm" && !farmOn()) view = "yard";
  // (prototype "seasons_festival", festival.js: on Sundays the market square dresses up for the season, with an order)
  const festOn = () => farmOn() && feature("seasons_festival") && festivalNow();
  // (prototype "glyph_cave", glyphcave.js: the Wellspring Trail up the path north of the village, and its cave)
  const trailOn = () => roomOn() && feature("glyph_cave");
  const waterfallOn = () => trailOn() && feature("trail_waterfall"); // the trail's moving waterfall and stream (prototype)
  const inTrail = () => trailOn() && view === "trail";
  const inCave = () => trailOn() && view === "cave";
  // The Wellspring Glyph's chapter rewards (glyphrewards.js; kept in the game once reached: glyph.js hasChapter).
  const rewardsOn = () => feature("glyph_rewards");
  const songsOn = () => roomOn() && rewardsOn() && hasChapter(game, "songs");     // 500: the songbirds, the musician and the dancers
  const storiesOn = () => roomOn() && rewardsOn() && hasChapter(game, "stories"); // 1,500: the Story Circle and the elder
  const northOn = () => trailOn() && rewardsOn() && hasChapter(game, "north");    // 2,000: the steps up to the Overlook
  const awakeOn = () => trailOn() && rewardsOn() && hasChapter(game, "awaken");   // 3,000: the ring risen over the glyph
  const inOverlook = () => northOn() && view === "overlook";
  // (prototype "lantern_cove", glyphcove.js: Lantern Cove down the path south, its lighthouse lit at 1,000 known words)
  const coveOn = () => trailOn() && rewardsOn() && feature("lantern_cove");
  const inCove = () => coveOn() && view === "cove";
  const lighthouseOn = () => coveOn() && hasChapter(game, "lighthouse");
  // (prototype "adventure": the village gate on the cove's south side, by its low wall: the way out to a run; Bix by it)
  const gateOn = () => coveOn() && feature("adventure");
  /** (prototype "lantern_path") The place whose road to the gate is lit for a player who has never been on a run, or null. */
  const litRoad = () => { const place = inYard() ? "yard" : inCove() ? "cove" : ""; return pathOn(game, { place, gate: gateOn(), egg: isEgg() }) ? place : null; };
  const wisp = newWisp();
  let wispAt = null; // (where it floats in this frame)
  let wispShown = 1; // (it goes out while the creature's rug is out, and comes back after)
  let gateOpened = null; // (when its leaves began to swing open: the creature going out)
  if (view === "overlook" && !northOn()) view = trailOn() ? "trail" : "yard";
  if (view === "cove" && !coveOn()) view = "yard";
  // (prototype "fog_wisps", glyphfog.js: the Forgetting's last wisps over what isn't open yet, thinning as words are learnt)
  const fogOn = () => rewardsOn() && feature("fog_wisps");
  // The lighting and atmosphere outside (prototype "hd_lighting", lighting.js): the level this device draws at ("off":
  // the scenes as before), read once a second (Settings may change it); and the watch that steps it down by itself on a
  // device that can't keep up.
  let lightLv = "off", lightLvAt = -1e9, litNow = false, canUp = false; // (litNow: this frame was drawn with it)
  const lightLevel = (now) => {
    if (now - lightLvAt > 1000) { lightLvAt = now; lightLv = feature("hd_lighting") ? lightingLevel() : "off"; canUp = feature("hd_lighting") && !!lightUpLevel(); }
    return lightLv;
  };
  // Inside (prototype "indoor_lighting", indoorlight.js: the owner, 2026-11-30, "there should be lighting effects inside
  // as well"): the cottage and the hall lit by their fires and candles and the day through their windows and doors, in
  // place of the flat night shade, over the furniture and the creature alike.
  const indoorLv = (now) => ((inRoom() || inHall()) && feature("indoor_lighting") && !underSheet ? lightLevel(now) : "off");
  // (under a sheet over the whole window, see loop(): its frames are drawn without the lighting, which nobody sees there.
  // Lit, each was a dozen passes over the whole scene twice a second, a stall in the farm's or the battle's frames on top
  // that students on Safari saw as jitter; the next frame after the sheet goes is lit as ever)
  let underSheet = false;
  // (watched while lit, or while stepped down by itself, to step back up when there is room)
  const lightWatch = frameWatch();
  let watched = false;
  /** A sheet over the whole window hides the scene (the pond, the farm, a live battle: .live-wrap, opaque). */
  const covered = () => { for (const w of document.querySelectorAll(".live-wrap")) if (!w.contains(el)) return true; return false; };
  /** What a raindrop lands on at (x, y) of the scene: rings on the pond and the sea, splashes on everything else. */
  const rainSurface = (x, y) => {
    const m = sceneMap(), tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
    const id = m && m.tiles ? m.tiles[ty * m.cols + tx] : null;
    return id === "shallows" || id === "deep_water" ? "water" : "ground";
  };
  const fogHere = (p) => ((p.view === "trail" ? inTrail() : p.view === "cave" ? inCave() : p.view === "cove" ? inCove() : false)
    ? fogStrength(glyphHere().known, p.at, hasChapter(game, p.chapter)) : 0);
  if ((view === "trail" || view === "cave") && !trailOn()) view = "yard";
  const glyphHere = () => glyphNow() || {}; // (glyph-ui.js: the counts, once they are in)
  const caveBurst = {}; // (a mini glyph newly lit: its slot -> when its sparks began)
  const glyphChanged = (v) => {
    for (const m of newlyDone(v)) { caveBurst[m.slot] = performance.now(); celebrate(m); }
    const due = rewardsOn() ? chaptersDue(v) : null; // (a chapter newly reached: kept in the game, its card once)
    if (due && !disposed) celebrateChapters(due, goSee);
  };
  const shownMinis = () => (glyphHere().mini || []).map((m) => m.slot);
  if (roomOn()) refreshGlyph(glyphChanged); // (counted once as Home opens, wherever the creature is: the village's rewards need it too)
  const inYard = () => roomOn() && view === "yard";
  // ----- the knock at the door (prototype "door_knock", intro.js): until it has once gone outside, a Muffle knocks;
  // opening the door plays a short scene (input held, a small Skip) -----
  const knockOn = () => roomOn() && feature("door_knock");
  let intro = null;        // the scene playing outside (intro-ui.js doorScene), or null
  let knockAgain = false;  // (prototype only: the owner held the door to see it again)
  let knockT0 = performance.now(), knockSounded = -1;
  const knocking = () => knockOn() && !isEgg() && (knockAgain || knockDue(game)); // (never for an egg: knockDue)
  const skipBtn = $(".intro-skip");
  skipBtn.addEventListener("click", (e) => { e.stopPropagation(); if (intro) intro.skip(); });
  function startIntro() {
    if (markScene(game, KNOCK)) saveGame(); // (kept from the start: leaving half-way never plays it twice)
    knockAgain = false;
    pet.x = YARD_DOOR_SPOT.x; pet.y = YARD_DOOR_SPOT.y; pet.wait = 99; pet.napUntil = 0;
    if (!isEgg()) walkTo(introSpots(YARD_DOOR_SPOT).pet); // (out of the door and down onto the path, where the owner circled it)
    keysHeld.clear();
    skipBtn.hidden = false;
    intro = doorScene({
      door: YARD_DOOR_SPOT,
      say: glyphSay,
      unsay: () => { msay.hidden = true; msayFor = null; },
      sfx,
      camRight: () => cam() + W,
      done: () => { intro = null; skipBtn.hidden = true; pet.wait = 1; pet.path = []; pet.after = null; },
    });
  }
  // (prototype "boat", boat.js: the steam boat moored at the pier, whose end is a plank longer, with water east of it)
  const YARD_WALK_NOW = () => yardWalk(boatOn());
  const walkArea = () => (inRoom() ? ROOM.walk : inHall() ? HALL_WALK : inFarm() ? FARM_WALK : inTrail() ? TRAIL_WALK : inCave() ? CAVE_WALK : inOverlook() ? OVERLOOK_WALK : inCove() ? COVE_WALK : YARD_WALK_NOW());
  /** The map of the place outside it is in: the yard and village, the hall's inside, or the farm. */
  const sceneMap = () => (snowOut() ? snowMap(plainMap()) : plainMap()); // (under snow in winter: snowmap.js)
  const plainMap = () => (inHall() ? hallMap(championOn()) : inFarm() ? farmMap(...fieldSize(game)) : inTrail() ? trailMap() : inCave() ? caveMap() : inOverlook() ? overlookMap() : inCove() ? coveMap(gateOn()) : yardMap(trophyOn(), boatOn(), trailOn(), coveOn()));
  /** The yard's gate to the farm (at its left edge, on the path): where it stands. */
  const FARM_DOOR = { x: 18, y: 94 };
  /** How near the yard's left edge (and the farm's right edge) a tap carries on into the other (the owner: "if the
   * creature goes more to the left it should just allow them to transition into it, not only by clicking the gate"). */
  const FARM_EDGE = 30;
  const outdoorDecor = () => game.decor.filter((x) => !isIndoor(x.id));
  /** What stands on the yard's field and is walked round: the outdoor decorations and the garden's open plots. */
  const yardStanding = () => [
    ...yardDecor(),
    ...(inYard() && shrineTier(game) ? [{ id: "shrine", x: SHRINE.x, y: SHRINE.y }] : []),
    ...(inYard() && snowy() ? [SNOWMAN] : []),
    ...(inYard() && treeUp(themeNow()) ? [XMAS_TREE] : []),
  ];
  /** The outdoor decorations on the yard's field, each at its spot (not one being carried). */
  function yardDecor() {
    return outdoorDecor().map((d, k) => ({ id: d.id, ...decorSpot(d.x, k, spotOf(game, d.id)) })).filter((d) => !(carry && carry.held && carry.id === d.id));
  }
  const standWidth = (id) => (id === XMAS_TREE.id ? XMAS_TREE.stand : 0) || (decorArt[id] && decorArt[id].width) || (String(id).startsWith("plot") ? 30 : 24);
  /** Where a thing outside stands: on the field in the yard, on the ground line in the side-on scene. */
  const baseY = (kind, x) => (!outside() ? HABITAT.ground : kind === "thing" ? thingSpot(x).y : kind === "tank" ? tankSpot(x).y : plotSpot(x).y);
  let doorT = 0; // how long the door stays open (it opens as the creature goes through)
  // Carrying a decoration (slice 2, home.js): {id, to, held, auto}: what it is fetching or holding, where it goes.
  let carry = null;
  // Using things (slice 4): the aquarium stands in the room once a fish is caught; the mailbox by the cottage's path.
  /** One of the room's own pieces: today's spot (or moved in Decorate); in the burrow, where it is shown (settle). */
  const roomSpot = (id, def) => {
    const own = fixedSpot(game, id, BUR ? BURROW_FIXED[id] : def), shown = () => furniture().find((d) => d.id === id) || own;
    return BUR ? { own, get x() { return shown().x; }, get y() { return shown().y; } } : { own, get x() { return own.x; }, get y() { return own.y; } };
  };
  const TANK_IN = roomSpot("tank", { x: 184, y: 93 }); // (moved in Decorate: prototype "cottage_decor")
  const MAILBOX = { x: 92, y: 76 };
  const roomTank = () => (fishingOf(game).caught > 0 ? [{ id: "tank", x: TANK_IN.own.x, y: TANK_IN.own.y }] : []);
  // (prototype "market", the owner: "my things should be moved to the cottage in a dresser", and "the fish in the
  // cottage should be on a table": the dresser by the back wall, right of the window; the aquarium on a low table)
  const marketOn = () => feature("market");
  const DRESSER = roomSpot("dresser", { x: 242, y: 92 });
  const roomDresser = () => (marketOn() ? [{ id: "dresser", x: DRESSER.own.x, y: DRESSER.own.y }, ...(BUR ? [BURROW_TABLE] : [])] : []);
  // (prototype "trophy_shelf", the owner: "a trophy shelf in the cottage that fills up as you get trophies/achievements": the
  // cabinet against the back wall between the hearth and the window, a trophy per badge, a shelf more every four: trophyshelf.js)
  const shelfOn = () => feature("trophy_shelf");
  const SHELF_MID = SHELF.x0 + Math.floor(SHELF.w / 2);
  const SHELF_AT = roomSpot("trophy_shelf", { x: SHELF_MID, y: SHELF.foot }); // (where it stands; moved in Decorate)
  const roomShelf = () => (shelfOn() ? [{ id: "trophy_shelf", x: SHELF_AT.own.x, y: SHELF_AT.own.y }] : []);
  /** How far up the aquarium stands: on its table with the Market, else on the floor. */
  const tankLift = () => (!BUR && marketOn() && art.table ? art.table.height - 2 : 0);
  let rolling = null; // the ball, kicked: {id, from, to, t}
  const roomWidth = (id) => (BUR && BURROW_SIZE[id] ? BURROW_SIZE[id][0] : 0) || pieceWidth(id) || (decorArt[id] && decorArt[id].width) || 32;
  const roomHeight = (id) => (BURROW_SIZE[id] ? BURROW_SIZE[id][1] : 0) || pieceHeight(id) || (decorArt[id] && decorArt[id].height) || 24;
  let settled = null; // (the burrow: worked out again only when something moved)
  const placed = () => [...roomLayout(game.decor, homeOf(game).spots, shelfOn()).filter((d) => !(carry && carry.held && carry.id === d.id)), ...roomTank(), ...roomDresser(), ...roomShelf(), ...furnitureOf(game)];
  const furniture = () => {
    const list = placed();
    if (!BUR) return list;
    const key = list.map((d) => `${d.id},${d.x},${d.y},${d.f || 0},${roomWidth(d.id)},${roomHeight(d.id)}`).join(";");
    if (!settled || settled.key !== key) settled = { key, list: freeUp(list, roomWidth, roomHeight) };
    return settled.list;
  };
  ownPieces(BUR ? { decor: BURROW_DECOR, hang: HANG_AT, curtains: CURTAINS, floors: FLOORS, at: (u) => furniture().find((d) => d.id === u) } : null);
  const blocked = () => (inRoom() ? blockedCells(furniture(), roomWidth)
    : inHall() ? hallBlocked((p) => cellKey(p, HALL_WALK), undefined, championOn())
    : inFarm() ? farmBlocked(...fieldSize(game), (p) => cellKey(p, FARM_WALK), blockedCells([...buildingsOn(game).map((b) => ({ id: b.id, x: b.x, y: b.y })), ...farmStanding().map(([id, at]) => ({ id, x: at.x, y: at.y }))], () => 26, FARM_WALK))
    : inTrail() ? trailBlocked((p) => cellKey(p, TRAIL_WALK)) : inCave() ? caveBlocked((p) => cellKey(p, CAVE_WALK), shownMinis())
    : inOverlook() ? overlookBlocked((p) => cellKey(p, OVERLOOK_WALK)) : inCove() ? coveBlocked((p) => cellKey(p, COVE_WALK), undefined, gateOn(), feature("cove_life"))
    : yardBlocked((p) => cellKey(p, YARD_WALK_NOW()), blockedCells([...yardStanding(), ...circlePieces()], standWidth, YARD_WALK_NOW()), trophyOn(), boatOn(), trailOn(), coveOn()));
  // Decorating the cottage (prototype "cottage_decor", cottage-ui.js): its Decorate button and mode; what else stands in
  // the room is what a piece must keep clear of (the old decorations, the trophy cabinet, the dresser, the aquarium).
  const decor = mountDecor({ scene: $(".habitat-scene"), bar: $(".habitat-bar-end"), section: el, canvas, game, inRoom: () => inRoom(), changed: () => {},
    fixed: () => furniture().filter((d) => !pieceWidth(d.id)).map((d) => ({ ...d, w: (decorArt[d.id] && decorArt[d.id].width) || { dresser: 26, trophy_shelf: 31, tank: 34 }[d.id] || 24 })) });
  // The daily stamps (prototype "daily_stamps", stamps-ui.js): a stamp button in the scene's corner; the card opens by
  // itself once a day while today's stamp waits.
  const stamps = mountStamps({ scene: $(".habitat-bar-end"), game }); // (in the row above the scene)
  /** The Story Circle's fire and logs, walked round (1,500 known words). */
  function circlePieces() {
    return inYard() && storiesOn() ? [{ id: "glyph/campfire", x: FIRE.x, y: FIRE.y }, ...LOGS.map((l) => ({ id: "glyph/log", x: l.x, y: l.y }))] : [];
  }
  /** Where the creature's feet are now: on the room's floor, or on the outdoor ground. */
  const feetNow = () => (inRoom() ? (isEgg() ? ROOM.egg.y : pet.y) : outside() ? (isEgg() ? YARD_EGG.y : pet.y) : HABITAT.ground);
  /** Walk to a spot in the room, round the furniture; `after`: "out" goes through the door on arriving. */
  function walkTo(spot, after = null) {
    pet.napUntil = 0; // (sent somewhere: up from its nap)
    // asked to go somewhere else while carrying: it puts the thing down where it stands
    if (carry && after !== "pickup" && after !== "drop") {
      if (carry.held) { setSpot(game, carry.id, { x: pet.x, y: pet.y }); saveGame(); }
      carry = null;
    }
    pet.path = findPath({ x: pet.x, y: pet.y }, spot, blocked(), walkArea());
    if (pet.path.length === 1 && Math.hypot(pet.path[0].x - pet.x, pet.path[0].y - pet.y) < 1.5) { pet.path[0] = { x: pet.x, y: pet.y }; } // (there already: no shuffle)
    pet.after = after;
    pet.moodT = Math.max(pet.moodT, 4); // (a tap wakes it: it was asked to come)
    if (pet.path.length) pet.wait = 0; // (its rest is over: a creature lying down while it rested got up and lay back down
    // in the same frame, every frame, and never set off: roomWalk's getting up against tick's lying back down)
  }
  /** Out of the room by a tap on its door: straight out; in the burrow the door opens first, in its drawn frames. */
  let doorAt = 0, leaving = 0;
  function leaveRoom() {
    if (!BUR || calm()) { goThrough("yard"); return; }
    if (!leaving && !hatchFirst()) { leaving = performance.now() + DOOR_MS; pet.path = []; pet.after = null; }
  }
  function goThrough(to) {
    leaving = 0; doorAt = to === "room" ? DOOR_ART.open : 0; // (in from outside: it falls shut behind it)
    if (to !== "room" && hatchFirst()) return; // (prototype first_egg: outside waits for the first creature)
    closeActs(true);
    if (intro) intro.skip(); // (sent somewhere else mid-scene: the scene ends)
    const knockScene = to === "yard" && view === "room" && knocking(); // (out of the door the first time: the knock's scene)
    // whatever it was carrying is put down where it stood, on this side of the door
    if (carry) { if (carry.held) { setSpot(game, carry.id, { x: pet.x, y: pet.y }); saveGame(); } carry = null; }
    const from = view;
    view = to;
    saveView(to);
    $(".habitat-name").hidden = to !== "room";
    doorT = 0.7;
    pet.path = [];
    pet.after = null;
    camReady = false; // (the camera starts where it comes out)
    if (to === "trail" || to === "cave" || to === "overlook") refreshGlyph(glyphChanged); // (the waystones, the glyph, the tablets: counted afresh)
    const hallDoor = stationById("hall");
    if (to === "farm") { pet.x = FARM_IN.x; pet.y = FARM_IN.y; walkTo({ x: FARM_IN.x - 40, y: FARM_IN.y - 4 }); }
    else if (to === "yard" && from === "farm") { pet.x = FARM_DOOR.x + 4; pet.y = FARM_DOOR.y; walkTo({ x: FARM_DOOR.x + 44, y: FARM_DOOR.y + 4 }); }
    else if (to === "hall") { pet.x = HALL_DOOR_SPOT.x; pet.y = HALL_DOOR_SPOT.y; walkTo({ x: HALL_DOOR_SPOT.x, y: HALL_DOOR_SPOT.y - 26 }); }
    else if (to === "yard" && from === "hall" && hallDoor) { pet.x = hallDoor.x; pet.y = hallDoor.y + 2; walkTo({ x: hallDoor.x, y: hallDoor.y + 24 }); }
    else if (to === "trail" && from === "cave") { pet.x = MOUTH_SPOT.x; pet.y = MOUTH_SPOT.y; walkTo({ x: MOUTH_SPOT.x - 8, y: MOUTH_SPOT.y + 24 }); }
    else if (to === "trail" && from === "overlook") { pet.x = STEPS_FOOT.x; pet.y = STEPS_FOOT.y; walkTo({ x: STEPS_FOOT.x, y: STEPS_FOOT.y + 26 }); } // (down the steps)
    else if (to === "overlook") { pet.x = OVERLOOK_IN.x; pet.y = OVERLOOK_IN.y; walkTo(OVERLOOK_UP); }
    else if (to === "trail") { pet.x = TRAIL_IN.x; pet.y = TRAIL_IN.y; walkTo(TRAIL_UP); }
    else if (to === "cave") { pet.x = CAVE_IN.x; pet.y = CAVE_IN.y; walkTo(CAVE_UP); }
    else if (to === "yard" && from === "trail") { pet.x = NORTH_TOP.x; pet.y = NORTH_TOP.y; walkTo({ x: NORTH_TOP.x, y: NORTH_TOP.y + 46 }); }
    else if (to === "cove") { pet.x = COVE_IN.x; pet.y = COVE_IN.y; walkTo(COVE_DOWN); } // (down the path south into the cove)
    else if (to === "yard" && from === "cove") { pet.x = SOUTH_BOTTOM.x; pet.y = SOUTH_BOTTOM.y; walkTo({ x: SOUTH_BOTTOM.x, y: SOUTH_BOTTOM.y - 30 }); } // (back up it)
    else if (to === "yard") { pet.x = YARD_DOOR_SPOT.x; pet.y = YARD_DOOR_SPOT.y; walkTo({ x: YARD_DOOR_SPOT.x + 40, y: YARD_DOOR_SPOT.y + 30 }); }
    else { pet.x = ROOM.doorSpot.x; pet.y = ROOM.doorSpot.y; walkTo({ x: ROOM.doorSpot.x - 50, y: BUR ? 122 : 116 }); }
    if (knockScene) startIntro();
    else if (from === "room" && to === "yard" && knockOn() && isEgg() && markScene(game, KNOCK)) saveGame(); // (an egg carried out: it has been outside, so no knock once it hatches)
  }
  /** Straight to a place, no walking (the big tiles): "room" (the middle of its room), or a village station's spot. */
  function teleportTo(where) {
    if (!roomOn()) return;
    if (intro) intro.skip();
    if (carry) { if (carry.held) { setSpot(game, carry.id, { x: pet.x, y: pet.y }); saveGame(); } carry = null; }
    const st = where === "room" || where === "hall" || where === "farm" ? null : stationById(where);
    if (where !== "room" && where !== "hall" && where !== "farm" && !st) return;
    view = st ? "yard" : where;
    saveView(view);
    $(".habitat-name").hidden = view !== "room";
    pet.path = []; pet.after = null; pet.leaving = 0; pet.napUntil = 0;
    pet.wait = 30; // (it stays there a while: still there when the page is closed)
    if (st) { pet.x = st.x; pet.y = st.y; pet.dir = 1; } else if (where === "farm") { pet.x = FARM_IN.x - 40; pet.y = FARM_IN.y - 4; } else if (where === "hall") { pet.x = COUNTER_SPOT.x; pet.y = COUNTER_SPOT.y; } else { pet.x = W / 2; pet.y = 118; }
    camReady = false; // (the camera jumps there with it)
  }
  /** One step of walking in the room: along its way, or (with nowhere to go) a wander now and then. */
  function roomWalk(dt, look, asleep) {

    pet.moving = false;
    if (look.stage === "egg") return;
    if (pet.leaving > 0) { if ((pet.leaving -= dt) <= 0) goThrough(inRoom() ? "yard" : "room"); return; }
    if (pet.path.length) {
      const rise = riseMs(look);
      if (rise && pet.stand < 1) { pet.stand = Math.min(1, pet.stand + (dt * 1000) / rise); return; } // (getting up first)
      const p = pet.path[0];
      const dx = p.x - pet.x, dy = p.y - pet.y, d = Math.hypot(dx, dy);
      if (d < 0.8) {
        pet.path.shift();
        if (!pet.path.length) {
          pet.wait = 2 + Math.random() * 5;
          if (pet.after === "out" || pet.after === "in") { pet.after = null; doorT = 0.9; pet.leaving = 0.45; }
          else if (String(pet.after).startsWith("use:")) { const what = pet.after.slice(4); pet.after = null; useThing(what); }
          else if (String(pet.after).startsWith("go:")) { const st = stationById(pet.after.slice(3)); pet.after = null; if (st) openStation(st); }
          else if (pet.after === "pickup" && carry) { carry.held = true; pet.wait = 0; sfx("tick"); walkTo(carry.to, "drop"); } // picked up: off to its new spot
          else if (pet.after === "drop" && carry) { // put down
            pet.after = null;
            setSpot(game, carry.id, carry.to);
            saveGame();
            carry = null;
            sfx("common");
            emote("idea", 1.2);
          }
        }
        return;
      }
      const step = Math.min(d, (look.size === "s" ? 15 : 22) * WALK_PACE * dt);
      pet.x += (dx / d) * step;
      pet.y += (dy / d) * step;
      if (Math.abs(dx) > 2 || (Math.abs(dx) > 0.4 && Math.abs(dx) >= Math.abs(dy))) pet.dir = dx > 0 ? 1 : -1; // (walking up or down it keeps facing the way it was: no flip-flopping)
      pet.walkMs += dt * 1000 * WALK_PACE;
      pet.moving = true;
      return;
    }
    if (asleep) return;
    if (pet.wait > 0) { pet.wait -= dt; return; }
    // Now and then, in its room, it moves one of its small things somewhere else by itself.
    if (inRoom() && !carry && Math.random() < 0.12) {
      const small = furniture().filter((d) => isSmall(d.id));
      if (small.length) {
        const d = small[Math.floor(Math.random() * small.length)];
        const r = ROOM.walk;
        carry = { id: d.id, to: { x: r.x0 + 20 + Math.random() * (r.x1 - r.x0 - 40), y: r.y0 + 6 + Math.random() * (r.y1 - r.y0 - 12) }, held: false, auto: true };
        walkTo({ x: d.x, y: d.y }, "pickup");
        return;
      }
    }
    const w = walkArea();
    pet.path = findPath({ x: pet.x, y: pet.y }, { x: w.x0 + Math.random() * (w.x1 - w.x0), y: w.y0 + Math.random() * (w.y1 - w.y0) }, blocked(), w);
  }
  // ----- the yard (prototype "habitat_room"): the battle terrain's own art, put together as the arenas are -----
  const yardImgs = {};
  let yardGround = null, yardDirty = true;
  let yardHoles = []; // pictures the ground was painted without, still on their way
  const yget = artCache(() => { yardDirty = true; }, (f) => { frameGate.miss(); if (painting) yardHoles.push(f); }); // (asks again after a failed load: render.artCache)
  let painting = false; // (the ground is being painted into its canvas)
  const yimg = (p) => {
    noteArt(view, p); // (what this place draws: fetched ahead next time, artahead.js)
    yardImgs[p] = yget(p);
    if (snowOut()) return snowSprite(p, yardImgs[p], yget); // (with the snow lying on it: snowmap.js SNOW_ART)
    return yardImgs[p];
  };
  let yardMoving = []; // [{x, y, layers}]: the cells with moving ground (water), from that layer up, drawn every frame
  const ANIM_MS = 200; // a frame of the moving water (the battles' pace)
  /** One layer of a dual-grid cell whose top left is at (x, y): its edge tile (mask) or a middle tile (mask 15); moving
   * ground from its _anim sheet at frame `f` (livebattle-ui's drawLayer, and battle/terrain/README.md). */
  function yardTile(g, l, x, y, f = -1) {
    const sh = SHEETS[l.terrain];
    if (!sh) return true;
    // (a fence's middle tile is the last of its sheet, where its snow is drawn: under snow it comes from there)
    const full = l.mask === 15 && !(l.terrain === "fence" && snowOut());
    if (sh.anim && f >= 0) {
      const moving = yimg((full ? sh.fill : sh.edges).replace(".png", "_anim.png"));
      if (moving) {
        if (full) g.drawImage(moving, f * TILE, (l.fill % Math.max(1, Math.round(moving.height / TILE))) * TILE, TILE, TILE, x, y, TILE, TILE);
        else g.drawImage(moving, f * 4 * TILE + (l.mask % 4) * TILE, Math.floor(l.mask / 4) * TILE, TILE, TILE, x, y, TILE, TILE);
        return true;
      }
    }
    const img = yimg(full ? sh.fill : sh.edges);
    if (!img) return false;
    if (full) g.drawImage(img, ((l.terrain === "snow" ? cleanSnow(l.fill) : l.fill) % Math.max(1, Math.round(img.width / TILE))) * TILE, 0, TILE, TILE, x, y, TILE, TILE);
    else g.drawImage(img, (l.mask % 4) * TILE, Math.floor(l.mask / 4) * TILE, TILE, TILE, x, y, TILE, TILE);
    return true;
  }
  /** The ground: its still layers drawn once into their own canvas (again when a picture arrives), the water over them
   * every frame, only where the window shows. */
  let groundOf = "", newGround = null;
  /** The ground in the new look (prototype new_ground, landlook.js): false until its pictures are in (the old one meanwhile). */
  function drawLand(now) {
    if (!newGround) {
      let m = sceneMap(); if (inYard()) m = clearHome(m, COTTAGE, snowOut() ? "snow" : "grass");
      const c = document.createElement("canvas"); c.width = m.width; c.height = H; const g = c.getContext("2d"); g.imageSmoothingEnabled = false;
      newGround = { c, g, on: false, ...landOf({ map: m, want: (f) => (SHEETS_HERE.test(f) ? yimg(f) : (noteArt(view, f), yget(f))), calm, snow: snowOut(), theme: inCave() ? "cave" : m.theme }) };
    }
    const n = newGround, left = cam(), v = { x: left, y: 0, w: W - 1, h: H - 1 };
    if (!n.on) { if (!n.ready() || !n.drawer.paint(n.g)) { if (!(n.asked = n.asked || now) || now - n.asked < 4000) frameGate.miss(); return false; } n.on = true; }
    n.drawer.step(v); ctx.drawImage(n.c, -left, 0);
    ctx.save(); ctx.translate(-left, 0); n.drawer.moving(ctx, v, now); ctx.restore();
    if (inTrail() && waterfallOn()) trailWater(ctx, yimg, now, left);
    return true;
  }
  const SHEETS_HERE = /^battle\/terrain\//;
  /** Draws whoever stands at (x, y) on the field, the tall grass there before its legs (groundmeets.js legHider). */
  function inTallGrass(x, y, half, off, draw) { const legs = !off && outside() && newGround && newGround.on && newGround.drawer.legs; if (legs) legs(ctx, x, y, half, draw); else draw(); }
  function drawYard(now = performance.now()) {
    const which = (inHall() ? "hall" : inFarm() ? `farm${fieldSize(game).join("x")}` : inTrail() ? "trail" : inCave() ? "cave" : inOverlook() ? "overlook" : inCove() ? "cove" : `${boatOn() ? "yard+boat" : "yard"}${trailOn() ? "+trail" : ""}${coveOn() ? "+cove" : ""}`) + (snowy() ? "+snow" : "");
    if (which !== groundOf) { groundOf = which; yardDirty = true; yardGround = null; newGround = null; }
    if (newLand() && !inHall() && drawLand(now)) return;
    if (!yardDirty && yardHoles.length) { // painted without some pictures: hold the frame until they are in, then paint again
      if (yardHoles.some((f) => artState(f) === "loading")) frameGate.miss(); else yardDirty = true;
    }
    if (yardDirty) {
      yardDirty = false;
      yardMoving = [];
      yardHoles = [];
      painting = true;
      const m = sceneMap();
      if (!yardGround) { yardGround = document.createElement("canvas"); yardGround.width = m.width; yardGround.height = H; }
      const g = yardGround.getContext("2d");
      g.imageSmoothingEnabled = false;
      g.fillStyle = inHall() ? "#3a3440" : inCave() ? "#1a1826" : snowy() ? "#d3deee" : "#3f7a34";
      g.fillRect(0, 0, m.width, H);
      for (let cy = 0; cy <= m.rows; cy++) for (let cx = 0; cx <= m.cols; cx++) {
        const layers = drawCorners(m, cx, cy);
        const x = cx * TILE - TILE / 2, y = cy * TILE - TILE / 2;
        const k = layers.findIndex((l) => SHEETS[l.terrain] && SHEETS[l.terrain].anim);
        for (const l of k < 0 ? layers : layers.slice(0, k)) yardTile(g, l, x, y);
        if (k >= 0) {
          yardMoving.push({ x, y, layers: layers.slice(k) });
          // (what moves is drawn only where the window shows it: its pictures asked for now, so the place is whole
          // before it shows, not when the camera first reaches the water)
          for (const l of layers.slice(k)) { const sh = SHEETS[l.terrain]; if (sh) for (const f of [sh.fill, sh.edges]) { yimg(f); if (sh.anim) yimg(f.replace(".png", "_anim.png")); } }
        }
      }
      for (const d of m.decals) {
        const info = DECALS[d.id];
        const img = info && yimg(info.art);
        if (!img) continue;
        const [w, hgt] = info.size || [16, 16];
        g.drawImage(img, (d.v || 0) * w, 0, w, hgt, d.x, d.y, w, hgt);
      }
      painting = false;
    }
    ctx.drawImage(yardGround, -cam(), 0);
    const f = Math.floor(now / ANIM_MS) % 4, left = cam();
    for (const c of yardMoving) {
      if (c.x + TILE < left || c.x > left + W) continue;
      for (const l of c.layers) yardTile(ctx, l, c.x - left, c.y, f);
    }
    if (inTrail() && waterfallOn()) trailWater(ctx, yimg, now, left); // (the waterfall over the ledge, the stream flowing past the bridge)
  }
  /** The new cottage's picture, once it is in and the new ground lies (else today's walls and roof). */
  const homePic = () => (newLand() && inYard() && newGround && newGround.on ? yget(snowOut() ? HOME.snow : HOME.file) : null);
  /** A roof (the cottage's thatch, the tavern's, the hall's), put together once from its 16x16 pieces (as livebattle-ui's
   * roofImage). */
  function yardRoof(r) {
    if (r.canvas) return r.canvas;
    const sheet = yimg(ROOFS[r.style].sheet);
    if (!sheet) return null;
    const c = document.createElement("canvas");
    const w = r.w * TILE + 6;
    c.width = w;
    const { back, front } = roofRows(r.h);
    const rows = [0, ...Array(back).fill(1), 2, ...Array(front).fill(3), 4];
    c.height = rows.length * TILE;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    rows.forEach((row, k) => {
      const y = k * TILE, sy = row * TILE;
      g.drawImage(sheet, 0, sy, TILE, TILE, 0, y, TILE, TILE);
      for (let x = TILE; x < w - TILE; x += TILE) { const cw = Math.min(TILE, w - TILE - x); g.drawImage(sheet, TILE, sy, cw, TILE, x, y, cw, TILE); }
      g.drawImage(sheet, 2 * TILE, sy, TILE, TILE, w - TILE, y, TILE, TILE);
    });
    r.canvas = c;
    return c;
  }
  /** After dark, over the night's shade (which falls on the whole scene in one pass): a warm glow round each light,
   * the lamp posts and the Star Shrine, so they still shine (the owner: night shading on everything, lights bright). */
  function nightLights(dark) {
    const lights = [];
    const glow = (x, y, r, a) => lights.push([x, y, r, a]);
    for (const p of sceneMap().props) {
      if (p.id !== "lamp_post") continue;
      const img = PROPS[p.id] && yimg(PROPS[p.id].art);
      if (!img) continue;
      const cx = p.x * TILE + (p.w * TILE) / 2, top = (p.y + 1) * TILE - img.height;
      glow(cx, top + 5, 26, 0.55, (p.y + 1) * TILE - 1); // (+ its foot: the pool of light on the ground, prototype "hd_lighting")
    }
    const road = litRoad(), post = road && yimg(PROPS.lamp_post.art);
    if (post) for (const l of lanternsOf(road, !!shrineTier(game))) glow(l.x * TILE + TILE / 2, (l.y + 1) * TILE - post.height + 5, 26, 0.55, (l.y + 1) * TILE - 1);
    if (road && wispAt && WISP.file && wispShown) glows(ctx, [[wispAt.x, wispAt.y, 24, 0.26 * wispShown]], dark, [140, 255, 220]);
    if (inYard() && farmOn() && shrineTier(game)) glow(SHRINE.x, SHRINE.y - 26, 22, 0.35);
    if (inYard() && boatOn()) for (const [x, y, r, a] of boatGlows(performance.now())) glow(x, y, r, a); // (the boat's windows, its bow lantern)
    if (inYard() && festOn()) for (const [x, y, r, a] of festivalLights()) glow(x, y, r, a); // (the festival's paper lanterns)
    const home = homePic(), old = (l) => !home || l[0] > (COTTAGE.x0 + COTTAGE.w) * TILE; // (the new cottage's windows and door lantern shine every night)
    if (home) { for (const [x, y] of HOME.panes) glow(x, y, 15, 0.5); lights.push([...HOME.lantern, 18, 0.55, HOME.foot + 3]); }
    if (inYard() && snowy()) lights.push(...paneLights().filter(old)); // (winter: the cottage's and the tavern's windows)
    if (inYard() && treeUp(themeNow())) lights.push(...treeLights(performance.now(), calm())); // (the Christmas tree's bulbs and star)
    if (inYard() && storiesOn() && evening(hourOf())) glow(...fireLight()); // (the Story Circle's fire)
    if (inCove() && gateOn()) glow(GATE.post.x, GATE.post.foot - 24, 24, 0.55, GATE.post.foot - 1); // (the village gate's lantern post, and its pool of light)
    glows(ctx, lights, dark); // (daylight-ui.js: the same glow as the farm page's and the pond's)
    if (inTrail() || (inYard() && trailOn())) glows(ctx, trailLights({ village: inYard(), lit: glyphHere().waystones || 0 }), dark, [110, 230, 255]); // (the waystones' blue, the cave mouth's)
    if (inOverlook()) overlookLights(ctx, dark); // (the elder's hut's windows, the waystone)
    if (inCove()) coveLights(ctx, { dark, lit: lighthouseOn(), k: momentOf("lighthouse", performance.now()), now: performance.now() }); // (the windows, the lighthouse's lamp and beam)
  }
  /** Everything standing on the yard's field, each with its depth (the y of its foot) and how to draw it. */
  function yardScene(now, sparkle) {
    const out = [];
    const m = sceneMap();
    for (const p of m.props) {
      if (!PROPS[p.id]) continue;
      const cx = p.x * TILE + (p.w * TILE) / 2, bottom = (p.y + 1) * TILE;
      const piece = standIn(p, PROPS[p.id], snowOut()); // (prototype new_ground)
      if (piece) { noteArt(view, piece.file); const pic = yget(piece.file); const cap = piece.cap ? yget(piece.cap) : null; if (piece.cap) noteArt(view, piece.cap); if (pic) out.push({ y: bottom - 1, low: pic.height <= 17, draw: () => drawPiece(ctx, pic, piece, cx, bottom, { flip: p.flip, cap }) }); continue; }
      const img = yimg(PROPS[p.id].art);
      if (!img) continue;
      const fw = img.width / (PROPS[p.id].frames || 1); // (a moving prop's picture is a strip of frames: the hall's braziers)
      out.push({ y: bottom - 1, low: img.height <= 17, draw: () => {
        ctx.save();
        ctx.translate(Math.round(cx), bottom);
        if (p.flip) ctx.scale(-1, 1);
        ctx.drawImage(img, propFrame(p, now, calm()) * fw, 0, fw, img.height, -Math.round(fw / 2), -img.height, fw, img.height); // (still with "reduce motion")
        ctx.restore();
      } });
    }
    for (const o of m.ornaments || []) { // (a standing ornament: the market square's fountain, its spout's frames; still with "reduce motion")
      const info = ORNAMENTS[o.id];
      const img = info && info.stand && yimg(info.art);
      if (!img) continue;
      const [ow, oh] = info.size;
      out.push({ y: o.y + oh - 1, draw: () => ctx.drawImage(img, ((o.v || 0) * info.frames + (calm() || info.frames < 2 ? 0 : Math.floor(now / 140) % info.frames)) * ow, 0, ow, oh, o.x, o.y, ow, oh) });
    }
    const home = homePic(); // (prototype new_ground: the creature's cottage as one picture, landlook.js HOME)
    if (home) out.push({ y: (COTTAGE.y0 + COTTAGE.h) * TILE - 1, draw: () => {
      ctx.drawImage(home, HOME.x, HOME.y); smoke(ctx, HOME.smoke[0], HOME.smoke[1], now, calm());
      ctx.save(); ctx.translate(0, 0); fenceOver(ctx, m, yimg, 0, COTTAGE.y0 + COTTAGE.h, 0, snowOut()); ctx.restore();
    } });
    for (const r of m.roofs) if (!(home && r.x0 === COTTAGE.x0 && r.y0 === COTTAGE.y0)) out.push({ y: (r.y0 + r.h) * TILE - 1, draw: () => {
      const pic = yardRoof(r);
      if (!pic) return;
      const top = r.y0 * TILE - 10;
      ctx.drawImage(pic, r.x0 * TILE - 3, top);
      const lying = snowOut() && roofSnow(r), white = lying && yimg(lying); // (the snow on it, under the chimney and its smoke)
      if (white) ctx.drawImage(white, r.x0 * TILE - 3, top - ROOF_SNOW.top);
      const ridge = top + (1 + roofRows(r.h).back) * TILE;
      for (const e of r.extras) {
        const info = ROOF_EXTRAS[e.id];
        const im = info && yimg(info.art);
        if (im) ctx.drawImage(im, Math.round(r.x0 * TILE + e.x * TILE - im.width / 2 + (info.dx || 0)), ridge + info.sit - im.height);
      }
      // a thread of smoke from the chimney
      const chim = r.extras.find((e) => e.id === "chimney");
      if (chim) {
        const sx = r.x0 * TILE + chim.x * TILE, sy = ridge + ROOF_EXTRAS.chimney.sit - 31;
        for (let i = 0; i < 4; i++) {
          const k = ((now / 2600) + i / 4) % 1;
          ctx.fillStyle = `rgba(230, 226, 236, ${(0.55 * (1 - k)).toFixed(2)})`;
          const px = Math.round(sx + Math.sin(k * 5 + i) * 2 + k * 8), py = Math.round(sy - k * 26), n = 2 + Math.round(k * 3);
          ctx.fillRect(px - n, py - n + 1, n * 2, n * 2 - 2);
          ctx.fillRect(px - n + 1, py - n, n * 2 - 2, n * 2);
        }
      }
    } });
    // The Muffles: at their stalls and doors, two walking about; drawn at the creature's outdoor size, bobbing a little
    // (each picture is a strip of frames, muffles.js POSE: busy at something, walking side on, away or towards you)
    for (const f of folkHere()) {
      const fresh = feature("muffles_new"), img = yimg(stripFile(f.id, fresh));
      if (!img) continue;
      const file = f.act ? null : walkFile(f.id, fresh), own = file ? yimg(file) : null, has = sheetOf(own); // (a walk of its own, more pictures: mufflewalk.js)
      const pose = f.act || (!f.walk && !own) ? poseOf(f, now) : gaitShown(f.gait, has.frames, has.breath, now + f.phase * 1000), walks = !f.act && f.gait.walking;
      const frame = img.width >= 80 ? pose.frame : 0, pic = pose.row >= 0 ? own : img, down = pose.row > 0 ? pose.row * 40 : 0;
      const sit = f.act === "eat", hat = villagerHat(f.id, themeNow(), yimg); // (a Santa hat on some, at Christmas)
      out.push({ y: f.y, draw: () => {
        const k = creatureScale();
        ctx.save();
        const at = steadyAt(f.seen, f.x, f.y, { x: outside() && !inHall() ? camX : 0, y: 0, at: { x: cam(), y: 0 } }, walks); // (still in the window while that glides)
        ctx.translate(at.x, at.y);
        ctx.scale(k * pose.dir * (f.act || f.walk ? 1 : f.dir), k);
        if (art.shadow_m && !sit) ctx.drawImage(art.shadow_m, -Math.round(art.shadow_m.width / 2), -Math.floor(art.shadow_m.height / 2));
        f.gait.own = has.frames > 0;
        const bob = f.act || walks || pose.row >= 0 ? 0 : Math.floor(now / 520 + f.phase) % 2; // (standing: a little breath; the frames move by themselves)
        ctx.drawImage(pic, frame * 40, down, 40, 40, -20, -37 - bob, 40, 40);
        if (hat) ctx.drawImage(hat, (pose.row >= 0 ? [3, 0, 6, 0][pose.row] : frame) * 40, 0, 40, 40, -20, -37 - bob, 40, 40);
        ctx.restore();
      } });
      const festNote = f.id === FEST_HOST.id && festOn() && !festivalOrder(game).done; // (the festival's order, at its table)
      if (festNote || (farmOn() && ordersToday(game).some((o) => o.folk === f.id && !o.done))) out.push({ y: f.y + 0.5, draw: () => { // (slice 4: an order)
        const bx = Math.round(f.x), by = Math.round(f.y - 30 + Math.sin(now / 300) * 1.5);
        ctx.fillStyle = "#1e1a2c"; ctx.fillRect(bx - 4, by - 7, 9, 10);
        ctx.fillStyle = "#fff4c0"; ctx.fillRect(bx - 3, by - 6, 7, 8);
        ctx.fillStyle = "#c86010"; ctx.fillRect(bx, by - 5, 1, 4); ctx.fillRect(bx, by, 1, 1);
      } });
      const quest = questMark(f.id); // (prototype muffle_quests: a scroll over a quest-giver's head; with a tick once it's done)
      if (quest && quest.state !== "on") out.push({ y: f.y + 0.5, draw: () => {
        const order = farmOn() && ordersToday(game).some((o) => o.folk === f.id && !o.done);
        const bx = Math.round(f.x) + (order ? 9 : 0), by = Math.round(f.y - 30 + Math.sin(now / 300 + 1) * 1.5);
        ctx.fillStyle = "#1e1a2c"; ctx.fillRect(bx - 5, by - 6, 11, 9); // (its outline)
        ctx.fillStyle = "#efe0b4"; ctx.fillRect(bx - 3, by - 5, 7, 7); // (the paper)
        ctx.fillStyle = "#b08850"; ctx.fillRect(bx - 4, by - 5, 1, 7); ctx.fillRect(bx + 4, by - 5, 1, 7); // (its rolled ends)
        ctx.fillStyle = "#8a6a8e"; ctx.fillRect(bx - 2, by - 3, 5, 1); ctx.fillRect(bx - 2, by - 1, 4, 1); // (writing)
        if (quest.state === "ready") { ctx.fillStyle = "#e8c050"; ctx.fillRect(bx + 3, by - 9, 3, 3); ctx.fillStyle = "#fff4c0"; ctx.fillRect(bx + 4, by - 8, 1, 1); } // (done: a gold spark)
      } });
      if (f.act === "cook") { // her pot over its fire, the steam curling (muffle/pot.png: 2 frames of 24 x 24)
        const pot = yimg("muffle/pot.png");
        if (pot) out.push({ y: f.y + 1, draw: () => {
          const k = creatureScale();
          ctx.save();
          ctx.translate(Math.round(f.x + 11), Math.round(f.y + 2));
          ctx.scale(k, k);
          ctx.drawImage(pot, (Math.floor(now / 300) % 2) * 24, 0, 24, 24, -12, -23, 24, 24);
          ctx.restore();
        } });
      }
    }
    if (intro && inYard()) intro.scene(out, { ctx, now, img: yimg, k: creatureScale(), shadow: art.shadow_m, pet: { x: isEgg() ? YARD_EGG.x : pet.x, head: pet.head || feetNow() - 30 } }); // (the knock's scene)
    if (inYard() && snowy()) { snowScene(out, { ctx, img: yimg }); paneScene(out, { ctx, share: nightShare(hourOf()), only: homePic() ? (p) => p.x > (COTTAGE.x0 + COTTAGE.w) * TILE : null }); fightScene(out, { ctx, img: yimg, now, k: creatureScale(), shadow: art.shadow_m, view: [cam(), cam() + W], camX }); } // (the snowman by the cottage; the windows lit)
    if (inYard() && treeUp(themeNow())) treeScene(out, { ctx, img: yimg, now }); // (the square's Christmas tree)
    if (inFarm()) farmScene(out, now, sparkle);
    if (inHall() && championOn()) championScene(out, { ctx, now, img: yimg, k: creatureScale() }); // (the ranked champion's dais)
    if (inYard() && trailOn()) northScene(out, { ctx, img: yimg }); // (the waystone at the path north)
    if (inYard() && festOn()) festivalScene(out, { ctx, img: yimg }); // (Sundays: the season's table, the bunting and its lanterns)
    if (inYard() && festOn()) festivalExtras(out, { ctx, img: yimg, t: now }); // (and the busier day: the treat cart, the decoration, the guests' sparklers)
    if (inTrail()) trailScene(out, { ctx, img: yimg, lit: glyphHere().waystones || 0 }); // (the waystones, the ruins' pillars, the cave mouth)
    if (inCave()) caveScene(out, { ctx, img: yimg, now, notches: glyphHere().notches || 0, minis: glyphHere().mini || [], burst: caveBurst, awake: awakeOn() });
    // the glyph's chapter rewards (glyphrewards-ui.js)
    if (inYard() && songsOn()) songScene(out, { ctx, img: yimg, now, width: sceneMap().width, musician: folk.find((f) => f.id === "musician") });
    if (inYard() && storiesOn()) circleScene(out, { ctx, img: yimg, now, lit: evening(hourOf()) });
    if (inTrail() && northOn()) stepsScene(out, { ctx, img: yimg, now });
    if (inOverlook()) overlookScene(out, { ctx, img: yimg, snow: snowOut() });
    if (inCove()) coveScene(out, { ctx, img: yimg, snow: snowOut(), dark: darkAt(hourOf()), lit: lighthouseOn(), k: lighthouseOn() ? momentOf("lighthouse", now) : 1, now, sound: sfx }); // (the houses, the lighthouse; prototype "cove_life": its sounds)
    if (inCove() && gateOn()) gateScene(out, { ctx, img: yimg, opened: gateOpened, now: performance.now(), calm: calm() }); // (the village gate, its wall, post and sign; its lantern lit with the lamps, nightLights)
    if (inCave() && awakeOn()) ringScene(out, { ctx, img: yimg, now });
    const road = litRoad(); // (prototype lantern_path)
    if (road) { wispAt = wisp.at(road, pet, performance.now(), calm()); pathScene(out, { ctx, img: yget, lamp: yimg(PROPS.lamp_post.art), place: road, shrine: !!shrineTier(game), wisp: wispAt, shown: wispShown }); }
    if (inYard() && shrineTier(game)) { // the Star Shrine (slice 3), once there is stardust
      const pic = yimg(`farm/shrine_${shrineTier(game)}.png`);
      if (pic) out.push({ y: SHRINE.y, draw: () => {
        ctx.drawImage(pic, SHRINE.x - 24, SHRINE.y - pic.height + 2);
        if (art.ready && Math.floor(now / 1800) % 2 === 0) drawSheet(ctx, art.ready, FX_FRAMES.ready, sparkle, SHRINE.x + 6, SHRINE.y - 30);
      } });
    }
    if (inYard() && farmOn()) { // the gate to the farm, at the yard's left edge
      const gate = yimg("farm/gate.png");
      // (in the gap of the fence line along the yard's left edge, on the path: farm_buildings.py gate_open)
      if (gate) out.push({ y: 97, draw: () => ctx.drawImage(gate, 0, 80 - 24) });
    }
    for (const at of inYard() ? yardDecor() : []) {
      const img = (decorArt[at.id] = yget(`${at.id}.png`));
      if (img) out.push({ y: at.y, draw: () => ctx.drawImage(img, Math.round(at.x - img.width / 2), at.y - img.height + 2) });
    }
    // the pier's fishing spot: ripples where the line goes in (rings now and then, a fish's shadow passing), the chair
    // and its rod (tap either: the creature walks to the chair and the pond opens)
    if (inYard()) {
      out.push({ y: PIER_RIPPLES.y - 8, draw: () => {
        for (let k = 0; k < 2; k++) {
          const t = ((now / 1800) + k * 0.5) % 1, r = 2 + t * 7;
          ctx.globalAlpha = 0.55 * (1 - t);
          ctx.strokeStyle = "#cfefff"; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.ellipse(PIER_RIPPLES.x, PIER_RIPPLES.y, r, r * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
        }
        const f = (now / 1000) % 9; // a fish's shadow slipping by, now and then
        if (f < 1.6) { ctx.globalAlpha = 0.28 * Math.sin((f / 1.6) * Math.PI); ctx.fillStyle = "#06162c";
          ctx.beginPath(); ctx.ellipse(PIER_RIPPLES.x - 10 + f * 12, PIER_RIPPLES.y + 2, 4, 1.6, 0, 0, Math.PI * 2); ctx.fill(); }
        ctx.globalAlpha = 1;
      } });
      const chair = yimg("village/pier_chair.png");
      if (chair) out.push({ y: PIER_CHAIR.y, draw: () => ctx.drawImage(chair, PIER_CHAIR.x - 16, PIER_CHAIR.y - chair.height + 3) });
      if (trophyOn()) trophyScene(out, { ctx, img: yimg }); // (the trophy fish: the week's biggest catch on its post, prototype)
      if (boatOn()) boatScene(out, { ctx, img: yimg, now }); // (the steam boat moored at the pier's end, prototype)
    }
    // the mailbox: its flag up when a friend's gift has come (tap it: the creature fetches it)
    const mail = things.some((it) => it.kind === "gift");
    const boxFile = BUR ? mailboxFile(mail, snowy()) : mail ? "room/mailbox_flag.png" : "room/mailbox.png", plainBox = mail ? art.mailboxFlag : art.mailbox;
    const box = BUR ? yget(boxFile) : snowOut() ? snowSprite(boxFile, plainBox, yget) : plainBox;
    if (box && inYard()) out.push({ y: MAILBOX.y, draw: () => {
      ctx.drawImage(box, MAILBOX.x - Math.floor(box.width / 2), MAILBOX.y - box.height + 2);
      if (mail && art.ready) drawSheet(ctx, art.ready, FX_FRAMES.ready, sparkle, MAILBOX.x + 6, MAILBOX.y - 22);
    } });
    for (const th of inYard() ? things : []) {
      const at = thingSpot(th.x);
      if (th.kind === "gift") continue; // (in the mailbox)
      if (th.kind === "gift" && art.gift) {
        out.push({ y: at.y, draw: () => {
          const jump = Math.floor(now / 1400) % 2 ? 0 : Math.round(Math.abs(Math.sin(now / 120)) * 3);
          ctx.drawImage(art.gift, th.x - 8, at.y - 15 - jump, 16, 16);
          if (art.ready) drawSheet(ctx, art.ready, FX_FRAMES.ready, sparkle, th.x, at.y - 10);
        } });
      } else if (th.kind === "egg") {
        const spare = game.roster[th.index];
        const img = spare && eggOf(spare);
        if (!img) continue;
        out.push({ y: at.y, draw: () => {
          const shake = th.ready ? Math.sin(now / 70) * 2 : Math.sin(now / 260) * (th.progress > 0.8 ? 2 : 0.6);
          ctx.save();
          ctx.translate(Math.round(th.x + shake), at.y);
          ctx.drawImage(img, -16, -32);
          const n = th.ready ? 2 : Math.min(2, Math.floor(th.progress * 4) - 1);
          if (n >= 0 && cracks[n]) ctx.drawImage(cracks[n], -16, -32);
          ctx.restore();
          if (th.ready && art.ready) drawSheet(ctx, art.ready, FX_FRAMES.ready, sparkle, th.x, at.y - 16);
        } });
      }
    }
    return out.sort((a, b) => a.y - b.y);
  }
  /** The view from the room's window and doorway: a sky by the hour and green hills (no town: "more fantasy"). */
  function drawHills(hour) {
    const day = hour >= 7 && hour < 18, dusk = !day && hour >= 5 && hour < 20;
    const sky = ctx.createLinearGradient(0, 0, 0, 84);
    sky.addColorStop(0, day ? "#6fb4e8" : dusk ? "#5a4a8a" : "#141a40");
    sky.addColorStop(1, day ? "#cfeaff" : dusk ? "#f0a070" : "#2c3466");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
  }
  function drawHillsFront() {
    ctx.fillStyle = "#6a9a4a";
    for (let x = 0; x < W; x++) { const y = 44 + Math.round(Math.sin(x / 23) * 4 + Math.sin(x / 9) * 1.5); ctx.fillRect(x, y, 1, H - y); }
    for (const tx of [146, 168, 182, 274, 288]) {
      ctx.fillStyle = "#5a3a20"; ctx.fillRect(tx - 1, 46, 2, 6);
      ctx.fillStyle = "#2f5e2a"; ctx.fillRect(tx - 5, 38, 10, 9); ctx.fillRect(tx - 3, 35, 6, 3);
    }
    ctx.fillStyle = "#4f8a3c";
    for (let x = 0; x < W; x++) { const y = 54 + Math.round(Math.sin(x / 31 + 2) * 5); ctx.fillRect(x, y, 1, H - y); }
    ctx.fillStyle = "#3d7230";
    for (let x = 0; x < W; x++) { const y = 70 + Math.round(Math.sin(x / 17 + 1) * 3); ctx.fillRect(x, y, 1, H - y); }
  }
  // ----- the Muffles (muffles.js): where each is, and what it says -----
  const MUFFLE_NAMES = { grocer: "The grocer", baker: "The baker", barkeep: "The barkeep", florist: "The florist", tailor: "The tailor", fisher: "The fisher" };
  // (`life`: Lantern Cove's new folk, only with the prototype "cove_life")
  const folk = FOLK.filter((f) => !f.life || feature("cove_life")).map((f, i) => ({ ...f, home: { x: f.x, y: f.y }, dir: 1, phase: f.phase ?? i * 0.37, said: 0, spoke: 0, to: null, v: 0, gait: newGait(), seen: {}, rest: 2 + i }));
  // (prototype "boat": the fisher keeps to the pier's far planks, clear of the boat moored along its end)
  if (boatOn()) { const fisher = folk.find((f) => f.id === "fisher"); if (fisher) { fisher.x = 862; fisher.y = 86; } }
  for (const f of folk) f.home = { x: f.x, y: f.y }; // (where each stands on other days: the festival's guests go back there)
  /** The Muffles where the creature is: the village's, or the hall's custodian. */
  // (the glyph's chapters: the musician and the dancers only once Songs Return is reached, the elder once the Story Circle is)
  // (Lantern Cove's four, scene "cove": the lighthouse keeper only once The Lantern Tower is reached)
  const folkHere = () => (inTrail() || inCave() || inOverlook() ? [] : folk.filter((f) => (f.scene || "yard") === (inCove() ? "cove" : inHall() ? "hall" : inFarm() ? "farm" : "yard")
    && (!SONG_FOLK.has(f.id) || !rewardsOn() || songsOn()) && (!f.glyph || (rewardsOn() && hasChapter(game, f.glyph))) && (!f.adventure || gateOn())));
  let learned = null, learnedReady = null; // the uids of the words remembered in the flashcards (for which of a Muffle's words show)
  const loadLearned = () => {
    if (!learnedReady) learnedReady = api("/reviews").then((r) => { learned = new Set([...reviewStates((r && r.reviews) || {})].filter(([, c]) => c && c.known).map(([uid]) => uid)); })
      .catch(() => { learned = new Set(); });
    return learnedReady;
  };
  loadLearned(); // (up front: the first line after launch knows your words too)
  let speaking = false;
  const msay = $(".muffle-say");
  let msayFor = null, msayUntil = 0, msayFar = 0;
  /** How long a Muffle's words stay (the owner, 2026-11-29: "the text boxes for muffles stay way too long"): sized to
   * the line, 2.5 s for a word or two up to 4 s for a long one; a tap anywhere or walking away puts them away sooner. */
  const sayMs = (words) => Math.max(2500, Math.min(4000, 1700 + 280 * words));
  /** Put a Muffle's words away (`endStory`: and stop the elder's story). */
  function hideSay(endStory = true) {
    msay.hidden = true; msayFor = null;
    if (endStory && story) { story.f.act = null; story = null; }
  }
  /** Show the bubble for `ms` (its fade in and out fitted to that). */
  function showSay(f, ms) {
    msay.hidden = false;
    msay.style.animationDuration = `${ms}ms`;
    msay.classList.remove("show");
    void msay.offsetWidth; // (restarts its fade)
    msay.classList.add("show");
    msayFor = f;
    msayUntil = performance.now() + ms;
    msayFar = Math.hypot(f.x - pet.x, (f.y - pet.y) * 1.5); // (walking further than this from it puts the words away)
  }
  /** The Muffle at a point outside, or null. */
  const muffleAt = (x, y) => folkHere().find((f) => Math.abs(x - f.x) < 8 && y <= f.y + 2 && y >= f.y - 24) || null;
  let pressedMuffle = null; // (the Muffle under the finger when the press began: only it can answer the tap)
  let keyTap = false; // (the tap being handled was made with E or Enter)
  let keyMuffle = null; // (E / Enter beside a Muffle: the tap is for it, though the creature stands over the spot)
  /** A Muffle says something: its words you know show, the rest in its forgotten script (the owner's rule). */
  async function muffleSpeak(f, given = null, note = "") {
    if (speaking) return;
    speaking = true;
    const lang = studyLanguage();
    // (the moment, for lines the script keeps to a time, a season, a festival or a number of known words)
    // (known: the words known as the Glyph counts them, so the Frequency words ticked Known count too: the owner, 2026-12-01)
    const ticked = glyphNow() && glyphNow().lang === lang ? Number(glyphNow().marked) || 0 : 0;
    const ctx = { hour: hourOf(), season: seasonOf(), festival: festivalDay(), known: learned ? knownKeys(vocab || [], learned, game.review, lang).size + ticked : undefined,
      arcs: feature("muffle_quests") ? arcsDone(game) : undefined, // (arcs: the quests' stories told, for their "after" lines)
      voices: feature("muffle_voices"), adv: feature("adventure") ? flagsOf(game) : undefined }; // (each Muffle its own voice; what Adventure runs did)
    const line = given || lineFor(f, lang, f.said++, ctx);
    f.spoke = performance.now();
    // which of its words you know: saved and remembered, well known from battles, woken by orders, or SEEN in a text
    // (white, not purple, in the player and reader: the owner's rule); waited for, so the first line knows them too
    let seen = null;
    try {
      await Promise.race([Promise.all([loadLearned(), vocabReady]), new Promise((ok) => setTimeout(ok, 2500))]);
      seen = line ? await Promise.race([seenOf(lineWords(line, lang), lang), new Promise((ok) => setTimeout(() => ok(null), 2500))]) : null;
    } catch { /* what is known so far */ } finally { speaking = false; }
    if (disposed || !outside()) return;
    const known = knownKeys(vocab || [], learned || new Set(), game.review, lang);
    if (farmOn()) for (const k of wokenKeys(game, lang)) known.add(k); // (slice 4: words woken by orders and the feast)
    const read = line ? readLine(line, known, lang, seen) : { words: [0, 1, 2, 3].slice(0, 2 + (f.said % 3)).map((i) => ({ text: f.id + i + f.said, known: false, glyphs: [((i * 5 + f.said) % 12), ((i * 7 + 3) % 12), ((i + f.said * 2) % 12)] })), known: 0, total: 0 };
    const [b, small] = msay.children;
    b.replaceChildren();
    for (const w of read.words) {
      if (w.known) { const s = h(`<span class="mw"></span>`); s.textContent = w.text; b.append(s); continue; }
      const lost = h(`<span class="mw-lost" aria-hidden="true"></span>`);
      for (const g of w.glyphs) lost.append(h(`<i class="mg" style="--g:${g}"></i>`));
      b.append(lost);
    }
    setLang(b, lang);
    b.dir = lang === "ar" || lang === "fa" ? "rtl" : "ltr";
    b.classList.toggle("unspaced", ["ja", "zh", "th"].includes(lang)); // (written without spaces: its words close together)
    // how many of its words are awake: whole, never cut off (it wraps), and no "Muffle ·" before it (the owner,
    // 2026-11-28: "I don't think those chats really need to say muffle on them either")
    small.textContent = [note, read.total ? t("Words you know: {0} of {1}", read.known, read.total) : ""].filter(Boolean).join(" · ");
    small.hidden = !small.textContent;
    showSay(f, sayMs(read.words.length));
    sfx("tick");
  }
  /** The knock's Muffle talks (prototype "door_knock"): its bubble holds only its forgotten script, never a word, even
   * one the learner knows (`words`: each word's glyphs, intro.js lostLine). */
  function glyphSay(actor, words) {
    const [b, small] = msay.children;
    b.replaceChildren();
    for (const gl of words) {
      const lost = h(`<span class="mw-lost" aria-hidden="true"></span>`);
      for (const g of gl) lost.append(h(`<i class="mg" style="--g:${g}"></i>`));
      b.append(lost);
    }
    b.dir = "ltr";
    b.classList.remove("unspaced");
    small.textContent = "";
    small.hidden = true;
    showSay(actor, BEATS.ask - BEATS.talk);
    msayFar = Infinity; // (the knock's scene: kept for its beat)
  }
  // ----- the Story Circle (1,500 known words): the elder tells a story, a line at a time in his bubble -----
  let story = null; // {f: the elder, lines, i: the next line}
  const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage off */ } };
  function tellStory() {
    const f = folk.find((x) => x.id === "elder");
    if (!f || !storiesOn()) return;
    if (story) { storyLine(); return; } // (tapped again while telling: on to the next line)
    const n = Number(lsGet("glyphStoryN") || 0); // (the stories take turns)
    const lines = storyFor(studyLanguage(), n);
    if (!lines) { muffleSpeak(f); return; }
    lsSet("glyphStoryN", String(n + 1));
    story = { f, lines, i: 0 };
    f.act = "tell";
    storyLine();
  }
  async function storyLine() {
    if (!story) return;
    if (story.i >= story.lines.length || disposed || !inYard()) { story.f.act = null; story = null; return; }
    const k = story.i++;
    await muffleSpeak(story.f, story.lines[k], `${k + 1} / ${story.lines.length}`);
    if (msayFor === story?.f) { const ms = sayMs(lineWords(story.lines[k], studyLanguage()).length) + 1000; showSay(story.f, ms); } // (a second more than a word in passing: a story to follow; a tap on him goes on)
  }
  /** "Go and see" on a chapter's card: the creature goes to where its reward is. */
  function goSee(id) {
    if (!roomOn()) return;
    const go = (where, spot) => { if (view !== where) goThrough(where); if (spot && !isEgg()) walkTo(spot); };
    if (id === "songs") go("yard", { x: 27 * 16 + 8, y: 100 });
    else if (id === "stories") go("yard", FIRE_FRONT);
    else if (id === "north") go("trail", STEPS_FOOT);
    else if (id === "awaken") go("cave", GLYPH_FRONT);
  }
  /** The Muffles' moment: the two who walk about, a word as the creature passes, the bubble kept over its speaker. */
  function folkTick(dt) {
    const circle = storiesOn() && evening(hourOf()) && !festOn(); // (the Story Circle's evening: two listeners at the fire)
    for (const f of folkHere()) {
      if (LISTENERS[f.id] && circle) { const at = LISTENERS[f.id]; f.x = at.x; f.y = at.y; f.dir = at.dir; f.to = null; continue; }
      if (LISTENERS[f.id] && f.home && !festOn()) { f.x = f.home.x; f.y = f.home.y; f.dir = 1; } // (back at the stall)
      const spot = festOn() ? festivalSpot(f.id) : null; // (on a festival day the host keeps the table and the guests come to the square)
      if (spot) { f.x = spot.x; f.y = spot.y; f.to = null; f.dir = 1; continue; }
      if (!f.walk && f.home && (f.x !== f.home.x || f.y !== f.home.y)) { f.x = f.home.x; f.y = f.home.y; } // (the day after, back home)
      if (!f.walk) continue;
      if (rug) { f.v = 0; gaitTick(f.gait, 0, 0, dt); continue; } // (while the creature's menu is out nobody goes anywhere, nor makes way for it: the owner, 2026-12-29)
      const left = f.id === "villager2" && treeUp(themeNow()) ? XMAS_TREE.clear : 0; // (not through the Christmas tree)
      const x = f.x, y = f.y;
      stroll(f, dt, { left });
      gaitTick(f.gait, f.x - x, f.y - y, dt);
    }
    // (a Muffle talks only when tapped, or with E / Enter beside it: never as the creature walks by; the owner, 2026-11-29)
    const nowMs = performance.now();
    if (msayFor) {
      if (nowMs > msayUntil) { msay.hidden = true; msayFor = null; if (story) storyLine(); return; }
      if (Math.hypot(msayFor.x - pet.x, (msayFor.y - pet.y) * 1.5) > msayFar + 24) { hideSay(); return; } // (walked away)
      const half = (msay.offsetWidth / Math.max(1, canvas.clientWidth)) * W / 2 + 2; // (kept inside the window)
      msay.style.left = `${(Math.max(half, Math.min(W - half, msayFor.x - cam())) / W) * 100}%`;
      const tall = (msay.offsetHeight / Math.max(1, canvas.clientHeight)) * H; // (its height in scene pixels: a count line can wrap)
      // above its head; below its feet when it's up by the stalls and doors (clear of the corner buttons) or there's no
      // room above. Never pushed down over the Muffle itself, and kept inside the window, top and bottom.
      const roomUp = msayFor.y - 30 - 2, roomDown = H - (msayFor.y + 4) - 2;
      const high = msayFor.y < 84 || (tall > roomUp && roomDown > roomUp);
      msay.style.bottom = high ? "auto" : `${(Math.min(H - tall - 2, H - msayFor.y + 30) / H) * 100}%`;
      msay.style.top = high ? `${(Math.max(2, Math.min(H - tall - 2, msayFor.y + 4)) / H) * 100}%` : "auto";
    }
  }
  const foodArt = {}; // food id -> image (a hungry creature's thought bubble)
  const bursts = [];   // {id, x, y, t}
  const floats = [];   // {img, x, y, t}
  let frames = {};     // pose key -> canvas (composed creature)
  let lookKey = "";
  let egg = null;
  let cracks = [];
  let disposed = false;
  let last0 = performance.now(), watchedView = null, lastTs = -1e9;
  let raf = 0;
  let timer = 0;
  let seen = false;
  let pendingT = 0;
  // The ring fills smoothly toward the day's minutes (from what was last shown today, so studying elsewhere
  // shows as the ring filling up when Home opens).
  const ringSeen = store.get(`${SEEN_KEY}.ring`);
  let ringShown = ringSeen && ringSeen.day === game.day.key && Number.isFinite(ringSeen.frac) ? Math.min(goalRing(game).frac, ringSeen.frac) : goalRing(game).frac;
  const ringPx = ringPixels(RING.rx, RING.ry);
  let ringCache = { key: "", back: null, front: null };

  // Petting it brings up one of the owner's saved words over its head for a moment.
  const say = $(".pet-word");
  const about = $(".habitat-about");
  const SAY_MS = 3600; // matches the pet-word animation in app.css
  let sayTimer = 0;
  let aboutTimer = 0;
  let sayHalf = 0;     // half the bubble's width and its whole height, in scene pixels (to keep it inside the scene)
  let sayTall = 0;
  const said = new Set(); // words shown this round: every saved word turns up once before any comes back
  let saidLast = "";      // the one shown last, so a new round never opens with the word just seen
  function placeSay(look) {
    const top = look.stage === "egg" ? 36 : beastHeight(look) * creatureScale() - 4;
    const x = (look.stage === "egg" ? W / 2 : pet.x) - cam();
    say.style.left = `${(Math.max(sayHalf + 2, Math.min(W - sayHalf - 2, x)) / W) * 100}%`;
    say.style.bottom = `${(Math.min(H - sayTall - 2, H - feetNow() + top + pet.hop) / H) * 100}%`;
  }
  async function sayWord() {
    if (vocab === null) await vocabReady;
    if (vocab === null || disposed) return; // the words couldn't be read: say nothing rather than something untrue
    const words = vocab.filter((v) => v && String(v.text || "").trim());
    const idOf = (v) => String(v.uid || v.id);
    let fresh = words.filter((v) => !said.has(idOf(v)));
    if (!fresh.length) { // every word has had its turn: start again, with any word but the last one
      said.clear();
      fresh = words.length > 1 ? words.filter((v) => idOf(v) !== saidLast) : words;
    }
    const pick = fresh[Math.floor(Math.random() * fresh.length)];
    if (pick) { saidLast = idOf(pick); said.add(saidLast); }
    const [word, meaning] = say.children;
    word.textContent = pick ? String(pick.text).trim() : "";
    word.hidden = !pick;
    if (pick) setLang(word, detectLanguage(pick.sentence || pick.text));
    meaning.textContent = pick ? String(pick.meaning || "").trim() : "no words saved yet :(";
    meaning.hidden = !meaning.textContent;
    pet.emoteT = 0; // the word takes the place of the little heart bubble
    say.hidden = false;
    say.classList.remove("show");
    const px = canvas.clientWidth ? W / canvas.clientWidth : 1; // scene pixels per screen pixel
    sayHalf = (say.offsetWidth / 2) * px; // measuring also restarts the fade
    sayTall = say.offsetHeight * px;
    say.classList.add("show");
    placeSay(refreshLook());
    clearTimeout(sayTimer);
    sayTimer = setTimeout(() => { say.hidden = true; }, SAY_MS);
    loadVocab().catch(() => {}); // pick up words saved since, for the next time
  }
  // Tapping it also says what it is, under its name tag, for as long as the word shows.
  function showAbout() {
    about.textContent = infoLine();
    about.hidden = false;
    clearTimeout(aboutTimer);
    aboutTimer = setTimeout(() => { about.hidden = true; }, SAY_MS);
  }

  // The three boxes beside the creature (prototype "dress_feed"; the owner, 2026-11-28: "tapping the creature shows
  // three boxes to the right of it showing Feed, Dress up and Pat"): on its right, or on its left where the scene ends
  // there. An egg has two (eggs don't eat). A tap anywhere else, Escape or going through a door puts them away.
  const acts = $(".hab-acts");
  let rug = null; // (the rug while it is out or rolling up: prototype "creature_rug", below)
  function feedSheet() { closeActs(); openFeed(game, { changed: () => paintHud(), go }); }
  function dressSheet() { closeActs(); openDressUp(game, { changed: () => paintHud(), go }); }
  function patNow() { // (a pat says one of your words over its head, in every scene, the owner, 2026-11-30: "I think
    // petting your creature anywhere should have the word thing pop up above his head, like it does in the cottage now";
    // a plain tap outside still only walks it there. The line about it under its name tag is the cottage's.)
    pet.napUntil = 0;
    cheer("pet");
    sfx("pet");
    sayWord();
    if (!outside()) showAbout();
  }
  function openActs(byKey = false) {
    if (rugOn()) {
      try { openRug(byKey); return; }
      catch (e) { rug = null; setTimeout(() => { throw e; }); } // (no rug to lay the words on: the plain boxes, never the words alone; the fault is still recorded)
    }
    openBoxes(byKey);
  }
  /** The three plain boxes beside the creature. Also in the rug's stead when it can't be laid or its pictures don't come. */
  function openBoxes(byKey) {
    acts.classList.remove("rug", "waiting");
    acts.replaceChildren();
    for (const a of actionsFor(game.creature)) {
      const b = h(`<button type="button" class="hab-act" role="menuitem">${icon(a.pic, 16)}<span></span></button>`);
      b.querySelector("span").textContent = t(a.word);
      b.onclick = (e) => { e.stopPropagation(); closeActs(); if (a.id === "feed") feedSheet(); else if (a.id === "dress") dressSheet(); else patNow(); };
      acts.append(b);
    }
    acts.hidden = false;
    pet.path = []; pet.after = null; pet.wait = Math.max(pet.wait, 8); // (it stays put beside its boxes)
    sfx("tick");
    placeActs();
    if (byKey) acts.querySelector("button")?.focus();
  }
  function closeActs(atOnce = false) { if (acts) acts.hidden = true; if (rug) closeRug(atOnce); }
  function placeActs() {
    const px = canvas.clientWidth ? W / canvas.clientWidth : 1; // scene pixels per screen pixel
    const w = acts.offsetWidth * px, tall = acts.offsetHeight * px;
    const egg = isEgg();
    const x = (egg ? (inRoom() ? ROOM.egg.x : W / 2) : pet.x) - cam();
    const half = egg ? 14 : (beastHeight(describe(game.creature)) * creatureScale()) / 2;
    const gap = Math.max(28, half * 1.8); // (clear of its wings, its tail and its hat)
    const left = x + gap + w <= W - 2 ? x + gap : Math.max(2, x - gap - w);
    const top = Math.max(2, Math.min(H - tall - 2, feetNow() - half - tall / 2));
    acts.style.left = `${(left / W) * 100}%`;
    acts.style.top = `${(top / H) * 100}%`;
  }

  // The same three as things on a woven rug that rolls out under the creature (prototype "creature_rug", creaturerug.js; the
  // owner, 2026-12-28: "the popup menu for clicking on your creature needs to be remade its boring", "I like the rug option").
  // The rug and its things are drawn in the scene, in their place behind and before what stands there; over them lie
  // `acts`' real buttons with the words. The creature stays where it stands; the camera glides to
  // where all of the rug is seen, the buttons with it, and back when it closes.
  const rugOn = () => feature("creature_rug") && roomOn();
  // (the words' letters fetched ahead: a word measured before its letters have come would lie on its neighbour)
  if (rugOn() && document.fonts) document.fonts.load(`14px "Pixelify Sans"`, ["Feed", "Dress up", "Pat"].map((w) => t(w)).join("")).catch(() => {});
  function openRug(byKey) {
    acts.replaceChildren();
    acts.classList.add("rug", "waiting"); // (rug, things and words show together, once it is laid and all its pictures are here: rugTick)
    const type = game.creature.type, list = actionsFor(game.creature);
    const buttons = list.map((a, i) => {
      const b = h(`<button type="button" class="hab-thing" role="menuitem"><span></span></button>`);
      b.firstElementChild.textContent = t(a.word);
      const look = () => { if (rug && !rug.closing) { rug.lit = i; facing(i); } };
      const off = () => { if (rug && !rug.closing && rug.lit === i) { rug.lit = null; rug.pressed = false; } };
      b.onpointerenter = look; b.onpointerleave = off; b.onblur = off;
      b.onfocus = look;
      b.onpointerdown = () => { look(); if (rug) rug.pressed = true; };
      b.onclick = (e) => {
        e.stopPropagation();
        if (!rug || rug.closing) return;
        look(); facing(i); rug.pressed = true;
        closeActs();
        if (a.id === "feed") feedSheet(); else if (a.id === "dress") dressSheet(); else patNow();
      };
      acts.append(b);
      return b;
    });
    acts.hidden = false;
    // How wide a place is: the widest word's need, never less than a fingertip; the same for all of them. A word too long for the
    // widest place a phone has room for: all the words a little smaller, else on two lines, else smaller still (never uneven places).
    const px = canvas.clientWidth ? W / canvas.clientWidth : 1; // scene pixels per screen pixel
    const words = buttons.map((b) => b.firstElementChild), MOST = 72, size = parseFloat(getComputedStyle(words[0]).fontSize);
    const wideOf = (how) => { for (const s of words) s.style.width = how; const w = Math.max(...words.map((s) => s.offsetWidth)) * px; for (const s of words) s.style.width = ""; return w; };
    const letters = (n) => { for (const s of words) s.style.fontSize = n < size ? `${n}px` : ""; };
    let whole = 0, least = 0, fits = false;
    for (let n = size; n >= Math.max(12, size - 2) && !fits; n--) { letters(n); whole = wideOf("max-content"); fits = whole + 6 <= MOST; }
    if (!fits) letters(size);
    for (let n = size; (least = wideOf("min-content")) + 4 > MOST && n > 8;) letters(--n);
    const finger = 45 * px, even = (w) => 2 * Math.ceil(w / 2), wide = even(Math.max(50, finger, fits ? whole + 6 : Math.max(least + 4, MOST - 4)));
    const deep = (w) => { const v = Math.max(...words.map((s) => { s.style.width = `${w / px}px`; const n = s.offsetHeight; s.style.width = ""; return n; })); return Math.ceil(v * px) + 2; };
    const area = walkArea(), egg = isEgg(), top = inRoom() ? ROOM.floorTop + 1 : Math.max(2, area.y0 - 10);
    const at = { x: egg ? (inRoom() ? ROOM.egg.x : W / 2) : pet.x, y: feetNow() };
    const cells = [...blocked()].map((c) => { const [cx, cy] = c.split(","); return { x: area.x0 + cx * 6, y: area.y0 + cy * 6 }; });
    const ask = (h1) => placeRug({ at, body: egg ? 40 : Math.round(62 * creatureScale()), count: list.length, wide, words: deep, h: h1, rtl: document.documentElement.dir === "rtl",
      field: { x: 0, w: outside() ? cameraAt(1e6) + W : W }, floor: { y: top, h: H - (inRoom() ? 0 : 1) - top }, cam: cam(), W, cells,
      faces: outside() ? folkHere().map((f) => ({ x: f.x - 9, y: f.y - 28, w: 18, h: 17 })) : [] });
    const place = ask(fits ? RUG_H : RUG_H + TWO_LINES);
    rug = { ...place, at, shown: null, lit: null, pressed: false, byKey, asked: performance.now(), opened: null, closing: 0, from: 1 };
    rug.things.forEach((g, i) => { g.art = thingArt(list[i].id, type); });
    rug.files = ["rug/rug.png", "rug/roll.png", "rug/diamond.png", ...rug.things.map((g) => g.art)];
    for (const f of rug.files) loadImage(f);
    const pc = (v, of) => `${(v / of) * 100}%`;
    buttons.forEach((b, i) => {
      const o = tapBox(rug.things[i], rug.word), under = o.y + o.h - rug.rect.y - wordEnd(rug.rect.h, rug.word, rug.foot);
      Object.assign(b.style, { top: pc(o.y, H), width: pc(o.w, W), height: pc(o.h, H), paddingBottom: `${(under / W) * 100}cqw` });
    });
    followRug();
    pet.path = []; pet.after = null; pet.wait = Math.max(pet.wait, 2); // (it stops where it is, and no stroll of its own now)
    sfx("tick");
    if (byKey) { if (padInUse()) highlightOn(buttons[0]); else buttons[0].focus({ preventScroll: true }); }
  }
  /** The buttons over the rug's things, wherever the camera has them now. */
  function followRug() {
    if (rug.shown === cam()) return;
    rug.shown = cam();
    rug.things.forEach((g, i) => { acts.children[i].style.left = `${((tapBox(g, rug.word).x - rug.shown) / W) * 100}%`; });
  }
  /** The creature turns to the thing that is pressed (or that the keys are on). */
  function facing(i) { const g = rug && rug.things[i]; if (g && !isEgg() && Math.abs(g.x - pet.x) > 6) pet.dir = g.x > pet.x ? 1 : -1; }
  function closeRug(atOnce = false) {
    if (atOnce) { rug = null; return; }
    if (!rug || rug.closing) return;
    if (rug.opened === null) { rug = null; return; } // (it never showed)
    rug.from = openness(rug, performance.now(), calm());
    rug.closing = performance.now();
    camCut = calm();
    if (acts.contains(document.activeElement)) canvas.focus({ preventScroll: true });
  }
  /** Each frame: it shows once all its pictures are here, its words sliding out with their things; it goes once it has rolled up;
   * while it is out the creature stays with it. */
  function rugTick(now) {
    if (!rug) return;
    if (rug.closing && (calm() || now - rug.closing >= CLOSE_MS)) { rug = null; return; }
    if (rug.opened === null) {
      const stand = rug.files.map((f) => artState(f));
      if (stand.every((s) => s === "ready")) { rug.opened = now; acts.classList.remove("waiting"); }
      else if (stand.includes("missing") || now - rug.asked > 1500) { const key = rug.byKey; rug = null; openBoxes(key); return; } // (a picture isn't to be had: the boxes, never words on no rug)
    }
    if (!rug.closing && rug.opened !== null && !rug.settled) {
      const open = openness(rug, now, calm()), px = canvas.clientWidth ? canvas.clientWidth / W : 1;
      rug.things.forEach((g, i) => { acts.children[i].firstElementChild.style.transform = open < 1 ? `translateX(${slide(rug, g, open) * px}px)` : ""; });
      rug.settled = open >= 1;
    }
    if (rug.closing) return;
    followRug();
    pet.wait = pet.path.length ? pet.wait : Math.max(pet.wait, 2);
  }
  acts.addEventListener("rugclose", () => closeActs()); // (a controller's B: gamepad.js back)
  acts.addEventListener("keydown", (e) => { // (the arrows go from thing to thing, as they lie)
    if (rug && /^Key[WASD]$/.test(e.code)) { closeActs(); return; } // (walking off)
    if (!rug || !/^(Arrow(Left|Right|Up|Down)|Home|End|Escape)$/.test(e.key)) return;
    e.preventDefault(); e.stopPropagation();
    if (e.key === "Escape") { closeActs(); return; }
    const list = [...acts.children].map((b, i) => ({ b, x: rug.things[i].x })).sort((a, b) => a.x - b.x).map((o) => o.b);
    const i = list.indexOf(document.activeElement), n = list.length;
    const to = e.key === "Home" ? 0 : e.key === "End" ? n - 1 : i < 0 ? 0 : (i + (/Right|Down/.test(e.key) ? 1 : n - 1)) % n;
    list[to].focus({ preventScroll: true });
  });

  function refreshLook() {
    // (prototype first_egg: hatched while something covered the scene, it is still an egg until it is seen to hatch)
    const held = firstEgg && firstEgg.holding();
    const look = describe(held ? { ...game.creature, growth: STAGES[1].from * 0.999, show: null } : game.creature);
    const key = JSON.stringify([game.creature.seed, look.stage, look.variant, look.size, look.equipped, look.halo, look.tint && look.tint.kind]);
    if (key === lookKey) return look;
    lookKey = key;
    frames = {};
    if (look.stage === "egg") {
      // (with its hat and wings on, when it wears them: render.dressEgg)
      loadImage(eggFile(look)).then((img) => dressEgg(img, look.equipped)).then((pic) => { if (key === lookKey) egg = pic; });
      Promise.all([1, 2, 3].map((n) => loadImage(`egg/crack_${n}.png`))).then((imgs) => { cracks = imgs; });
    }
    return look;
  }
  const eggOf = (g) => {
    const file = eggFile(g);
    if (!(file in eggArt)) { eggArt[file] = null; loadImage(file).then((img) => { eggArt[file] = img; }); }
    if (!cracks.length && !eggArt._cracks) { eggArt._cracks = true; Promise.all([1, 2, 3].map((n) => loadImage(`egg/crack_${n}.png`))).then((imgs) => { cracks = imgs; }); }
    return eggArt[file];
  };

  function creatureFrame(look, pose) {
    const key = `${pose.anim}|${pose.frame}|${pose.eyes}`;
    if (!(key in frames)) {
      frames[key] = null; // being made; draw the previous frame meanwhile
      const made = frames;
      // (one that couldn't be made, say a picture that didn't load, is tried again a moment later, not never)
      composeCreature(look, pose).then((c) => { if (made === frames) frames[key] = c; },
        () => setTimeout(() => { if (made === frames && frames[key] === null) delete frames[key]; }, 2000));
    }
    // While the new look is still being drawn, the last picture shown stays (the creature used to vanish).
    const pic = frames[key] || Object.values(frames).find(Boolean) || lastPic;
    if (pic) lastPic = pic;
    return pic || null;
  }
  let lastPic = null;

  /** The goal ring as two small pictures (behind and in front of the creature), redrawn only when it changes. */
  function ringArt(frac, done) {
    const key = `${Math.round(frac * 160)}|${done}`;
    if (ringCache.key === key) return ringCache;
    const make = (back) => {
      const c = document.createElement("canvas");
      c.width = RING.rx * 2 + 3;
      c.height = RING.ry * 2 + 3;
      const g = c.getContext("2d");
      for (const p of ringPx) {
        if (p.back !== back) continue;
        const lit = done || p.f < frac;
        g.fillStyle = (lit ? (done ? RING_DONE : RING_FILL) : RING_TRACK)[p.outer ? 0 : 1];
        g.fillRect(p.x + RING.rx + 1, p.y + RING.ry + 1, 1, 1);
      }
      return c;
    };
    ringCache = { key, back: make(true), front: make(false) };
    return ringCache;
  }

  /** The burrow's stove fire, the light it throws on the floor and the day's patch under the window (drawn pieces, laid on thinly;
   * under the furniture and the creature). */
  let sunCanvas = null;
  function roomLights(now, hour) {
    const f = calm() ? 0 : Math.floor(now / STOVE.ms) % STOVE.n, share = nightShare(hour), was = ctx.globalAlpha;
    if (art.fire) ctx.drawImage(art.fire, f * STOVE.w, 0, STOVE.w, STOVE.w, STOVE.x, STOVE.y, STOVE.w, STOVE.w);
    if (art.lightFire) { ctx.globalAlpha = was * (0.3 + 0.35 * share) * STOVE.glow[f]; ctx.drawImage(art.lightFire, ...STOVE.light); }
    const sun = art.lightWindow && !rainy() ? sunColour(hour, share) : null;
    if (sun) { // (the patch in the light of the hour: pale at noon, golden late, a faint blue at night)
      const key = sun.rgb.join(), im = art.lightWindow;
      if (!sunCanvas || sunCanvas.key !== key) {
        const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const g = c.getContext("2d");
        g.drawImage(im, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = `rgb(${key})`; g.fillRect(0, 0, c.width, c.height); sunCanvas = { key, c };
      }
      ctx.globalAlpha = was * Math.min(1, sun.a * 1.3); ctx.drawImage(sunCanvas.c, ...SUN_AT);
    }
    ctx.globalAlpha = was;
  }

  function tick(dt, now) {
    const look = refreshLook();
    const hour = hourOf(); // (daylight.js: the village's clock, shared with the farm page and the pond)
    const night = isNight(hour);
    const asleep = (night && !pet.moodT) || pet.napUntil > performance.now(); // (or napping on its bed: slice 4)
    if (rolling && (rolling.t += dt / 0.7) >= 1) rolling = null;
    // Wander: walk to a spot, wait, pick another. Eggs just wobble. (In the room it walks round the furniture.)
    if (intro) { intro.tick(dt); if (intro) { pet.wait = 99; pet.idleT = 10; pet.emoteT = 0; pet.moodT = Math.max(pet.moodT, 1); } } // (the knock's scene: it stays put, awake)
    if ((inRoom() || outside()) && !keyWalk(dt, look)) roomWalk(dt, look, asleep); // (no keys are held in the knock's scene: onKeyDown)
    if (intro && !pet.path.length && !isEgg()) pet.dir = intro.muffle.x >= pet.x ? 1 : -1; // (it looks at the Muffle)
    if (outside()) folkTick(dt); else if (msayFor) { msay.hidden = true; msayFor = null; }
    const lieMs = riseMs(look);
    if (pet.stand > 0 && lieMs && (pet.wait > 0 || asleep)) pet.stand = Math.max(0, pet.stand - (dt * 1000) / lieMs); // lying back down
    if (pet.air > 0 && (pet.wait > 0 || asleep || !pet.fly)) { pet.air = Math.max(0, pet.air - dt * 3); pet.walkMs += dt * 1000; } // landing
    if (!pet.air && pet.wait > 0) pet.fly = false;
    if (pet.moodT > 0) { pet.moodT -= dt; if (pet.moodT <= 0) pet.mood = ""; }
    pet.hop = pet.mood === "happy" ? Math.abs(Math.sin(now / 110)) * 6 : 0;
    // Now and then it says how it feels, in a little bubble.
    if (pet.emoteT > 0) pet.emoteT -= dt;
    else if ((pet.idleT -= dt) < 0) {
      pet.idleT = 7 + Math.random() * 8;
      if (look.stage !== "egg") {
        emote(asleep ? "sleepy" : !game.day.seconds && hour >= 12 ? "hungry"
          : !game.day.done && streakToGuard() > 0 && hour >= 18 ? "sweat" : Math.random() < 0.3 ? "question" : "");
      }
    }

    // Sky: day and night, with a little dusk.
    const dark = darkAt(hour);
    if (outside()) { // the camera glides after the creature (straight onto it when it comes out)
      const out = rug && !rug.closing, want = out ? rug.cam : cameraAt(pet.x); // (while the creature's rug is out: to where all of it is seen)
      camX = camReady && !(out ? calm() : camCut) ? camX + (want - camX) * Math.min(1, dt * (out ? 9 : 5)) : want;
      if (!out) camCut = false;
      camAt = Math.round(Math.max(cameraAt(-1e6), Math.min(cameraAt(1e6), steadyEdge(camEdge, pet.x, camX, !out && !isEgg()))));
      camReady = true;
    } else camReady = false;
    frameGate.begin(view, now);
    if (!fixedIn) { // the cottage's and the creature's own pictures (`files`), the first time
      fixedIn = Object.values(files).every((f) => { const s = artState(f); return s === "ready" || s === "missing"; });
      if (!fixedIn) frameGate.miss();
    }
    ctx.clearRect(0, 0, W, H);
    if (outside()) drawYard(now);
    else drawHills(hour);
    if (inCave()) caveWall(ctx, yimg, glyphHere().tablets); // (its back wall, the tablets lit by their words)
    const arc = (hour >= 6 && hour < 20 ? (hour - 6) / 14 : ((hour + 4) % 24) / 10);
    if (BUR && inRoom()) burrowView(ctx, art, { hour, now, night, arc, rain: rainy(), snow: snowy(), fall: snowy() ? snowfall() : 0, lean: (pet.x - W / 2) / (W / 2), door: doorAt > 0 || !art.doorOpening, calm: calm() });
    else if (inRoom()) { // through the window (x 116-198) and the doorway: the sun by day, the moon by night, clouds by day
      const orb = night ? art.room_moon : art.room_sun;
      if (orb) ctx.drawImage(orb, Math.round(118 + arc * 60), Math.round(40 - Math.sin(arc * Math.PI) * 16)); // (it crosses the window)
      if (!night) {
        if (art.room_cloud_1) ctx.drawImage(art.room_cloud_1, Math.round(((now / 120) % 200) + 76), 22);
        if (art.room_cloud_2) ctx.drawImage(art.room_cloud_2, Math.round(((now / 170 + 90) % 170) + 90), 38);
      }
    }
    // (in the room only the far view shows, through the window and the doorway, then the room over it)
    if (!BUR && inRoom() && !drawView(ctx, art, snowy())) drawHillsFront(); // (the old hills stand in until the view has loaded)
    if (art.rain && rainy() && !outside() && !(BUR && inRoom())) rainDrops(ctx, art.rain, 0, 0, W, H, now, { splash: false }); // (not indoors: only seen through the window; outside it falls over everything, below)
    if (!BUR && inRoom() && snowy()) snowFlakes(ctx, 0, 0, W, H, now, { amount: snowfall(), dark: nightShare(hour) }); // (and the snow)
    if (dark && !outside() && indoorLv(now) === "off") nightShade(ctx, 0, 0, W, H, dark); // (outside: over everything, below; lit inside: below)
    if (!BUR && inRoom() && dark) viewLights(ctx, art, dark);
    if (doorT > 0) doorT -= dt;
    if (leaving && now >= leaving) { if (inRoom()) goThrough("yard"); else leaving = 0; }
    if (inRoom() && art.room) {
      if (BUR) { ctx.drawImage(art.room, 0, 0); drawFloor(ctx, game); if (art.rugRound && !rugOut(game)) ctx.drawImage(art.rugRound, ...RUG_AT); drawFlat(ctx, game, ROOM.floorTop); }
      else if (!drawDecorRoom(ctx, game)) ctx.drawImage(art.room, 0, 0); // (prototype "cottage_decor": its floor, wall, curtains, rugs, lights)
      if (BUR) roomLights(now, hour);
      else if (art.fire) { // the hearth's fire flickers (room.py FIRE_BOX: 36 x 32 at 28, 52; 4 frames)
        const fw = art.fire.width / 4, ff = Math.floor(now / 140) % 4;
        ctx.drawImage(art.fire, ff * fw, 0, fw, art.fire.height, 28, 52, fw, art.fire.height);
      }
      const open = doorT > 0 || leaving > 0 || (pet.after === "out" && Math.hypot(pet.x - ROOM.doorSpot.x, pet.y - ROOM.doorSpot.y) < 26);
      const leaf = open ? art.doorOpen : art.door;
      // (prototype "door_knock": until it has been outside, a Muffle knocks: the leaf rattles, marks fly off it, a soft knock)
      const kl = !open && knocking() ? knockLook(now - knockT0) : null;
      if (BUR) { // its door, always one of the drawn frames
        doorAt = doorStep(doorAt, open, dt, calm());
        const shut = doorAt < 0.5, strip = shut && art.doorKnock ? art.doorKnock : art.doorOpening, D = DOOR_ART;
        const f = shut ? (knocking() && !calm() ? knockFrame(now - knockT0, KNOCK_ROUND) : D.knock - 1) : Math.round(doorAt);
        if (strip) ctx.drawImage(strip, (strip === art.doorOpening && shut ? 0 : f) * D.w, 0, D.w, D.w, D.x, D.y, D.w, D.w);
      }
      if (leaf) ctx.drawImage(leaf, ROOM.door.x0 + (kl ? kl.dx : 0), ROOM.door.y0);
      if (kl) {
        if (!BUR) drawKnock(ctx, yimg("intro/knock.png"), kl, ROOM.door); // (the burrow's door shakes in its own drawn frames)
        const n = kl.round * 3 + kl.knock;
        if (kl.start && kl.round < KNOCK_SOUNDS && n !== knockSounded && !appAway()) { knockSounded = n; sfx("knock"); }
      }
      if (dark && indoorLv(now) === "off") nightShade(ctx, 0, 0, W, H, dark * 0.45); // (indoors, lamps: less dark)
      // (lit inside: the window's sun on the floor, before the furniture and the creature stand on it)
      else floorLight(ctx, { place: ROOM.place || "room", hour, share: nightShare(hour), lv: indoorLv(now) });
    }

    ctx.save();
    ctx.translate(-cam(), 0); // (outside: everything on the field is drawn where it is on it)
    const sparkle = Math.floor(now / 170) % FX_FRAMES.ready; // the "ready" twinkle over things to collect

    rugTick(now);
    wispShown = Math.max(0, Math.min(1, wispShown + (rug ? -dt : dt) / 0.2));
    const rugOpen = rug ? openness(rug, now, calm()) : 0, onRug = rugOpen ? rugThings(ctx, yget, rug, rugOpen) : []; // (prototype "creature_rug")
    // (the rug lies on the ground: what stands beyond it, and the low things under it, are drawn before it, everything else after)
    const under = (it) => !rugOpen || underRug(rug, it.y, it.low);
    // The room's furniture: what stands behind the creature now, then (after it) what stands in front.
    const feet = feetNow();
    const pieces = inRoom() ? furniture() : [];
    const drawPiece = (d) => {
      if (pieceWidth(d.id)) { drawDecorPiece(ctx, d); return; } // (a piece placed in Decorate: prototype "cottage_decor")
      if (d.id === "dresser") { if (art.dresser) ctx.drawImage(art.dresser, Math.round(d.x - art.dresser.width / 2), d.y - art.dresser.height + 2); return; }
      if (d.id === "trophy_shelf") { // the trophy cabinet: the cornice on as many shelves as it needs, a trophy per badge
        const c = art.trophyCase, sh = shelfOf(game);
        if (!c) return;
        if (BUR) { // (its case is one drawing: the latest eight stand in it, all of them are in the badge case)
          const x0 = Math.round(d.x - c.width / 2), y0 = d.y - c.height + 2;
          ctx.drawImage(c, x0, y0);
          caseTrophies(sh.trophies).forEach((tr, k) => {
            if (art.trophies) ctx.drawImage(art.trophies, tr.frame * TROPHY.w, 0, TROPHY.w, TROPHY.h, x0 + tr.x, y0 + tr.y, TROPHY.w, TROPHY.h);
            if (tr.fresh && art.sparkle && Math.floor(now / 700 + k) % 3 === 0) drawSheet(ctx, art.sparkle, FX_FRAMES.sparkle, sparkle, x0 + tr.x + 3, y0 + tr.y + 2);
          });
          return;
        }
        ctx.save(); ctx.translate(d.x - SHELF_MID, d.y - SHELF.foot); // (moved in Decorate: prototype "cottage_decor")
        ctx.drawImage(c, 0, 0, SHELF.w, SHELF.cornice, sh.x, sh.y, SHELF.w, SHELF.cornice);
        ctx.drawImage(c, 0, sh.src, SHELF.w, c.height - sh.src, sh.x, sh.y + SHELF.cornice, SHELF.w, c.height - sh.src);
        sh.trophies.forEach((tr, k) => {
          if (art.trophies) ctx.drawImage(art.trophies, tr.frame * TROPHY.w, 0, TROPHY.w, TROPHY.h, tr.x, tr.y, TROPHY.w, TROPHY.h);
          // (earned since the badge case was last opened: it twinkles now and then until it is)
          if (tr.fresh && art.sparkle && Math.floor(now / 700 + k) % 3 === 0) drawSheet(ctx, art.sparkle, FX_FRAMES.sparkle, sparkle, tr.x + 3, tr.y + 2);
        });
        ctx.restore();
        return;
      }
      if (d.id === "table") { if (art.table) ctx.drawImage(art.table, Math.round(d.x - art.table.width / 2), d.y - art.table.height + 2); return; }
      if (d.id === "tank") { // the aquarium, its fish swimming (very small)
        if (!art.tank) return;
        const lift = tankLift(); // (on its table: prototype "market")
        if (lift) ctx.drawImage(art.table, Math.round(d.x - art.table.width / 2), d.y - art.table.height + 2);
        const tx = Math.round(d.x - art.tank.width / 2), ty = d.y - lift - art.tank.height + 2;
        ctx.drawImage(art.tank, tx, ty);
        drawTinyFish(ctx, fishingOf(game).tank, TIERS.map((tier) => tier.colour), tx + (BUR ? WATER[0] : 8), ty + (BUR ? WATER[1] : 8), BUR ? WATER[2] : 20, BUR ? WATER[3] : 7, now);
        return;
      }
      if (rolling && rolling.id === d.id) { // the ball, rolling and bouncing to where it was kicked
        const k = Math.min(1, rolling.t), e = 1 - (1 - k) ** 2;
        d = { ...d, x: rolling.from.x + (rolling.to.x - rolling.from.x) * e, y: rolling.from.y + (rolling.to.y - rolling.from.y) * e - Math.abs(Math.sin(k * Math.PI * 2)) * 6 * (1 - k) };
      }
      const img = (decorArt[d.id] = yget((BUR && BURROW_ART[d.id]) || `${d.id}.png`));
      if (img) ctx.drawImage(img, Math.round(d.x - img.width / 2), Math.round(d.y - img.height + 2));
    };
    for (const d of pieces) if (d.y <= feet && under(d)) drawPiece(d);
    const snowing = snowOut() ? snowfall() * ({ simple: 0.75, off: 0.5 }[lightLevel(now)] || 1) : 0; // (thinner on a device too slow for the full lighting)
    if (snowing) snowFlakes(ctx, cam(), 0, W, H, now, { depth: "back", amount: snowing }); // (behind the buildings and everyone)
    const yardItems = outside() ? yardScene(now, sparkle) : [];
    for (const it of yardItems) if ((it.y <= feet || rugOpen) && under(it)) it.draw(); // (what stands behind it on the field)
    if (rugOpen) {
      drawRug(ctx, yget, rug, rugOpen);
      for (const it of [...yardItems.filter((o) => !under(o)), ...pieces.filter((d) => !under(d)).map((d) => ({ y: d.y, draw: () => drawPiece(d) }))].filter((o) => o.y <= feet).sort((p, q) => p.y - q.y)) it.draw();
    }
    const scale = inRoom() ? depthScale(feet) : 1;

    // The goal ring round the creature's feet: its back half behind the creature, its front half in front.
    const cx = look.stage === "egg" ? (inRoom() ? ROOM.egg.x : W / 2) : pet.x;
    const ring = goalRing(game);
    ringShown += (ring.frac - ringShown) * Math.min(1, dt * 3);
    if (Math.abs(ring.frac - ringShown) < 0.002) ringShown = ring.frac;
    const ringPic = ringArt(ringShown, ring.done && ringShown >= 0.999);
    const rx0 = Math.round(cx) - RING.rx - 1;
    const ry0 = feet + RING.dy - RING.ry - 1;
    const k = creatureScale(); // the creature and everything on it (ring, shadow, things worn, bubbles, hearts) at its size
    ctx.save();
    if (k !== 1) { ctx.translate(Math.round(cx), feet); ctx.scale(k, k); ctx.translate(-Math.round(cx), -feet); }
    if (!oneStreak) ctx.drawImage(ringPic.back, rx0, ry0); // (one streak: no goal, so no ring)

    if (look.stage === "egg") {
      // Near hatching it shakes harder and twinkles: something is about to happen.
      const near = game.creature.growth / STAGES[1].from >= 0.85;
      // (prototype first_egg: it rocks about its base, harder and more often as it nears hatching, as on the Creatures page)
      const rocks = !!(firstEgg && firstEgg.active()), held = rocks && firstEgg.holding();
      const lean = !rocks || calm() ? 0 : Math.round((held ? Math.sin(now / 70) * 0.24 : eggLean(game.creature.growth / STAGES[1].from, now / 1000, game.creature.seed)) * 60) / 60;
      const wobble = rocks ? 0 : Math.sin(now / (near ? 90 : 260)) * (pet.mood ? 3 : near ? 2 : 1);
      if (!egg) frameGate.miss(); // (its picture still on its way)
      if (egg) {
        ctx.save();
        ctx.translate(Math.round(cx + wobble), feet);
        if (lean) ctx.rotate(lean);
        ctx.drawImage(egg, -egg.width / 2, -egg.height - Math.round(pet.hop)); // (a dressed egg is bigger: hat and wings)
        // Cracks spread as the egg nears hatching.
        const n = Math.min(2, Math.floor((game.creature.growth / STAGES[1].from) * 4) - 1);
        if (n >= 0 && cracks[n]) ctx.drawImage(cracks[n], -16, -32 - Math.round(pet.hop));
        ctx.restore();
        if (near && art.ready) drawSheet(ctx, art.ready, FX_FRAMES.ready, sparkle, cx, feet - 18);
        pet.head = feet - 34 * k; // (the knock scene's "?" box, over the egg)
      }
    } else {
      // Its frame: flying (taking off and landing too), walking, or still (breathing, now and then a blink;
      // slower asleep).
      const moving = pet.moving;
      const rise = drawingOf(look).anims.rise;
      const turn = strides("pet", look, pet.air > 0 || (rise && pet.stand > 0 && pet.stand < 1) ? null : !!moving, now, (p) => creatureFrame(look, p));
      const pose = turn || (pet.air > 0 ? animAt(look, "fly", pet.walkMs)
        : rise && pet.stand > 0 && pet.stand < 1 ? { anim: "rise", frame: Math.min(rise.frames - 1, Math.floor(pet.stand * rise.frames)), eyes: "open" }
        : moving ? animAt(look, "walk", pet.walkMs)
        : asleep ? animAt(look, "rest", now * 0.6) : animAt(look, "idle", now)); // (its own resting picture when it has one: Kraisorn sits down; else as it stands)
      if (asleep) pose.eyes = "sleepy";
      else if (pet.mood === "happy") pose.eyes = "happy";
      const frame = creatureFrame(look, pose);
      if (!frame) frameGate.miss(); // (its first picture still being put together)
      const sink = pose.anim === "fly" ? Math.round((1 - pet.air) * FLY_UP) : 0; // (its fly frames hold it up: from the ground at take-off)
      const body = pet.x - pet.dir * 3; // the body sits 3px behind the middle of its frame (the head leans forward)
      const shadow = art.shadow_m; // (the creatures are all one size now)
      if (frame && shadow) ctx.drawImage(shadow, Math.round(body - shadow.width / 2), feet - Math.floor(shadow.height / 2)); // stays on the ground through a hop
      if (frame) inTallGrass(pet.x, feet, 24, pet.hop > 0 || pet.air > 0, () => {
        ctx.save();
        ctx.translate(Math.round(pet.x), feet - Math.round(pet.hop) + sink);
        if (pet.dir < 0) ctx.scale(-1, 1);
        if (scale !== 1) ctx.scale(scale, scale); // (smaller at the back of the room)
        const tint = farmOn() && game.creature && game.creature.tint && game.creature.tint.until > Date.now() / 1000 ? game.creature.tint.hue : 0;
        if (tint) ctx.filter = `hue-rotate(${tint}deg)`; // (slice 4: a Berry tart or a Moon jelly, for a day)
        const ground = inCave() ? GROUND_LUM.cave_floor : outside() && !inHall() ? nightLum(GROUND_LUM.grass, nightShare(hour)) : GROUND_LUM.wood_floor;
        drawLiving(ctx, frame, look, now, rim(ground, now)); // (as drawImage(frame, -FRAME / 2, -FRAME), with a colouring's particles)
        ctx.filter = "none";
        ctx.restore();
      });
      // (higher while it stands up to walk; a flight rises by its own reckoning: FLY_UP)
      let top = feet - Math.round(beastHeight(look, pose.anim === "fly" ? null : pose.anim) * scale) - Math.round(pet.hop) - Math.round(pet.air * FLY_UP);
      pet.head = feet - (feet - top) * k; // (the top of its head on the field: the knock scene's "?" box sits there)
      const held = carry && carry.held && decorArt[carry.id];
      if (held) { // carried over its head (slice 2), a little bob with each step
        const s = Math.min(1, 26 / Math.max(held.width, held.height));
        const w = Math.round(held.width * s), hh = Math.round(held.height * s);
        ctx.drawImage(held, Math.round(pet.x - w / 2), Math.round(top - hh + 6 + Math.abs(Math.sin(pet.walkMs / 140)) * 2), w, hh);
        top -= hh - 4;
      }
      const bubble = pet.emoteT > 0 && art[`emote_${pet.emote}`];
      if (bubble) ctx.drawImage(bubble, Math.round(pet.x + pet.dir * 12 - 6), top);
      else if (asleep && art.zzz && Math.floor(now / 900) % 2) ctx.drawImage(art.zzz, Math.round(pet.x + 10), top + 4 - (Math.floor(now / 300) % 3));
      else if (intro) { /* (the knock's scene: nothing over its head but the "?" box) */ }
      else if (say.hidden && isHungry(game.creature)) {
        // Hungry (prototype "hunger"): a thought bubble with its favourite food, bobbing, in place of its hearts.
        const food = wantedFood(game.creature).id;
        foodArt[food] = yget(`icon/${food}.png`);
        const y = top - 24 + Math.round(Math.sin(now / 500));
        const x = Math.round(pet.x + pet.dir * 10 - 11);
        ctx.fillStyle = "#1a1030";
        ctx.fillRect(x - 1, y - 1, 24, 22); ctx.fillRect(x + (pet.dir < 0 ? 15 : 3), y + 21, 5, 4); ctx.fillRect(x + (pet.dir < 0 ? 18 : 1), y + 26, 3, 3);
        ctx.fillStyle = "#fff";
        ctx.fillRect(x, y, 22, 20); ctx.fillRect(x + (pet.dir < 0 ? 16 : 4), y + 21, 3, 2); ctx.fillRect(x + (pet.dir < 0 ? 19 : 2), y + 27, 1, 1);
        if (foodArt[food]) ctx.drawImage(foodArt[food], x + 3, y + 2, 16, 16);
      } else if (say.hidden && art.heart) {
        // Its hearts float over its head, like a mood: filled as far as it has been fed and cared for.
        const n = hearts(game.creature);
        const y = top - 10 + Math.round(Math.sin(now / 600));
        for (let i = 0; i < 5; i++) {
          ctx.globalAlpha = i < n ? 1 : 0.28;
          ctx.drawImage(art.heart, Math.round(pet.x - 22 + i * 9), y);
        }
        ctx.globalAlpha = 1;
      }
    }
    if (!oneStreak) ctx.drawImage(ringPic.front, rx0, ry0);
    ctx.restore();
    for (const d of pieces) if (d.y > feet) drawPiece(d); // (the furniture in front of it)
    decor.tick(); // (prototype "cottage_decor": the Decorate button in the cottage only; the lights after dark, the mode's spots)
    if (inRoom()) decorAfter(ctx, game, now, dark, indoorLv(now) === "off"); // (lit inside: its candles are lights in the light map instead)
    for (const it of yardItems) if (it.y > feet && !(rugOpen && under(it))) it.draw(); // (and on the field)
    for (const it of onRug) it.draw(); // (the things on the rug over everyone and everything: they can always be seen and pressed)
    // Night outside falls on everything on the field alike (the ground, the buildings, the props, the Muffles, the
    // creature), as in the battles; inside the hall the lamps are lit (less dark).
    // With the lighting (prototype "hd_lighting"), outside but not in the hall or the cave (they keep their own light):
    // in place of the night's flat shade, the scene is multiplied by its light map, the time of day's colour plus the
    // light of every lamp, lantern and lit window (nightLights, asked for them without drawing).
    const lv = outside() && !inHall() && !inCave() && !underSheet ? lightLevel(now) : "off";
    const ilv = indoorLv(now);
    litNow = lv !== "off" || ilv !== "off";
    watched = litNow || (canUp && ((outside() && !inHall() && !inCave()) || (ilv === "off" && (inRoom() || inHall()) && feature("indoor_lighting"))));
    const lights = []; // (the lamps and lit windows: for the light map, and on a rainy night for the drops near them)
    if (dark && outside() && !inHall() && !inCave() && (lv !== "off" || rainy() || snowing)) {
      lightHook.collect = lights;
      const ga = ctx.globalAlpha;
      ctx.globalAlpha = 0; // (anything nightLights draws itself, the lighthouse's beam, stays unseen this time)
      try { nightLights(dark); } finally { lightHook.collect = null; ctx.globalAlpha = ga; }
    }
    if (dark && rugOpen) for (const g of rug.things) lights.push([g.x, g.y - 8, 52, 0.55 * rugOpen * Math.min(1, dark * 2), rug.rect.y + rug.rect.h, [255, 232, 196]]); // (the rug is easy to see at night, the village round it dark)
    if (lv !== "off") {
      lightMap(ctx, { w: W, h: H, cam: cam(), hour, lights, share: nightShare(hour), rain: rainy(), now, calm: calm(), lv, leafMode: snowing ? "none" : "strip" }); // (no leaves in winter to cast shadows)
    } else if (ilv !== "off") indoorLight(ctx, { place: inRoom() ? ROOM.place || "room" : "hall", w: W, h: H, hour, share: nightShare(hour), now, calm: calm(), lv: ilv, champion: inHall() && championOn(),
      extra: inRoom() ? decorLights(game, now, calm()) : [] }); // (prototype "cottage_decor": the candles and the chandelier put up)
    else if (dark && outside() && !inCave()) nightShade(ctx, cam(), 0, W, H, inHall() ? dark * 0.45 : dark);
    if (outside() && !inHall() && !inCave() && rainy()) { // the rain: a grey sky over the whole scene, as the night is (every building, prop,
      // Muffle and the creature alike: the owner, "the shading of the day night or weather cycles dont seem to effect the
      // new assets"), then the drops over it all
      rainShade(ctx, cam(), 0, W, H);
    }
    if (dark && outside() && !inHall() && !inCave()) {
      lightHook.halo = lv !== "off"; // (with the lighting: as halos over the lit scene)
      try {
        nightLights(dark); // (then the lights on top, so they stay bright)
      } finally { lightHook.halo = false; }
    }
    if (outside() && !inHall() && !inCave() && rainy() && art.rain) rainDrops(ctx, art.rain, cam(), 0, W, H, now, { surface: rainSurface, lights, dark: nightShare(hour) }); // (still with "reduce motion")
    if (snowing) snowFlakes(ctx, cam(), 0, W, H, now, { amount: snowing, lights, dark: nightShare(hour) }); // (over it all, after the night's shade)
    else if (outside() && !inHall() && !inCave() && farmOn()) { ctx.save(); ctx.translate(cam(), 0); seasonOverlay(now); ctx.restore(); } // (prototype "farm")
    if (inYard() && festOn()) festivalOverlay(ctx, { img: yimg, cam: cam(), w: W, h: H, dark, t: now, fall: !snowing }); // (the festival's snow or petals, its fireworks after dark)
    if (inCave()) caveLight(ctx, { now, w: W, h: H, known: glyphHere().known || 0, tablets: glyphHere().tablets, minis: glyphHere().mini || [] }); // (always dark in there: its own light)
    if (inCave() && awakeOn()) awakenLight(ctx, now); // (the glyph awake: its ring's light, the cave brighter)
    if (lv !== "off") lightFinish(ctx, { hour, share: nightShare(hour), cam: cam(), now, calm: calm(), rain: rainy() || !!snowing, lv }); // (rays, glow, the lens, dust, fireflies)
    if (dark && onRug.length) for (const it of onRug) it.draw(); // (its things once more over the night: as bright as by day)
    if (fogOn()) { const fp = fogPlace(view); const fs = fp ? fogHere(fp) : 0; if (fs > 0) fogScene(ctx, { img: yimg, place: fp, strength: fs, now }); } // (last: over the night and the lights)
    if (lanternNight()) { // (Lantern soup: the glow around it; no Muffle comes over by itself, the owner, 2026-11-29: "remove it")
      const g2 = ctx.createRadialGradient(Math.round(pet.x), feet - 10, 2, Math.round(pet.x), feet - 10, 34);
      g2.addColorStop(0, "rgba(255, 214, 120, 0.45)"); g2.addColorStop(1, "rgba(255, 214, 120, 0)");
      ctx.fillStyle = g2; ctx.fillRect(Math.round(pet.x) - 34, feet - 44, 68, 68);
    }
    if (!oneStreak && ring.done && art.ready && ringShown >= 0.999 && Math.floor(now / 2400) % 3 === 0) drawSheet(ctx, art.ready, FX_FRAMES.ready, sparkle, cx, feet + 2);
    // (the ring's "4 / 10 min" is a chip in the bar below the window, beside the level: nothing in the scene under
    // its feet takes a tap; the owner, "the 0/10 min thing under my creature ... I accidentally click on it all the time")

    if (!say.hidden) placeSay(look);
    if (!acts.hidden && !rug) placeActs(); // (the boxes stay beside it: prototype "dress_feed")
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i];
      f.t += dt;
      if (f.t > 1.1) { floats.splice(i, 1); continue; }
      ctx.globalAlpha = Math.max(0, 1 - f.t);
      if (f.img) { const w = f.img.width > 16 ? 16 : f.img.width, k = w / f.img.width; ctx.drawImage(f.img, Math.round(f.x + Math.sin(f.t * 8 + i) * 3), Math.round(f.y - f.t * 26), w, f.img.height * k); }
      ctx.globalAlpha = 1;
    }
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.t += dt;
      const n = FX_FRAMES[b.id];
      if (b.t * 14 >= n) { bursts.splice(i, 1); continue; }
      drawSheet(ctx, art[b.id], n, b.t * 14, b.x, b.y);
    }
    // Something earned while a sheet or a battle covered the card flies in once it is gone.
    ctx.restore();
    if (inRoom() && decorArtWaiting()) frameGate.miss(); // (the cottage's new floor, wall or pieces still on their way)
    const whole = frameGate.end(now);
    if (!whole || view !== watchedView) { watchedView = view; lightWatch.rest(); } // (a place opening or loading: not judged on those frames)
    if (whole && !warmed) { // shown whole: now fetch ahead what the other places are made of
      warmed = true;
      setTimeout(() => {
        if (disposed) return;
        let moves = []; // (and the creature's own other moves: its walk, its wing beat)
        try { const me = drawingOf(describe(game.creature)); moves = Object.keys(me.anims || {}).filter((n) => n !== "cell").map((n) => `${me.dir}${n}.png`); } catch { /* none to add */ }
        warmArt([...moves, ...placesArt(), ...learntArt(), ...(rugOn() ? RUG_ART : [])]);
        // (the web app: its service worker keeps a copy of every picture of this build, webapp/sw.js "keep-art")
        try { navigator.serviceWorker.controller.postMessage({ tamkeen: "keep-art" }); } catch { /* no service worker here */ }
      }, 500);
    }
    if (inHall() && championOn() && !rug) placeChampion(canvas, W, H); else hideChampion(canvas); // (the champion's name plate; it would lie over the words on the creature's rug)
    if (pending && (pendingT -= dt) < 0) { pendingT = 0.5; if (!document.querySelector(OVERLAYS)) settle(); }
  }

  // Animation frames pause in a hidden window, so a slow timer keeps the scene honest there.
  function loop(ts) {
    if (disposed) return;
    if (!el.isConnected && seen) { dispose(); return; } // the page was left
    seen = seen || el.isConnected;
    const now = performance.now();
    // The next frame is booked first: a frame that fails to draw is skipped, and the scene carries on
    // (it used to stop for good: the Home card looked frozen). The first failure is logged, for finding it.
    raf = requestAnimationFrame(loop);
    if (ts != null) { if (ts - lastTs < FRAME_MIN_MS) return; lastTs = ts; } // (60 a second at most: a 120 Hz screen draws every other frame; by the screen's own frame times, so a late frame on a 60 Hz one is never skipped)
    drew();
    // Hidden under a sheet over the whole window (the pond, the farm, a live battle), it was drawn, lit, every frame as
    // well as the sheet's own scene: now twice a second, enough to keep it going.
    const under = covered();
    if (under && now - last0 < 500) return;
    underSheet = under;
    try {
      const t0 = performance.now();
      tick(Math.min(0.1, (now - last0) / 1000), now);
      // (the lighting: too slow for a while, drawing busily, steps down a level; room to spare steps back up)
      if (under) lightWatch.rest();
      else if (watched && lightWatch.add(now - last0, performance.now() - t0)) { stepDown(); lightLvAt = -1e9; }
    }
    catch (err) { if (!loopFailed) { loopFailed = true; console.error("Habitat frame failed:", err); } }
    last0 = now;
  }
  let loopFailed = false;
  // (when the frames have stopped, for whatever reason, not when the page says it is hidden: a phone that said "hidden"
  // and never "shown" again had this tick as well as every frame, game/away.js)
  timer = setInterval(() => { const now = performance.now(); if (now - last0 > 900) { tick(0.1, now); last0 = now; } }, 1000);
  const gardenTimer = setInterval(gardenBeat, 5000);

  function cheer(kind) {
    pet.mood = "happy";
    pet.moodT = kind === "jackpot" ? 3 : 1.4;
    const y = feetNow() - (isEgg() ? 36 : 50);
    const x = isEgg() ? (inRoom() ? ROOM.egg.x : W / 2) : pet.x;
    const img = kind === "pet" ? art.heart : art.star;
    for (let i = 0; i < (kind === "jackpot" ? 6 : 3); i++) floats.push({ img, x: x - 12 + Math.random() * 24, y: y + Math.random() * 10, t: -i * 0.12 });
    if (kind === "jackpot") bursts.push({ id: "burst_jackpot", x, y: y + 16, t: 0 });
    emote({ pet: "love", jackpot: "love", lucky: "music", surprise: "question" }[kind]);
  }

  // ----- tapping the scene -----
  let claiming = false;
  async function openGift(gift, x) {
    if (claiming) return;
    claiming = true;
    try {
      const got = await social.claimGift(gift.id);
      const message = receiveGift(game, got && got.kind, got && got.payload);
      online.gifts = online.gifts.filter((g) => g !== gift);
      saveGame();
      sfx("jackpot");
      bursts.push({ id: "burst_lucky", x, y: baseY("thing", x) - 10, t: 0 });
      // What came out flies to where it is kept: an egg to Creatures, a thing to wear to the Shop's My things.
      fly(got && got.kind === "egg" ? "egg" : "gift", toScreen(x, baseY("thing", x) - 8), $(got && got.kind === "egg" ? "#g-creatures .px-icon" : "#g-shop .px-icon"));
      toast(t("From {0}: {1}", gift.from, t(message))).prepend(h(icon("gift")), " "); // (what came out, in the reader's language too)
      paintHud();
    } catch (err) {
      toast(err.message, { error: true });
    } finally { claiming = false; }
  }
  function hatchAway(th) {
    const c = game.roster[th.index];
    if (!c) return;
    delete c.hatchedAway;
    saveGame();
    sfx("jackpot");
    bursts.push({ id: "hatch", x: th.x, y: baseY("thing", th.x) - 16, t: 0 });
    fly("nav_roster", toScreen(th.x, baseY("thing", th.x) - 16), $("#g-creatures .px-icon"));
    toast(t("It hatched! Bring it out on the Creatures page.")).prepend(h(icon("egg")), " ");
    paintHud();
  }
  /** Aboard the steam boat (prototype "boat"): off it steams to the pond it last fished by boat (else the first one
   * open), and the pond opens with the boat coming in. */
  function openBoat() {
    const to = boatPond(fishingOf(game).pond, (id) => pondNeed(game, id).open, PONDS);
    openPond({ pond: to || undefined, arrive: !!to, changed: () => paintHud(), sheet: go });
  }
  /** The creature uses something it has walked to (slice 4). Nothing here pays anything: it is for fun and for
   * looking after it (the owner's rules: no money, no battle strength, no pay for tapping). */
  function useThing(what) {
    if (what.startsWith("spot:")) { useSpot(what.slice(5)); return; }
    if (what === "barn") { sfx("tick"); openBarn(); return; }
    if (what === "shrine") { sfx("tick"); openShrine(); return; }
    if (what === "seeds") { sfx("tick"); openSeedStand({ changed: () => paintHud() }); return; }
    if (what === "farmgate") { sfx("tick"); goThrough("farm"); return; }
    if (what === "yardgate") { sfx("tick"); goThrough("yard"); return; }
    if (what === "champion") { sfx("tick"); openChampion(); return; }
    if (what === "trophy") { sfx("tick"); openTrophy(); return; }
    if (what === "boat") { sfx("tick"); openBoat(); return; }
    if (what === "trail" || what === "trailout") { sfx("tick"); goThrough("trail"); return; } // (up the path north; out of the cave)
    if (what === "village") { sfx("tick"); goThrough("yard"); return; }
    if (what === "cave") { sfx("tick"); goThrough("cave"); return; }
    if (what === "overlook") { sfx("tick"); goThrough("overlook"); return; } // (up the North Road's steps)
    if (what === "overlookout") { sfx("tick"); goThrough("trail"); return; }
    if (what === "story") { sfx("tick"); tellStory(); return; }
    if (what === "telescope") { sfx("tick"); toast(t("Through the telescope: the sea, a boat far out, and the village's roofs below.")); return; }
    if (what === "hut") { sfx("tick"); toast(t("The elder's hut. In the evenings he's down at the Story Circle by your cottage.")); return; }
    if (what === "overlookstone") { sfx("tick"); const c = chapterById("north"); toast(t("This stone lit when you knew {0} of the 3,000 words: {1}.", c.at.toLocaleString(), t(c.name))); return; } // (its chapter's own count: glyph.js)
    if (what === "cove") { sfx("tick"); goThrough("cove"); return; } // (down the path south)
    if (what === "coveout") { sfx("tick"); goThrough("yard"); return; } // (back up to the village)
    if (what === "covegate") { leaveByGate(); return; } // (out through the village gate: an Adventure run)
    if (what === "covestall") { sfx("tick"); go("fishdex"); return; } // (the cove's fish stall: your own Fishdex, never a shop)
    if (what === "lighthouse") { sfx("tick"); const at = chapterById("lighthouse").at.toLocaleString(); toast(lighthouseOn() ? t("The lighthouse lit when you knew {0} of the 3,000 words: The Lantern Tower.", at) : t("The lighthouse lights when you know {0} of the 3,000 words.", at)); return; }
    if (what === "glyph") { openGlyph(); return; }
    if (what.startsWith("tablet")) { openWall(Number(what.slice(6)) || 0); return; }
    if (what === "register") { // at the hall's counter: the custodian says something, and the gym register opens
      const c = folk.find((f) => f.id === "custodian");
      if (c) muffleSpeak(c);
      sfx("tick");
      setTimeout(() => import("./gyms-ui.js").then((m) => m.openGyms()).catch(() => {}), 700);
      return;
    }
    const thing = furniture().find((d) => d.id.replace(/^decor\//, "") === what);
    if (what === "bed" && thing) { // a nap on its bed: lies on it, eyes shut, for a while (a tap or a walk wakes it)
      pet.x = thing.x; pet.y = thing.y + 1;
      pet.napUntil = performance.now() + 20000;
      emote("sleepy", 2);
    } else if (what === "food_bowl") { // a meal from its bowl: its best food (its favourite first), as Supplies feeds it
      const why = feedBest(game, game.creature);
      if (why) { toast(t(why)); emote("question", 1.6); return; }
      saveGame();
      paintHud();
      cheer("pet");
      emote("love", 2);
    } else if (what === "toy_ball" && thing) { // a kick: the ball rolls off somewhere, and it runs after it
      const r = ROOM.walk;
      const to = clampToFloor({ x: thing.x + (Math.random() < 0.5 ? -1 : 1) * (50 + Math.random() * 50), y: r.y0 + 6 + Math.random() * (r.y1 - r.y0 - 12) });
      rolling = { id: thing.id, from: { x: thing.x, y: thing.y }, to, t: 0 };
      setSpot(game, thing.id, to);
      saveGame();
      sfx("tick");
      pet.mood = "happy"; pet.moodT = 3;
      setTimeout(() => { if (!disposed && inRoom()) walkTo({ x: to.x + 14, y: to.y }); }, 650);
    } else if (what === "dresser") { // it opens a drawer: My things (prototype "market")
      emote("idea", 1);
      setTimeout(() => { if (!disposed) { if (dressFeedOn()) dressSheet(); else go("mine"); } }, 500); // (prototype "dress_feed": the Dress up sheet)
    } else if (what === "tank") { // it watches the fish a moment, then your basket opens
      emote("love", 1.2);
      setTimeout(() => { if (!disposed) go("basket"); }, 700);
    } else if (what === "mail") { // a friend's gift from the mailbox, or nothing today
      const gift = things.find((it) => it.kind === "gift");
      if (gift) openGift(gift.gift, MAILBOX.x); else { toast(t("No mail today.")); emote("question", 1.4); }
    } else if (what === "shelf") { // it looks up at its trophies, then the badge case opens (prototype "trophy_shelf")
      emote("love", 1);
      setTimeout(() => { if (!disposed) go("badges"); }, 600);
    }
  }
  /** What a station in the village opens (yard.js STATIONS): a page of the game sheet, the pond, the gyms, the tavern. */
  function openStation(st) {
    sfx("tick");
    // (prototype "market": the market's stalls open their own stall of the Market sheet)
    const stallOf = { cloth: "tailor", bread: "baker", flowers: "florist", fruit: "grocer" }[st.id];
    if (feature("market") && stallOf) { marketStall(stallOf); go("market"); return; }
    if (st.opens === "pond") openPond({ ...(boatOn() ? { pond: HOME_POND } : {}), changed: () => paintHud(), sheet: go }); // (with the boat, the chair is Lantern bay's)
    else if (st.opens === "garden" && farmOn()) openFruitStall({ changed: () => paintHud() }); // (slice 4: selling harvests)
    else if (st.opens === "gyms" && roomOn()) goThrough("hall"); // (in through its door: the custodian keeps the register)
    else if (st.opens === "gyms") import("./gyms-ui.js").then((m) => m.openGyms()).catch(() => {});
    else if (st.opens === "tavern") {
      const tav = document.querySelector("#home-tavern");
      if (tav && tav.childElementCount) tav.scrollIntoView({ behavior: "smooth", block: "center" }); // (the guild tavern, on Home)
      else location.hash = "#/friends"; // (no guild yet: the Guilds page, where one is joined)
    } else go(st.opens);
  }
/** What stands on the farm besides the field and the buildings (slice 5): [[id, {x, y, i}]]: the upgrades once built
   * ("windmill", "compost", "scarecrow", the earned "sprinkler"), the decorations ("decor:<id>"). */
  function farmStanding() {
    const out = [];
    for (const id of ["windmill", "compost", "scarecrow"]) if (upLevel(game, id)) out.push([id, UPGRADE_AT[id]]);
    if (sprinklerOn(game)) out.push(["sprinkler", sprinklerAt(...fieldSize(game))]);
    for (const d of decorOn(game)) out.push([`decor:${d.id}`, { x: d.x, y: d.y, i: d.i }]);
    return out;
  }
  const decorPic = (id) => { const d = decorById(id); return d && yimg(d.art || PROPS[d.prop].art); };
  let moving = null; // a building being moved on the farm (its slot), until a tap says where it stands
  const onMove = (e) => {
    if (!farmOn() || !e.detail) return;
    if (!inFarm()) teleportTo("farm");
    moving = Number.isInteger(e.detail.decor) ? { decor: e.detail.decor } : e.detail.i;
    toast(t("Tap where it should stand on your farm."));
  };
  window.addEventListener("tamkeen-farm-move", onMove);
  /** Out through the village gate (prototype "adventure"): its leaves swing open, "Leaving the cove", and the run
   * starts (adventure-ui.js startAdventure: a new run, or the saved one carried on). An egg can't go: it says so. */
  function leaveByGate() {
    if (isEgg()) { toast(t("Hatch a creature first: it walks the run.")); return; }
    if (gateOpened != null) return; // (already going)
    sfx("tick");
    gateOpened = performance.now();
    pet.path = []; pet.after = null;
    toast(t("Leaving the cove"));
    const back = () => { gateOpened = null; };
    Promise.all([loadWords(game), import("./adventure-ui.js"), new Promise((r) => setTimeout(r, calm() ? 200 : 900))])
      .then(([vocab, adv]) => adv.startAdventure(vocab, { resume: !!adv.savedRun(game) }))
      .catch(() => {})
      .finally(() => setTimeout(back, 1500)); // (the gate shuts behind it once the run's screen is up)
  }
  /** "Walk to the gate" on the Battle sheet (battle-ui.js): to the cove's gate, and out. An egg can't walk a run: it
   * stays where it is, told so (as "New run" tells it). */
  const onGoGate = (e) => {
    if (!gateOn() || !e.detail) return;
    if (eggLocked()) { e.detail.handled = true; hatchFirst(); return; } // (prototype first_egg)
    e.detail.handled = true;
    if (isEgg()) { toast(t("Hatch a creature first: it walks the run.")); return; }
    if (!inCove()) goThrough("cove");
    walkTo(GATE.spot, "use:covegate");
  };
  window.addEventListener("tamkeen-go-gate", onGoGate);
  /** The farm's field: each spot tilled (dark once watered today), its plant at its stage (wilted when a day was
   * missed), a drop over a thirsty one, a twinkle over a ripe one; the seed stand and the gate back. */
  function farmScene(out, now, sparkle) {
    const soil = yimg("farm/soil.png"), crops = yimg("farm/crops.png");
    // One twinkle at a time over the farm, taking turns slowly (the owner, 2026-11-28: "I feel like there's way too much
    // sparkling happening here with all the plants"): a ripe crop, or a building with glow waiting, plays the "ready"
    // twinkle once, then about 2 s of quiet, then the next one does. Nothing ready: nothing twinkles. (A harvest's burst,
    // feedback for a tap, is left as it is.)
    const auto = automated(game);
    const spots = fieldSpots(game);
    const due = [...spots.filter((sp) => { const st = plantState(game, sp.key); return st && st.ripe; }).map((sp) => sp.key),
      ...buildingsOn(game).filter((b) => { const p = garden(game).plots[b.i]; return !auto && p && p.stored >= 1; }).map((b) => `b${b.i}`)];
    const phase = now % TWINKLE_EVERY;
    const twinkling = due.length && phase < TWINKLE_MS ? due[Math.floor(now / TWINKLE_EVERY) % due.length] : null;
    const tFrame = Math.floor(phase / 170) % FX_FRAMES.ready;
    for (const sp of spots) {
      const at = spotXY(sp.c, sp.r);
      const st = plantState(game, sp.key);
      if (soil) out.push({ y: at.y - 9, draw: () => {
        ctx.drawImage(soil, st && st.watered ? 16 : 0, 0, 16, 16, at.x - 8, at.y - 8, 16, 16);
        if (spotFlash && spotFlash.key === sp.key && performance.now() < spotFlash.until) { // (just tapped: outlined)
          ctx.fillStyle = "#fff8d0";
          ctx.fillRect(at.x - 8, at.y - 8, 16, 1); ctx.fillRect(at.x - 8, at.y + 7, 16, 1);
          ctx.fillRect(at.x - 8, at.y - 8, 1, 16); ctx.fillRect(at.x + 7, at.y - 8, 1, 16);
        }
      } });
      if (underGlass(game, sp.key)) { const gl = yimg("farm/glass.png"); if (gl) out.push({ y: at.y + 6, draw: () => ctx.drawImage(gl, at.x - 8, at.y - 16) }); } // (slice 5: the greenhouse)
      if (!st || !crops) continue;
      const row = CROPS.indexOf(st.crop);
      const frame = cropCol(st.wilted ? WILTED : st.stage);
      out.push({ y: at.y + 5, draw: () => {
        if (st.resting) ctx.globalAlpha = 0.6;
        ctx.drawImage(crops, frame * 16, row * 24, 16, 24, at.x - 8, at.y + 5 - 21, 16, 24);
        ctx.globalAlpha = 1;
        if (st.ripe && art.ready && twinkling === sp.key) drawSheet(ctx, art.ready, FX_FRAMES.ready, tFrame, at.x, at.y - 8);
        if (st.thirsty) { // a drop of water over it, bobbing: it wants its word today
          const by = at.y - 20 + Math.round(Math.sin(now / 260 + sp.c + sp.r) * 1.5);
          ctx.fillStyle = "#1e2a44";
          ctx.fillRect(at.x - 2, by - 1, 5, 6); ctx.fillRect(at.x - 1, by - 3, 3, 2);
          ctx.fillStyle = "#4a9ae8";
          ctx.fillRect(at.x - 1, by, 3, 4); ctx.fillRect(at.x, by - 2, 1, 2);
          ctx.fillStyle = "#c8e8ff"; ctx.fillRect(at.x - 1, by, 1, 1);
        }
      } });
    }
    // the garden's buildings where they stand (slice 2): glow waiting glows (and twinkles in its turn); bees round the hive
    for (const b of buildingsOn(game)) {
      const a = structureArt(b.id, b.tier);
      const img = yimg(a.file);
      if (!img) continue;
      const p = garden(game).plots[b.i];
      const x = Math.round(b.x - img.width / 2), y = b.y - img.height + 3;
      out.push({ y: b.y, draw: () => {
        if (moving === b.i) ctx.globalAlpha = 0.55 + 0.25 * Math.sin(now / 160);
        ctx.drawImage(img, x, y);
        ctx.globalAlpha = 1;
        if (!auto && p && p.stored >= 1) {
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          ctx.globalAlpha = 0.22 + 0.16 * Math.sin(now / 320 + b.i);
          ctx.drawImage(img, x, y);
          ctx.restore();
          if (art.ready && twinkling === `b${b.i}`) drawSheet(ctx, art.ready, FX_FRAMES.ready, tFrame, b.x, y + img.height / 2);
          if (art.glowIcon) ctx.drawImage(art.glowIcon, b.x - 8, y - 14 + Math.round(Math.sin(now / 300 + b.i) * 2), 16, 16);
        }
        if (b.kind === "hive") { // a bee for each word saved today (three a tier at most), buzzing round it
          const n = beesToday(game);
          for (let k = 0; k < n; k++) {
            const a2 = now / (420 + k * 37) + k * 2.1;
            const bx = Math.round(b.x + Math.cos(a2) * (10 + (k % 3) * 5)), by = Math.round(y + 8 + Math.sin(a2 * 1.7) * 6 - (k % 2) * 4);
            ctx.fillStyle = "#2a1a0a"; ctx.fillRect(bx - 1, by, 3, 2);
            ctx.fillStyle = "#ffd24a"; ctx.fillRect(bx, by, 1, 2);
            ctx.fillStyle = "rgba(232, 244, 255, 0.9)"; ctx.fillRect(bx, by - 1, 1, 1);
          }
        }
      } });
    }
    // the upgrades, once built (slice 5), and the decorations (just for looks)
    for (const [id, at] of farmStanding()) {
      const pic = id.startsWith("decor:") ? decorPic(id.slice(6)) : id === "scarecrow" ? yimg(PROPS.scarecrow.art) : yimg(`farm/${id}.png`);
      if (!pic) continue;
      out.push({ y: at.y, draw: () => {
        if (moving && moving.decor === at.i && id.startsWith("decor:")) ctx.globalAlpha = 0.55 + 0.25 * Math.sin(now / 160);
        ctx.drawImage(pic, Math.round(at.x - pic.width / 2), Math.round(at.y - pic.height + 2));
        ctx.globalAlpha = 1;
        if (id === "sprinkler" && Math.floor(now / 900) % 3 === 0) { // its fan of drops, now and then
          ctx.fillStyle = "#8ac8f0";
          for (let k = 0; k < 6; k++) ctx.fillRect(Math.round(at.x + Math.cos(k + now / 300) * 10), Math.round(at.y - 18 + Math.sin(k * 2) * 4), 1, 2);
        }
      } });
    }
    const stand = yimg("farm/seedstand.png");
    if (stand) out.push({ y: SEED_STAND.y, draw: () => ctx.drawImage(stand, SEED_STAND.x - 16, SEED_STAND.y - stand.height + 2) });
    const gate = yimg("farm/gate.png");
    if (gate) out.push({ y: FARM_GATE.y, draw: () => { // (the same gate, facing the farm, in its fence line's gap at the path)
      ctx.save(); ctx.translate(FARM_W, 0); ctx.scale(-1, 1); ctx.drawImage(gate, 0, (FARM_GATE.y - 12) - 24); ctx.restore();
    } });
  }
  /** The season, shown outside (the owner: the village's look follows the season): blossom drifting in spring, a
   * few bright motes in summer, falling leaves in autumn, snow (and a paler ground) in winter. */
  /** Lantern soup tonight (slice 4): a warm glow round the creature outside after dark. */
  const lanternNight = () => farmOn() && outside() && !inHall() && buffsOf(game).lantern === dayKey() && (new Date().getHours() >= 18 || new Date().getHours() < 6);
  function seasonOverlay(now) {
    const season = seasonOf();
    if (season === "winter") { ctx.fillStyle = "rgba(235, 242, 255, 0.16)"; ctx.fillRect(0, 0, W, H); }
    const look = { spring: [18, ["#ffc8dc", "#ffe0ea", "#f8a8c8"], 0.6], summer: [7, ["#fff4b0", "#ffe680"], 0.25],
      autumn: [16, ["#e8782a", "#c8501a", "#f0a838"], 0.8], winter: [30, ["#ffffff", "#e8f0ff"], 0.5] }[season];
    const [n, colours, sway] = look;
    // (a rainy day brings the leaves, petals and flakes down: no drifting specks over the rain, the owner, 2026-11-30, of
    // the rain's "stray orange specks"; after dark they dim with the night instead of glowing over it)
    if (rainy()) return;
    ctx.globalAlpha = 1 - nightShare(hourOf()) * 0.65;
    for (let i = 0; i < n; i++) {
      const speed = 9 + (i * 7) % 11;
      const y = ((now / 1000) * speed + i * 37) % (H + 10) - 5;
      const x = ((i * 61 + Math.sin(now / 900 + i) * 12 * sway + (now / 1000) * (season === "autumn" ? 6 : 2)) % (W + 10) + W + 10) % (W + 10) - 5;
      ctx.fillStyle = colours[i % colours.length];
      ctx.fillRect(Math.round(x), Math.round(y), season === "summer" ? 1 : 2, season === "autumn" ? 1 : 2);
      if (season === "autumn") ctx.fillRect(Math.round(x) + 1, Math.round(y) + 1, 1, 1);
    }
    ctx.globalAlpha = 1;
  }
  /** A spot of the field tapped (the creature has walked there): plant, water, harvest, or how it is doing. */
  let spotFlash = null; // {key, until}: the spot just tapped, outlined for a moment
  /** A field spot tapped: it lights up, its card opens now, and the creature (not an egg) walks over to it. */
  function tapSpot(c, r) {
    const key = `${c},${r}`, at = spotXY(c, r);
    spotFlash = { key, until: performance.now() + 420 };
    sfx("tick");
    if (!isEgg() && Math.hypot(pet.x - at.x, pet.y - (at.y + 2)) > 14) walkTo({ x: at.x, y: at.y + 2 });
    useSpot(key);
  }
  async function useSpot(key) {
    const st = plantState(game, key);
    const at = (() => { const [c, r] = key.split(",").map(Number); return spotXY(c, r); })();
    if (!st) { pickSeed(key, { changed: () => paintHud(), planted: () => emote("idea", 1.2) }); return; }
    if (st.ripe) { reap(key, at); return; }
    // a growing (or resting) plant: its card, how far it has grown, Water and Dig up (each asks a word)
    plantCard(key, {
      water: st.growing ? async () => {
        const r = await askToWater(key);
        if (!r) return;
        bursts.push({ id: "sparkle", x: at.x, y: at.y - 6, t: 0 });
        if (r.revived) toast(t("It perked up again."));
        if (r.ripe) { emote("love", 1.5); toast(t("Ripe! Tap it to harvest.")); }
      } : null,
      dig: async () => { const r = await askToDig(key); if (r) paintHud(); },
      harvest: () => reap(key, at),
    });
  }
  function reap(key, at) {
    const got = harvestPlant(game, key);
    if (typeof got === "string") { toast(t(got), { error: true }); return; }
    saveGame();
    sfx(got.tier >= 3 ? "lucky" : "common");
    emote("love", 1.2);
    bursts.push({ id: "sparkle", x: at.x, y: at.y - 6, t: 0 });
    toast(harvestLine(got));
  }
  /** The decoration at a point in the room or the yard (the front one first), or null. */
  function decorAt(x, y) {
    const list = inRoom() ? furniture() : inYard() ? yardDecor() : [];
    const hit = list.filter((d) => {
      const img = decorArt[d.id];
      if (!img) return false;
      return Math.abs(x - d.x) <= img.width * 0.35 && y <= d.y + 2 && y >= d.y - img.height * 0.9; // (squarely on it)
    });
    return hit.sort((a, b) => b.y - a.y)[0] || null;
  }
  /** A decoration's little menu: Move it (tap where, and the creature carries it there) or Put away (My things). */
  function decorMenu(d) {
    const it = itemById(d.id);
    const name = (it && it.name) || "Decoration";
    const box = openModal({ title: t(name), cls: "decor-menu" });
    const body = h(`<div class="decor-menu-body"><p></p><div class="confirm-buttons"></div></div>`);
    body.querySelector("p").textContent = isEgg() ? t("Tap where it should go.") : t("Tap where it should go, and your creature carries it there.");
    const row = body.querySelector(".confirm-buttons");
    const button = (word, primary, run) => {
      const b = h(`<button type="button" class="${primary ? "primary" : "ghost"}"></button>`);
      b.textContent = word;
      b.onclick = () => { box.close(); run(); };
      row.append(b);
    };
    button(t("Put away"), false, () => { putAway(game, d.id); saveGame(); toast(t("{0} is back in My things.", t(name))); });
    const use = { bed: "Nap", food_bowl: "Eat", toy_ball: "Play" }[d.id.replace(/^decor\//, "")];
    button(t("Move it"), !use, () => { carry = { id: d.id, to: null, held: false, auto: false }; toast(t("Tap where it should go.")); });
    if (use && !isEgg()) button(t(use), true, () => walkTo({ x: d.x, y: d.y }, `use:${d.id.replace(/^decor\//, "")}`));
    box.body.replaceChildren(body);
  }
  // Pressed rather than tapped (Enter or Space on the keyboard, A on a game controller, which come with no
  // place on the picture): the creature itself is tapped.
  canvas.addEventListener("keydown", (e) => {
    // (a real keyboard's keys are the document's, below: W A S D and the arrows held, E or Enter)
    if (e.isTrusted && (KEY_DIR[e.code] || e.code === "KeyE" || e.key === "Enter")) return;
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); canvas.click(); return; }
    // Arrow keys sent by a game controller's stick or pad walk it a step at a time.
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!step || !roomOn() || isEgg()) return;
    e.preventDefault();
    if (inRoom()) walkTo(clampToFloor({ x: pet.x + step[0] * 26, y: pet.y + step[1] * 12 }));
    else if (!edgeExit(step[0], step[1])) walkTo(clampToFloor({ x: pet.x + step[0] * 26, y: pet.y + step[1] * 14 }, walkArea()));
  });
  /** On past the edge of a scene the way it is walking (a key held, a step): through to the next one. True if it went. */
  function edgeExit(sx, sy) {
    if (inYard() && farmOn() && sx < 0 && pet.x < FARM_EDGE + 26) walkTo(FARM_DOOR, "use:farmgate"); // (on past the left edge: the farm)
    else if (inFarm() && sx > 0 && pet.x > FARM_WALK.x1 + 8 - FARM_EDGE - 26) walkTo(FARM_IN, "use:yardgate"); // (on past the right: the yard)
    else if (inYard() && trailOn() && sy < 0 && pet.y < 40 && Math.abs(pet.x - NORTH_TOP.x) < 14) walkTo(NORTH_TOP, "use:trail"); // (on up the path north: the trail)
    else if (inTrail() && sy > 0 && pet.y > H - 24 && Math.abs(pet.x - TRAIL_IN.x) < 20) walkTo(TRAIL_IN, "use:village"); // (back down: the village)
    else if (inTrail() && sy < 0 && pet.y < MOUTH_SPOT.y + 16 && Math.abs(pet.x - MOUTH_SPOT.x) < 20) walkTo(MOUTH_SPOT, "use:cave"); // (into the cave)
    else if (inCave() && sy > 0 && pet.y > H - 24 && Math.abs(pet.x - CAVE_IN.x) < 28) walkTo(CAVE_IN, "use:trailout"); // (out of the cave)
    else if (inTrail() && northOn() && sy < 0 && pet.y < STEPS_FOOT.y + 14 && Math.abs(pet.x - STEPS_FOOT.x) < 18) walkTo(STEPS_FOOT, "use:overlook"); // (up the steps)
    else if (inOverlook() && sy > 0 && pet.y > H - 24 && Math.abs(pet.x - OVERLOOK_IN.x) < 22) walkTo(OVERLOOK_IN, "use:overlookout"); // (back down to the trail)
    else if (inYard() && coveOn() && sy > 0 && pet.y > H - 24 && Math.abs(pet.x - SOUTH_BOTTOM.x) < 14) walkTo(SOUTH_BOTTOM, "use:cove"); // (on down the path south: the cove)
    else if (inCove() && sy < 0 && pet.y < COVE_WALK.y0 + 12 && Math.abs(pet.x - COVE_IN.x) < 18) walkTo({ x: COVE_IN.x, y: COVE_WALK.y0 }, "use:coveout"); // (back up: the village)
    else if (inCove() && gateOn() && sy > 0 && atGate(pet.x, pet.y + 8)) walkTo(GATE.spot, "use:covegate"); // (on down through the gate: out to a run)
    else return false;
    return true;
  }

  // ----- Walking with the keyboard (the owner: "use WASD to control the creature"): W A S D or the arrows, held
  // (two at once: diagonally), at its walking pace, round what tap-to-walk goes round; E or Enter does what a tap
  // just in front of it does (a Muffle, the boat, a door, a sign). Only while this scene is what the keys are on:
  // never while typing, with a box or popup open, or with the focus on a button.
  const keysHeld = new Set();
  let keyFace = { x: 1, y: 0 }; // (the way it last walked by the keys: "in front")
  let keyStuck = 0; // (pushed against an edge this long: then through to the next scene, if there is one)
  const keysOnScene = () => {
    if (disposed || !canvas.isConnected || !canvas.getClientRects().length || appAway()) return false;
    const el = document.activeElement;
    if (el && el !== document.body && el !== canvas && el !== document.documentElement) return false; // (typing, or a button has the focus)
    return !document.querySelector(".modal-back, dialog[open], .rv, .sel-sheet-back, [role='dialog']:not([hidden]), [aria-modal='true']");
  };
  const onKeyDown = (e) => {
    if (!e.isTrusted || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!acts.hidden && e.key === "Escape") { closeActs(); return; }
    if (e.target && e.target.closest && e.target.closest(".hab-acts")) return;
    if (intro) { if (keysOnScene() && (KEY_DIR[e.code] || e.code === "KeyE" || e.key === "Enter")) e.preventDefault(); return; } // (the knock's scene: no walking off; its Skip button takes Enter)
    if (KEY_DIR[e.code]) {
      if (!keysOnScene() || isEgg()) return;
      e.preventDefault();
      if (rug) closeActs(); // (walking off: the rug rolls up)
      if (!keysHeld.has(e.code)) keyStuck = 0;
      keysHeld.add(e.code);
    } else if ((e.code === "KeyE" || e.key === "Enter") && !e.repeat && keysOnScene()) {
      e.preventDefault();
      tapInFront();
    }
  };
  // (let go: it stays put a little while before it wanders off by itself)
  const onKeyUp = (e) => { if (keysHeld.delete(e.code) && !keysHeld.size) pet.wait = Math.max(pet.wait, 3); };
  const keysLetGo = () => keysHeld.clear();
  document.addEventListener("keydown", onKeyDown);
  document.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", keysLetGo);
  /** A tap just in front of the creature (or on it, when it is an egg), as a finger's tap is handled. */
  function tapInFront() {
    // (a Muffle beside the creature, the way it faces or close by: E / Enter taps that Muffle, as a finger would)
    const by = !isEgg() && outside() ? folkHere().map((f) => ({ f, d: Math.hypot(f.x - pet.x, (f.y - pet.y) * 1.5), ahead: (f.x - pet.x) * keyFace.x + (f.y - pet.y) * keyFace.y }))
      .filter((m) => m.d < 34 && (m.ahead > -4 || m.d < 18)).sort((a, b) => a.d - b.d)[0] : null;
    const x = by ? by.f.x : isEgg() ? (inRoom() ? ROOM.egg.x : W / 2) : pet.x + keyFace.x * 18;
    const y = by ? by.f.y - 10 : isEgg() ? feetNow() - 10 : pet.y - 8 + keyFace.y * 16;
    const r = canvas.getBoundingClientRect();
    const at = { clientX: r.left + ((x - cam()) / W) * r.width, clientY: r.top + (y / H) * r.height, bubbles: true, button: 0 };
    keyMuffle = by ? by.f.id : null; keyTap = true;
    try {
      canvas.dispatchEvent(new PointerEvent("pointerdown", at));
      canvas.dispatchEvent(new PointerEvent("pointerup", at));
      canvas.dispatchEvent(new MouseEvent("click", { ...at, detail: 1 }));
    } finally { keyMuffle = null; keyTap = false; }
  }
  /** One frame of walking by the keys held. False when no key is held (it walks its own way). */
  function keyWalk(dt, look) {
    if (!keysHeld.size) return false;
    if (!keysOnScene()) { keysHeld.clear(); return false; }
    if (isEgg() || pet.leaving > 0 || (pet.after && String(pet.after).startsWith("use:") && pet.path.length)) return false; // (going through a gate)
    let vx = 0, vy = 0;
    for (const k of keysHeld) { vx += KEY_DIR[k][0]; vy += KEY_DIR[k][1]; }
    if (!vx && !vy) return false;
    pet.moving = false;
    if (carry || pet.path.length) walkTo({ x: pet.x, y: pet.y }); // (it puts down what it carries, as walkTo does, and stops where it was going)
    pet.path = []; pet.after = null; pet.napUntil = 0; pet.wait = 0; pet.moodT = Math.max(pet.moodT, 4);
    const rise = riseMs(look);
    if (rise && pet.stand < 1) { pet.stand = Math.min(1, pet.stand + (dt * 1000) / rise); return true; } // (getting up first)
    const n = Math.hypot(vx, vy);
    keyFace = { x: vx / n, y: vy / n };
    const step = (look.size === "s" ? 15 : 22) * WALK_PACE * dt;
    const A = walkArea();
    const cells = blocked();
    // (a square it is already on never stops it, though a thing's edge reaches it: only stepping into another blocked one does)
    const here = cellKey(pet, A);
    const free = (p) => { const q = clampToFloor(p, A); const k = cellKey(p, A); return Math.abs(q.x - p.x) < 0.01 && Math.abs(q.y - p.y) < 0.01 && (k === here || !cells.has(k)); };
    const dx = (vx / n) * step, dy = (vy / n) * step * 0.8; // (up and down the ground looks shorter: a little slower)
    const to = [{ x: pet.x + dx, y: pet.y + dy }, { x: pet.x + dx, y: pet.y }, { x: pet.x, y: pet.y + dy }].find((p) => (p.x !== pet.x || p.y !== pet.y) && free(p));
    if (vx) pet.dir = vx > 0 ? 1 : -1;
    if (!to) {
      // against an edge or a thing: a moment's push on past a scene's edge goes through to the next scene
      if ((keyStuck += dt) > 0.12 && !inRoom()) edgeExit(Math.sign(vx), Math.sign(vy));
      return true;
    }
    keyStuck = 0;
    pet.x = to.x;
    pet.y = to.y;
    pet.walkMs += dt * 1000 * WALK_PACE;
    pet.moving = true;
    return true;
  }
  const scenePoint = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W + cam(), y: ((e.clientY - r.top) / r.height) * H };
  };
  const onCreature = (x, y) => Math.abs(x - (isEgg() ? (inRoom() ? ROOM.egg.x : W / 2) : pet.x)) < 30 && y <= feetNow() + 2 && (!inRoom() || y >= feetNow() - 70);
  // (just its body: outside, a tap high above it is for whatever is up there)
  const onBody = (x, y) => onCreature(x, y) && y >= feetNow() - (isEgg() ? 40 : beastHeight(describe(game.creature)) * creatureScale() + 6);
  // Held on the creature: how it grows (the evolution page).
  let holdTimer = 0;
  let heldDown = false;
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    heldDown = false;
    const p = scenePoint(e);
    pressedMuffle = outside() ? (muffleAt(p.x, p.y) || {}).id || null : null;
    clearTimeout(holdTimer);
    if (intro) return; // (the knock's scene: taps wait)
    // (while the knock is a prototype: holding the cottage door brings the knock back, so the owner can watch it again)
    if (inRoom() && knockOn() && tapIn(p.x, p.y) === "door" && waiting().some((f) => f.id === "door_knock")) {
      holdTimer = setTimeout(() => { heldDown = true; knockAgain = true; knockT0 = performance.now(); knockSounded = -1; }, HOLD_MS);
      return;
    }
    if (onCreature(p.x, p.y)) holdTimer = setTimeout(() => { heldDown = true; openEvolution(game, go); }, HOLD_MS);
  });
  for (const ev of ["pointerup", "pointerleave", "pointercancel"]) canvas.addEventListener(ev, () => clearTimeout(holdTimer));
  canvas.addEventListener("contextmenu", (e) => { const p = scenePoint(e); if (intro) { e.preventDefault(); return; }
    if (inRoom() && knockOn() && tapIn(p.x, p.y) === "door" && waiting().some((f) => f.id === "door_knock")) { // (the knock again: a right-click on the door)
      e.preventDefault(); clearTimeout(holdTimer); heldDown = false; knockAgain = true; knockT0 = performance.now(); knockSounded = -1; return;
    }
    if (onCreature(p.x, p.y)) { e.preventDefault(); clearTimeout(holdTimer); if (!heldDown) openEvolution(game, go); heldDown = true; } });
  canvas.addEventListener("click", (e) => {
    if (heldDown) { heldDown = false; return; }
    if (intro) return; // (the knock's scene: a tap can't cut it short; the Skip button can)
    if (!acts.hidden) { closeActs(); return; } // (a tap anywhere else puts the boxes away: prototype "dress_feed")
    const pressed = e.detail === 0 && !e.clientX && !e.clientY, byKey = keyTap;
    const p = pressed ? { x: isEgg() ? (inRoom() ? ROOM.egg.x : W / 2) : pet.x, y: 0 } : scenePoint(e);
    const { x, y } = p;
    if (msayFor) hideSay(!(story && !pressed && outside() && (muffleAt(p.x, p.y) || {}).id === "elder"));
    const cx = isEgg() ? (inRoom() ? ROOM.egg.x : W / 2) : pet.x;
    // Moving a decoration (slice 2): after "Move it", the next tap says where it goes.
    if (roomOn() && !pressed && carry && !carry.to) {
      const to = inRoom() ? clampToFloor({ x, y: Math.max(y, ROOM.walk.y0) }) : clampToFloor({ x, y: Math.max(y, YARD_WALK_NOW().y0 + 30) }, YARD_WALK_NOW());
      carry.to = to;
      if (isEgg()) { setSpot(game, carry.id, to); saveGame(); carry = null; return; } // (an egg can't carry: it just goes there)
      const from = (inRoom() ? furniture() : yardDecor()).find((d) => d.id === carry.id);
      if (from) walkTo({ x: from.x, y: from.y }, "pickup"); else carry = null;
      return;
    }
    // A tap on the creature (prototype "dress_feed"): the boxes beside it, in every scene. A door still wins (the owner:
    // straight through it, "even with the creature standing in front of it"), and so does the farm's pen (the farm page).
    if (dressFeedOn() && (pressed || onBody(x, y)) && !keyMuffle && !(inRoom() && !pressed && tapIn(x, y) === "door")
      && !(inYard() && !pressed && tapYard(x, y) === "door") && !(inFarm() && !pressed && feature("farm_page") && inPen(x, y, ...fieldSize(game)))) {
      openActs(pressed || (byKey && rugOn()));
      return;
    }
    // On the farm, the field comes first: a tap in it (or a near miss) is for its nearest spot, whatever wanders or
    // stands over it; the spot lights up and its card opens straight away, the creature walking over meanwhile.
    if (inFarm() && !pressed && moving === null) {
      const [fw, fh] = fieldSize(game);
      // (with the farm page, a tap anywhere in the pen, plots, paths or fence, opens it: every plot is tended there, never
      // from a sheet over the village; the owner, "clicking anywhere within the farming pen should open up a whole pop-up")
      if (feature("farm_page") && inPen(x, y, fw, fh)) { sfx("tick"); openFarm({ changed: () => paintHud() }); return; }
      const sp = plotAt(x, y, fw, fh);
      if (sp) { tapSpot(sp.c, sp.r); return; }
    }
    // A decoration tapped: move it (the creature carries it) or put it away.
    const piece = roomOn() && !pressed && !keyMuffle && !onCreature(x, y) ? decorAt(x, y) : null;
    if (piece) { decorMenu(piece); return; }
    // A Muffle tapped: it says something (muffles.js).
    const under = outside() && !pressed ? (keyMuffle && folkHere().find((f) => f.id === keyMuffle)) || muffleAt(x, y) : null;
    const mf = under && (under.id === pressedMuffle || under.id === keyMuffle) ? under : null; // (a press that began on open ground walks, whoever wanders under it)
    if (mf && mf.id === "custodian") { if (isEgg()) useThing("register"); else walkTo(COUNTER_SPOT, "use:register"); return; } // (the hall's: sign up)
    if (inYard() && festOn() && !pressed && ((mf && mf.id === FEST_HOST.id) || festivalTap(x, y))) { sfx("tick"); openFestival({ changed: () => paintHud() }); return; } // (the festival's table)
    if (mf && farmOn() && mf.id === "cook") { sfx("tick"); openCookbook({ changed: () => paintHud() }); return; } // (slice 4: the Cookbook)
    const order = mf && farmOn() ? ordersToday(game).find((o) => o.folk === mf.id && !o.done) : null;
    // (prototype muffle_quests: a Muffle's new or finished quest opens its card; an order comes first unless the quest is done)
    const quest = mf ? questMark(mf.id) : null;
    if (quest && quest.state !== "on" && (quest.state === "ready" || !order)) {
      sfx("tick");
      import("./quests-ui.js").then((m) => m.openQuestCard(game, quest, { changed: () => { questMarks = null; paintHud(); } }));
      return;
    }
    if (order) { sfx("tick"); openOrder(order, t(MUFFLE_NAMES[mf.id] || "Muffle"), { changed: () => paintHud() }); return; }
    if (mf && mf.id === "elder") { sfx("tick"); tellStory(); return; } // (the Story Circle: a story)
    if (mf && mf.id === "musician") { sfx("lute"); muffleSpeak(mf); return; } // (Songs Return: his tune, out loud)
    if (mf) { muffleSpeak(mf); return; }
    // (the cook's pot: her Cookbook too)
    const cookF = farmOn() && outside() && !inHall() && !inFarm() ? folk.find((x) => x.id === "cook") : null;
    if (cookF && !pressed && Math.abs(x - (cookF.x + 11)) < 9 && y > cookF.y - 14 && y < cookF.y + 4) { sfx("tick"); openCookbook({ changed: () => paintHud() }); return; }
    // On the farm (farmmap.js): a spot of the field (the creature walks there, then plant, water or harvest), the barn,
    // the seed stand, the fence (how big the field is, and growing it), the gate back to the yard.
    if (inFarm() && !pressed && moving !== null) { // (a building's or a decoration's "Move it": this tap says where it stands)
      const err = typeof moving === "object" ? placeDecor(game, moving.decor, x, y) : placeBuilding(game, moving, x, y);
      if (err) { toast(t(err), { error: true }); return; }
      moving = null;
      sfx("common");
      saveGame();
      return;
    }
    if (inFarm() && !pressed) {
      const bt = buildingsOn(game).find((b) => { const im = yimg(structureArt(b.id, b.tier).file); const w = im ? im.width : 32, hh = im ? im.height : 32; return Math.abs(x - b.x) < w * 0.35 && y > b.y - hh * 0.9 && y < b.y + 3; }); // (squarely on it)
      const stood = !bt && farmStanding().find(([id, at]) => { const pic = id.startsWith("decor:") ? decorPic(id.slice(6)) : id === "scarecrow" ? yimg(PROPS.scarecrow.art) : yimg(`farm/${id}.png`); const w2 = pic ? pic.width : 16, h2 = pic ? pic.height : 16; return Math.abs(x - at.x) < w2 / 2 && y > at.y - h2 && y < at.y + 4; });
      if (stood) { // (slice 5: the windmill grinds; a decoration moves or goes away; the rest say what they do)
        const [id, at] = stood;
        sfx("tick");
        if (id.startsWith("decor:")) decorCard(at.i, { changed: () => paintHud() });
        else if (id === "windmill") windmillCard({ changed: () => paintHud() });
        else upgradeCard(id);
        return;
      }
      if (bt) {
        const p = garden(game).plots[bt.i];
        if (!automated(game) && p.stored >= 1) { // glow waiting: gathered with a tap, as on the old plots
          collect(game, bt.i);
          for (let k = 0; k < 4; k++) floats.push({ img: art.glowIcon, x: bt.x - 12 + Math.random() * 16, y: bt.y - 40 + Math.random() * 8, t: -k * 0.1 });
          sfx("lucky");
          saveGame();
          settle(toScreen(bt.x, bt.y - 30));
          paintHud();
        } else openBuilding(game, bt.i, () => paintHud());
        return;
      }
      const [fw, fh] = fieldSize(game);
      const w = tapFarm(x, y, fw, fh);
      if (w.kind === "plot") { tapSpot(w.c, w.r); return; }
      if (w.kind === "gate" || x > FARM_WALK.x1 + 8 - FARM_EDGE) { if (isEgg()) useThing("yardgate"); else walkTo(FARM_IN, "use:yardgate"); return; } // (back to the yard: its gate, or anywhere along the right edge)
      if (w.kind === "barn") { const door = { x: BARN.door.tx * 16 + 8, y: (BARN.y0 + BARN.h) * 16 + 6 }; if (isEgg()) useThing("barn"); else walkTo(door, "use:barn"); return; }
      if (w.kind === "seeds") { if (isEgg()) useThing("seeds"); else walkTo({ x: SEED_STAND.x, y: SEED_STAND.y + 6 }, "use:seeds"); return; }
      if (w.kind === "fence") { sfx("tick"); openFence({ changed: () => { yardDirty = true; paintHud(); } }); return; }
      if (!isEgg()) walkTo(clampToFloor({ x, y }, FARM_WALK));
      return;
    }
    // The Wellspring Trail (glyphcave.js): back down to the village, into the cave, a waystone (its chapter), the ground.
    if (inTrail() && !pressed && northOn() && onSteps(x, y)) { if (isEgg()) useThing("overlook"); else walkTo(STEPS_FOOT, "use:overlook"); return; } // (the North Road: up the steps)
    // The Overlook (2,000 known words): back down to the trail, the telescope, the elder's hut, the waystone, the ground.
    if (inOverlook() && !pressed) {
      const w = tapOverlook(x, y);
      if (w.kind === "down") { if (isEgg()) useThing("overlookout"); else walkTo(OVERLOOK_IN, "use:overlookout"); return; }
      if (w.kind === "telescope") { if (isEgg()) useThing("telescope"); else walkTo(TELESCOPE_FRONT, "use:telescope"); return; }
      if (w.kind === "hut" || w.kind === "waystone") { useThing(w.kind === "hut" ? "hut" : "overlookstone"); return; }
      if (!isEgg()) walkTo(clampToFloor({ x, y }, OVERLOOK_WALK));
      return;
    }
    if (inTrail() && !pressed) {
      const w = tapTrail(x, y);
      if (w.kind === "down") { if (isEgg()) useThing("village"); else walkTo(TRAIL_IN, "use:village"); return; }
      if (w.kind === "mouth") { if (isEgg()) useThing("cave"); else walkTo(MOUTH_SPOT, "use:cave"); return; }
      if (w.kind === "waystone") { waystoneNote(w.k); return; }
      if (!isEgg()) walkTo(clampToFloor({ x, y }, TRAIL_WALK));
      return;
    }
    // Lantern Cove (glyphcove.js): back up to the village, the lighthouse (its chapter), the ground.
    if (inCove() && !pressed) {
      const w = tapCove(x, y, gateOn(), feature("cove_life"));
      if (w.kind === "up") { if (isEgg()) useThing("coveout"); else walkTo({ x: COVE_IN.x, y: COVE_WALK.y0 }, "use:coveout"); return; }
      if (w.kind === "gate") { if (isEgg()) leaveByGate(); else walkTo(GATE.spot, "use:covegate"); return; }
      if (w.kind === "lighthouse") { useThing("lighthouse"); return; }
      if (w.kind === "stall") { if (isEgg()) useThing("covestall"); else walkTo(stallFront(), "use:covestall"); return; } // (prototype "cove_life": your catches)
      if (!isEgg()) walkTo(clampToFloor({ x, y }, COVE_WALK));
      return;
    }
    // The cave: the way out, the glyph (its card), a word tablet (the word wall), a dialect's mini glyph, the floor.
    if (inCave() && !pressed) {
      const w = tapCave(x, y, shownMinis());
      if (w.kind === "out") { if (isEgg()) useThing("trailout"); else walkTo(CAVE_IN, "use:trailout"); return; }
      if (w.kind === "glyph") { if (isEgg()) useThing("glyph"); else walkTo(GLYPH_FRONT, "use:glyph"); return; }
      if (w.kind === "tablet") { if (isEgg()) useThing(`tablet${w.k}`); else walkTo(tabletFront(w.k), `use:tablet${w.k}`); return; }
      if (w.kind === "mini") { const m = (glyphHere().mini || []).find((q) => q.slot === w.slot); if (m) openMini(m); return; }
      if (!isEgg()) walkTo(clampToFloor({ x, y }, CAVE_WALK));
      return;
    }
    // Inside the hall (hall.js): its door goes back out, the counter is where it signs up, the floor is walked on.
    if (inHall() && !pressed) {
      const w = tapHall(x, y, championOn());
      if (w === "door") { sfx("tick"); goThrough("yard"); return; }
      if (w === "champion") { if (isEgg()) useThing("champion"); else walkTo(DAIS_FRONT, "use:champion"); return; } // (the champion's card)
      if (w === "counter") { if (isEgg()) useThing("register"); else walkTo(COUNTER_SPOT, "use:register"); return; }
      if (!isEgg()) walkTo(clampToFloor({ x, y }, HALL_WALK));
      return;
    }
    // The room (prototype "habitat_room"): a tap on the floor walks it there, on the door takes it out; on it, a pet.
    if (inRoom() && !pressed && tapIn(x, y) === "door") { sfx("tick"); leaveRoom(); return; } // (even with the creature in front of it)
    if (inRoom() && !pressed && !onCreature(x, y)) {
      // the trophy cabinet (prototype "trophy_shelf"): it walks over to it, and the badge case opens
      if (roomShelf().length && (BUR ? onPiece("trophy_shelf", SHELF_AT, x, y) : onShelf(game, x - (SHELF_AT.x - SHELF_MID), y - (SHELF_AT.y - SHELF.foot)))) {
        if (isEgg()) go("badges"); else walkTo({ x: SHELF_AT.x, y: ROOM.walk.y0 + (SHELF_AT.y - SHELF.foot) }, "use:shelf");
        return;
      }
      // the aquarium: it walks over and watches the fish, then your basket opens
      if (roomTank().length && (BUR ? onPiece("tank", TANK_IN, x, y) : Math.abs(x - TANK_IN.x) < 18 && y < TANK_IN.y + 3 && y > TANK_IN.y - 30 - tankLift())) {
        if (isEgg()) go("basket"); else walkTo({ x: TANK_IN.x, y: TANK_IN.y + 8 }, "use:tank");
        return;
      }
      // the dresser (prototype "market"): it walks over, and My things opens
      if (roomDresser().length && (BUR ? onPiece("dresser", DRESSER, x, y) : Math.abs(x - DRESSER.x) < 14 && y < DRESSER.y + 3 && y > DRESSER.y - 30)) {
        if (isEgg()) { if (dressFeedOn()) dressSheet(); else go("mine"); } else walkTo({ x: DRESSER.x, y: DRESSER.y + 8 }, "use:dresser");
        return;
      }
      // (the door, above: straight out from anywhere in the room, the owner: "Clicking on the door once should just
      // bring the creature straight outside"); anywhere else, it walks there
      const where = tapIn(x, y);
      if (!isEgg()) walkTo({ x, y: where === "floor" ? y : ROOM.walk.y0 });
      return;
    }
    // Outside, the cottage's door: straight in (even with the creature standing in front of it).
    if (inYard() && !pressed && shrineTier(game) && Math.abs(x - SHRINE.x) < 18 && y > SHRINE.y - 44 && y < SHRINE.y + 4) { // the Star Shrine
      if (isEgg()) useThing("shrine"); else walkTo({ x: SHRINE.x, y: SHRINE.y + 10 }, "use:shrine");
      return;
    }
    if (inYard() && storiesOn() && !pressed && onCircle(x, y)) { if (isEgg()) useThing("story"); else walkTo(FIRE_FRONT, "use:story"); return; } // (the Story Circle: a story)
    if (inYard() && trailOn() && !pressed && onNorthPath(x, y)) { if (isEgg()) useThing("trail"); else walkTo(NORTH_TOP, "use:trail"); return; } // the path north (or its waystone): up to the trail
    if (inYard() && coveOn() && !pressed && onSouthPath(x, y)) { if (isEgg()) useThing("cove"); else walkTo(SOUTH_BOTTOM, "use:cove"); return; } // the path south: down to Lantern Cove
    if (inYard() && farmOn() && !pressed && (x < FARM_EDGE || (Math.abs(x - FARM_DOOR.x) < 18 && y > FARM_DOOR.y - 38 && y < FARM_DOOR.y + 6))) { // the farm: its gate, or anywhere along the yard's left edge
      if (isEgg()) useThing("farmgate"); else walkTo(FARM_DOOR, "use:farmgate");
      return;
    }
    if (inYard() && !pressed && tapYard(x, y) === "door") { sfx("tick"); goThrough("room"); return; }
    // A gift or an egg on the ground.
    const th = !pressed && !inRoom() && things.find((it) => it.kind !== "glow" && !(outside() && it.kind === "gift") && Math.abs(x - it.x) < 13 && y > baseY("thing", it.x) - 34 && y < baseY("thing", it.x) + 6);
    if (th && th.kind === "gift") { openGift(th.gift, th.x); return; }
    if (th && th.kind === "egg") { if (th.ready) hatchAway(th); else go("creatures"); return; }
    // a pat (in the room and the old scenes; outside a tap on it just walks there: the owner, "clicking the creature
    // shouldnt give you word popup boxes once it leaves the house")
    if (pressed || (!outside() && Math.abs(x - cx) < 30)) {
      pet.napUntil = 0; // (a pat wakes it from a nap)
      cheer("pet");
      sfx("pet");
      sayWord();
      showAbout();
    }
    else if (outside() && Math.abs(x - MAILBOX.x) < 10 && y > MAILBOX.y - (BUR ? 45 : 26) && y < MAILBOX.y + 4) { // the mailbox
      if (isEgg()) useThing("mail"); else walkTo({ x: MAILBOX.x + 12, y: MAILBOX.y + 6 }, "use:mail");
    }
    else if (inYard() && trophyOn() && trophyAt(x, y)) { // the trophy fish's post: it walks over and the card opens
      if (isEgg()) useThing("trophy"); else walkTo(TROPHY_POST.front, "use:trophy");
    }
    else if (inYard() && boatOn() && boatAt(x, y)) { // the steam boat: it walks to the pier's end and goes aboard
      if (isEgg()) useThing("boat"); else walkTo(BOAT_YARD.front, "use:boat");
    }
    else if (outside() && stationAt(x, y)) { // the village: a stall, a door or the pier; it walks there and it opens
      const st = stationAt(x, y);
      if (isEgg()) openStation(st); else walkTo({ x: st.x, y: st.y }, `go:${st.id}`);
    }
    else if (outside() && !isEgg()) walkTo(clampToFloor({ x, y }, YARD_WALK_NOW())); // anywhere else outside: it walks there
  });

  /** The first egg breaks open in the room (prototype first_egg): the hatching every egg has, where it stands. */
  function hatchNow() {
    pet.x = ROOM.egg.x; pet.y = ROOM.egg.y; pet.dir = 1; pet.wait = 6; pet.path = []; pet.after = null;
    paintHud();
    sfx("jackpot");
    if (calm()) return;
    bursts.push({ id: "hatch", x: pet.x, y: pet.y - 16, t: 0 });
    cheer("jackpot");
  }

  const stop = onGame((result) => {
    if (result.type === "sync") { Object.assign(shown, wallet(game)); paintCounters(); paintHud(); return; } // a newer save arrived from another device
    paintHud();
    for (const id of result.badges || []) badgeToast(id);
    if (result.stage === "grown") toast(t("Your creature is fully grown! It left you a new egg and {0} coins.", FULLY_GROWN_COINS)).prepend(h(icon("egg")), " ");
    if (result.stage === "hatchling" && firstEgg && firstEgg.active()) return; // (prototype first_egg: it hatches when it is seen, hatchNow)
    if (result.stage) {
      const x = result.stage === "hatchling" ? W / 2 : pet.x;
      bursts.push({ id: { hatchling: "hatch", grown: "evolve" }[result.stage] || "levelup", x, y: HABITAT.ground - 30, t: 0 });
      if (result.stage === "hatchling") pet.x = W / 2;
      sfx("jackpot");
    } else if (result.levelUp) {
      bursts.push({ id: "levelup", x: pet.x, y: HABITAT.ground - 30, t: 0 });
      emote("idea", 2.4);
    }
    if (result.type !== "study" || result.goalDone) cheer(result.goalDone ? "jackpot" : result.tier); // quiet while time ticks by
  });

  function dispose() {
    disposed = true;
    if (firstEgg) firstEgg.dispose();
    document.removeEventListener("keydown", onKeyDown);
    document.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("blur", keysLetGo);
    window.removeEventListener("tamkeen-farm-move", onMove);
    window.removeEventListener("tamkeen-go-gate", onGoGate);
    window.removeEventListener("tamkeen:flame", onFlame);
    decor.dispose();
    stamps.dispose();
    cancelAnimationFrame(raf);
    clearInterval(timer);
    clearInterval(gardenTimer);
    clearInterval(onlineTimer);
    clearTimeout(sayTimer);
    clearTimeout(aboutTimer);
    store.set(`${SEEN_KEY}.ring`, { day: game.day.key, frac: goalRing(game).frac });
    stop();
  }
  firstEgg = mountFirstEgg({ el, hud: $(".habitat-hud"), hatch: hatchNow, repaint: () => { firstEgg = null; paintCounters(); paintHud(); } });
  paintCounters();
  paintHud();
  // What came in while the card was away flies in once it is on screen.
  setTimeout(() => { if (disposed) return; live = true; settle(); }, 900);
  loop();
  return { el, dispose };
}
